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

  // ── gallery ──
  const GAL = {
    robot: [['robot2_g1_dex1_organizetools', 'G1 · organize tools'], ['robot2_aloha_static_towel', 'ALOHA · towel'],
            ['robot2_g1_wbt_brainco_pick_up_cushion', 'G1 · pick up cushion'], ['robot2_aloha_mobile_shrimp', 'ALOHA · cook shrimp']],
    hand:  [['hand2_chop_2', 'Chopping'], ['hand2_knead_2', 'Kneading dough'], ['hand2_piano_2', 'Piano'], ['hand2_pour_2', 'Pouring']],
    animal: [['px3_dog_roll', 'Dog rolling over'], ['px3_kitten_mouse', 'Kitten with a toy'], ['px3_hermit_crab', 'Hermit crab'],
             ['px3_tortoise_push', 'Tortoises'], ['davis_dog', 'Dog'], ['davisdev_chamaleon', 'Chameleon on a branch'],
             ['px3_chameleon_wood', 'Chameleon'], ['px3_horse_farm', 'Horse']],
    wild:  [['h8_aerobic', 'Aerobics'], ['rand2_px_02', 'Children'], ['rand2_px_08', 'Driving'], ['rand2_mose_0e736b12', 'Elephants'], ['04_red_dress', 'Anime · dance'],
            ['px3_robot_dance', 'Dancing toy robot'], ['px3_steering_wheel', 'Steering wheel'], ['px3_tractor_plow', 'Tractor'],
            ['davis_skate-park', 'Skate park']],
  };
  let cat = 'robot', mode = 'sparse';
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

  // ── comparison tabs ──
  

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
