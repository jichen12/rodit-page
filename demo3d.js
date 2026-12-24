// RoDiT interactive 3D demos (three.js).
// A Player keeps three views on one clock: the input video (master), the dense rotation field video (follows),
// and a 3D scene = fused static point cloud + per-frame dynamic points + SE(3) tracks (path + xyz frame) of the
// curated query points. Drag = orbit, right-drag = pan, wheel = zoom. Data: assets/demo3d/<clip>/ (tools/export_3d.py).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';

const ROOT = 'assets/demo3d/', VID = 'assets/video/demo/';
const srgb2lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const AXC = [[227, 73, 72], [27, 175, 122], [42, 120, 214]].map(c => c.map(v => srgb2lin(v / 255)));  // x red, y green, z blue (Fig. 2 glyph colours)
const cool = u => [srgb2lin(u), srgb2lin(1 - u), 1];                                                // matplotlib 'cool' (trajectory colours)

async function bin(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.arrayBuffer(); }
async function json(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.json(); }

function decodePoints(buf, n, meta, byteOff = 0, colOff = null) {
  // int16 xyz block then uint8 rgb block (see export_3d.py); returns Float32 positions + Float32 linear colours
  const q = new Int16Array(byteOff % 2 ? buf.slice(byteOff, byteOff + n * 6) : buf, byteOff % 2 ? 0 : byteOff, n * 3),   // odd offset (odd point count in an earlier frame): copy
        c = new Uint8Array(buf, colOff ?? byteOff + n * 6, n * 3);
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), s = meta.scale, o = meta.off;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { P[3 * i + k] = q[3 * i + k] * s + o[k]; C[3 * i + k] = srgb2lin(c[3 * i + k] / 255); }
  return [P, C];
}

class Scene3D {
  constructor(host) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, preserveDrawingBuffer: true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setClearColor(0x0a0a0a, 1); this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.world = new THREE.Group(); this.world.scale.set(1, -1, -1);      // OpenCV camera-0 frame -> three.js (y up, -z forward)
    this.scene.add(this.world);
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.005, 200);
    this.ctl = new OrbitControls(this.cam, this.renderer.domElement);
    this.ctl.enableDamping = true; this.ctl.dampingFactor = 0.12; this.ctl.rotateSpeed = 0.7;
    this.mats = [];
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
    const loop = () => { this.ctl.update(); this.renderer.render(this.scene, this.cam); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.mats.forEach(m => m.resolution.set(w * this.renderer.getPixelRatio(), h * this.renderer.getPixelRatio()));
  }
  clear() {
    this.world.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    this.world.clear(); this.mats = [];
  }
  lineMat(width, opts = {}) {
    const m = new LineMaterial({linewidth: width, vertexColors: true, worldUnits: false, ...opts});
    const pr = this.renderer.getPixelRatio(); m.resolution.set(this.host.clientWidth * pr, this.host.clientHeight * pr);
    this.mats.push(m); return m;
  }
  async load(clip) {
    const meta = await json(`${ROOT}${clip}/meta.json`);
    const [sb, db, tb] = await Promise.all(['static', 'dyn', 'tracks'].map(n => bin(`${ROOT}${clip}/${n}.bin`)));
    this.clear(); this.meta = meta; const T = meta.T, med = meta.med, ps = med / 85;   // point size (v7: 1.4x larger than v6)
    // static cloud
    const [Ps, Cs] = decodePoints(sb, meta.n_static, meta);
    const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(Ps, 3)); gs.setAttribute('color', new THREE.BufferAttribute(Cs, 3));
    this.world.add(new THREE.Points(gs, new THREE.PointsMaterial({size: ps, vertexColors: true, sizeAttenuation: true})));
    // dynamic points: one buffer for all frames, frame f = draw range [dyn_off[f], dyn_off[f+1])
    const off = meta.dyn_off, nD = off[T], Pd = new Float32Array(nD * 3), Cd = new Float32Array(nD * 3); let byte = 0;
    for (let f = 0; f < T; f++) {
      const n = off[f + 1] - off[f]; const [P, C] = decodePoints(db, n, meta, byte, byte + n * 6);
      Pd.set(P, off[f] * 3); Cd.set(C, off[f] * 3); byte += n * 9;
    }
    const gd = new THREE.BufferGeometry(); gd.setAttribute('position', new THREE.BufferAttribute(Pd, 3)); gd.setAttribute('color', new THREE.BufferAttribute(Cd, 3));
    this.dyn = new THREE.Points(gd, new THREE.PointsMaterial({size: (meta.pivot || med) / 85 * 1.15, vertexColors: true, sizeAttenuation: true}));
    this.dyn.frustumCulled = false; this.world.add(this.dyn);
    // tracks
    const NP = meta.n_tracks, F = new Float32Array(tb, 0, NP * T * 12), V = new Uint8Array(tb, NP * T * 12 * 4, NP * T);
    this.tr = {F, V, NP}; this.L = meta.axis_len;
    // paths: per point a polyline from its first frame S to its last frame E; instanceCount = segments drawn so far
    this.paths = [];
    const pathMat = this.lineMat(2.6, {transparent: true, opacity: 0.95});
    for (let p = 0; p < NP; p++) {
      const pos = [], col = [], S = meta.tracks[p].S, E = meta.tracks[p].E;
      for (let t = S; t < Math.max(S + 1, E); t++) {
        const a = (p * T + t) * 12, b = a + 12;
        pos.push(F[a], F[a + 1], F[a + 2], F[b], F[b + 1], F[b + 2]);
        const c0 = cool(t / (T - 1)), c1 = cool((t + 1) / (T - 1)); col.push(...c0, ...c1);
      }
      const g = new LineSegmentsGeometry(); g.setPositions(pos); g.setColors(col);
      const l = new LineSegments2(g, pathMat); l.frustumCulled = false; this.world.add(l); this.paths.push(l);
    }
    // xyz frames: white outline underneath + coloured axes; positions rewritten every frame
    const mk = (w, white) => {
      const g = new LineSegmentsGeometry(); g.setPositions(new Float32Array(NP * 18)); const col = [];
      for (let p = 0; p < NP; p++) for (let k = 0; k < 3; k++) { const c = white ? [1, 1, 1] : AXC[k]; col.push(...c, ...c); }
      g.setColors(col); const l = new LineSegments2(g, this.lineMat(w, {depthTest: false})); l.frustumCulled = false; l.renderOrder = white ? 10 : 11; this.world.add(l); return l;
    };
    this.triW = mk(6.5, true); this.triC = mk(3.6, false);
    // input camera glyph
    const fr = new THREE.BufferGeometry(); fr.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3));
    this.frus = new THREE.LineSegments(fr, new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.55})); this.frus.frustumCulled = false; this.frus.visible = false; this.world.add(this.frus);   // camera glyph hidden (page v5)
    this.resetView(); this.setFrame(0);
    return meta;
  }
  resetView() {
    // start AT the input camera of frame 0 (world origin, OpenCV axes), with its vertical field of view, looking at the median depth:
    // the first frame of the 3D view lines up with the input image; drag to orbit away from it
    const m = this.meta, med = m.med;
    this.cam.fov = 2 * Math.atan(m.H / 2 / m.fy) * 180 / Math.PI;
    this.cam.position.set(0, 0, 0); this.ctl.target.copy(new THREE.Vector3(0, 0, m.pivot || med).multiply(this.world.scale));
    this.cam.near = med / 200; this.cam.far = med * 60; this.cam.updateProjectionMatrix(); this.ctl.update();
  }
  setFrame(f) {
    if (!this.meta) return; const T = this.meta.T; f = Math.max(0, Math.min(T - 1, f)); this.f = f;
    const off = this.meta.dyn_off; this.dyn.geometry.setDrawRange(off[f], off[f + 1] - off[f]);
    const {F, V, NP} = this.tr, L = this.L, tw = this.triW.geometry, tc = this.triC.geometry;
    const arr = new Float32Array(NP * 18);
    for (let p = 0; p < NP; p++) {
      const info = this.meta.tracks[p], S = info.S, E = info.E;
      // path: segments S..min(f,E)-1 (each segment = 1 instance)
      const g = this.paths[p].geometry, n = Math.max(0, Math.min(f, E) - S);
      g.instanceCount = n; this.paths[p].visible = n > 0;
      const on = V[p * T + f] && f >= S && f <= E, a = (p * T + f) * 12;
      for (let k = 0; k < 3; k++) {
        const o = p * 18 + k * 6;
        if (!on) { arr.fill(0, o, o + 6); continue; }
        const x = F[a], y = F[a + 1], z = F[a + 2], R = a + 3;   // axis k = column k of R (row-major)
        arr[o] = x; arr[o + 1] = y; arr[o + 2] = z;
        arr[o + 3] = x + L * F[R + k]; arr[o + 4] = y + L * F[R + 3 + k]; arr[o + 5] = z + L * F[R + 6 + k];
      }
    }
    tw.setPositions(arr); tc.setPositions(arr);
    // camera frustum of frame f
    const c = this.meta.cams[f], Rm = c.R, s = this.meta.med * 0.07, ar = this.meta.W / this.meta.H, fz = this.meta.fy / this.meta.H;
    const corners = [[-ar / 2, -0.5], [ar / 2, -0.5], [ar / 2, 0.5], [-ar / 2, 0.5]].map(([u, v]) => [u * s / fz, v * s / fz, s]);
    const W = q => [Rm[0] * q[0] + Rm[1] * q[1] + Rm[2] * q[2] + c.c[0], Rm[3] * q[0] + Rm[4] * q[1] + Rm[5] * q[2] + c.c[1], Rm[6] * q[0] + Rm[7] * q[1] + Rm[8] * q[2] + c.c[2]];
    const O = c.c, Cw = corners.map(W), pa = this.frus.geometry.attributes.position.array; let i = 0;
    for (let k = 0; k < 4; k++) { pa.set(O, i); pa.set(Cw[k], i + 3); i += 6; }
    for (let k = 0; k < 4; k++) { pa.set(Cw[k], i); pa.set(Cw[(k + 1) % 4], i + 3); i += 6; }
    this.frus.geometry.attributes.position.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ player: videos + 3D on one clock
class Player {
  constructor(root) {
    this.root = root;
    this.vIn = root.querySelector('video[data-role=input]');
    this.vRot = root.querySelector('video[data-role=rot]');
    this.scene = new Scene3D(root.querySelector('.p3d-canvas'));
    this.bar = root.querySelector('input[type=range]');
    this.btn = root.querySelector('.p3d-play');
    this.lab = root.querySelector('.p3d-frame');
    this.playing = false; this.scrubbing = false; this.T = 1; this.fps = 30;
    this.btn.onclick = () => (this.playing ? this.pause() : this.play());
    this.bar.addEventListener('input', () => { this.scrubbing = true; this.seek(+this.bar.value); });
    this.bar.addEventListener('change', () => { this.scrubbing = false; });
    root.querySelector('.p3d-reset')?.addEventListener('click', () => this.scene.resetView());
    this.vIn.addEventListener('ended', () => { if (this.playing) { this.seek(0); this.play(); } });
    const tick = () => {
      if (this.playing && !this.scrubbing && this.vIn.readyState >= 2) {
        const f = Math.min(this.T - 1, Math.floor(this.vIn.currentTime * this.fps + 1e-3));
        if (Math.abs(this.vRot.currentTime - this.vIn.currentTime) > 1.5 / this.fps) this.vRot.currentTime = this.vIn.currentTime;
        if (f !== this.scene.f) this.show(f);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { if (this.wantPlay) this.play(); } else if (this.playing) { this.pause(); this.wantPlay = true; }
    }), {threshold: 0.15}).observe(root);
  }
  async load(clip) {
    this.pause(); this.root.classList.add('loading');
    this.vIn.src = `${VID}${clip}_input.mp4`; this.vRot.src = `${VID}${clip}_rot.mp4`;
    const meta = await this.scene.load(clip);
    this.T = meta.T; this.fps = meta.fps; this.bar.max = this.T - 1; this.bar.value = 0;
    this.root.classList.remove('loading'); this.show(0); this.wantPlay = true; this.play();
  }
  show(f) { this.scene.setFrame(f); this.bar.value = f; this.lab.textContent = `Frame ${f + 1} / ${this.T}`; }
  seek(f) {
    this.pause(); const t = (f + 0.5) / this.fps;
    this.vIn.currentTime = t; this.vRot.currentTime = t; this.show(f);
  }
  play() {
    this.playing = true; this.wantPlay = false; this.root.classList.add('playing');
    this.vRot.currentTime = this.vIn.currentTime;
    this.vIn.play().catch(() => {}); this.vRot.play().catch(() => {});
  }
  pause() { this.playing = false; this.root.classList.remove('playing'); this.vIn.pause(); this.vRot.pause(); }
}

// ------------------------------------------------------------------ wire up
const hero = document.getElementById('heroPlayer');
if (hero) new Player(hero).load(hero.dataset.clip);
const demo = document.getElementById('demoPlayer');
if (demo) {
  const p = new Player(demo), tabs = document.getElementById('demoTabs'), cap = document.getElementById('demoCaption');
  const go = b => { tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); cap.textContent = b.dataset.cap || ''; p.load(b.dataset.clip); };
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b); });
  // load the first demo when the section comes near
  const first = tabs.querySelector('button.on') || tabs.querySelector('button');
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); go(first); } }, {rootMargin: '400px 0px'}).observe(demo);
}
