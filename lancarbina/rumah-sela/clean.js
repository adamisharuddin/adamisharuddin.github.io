const root = document.documentElement;
root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)').matches;

const DATA = {
  lme1:   { name: 'LME-1',       area: 'Ikut pelan', room: 'Ikut pelan', budget: 'Ikut pelan' },
  rona:   { name: 'Sela Rona',   area: '1,150 kps',  room: '3 bilik',    budget: 'RM 240k+' },
  rimbun: { name: 'Sela Rimbun', area: '1,400 kps',  room: '4 bilik',    budget: 'RM 298k+' },
  bayu:   { name: 'Sela Bayu',   area: '2,100 kps',  room: '4 bilik',    budget: 'RM 415k+' },
};
const FRAME = [-0.5, 0.12, small ? 1.05 : 0.72, 0, 0.3];
const $ = id => document.getElementById(id);
let picked = 'lme1', scene = null, busy = false;

function show(key) {
  const d = DATA[key]; picked = key;
  $('v-name').textContent = d.name; $('picked').textContent = d.name;
  $('s-area').textContent = d.area; $('s-room').textContent = d.room; $('s-budget').textContent = d.budget;
  document.querySelectorAll('[data-model]').forEach(b => b.setAttribute('aria-pressed', b.dataset.model === key));
}
function home() {
  if (!scene) return;
  if (MODELS_DAE.has(scene.current.model)) scene.frameCustom(...FRAME); else scene.setView('card');
}
const MODELS_DAE = new Set(['lme1']);

document.querySelector('.chips').addEventListener('click', async e => {
  const b = e.target.closest('[data-model]'); if (!b || busy) return;
  show(b.dataset.model);
  if (!scene) return;
  busy = true;
  try { await scene.setModel(b.dataset.model); home(); } finally { busy = false; }
});
document.querySelector('.mood').addEventListener('click', async e => {
  const b = e.target.closest('[data-mood]'); if (!b || busy) return;
  document.querySelectorAll('[data-mood]').forEach(x => x.setAttribute('aria-pressed', x === b));
  if (!scene) return;
  busy = true;
  try { await scene.setMood(b.dataset.mood); } finally { busy = false; }
});
$('reset').addEventListener('click', home);
$('spin').addEventListener('click', e => {
  if (!scene?.controls) return;
  const on = !scene.controls.autoRotate;
  scene.controls.autoRotate = on; e.currentTarget.setAttribute('aria-pressed', on);
});

$('siteForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const msg = [
    'Salam Rumah Sela, saya mahu semakan awal:',
    `- Model: ${DATA[picked].name}`,
    `- Daerah: ${f.get('daerah')}`,
    `- Status tanah: ${f.get('tanah')}`,
    `- Bajet bina: ${f.get('bajet')}`,
    `- Jangka mula: ${f.get('mula')}`,
  ].join('\n');
  window.open(`https://wa.me/60123456789?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
});

async function boot3d() {
  const canvas = $('house3d');
  try {
    const { createScene } = await import('./assets/scene.js');
    scene = await createScene(canvas, {
      interactive: true, autoRotate: !reduce,
      pixelRatio: Math.min(devicePixelRatio, small ? 1.5 : 2), shadowSize: small ? 1024 : 2048,
      fov: small ? 40 : 30, model: 'lme1', small, frame: FRAME, houseView: 'card',
    });
    canvas.style.touchAction = 'pan-y';
    if (reduce) $('spin').setAttribute('aria-pressed', 'false');
    addEventListener('resize', () => scene.resize());
    new IntersectionObserver(([e]) => e.isIntersecting ? scene.start() : scene.stop()).observe(canvas);
    scene.start();
    if (picked !== 'lme1') { await scene.setModel(picked); home(); }
    requestAnimationFrame(() => canvas.classList.add('ready'));
  } catch (err) {
    console.warn('3D unavailable, showing the still render', err);
    document.querySelector('.tools').hidden = true;
    document.querySelector('.mood').hidden = true;
  }
}
const hasGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
if (hasGL) ('requestIdleCallback' in window ? requestIdleCallback(boot3d, { timeout: 1200 }) : setTimeout(boot3d, 300));
