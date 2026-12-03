const root = document.documentElement;
root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = { lme1: 'LME-1', rona: 'Sela Rona', rimbun: 'Sela Rimbun', bayu: 'Sela Bayu' };
let picked = 'lme1';

// headline + entrances
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target;
  if (el.classList.contains('group')) el.querySelectorAll('.item').forEach((it, i) => it.style.transitionDelay = `${i * 70}ms`);
  if (el.classList.contains('row-scroll')) el.querySelectorAll('li').forEach((it, i) => it.style.transitionDelay = `${i * 80}ms`);
  el.classList.add('in'); io.unobserve(el);
}), { threshold: 0.15 });
document.querySelectorAll('[data-in], .row-scroll').forEach(el => {
  const sib = el.parentElement ? [...el.parentElement.querySelectorAll(':scope > [data-in]')] : [];
  const i = sib.indexOf(el); if (i > 0) el.style.setProperty('--d', `${Math.min(i, 4) * 80}ms`);
  io.observe(el);
});

// picked model shows in the form and the price list
function pick(m) {
  picked = m;
  document.getElementById('pickedModel').textContent = NAMES[m];
  document.querySelectorAll('.item[data-model]').forEach(it => it.classList.toggle('picked', it.dataset.model === m));
}
pick('lme1');

// live 3D hero
const canvas = document.getElementById('hero3d');
const controls = document.getElementById('controls');
let scene = null, busy = false;
const small = innerWidth < 860;
function press(group, attr, val) {
  controls.querySelectorAll(`[data-${attr}]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === val)));
}
controls.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.model) { press(null, 'model', b.dataset.model); pick(b.dataset.model); if (scene && !busy) { busy = true; try { await scene.setModel(b.dataset.model); if (small && !b.dataset.model.startsWith('lme')) scene.setView({ pos: [-21, 5, 31], target: [1.5, 2.2, 0] }); } finally { busy = false; } } }
  if (b.dataset.mood) { press(null, 'mood', b.dataset.mood); if (scene && !busy) { busy = true; await scene.setMood(b.dataset.mood); busy = false; } }
});

async function boot3d() {
  try {
    const { createScene } = await import('./assets/scene.js');
    scene = await createScene(canvas, { interactive: true, autoRotate: !reduce, pixelRatio: Math.min(devicePixelRatio, small ? 1.5 : 2), shadowSize: small ? 1024 : 2048, fov: small ? 48 : 32, model: 'lme1', small });
    canvas.style.touchAction = 'pan-y';
    addEventListener('resize', () => scene.resize());
    // render only while the hero is on screen
    new IntersectionObserver(([e]) => e.isIntersecting ? scene.start() : scene.stop()).observe(canvas);
    scene.start();
    requestAnimationFrame(() => canvas.classList.add('ready'));
  } catch (err) {
    console.warn('3D unavailable, showing the still render', err);
    controls.querySelectorAll('.seg').forEach(s => s.hidden = true);
  }
}
const hasGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
if (hasGL) ('requestIdleCallback' in window ? requestIdleCallback(boot3d, { timeout: 1200 }) : setTimeout(boot3d, 300));
else { controls.querySelectorAll('.seg').forEach(s => s.hidden = true); }

// spec list: active row swaps the sticky picture
const specImg = document.getElementById('specImg');
const rows = [...document.querySelectorAll('.spec-list li')];
function activate(li) {
  if (li.classList.contains('on')) return;
  rows.forEach(r => r.classList.toggle('on', r === li));
  specImg.style.opacity = 0;
  const next = new Image(); next.src = li.dataset.img;
  next.decode().catch(() => {}).then(() => { specImg.src = li.dataset.img; specImg.alt = li.dataset.alt; specImg.style.opacity = 1; });
}
specImg.alt = rows[0].dataset.alt;
rows.forEach(li => {
  li.addEventListener('mouseenter', () => activate(li));
  li.addEventListener('focus', () => activate(li));
  li.addEventListener('click', () => activate(li));
});
const mid = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && activate(e.target)), { rootMargin: '-45% 0px -45% 0px' });
rows.forEach(li => mid.observe(li));

// drag row
const track = document.getElementById('track'), bar = document.getElementById('bar');
const upd = () => { const max = track.scrollWidth - track.clientWidth; bar.style.width = `${max > 0 ? Math.max(8, (track.scrollLeft / max) * 100) : 100}%`; };
track.addEventListener('scroll', upd, { passive: true }); upd();
const stepW = () => track.querySelector('li').getBoundingClientRect().width + 32;
document.getElementById('prev').addEventListener('click', () => track.scrollBy({ left: -stepW(), behavior: 'smooth' }));
document.getElementById('next').addEventListener('click', () => track.scrollBy({ left: stepW(), behavior: 'smooth' }));
let drag = null;
track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX, s: track.scrollLeft }; track.style.scrollSnapType = 'none'; });
addEventListener('pointermove', e => { if (drag) track.scrollLeft = drag.s - (e.clientX - drag.x); });
addEventListener('pointerup', () => { if (drag) { drag = null; track.style.scrollSnapType = ''; } });

// form → WhatsApp summary (demo number)
document.getElementById('siteForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const text = [
    'Salam Rumah Sela, saya mahu semak tapak.',
    `Daerah: ${f.get('daerah')}`,
    `Status tanah: ${f.get('tanah')}`,
    `Bajet: ${f.get('bajet')}`,
    `Mula: ${f.get('mula')}`,
    `Model: ${NAMES[picked]}`,
  ].join('\n');
  window.open(`https://wa.me/60123456789?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
});
