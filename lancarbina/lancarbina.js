(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));

  // entrances
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll('[data-in]').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-in'));
    const i = sibs.indexOf(el); if (i > 0) el.style.setProperty('--d', `${Math.min(i, 4) * 80}ms`);
    io.observe(el);
  });

  // hero reel
  const reel = [...document.querySelectorAll('.reel img')];
  let r = 0;
  if (!reduce && reel.length > 1) setInterval(() => {
    reel[r].classList.remove('on'); r = (r + 1) % reel.length; reel[r].classList.add('on');
  }, 3400);

  // quote calculator
  const st = { n: 1, v: 0 };
  const LIM = { n: [1, 8], v: [0, 8] };
  const fmt = x => x.toLocaleString('en-MY');
  const rowsEl = document.getElementById('rows');
  const care = document.getElementById('care');
  function price() {
    const rows = [['Website, rumah pertama dan kit iklan', 3000]];
    if (st.n >= 2) rows.push([`Rumah tambahan × ${st.n - 1}`, 1000 * (st.n - 1)]);
    if (st.n >= 3) rows.push(['Potongan pakej tiga rumah', -500]);
    if (st.v > 0) rows.push([`Variasi × ${st.v}`, 500 * st.v]);
    return rows;
  }
  function render() {
    const rows = price();
    const total = rows.reduce((a, [, x]) => a + x, 0);
    rowsEl.innerHTML = rows.map(([t, x]) => `<li><span>${t}</span><span>${x < 0 ? '−' : ''}${fmt(Math.abs(x))}</span></li>`).join('');
    document.getElementById('total').textContent = fmt(total);
    document.getElementById('o-n').textContent = st.n;
    document.getElementById('o-v').textContent = st.v;
    document.getElementById('monthly').hidden = !care.checked;
    document.querySelectorAll('.step button').forEach(b => {
      const k = b.dataset.k, d = +b.dataset.d;
      b.disabled = d < 0 ? st[k] <= LIM[k][0] : st[k] >= LIM[k][1];
    });
    const msg = [
      'Salam LancarBina, saya mahu sebut harga ini:',
      ...rows.map(([t, x]) => `- ${t}: RM ${x < 0 ? '-' : ''}${fmt(Math.abs(x))}`),
      `Jumlah: RM ${fmt(total)}`,
      care.checked ? 'Jagaan bulanan: RM 120 sebulan' : '',
    ].filter(Boolean).join('\n');
    document.getElementById('sendQuote').href = `https://wa.me/60123456789?text=${encodeURIComponent(msg)}`;
  }
  document.getElementById('opts').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    const k = b.dataset.k; st[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], st[k] + +b.dataset.d)); render();
  });
  care.addEventListener('change', render);
  render();

  // one frame, three distances
  const zoom = document.querySelector('.zoom');
  const marks = [...document.querySelectorAll('.zoom-marks i')];
  const zo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) zoom.dataset.stage = e.target.dataset.z; }), { rootMargin: '-50% 0px -50% 0px' });
  marks.forEach(m => zo.observe(m));
  zoom.dataset.stage = '0';
})();
