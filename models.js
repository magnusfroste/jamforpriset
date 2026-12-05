'use strict';
// Jämförpriset – the live models, one per station. Each model has the same small interface for the round in
// app.js: free() (explore), idle() (rest while the pupil thinks), set(state) (show a task, the answer hidden or
// not), note(text) and get() (for the challenges). Everything is drawn here in SVG and CSS.

const SVGNS = 'http://www.w3.org/2000/svg';
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const niceStep = (max) => { const raw = max / 5, e = 10 ** Math.floor(Math.log10(raw)); for (const m of [1, 2, 2.5, 5, 10]) if (m * e >= raw) return m * e; return 10 * e; };

// ---------- sliders with − and + (exact values are easy to hit with a finger) ----------
function controls(host, defs, onChange) {
  host.innerHTML = defs.map((d) => `<div class="ctl" data-k="${d.k}"><div class="ctlhead"><span>${d.label}</span><output></output></div>
    <div class="ctlrow"><button type="button" class="key step" data-d="-1" aria-label="${d.label}: minska">−</button>
    <input type="range" min="${d.min}" max="${d.max}" step="${d.step}" aria-label="${d.label}"><button type="button" class="key step" data-d="1" aria-label="${d.label}: öka">+</button></div></div>`).join('');
  const C = {};
  for (const d of defs) {
    const box = host.querySelector(`[data-k="${d.k}"]`), inp = box.querySelector('input'), out = box.querySelector('output');
    C[d.k] = { d, box, inp, out, show() { out.textContent = d.fmt(+inp.value); } };
    inp.addEventListener('input', () => { C[d.k].show(); onChange(d.k); });
    box.querySelectorAll('.step').forEach((b) => b.addEventListener('click', () => {
      const v = Math.min(d.max, Math.max(d.min, Math.round((+inp.value + +b.dataset.d * d.step) * 1000) / 1000));
      if (v !== +inp.value) { inp.value = v; C[d.k].show(); onChange(d.k); }
    }));
  }
  return {
    get() { const o = {}; for (const k in C) o[k] = +C[k].inp.value; return o; },
    set(vals) { for (const k in vals) if (C[k]) { C[k].inp.value = vals[k]; C[k].show(); } },
    lock(keys = []) { for (const k in C) { const off = keys === true || keys.includes(k); C[k].box.classList.toggle('locked', off); C[k].inp.disabled = off; C[k].box.querySelectorAll('button').forEach((b) => { b.disabled = off; }); } },
  };
}

// =========================================================================================
// Station 1: the bar and the triangle (del = andel · helhet)
// =========================================================================================
function AndelModel(el) {
  const body = el.querySelector('.mbody');
  body.innerHTML = `<p class="tlabel">Helheten, delen och andelen</p>
    <svg class="barsvg" viewBox="0 0 400 128" role="img" aria-label="En stapel: hela stapeln är helheten, 100 procent. Den färgade biten är delen."></svg>
    <div class="row unk" role="group" aria-label="Vad är okänt?"><span class="tlabel">Okänt:</span>${[['del', 'Delen'], ['andel', 'Andelen'], ['helhet', 'Helheten']].map(([k, t]) => `<button type="button" class="chip tog" data-u="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
    <div class="trirow"><svg class="trisvg" viewBox="0 0 240 132" role="img" aria-label="Triangeln: delen överst, andelen och helheten under. Täck det okända."></svg><p class="calc" aria-live="polite"></p></div>
    <div class="ctls"></div><p class="mnote"></p>`;
  const bar = body.querySelector('.barsvg'), tri = body.querySelector('.trisvg'), calc = body.querySelector('.calc'), note = body.querySelector('.mnote'), unk = body.querySelector('.unk');
  let unknown = 'del', fixed = null;
  const C = controls(body.querySelector('.ctls'), [
    { k: 'H', label: 'Helheten', min: 20, max: 800, step: 20, fmt: (v) => kr(v) },
    { k: 'p', label: 'Andelen', min: 0, max: 100, step: 5, fmt: (v) => `${v} %` }], () => { fixed = null; draw(); });
  unk.addEventListener('click', (e) => { const b = e.target.closest('[data-u]'); if (!b || b.disabled) return; unknown = b.dataset.u; draw(); });
  function draw() {
    const s = fixed || { ...C.get(), unit: 'kr', hide: false };
    const { H, p, unit, hide } = s, D = Math.round(p * 10) * H / 1000, u = (x) => unitOf(unit, x);
    const qD = hide && unknown === 'del', qP = hide && unknown === 'andel', qH = hide && unknown === 'helhet';
    unk.querySelectorAll('[data-u]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.u === unknown)));
    const x0 = 14, x1 = 386, xb = x0 + (x1 - x0) * p / 100, cx = Math.min(x1 - 40, Math.max(x0 + 40, xb));
    bar.innerHTML = `<text class="lab" x="${cx}" y="18" text-anchor="middle">${qD ? 'delen ?' : `delen ${u(D)}`}</text>
      <rect class="whole" x="${x0}" y="28" width="${x1 - x0}" height="40" rx="7"/>${p > 0 ? `<rect class="part${qD ? ' q' : ''}" x="${x0}" y="28" width="${xb - x0}" height="40" rx="7"/>` : ''}
      <line class="tick" x1="${xb}" x2="${xb}" y1="22" y2="74"/>
      <text class="ax" x="${x0}" y="88">0 %</text><text class="ax" x="${x1}" y="88" text-anchor="end">100 %</text>
      <text class="lab" x="${cx}" y="104" text-anchor="middle">${qP ? 'andelen ?' : `andelen ${pc(p)}`}</text>
      <text class="lab" x="200" y="124" text-anchor="middle">helheten ${qH ? '?' : u(H)} = 100 %</text>`;
    const box = (k, x, y, label) => `<g class="tv${unknown === k ? ' unk' : ''}"><rect x="${x - 38}" y="${y - 17}" width="76" height="26" rx="8"/><text x="${x}" y="${y + 1}" text-anchor="middle">${label}${unknown === k ? ' ?' : ''}</text></g>`;
    tri.innerHTML = `<polygon class="tri" points="120,4 4,128 236,128"/><line class="tline" x1="62" y1="66" x2="178" y2="66"/><line class="tline" x1="120" y1="66" x2="120" y2="128"/>
      ${box('del', 120, 48, 'Delen')}${box('andel', 72, 104, 'Andelen')}${box('helhet', 168, 104, 'Helheten')}<text class="op" x="120" y="100" text-anchor="middle">·</text>`;
    const P = num(p / 100), end = (q, v) => (q ? '?' : v);
    calc.innerHTML = unknown === 'del' ? `<b>Delen = andelen · helheten</b><br>= ${P} · ${num(H)} = ${end(qD, u(D))}`
      : unknown === 'andel' ? `<b>Andelen = delen / helheten</b><br>= ${num(D)} / ${num(H)} = ${end(qP, `${num(p / 100)} = ${pc(p)}`)}`
        : p === 0 ? '<b>Helheten = delen / andelen</b><br>Med andelen 0 % går det inte att räkna ut helheten.' : `<b>Helheten = delen / andelen</b><br>= ${num(D)} / ${P} = ${end(qH, u(H))}`;
  }
  return {
    free() { el.classList.remove('idle'); fixed = null; C.lock([]); unk.querySelectorAll('button').forEach((b) => { b.disabled = false; }); unknown = 'del'; C.set({ H: 240, p: 35 }); draw(); note.textContent = 'Dra i reglagen. Tryck på det som ska vara okänt – triangeln visar hur du räknar ut det.'; },
    idle() { el.classList.add('idle'); note.textContent = 'Modellen vilar medan du tänker. Efter svaret visar den uppgiften.'; },
    set(st) { if (st.free) { this.free(); unknown = st.unknown || unknown; C.set({ H: st.H, p: st.p }); draw(); note.textContent = 'Modellen visar nu gissningen. Ändra och testa vidare.'; return; }
      el.classList.remove('idle'); fixed = { unit: 'kr', hide: false, ...st }; unknown = st.unknown || unknown; C.lock(true); unk.querySelectorAll('button').forEach((b) => { b.disabled = !!st.hide; }); draw(); note.textContent = st.hide ? 'Stapeln och triangeln visar uppgiften. Vad är okänt?' : ''; },
    note(t) { note.textContent = t; },
    get() { return { ...(fixed || C.get()), unknown }; },
  };
}

// =========================================================================================
// Station 2: a hundred squares – procent, decimaltal och bråk
// =========================================================================================
const FCHIPS = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [1, 8], [3, 8], [1, 10], [1, 20], [1, 3], [2, 3]];
function GridModel(el) {
  const body = el.querySelector('.mbody');
  body.innerHTML = `<p class="tlabel">Hundra rutor – dra med fingret</p><div class="grid100" role="img" aria-label="Ett rutnät med 100 rutor"></div>
    <div class="row fchips" role="group" aria-label="Välj ett bråk">${FCHIPS.map(([n, d]) => `<button type="button" class="chip" data-n="${n}" data-d="${d}" aria-label="${n} delat med ${d}">${frac(n, d)}</button>`).join('')}<button type="button" class="chip ghost" data-n="0" data-d="1" aria-label="Töm rutnätet">↺</button></div>
    <div class="forms"><div class="form"><span>Bråk</span><b class="f-fr"></b></div><div class="form"><span>Decimaltal</span><b class="f-dec"></b></div><div class="form"><span>Procent</span><b class="f-pc"></b></div></div>
    <p class="mnote"></p>`;
  const grid = body.querySelector('.grid100'), note = body.querySelector('.mnote'), chips = body.querySelector('.fchips');
  const cells = []; for (let i = 0; i < 100; i++) { const c = document.createElement('span'); c.className = 'sq'; grid.append(c); cells.push(c); }
  let n = 0, d = 1, hide = false, locked = false, drag = false;
  function draw() {
    const v = 100 * n / d, g = gcd(n, d) || 1, rn = n / g, rd = d / g;
    cells.forEach((c, i) => { const part = Math.max(0, Math.min(1, v - i)); c.className = 'sq' + (part >= 1 ? ' on' : ''); c.style.background = part > 0 && part < 1 ? `linear-gradient(90deg, var(--part) ${part * 100}%, #fff ${part * 100}%)` : ''; });
    const ends = (n * 10000) % d === 0;                    // ends within four decimals
    const pcExact = (n * 10000) % d === 0;
    body.querySelector('.f-fr').innerHTML = hide ? '?' : rn === 0 ? '0' : rd === 1 ? String(rn) : frac(rn, rd);
    body.querySelector('.f-dec').textContent = hide ? '?' : ends ? num(n / d) : `${nd(n / d, 3)}…`;
    body.querySelector('.f-pc').textContent = hide ? '?' : pcExact ? pc(v) : `≈ ${nd(v, 1)} %`;
    grid.setAttribute('aria-label', `Ett rutnät med 100 rutor. ${nd(v, 2)} rutor är färgade.`);
    if (!hide && !locked) note.textContent = Number.isInteger(v) ? `${v} rutor av 100 = ${v} hundradelar.` : `${nd(v, 2)} rutor av 100${(v * 100) % 1 ? ' – det går inte jämnt ut på 100 rutor.' : '.'}`;
  }
  function at(e) {
    const r = grid.getBoundingClientRect(), col = Math.min(9, Math.max(0, Math.floor((e.clientX - r.left) / r.width * 10))), row = Math.min(9, Math.max(0, Math.floor((e.clientY - r.top) / r.height * 10)));
    const k = row * 10 + col + 1; const cur = 100 * n / d;
    if (e.type === 'pointerdown' && k === 1 && cur === 1) { n = 0; d = 1; } else { n = k; d = 100; }
    draw();
  }
  grid.addEventListener('pointerdown', (e) => { if (locked) return; drag = true; grid.setPointerCapture?.(e.pointerId); at(e); });
  grid.addEventListener('pointermove', (e) => { if (drag && !locked) at(e); });
  const stop = () => { drag = false; }; grid.addEventListener('pointerup', stop); grid.addEventListener('pointercancel', stop);
  chips.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b || locked) return; n = +b.dataset.n; d = +b.dataset.d; draw(); });
  return {
    free() { el.classList.remove('idle'); locked = false; hide = false; chips.hidden = false; n = 3; d = 8; draw(); note.textContent = 'Dra med fingret över rutorna – eller tryck på ett bråk. Samma mängd står som bråk, decimaltal och procent.'; },
    idle() { el.classList.add('idle'); note.textContent = 'Modellen vilar medan du tänker. Efter svaret visar den uppgiften.'; },
    set(st) { if (st.free) { this.free(); n = st.n; d = st.d; draw(); note.textContent = 'Modellen visar nu gissningen. Ändra och testa vidare.'; return; }
      el.classList.remove('idle'); locked = true; chips.hidden = true; hide = !!st.hide; n = st.n; d = st.d; draw(); note.textContent = hide ? 'Rutnätet visar mängden. Hur skrivs den?' : 'Rutnätet visar svaret.'; },
    note(t) { note.textContent = t; },
    get() { return { n, d }; },
  };
}

// =========================================================================================
// Station 3: the change factor – bars before and after, forwards and backwards
// =========================================================================================
function FactorModel(el) {
  const body = el.querySelector('.mbody');
  body.innerHTML = `<p class="tlabel">Före och efter</p><svg class="facsvg" viewBox="0 0 400 236" role="img" aria-label="Staplar för värdet före och efter förändringen"></svg>
    <p class="summary" aria-live="polite"></p><div class="ctls"></div>
    <div class="row tools"><button type="button" class="chip tog two" aria-pressed="false">Två steg</button></div><p class="mnote"></p>`;
  const svg = body.querySelector('svg'), sum = body.querySelector('.summary'), note = body.querySelector('.mnote'), twoBtn = body.querySelector('.two');
  let fixed = null, two = false;
  const sgn = (v) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)} %`;
  const C = controls(body.querySelector('.ctls'), [
    { k: 'old', label: 'Värdet före', min: 100, max: 2000, step: 50, fmt: (v) => kr(v) },
    { k: 'p1', label: 'Förändring', min: -80, max: 100, step: 5, fmt: sgn },
    { k: 'p2', label: 'Steg 2', min: -80, max: 100, step: 5, fmt: sgn }], () => { fixed = null; draw(); });
  twoBtn.addEventListener('click', () => { if (fixed) return; two = !two; twoBtn.setAttribute('aria-pressed', String(two)); draw(); });
  function draw() {
    const g = C.get(), s = fixed || { old: g.old, steps: two ? [g.p1, g.p2] : [g.p1] }, hide = fixed?.hide;
    body.querySelector('[data-k="p2"]').hidden = !!fixed || !two;
    const vals = [s.old]; for (const p of s.steps) vals.push(vals[vals.length - 1] * (100 + p) / 100);
    const n = vals.length, max = Math.max(...vals) * 1.12, base = 196, top = 26, sc = (v) => (base - top) * v / max;
    const w = n === 2 ? 100 : 76, gap = (400 - n * w) / (n + 1), xs = vals.map((_, i) => gap + i * (w + gap));
    const lab = (i) => (hide === 'old' && i === 0 ? '?' : hide === 'new' && i === n - 1 ? '?' : kr(vals[i]));
    let g2 = `<line class="base" x1="8" x2="392" y1="${base}" y2="${base}"/><line class="hundred" x1="8" x2="392" y1="${base - sc(s.old)}" y2="${base - sc(s.old)}"/><text class="ax" x="392" y="${base - sc(s.old) - 5}" text-anchor="end">100 %</text>`;
    vals.forEach((v, i) => {
      const h = sc(v), x = xs[i], q = lab(i) === '?';
      g2 += `<rect class="${i === 0 ? 'before' : 'after'}${q ? ' q' : ''}" x="${x}" y="${base - h}" width="${w}" height="${h}" rx="6"/>
        <text class="val" x="${x + w / 2}" y="${base - h - 7}" text-anchor="middle">${lab(i)}</text>
        <text class="ax" x="${x + w / 2}" y="${base + 16}" text-anchor="middle">${i === 0 ? 'Före' : n === 2 ? 'Efter' : `Efter steg ${i}`}</text>
        <text class="ax" x="${x + w / 2}" y="${base + 32}" text-anchor="middle">${hide === 'p' && i > 0 ? '? %' : i === 0 ? '100 %' : pc(100 * v / s.old)}</text>`;
      if (i > 0) {
        const xa = xs[i - 1] + w + 4, xb = x - 4, ym = base - Math.max(sc(vals[i - 1]), h) / 2 - 10, f = hide === 'p' ? '?' : fac(s.steps[i - 1]);
        g2 += `<path class="arrow" d="M${xa} ${ym} L${xb} ${ym}"/><path class="arrowhead" d="M${xb - 7} ${ym - 5} L${xb} ${ym} L${xb - 7} ${ym + 5}"/><text class="fac" x="${(xa + xb) / 2}" y="${ym - 7}" text-anchor="middle">· ${f}</text>
          <path class="arrow back" d="M${xb} ${ym + 20} L${xa} ${ym + 20}"/><path class="arrowhead back" d="M${xa + 7} ${ym + 15} L${xa} ${ym + 20} L${xa + 7} ${ym + 25}"/><text class="fac back" x="${(xa + xb) / 2}" y="${ym + 37}" text-anchor="middle">/ ${f}</text>`;
      }
    });
    svg.innerHTML = g2;
    const F = s.steps.reduce((a, p) => a * (100 + p) / 100, 1), ch = Math.round((F - 1) * 1e6) / 1e4;
    if (hide) { sum.innerHTML = hide === 'p' ? 'Före och efter är kända. Vilken är faktorn – och förändringen i procent?' : hide === 'old' ? 'Värdet före är okänt. Gå baklänges: dela med faktorn.' : 'Värdet efter är okänt. Gå framåt: multiplicera med faktorn.'; return; }
    sum.innerHTML = n === 2
      ? `Faktorn <b>${fac(s.steps[0])}</b> = ${100 + s.steps[0]} % → ${s.steps[0] === 0 ? 'ingen förändring' : `${s.steps[0] > 0 ? 'ökning' : 'minskning'} med ${Math.abs(s.steps[0])} %`}.<br>Framåt: ${num(s.old)} · ${fac(s.steps[0])} = ${num(vals[1])}. Baklänges: ${num(vals[1])} / ${fac(s.steps[0])} = ${num(s.old)}.`
      : `${s.steps.map(fac).join(' · ')} = <b>${nd(F, 4)}</b> → totalt ${ch === 0 ? 'ingen förändring' : `${ch > 0 ? 'ökning' : 'minskning'} med ${pc(Math.abs(ch))}`}${s.steps[0] + s.steps[1] !== 0 || ch !== 0 ? ` – inte ${sgn(s.steps[0] + s.steps[1])}` : ''}.`;
  }
  return {
    free() { el.classList.remove('idle'); fixed = null; C.lock([]); twoBtn.disabled = false; two = false; twoBtn.setAttribute('aria-pressed', 'false'); C.set({ old: 400, p1: 25, p2: -20 }); draw(); note.textContent = 'Ändra förändringen och se faktorn. Tryck Två steg och testa +20 % och sedan −20 %.'; },
    idle() { el.classList.add('idle'); note.textContent = 'Modellen vilar medan du tänker. Efter svaret visar den uppgiften.'; },
    set(st) { if (st.free) { this.free(); two = st.steps.length > 1; twoBtn.setAttribute('aria-pressed', String(two)); C.set({ old: st.old, p1: st.steps[0], p2: st.steps[1] ?? -20 }); draw(); note.textContent = 'Modellen visar nu gissningen. Ändra och testa vidare.'; return; }
      el.classList.remove('idle'); fixed = { ...st }; C.lock(true); twoBtn.disabled = true; draw(); note.textContent = st.hide ? 'Modellen visar uppgiften – utan svaret.' : ''; },
    note(t) { note.textContent = t; },
    get() { return fixed || C.get(); },
  };
}

// =========================================================================================
// Station 4: the shelf – packages with price, size and comparison price
// =========================================================================================
// the packages, drawn so that they are recognisable: an oat box, a pasta bag, a juice carton, an egg box ...
function pkgArt(id, S) {
  const p = PROD[id], sizes = Object.keys(p.sizes).map(Number), mx = Math.max(...sizes), k = id === 'agg' || id === 'ost' ? 1 : 0.5 + 0.5 * Math.sqrt(Math.min(1, S / mx));
  const wrap = (inner, w = 100) => `<svg class="art" viewBox="0 0 ${w} 130" aria-hidden="true"><g transform="translate(${w / 2} 128) scale(${k}) translate(${-w / 2} -128)">${inner}</g></svg>`;
  const label = (y, t, fill = '#fff', size = 12) => `<text x="50" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}">${t}</text>`;
  switch (id) {
    case 'havre': return wrap(`<rect x="20" y="16" width="60" height="112" rx="4" fill="#f3dc9a" stroke="#8a6a2a" stroke-width="3"/><rect x="20" y="16" width="60" height="24" fill="#3f7d3a"/>${label(33, 'Havre')}<text x="50" y="92" text-anchor="middle" font-size="34">🌾</text>`);
    case 'pasta': return wrap(`<path d="M24 22 L76 22 L82 128 L18 128 Z" fill="#fdf3cf" stroke="#b58a2a" stroke-width="3"/><rect x="24" y="22" width="52" height="16" fill="#1f5fa8"/>${label(34, 'Pasta')}${[[34, 62], [56, 70], [40, 90], [62, 96], [46, 112], [30, 104], [66, 116]].map(([x, y], i) => `<rect x="${x - 9}" y="${y - 3}" width="18" height="6" rx="3" fill="#f0c24b" transform="rotate(${(i * 47) % 180 - 60} ${x} ${y})"/>`).join('')}`);
    case 'kaffe': return wrap(`<path d="M22 30 L78 30 L80 128 L20 128 Z" fill="#5a3a22" stroke="#2e1d10" stroke-width="3"/><path d="M22 30 L28 18 L34 30 L40 18 L46 30 L52 18 L58 30 L64 18 L70 30 L76 18 L78 30" fill="#5a3a22" stroke="#2e1d10" stroke-width="2"/>${label(52, 'Kaffe', '#f6e3c4')}<ellipse cx="50" cy="88" rx="12" ry="17" fill="#c98c4e"/><path d="M50 73 C44 84 56 92 50 105" stroke="#5a3a22" stroke-width="3" fill="none"/>`);
    case 'juice': return wrap(`<path d="M22 42 L50 16 L78 42 Z" fill="#f29a1f" stroke="#a85f0a" stroke-width="3"/><rect x="22" y="42" width="56" height="86" fill="#ffb53c" stroke="#a85f0a" stroke-width="3"/><circle cx="62" cy="30" r="6" fill="#2f7d32"/>${label(58, 'Juice', '#6b3a00')}<text x="50" y="104" text-anchor="middle" font-size="30">🍊</text>`);
    case 'mjolk': return wrap(`<path d="M22 42 L50 16 L78 42 Z" fill="#dfeaf6" stroke="#4a6f9a" stroke-width="3"/><rect x="22" y="42" width="56" height="86" fill="#fff" stroke="#4a6f9a" stroke-width="3"/><rect x="22" y="70" width="56" height="22" fill="#2e6db4"/>${label(86, 'Mjölk')}<circle cx="62" cy="30" r="6" fill="#2e6db4"/>`);
    case 'gradde': return wrap(`<path d="M28 50 L50 30 L72 50 Z" fill="#f4ecd8" stroke="#8a7a50" stroke-width="3"/><rect x="28" y="50" width="44" height="78" fill="#fffaf0" stroke="#8a7a50" stroke-width="3"/><rect x="28" y="76" width="44" height="18" fill="#c8a24a"/>${label(89, 'Grädde', '#fff', 10)}`);
    case 'ost': return wrap(`<path d="M10 120 L90 120 L90 78 L10 104 Z" fill="#f6cf4a" stroke="#a37d10" stroke-width="3"/><path d="M10 104 L90 78 L60 60 Z" fill="#fbe08a" stroke="#a37d10" stroke-width="3"/>${[[30, 110], [62, 100], [78, 112], [46, 98]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${4 + (i % 2) * 2}" fill="#e0b12a"/>`).join('')}`);
    case 'agg': {
      const cols = Math.min(8, Math.ceil(S / (S >= 15 ? 3 : 2))), w = Math.max(100, cols * 20 + 20);
      let eggs = ''; for (let i = 0; i < cols; i++) eggs += `<ellipse cx="${20 + i * 20}" cy="${84}" rx="9" ry="12" fill="#f3e3c8" stroke="#a88b5e" stroke-width="2"/>`;
      return `<svg class="art" viewBox="0 0 ${w} 130" aria-hidden="true">${eggs}<path d="M6 92 L${w - 6} 92 L${w - 12} 126 L12 126 Z" fill="#b9c4a8" stroke="#6d7a58" stroke-width="3"/>${Array.from({ length: cols }, (_, i) => `<path d="M${12 + i * 20} 96 q8 12 16 0" stroke="#6d7a58" stroke-width="2" fill="none"/>`).join('')}<text x="${w / 2}" y="${120}" text-anchor="middle" font-size="11" font-weight="700" fill="#3c4630">${S} ägg</text></svg>`;
    }
    default: return '';
  }
}
const SHELF = ['havre', 'juice', 'agg', 'kaffe'];
function ShelfModel(el) {
  const body = el.querySelector('.mbody');
  body.innerHTML = `<p class="tlabel">Hyllan</p><div class="row pchips" role="group" aria-label="Välj vara">${SHELF.map((id) => `<button type="button" class="chip tog" data-p="${id}" aria-pressed="false">${PROD[id].Name}</button>`).join('')}</div>
    <div class="shelf"><div class="pkgs"></div></div><p class="tlabel selname"></p><div class="ctls"></div><p class="mnote"></p>`;
  const pkgs = body.querySelector('.pkgs'), note = body.querySelector('.mnote'), chips = body.querySelector('.pchips'), selname = body.querySelector('.selname'), ctlHost = body.querySelector('.ctls');
  let st = { prod: 'havre', pk: [], sel: 0 }, C = null;
  const J = (c) => jmfOre(PROD[st.prod], c.S, c.P);
  function buildControls() {
    const p = PROD[st.prod], sizes = Object.keys(p.sizes).map(Number);
    C = controls(ctlHost, [
      { k: 'P', label: 'Pris', min: p.price[0], max: p.price[1], step: 0.1, fmt: (v) => kr(Math.round(v * 100) / 100) },
      { k: 'i', label: 'Storlek', min: 0, max: sizes.length - 1, step: 1, fmt: (v) => sizeLabel(p, sizes[v]) }], () => {
      const g = C.get(); st.pk[st.sel] = { S: sizes[g.i], P: Math.round(g.P * 100) }; render();
    });
  }
  function syncControls() {
    const p = PROD[st.prod], sizes = Object.keys(p.sizes).map(Number), c = st.pk[st.sel];
    if (!C || !c) return; C.set({ P: c.P / 100, i: Math.max(0, sizes.indexOf(c.S)) });
    selname.textContent = `Förpackning ${'ABC'[st.sel]}: ändra pris och storlek`;
  }
  function render() {
    const p = PROD[st.prod], Js = st.pk.map(J), min = Math.min(...Js), unitP = per(p);
    chips.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === st.prod)));
    pkgs.innerHTML = st.pk.map((c, i) => {
      const best = !st.hideJ && st.pk.length > 1 && Js[i] - min < 0.5, j = Math.round(Js[i]);
      return `<button type="button" class="pkg${i === st.sel && st.edit ? ' sel' : ''}" data-i="${i}" ${st.edit && (st.only === undefined || st.only === i) ? '' : 'disabled'} aria-label="Förpackning ${'ABC'[i]}: ${sizeLabel(p, c.S)}, ${st.hideP ? 'pris okänt' : kr(c.P / 100)}">
        <span class="letter">${'ABC'[i]}</span>${pkgArt(st.prod, c.S)}
        <span class="tag"><span class="price">${st.hideP ? '? kr' : kr(c.P / 100)}</span><span class="size">${sizeLabel(p, c.S)}</span><span class="jmf">Jmf ${st.hideJ ? '?' : `${Math.abs(Js[i] - j) < 1e-6 ? '' : '≈ '}${kr(j / 100)}`}/${unitP}</span></span>
        ${best ? `<span class="best">✓ Billigast per ${unitP}</span>` : '<span class="best none"></span>'}</button>`;
    }).join('');
  }
  pkgs.addEventListener('click', (e) => { const b = e.target.closest('.pkg'); if (!b || b.disabled) return; st.sel = +b.dataset.i; syncControls(); render(); });
  chips.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; start(b.dataset.p); });
  const START = { havre: [{ S: 750, P: 2490 }, { S: 1500, P: 5200 }, { S: 500, P: 1790 }], juice: [{ S: 1000, P: 2190 }, { S: 1500, P: 2990 }, { S: 250, P: 1290 }], agg: [{ S: 6, P: 2790 }, { S: 12, P: 4590 }, { S: 24, P: 8990 }], kaffe: [{ S: 450, P: 7990 }, { S: 500, P: 8490 }, { S: 1000, P: 16900 }] };
  function start(id) { st = { prod: id, pk: START[id].map((c) => ({ ...c })), sel: 0, edit: true }; buildControls(); syncControls(); ctlHost.hidden = false; selname.hidden = false; render(); }
  return {
    free() { el.classList.remove('idle'); chips.hidden = false; start('havre'); note.textContent = 'Tryck på en förpackning och ändra pris och storlek. Hyllkanten visar jämförpriset – priset per kilo, liter eller styck.'; },
    idle() { el.classList.add('idle'); note.textContent = 'Modellen vilar medan du tänker. Efter svaret visar den uppgiften.'; },
    set(s) {
      if (s.free) { this.free(); st.pk = s.pk.map((c) => ({ ...c })); syncControls(); render(); note.textContent = 'Modellen visar nu gissningen. Ändra och testa vidare.'; return; }
      el.classList.remove('idle'); chips.hidden = true;
      st = { sel: 0, ...s, pk: s.pk.map((c) => ({ ...c })), edit: s.only !== undefined };
      if (st.edit) { st.sel = s.only; buildControls(); syncControls(); }
      ctlHost.hidden = selname.hidden = !st.edit; render();
      note.textContent = s.hideJ || s.hideP ? 'Hyllan visar uppgiften – räkna ut det som saknas.' : st.edit ? `Ändra förpackning ${'ABC'[s.only]} och tryck Kontrollera.` : '';
    },
    note(t) { note.textContent = t; },
    get() { return { prod: st.prod, pk: st.pk.map((c) => ({ ...c, J: J(c) })) }; },
  };
}

// =========================================================================================
// Station 5: the trip – a bus or a bike on a road, clocks that fill hour by hour
// =========================================================================================
const BUS = '<g class="veh"><rect x="-56" y="-30" width="56" height="26" rx="5" fill="#d9442b" stroke="#7a1f10" stroke-width="2"/>' + [-50, -38, -26].map((x) => `<rect x="${x}" y="-25" width="9" height="9" rx="1.5" fill="#cfe8f7"/>`).join('') + '<rect x="-13" y="-25" width="9" height="17" rx="1.5" fill="#cfe8f7"/><rect x="-56" y="-12" width="56" height="3" fill="#7a1f10"/><circle cx="-44" cy="-3" r="6" fill="#222"/><circle cx="-12" cy="-3" r="6" fill="#222"/><circle cx="-44" cy="-3" r="2.2" fill="#bbb"/><circle cx="-12" cy="-3" r="2.2" fill="#bbb"/></g>';
const BIKE = '<g class="veh" fill="none" stroke="#1f3d57" stroke-width="2.6" stroke-linecap="round"><circle cx="-38" cy="-10" r="9"/><circle cx="-6" cy="-10" r="9"/><path d="M-38 -10 L-26 -10 L-14 -24 L-29 -24 Z M-26 -10 L-31 -28 M-6 -10 L-14 -24 L-12 -30"/><path d="M-35 -28 L-27 -28 M-16 -30 L-9 -31" stroke-width="3.2"/><circle cx="-24" cy="-50" r="5" fill="#f1c9a5" stroke="#8a5a3a" stroke-width="1.6"/><path d="M-25 -45 L-29 -29 M-27 -40 L-15 -30 M-29 -29 L-24 -18 L-26 -10" stroke="#2c7a5a" stroke-width="3.4"/></g>';
function TripModel(el) {
  const body = el.querySelector('.mbody');
  body.innerHTML = `<p class="tlabel">Resan</p><div class="row vchips" role="group" aria-label="Välj fordon"><button type="button" class="chip tog" data-v="cykel" aria-pressed="false">🚲 Cykel</button><button type="button" class="chip tog" data-v="buss" aria-pressed="false">🚌 Buss</button></div>
    <svg class="road" viewBox="0 0 400 120" role="img" aria-label="En väg med kilometermarkeringar"></svg>
    <div class="clocks" aria-hidden="true"></div><p class="summary" aria-live="polite"></p><div class="ctls"></div>
    <div class="row"><button type="button" class="primary play">▶ Kör</button></div><p class="mnote"></p>`;
  const road = body.querySelector('.road'), clocks = body.querySelector('.clocks'), sum = body.querySelector('.summary'), note = body.querySelector('.mnote'), vchips = body.querySelector('.vchips'), play = body.querySelector('.play');
  let veh = 'buss', fixed = null, anim = 0, frac0 = 1;
  const C = controls(body.querySelector('.ctls'), [
    { k: 'v', label: 'Hastighet', min: 1, max: 120, step: 1, fmt: (v) => `${v} km/h` },
    { k: 'm', label: 'Tid', min: 5, max: 180, step: 5, fmt: (m) => hmText(m) }], () => { if (fixed && !fixed.free) return; if (fixed) fixed = { ...fixed, ...C.get() }; stopAnim(); frac0 = 1; draw(); });
  vchips.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b || b.disabled) return; veh = b.dataset.v; draw(); });
  const state = () => (fixed ? { v: fixed.v, m: fixed.m, hide: fixed.hide } : { ...C.get(), hide: null });
  function draw(fr = frac0) {
    const { v, m, hide } = state(), s = v * m / 60, top = Math.max(1, s), step = niceStep(top), end = Math.ceil(top / step) * step, x0 = 70, x1 = 386, X = (km) => x0 + (x1 - x0) * km / end;
    vchips.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === veh)));
    let g = `<rect x="0" y="62" width="400" height="34" fill="#5e6870"/><line x1="0" x2="400" y1="79" y2="79" stroke="#fff" stroke-width="2.5" stroke-dasharray="14 10"/><rect x="0" y="96" width="400" height="24" fill="#cfe3c4"/>`;
    if (hide === 's') g += `<text class="ax" x="${x1}" y="114" text-anchor="end">? km</text><path d="M${x1} 62 L${x1} 34 L${x1 + 12} 40 L${x1} 46" fill="#c0502a" stroke="#c0502a" stroke-width="2"/>`;
    else for (let k = 0; k <= end + 1e-9; k += step) g += `<line x1="${X(k)}" x2="${X(k)}" y1="96" y2="102" stroke="#33443a" stroke-width="2"/><text class="ax" x="${X(k)}" y="115" text-anchor="middle">${nd(k, 2)}${k === 0 ? '' : ''} </text>`;
    if (hide !== 's') g += `<text class="ax" x="${x1}" y="58" text-anchor="end">km</text>`;
    const pos = hide === 's' ? 0 : s * fr;
    g += `<g transform="translate(${X(pos)} 74)">${veh === 'buss' ? BUS : BIKE}</g>`;
    road.innerHTML = g;
    // clocks: one per started hour, filled by the minutes driven in it
    const mm = hide === 'm' ? m : m * fr, hours = Math.max(1, Math.ceil(m / 60));
    clocks.innerHTML = Array.from({ length: hours }, (_, h) => {
      const part = Math.max(0, Math.min(60, mm - 60 * h)), a = 2 * Math.PI * part / 60, x = 26 + 24 * Math.sin(a), y = 26 - 24 * Math.cos(a);
      const sector = part >= 60 ? '<circle cx="26" cy="26" r="24" class="pie"/>' : part > 0 ? `<path class="pie" d="M26 26 L26 2 A24 24 0 ${part > 30 ? 1 : 0} 1 ${x} ${y} Z"/>` : '';
      return `<span class="clock"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" class="face"/>${sector}${[0, 1, 2, 3].map((q) => `<line x1="26" y1="4" x2="26" y2="8" class="tickc" transform="rotate(${q * 90} 26 26)"/>`).join('')}</svg><small>${hide === 'm' ? '?' : part === 60 ? '1 h' : `${Math.round(part)} min`}</small></span>`;
    }).join('');
    if (hide) { sum.innerHTML = { s: `Hastighet ${v} km/h, tid ${hmText(m)}. Sträckan = ?`, v: `Sträcka ${num(s)} km på ${hmText(m)}. Hastigheten = ?`, m: `Sträcka ${num(s)} km i ${v} km/h. Tiden = ?` }[hide]; return; }
    const sExact = (v * m * 100) % 60 === 0;
    sum.innerHTML = `t = ${hmText(m)} = ${m}/60 h = ${hText(m)}<br>s = v · t = ${v} · ${hNum(m)} = <b>${sExact ? num(s) : `≈ ${nd(s, 1)}`} km</b><br>${v} km/h = ${fmt(v * 1000)} m / 3 600 s ${(v * 10) % 36 === 0 ? '=' : '≈'} ${nd(v / 3.6, 1)} m/s`;
  }
  function stopAnim() { cancelAnimationFrame(anim); anim = 0; }
  play.addEventListener('click', () => {
    stopAnim(); if (reduceMotion()) { frac0 = 1; draw(); return; }
    const t0 = performance.now(), T = 2600;
    const tick = (t) => { if (!el.isConnected) return; const fr = Math.min(1, (t - t0) / T); frac0 = fr; draw(fr); if (fr < 1) anim = requestAnimationFrame(tick); else anim = 0; };
    anim = requestAnimationFrame(tick);
  });
  return {
    free() { el.classList.remove('idle'); stopAnim(); fixed = null; C.lock([]); vchips.hidden = false; play.hidden = false; veh = 'buss'; C.set({ v: 60, m: 45 }); frac0 = 1; draw(); note.textContent = 'Ställ in hastighet och tid och tryck ▶ Kör. Klockorna visar hur stor del av en timme som har gått.'; },
    idle() { el.classList.add('idle'); stopAnim(); note.textContent = 'Modellen vilar medan du tänker. Efter svaret visar den uppgiften.'; },
    set(st) {
      el.classList.remove('idle'); stopAnim(); veh = st.veh || veh; fixed = { ...st }; frac0 = 1;
      C.set({ v: st.v, m: st.m }); C.lock(st.free ? [] : true); vchips.hidden = true; play.hidden = !!st.hide; draw();
      note.textContent = st.hide ? 'Modellen visar det du vet. Räkna ut det som saknas.' : st.free ? 'Ändra hastighet och tid – och tryck Kontrollera.' : 'Tryck ▶ Kör för att se resan.';
    },
    note(t) { note.textContent = t; },
    get() { const { v, m } = state(); return { v, m, s: v * m / 60 }; },
  };
}
