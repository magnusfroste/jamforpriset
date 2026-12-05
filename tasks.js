'use strict';
// Jämförpriset – the tasks. Pure functions without the DOM (core.js gives fmt and shuffle).
// Every number shown is computed here from whole numbers – öre, grams, millilitres, minutes and tenths of a
// percent – so the answers, the hints and the explanations always agree. The generators are tested against an
// independent computation over thousands of draws (../jamforpriset-test/).

// ---------- numbers ----------
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const nd = (x, d = 2) => { const r = Math.round(x * 10 ** d) / 10 ** d; return (Object.is(r, -0) ? 0 : r).toLocaleString('sv-SE', { maximumFractionDigits: d }); };
const num = (x) => nd(x, 4);                                    // an exact number: 0,375 · 1 250 · 7,5
const pc = (x) => `${nd(x, 2)} %`;
const kr = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? `${nd(x, 0)} kr` : `${x.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`);
const krn = (x) => kr(x).slice(0, -3);                       // kronor without the unit: 34,50 · 46
const fac = (s) => num((100 + s) / 100);                          // the change factor for s percent: 1,25 · 0,8
const eq = (a, b) => Math.abs(a - b) < 1e-9;
const near1 = (v, w) => Math.abs(v - w) <= 0.051;               // a wrong answer rounded to one decimal
// a typical wrong answer, also when it was rounded to one decimal or (from 10 up) to a whole number
const about = (v, w) => Number.isFinite(w) && (Math.abs(v - w) <= Math.max(0.006, Math.abs(w) * 0.005) || eq(v, Math.round(w * 10) / 10) || (Math.abs(w) >= 10 && eq(v, Math.round(w))));
const frac = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
const hmText = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
// minutes as hours: a decimal when it ends (45 min = 0,75 h), otherwise a fraction (20 min = 1/3 h)
const hText = (m) => { const g = gcd(m, 60); return (m * 100) % 60 === 0 ? `${num(m / 60)} h` : `${m / g}/${60 / g} h ≈ ${nd(m / 60, 2)} h`; };
// the hours as a number to calculate with: 0,75 or (1/3)
const hNum = (m) => { const g = gcd(m, 60); return (m * 100) % 60 === 0 ? num(m / 60) : `(${m / g}/${60 / g})`; };
const verb = (s) => (s > 0 ? 'höjs' : 'sänks');
const verbed = (s) => (s > 0 ? 'höjdes' : 'sänktes');
const unitOf = (u, x) => (u === 'kr' ? kr(x) : `${num(x)} ${u}`);

// ---------- task shapes ----------
// a number answer; miss(v) explains a typical mistake, ok(v) may widen what is accepted
function numT({ prompt, ans, tol = 0, unit = '', hints, why, sol, miss = null, model = null, show = null, data = null, ok = null }) {
  return { kind: 'num', prompt, answer: ans, unit, tol, hints, why, solution: sol ?? '', model, show, data,
    check(v) { if ((ok && ok(v)) || Math.abs(v - ans) <= tol + 1e-9) return true; return (miss && miss(v)) || 'Inte riktigt.'; } };
}
// options[0] is the right one; the others may carry miss: the explanation of that mistake
const choiceT = ({ prompt, options, hints, why, sol = '', model = null, show = null, data = null }) => ({ kind: 'choice', prompt, options, hints, why, solution: sol, model, show, data });

// =========================================================================================
// Station 1: Andel, del och helhet
// =========================================================================================
// the contexts: the whole, its unit, and how each of the three questions is asked
const CTX = [
  { id: 'buss', unit: 'elever', count: true, H: [200, 240, 300, 320, 360, 400, 450, 480, 500, 600, 640, 720, 800], rest: 'de som inte åker buss',
    del: (p, H) => `<b>${p}</b> av skolans ${fmt(H)} elever åker buss till skolan. Hur många elever åker buss?`,
    andel: (D, H) => `${fmt(D)} av skolans ${fmt(H)} elever åker buss till skolan. Hur stor <b>andel</b> åker buss? Svara i procent.`,
    helhet: (D, p) => `${fmt(D)} elever åker buss till skolan. Det är <b>${p}</b> av alla elever på skolan. Hur många elever går på skolan?` },
  { id: 'peng', unit: 'kr', count: false, H: [400, 500, 600, 750, 800, 1000, 1200, 1500], rest: 'det hon inte sparar',
    del: (p, H) => `Sara får ${kr(H)} i månadspeng och sparar <b>${p}</b> av den. Hur många kronor sparar hon?`,
    andel: (D, H) => `Sara får ${kr(H)} i månadspeng och sparar ${kr(D)}. Hur stor <b>andel</b> av pengarna sparar hon? Svara i procent.`,
    helhet: (D, p) => `Sara sparar ${kr(D)} varje månad. Det är <b>${p}</b> av hennes månadspeng. Hur stor är månadspengen?` },
  { id: 'film', unit: 'min', count: true, H: [80, 90, 100, 120, 140, 150, 160], rest: 'det du har kvar att se',
    del: (p, H) => `En film är ${H} minuter lång. Du har sett <b>${p}</b> av den. Hur många minuter har du sett?`,
    andel: (D, H) => `En film är ${H} minuter lång. Du har sett ${D} minuter. Hur stor <b>andel</b> av filmen har du sett? Svara i procent.`,
    helhet: (D, p) => `Du har sett ${D} minuter av en film. Det är <b>${p}</b> av filmen. Hur lång är filmen i minuter?` },
  { id: 'godis', unit: 'g', count: false, H: [200, 250, 300, 400, 500, 600], rest: 'det som inte är choklad',
    del: (p, H) => `En påse lösgodis väger ${H} g. <b>${p}</b> av vikten är choklad. Hur många gram choklad är det?`,
    andel: (D, H) => `En påse lösgodis väger ${H} g, och ${num(D)} g av den är choklad. Hur stor <b>andel</b> är choklad? Svara i procent.`,
    helhet: (D, p) => `I en påse lösgodis är ${num(D)} g choklad. Det är <b>${p}</b> av påsens vikt. Hur mycket väger påsen i gram?` },
  { id: 'match', unit: 'matcher', count: true, H: [20, 24, 25, 30, 32, 40], rest: 'matcherna laget inte vann',
    del: (p, H) => `Ett lag spelade ${H} matcher och vann <b>${p}</b> av dem. Hur många matcher vann laget?`,
    andel: (D, H) => `Ett lag spelade ${H} matcher och vann ${D} av dem. Hur stor <b>andel</b> av matcherna vann laget? Svara i procent.`,
    helhet: (D, p) => `Ett lag vann ${D} matcher. Det var <b>${p}</b> av matcherna laget spelade. Hur många matcher spelade laget?` },
];
const PCT = { 1: [10, 20, 25, 50, 75, 5], 2: [15, 30, 35, 40, 45, 60, 65, 70, 80, 12, 8, 4, 90], 3: [12.5, 2.5, 37.5, 7.5, 17.5, 62.5, 6, 13, 18, 22, 3] };
// a context, a whole and a percentage whose part is exact: whole numbers of people, minutes and matches;
// at Nivå 3 öre for money and tenths of a gram
function drawCtx(lv, need = null) {
  const l = Math.min(3, lv);
  for (let i = 0; i < 2000; i++) {
    const c = pick(CTX), H = pick(c.H), p = pick(PCT[l]), p10 = Math.round(p * 10), prod = p10 * H;
    const dp = c.count || l < 3 ? 0 : c.unit === 'kr' ? 2 : 1;
    if (prod % (1000 / 10 ** dp) === 0 && (!need || need(c, H, p))) return { c, H, p, D: prod / 1000 };
  }
  throw new Error('drawCtx');
}
const andelFix = (D, H, p, unit, unknown) => ({ model: (m) => m.set({ H, p, unit, unknown, hide: true }), show: (m) => m.set({ H, p, unit, unknown }) });
function gDel(lv) {
  const { c, H, p, D } = drawCtx(lv), nv = (x) => (c.unit === 'kr' ? krn(x) : num(x)), u = (x) => unitOf(c.unit, x), P = num(p / 100);
  return numT({ prompt: c.del(pc(p), H), ans: D, unit: c.unit, ...andelFix(D, H, p, c.unit, 'del'), data: { type: 'del', H, p, unit: c.unit },
    hints: ['Vad är känt och vad är okänt: delen, andelen eller helheten?', `Helheten är ${u(H)} och andelen ${pc(p)} = ${P}. Det är delen som är okänd.`, `Delen = andelen · helheten = ${P} · ${num(H)}.`],
    why: `${P} · ${num(H)} = ${u(D)}. Delen = andelen · helheten.`, sol: u(D),
    miss: (v) => (eq(v, p * H) ? `Du räknade ${num(p)} · ${num(H)} utan att dela med 100. ${pc(p)} betyder ${num(p)} hundradelar: ${P} · ${num(H)}.`
      : eq(v, H - D) ? `${u(v)} är ${c.rest} – ${pc(100 - p)} av helheten. Frågan gäller ${pc(p)}.`
        : about(v, H * 100 / p) ? 'Du delade helheten med andelen – då blir svaret större än helheten. Delen = andelen · helheten.'
          : v > H ? 'Delen kan inte vara större än helheten.' : null) });
}
function gAndel(lv) {
  const { c, H, p, D } = drawCtx(lv), nv = (x) => (c.unit === 'kr' ? krn(x) : num(x)), u = (x) => unitOf(c.unit, x);
  return numT({ prompt: c.andel(D, H), ans: p, unit: '%', ...andelFix(D, H, p, c.unit, 'andel'), data: { type: 'andel', H, D },
    hints: ['Vad är känt och vad är okänt: delen, andelen eller helheten?', `Delen är ${u(D)} och helheten ${u(H)}. Andelen är okänd.`, `Andelen = delen / helheten = ${nv(D)} / ${num(H)}. Gör sedan om till procent.`],
    why: `${nv(D)} / ${num(H)} = ${num(p / 100)} = ${pc(p)}. Andelen = delen / helheten.`, sol: pc(p),
    miss: (v) => (eq(v, p / 100) ? `${num(v)} är andelen i decimalform. I procent: ${num(v)} = ${pc(p)}.`
      : about(v, H / D) || about(v, 100 * H / D) ? 'Du delade åt fel håll: helheten / delen säger hur många gånger större helheten är. Andelen = delen / helheten.'
        : eq(v, 100 - p) ? `${pc(v)} är andelen för ${c.rest}.`
          : eq(v, D) ? `${u(D)} är delen. Frågan gäller andelen – hur stor bit av helheten det är.` : v > 100 ? 'Andelen kan inte vara större än 100 % när delen är mindre än helheten.' : null) });
}
function gHelhet(lv) {
  const { c, H, p, D } = drawCtx(lv), nv = (x) => (c.unit === 'kr' ? krn(x) : num(x)), u = (x) => unitOf(c.unit, x), P = num(p / 100);
  return numT({ prompt: c.helhet(D, pc(p)), ans: H, unit: c.unit, ...andelFix(D, H, p, c.unit, 'helhet'), data: { type: 'helhet', D, p },
    hints: ['Vad är känt och vad är okänt: delen, andelen eller helheten?', `Delen är ${u(D)} och andelen ${pc(p)} = ${P}. Helheten är okänd.`, `Helheten = delen / andelen = ${nv(D)} / ${P}.`],
    why: `${nv(D)} / ${P} = ${u(H)}. Kontroll: ${P} · ${num(H)} = ${nv(D)}.`, sol: u(H),
    miss: (v) => (about(v, D * p / 100) ? `Du räknade ${pc(p)} av ${nv(D)}. Men ${u(D)} är delen – helheten är större: helheten = delen / andelen.`
      : about(v, D * (100 + p) / 100) ? `Du lade på ${pc(p)} på ${nv(D)}. Men ${u(D)} är ${pc(p)} av helheten – inte 100 %.`
        : about(v, D / p) ? `Skriv andelen som decimaltal först: ${pc(p)} = ${P}. Sedan ${nv(D)} / ${P}.`
          : v < D ? 'Helheten måste vara större än delen.' : null) });
}
function gWhichCalc(lv) {
  const { c, H, p, D } = drawCtx(Math.max(2, lv)), nv = (x) => (c.unit === 'kr' ? krn(x) : num(x)), type = pick(['del', 'andel', 'helhet']), P = num(p / 100), Hs = num(H), Ds = nv(D);
  const opts = {
    del: [`${P} · ${Hs}`, { t: `${Hs} / ${P}`, miss: 'Att dela med andelen ger ett tal som är större än helheten. Delen = andelen · helheten.' }, { t: `${P} / ${Hs}`, miss: 'Det ger ett mycket litet tal. Delen = andelen · helheten.' }, { t: `${Hs} − ${P}`, miss: 'Andelen dras inte av från helheten – den talar om hur stor bit av helheten delen är.' }],
    andel: [`${Ds} / ${Hs}`, { t: `${Hs} / ${Ds}`, miss: 'Fel håll: helheten / delen säger hur många gånger större helheten är. Andelen = delen / helheten.' }, { t: `${Ds} · ${Hs}`, miss: 'Andelen är en bit av helheten – den får du genom att dela.' }, { t: `${Hs} − ${Ds}`, miss: 'Det är det som är kvar, i antal – inte en andel.' }],
    helhet: [`${Ds} / ${P}`, { t: `${Ds} · ${P}`, miss: `Det ger ${pc(p)} av ${Ds} – ett tal som är mindre än delen. Men helheten är större än delen.` }, { t: `${P} / ${Ds}`, miss: 'Fel håll. Helheten = delen / andelen.' }, { t: `${Ds} · ${fac(p)}`, miss: `Det lägger på ${pc(p)} på delen. Men delen är ${pc(p)} av helheten – inte 100 %.` }],
  }[type];
  const prompt = (type === 'del' ? c.del(pc(p), H) : type === 'andel' ? c.andel(D, H) : c.helhet(D, pc(p))) + '<br><b>Vilken uträkning ger svaret?</b>';
  const name = { del: 'delen', andel: 'andelen', helhet: 'helheten' }[type];
  return choiceT({ prompt, options: opts, show: (m) => m.set({ H, p, unit: c.unit, unknown: type }), data: { type: 'which', which: type, H, p, D },
    hints: ['Vad är känt och vad är okänt: delen, andelen eller helheten?', `Det okända är ${name}.`, { del: 'Delen = andelen · helheten.', andel: 'Andelen = delen / helheten.', helhet: 'Helheten = delen / andelen.' }[type]],
    why: `Det okända är ${name}: ${{ del: `delen = andelen · helheten = ${P} · ${Hs} = ${nv(D)}`, andel: `andelen = delen / helheten = ${Ds} / ${Hs} = ${num(p / 100)} = ${pc(p)}`, helhet: `helheten = delen / andelen = ${Ds} / ${P} = ${Hs}` }[type]}.` });
}
const TWO = [
  { unit: 'elever', H: [300, 400, 480, 500, 600, 800], a: [25, 40, 45, 60, 20, 35], b: [20, 25, 40, 50, 75], restName: 'de som inte åker buss',
    text: (H, a, b) => `På en skola med ${fmt(H)} elever åker <b>${a} %</b> buss. Av <b>resten</b> cyklar <b>${b} %</b>. Hur många elever cyklar?` },
  { unit: 'kr', H: [800, 1000, 1200, 1500, 2000], a: [20, 25, 40, 30], b: [10, 20, 25, 50], restName: 'det som blev kvar efter jackan',
    text: (H, a, b) => `Elin har ${kr(H)}. Hon lägger <b>${a} %</b> på en jacka och sparar <b>${b} %</b> av det som blir kvar. Hur många kronor sparar hon?` },
];
function gTwoStep() {
  for (;;) {
    const T = pick(TWO), H = pick(T.H), a = pick(T.a), b = pick(T.b), prod = H * (100 - a) * b;
    if (prod % 10000) continue;
    const ans = prod / 10000, rest = H * (100 - a) / 100, u = (x) => unitOf(T.unit, x);
    return numT({ prompt: T.text(H, a, b), ans, unit: T.unit, data: { type: 'two', H, a, b },
      hints: ['Det finns två helheter här. Vilken är den andra?', `Resten är ${100 - a} % av ${num(H)}: ${num((100 - a) / 100)} · ${num(H)} = ${num(rest)}.`, `Ta sedan ${b} % av resten: ${num(b / 100)} · ${num(rest)}.`],
      why: `Resten: ${num((100 - a) / 100)} · ${num(H)} = ${u(rest)}. Av det ${b} %: ${num(b / 100)} · ${num(rest)} = ${u(ans)}. Den andra procentsatsen räknas på resten – inte på alla.`, sol: u(ans),
      miss: (v) => (eq(v, H * b / 100) ? `Du tog ${b} % av hela ${u(H)}. Men det är ${b} % av resten, ${restWord(T)}.`
        : eq(v, rest) ? `${u(rest)} är resten. Ta också ${b} % av den.`
          : eq(v, H * a * b / 10000) ? `Du tog ${b} % av de ${a} %. Det ska vara ${b} % av resten, ${restWord(T)}.`
            : eq(v, H * (100 - a - b) / 100) ? 'Du drog av båda procentsatserna från helheten. Men den andra räknas på resten.' : null) });
  }
}
const restWord = (T) => T.restName;
// the share before and after some join: p1 % of x, then k more, and p2 % of x + k
const CHANGE = [];
for (let x = 15; x <= 32; x++) for (const p1 of [20, 25, 30, 40, 50, 60]) for (let k = 1; k <= 5; k++) {
  if ((p1 * x) % 100) continue; const g = p1 * x / 100, n = (g + k) * 100, d = x + k;
  if (n % d) continue; const p2 = n / d; if (p2 < 100 && p2 - p1 >= 5 && x + k <= 34) CHANGE.push({ x, p1, k, p2 });
}
function gShareJoin() {
  const { x, p1, k, p2 } = pick(CHANGE), ans = x + k;
  return numT({ prompt: `I en klass är <b>${p1} %</b> av eleverna flickor. Sedan börjar <b>${k} flickor</b> till i klassen, och då är <b>${p2} %</b> av eleverna flickor. Hur många elever går i klassen nu?`, ans, unit: 'elever', data: { type: 'join', x, p1, k, p2 },
    hints: ['Kalla antalet elever <i>före</i> för x. Hur många flickor var det då – och efter?', `Före: ${num(p1 / 100)} · x flickor av x elever. Efter: ${num(p1 / 100)} · x + ${k} flickor av x + ${k} elever.`, `Pröva olika x – eller lös ${num(p1 / 100)}x + ${k} = ${num(p2 / 100)}(x + ${k}).`],
    why: `Före: ${x} elever och ${num(p1 * x / 100)} flickor (${p1} %). Efter: ${num(p1 * x / 100 + k)} flickor av ${ans} elever = ${pc(p2)}. Nu går det ${ans} elever i klassen.`, sol: `${ans} elever`,
    miss: (v) => { if (v === x) return `${x} är antalet elever före. Frågan gäller nu – när ${k} till har börjat.`;
      if (!Number.isInteger(v) || v <= k) return null; const old = v - k, g = p1 * old / 100;
      return `Pröva: då var det ${old} elever före och ${num(g)} flickor. Efter: ${num(g + k)} av ${v} = ${pc(100 * (g + k) / v)} – inte ${p2} %.`; } });
}
function gSameAs() {
  for (;;) {
    const a = pick([10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 80]), b = pick([10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 80]), A = pick([40, 60, 80, 120, 150, 180, 200, 240, 300, 360]);
    if (a === b || (a * A) % b || (a * A) % 100) continue;
    const D = a * A / 100, B = a * A / b;
    return numT({ prompt: `<b>${a} %</b> av ${A} är lika mycket som <b>${b} %</b> av ett annat tal. Vilket är det talet?`, ans: B, data: { type: 'sameas', a, b, A },
      hints: [`Räkna först ut ${a} % av ${A}.`, `${num(a / 100)} · ${A} = ${num(D)}. Det är delen – och ${b} % av det okända talet.`, `Talet = ${num(D)} / ${num(b / 100)}.`],
      why: `${a} % av ${A} = ${num(D)}. ${num(D)} är ${b} % av talet: ${num(D)} / ${num(b / 100)} = ${num(B)}.`, sol: num(B),
      miss: (v) => (eq(v, D) ? `${num(D)} är ${a} % av ${A}. Det är ${b} % av det okända talet.` : about(v, b * A / a) ? 'Du vände på förhållandet. Talet = delen / andelen.' : about(v, D * b / 100) ? `Du tog ${b} % av ${num(D)}. Men ${num(D)} är delen – talet är helheten.` : null) });
  }
}

// =========================================================================================
// Station 2: Procent i vardagen – procent, decimaltal och bråk
// =========================================================================================
// the hundred squares show n/d while the pupil thinks (no numbers), and with all forms after the answer
const gridFix = (n, d) => (n <= d ? { model: (m) => m.set({ n, d, hide: true }), show: (m) => m.set({ n, d }) } : {});
function gPctToDec(lv) {
  const p10 = pick(lv <= 1 ? [350, 80, 400, 750, 50, 600, 120, 900, 30, 250, 150] : [1200, 75, 2500, 5, 1050, 25, 125, 1500, 40]), p = p10 / 10, ans = p10 / 1000;
  return numT({ prompt: `Skriv <b>${pc(p)}</b> som decimaltal.`, ans, ...gridFix(p10, 1000), data: { type: 'p2d', p10 },
    hints: ['Procent betyder hundradelar.', `${pc(p)} = ${num(p)} hundradelar = ${num(p)} / 100.`, 'Att dela med 100 flyttar kommat två steg åt vänster.'],
    why: `${pc(p)} = ${num(p)} / 100 = ${num(ans)}.${p > 100 ? ' Mer än 100 % är mer än 1.' : ''}`, sol: num(ans),
    miss: (v) => (eq(v, p) ? `${num(p)} är procenttalet. Som decimaltal: dela med 100 – flytta kommat två steg åt vänster.`
      : eq(v, p / 10) ? 'Ett steg för lite: dela med 100, inte med 10. Kommat ska flyttas två steg.'
        : eq(v, p / 1000) ? 'Ett steg för mycket: dela med 100, inte med 1 000.'
          : p > 100 && v < 1 ? `${pc(p)} är mer än 100 % = 1, så decimaltalet är större än 1.` : null) });
}
function gDecToPct(lv) {
  const t = pick(lv <= 1 ? [400, 250, 70, 600, 150, 50, 800, 350, 20, 900] : [1200, 75, 5, 2500, 1050, 125, 1500, 2]), d = t / 1000, ans = t / 10;
  return numT({ prompt: `Skriv decimaltalet <b>${num(d)}</b> i procent.`, ans, unit: '%', ...gridFix(t, 1000), data: { type: 'd2p', t },
    hints: ['1 = 100 %. Hur många hundradelar är talet?', `${num(d)} = ${num(ans)} hundradelar.`, `${num(d)} · 100 = ?`],
    why: `${num(d)} · 100 = ${num(ans)}, alltså ${pc(ans)}.${d > 1 ? ' Mer än 1 är mer än 100 %.' : ''}`, sol: pc(ans),
    miss: (v) => (eq(v, d) ? 'Det är decimaltalet. Gånger 100 ger procent.'
      : eq(v, ans / 10) ? `${num(d)} är ${num(ans)} hundradelar – inte ${num(ans / 10)}. Gånger 100, inte gånger 10.`
        : eq(v, ans * 10) ? 'Ett steg för mycket: gånger 100, inte gånger 1 000.'
          : d > 1 && v < 100 ? `${num(d)} är mer än 1 – alltså mer än 100 %.` : null) });
}
const FR = { 1: [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10], [1, 20], [3, 20], [7, 20], [1, 25], [2, 25], [3, 50]],
  2: [[1, 8], [3, 8], [5, 8], [7, 8], [1, 40], [3, 40], [9, 20], [11, 25], [17, 50], [3, 2], [5, 4]] };
function gFracToPct(lv) {
  const [n, d] = pick(FR[Math.min(2, lv)]), ans = 100 * n / d, k = 100 / d;
  return numT({ prompt: `Skriv bråket <b>${frac(n, d)}</b> i procent.`, ans, unit: '%', ...gridFix(n, d), data: { type: 'f2p', n, d },
    hints: ['Procent är hundradelar. Kan du förlänga bråket så att nämnaren blir 100?', Number.isInteger(k) ? `${frac(n, d)} = ${frac(n * k, 100)} (förläng med ${k}).` : `Räkna ${n} / ${d} som ett decimaltal.`, `${n} / ${d} = ${num(n / d)}. Gånger 100 ger procent.`],
    why: `${frac(n, d)} = ${n} / ${d} = ${num(n / d)} = ${pc(ans)}.`, sol: pc(ans),
    miss: (v) => (eq(v, Number(`${n}${d}`)) ? `${n}/${d} är inte ${n}${d} %. Förläng så att nämnaren blir 100 – eller räkna ${n} / ${d}.`
      : eq(v, n / d) ? `${num(n / d)} är decimaltalet. Gånger 100 ger procent.`
        : about(v, 100 * d / n) || about(v, d / n) ? 'Du delade åt fel håll: täljaren delas med nämnaren.'
          : Math.abs(v - ans) < 1 ? `Nästan – avrunda inte. ${n} / ${d} = ${num(n / d)} = ${pc(ans)}.` : null) });
}
// one amount in several forms: which are equal?
const SAME = [[60, 3, 5], [25, 1, 4], [75, 3, 4], [40, 2, 5], [20, 1, 5], [50, 1, 2], [80, 4, 5], [12.5, 1, 8], [37.5, 3, 8], [5, 1, 20], [35, 7, 20], [2, 1, 50], [30, 3, 10]];
function gSameValue() {
  const [h, n, d] = pick(SAME), h10 = Math.round(h * 10);
  const uniq = (l) => l.filter((x, i) => l.findIndex((y) => y.t === x.t) === i);
  const right = uniq([{ t: pc(h), v: h }, { t: num(h / 100), v: h }, { t: frac(n, d), v: h }, { t: h10 % 10 ? frac(h10, 1000) : frac(h, 100), v: h }, { t: frac(2 * n, 2 * d), v: h }]);
  const wrong = uniq([{ t: num(h / 1000), v: h / 10 }, { t: `${num(h / 100)} %`, v: h / 100 }, ...(n > 1 ? [{ t: frac(d, n), v: 100 * d / n }] : []), { t: frac(n, 10 * d), v: h / 10 }, { t: pc(h / 10), v: h / 10 }])
    .filter((w) => !eq(w.v, h));
  const R = shuffle(right), target = R[0], items = shuffle([...R.slice(1, 4), ...shuffle(wrong).slice(0, 3)]);
  const ok = items.filter((x) => eq(x.v, h));
  const show = (x) => `${x.t} = ${pc(x.v)}`;
  return { kind: 'chips', items, right: ok, data: { type: 'same', h, target: target.t }, show: (m) => m.set({ n, d }),
    prompt: `Markera <b>alla</b> som är lika mycket som <b>${target.t}</b> – och tryck Svara.`,
    check(sel) {
      const bad = sel.filter((x) => !eq(x.v, h));
      if (bad.length) return `${show(bad[0])} – inte ${pc(h)}.`;
      const miss = ok.length - sel.length; return miss ? `${miss === 1 ? 'En form' : `${miss} former`} till är lika mycket som ${target.t}.` : true;
    },
    hints: ['Gör om allt till procent – då är det lätt att jämföra.', 'Decimaltal · 100 = procent. Bråk: täljaren / nämnaren, sedan · 100.', `${target.t} = ${pc(h)}. Vilka andra blir ${pc(h)}?`],
    why: `${ok.map(show).join('; ')}. ${items.filter((x) => !eq(x.v, h)).map(show).join(', ')} är något annat.`, solution: ok.map((x) => x.t).join(', ') };
}
const PE = [
  { a: [10, 20, 25, 40, 50, 5, 8], text: (a, b) => `Andelen elever som cyklar till skolan ökade från <b>${pc(a)}</b> till <b>${pc(b)}</b>.` },
  { a: [2, 4, 5], text: (a, b) => `Räntan på ett sparkonto höjdes från <b>${pc(a)}</b> till <b>${pc(b)}</b>.` },
  { a: [20, 25, 40, 50], text: (a, b) => `Andelen elever som äter frukost varje dag ökade från <b>${pc(a)}</b> till <b>${pc(b)}</b>.` },
];
function gPoints() {
  for (;;) {
    const P = pick(PE), a = pick(P.a), b = a + ri(1, P.a[0] <= 5 ? 3 : 30);
    if (b > 90 || ((b - a) * 100) % a) continue;
    const pts = b - a, rel = (b - a) * 100 / a, askPts = Math.random() < 0.5;
    return numT({ prompt: `${P.text(a, b)} ${askPts ? 'Hur många <b>procentenheter</b> ökade den?' : 'Med hur många <b>procent</b> ökade den?'}`, ans: askPts ? pts : rel, unit: askPts ? 'procentenheter' : '%', data: { type: 'pts', a, b, askPts },
      hints: ['Procentenheter är skillnaden mellan två procenttal. Procent jämför förändringen med det gamla värdet.', `Skillnaden: ${pc(b)} − ${pc(a)} = ${pts} procentenheter.`, askPts ? 'Procentenheter är bara skillnaden.' : `I procent: ${pts} / ${num(a)} = ${num(rel / 100)}.`],
      why: `Från ${pc(a)} till ${pc(b)} är ${pts} procentenheter. I procent av det gamla värdet: ${pts} / ${num(a)} = ${num(rel / 100)} = ${pc(rel)}.`, sol: askPts ? `${pts} procentenheter` : pc(rel),
      miss: (v) => (!askPts && eq(v, pts) ? `${pts} är skillnaden i procentenheter. I procent jämför du med det gamla värdet: ${pts} / ${num(a)}.`
        : askPts && eq(v, rel) ? `${pc(rel)} är förändringen i procent. Procentenheter är bara skillnaden: ${num(b)} − ${num(a)}.`
          : !askPts && about(v, pts * 100 / b) ? 'Du jämförde med det nya värdet. Förändringen i procent räknas på det gamla.' : null) });
  }
}
// which is largest (or smallest)? Hand-picked so that the forms are close and only one is the answer
const CMP = [
  [[4, 9, 'f'], [0.45, 'd'], [44, 'p'], [0.405, 'd']], [[2, 3, 'f'], [0.67, 'd'], [66, 'p'], [0.6, 'd']], [[3, 8, 'f'], [0.4, 'd'], [38, 'p'], [0.355, 'd']],
  [[5, 6, 'f'], [0.8, 'd'], [84, 'p'], [0.825, 'd']], [[1, 3, 'f'], [0.3, 'd'], [33, 'p'], [0.35, 'd']], [[5, 8, 'f'], [0.6, 'd'], [62, 'p'], [0.65, 'd']],
  [[3, 7, 'f'], [0.43, 'd'], [42.5, 'p'], [0.4, 'd']], [[7, 12, 'f'], [0.58, 'd'], [0.6, 'd'], [57.5, 'p']], [[1, 6, 'f'], [0.2, 'd'], [16, 'p'], [0.165, 'd']],
];
const cmpVal = (x) => (x[2] === 'f' ? 100 * x[0] / x[1] : x[1] === 'd' ? x[0] * 100 : x[0]);
const cmpText = (x) => (x[2] === 'f' ? frac(x[0], x[1]) : x[1] === 'd' ? num(x[0]) : pc(x[0]));
const asPct = (v) => (Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 ? `= ${pc(v)}` : `≈ ${nd(v, 1)} %`);
function gCompare() {
  const set = pick(CMP), max = Math.random() < 0.5, vals = set.map(cmpVal);
  const best = set[vals.indexOf(max ? Math.max(...vals) : Math.min(...vals))];
  const line = set.map((x) => `${cmpText(x)} ${asPct(cmpVal(x))}`).join('; ');
  const opts = [best, ...set.filter((x) => x !== best)].map((x, k) => (k === 0 ? cmpText(x) : { t: cmpText(x), miss: `${cmpText(x)} ${asPct(cmpVal(x))}, och ${cmpText(best)} ${asPct(cmpVal(best))} är ${max ? 'större' : 'mindre'}.${x[1] === 'd' && String(x[0]).length > 4 ? ' Fler decimaler betyder inte ett större tal – jämför med lika många decimaler.' : ''}` }));
  return choiceT({ prompt: `Vilket tal är <b>${max ? 'störst' : 'minst'}</b>?`, options: opts, data: { type: 'cmp', set, max },
    hints: ['Skriv alla i samma form – till exempel i procent.', 'Decimaltal · 100 = procent. Bråk: täljaren / nämnaren.', line],
    why: `${line}. ${max ? 'Störst' : 'Minst'} är ${cmpText(best)}.` });
}
const PFR = [[12.5, 1, 8], [20, 1, 5], [25, 1, 4], [37.5, 3, 8], [62.5, 5, 8], [2.5, 1, 40], [75, 3, 4], [40, 2, 5], [5, 1, 20]];
function gPctOfFrac() {
  const [p, n, d] = pick(PFR), A = d * ri(3, 40), D = A * n / d;
  return numT({ prompt: `<b>${pc(p)}</b> av ett tal är <b>${fmt(D)}</b>. Vilket är talet?`, ans: A, show: (m) => m.set({ n, d }), data: { type: 'pof', p, D },
    hints: [`${pc(p)} är ett bråk du känner igen. Vilket?`, `${pc(p)} = ${frac(n, d)}.`, n === 1 ? `${frac(1, d)} av talet är ${fmt(D)}, så talet är ${d} · ${fmt(D)}.` : `${frac(1, d)} av talet är ${fmt(D)} / ${n} = ${num(D / n)}. Talet är ${d} gånger så stort.`],
    why: `${pc(p)} = ${frac(n, d)}. ${fmt(D)} / ${num(p / 100)} = ${fmt(A)}. Kontroll: ${frac(n, d)} av ${fmt(A)} = ${fmt(D)}.`, sol: fmt(A),
    miss: (v) => (about(v, D * p / 100) ? `Du tog ${pc(p)} av ${fmt(D)}. Men ${fmt(D)} är delen – talet är helheten, som är större.` : n > 1 && eq(v, D * d) ? `Det vore rätt om ${pc(p)} var ${frac(1, d)}. Men det är ${frac(n, d)}: dela också med ${n}.` : v < D ? 'Talet är större än delen.' : null) });
}
function gSwap() {
  for (;;) {
    const a = pick([20, 30, 40, 60, 70, 80, 15, 25, 35, 45, 8, 4]), b = pick([50, 25, 20, 75, 60, 40, 30, 90]);
    if (a === b) continue; const v = a * b / 100;
    return choiceT({ prompt: `Vad är störst: <b>${a} % av ${b}</b> eller <b>${b} % av ${a}</b>?`, data: { type: 'swap', a, b },
      options: ['De är lika stora', { t: `${a} % av ${b}`, miss: `${a} % av ${b} = ${num(a / 100)} · ${b} = ${num(v)} – och ${b} % av ${a} = ${num(b / 100)} · ${a} = ${num(v)}.` }, { t: `${b} % av ${a}`, miss: `${b} % av ${a} = ${num(b / 100)} · ${a} = ${num(v)} – och ${a} % av ${b} är också ${num(v)}.` }, { t: 'Det går inte att avgöra', miss: 'Räkna ut båda – det går.' }],
      hints: ['Räkna ut båda.', `${a} % av ${b} = ${num(a / 100)} · ${b}. ${b} % av ${a} = ${num(b / 100)} · ${a}.`, `Båda blir ${a} · ${b} / 100.`],
      why: `Båda är ${a} · ${b} / 100 = ${num(v)}. Ordningen spelar ingen roll – ett bra knep: 8 % av 50 är samma sak som 50 % av 8 = 4.` });
  }
}

// =========================================================================================
// Station 3: Förändringsfaktor
// =========================================================================================
// things to buy, with the price range (kr) in which each is believable
const ITEMS = [['En tröja', 'den', 150, 700], ['Ett par hörlurar', 'de', 150, 3000], ['En cykel', 'den', 1500, 9000], ['Ett gymkort', 'det', 300, 5000], ['En skateboard', 'den', 400, 2000],
  ['Ett par skor', 'de', 400, 2000], ['En jacka', 'den', 500, 3500], ['En mobil', 'den', 1500, 12000], ['En konsertbiljett', 'den', 300, 1500], ['Ett par jeans', 'de', 300, 1500], ['Ett månadskort', 'det', 400, 1200]];
const itemFor = (price) => pick(ITEMS.filter(([, , lo, hi]) => price >= lo && price <= hi));
const low = (s) => s[0].toLowerCase() + s.slice(1);
const facFix = (old, s, hide) => ({ model: (m) => m.set({ old, steps: [s], hide }), show: (m) => m.set({ old, steps: [s] }) });
function gFactorOf() {
  const p = pick([5, 8, 12, 15, 20, 25, 30, 40, 60, 3, 2, 50]), up = Math.random() < 0.5, s = up ? p : -p, ans = (100 + s) / 100;
  return numT({ prompt: `Vilken <b>förändringsfaktor</b> hör till en <b>${up ? 'ökning' : 'minskning'} med ${p} %</b>? Skriv den som decimaltal.`, ans, data: { type: 'fac', s },
    show: (m) => m.set({ old: 100, steps: [s] }),
    hints: ['Från början är värdet 100 %. Hur många procent är det efter förändringen?', `100 % ${up ? '+' : '−'} ${p} % = ${100 + s} %.`, `${100 + s} % som decimaltal: ${100 + s} / 100.`],
    why: `${100 + s} % = ${num(ans)}. Att multiplicera med ${num(ans)} ${up ? 'ökar' : 'minskar'} värdet med ${p} % i ett enda steg.`, sol: num(ans),
    miss: (v) => (eq(v, p / 100) ? `${num(v)} är bara förändringen. Faktorn är hela (1) ${up ? 'plus' : 'minus'} förändringen: 1 ${up ? '+' : '−'} ${num(p / 100)} = ${num(ans)}.`
      : eq(v, (100 - s) / 100) ? (up ? `${num(v)} är mindre än 1 – det betyder en minskning. Vid en ökning är faktorn större än 1.` : `${num(v)} betyder en ökning med ${p} %. Vid en minskning är faktorn mindre än 1: 1 − ${num(p / 100)} = ${num(ans)}.`)
        : p < 10 && eq(v, up ? 1 + p / 10 : 1 - p / 10) ? `${num(v)} betyder ${up ? '+' : '−'}${p * 10} %. ${p} % = ${num(p / 100)}, så faktorn är ${num(ans)}.`
          : eq(v, 100 + s) ? `Skriv faktorn som decimaltal: ${100 + s} % = ${num(ans)}.` : null) });
}
function gNewValue(lv) {
  for (;;) {
    const old = pick(lv <= 1 ? [200, 240, 300, 400, 450, 500, 600, 800, 1200] : [180, 360, 450, 640, 750, 1250, 1600, 2400, 3200]), [It, pr] = itemFor(old);
    const p = pick(lv <= 1 ? [10, 20, 25, 30, 50, 5] : [12, 15, 35, 8, 18, 4, 6]), up = Math.random() < 0.5, s = up ? p : -p;
    if ((old * (100 + s)) % 100) continue;
    const ans = old * (100 + s) / 100, change = old * p / 100;
    return numT({ prompt: up ? `${It} kostar ${kr(old)}. Priset <b>höjs med ${p} %</b>. Vad kostar ${pr} nu?` : `${It} kostar ${kr(old)}. På rean är ${pr} <b>${p} % billigare</b>. Vad kostar ${pr} på rean?`, ans, unit: 'kr', ...facFix(old, s, 'new'), data: { type: 'new', old, s },
      hints: [`Hur många procent av det gamla priset ${up ? 'blir det' : 'betalar du'}?`, `100 % ${up ? '+' : '−'} ${p} % = ${100 + s} % = ${fac(s)}.`, `${fmt(old)} · ${fac(s)}.`],
      why: `${fmt(old)} · ${fac(s)} = ${kr(ans)}. ${up ? 'Höjningen' : 'Rabatten'} är ${kr(change)}.`, sol: kr(ans),
      miss: (v) => (eq(v, change) ? `${kr(v)} är ${up ? 'höjningen' : 'rabatten'} – ${p} % av ${kr(old)}. ${up ? 'Lägg till den' : 'Dra av den'}, eller räkna ${fmt(old)} · ${fac(s)} direkt.`
        : eq(v, old + s) ? `Du ${up ? 'lade till' : 'drog av'} ${p} kronor – inte ${p} procent.`
          : eq(v, old * (100 - s) / 100) ? `Det är priset efter en ${up ? 'sänkning' : 'höjning'}. ${up ? 'En höjning' : 'En rabatt'} med ${p} % ger faktorn ${fac(s)}.` : null) });
  }
}
function gPctFromFactor() {
  const f = pick([108, 72, 125, 95, 140, 85, 60, 103, 115, 92, 130, 75, 150, 98, 105]), up = f > 100, ans = Math.abs(f - 100);
  return numT({ prompt: `Ett pris multipliceras med <b>${num(f / 100)}</b>. Med hur många procent ${up ? 'ökar' : 'minskar'} priset?`, ans, unit: '%', data: { type: 'pff', f },
    show: (m) => m.set({ old: 100, steps: [f - 100] }),
    hints: ['Skriv faktorn i procent.', `${num(f / 100)} = ${f} % av det gamla priset.`, `Jämför med 100 %: ${up ? `${f} − 100` : `100 − ${f}`}.`],
    why: `${num(f / 100)} = ${f} % av det gamla priset – en ${up ? 'ökning' : 'minskning'} med ${ans} %.`, sol: pc(ans),
    miss: (v) => (eq(v, f) ? (up ? `${num(f / 100)} = ${f} % av det gamla priset. Ökningen är det som är över 100 %: ${f} − 100.` : `${num(f / 100)} = ${f} % – det är det som är kvar. Minskningen är 100 − ${f}.`)
      : eq(v, f / 100) || eq(v, ans / 100) ? 'Svara i procent – inte som decimaltal.'
        : up && ans < 10 && eq(v, ans * 10) ? `${num(f / 100)} är inte +${ans * 10} %: 0,0${ans} = ${ans} hundradelar = ${ans} %.` : null) });
}
function gOldValue(lv) {
  for (;;) {
    const old = pick(lv <= 2 ? [200, 250, 300, 400, 500, 600, 800, 1000, 1200] : [240, 360, 450, 640, 750, 900, 1250, 1600]), [It, pr] = itemFor(old);
    const p = pick(lv <= 2 ? [20, 25, 10, 50] : [15, 30, 35, 12, 40, 60, 5]), up = Math.random() < 0.35, s = up ? p : -p;
    if ((old * (100 + s)) % 100) continue;
    const nw = old * (100 + s) / 100, back = nw * (100 - s) / 100;
    return numT({ prompt: up ? `Efter en prishöjning på <b>${p} %</b> kostar ${low(It)} <b>${kr(nw)}</b>. Vad kostade ${pr} före höjningen?` : `Efter <b>${p} % rabatt</b> kostar ${low(It)} <b>${kr(nw)}</b>. Vad kostade ${pr} före rean?`, ans: old, unit: 'kr', ...facFix(old, s, 'old'), data: { type: 'old', nw, s },
      hints: [`${kr(nw)} är en viss procent av det gamla priset. Hur många procent?`, `${kr(nw)} är ${100 + s} % av det gamla: gammal · ${fac(s)} = ${fmt(nw)}.`, `Baklänges delar du med faktorn: gammal = ${fmt(nw)} / ${fac(s)}.`],
      why: `${fmt(nw)} / ${fac(s)} = ${kr(old)}. Kontroll: ${fmt(old)} · ${fac(s)} = ${kr(nw)}.`, sol: kr(old),
      miss: (v) => (about(v, back) ? (up ? `Du drog av ${p} % från det nya priset. Men höjningen räknades på det gamla, lägre priset: gammal = ${fmt(nw)} / ${fac(s)}.` : `Du lade på ${p} % på reapriset. Men rabatten räknades på det gamla, högre priset: gammal · ${fac(s)} = ${fmt(nw)}, så gammal = ${fmt(nw)} / ${fac(s)}.`)
        : about(v, nw * (100 + s) / 100) ? `Du räknade framåt en gång till. Baklänges delar du med faktorn: ${fmt(nw)} / ${fac(s)}.`
          : eq(v, nw - s) ? `Du räknade med ${p} kronor – inte ${p} procent.` : null) });
  }
}
function gFindChange() {
  for (;;) {
    const old = pick([400, 480, 500, 640, 750, 800, 900, 1200, 1500, 2000]), p = pick([4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 35, 40]), up = Math.random() < 0.5, s = up ? p : -p;
    if ((old * (100 + s)) % 100) continue;
    const nw = old * (100 + s) / 100, d = Math.abs(nw - old);
    return numT({ prompt: `Priset på ${low(itemFor(old)[0])} ${verbed(s)} från <b>${kr(old)}</b> till <b>${kr(nw)}</b>. Med hur många procent ${verbed(s)} priset?`, ans: p, unit: '%', ...facFix(old, s, 'p'), data: { type: 'chg', old, nw },
      hints: ['Förändringen i procent jämförs med det gamla priset.', `Förändringen: ${fmt(nw)} − ${fmt(old)} = ${up ? '' : '−'}${fmt(d)} kr. Eller faktorn: ${fmt(nw)} / ${fmt(old)}.`, `${fmt(d)} / ${fmt(old)} = ? Gör om till procent.`],
      why: `${fmt(d)} / ${fmt(old)} = ${num(p / 100)} = ${p} %. Med faktorn: ${fmt(nw)} / ${fmt(old)} = ${fac(s)}, alltså en ${up ? 'ökning' : 'minskning'} med ${p} %.`, sol: pc(p),
      miss: (v) => (eq(v, d) ? `${kr(d)} är förändringen i kronor. I procent: ${fmt(d)} / ${fmt(old)}.`
        : near1(v, d * 100 / nw) || about(v, d * 100 / nw) ? `Du delade med det nya priset. Förändringen jämförs med det gamla: ${fmt(d)} / ${fmt(old)}.`
          : eq(v, 100 + s) ? `${100 + s} % är det nya priset i procent av det gamla. Förändringen är skillnaden mot 100 %.` : null) });
  }
}
const PAIRS = [[10, 10], [20, -20], [-10, -10], [50, -50], [20, 10], [10, -10], [30, -30], [40, 10], [-50, 20], [20, 20], [-20, -20], [25, 25]];
function gTwoSteps() {
  const [a, b] = pick(PAIRS), f = (100 + a) * (100 + b), ch = (f - 10000) / 100, up = ch > 0;
  return numT({ prompt: `Ett pris ${verb(a)} med <b>${Math.abs(a)} %</b>, och sedan ${verb(b)} det nya priset med <b>${Math.abs(b)} %</b>. Hur många procent <b>${up ? 'högre' : 'lägre'}</b> är priset nu än från början?`, ans: Math.abs(ch), unit: '%', data: { type: 'two2', a, b },
    show: (m) => m.set({ old: 100, steps: [a, b] }),
    hints: ['Testa med ett påhittat startpris, till exempel 100 kr.', `100 kr → ${num(100 + a)} kr → ${num(f / 100)} kr.`, `Med faktorer: ${fac(a)} · ${fac(b)} = ${num(f / 10000)}.`],
    why: `${fac(a)} · ${fac(b)} = ${num(f / 10000)} – ${up ? 'en ökning' : 'en minskning'} med ${pc(Math.abs(ch))}. Procent efter varandra multipliceras – det andra steget räknas på det nya priset.`, sol: pc(Math.abs(ch)),
    miss: (v) => (a + b !== 0 && eq(v, Math.abs(a + b)) ? `Du lade ihop procenten. Men det andra steget räknas på det nya priset: ${fac(a)} · ${fac(b)} = ${num(f / 10000)}.`
      : a + b === 0 && v === 0 ? `De tar inte ut varandra. Testa med 100 kr: först ${num(100 + a)} kr, sedan ${num(f / 100)} kr.` : null) });
}
const BACK = [[20, -25], [10, -10], [50, -20], [20, -10], [-20, -10], [25, -40], [60, -25], [-10, 20], [30, -20]];
function gBackTwo() {
  for (;;) {
    const [a, b] = pick(BACK), O = pick([400, 500, 600, 800, 1000, 1200, 1500, 2000]), prod = O * (100 + a) * (100 + b);
    if (prod % 10000) continue;
    const F = prod / 10000, ff = (100 + a) * (100 + b) / 10000, wrongSum = F * 100 / (100 + a + b);
    return numT({ prompt: `Ett pris ${verb(a)} först med <b>${Math.abs(a)} %</b> och ${verb(b)} sedan med <b>${Math.abs(b)} %</b>. Nu kostar varan <b>${kr(F)}</b>. Vad kostade den från början?`, ans: O, unit: 'kr', data: { type: 'back2', a, b, F },
      show: (m) => m.set({ old: O, steps: [a, b] }), model: (m) => m.set({ old: O, steps: [a, b], hide: 'old' }),
      hints: ['Skriv båda förändringarna som faktorer och multiplicera dem.', `${fac(a)} · ${fac(b)} = ${num(ff)}. Från början · ${num(ff)} = ${fmt(F)}.`, `Från början = ${fmt(F)} / ${num(ff)}.`],
      why: `${fac(a)} · ${fac(b)} = ${num(ff)}, och ${fmt(F)} / ${num(ff)} = ${kr(O)}. Kontroll: ${fmt(O)} · ${fac(a)} · ${fac(b)} = ${kr(F)}.`, sol: kr(O),
      miss: (v) => (a + b !== 0 && about(v, wrongSum) ? `Du lade ihop procenten till ${a + b > 0 ? '+' : '−'}${Math.abs(a + b)} %. Faktorerna ska multipliceras: ${fac(a)} · ${fac(b)} = ${num(ff)}.`
        : a + b === 0 && eq(v, F) ? `+${Math.abs(a)} % och −${Math.abs(a)} % tar inte ut varandra: ${fac(a)} · ${fac(b)} = ${num(ff)}.`
          : about(v, F * (100 - a) * (100 - b) / 10000) ? 'Att göra tvärtom med procenten fungerar inte baklänges. Dela med faktorerna i stället.' : null) });
  }
}
function gVat() {
  const E = pick([160, 240, 400, 600, 720, 800, 1000, 1200, 1600, 2000, 3200]), P = E * 5 / 4, V = P - E, [It] = itemFor(P);
  return numT({ prompt: `Momsen är 25 % på de flesta varor i Sverige. ${It} kostar <b>${kr(P)}</b> med moms. Hur många kronor av priset är moms?`, ans: V, unit: 'kr', data: { type: 'vat', P },
    show: (m) => m.set({ old: E, steps: [25] }), model: (m) => m.set({ old: E, steps: [25], hide: 'old' }),
    hints: ['Momsen räknas på priset <i>utan</i> moms. Priset med moms är 125 % av det.', `Utan moms: ${fmt(P)} / 1,25.`, `Momsen = ${fmt(P)} − ${fmt(E)}.`],
    why: `Utan moms: ${fmt(P)} / 1,25 = ${kr(E)}. Momsen: ${fmt(P)} − ${fmt(E)} = ${kr(V)} – som är 25 % av ${kr(E)} men bara 20 % av ${kr(P)}.`, sol: kr(V),
    miss: (v) => (eq(v, P / 4) ? `25 % av ${kr(P)} = ${kr(P / 4)} – men momsen räknas på priset utan moms. Utan moms = ${fmt(P)} / 1,25 = ${kr(E)}.` : eq(v, E) ? `${kr(E)} är priset utan moms. Momsen är skillnaden.` : eq(v, P * 3 / 4) ? 'Det är 75 % av priset. Börja med priset utan moms: priset / 1,25.' : null) });
}

// =========================================================================================
// Station 4: Jämförpriset
// =========================================================================================
// Products, pack sizes (g, ml or st) and the range of a realistic comparison price (kr/kg, kr/l, kr/st) per
// size. Prices are made up but about what a Swedish food shop asks in 2026.
const PROD = {
  havre: { name: 'havregryn', Name: 'Havregryn', u: 'g', sizes: { 500: [24, 44], 750: [20, 38], 1000: [18, 34], 1500: [15, 28] }, price: [5, 80] },
  pasta: { name: 'pasta', Name: 'Pasta', u: 'g', sizes: { 500: [24, 50], 1000: [18, 38] }, price: [5, 80] },
  kaffe: { name: 'kaffe', Name: 'Kaffe', u: 'g', sizes: { 250: [180, 280], 450: [140, 220], 500: [130, 210], 1000: [120, 190] }, price: [20, 250] },
  juice: { name: 'apelsinjuice', Name: 'Apelsinjuice', u: 'ml', sizes: { 250: [36, 60], 1000: [16, 32], 1500: [14, 26], 2000: [13, 24] }, price: [5, 80] },
  mjolk: { name: 'mjölk', Name: 'Mjölk', u: 'ml', sizes: { 500: [16, 26], 1000: [13, 20], 1500: [12, 17] }, price: [5, 60] },
  gradde: { name: 'vispgrädde', Name: 'Vispgrädde', u: 'ml', dl: true, sizes: { 200: [80, 120], 300: [65, 100], 500: [55, 85] }, price: [5, 80] },
  ost: { name: 'ost', Name: 'Ost', u: 'g', sizes: { 450: [89, 149], 700: [85, 140], 1100: [80, 130] }, price: [30, 200] },
  agg: { name: 'ägg', Name: 'Ägg', u: 'st', sizes: { 6: [4, 6], 10: [3.5, 5.5], 12: [3.3, 5], 15: [3.2, 4.8], 24: [2.8, 4.2] }, price: [10, 160] },
};
const per = (p) => (p.u === 'g' ? 'kg' : p.u === 'ml' ? 'l' : 'st');
const perWord = (p) => (p.u === 'g' ? 'kilo' : p.u === 'ml' ? 'liter' : 'styck');
const sizeLabel = (p, S) => (p.u === 'st' ? `${S} st` : p.u === 'g' ? (S < 1000 ? `${S} g` : `${num(S / 1000)} kg`) : S >= 1000 ? `${num(S / 1000)} l` : p.dl ? `${num(S / 100)} dl` : `${num(S / 10)} cl`);
const amount = (p, S) => (p.u === 'st' ? S : S / 1000);       // in kg, l or st
const jmfOre = (p, S, P) => (p.u === 'st' ? P / S : P * 1000 / S);   // öre per kg, l or st (exact when whole)
const jmfText = (p, J) => `${kr(J / 100)}/${per(p)}`;
// every pack size and shelf price (whole kronor, ,50 or ,90) whose comparison price is exact to the öre
const COMBOS = {};
for (const [id, p] of Object.entries(PROD)) {
  COMBOS[id] = [];
  for (const [s, [lo, hi]] of Object.entries(p.sizes)) {
    const S = +s;
    for (let k = 1; k <= 400; k++) for (const P of [k * 100, k * 100 + 50, k * 100 + 90]) {
      const exact = p.u === 'st' ? P % S === 0 : (P * 1000) % S === 0; if (!exact) continue;
      const J = jmfOre(p, S, P); if (J < lo * 100 || J > hi * 100) continue;
      COMBOS[id].push({ S, P, J, easy: J % 100 === 0 && P % 50 === 0 && (p.u === 'st' || S % 500 === 0) });
    }
  }
}
const shelfFix = (prod, pk) => ({ model: (m) => m.set({ prod, pk, hideJ: true }), show: (m) => m.set({ prod, pk }) });
function gJmf(lv, only = null) {
  const id = only ? pick(only) : pick(lv <= 1 ? ['havre', 'pasta', 'juice', 'mjolk'] : ['havre', 'pasta', 'kaffe', 'juice', 'gradde', 'mjolk']), p = PROD[id];
  const list = COMBOS[id].filter((c) => (lv <= 1 ? c.easy : !c.easy || Math.random() < 0.3) && (!only || c.S < 1000));
  const { S, P, J } = pick(list), A = amount(p, S), L = sizeLabel(p, S), pr = P / 100, ans = J / 100;
  const smallUnit = p.u === 'g' ? 'gram' : 'milliliter';
  return numT({ prompt: `En förpackning ${p.name} på <b>${L}</b> kostar <b>${kr(pr)}</b>. Vad är jämförpriset i <b>kr/${per(p)}</b>?`, ans, unit: `kr/${per(p)}`, ...shelfFix(id, [{ S, P }]), data: { type: 'jmf', id, S, P },
    hints: [`Jämförpris = pris / mängd – med mängden i ${p.u === 'g' ? 'kilo' : 'liter'}.`, `${L} = ${num(A)} ${per(p)}.${p.u === 'ml' ? ' (1 l = 10 dl = 100 cl.)' : ''}`, `${num(pr)} / ${num(A)} = ?`],
    why: `${kr(pr)} / ${num(A)} ${per(p)} = ${jmfText(p, J)}. Så mycket skulle ${p.u === 'g' ? 'ett kilo' : 'en liter'} kosta.`, sol: jmfText(p, J),
    miss: (v) => (about(v, A / pr) ? `Du delade mängden med priset – det ger ${per(p)} per krona. Jämförpris = kronor / ${per(p)}.`
      : about(v, pr / S) ? `${num(v)} kr är priset per ${smallUnit}. Gör om till ${per(p)} först: ${L} = ${num(A)} ${per(p)}.`
        : about(v, pr * A) ? `Du multiplicerade. Kronor per ${per(p)} = kronor delat med ${per(p)}.`
          : S < 1000 && (about(v, pr / (S / 100)) || about(v, pr / (S / 10000)) || about(v, pr / (S / 10))) ? `${L} = ${num(A)} ${per(p)}${p.u === 'ml' ? ' (1 l = 10 dl = 100 cl)' : ' (1 kg = 1 000 g)'}.` : null) });
}
const ST = [
  { name: 'ägg', Name: 'ägg', sizes: [6, 10, 12, 15, 24], j: [2.8, 6], word: 'Ett paket med' },
  { name: 'tepåsar', sizes: [20, 25, 50, 100], j: [0.4, 1.6], word: 'En ask med' },
  { name: 'glasspinnar', sizes: [4, 6, 8, 10], j: [5, 12], word: 'Ett paket med' },
];
function gJmfSt(lv) {
  for (;;) {
    const T = pick(ST), S = pick(T.sizes), P = ri(5, 120) * 100 + pick([0, 50, 90]), J = P / S;
    if (P % S || J < T.j[0] * 100 || J > T.j[1] * 100 || (lv <= 1 && J % 10)) continue;
    const pr = P / 100, ans = J / 100;
    return numT({ prompt: `${T.word} <b>${S} ${T.name}</b> kostar <b>${kr(pr)}</b>. Vad kostar det per styck, i <b>kr/st</b>?`, ans, unit: 'kr/st', data: { type: 'st', S, P },
      ...(T.name === 'ägg' ? shelfFix('agg', [{ S, P }]) : {}),
      hints: ['Jämförpris per styck = pris / antal.', `${kr(pr)} delat på ${S} stycken.`, `${num(pr)} / ${S} = ?`],
      why: `${num(pr)} / ${S} = ${kr(ans)} per styck.`, sol: `${kr(ans)}/st`,
      miss: (v) => (about(v, S / pr) ? 'Du delade antalet med priset – det ger hur många du får per krona. Kronor per styck = kronor / antal.' : about(v, pr * S) ? 'Du multiplicerade. Per styck = pris / antal.' : null) });
  }
}
// two or three packs of the same product: which is cheapest per kilo or litre?
function gCheapest(lv) {
  const k = lv <= 2 ? 2 : 3, bigOk = Math.random() < 0.5;
  for (let i = 0; i < 5000; i++) {
    const id = pick(['havre', 'pasta', 'kaffe', 'juice', 'mjolk', 'gradde', 'agg']), p = PROD[id], sizes = shuffle(Object.keys(p.sizes).map(Number)).slice(0, k);
    if (sizes.length < k) continue;
    const pk = sizes.sort((a, b) => a - b).map((S) => pick(COMBOS[id].filter((c) => c.S === S)));
    const Js = pk.map((c) => c.J), min = Math.min(...Js), best = Js.indexOf(min);
    if (Js.filter((j) => j - min < 100).length > 1) continue;                    // the cheapest at least 1 kr better
    if (bigOk !== (best === k - 1)) continue;                                  // sometimes the biggest pack is not the cheapest
    const lab = (c) => `${sizeLabel(p, c.S)} för ${kr(c.P / 100)}`, line = (c) => `${sizeLabel(p, c.S)}: ${krn(c.P / 100)} / ${num(amount(p, c.S))} = ${jmfText(p, c.J)}`;
    const lowP = pk.reduce((a, c) => (c.P < a.P ? c : a)), bigC = pk[k - 1];
    const opts = [pk[best], ...pk.filter((c, j) => j !== best)].map((c, j) => (j === 0 ? lab(c) : { t: lab(c), miss: `${line(c)}. ${lab(pk[best])} ger ${jmfText(p, pk[best].J)}.${c === lowP ? ' Lägst pris per förpackning betyder inte lägst jämförpris.' : c === bigC ? ' Den största förpackningen är inte alltid billigast.' : ''}` }));
    return choiceT({ prompt: `${p.Name} finns i ${k === 2 ? 'två' : 'tre'} förpackningar. Vilken är billigast per ${perWord(p)}?`, options: opts, ...shelfFix(id, pk.map(({ S, P }) => ({ S, P }))), data: { type: 'cheap', id, pk },
      hints: [`Räkna ut jämförpriset – kronor per ${per(p)} – för varje förpackning.`, `Mängderna i ${per(p)}: ${pk.map((c) => `${sizeLabel(p, c.S)} = ${num(amount(p, c.S))} ${per(p)}`).join(', ')}.`, `${line(pk[0])}. Gör likadant med ${k === 2 ? 'den andra' : 'de andra'}.`],
      why: `${pk.map(line).join('; ')}. Billigast per ${perWord(p)} är ${lab(pk[best])}.` });
  }
  throw new Error('gCheapest');
}
function gPriceFromJmf() {
  for (;;) {
    const [name, lo, hi] = pick([['En bit ost', 89, 149], ['Ett paket köttfärs', 99, 139], ['Ett paket kycklingfilé', 89, 129], ['En bit lax', 199, 299]]);
    const J = ri(lo, hi) * 100 + pick([0, 0, 90]), g = ri(30, 120) * 10;
    if (g % 100 === 0 || (J * g) % 1000 || J > hi * 100) continue;
    const ans = J * g / 100000, jk = J / 100;
    return numT({ prompt: `Jämförpriset är <b>${kr(jk)}/kg</b>. ${name} väger <b>${g} g</b>. Vad kostar ${name.startsWith('En bit') ? 'biten' : 'paketet'}?`, ans, unit: 'kr', data: { type: 'price', J, g },
      ...(name === 'En bit ost' ? { model: (m) => m.set({ prod: 'ost', pk: [{ S: g, P: J * g / 1000 }], hideP: true }), show: (m) => m.set({ prod: 'ost', pk: [{ S: g, P: J * g / 1000 }] }) } : {}),
      hints: ['Jämförpriset är priset för ett helt kilo. Hur stor del av ett kilo är det?', `${g} g = ${num(g / 1000)} kg.`, `${num(jk)} · ${num(g / 1000)} = ?`],
      why: `${num(jk)} kr/kg · ${num(g / 1000)} kg = ${kr(ans)}.`, sol: kr(ans),
      miss: (v) => (about(v, jk / (g / 1000)) ? 'Du delade. Pris = jämförpris · vikt i kilo.' : about(v, jk * g) ? `Vikten ska vara i kilo: ${g} g = ${num(g / 1000)} kg.` : about(v, jk * g / 100) ? `${g} g = ${num(g / 1000)} kg – inte ${num(g / 100)} kg.` : null) });
  }
}
function gHg() {
  const H = pick([790, 890, 990, 1090, 1190, 1290]), h = H / 100;
  if (Math.random() < 0.4) {
    const ans = h * 10;
    return numT({ prompt: `Lösgodis kostar <b>${kr(h)}/hg</b>. Vad blir kilopriset (kr/kg)?`, ans, unit: 'kr/kg', data: { type: 'hgkg', H },
      hints: ['Hur många hekto (hg) går det på ett kilo?', '1 hg = 100 g, så 1 kg = 10 hg.', `${num(h)} · 10 = ?`],
      why: `1 kg = 10 hg, så kilopriset är ${num(h)} · 10 = ${kr(ans)}/kg.`, sol: `${kr(ans)}/kg`,
      miss: (v) => (eq(v, h * 100) ? '1 kg = 10 hg, inte 100 hg (1 hg = 100 g).' : eq(v, h / 10) ? 'Kilopriset är större än hektopriset: ett kilo är tio hekto.' : null) });
  }
  const g = ri(12, 60) * 10, ans = H * g / 10000;
  return numT({ prompt: `Lösgodis kostar <b>${kr(h)}/hg</b>. Du tar <b>${g} g</b>. Vad kostar det?`, ans, unit: 'kr', data: { type: 'hgg', H, g },
    hints: ['Hur många hekto är det? 1 hg = 100 g.', `${g} g = ${num(g / 100)} hg.`, `${num(h)} · ${num(g / 100)} = ?`],
    why: `${g} g = ${num(g / 100)} hg, och ${num(h)} · ${num(g / 100)} = ${kr(ans)}.`, sol: kr(ans),
    miss: (v) => (about(v, h * g) ? `${num(h)} kr är priset för ett hekto, inte för ett gram. ${g} g = ${num(g / 100)} hg.` : about(v, h * g / 1000) ? `${g} g är ${num(g / 100)} hg – inte ${num(g / 1000)} hg (1 hg = 100 g).` : about(v, h * g / 10) ? `${g} g = ${num(g / 100)} hg (1 hg = 100 g).` : null) });
}
// buy the big pack or several small ones?
function gSave() {
  for (let i = 0; i < 5000; i++) {
    const id = pick(['havre', 'pasta', 'juice', 'mjolk', 'kaffe']), p = PROD[id], list = COMBOS[id];
    const small = pick(list), big = pick(list.filter((c) => c.S > small.S && c.S % small.S === 0));
    if (!big || big.J >= small.J - 100) continue;
    const n = big.S / small.S, ans = (n * small.P - big.P) / 100;
    if (ans <= 0) continue;
    return numT({ prompt: `${p.Name}: ${sizeLabel(p, small.S)} kostar ${kr(small.P / 100)} och ${sizeLabel(p, big.S)} kostar ${kr(big.P / 100)}. Du behöver ${sizeLabel(p, big.S)}. Hur många kronor sparar du på att köpa den stora förpackningen i stället för ${n} små?`, ans, unit: 'kr', ...shelfFix(id, [small, big].map(({ S, P }) => ({ S, P }))), data: { type: 'save', id, small, big },
      hints: [`Hur många små förpackningar blir det ${sizeLabel(p, big.S)}?`, `${n} små kostar ${n} · ${krn(small.P / 100)} = ${kr(n * small.P / 100)}.`, `${krn(n * small.P / 100)} − ${krn(big.P / 100)} = ?`],
      why: `${n} · ${kr(small.P / 100)} = ${kr(n * small.P / 100)}, och den stora kostar ${kr(big.P / 100)}. Du sparar ${kr(ans)}. (Jämförpriser: ${jmfText(p, small.J)} och ${jmfText(p, big.J)}.)`, sol: kr(ans),
      miss: (v) => (about(v, (small.J - big.J) / 100) ? `Det är skillnaden per ${per(p)}. Du köper ${num(amount(p, big.S))} ${per(p)}.` : about(v, (big.P - small.P) / 100) ? `Det är skillnaden mellan en stor och en liten. Men du behöver ${n} små för att få lika mycket.` : null) });
  }
  throw new Error('gSave');
}
function gMore() {
  const x = pick([20, 25, 50, 10, 30, 60]), exact = 100 - 10000 / (100 + x), id = pick(['havre', 'pasta', 'kaffe']);
  return numT({ prompt: `En förpackning ${PROD[id].name} får <b>${x} % mer innehåll</b> för samma pris. Med hur många procent sjunker jämförpriset? Svara med högst en decimal.`, ans: exact, tol: 0.05, unit: '%', data: { type: 'more', x },
    hints: ['Testa med siffror: 1 kg för 100 kr. Hur mycket får du nu – och vad blir kilopriset?', `${fac(x)} kg för 100 kr: 100 / ${fac(x)} ≈ ${nd(10000 / (100 + x), 2)} kr/kg.`, `Från 100 kr/kg till ≈ ${nd(10000 / (100 + x), 2)} kr/kg. Hur många procent är det lägre?`],
    why: `Mängden blir ${fac(x)} gånger så stor, så jämförpriset blir 1 / ${fac(x)} ≈ ${nd(100 / (100 + x), 4)} av det gamla – en sänkning med ${Number.isInteger(exact * 10) ? '' : 'ungefär '}${pc(Math.round(exact * 10) / 10)}. Inte ${x} %, eftersom priset delas med ${fac(x)}.`, sol: pc(Math.round(exact * 10) / 10),
    miss: (v) => (eq(v, x) ? `Jämförpriset sjunker inte med ${x} %. Priset delas med ${fac(x)}: 1 / ${fac(x)} ≈ ${nd(100 / (100 + x), 3)}.` : about(v, x / 2) ? 'Testa med siffror: 1 kg för 100 kr blir ' + `${fac(x)} kg för 100 kr.` : null) });
}
function gBreakEven() {
  for (let i = 0; i < 5000; i++) {
    const id = pick(['havre', 'pasta', 'juice', 'kaffe', 'mjolk']), p = PROD[id], small = pick(COMBOS[id]);
    const bigS = pick(Object.keys(p.sizes).map(Number).filter((S) => S > small.S)); if (!bigS) continue;
    const top = small.P * bigS / small.S; if (!Number.isInteger(top)) continue;
    const ans = top / 100, r = bigS / small.S;
    return numT({ prompt: `${p.Name}: ${sizeLabel(p, small.S)} kostar ${kr(small.P / 100)}. Vad får en förpackning på <b>${sizeLabel(p, bigS)}</b> <b>högst</b> kosta för att inte vara dyrare per ${perWord(p)}?`, ans, unit: 'kr', data: { type: 'even', id, small, bigS },
      hints: [`Räkna ut jämförpriset för ${sizeLabel(p, small.S)}.`, `${krn(small.P / 100)} / ${num(amount(p, small.S))} = ${jmfText(p, small.J)}.`, `${sizeLabel(p, bigS)} = ${num(amount(p, bigS))} ${per(p)}: ${krn(small.J / 100)} · ${num(amount(p, bigS))} = ?`],
      why: `Jämförpris ${jmfText(p, small.J)}. ${krn(small.J / 100)} · ${num(amount(p, bigS))} = ${kr(ans)}. Eller: ${sizeLabel(p, bigS)} är ${num(r)} gånger så mycket, och ${num(r)} · ${krn(small.P / 100)} = ${kr(ans)}.`, sol: kr(ans),
      miss: (v) => (about(v, small.P / 100 * amount(p, bigS)) && !eq(amount(p, bigS), r) ? `Du multiplicerade med ${num(amount(p, bigS))}. Men ${sizeLabel(p, bigS)} är ${num(r)} gånger så mycket som ${sizeLabel(p, small.S)}.` : about(v, small.J / 100) ? 'Det är jämförpriset. Hur mycket kostar hela förpackningen?' : null) });
  }
  throw new Error('gBreakEven');
}
// a challenge in the model: more expensive per pack, but cheapest per kilo or litre
const GOALS = [
  { prod: 'havre', pk: [{ S: 750, P: 2490 }, { S: 1000, P: 3190 }, { S: 500, P: 1990 }], sol: { S: 1500, P: 3990 } },
  { prod: 'juice', pk: [{ S: 1000, P: 1990 }, { S: 1500, P: 2790 }, { S: 250, P: 1190 }], sol: { S: 2000, P: 3490 } },
  { prod: 'kaffe', pk: [{ S: 450, P: 7990 }, { S: 500, P: 8490 }, { S: 250, P: 5490 }], sol: { S: 1000, P: 15900 } },
  { prod: 'agg', pk: [{ S: 12, P: 4590 }, { S: 15, P: 5490 }, { S: 6, P: 2790 }], sol: { S: 24, P: 7990 } },
];
function gShelfGoal() {
  const g = pick(GOALS), p = PROD[g.prod], [a, b] = g.pk, J = (c) => jmfOre(p, c.S, c.P);
  return { kind: 'live', data: { type: 'goal', g },
    prompt: `Utmaning: ändra förpackning <b>C</b> – pris och storlek – så att den blir <b>billigast per ${perWord(p)}</b>, men ändå <b>kostar mer</b> än både A och B.`,
    model: (m) => m.set({ prod: g.prod, pk: g.pk, sel: 2, only: 2 }),
    check(s) {
      const c = s.pk[2];
      if (c.P <= Math.max(a.P, b.P)) return `C kostar ${kr(c.P / 100)}. Den ska kosta mer än både A (${kr(a.P / 100)}) och B (${kr(b.P / 100)}).`;
      const jc = J(c), jm = Math.min(J(a), J(b));
      if (jc >= jm) return `C:s jämförpris är ${kr(Math.round(jc) / 100)}/${per(p)} – det ska vara lägre än ${kr(Math.round(jm) / 100)}/${per(p)}.`;
      return true;
    },
    reveal: (m) => m.set({ prod: g.prod, pk: [a, b, g.sol], sel: 2 }),
    hints: [`En dyrare förpackning kan vara billigare per ${perWord(p)} om den innehåller mer. Börja med storleken.`, `A: ${jmfText(p, J(a))}, B: ${jmfText(p, J(b))}. C ska ha lägre jämförpris än ${jmfText(p, Math.min(J(a), J(b)))}.`, `Prova ${sizeLabel(p, g.sol.S)} och ett pris strax över ${kr(Math.max(a.P, b.P) / 100)}.`],
    why: `Ett högre pris per förpackning kan ändå ge ett lägre jämförpris – om förpackningen innehåller mycket mer. Till exempel ${sizeLabel(p, g.sol.S)} för ${kr(g.sol.P / 100)} = ${kr(Math.round(J(g.sol)) / 100)}/${per(p)}.`,
    solution: `${sizeLabel(p, g.sol.S)} för ${kr(g.sol.P / 100)}.` };
}

// =========================================================================================
// Station 5: Hastighet
// =========================================================================================
const VEH = {
  cykel: { v: [12, 15, 16, 18, 20, 24], dist: (v, t) => `Du cyklar i <b>${v} km/h</b> i <b>${t}</b>. Hur långt cyklar du?`, speed: (s, t) => `Du cyklar <b>${s} km</b> på <b>${t}</b>. Vad är din medelhastighet i km/h?`, time: (s, v) => `Hur många <b>minuter</b> tar det att cykla <b>${s} km</b> i <b>${v} km/h</b>?` },
  buss: { v: [30, 36, 40, 45, 48, 50, 60, 72, 75, 80, 90], dist: (v, t) => `En buss kör med medelhastigheten <b>${v} km/h</b> i <b>${t}</b>. Hur långt kör den?`, speed: (s, t) => `En buss kör <b>${s} km</b> på <b>${t}</b>. Vad är medelhastigheten i km/h?`, time: (s, v) => `Hur många <b>minuter</b> tar det för en buss att köra <b>${s} km</b> i <b>${v} km/h</b>?` },
  tag: { v: [80, 90, 120, 150, 160, 180, 200], dist: (v, t) => `Ett tåg håller <b>${v} km/h</b> i <b>${t}</b>. Hur långt kommer det?`, speed: (s, t) => `Ett tåg kör <b>${s} km</b> på <b>${t}</b>. Vad är medelhastigheten i km/h?`, time: (s, v) => `Hur många <b>minuter</b> tar det för ett tåg att köra <b>${s} km</b> i <b>${v} km/h</b>?` },
  ga: { v: [4, 5, 6], dist: (v, t) => `Du går i <b>${v} km/h</b> i <b>${t}</b>. Hur långt går du?`, speed: (s, t) => `Du går <b>${s} km</b> på <b>${t}</b>. Vad är din medelhastighet i km/h?`, time: (s, v) => `Hur många <b>minuter</b> tar det att gå <b>${s} km</b> i <b>${v} km/h</b>?` },
};
const vehOf = (k) => (k === 'cykel' || k === 'ga' ? 'cykel' : 'buss');
const tripFix = (k, v, m, hide) => ({ model: (mm) => mm.set({ veh: vehOf(k), v, m, hide }), show: (mm) => mm.set({ veh: vehOf(k), v, m }) });
// the hour-and-minutes mistake: 1 h 30 min written as 1,3 h, 45 min as 0,45 h
const wrongH = (m) => Math.floor(m / 60) + (m % 60) / 100;
const wrongHText = (m) => (m < 60 ? `${m} min är inte ${num(wrongH(m))} h – en timme har 60 minuter, inte 100.` : `${hmText(m)} är inte ${num(wrongH(m))} h: ${m % 60} min = ${hText(m % 60)}.`);
function gMinToH() {
  const m = pick([15, 30, 45, 6, 12, 18, 36, 48, 54, 90, 75, 72, 105, 150, 24, 3, 42, 135]), ans = m / 60, g = gcd(m, 60);
  return numT({ prompt: `Skriv <b>${hmText(m)}</b> i timmar, som decimaltal.`, ans, unit: 'h', data: { type: 'm2h', m },
    show: (mm) => mm.set({ veh: 'buss', v: 60, m }),
    hints: ['En timme har 60 minuter.', m < 60 ? `${m} min = ${m}/60 h = ${frac(m / g, 60 / g)} h.` : `${hmText(m)} = ${Math.floor(m / 60)} h + ${m % 60}/60 h.`, `${m} / 60 = ?`],
    why: `${hmText(m)} = ${m}/60 h${g > 1 ? ` = ${frac(m / g, 60 / g)} h` : ''} = ${num(ans)} h.`, sol: `${num(ans)} h`,
    miss: (v) => (eq(v, wrongH(m)) ? wrongHText(m) : eq(v, m) ? 'Svara i timmar, inte i minuter.' : about(v, 60 / m) ? 'Fel håll: minuterna ska delas med 60.' : null) });
}
function gHToMin() {
  const h = pick([20, 75, 150, 40, 5, 125, 60, 30, 90, 225, 35, 15, 80]), ans = h * 60 / 100, H = h / 100;
  return numT({ prompt: `Hur många minuter är <b>${num(H)} h</b>?`, ans, unit: 'min', data: { type: 'h2m', h },
    hints: ['En timme har 60 minuter.', `${num(H)} h = ${num(H)} · 60 min.`, h > 100 ? `${Math.floor(H)} h = ${Math.floor(H) * 60} min, och ${num(H - Math.floor(H))} h = ${num((H - Math.floor(H)) * 60)} min.` : `${num(H)} · 60 = ?`],
    why: `${num(H)} · 60 = ${num(ans)} min${ans >= 60 ? ` = ${hmText(ans)}` : ''}.`, sol: `${num(ans)} min`,
    miss: (v) => (h < 100 && eq(v, h) ? `${num(H)} h är inte ${h} min: ${num(H)} · 60 = ${num(ans)} min.` : h > 100 && eq(v, Math.floor(H) * 60 + (h % 100)) ? `${num(H)} h är inte ${Math.floor(H)} h ${h % 100} min: ${num(H - Math.floor(H))} · 60 = ${num((H - Math.floor(H)) * 60)} min.` : about(v, H / 60) ? 'Gånger 60, inte delat med 60.' : null) });
}
function gDistance(lv) {
  for (;;) {
    const k = pick(lv <= 1 ? ['cykel', 'buss', 'ga'] : ['cykel', 'buss', 'tag', 'ga']), V = VEH[k], v = pick(V.v);
    const m = pick(lv <= 1 ? [30, 60, 90, 120, 150, 180] : [15, 20, 40, 45, 50, 75, 80, 100, 105, 12, 36, 48, 70, 135]);
    if ((v * m) % 6) continue;                                     // at most one decimal
    const s = v * m / 60;
    return numT({ prompt: V.dist(v, hmText(m)), ans: s, unit: 'km', ...tripFix(k, v, m, 's'), data: { type: 'dist', v, m },
      hints: ['Sträcka = hastighet · tid. Tiden ska vara i timmar.', `${hmText(m)} = ${hText(m)}.`, `${v} · ${hNum(m)} = ?`],
      why: `${v} km/h · ${hText(m)} = ${num(s)} km.`, sol: `${num(s)} km`,
      miss: (x) => (eq(x, v * m) ? `Du räknade med ${m} som om det vore timmar. ${hmText(m)} = ${hText(m)}.` : (m % 60) && (about(x, v * wrongH(m)) || near1(x, v * wrongH(m))) ? wrongHText(m) : about(x, v / (m / 60)) ? 'Du delade. Sträcka = hastighet · tid.' : null) });
  }
}
function gSpeed() {
  for (;;) {
    const k = pick(['cykel', 'buss', 'tag', 'ga']), V = VEH[k], v = pick(V.v), m = pick([20, 40, 45, 50, 70, 75, 80, 90, 100, 15, 36, 48, 30]);
    if ((v * m) % 6) continue;
    const s = v * m / 60;
    return numT({ prompt: V.speed(num(s), hmText(m)), ans: v, unit: 'km/h', ...tripFix(k, v, m, 'v'), data: { type: 'speed', s, m },
      hints: ['Hastighet = sträcka / tid, med tiden i timmar.', `${hmText(m)} = ${hText(m)}.`, `${num(s)} / ${hNum(m)} = ?`],
      why: `${num(s)} km / ${hText(m)} = ${v} km/h. Kontroll: ${v} · ${hNum(m)} = ${num(s)} km.`, sol: `${v} km/h`,
      miss: (x) => (about(x, s / m) ? `${num(x)} är kilometer per minut. Gör om tiden till timmar: ${hmText(m)} = ${hText(m)}.` : (m % 60) && about(x, s / wrongH(m)) ? wrongHText(m) : about(x, s * m / 60) ? 'Du multiplicerade. Hastighet = sträcka / tid.' : about(x, m / 60 / s) || about(x, m / s) ? 'Fel håll: hastighet = sträcka / tid.' : null) });
  }
}
function gTime() {
  for (;;) {
    const k = pick(['cykel', 'buss', 'tag', 'ga']), V = VEH[k], v = pick(V.v), m = pick([15, 20, 30, 40, 45, 50, 75, 90, 12, 36, 24]);
    if ((v * m) % 6) continue;
    const s = v * m / 60, h = m / 60;
    return numT({ prompt: V.time(num(s), v), ans: m, unit: 'min', ...tripFix(k, v, m, 'm'), data: { type: 'time', s, v },
      hints: ['Tid = sträcka / hastighet. Då får du tiden i timmar.', `${num(s)} / ${v} = ${hText(m)}.`, `${hNum(m)} · 60 = ? minuter.`],
      why: `${num(s)} / ${v} = ${hText(m)} = ${m} min.`, sol: `${m} min`,
      miss: (x) => ((m * 100) % 60 === 0 && eq(x, Math.round(h * 100)) && Math.round(h * 100) !== m ? `${num(h)} h är inte ${Math.round(h * 100)} min: ${num(h)} · 60 = ${m} min.` : about(x, h) ? `Det är tiden i timmar. Svara i minuter: · 60.` : about(x, v / s) || about(x, 60 * v / s) ? 'Fel håll: tid = sträcka / hastighet.' : about(x, s * v) ? 'Du multiplicerade. Tid = sträcka / hastighet.' : null) });
  }
}
function gKmhMs() {
  if (Math.random() < 0.55) {
    const v = pick([18, 36, 54, 72, 90, 108, 126]), ans = v * 10 / 36;
    return numT({ prompt: `En bil kör i <b>${v} km/h</b>. Hur många meter per sekund (m/s) är det?`, ans, unit: 'm/s', data: { type: 'kmh', v },
      show: (mm) => mm.set({ veh: 'buss', v, m: 60 }),
      hints: ['1 km = 1 000 m och 1 h = 3 600 s.', `${v} km/h = ${fmt(v * 1000)} m på 3 600 s.`, `${fmt(v * 1000)} / 3 600 = ${v} / 3,6.`],
      why: `${v} km/h = ${fmt(v * 1000)} m / 3 600 s = ${num(ans)} m/s. Snabbregel: dela med 3,6.`, sol: `${num(ans)} m/s`,
      miss: (x) => (about(x, v / 60) ? 'Du delade bara med 60. En timme är 3 600 sekunder, och 1 km är 1 000 m: dela med 3,6.' : about(x, v * 3.6) ? 'Fel håll: m/s är ett mindre tal än km/h. Dela med 3,6.' : about(x, v * 1000 / 60) ? 'Det är meter per minut. En minut är 60 sekunder.' : about(x, v / 36) || about(x, v / 360) ? 'Dela med 3,6 – kolla var kommat hamnar.' : null) });
  }
  const w = pick([5, 10, 15, 20, 25, 30, 2, 4, 8]), who = w <= 5 ? 'En löpare springer' : w <= 12 ? 'En cyklist cyklar' : 'En bil kör', ans = w * 36 / 10;
  return numT({ prompt: `${who} i <b>${w} m/s</b>. Hur många kilometer i timmen (km/h) är det?`, ans, unit: 'km/h', data: { type: 'ms', w },
    hints: ['På en timme går det 3 600 sekunder.', `${w} m/s = ${w} · 3 600 = ${fmt(w * 3600)} m på en timme.`, `${fmt(w * 3600)} m = ${num(w * 3.6)} km.`],
    why: `${w} m/s · 3 600 s = ${fmt(w * 3600)} m = ${num(ans)} km på en timme: ${num(ans)} km/h. Snabbregel: gånger 3,6.`, sol: `${num(ans)} km/h`,
    miss: (x) => (about(x, w / 3.6) ? 'Fel håll: km/h är ett större tal än m/s. Multiplicera med 3,6.' : about(x, w * 60 / 1000) ? 'En timme är 3 600 sekunder, inte 60.' : about(x, w * 3600) ? `${fmt(w * 3600)} är meter per timme. Gör om till kilometer.` : about(x, w * 60) ? 'Det är meter per minut.' : null) });
}
// average speed over two legs (the trap: the mean of the two speeds)
const AVG = [];
for (const d1 of [10, 15, 20, 30, 40, 45, 60]) for (const v1 of [20, 30, 40, 45, 60, 80, 90]) for (const d2 of [10, 15, 20, 30, 40, 45, 60]) for (const v2 of [20, 30, 40, 45, 60, 80, 90]) {
  if (v1 === v2 || (60 * d1) % v1 || (60 * d2) % v2) continue;
  const m1 = 60 * d1 / v1, m2 = 60 * d2 / v2, A = (d1 + d2) * 60 / (m1 + m2);
  if (Number.isInteger(A) && A !== (v1 + v2) / 2 && m1 + m2 <= 150) AVG.push({ d1, v1, d2, v2, m1, m2, A });
}
function gAverage() {
  const { d1, v1, d2, v2, m1, m2, A } = pick(AVG);
  return numT({ prompt: `En buss kör först <b>${d1} km</b> i <b>${v1} km/h</b> och sedan <b>${d2} km</b> i <b>${v2} km/h</b>. Vad är medelhastigheten för hela resan?`, ans: A, unit: 'km/h', data: { type: 'avg', d1, v1, d2, v2 },
    show: (mm) => mm.set({ veh: 'buss', v: A, m: m1 + m2 }),
    hints: ['Medelhastighet = hela sträckan / hela tiden.', `Tid 1: ${d1} / ${v1} h = ${m1} min. Tid 2: ${d2} / ${v2} h = ${m2} min.`, `${d1 + d2} km på ${m1 + m2} min = ${hText(m1 + m2)}.`],
    why: `${d1 + d2} km på ${hmText(m1 + m2)} (${hText(m1 + m2)}): ${d1 + d2} / ${hNum(m1 + m2)} = ${A} km/h.`, sol: `${A} km/h`,
    miss: (x) => (about(x, (v1 + v2) / 2) ? 'Du tog medelvärdet av hastigheterna. Men bussen kör olika länge i dem. Medelhastighet = hela sträckan / hela tiden.' : about(x, (d1 + d2) / (m1 + m2)) ? 'Det är km per minut. Gör om tiden till timmar.' : null) });
}
// which speed is the fastest (or slowest)? one in km/h, one in m/s, one in km/min
function gFastest() {
  for (;;) {
    const a = pick([54, 60, 63, 66, 70, 72, 75, 50]), w = pick([15, 16, 17, 18, 19, 20, 21]), k = pick([0.9, 1, 1.1, 1.2, 1.25, 0.8]);
    const vals = [a, w * 36 / 10, Math.round(k * 600) / 10], sorted = [...vals].sort((x, y) => x - y);
    if (sorted[1] - sorted[0] < 1 || sorted[2] - sorted[1] < 1) continue;
    const max = Math.random() < 0.6, texts = [`${a} km/h`, `${w} m/s`, `${num(k)} km/min`], conv = [`${a} km/h`, `${w} m/s = ${w} · 3,6 = ${num(vals[1])} km/h`, `${num(k)} km/min = ${num(k)} · 60 = ${num(vals[2])} km/h`];
    const bi = vals.indexOf(max ? sorted[2] : sorted[0]);
    const opts = [bi, ...[0, 1, 2].filter((j) => j !== bi)].map((j, n) => (n === 0 ? texts[j] : { t: texts[j], miss: `${conv[j]}. ${texts[bi]} är ${max ? 'snabbare' : 'långsammare'}.${j === 1 ? ' Ett litet tal i m/s kan vara snabbt: gånger 3,6 ger km/h.' : ''}` }));
    return choiceT({ prompt: `Vilken hastighet är <b>${max ? 'störst' : 'minst'}</b>?`, options: opts, data: { type: 'fast', a, w, k, max },
      hints: ['Gör om alla till samma enhet, till exempel km/h.', 'm/s till km/h: gånger 3,6. km/min till km/h: gånger 60.', conv.join('; ')],
      why: `${conv.join('; ')}. ${max ? 'Störst' : 'Minst'} är ${texts[bi]}.` });
  }
}
// a challenge in the model: exactly S km in at most M minutes, at most 90 km/h
const TRIP_GOALS = [[30, 40], [24, 30], [45, 50], [18, 20], [36, 40], [12, 15]];
function gTripGoal() {
  const [S, M] = pick(TRIP_GOALS), sols = [];
  for (let m = 5; m <= M; m += 5) if ((60 * S) % m === 0 && 60 * S / m <= 90) sols.push([60 * S / m, m]);
  return { kind: 'live', data: { type: 'tripgoal', S, M },
    prompt: `Utmaning: ställ in hastighet och tid så att bussen kör <b>exakt ${S} km</b> på <b>högst ${M} minuter</b> – utan att köra fortare än 90 km/h.`,
    model: (mm) => mm.set({ veh: 'buss', v: 30, m: 60, free: true }),
    check(st) {
      if (st.v * st.m !== 60 * S) return `${st.v} km/h i ${hmText(st.m)} ger ${nd(st.v * st.m / 60, 2)} km – målet är exakt ${S} km.`;
      if (st.m > M) return `${hmText(st.m)} är för lång tid – högst ${M} minuter.`;
      if (st.v > 90) return `${st.v} km/h är för fort – högst 90 km/h.`;
      return true;
    },
    reveal: (mm) => mm.set({ veh: 'buss', v: sols[0][0], m: sols[0][1] }),
    hints: [`Sträcka = hastighet · tid. Vilka par av hastighet och tid ger ${S} km?`, `Till exempel ${sols[0][1]} min = ${hText(sols[0][1])}: hastigheten · ${hNum(sols[0][1])} = ${S}.`, `Hastigheten = ${S} / ${hNum(sols[0][1])} = ${sols[0][0]} km/h.`],
    why: `Lösningar med tid i hela femminuter: ${sols.map(([v, m]) => `${v} km/h i ${m} min`).join(', ')}. Kortare tid kräver högre hastighet.`, solution: `${sols[0][0]} km/h i ${sols[0][1]} min.` };
}
// two travellers towards each other, and one who catches up
const MEET = [];
for (const D of [6, 9, 10, 12, 15, 18, 20, 24, 30, 36]) for (const a of [12, 14, 15, 16, 18, 20]) for (const b of [12, 14, 15, 16, 18, 20, 24]) if (a < b && (60 * D) % (a + b) === 0 && 60 * D / (a + b) <= 90) MEET.push({ D, a, b });
function gMeet() {
  const { D, a, b } = pick(MEET), m = 60 * D / (a + b);
  return numT({ prompt: `Två cyklister är <b>${D} km</b> från varandra och cyklar mot varandra. Den ena håller <b>${a} km/h</b> och den andra <b>${b} km/h</b>. Efter hur många <b>minuter</b> möts de?`, ans: m, unit: 'min', data: { type: 'meet', D, a, b },
    hints: ['Hur mycket minskar avståndet mellan dem på en timme?', `Varje timme kommer de ${a} + ${b} = ${a + b} km närmare varandra.`, `${D} / ${a + b} h · 60 = ? minuter.`],
    why: `Avståndet minskar med ${a + b} km/h. ${D} / ${a + b} = ${hText(m)} = ${m} min.`, sol: `${m} min`,
    miss: (x) => (about(x, 60 * D / a) || about(x, 60 * D / b) ? `Båda cyklar: avståndet minskar med ${a} + ${b} = ${a + b} km varje timme.` : about(x, 60 * D / (b - a)) ? 'När de cyklar mot varandra läggs hastigheterna ihop – de dras inte ifrån.' : about(x, D / (a + b)) ? 'Det är tiden i timmar. Svara i minuter.' : about(x, 100 * D / (a + b)) ? `${num(D / (a + b))} h är inte ${num(100 * D / (a + b))} min – gånger 60.` : null) });
}
const CATCH = [];
for (const v1 of [40, 45, 50, 60, 72]) for (const v2 of [60, 70, 75, 80, 90]) for (const m0 of [10, 15, 20, 30]) if (v2 > v1 && (v1 * m0) % (v2 - v1) === 0 && v1 * m0 / (v2 - v1) <= 120) CATCH.push({ v1, v2, m0 });
function gCatchUp() {
  const { v1, v2, m0 } = pick(CATCH), head = v1 * m0 / 60, m = v1 * m0 / (v2 - v1);
  return numT({ prompt: `En buss åker från skolan i <b>${v1} km/h</b>. <b>${m0} minuter</b> senare kör en lärare efter i bil i <b>${v2} km/h</b>. Hur många minuter efter att bilen startat hinner den ikapp bussen?`, ans: m, unit: 'min', data: { type: 'catch', v1, v2, m0 },
    hints: ['Hur långt hinner bussen innan bilen startar?', `${v1} km/h · ${hNum(m0)} h = ${num(head)} km försprång.`, `Bilen tar in ${v2} − ${v1} = ${v2 - v1} km varje timme: ${num(head)} / ${v2 - v1} h.`],
    why: `Bussens försprång: ${num(head)} km. Bilen tar in ${v2 - v1} km/h, så det tar ${num(head)} / ${v2 - v1} h = ${m} min.`, sol: `${m} min`,
    miss: (x) => (about(x, 60 * head / v2) ? `Bussen står inte still. Bilen tar bara in ${v2} − ${v1} = ${v2 - v1} km varje timme.` : eq(x, m0) ? 'Det är bussens försprång i tid. Hur lång tid tar det för bilen att ta igen det?' : about(x, head / (v2 - v1)) ? 'Det är tiden i timmar. Svara i minuter.' : null) });
}

// every generator by station, for the tests and for the stations in app.js
const GEN = {
  andel: { gDel, gAndel, gHelhet, gWhichCalc, gTwoStep, gShareJoin, gSameAs },
  former: { gPctToDec, gDecToPct, gFracToPct, gSameValue, gPoints, gCompare, gPctOfFrac, gSwap },
  faktor: { gFactorOf, gNewValue, gPctFromFactor, gOldValue, gFindChange, gTwoSteps, gBackTwo, gVat },
  jamfor: { gJmf, gJmfSt, gCheapest, gPriceFromJmf, gHg, gSave, gMore, gBreakEven, gShelfGoal },
  fart: { gMinToH, gHToMin, gDistance, gSpeed, gTime, gKmhMs, gAverage, gFastest, gTripGoal, gMeet, gCatchUp },
};
