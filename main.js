// RoDiT project page interactions (no dependencies)
(() => {
  const V = 'assets/video/';

  // Fill these in when the paper / code are public.
  const LINKS = { paper: '', code: '' };
  document.querySelectorAll('[data-todo]').forEach(a => {
    const url = LINKS[a.dataset.todo];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else a.addEventListener('click', e => { e.preventDefault(); toast('Coming soon'); });
  });

  // ── nav: shadow on scroll, active link, mobile menu ──
  const nav = document.getElementById('nav');
  document.getElementById('burger').onclick = () => nav.classList.toggle('open');
  document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
  const links = [...document.querySelectorAll('.nav-links a[href^="#"]')].filter(a => a.getAttribute('href').length > 1);
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > 10);
    let cur = links[0];
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = links[i]; });
    links.forEach(a => a.classList.toggle('active', a === cur));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ── reveal on scroll ──
  const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => ro.observe(el));

  // ── lazy videos: load when near, pause when off-screen ──
  const vo = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) {
      if (v.dataset.src && !v.src) { v.src = v.dataset.src; }
      v.play().catch(() => {});
    } else v.pause();
  }), { rootMargin: '200px 0px' });
  const watch = v => vo.observe(v);
  document.querySelectorAll('video.lazy').forEach(watch);

  // ── animated counters ──
  const co = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; co.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1200), y = 1 - Math.pow(1 - k, 3); el.textContent = (to * y).toFixed(dec); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach(el => co.observe(el));

  // ── rotation-error bar charts (two pitch cards); rows sorted best first, no value labels ──
  (() => {
    const sub = t => `RRE<tspan baseline-shift="sub" font-size="9">${t}</tspan>`;
    const P = [
      { host: 'barsFree', m: [sub('pix'), sub('obj')], key: 0, max: 58,
        rows: [['Any4D', 57.1, 55.4], ['Track4World-DA3', 52.9, 50.0], ['ProxyPose', null, 50.8], ['V-DPM', 47.6, 46.3],
               ['MoSE3', 31.4, 32.6, 'strong'], ['RoDiT-1.3B', 28.1, 32.3, 'ours2'], ['RoDiT-14B', 22.9, 29.4, 'ours']] },
      { host: 'barsRef', m: ['ARE', 'RRE'], key: 1, max: 25,
        rows: [['3PT', 17.47, 24.63], ['Co-op (AP)', 17.64, 24.23], ['Co-op (AR)', 13.59, 18.43], ['FoundationPose', 11.20, 12.49, 'strong'],
               ['RoDiT-1.3B', 5.07, 5.07, 'ours2'], ['RoDiT-14B', 4.61, 4.61, 'ours']] },
    ];
    const FILL = { base: ['#565c66', '#3a3e45'], strong: ['#a3a9b3', '#737a85'], ours2: ['url(#gO2K)', 'url(#gO2bK)'], ours: ['url(#gOK)', 'url(#gObK)'] };
    P.forEach((p, k) => {
      const host = document.getElementById(p.host); if (!host) return;
      const val = r => r[1 + p.key] ?? r[2 - p.key];
      const rows = [...p.rows].sort((a, b) => val(a) - val(b));
      const W = 520, L = 128, R = 12, RH = 34, BH = 12, top = 30, bw = W - L - R, x = v => L + v / p.max * bw, H = top + rows.length * RH;
      const g = (id, a, b, op = 1) => `<linearGradient id="${id}${k}" x1="0" x2="1"><stop offset="0" stop-color="${a}" stop-opacity="${op}"/><stop offset="1" stop-color="${b}" stop-opacity="${op}"/></linearGradient>`;
      let o = `<svg viewBox="0 0 ${W} ${H}" class="bar-svg" role="img"><defs>${g('gO', '#d8457c', '#f6a04d')}${g('gOb', '#d8457c', '#f6a04d', .55)}${g('gO2', '#7b5fd0', '#b9b4ff')}${g('gO2b', '#7b5fd0', '#b9b4ff', .5)}</defs>`;
      p.m.forEach((m, j) => { const lx = L + j * 92; o += `<rect x="${lx}" y="4" width="14" height="9" rx="2" fill="${FILL.base[j]}"/><text x="${lx + 19}" y="12" class="bl">${m}</text>`; });
      rows.forEach(([n, a, b, kind = 'base'], i) => {
        const y = top + i * RH, f = FILL[kind].map(c => c.replace('K)', k + ')')), cls = kind === 'base' ? 'bn' : kind === 'strong' ? 'bn bs' : 'bn bo';
        o += `<text x="${L - 10}" y="${y + BH + 4}" text-anchor="end" class="${cls}">${n}</text>`;
        [a, b].forEach((v, j) => {
          const yy = y + j * (BH + 2);
          o += v == null ? `<text x="${L + 4}" y="${yy + BH - 2}" class="bv">–</text>`
                         : `<rect class="bar" x="${L}" y="${yy}" width="${x(v) - L}" height="${BH}" rx="2" fill="${f[j]}" style="transition-delay:${i * 40}ms"/>`;
        });
      });
      host.innerHTML = o + '</svg>';
    });
  })();

  // ── line charts (probing + cost), drawn from the raw numbers (assets/data/*.json, inlined) ──
  (() => {
    const PROBE = {"sigma":{"0":[41.58,40.44,38.09,37.32,36.26,35.57,34.31,33.48,32.49,31.81,31.82,30.3,29.34,27.64,27.51,27.22,27.11,26.82,28.98,30.29,30.76,30.68,31.16,31.14,32.28,32.92,33.58,33.53,33.31,33.48],"0.1":[41.61,39.45,37.03,37.07,35.96,33.92,33.7,31.46,29.07,28.32,26.9,24.59,24.74,22.79,22.25,21.68,22.18,22.16,23.94,26.21,26.43,26.03,26.9,27.69,28.88,29.96,30.04,31.06,30.7,30.85],"0.2":[41.23,40.49,37.74,36.87,35.59,34.17,32.25,30.69,28.24,27.46,26.59,24.91,23.94,21.84,22.14,20.73,21.19,21.41,22.71,24.69,25.15,25.04,25.79,25.89,27.5,28.25,28.21,30.67,29.69,29.64],"0.5":[42.2,40.59,38.39,38.26,36.81,35.81,34.79,33.19,31.07,29.94,29.57,28.76,26.96,25.95,24.71,24.26,24.36,24.32,25.43,27.39,26.94,26.51,28.46,27.95,28.73,29.01,30.28,31.57,31.13,31.19],"0.75":[42.13,41.44,40.81,40.8,40.47,39.21,39.34,38.24,36.58,37.84,36.36,35.21,34.3,34.42,33.7,33.95,33.63,33.49,34.76,34.7,34.74,35.21,35.34,34.63,36.1,36.41,36.84,36.92,36.31,36.5],"0.9":[42.42,42.6,41.48,41.69,41.34,41.12,40.42,41.25,39.78,39.95,40.31,40.52,39.73,40.67,39.87,40.62,40.53,40.38,39.65,40.85,40.73,40.36,40.72,40.49,40.21,40.79,40.31,40.98,41.42,41.23]},"qkh":{"q":[44.12,40.8,40.6,38.1,37.51,36.82,35.28,34.26,32.71,30.4,29.46,28.11,27.13,25.6,23.58,22.63,21.81,23.3,22.02,23.92,26.13,26.95,25.48,27.01,27.81,28.3,28.15,30.38,31.62,30.88],"k":[43.97,42.29,39.61,38.37,37.96,36.14,35.81,33.9,31.98,30.18,29.54,28.81,26.83,25.35,23.72,23.61,22.85,22.99,23.41,24.58,26.68,27.02,25.99,27.71,28.55,28.19,28.97,30.51,31.65,31.55],"h":[42.13,40.27,37.68,38.03,35.86,34.45,31.87,30.82,28.06,27.57,26.81,24.68,24.1,22.08,22.23,20.63,20.94,21.5,22.63,24.77,24.69,24.73,25.6,26.2,27.53,28.09,28.85,30.61,30.24,29.95]}}, COST = {"RoDiT-1.3B":{"T":[49.0,97.0,145.0,241.0,385.0,577.0,786.0],"sec":[7.84,17.28,27.49,50.06,79.76,134.58,227.23],"tflop":[348.2,959.8,1724.8,3714.9,7850.0,15511.2,26673.5],"gb":[6.07,6.07,6.85,10.14,15.09,21.68,28.85]},"RoDiT-14B":{"T":[49.0,97.0,145.0,241.0,385.0,577.0,786.0],"sec":[9.48,22.04,35.45,64.45,103.71,171.48,278.7],"tflop":[627.2,1796.6,3119.5,6225.3,12034.1,21926.9,35599.7],"gb":[23.32,23.32,23.32,23.32,23.32,23.32,28.85]},"MoSE3":{"T":[49.0,97.0,145.0,241.0,385.0,577.0,786.0],"sec":[3.37,10.25,20.51,51.53,126.56,282.6,681.64],"tflop":[618.1,2104.7,4463.3,11796.4,29335.8,64929.5,119534.1],"gb":[9.51,13.2,16.94,24.22,35.33,50.27,66.13]},"ProxyPose":{"T":[49.0,97.0,145.0,241.0,385.0,577.0,786.0],"sec":[117.0,234.0,351.0,585.0,936.0,1404.0,1989.0],"tflop":[20167.2,40334.4,60501.6,100836.0,161337.7,242006.5,342842.6],"gb":[7.51,7.51,7.51,7.51,7.51,7.51,7.51]}};
    const NS = 'http://www.w3.org/2000/svg';
    // opts: series [{name,c,w,x,y,dot}], xr, yr, xt, yt, xl, yl, band [x0,x1], vlines, yfmt, title
    const chart = (host, o) => {
      host = document.getElementById(host); if (!host) return;
      const W = o.W || 460, H = o.H || 300, L = 54, R = 14, T = o.title ? 34 : 14, B = 44, pw = W - L - R, ph = H - T - B;
      const X = v => L + (v - o.xr[0]) / (o.xr[1] - o.xr[0]) * pw, Y = v => T + ph - (v - o.yr[0]) / (o.yr[1] - o.yr[0]) * ph;
      const id = 'clip' + Math.random().toString(36).slice(2, 8), f = o.yfmt || (v => v);
      let s = `<svg viewBox="0 0 ${W} ${H}" class="line-svg"><defs><clipPath id="${id}"><rect x="${L}" y="${T - 2}" width="${pw + 2}" height="${ph + 4}"/></clipPath></defs>`;
      if (o.title) s += `<text x="${L}" y="16" class="lt">${o.title}</text>`;
      if (o.band) s += `<rect x="${X(o.band[0])}" y="${T}" width="${X(o.band[1]) - X(o.band[0])}" height="${ph}" class="lband"/>`;
      (o.vlines || []).forEach(v => s += `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${T + ph}" class="lvl"/>`);
      o.yt.forEach(v => s += `<line x1="${L}" x2="${L + pw}" y1="${Y(v)}" y2="${Y(v)}" class="lgrid"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" class="ltk">${f(v)}</text>`);
      o.xt.forEach(v => s += `<text x="${X(v)}" y="${T + ph + 18}" text-anchor="middle" class="ltk">${v}</text>`);
      s += `<line x1="${L}" x2="${L + pw}" y1="${T + ph}" y2="${T + ph}" class="lax"/>`;
      s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" class="llab">${o.xl}</text>`;
      s += `<text transform="translate(14 ${T + ph / 2}) rotate(-90)" text-anchor="middle" class="llab">${o.yl}</text>`;
      s += `<g clip-path="url(#${id})">`;
      o.series.forEach(q => {
        const d = q.y.map((v, i) => `${i ? 'L' : 'M'}${X(q.x[i]).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
        s += `<path d="${d}" fill="none" stroke="${q.c}" stroke-width="${q.w || 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
        if (q.pts) q.y.forEach((v, i) => s += `<circle cx="${X(q.x[i])}" cy="${Y(v)}" r="3.2" fill="${q.c}"/>`);
        if (q.dot) { const i = q.y.indexOf(Math.min(...q.y)); s += `<circle cx="${X(q.x[i])}" cy="${Y(q.y[i])}" r="4.5" fill="${q.c}" stroke="#151515" stroke-width="1.5"/>`; }
      });
      s += '</g>';
      if (o.offTop) o.offTop.forEach(([txt, x, c]) => s += `<text x="${X(x)}" y="${T + 12}" class="loff" fill="${c}">${txt}</text>`);
      host.innerHTML = s + '</svg>' + (o.legend ? `<div class="chart-legend">${o.legend}</div>` : '');
    };
    const key = (name, c, w = 3, cls = '') => `<span class="lk ${cls}"><i style="background:${c};height:${w}px"></i>${name}</span>`;
    const blocks = [...Array(30).keys()], BAND = { band: [13.5, 20.5], vlines: [14, 16, 18, 20] };
    const probe = { xr: [-.5, 29.5], yr: [19, 45], xt: [0, 4, 8, 12, 16, 20, 24, 28], yt: [20, 25, 30, 35, 40, 45], xl: 'Wan2.1-1.3B block', yl: 'Median rotation error (°)', ...BAND };
    const SIG = [['0', '#e6e3ff'], ['0.1', '#c0baff'], ['0.2', '#f6a04d'], ['0.5', '#958df0'], ['0.75', '#6f63d0'], ['0.9', '#51479f']];
    chart('chSigma', { ...probe, series: SIG.map(([s, c]) => ({ x: blocks, y: PROBE.sigma[s], c, w: s === '0.2' ? 3.6 : 1.8, dot: 1 })),
      legend: SIG.map(([s, c]) => key(`σ = ${(+s).toFixed(2)}`, c, s === '0.2' ? 4 : 2, s === '0.2' ? 'on' : '')).join('') + '<span class="lk"><b class="bandkey"></b>blocks used</span>' });
    const QKH = [['q', 'query q', '#b9b4ff'], ['k', 'key k', '#5ec8c0'], ['h', 'block output h', '#f6a04d']];
    chart('chQkh', { ...probe, series: QKH.map(([n, , c]) => ({ x: blocks, y: PROBE.qkh[n], c, w: 2.2, dot: 1 })),
      legend: QKH.map(([n, l, c]) => key(l, c, 2.5)).join('') + '<span class="lk"><b class="bandkey"></b>blocks used</span>' });
    const CM = [['ProxyPose', 'ProxyPose†', '#5d636c'], ['MoSE3', 'MoSE3', '#a3a9b3'], ['RoDiT-1.3B', 'RoDiT-1.3B', '#b9b4ff'], ['RoDiT-14B', 'RoDiT-14B', '#f6a04d']];
    const cs = k => CM.map(([m, , c]) => ({ x: COST[m].T, y: COST[m][k], c, w: m.startsWith('RoDiT') ? 3 : 2, pts: 1 }));
    const cx = { W: 360, H: 270, xr: [0, 820], xt: [0, 200, 400, 600, 800], xl: 'Input video length (frames)' };
    chart('chTime', { ...cx, title: 'Inference time', yr: [0, 720], yt: [0, 200, 400, 600], yl: 'Seconds', series: cs('sec'), offTop: [['ProxyPose† ↑', 205, '#8b919a']] });
    chart('chFlop', { ...cx, title: 'Compute', yr: [0, 125000], yt: [0, 40000, 80000, 120000], yl: 'TFLOPs', yfmt: v => v ? v / 1000 + 'k' : 0, series: cs('tflop'), offTop: [['ProxyPose† ↑', 255, '#8b919a']] });
    chart('chMem', { ...cx, title: 'Peak GPU memory', yr: [0, 70], yt: [0, 20, 40, 60], yl: 'GB', series: cs('gb') });
    const lg = document.getElementById('costLegend');
    if (lg) lg.innerHTML = [...CM].reverse().map(([m, l, c]) => key(l, c, m.startsWith('RoDiT') ? 4 : 2, m.startsWith('RoDiT') ? 'on' : '')).join('');
  })();

  // ── gallery ──
  const GAL = {
    robot: [['robot2_aloha_mobile_shrimp', 'ALOHA · cook shrimp'], ['robot2_g1_wbt_brainco_put_sink_towel', 'G1 · towel into sink'], ['robot2_g1_dex1_open_bottle_cap', 'G1 · open bottle cap'],
            ['robot2_aloha_static_coffee_new', 'ALOHA · make coffee'], ['robot2_g1_dex1_stackbowls', 'G1 · stack bowls'], ['robot2_g1_dex1_cover_the_tool_box', 'G1 · close the tool box']],
    hand:  [['hand2_chop_2', 'Chopping'], ['hand2_knead_2', 'Kneading dough'], ['hand2_pour_2', 'Pouring'], ['hand2_typing_2', 'Typing'],
            ['hand2_coins_1', 'Counting banknotes'], ['px3_steering_wheel', 'Steering wheel']],
    human: [['04_red_dress', 'Anime · dance'], ['h9_homez', 'Dancing at home'], ['hand2_juggle_1', 'Football juggling'], ['davis_skate-park', 'Skate park'],
            ['rand2_px_02', 'Children'], ['h8_aerobic', 'Aerobics']],
    animal: [['px3_dog_roll', 'Dog rolling over'], ['px3_kitten_mouse', 'Kitten with a toy'], ['px3_hermit_crab', 'Hermit crab'],
             ['px3_tortoise_push', 'Tortoises'], ['px3_horse_farm', 'Horse'], ['rand2_mose_0e736b12', 'Elephants']],
  };

  let cat = 'human', mode = 'sparse';
  const grid = document.getElementById('galGrid');
  const render = () => {
    grid.querySelectorAll('video').forEach(v => { vo.unobserve(v); v.removeAttribute('src'); v.load(); });
    grid.classList.toggle('r43', cat === 'robot');
    grid.innerHTML = GAL[cat].map(([id, cap], i) =>
      `<div class="gal-item" style="animation-delay:${i * 60}ms"><video muted loop playsinline preload="none" poster="${V}gallery/${id}.jpg" data-src="${V}gallery/${id}_${mode}.mp4"></video><span class="cap">${cap}</span></div>`).join('');
    grid.querySelectorAll('video').forEach(watch);
  };
  const bindTabs = (box, fn) => box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); fn(b);
  });
  bindTabs(document.getElementById('galTabs'), b => { cat = b.dataset.cat; render(); });
  bindTabs(document.getElementById('modeSeg'), b => { mode = b.dataset.mode; render(); });
  render();

  // ── more qualitative results: SE(3) tracks | dense rotation ──
  const QUAL = [['davischal_kart-turn', 'Go-kart turn'], ['davischal_turtle', 'Sea turtle'], ['davis_libby', 'Dog running'], ['davis_upside-down', 'Amusement ride'],
                ['davisdev_mtb-race', 'Mountain bike'], ['px3_pan_flip_chef', 'Chef flipping a pan'], ['px3_wrench_solar', 'Wrench on a solar panel'], ['01_purple_chair', 'Anime · seated'],
                ['rand2_px_08', 'Driving'], ['px3_tractor_plow', 'Tractor ploughing']];
  let qmode = 'sparse'; const qgrid = document.getElementById('qualGrid');
  const qrender = () => {
    qgrid.querySelectorAll('video').forEach(v => { vo.unobserve(v); v.removeAttribute('src'); v.load(); });
    qgrid.innerHTML = QUAL.map(([id, cap], i) =>
      `<div class="gal-item" style="animation-delay:${i * 50}ms"><video muted loop playsinline preload="none" poster="${V}qual/${id}.jpg" data-src="${V}qual/${id}${qmode === 'rot' ? '_rot' : ''}.mp4"></video><span class="cap">${cap}</span></div>`).join('');
    qgrid.querySelectorAll('video').forEach(watch);
  };
  bindTabs(document.getElementById('qualSeg'), b => { qmode = b.dataset.mode; qrender(); });
  qrender();

  // ── comparison: three separate videos on one shared clock ──
  (() => {
    const box = document.getElementById('cmp3'); if (!box) return;
    const vs = [...box.querySelectorAll('video')], lead = vs[0], btn = document.getElementById('cmpPlay'),
          bar = document.getElementById('cmpScrub'), tm = document.getElementById('cmpTime');
    let loaded = false, playing = false, dragging = false;
    const load = () => { if (loaded) return; loaded = true; vs.forEach(v => { v.src = v.dataset.src; v.load(); }); };
    const ctl = document.getElementById('cmpCtl'), NF = 50, setBtn = () => ctl.classList.toggle('playing', playing);
    const play = () => { load(); playing = true; setBtn(); vs.forEach(v => v.play().catch(() => {})); };
    const pause = () => { playing = false; setBtn(); vs.forEach(v => v.pause()); };
    btn.onclick = () => playing ? pause() : play();
    // the first video is the clock: the others follow it, the bar shows it
    const tick = () => {
      if (loaded && lead.duration) {
        if (!dragging) bar.value = Math.round(lead.currentTime / lead.duration * 1000);
        tm.textContent = `Frame ${Math.min(NF, 1 + Math.floor(lead.currentTime / lead.duration * NF))} / ${NF}`;
        vs.slice(1).forEach(v => { if (Math.abs(v.currentTime - lead.currentTime) > .08) v.currentTime = lead.currentTime; });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    lead.addEventListener('ended', () => { vs.forEach(v => v.currentTime = 0); if (playing) play(); });
    bar.addEventListener('input', () => { load(); dragging = true; const go = () => { const t = bar.value / 1000 * (lead.duration || 0); vs.forEach(v => v.currentTime = t); };
      lead.duration ? go() : lead.addEventListener('loadedmetadata', go, { once: true }); });
    bar.addEventListener('change', () => dragging = false);
    // start when scrolled into view, pause when out of view
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!playing) play(); } else if (playing) pause(); }), { threshold: .35 }).observe(box);
  })();


  // ── bibtex copy ──
  document.getElementById('copyBib').onclick = e => {
    navigator.clipboard.writeText(document.getElementById('bibText').textContent).then(() => {
      e.target.textContent = 'Copied'; setTimeout(() => e.target.textContent = 'Copy', 1500);
    });
  };

  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast';
      t.style.cssText = 'position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;z-index:99;transition:opacity .3s;border:1px solid #333';
      document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = 1; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = 0, 1600);
  }
})();
