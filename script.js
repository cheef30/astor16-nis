(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PHONE = '38163402541';

  const top = $('.top');
  addEventListener('scroll', () => top.classList.toggle('lined', scrollY > 10), { passive: true });

  // ---------- language ----------
  let lang = 'sr';
  try { lang = localStorage.getItem('a16-lang') || 'sr'; } catch (e) {}
  const T = {
    sr: { months: ['januar','februar','mart','april','maj','jun','jul','avgust','septembar','oktobar','novembar','decembar'], dow: ['Pon','Uto','Sre','Čet','Pet','Sub','Ned'],
      pickIn: 'Izaberite dan dolaska.', pickOut: 'Sada izaberite dan odlaska.', busy: 'U tom periodu je zauzeto, izaberite druge datume.',
      sum: (a, b, n) => `${a} do ${b}, ${n} ${n === 1 ? 'noć' : (n < 5 ? 'noći' : 'noći')}` },
    en: { months: ['January','February','March','April','May','June','July','August','September','October','November','December'], dow: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      pickIn: 'Pick your arrival day.', pickOut: 'Now pick your departure day.', busy: 'Those dates are taken, please choose others.',
      sum: (a, b, n) => `${a} to ${b}, ${n} ${n === 1 ? 'night' : 'nights'}` }
  };
  const setLang = (l) => {
    lang = l; document.documentElement.lang = l;
    $$('[data-sr]').forEach(el => { el.textContent = el.dataset[l]; });
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    try { localStorage.setItem('a16-lang', l); } catch (e) {}
    render(); updateSum();
  };
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  // ---------- calendar (sample occupancy, relative to today) ----------
  const day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const key = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const busy = new Set();
  [[1, 3], [6, 8], [12, 15], [19, 20], [26, 30], [34, 36], [41, 45], [50, 51], [57, 60], [66, 69], [75, 77], [83, 85]]
    .forEach(([a, b]) => { for (let i = a; i < b; i++) busy.add(key(add(day0, i))); });

  let view = new Date(day0.getFullYear(), day0.getMonth(), 1);
  let inD = null, outD = null, msg = '';
  const grid = $('#calDays'), title = $('#calTitle'), dow = $('#calDow');
  const maxView = new Date(day0.getFullYear(), day0.getMonth() + 3, 1);

  function render() {
    const t = T[lang];
    title.textContent = t.months[view.getMonth()] + ' ' + view.getFullYear();
    dow.innerHTML = t.dow.map(d => `<span>${d}</span>`).join('');
    grid.innerHTML = '';
    const first = (view.getDay() + 6) % 7;
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let i = 0; i < first; i++) grid.insertAdjacentHTML('beforeend', '<span class="d empty"></span>');
    for (let n = 1; n <= days; n++) {
      const d = new Date(view.getFullYear(), view.getMonth(), n);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'd'; b.textContent = n;
      if (d < day0) { b.classList.add('past'); b.disabled = true; }
      else if (busy.has(key(d))) { b.classList.add('busy'); b.disabled = true; b.setAttribute('aria-label', n + ' (zauzeto)'); }
      else b.addEventListener('click', () => pick(d));
      if (inD && +d === +inD) b.classList.add('sel');
      if (outD && +d === +outD) b.classList.add('sel');
      if (inD && outD && d > inD && d < outD) b.classList.add('in-range');
      grid.appendChild(b);
    }
    $('.cal-prev').disabled = view <= new Date(day0.getFullYear(), day0.getMonth(), 1);
    $('.cal-next').disabled = view >= maxView;
  }
  function freeBetween(a, b) { for (let d = new Date(a); d < b; d = add(d, 1)) if (busy.has(key(d))) return false; return true; }
  function pick(d) {
    msg = '';
    if (!inD || outD || d <= inD) { inD = d; outD = null; }
    else if (freeBetween(inD, d)) outD = d;
    else { msg = 'busy'; inD = d; outD = null; }
    render(); updateSum();
  }
  const fmt = d => d.getDate() + '. ' + T[lang].months[d.getMonth()].slice(0, 3) + '.';
  function updateSum() {
    const t = T[lang], p = $('#calSum'), btn = $('#calSend');
    if (msg === 'busy') p.textContent = t.busy;
    else if (inD && outD) p.textContent = t.sum(fmt(inD), fmt(outD), Math.round((outD - inD) / 864e5));
    else p.textContent = inD ? t.pickOut : t.pickIn;
    btn.disabled = !(inD && outD);
  }
  $('.cal-prev').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  $('.cal-next').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  $('#calSend').addEventListener('click', () => {
    if (!(inD && outD)) return;
    const n = Math.round((outD - inD) / 864e5), g = $('#calGuests').value;
    const d = x => x.toLocaleDateString('sr-RS');
    const text = lang === 'en'
      ? `Hello! I would like to stay at Astor16.\nCheck-in: ${d(inD)}\nCheck-out: ${d(outD)} (${n} ${n === 1 ? 'night' : 'nights'})\nGuests: ${g}`
      : `Dobar dan! Zanima me smeštaj u Astor16.\nDolazak: ${d(inD)}\nOdlazak: ${d(outD)} (noćenja: ${n})\nBroj gostiju: ${g}`;
    window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  // ---------- lightbox ----------
  const lb = $('#lb'), img = $('#lbImg'), shots = $$('.g'); let i = 0;
  const show = k => { i = (k + shots.length) % shots.length; img.src = shots[i].dataset.full; img.alt = $('img', shots[i]).alt; };
  shots.forEach((b, k) => b.addEventListener('click', () => { show(k); lb.showModal(); }));
  $('.lb-x').addEventListener('click', () => lb.close());
  $('.lb-p').addEventListener('click', () => show(i - 1));
  $('.lb-n').addEventListener('click', () => show(i + 1));
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  addEventListener('keydown', e => { if (!lb.open) return; if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });

  $('#yr').textContent = new Date().getFullYear();
  if (lang !== 'sr') setLang(lang); else { render(); updateSum(); }
})();
