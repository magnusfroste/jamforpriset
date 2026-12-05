'use strict';
// Jämförpriset – procent, förändringsfaktor, jämförpris och hastighet för åk 8.
// core.js (stations, stars, sound, result) stays as it is; tasks.js holds the generated tasks and models.js the
// live models. This file is the round: explore a model and guess first, a worked example, then six tasks that
// climb (Nivå 1–3 and Kluring), hints in three steps, an explanation of the typical mistake, missed tasks again
// as repetition, and "Det här kan du nu" at the end.

// ---------- levels ----------
const LV = [null, ['Nivå 1', 'åk 7'], ['Nivå 2', 'åk 8'], ['Nivå 3', 'åk 9'], ['Kluring', 'utmaning']];
const lvName = (l) => `${LV[l][0]} · ${LV[l][1]}`;

// ---------- the number pad (touch first; digits, comma, Backspace and Enter work on a keyboard too) ----------
let activePad = null;
document.addEventListener('keydown', (e) => {
  if (!activePad || activePad.off || !activePad.host.isConnected) return;
  if (/^[0-9]$/.test(e.key)) activePad.press(e.key);
  else if (e.key === ',' || e.key === '.') activePad.press(',');
  else if (e.key === 'Backspace') activePad.press('del');
  else if (e.key === 'Enter') { e.preventDefault(); activePad.press('ok'); }
});
function numpad(host, { onSubmit, unit = '', maxLen = 9 }) {
  let val = '';
  host.innerHTML = `<div class="pad"><div class="padrow"><output class="padout">?</output><span class="unit">${unit}</span></div>
    <div class="keys">${['1', '2', '3', '4', '5', '6', 'del', '7', '8', '9', '0', ',', 'ok'].map((k) => `<button type="button" class="key${k === 'ok' ? ' ok' : ''}" data-k="${k}" aria-label="${k === 'del' ? 'Sudda' : k === 'ok' ? 'Svara' : k === ',' ? 'Decimalkomma' : k}">${k === 'del' ? '⌫' : k === 'ok' ? 'Svara' : k}</button>`).join('')}</div></div>`;
  const out = host.querySelector('.padout');
  const show = () => {
    if (!val) { out.textContent = '?'; return; }
    const [a, b] = val.split(','); const int = a === '' ? '0' : (+a).toLocaleString('sv-SE');
    out.textContent = int + (b !== undefined ? ',' + b : '');
  };
  const pad = { host, off: false,
    press(k) {
      if (pad.off) return;
      if (k === 'del') val = val.slice(0, -1);
      else if (k === 'ok') { if (val !== '' && val !== ',') onSubmit(Number(val.replace(',', '.'))); return; }
      else if (k === ',') { if (!val.includes(',')) val = (val || '0') + ','; }
      else if (val.length < maxLen) val = (val === '0' ? '' : val) + k;
      show();
    },
    clear() { val = ''; show(); },
    lock() { pad.off = true; host.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
  };
  host.querySelector('.pad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) pad.press(b.dataset.k); });
  activePad = pad; show();
  return pad;
}

// ---------- screens ----------
const myStore = makeStore('jamforpriset:');
const reached = myStore.get('reached', {});
const klar = myStore.get('klar', {});
const SIDS = ['andel', 'former', 'faktor', 'jamfor', 'fart', 'quiz'];
for (const s of document.querySelectorAll('section.st')) {
  s.innerHTML = `<div class="head"><h2>${s.dataset.title}</h2><span class="lvl" id="${s.id}-lvl"></span></div>
    <div class="prog" id="${s.id}-prog"></div>
    <div class="split"><div class="taskbox card" id="${s.id}-task"></div>${s.classList.contains('nomodel') ? '' : `<div class="model card" id="${s.id}-model"><div class="mbody"></div><div class="livebar" hidden><p class="livegoal"></p><button type="button" class="primary livecheck">Kontrollera</button><p class="livefb" aria-live="polite"></p></div></div>`}</div>`;
}
function showReach() {
  for (const id of SIDS) {
    const el = $('reach-' + id); if (!el) continue;
    el.textContent = reached[id] ? `Högsta nivå: ${LV[reached[id]][0]}${klar[id] ? ' · klar ✓' : ''}` : '';
  }
}
// the revision once more, as the last line of the grown-up part (core.js writes the one under it)
(() => { const m = (k) => document.querySelector(`meta[name="skolappar:${k}"]`)?.content; const el = $('version-adult'); if (el) el.textContent = `Version ${m('version')} · uppdaterad ${m('updated')}`; })();

// ---------- the round: explore first, then six tasks that climb ----------
function round({ sid, gens, n = 6, model = null, explore = null, learned = '', discuss = '' }) {
  const box = $(sid + '-task'), prog = $(sid + '-prog'), badge = $(sid + '-lvl');
  const livebar = model ? $(sid + '-model').querySelector('.livebar') : null;
  const startLevel = Math.max(1, Math.min(3, (reached[sid] || 1) - 1));
  let level = sid === 'quiz' ? Math.max(2, startLevel) : startLevel;
  let top = level, got = 0, hintsAll = 0, streak = 0, bestStreak = 0, idx = 0, extras = 0, lastGen = null, alive = true;
  const plan = Array.from({ length: n }, () => ({ scored: true, res: null }));
  G.cleanups.push(() => { alive = false; activePad = null; if (livebar) livebar.hidden = true; model?.idle(); });
  const setBadge = (l) => { badge.textContent = lvName(l); badge.classList.toggle('kluring', l === 4); };
  function drawProg() {
    const sym = { first: '✓', late: '↻', shown: '–' };
    prog.innerHTML = plan.map((s, k) => {
      const cls = s.res || (k === idx ? 'cur' : 'todo');
      const label = `${s.scored ? 'Uppgift' : 'Repetition'} ${k + 1}: ${s.res === 'first' ? 'rätt på första försöket' : s.res === 'late' ? 'rätt efter flera försök' : s.res === 'shown' ? 'lösningen visades' : k === idx ? 'nu' : 'kommer'}`;
      return `<span class="dot ${cls}${s.scored ? '' : ' rep'}" role="img" aria-label="${label}">${s.res ? sym[s.res] : k === idx ? '▸' : '·'}</span>`;
    }).join('') + (streak >= 2 ? `<span class="streak">🔥 ${streak} i rad</span>` : '');
  }
  function pickGen(lv) { const list = gens[lv]; let g = pick(list); if (list.length > 1 && g === lastGen) g = pick(list.filter((x) => x !== lastGen)); return g; }

  function showTask() {
    if (!alive) return;
    const slot = plan[idx];
    if (!slot.level) slot.level = level;
    if (!slot.gen) slot.gen = pickGen(slot.level);
    lastGen = slot.gen;
    const lv = slot.level; const t = slot.gen(lv);
    if (window.__jpDebug) window.__jpDebug.t = t;   // read only by the automated test run
    top = Math.max(top, lv); setBadge(lv); drawProg();
    if (model) { if (livebar) livebar.hidden = true; if (t.model) t.model(model); else model.idle(); }
    const no = plan.slice(0, idx + 1).filter((s) => s.scored).length;
    box.innerHTML = `<p class="kicker">${slot.scored ? `Uppgift ${no} av ${n}` : '↻ Repetition: en liknande uppgift igen (räknas inte)'}${lv === 4 ? ' · <span class="klu">Kluring</span>' : ''}${t.kind === 'live' ? ' · <span class="klu">Utmaning i modellen</span>' : ''}</p>
      <div class="prompt">${t.prompt}</div><div class="answer"></div><div class="hints"></div>
      <p class="feedback" aria-live="polite"></p>
      <div class="row actions"><button type="button" class="ghost hintbtn"></button><button type="button" class="primary next" hidden>Nästa</button></div>`;
    const ans = box.querySelector('.answer'), fb = box.querySelector('.feedback'), hb = box.querySelector('.hintbtn'), nx = box.querySelector('.next'), hl = box.querySelector('.hints');
    let attempts = 0, hints = 0, over = false, pad = null;
    const H = (h) => (typeof h === 'function' ? h() : h);
    const hintLabel = () => { hb.textContent = `💡 Ledtråd ${hints + 1} av ${t.hints.length}`; hb.hidden = hints >= t.hints.length; };
    hintLabel();
    hb.onclick = () => { if (over) return; hl.insertAdjacentHTML('beforeend', `<p class="hint"><b>Ledtråd ${hints + 1}:</b> ${H(t.hints[hints])}</p>`); hints++; hintsAll++; sk('hint'); hintLabel(); };
    const liveSay = (ok, html) => { if (!livebar) return; const p = livebar.querySelector('.livefb'); p.className = 'livefb ' + (ok ? 'ok' : 'no'); p.innerHTML = html; };
    function lockAll() { over = true; hb.hidden = true; pad?.lock(); ans.querySelectorAll('button').forEach((b) => { b.disabled = true; }); if (livebar) livebar.querySelector('.livecheck').disabled = true; }
    function right() {
      if (over) return; lockAll(); G.feedback(fb, true, `<b>✓ Rätt!</b> ${H(t.why)}`);
      if (t.kind === 'live') liveSay(true, '✓ Det fungerar! Läs förklaringen vid uppgiften.');
      end(attempts === 0 ? 'first' : 'late');
    }
    function wrong(msg) {
      if (over) return; attempts++; sk('hint');
      const limit = t.kind === 'live' ? 3 : 2;
      if (attempts >= limit) {
        lockAll(); t.reveal?.(t.kind === 'live' ? model : ans);
        G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b><br><b>Lösning:</b> ${H(t.solution) || ''} ${H(t.why)}`);
        if (t.kind === 'live') liveSay(false, `✗ ${msg} Modellen visar nu en lösning.`);
        end('shown');
      } else {
        G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b> Prova igen – eller ta en ledtråd.`);
        if (t.kind === 'live') liveSay(false, `✗ ${msg} Prova igen.`);
      }
      pad?.clear();
    }
    function end(res) {
      slot.res = res;
      if (slot.scored && res === 'first') got++;
      if (res === 'first') { streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0;
      if (res === 'first' && hints <= 1) level = Math.min(4, lv + 1);
      else if (res === 'shown' || attempts >= 2) level = Math.max(1, lv - 1);
      else level = lv;
      if (slot.scored && res !== 'first' && extras < 2) { plan.push({ scored: false, level: lv, gen: slot.gen, res: null }); extras++; }
      if (model && t.show && t.kind !== 'live') { t.show(model); model.note('Modellen visar uppgiften med svaret nu – titta gärna efter.'); }
      drawProg();
      nx.hidden = false; nx.textContent = idx < plan.length - 1 ? 'Nästa uppgift →' : 'Se resultatet';
      nx.onclick = () => { idx++; if (idx < plan.length) showTask(); else done(); };
    }
    const checkNum = (v) => { const r = t.check(v); return r === true ? right() : wrong(r); };
    if (t.kind === 'num') pad = numpad(ans, { unit: t.unit || '', onSubmit: checkNum });
    else if (t.kind === 'choice') {
      ans.innerHTML = '<div class="choices"></div>'; const c = ans.firstChild;
      const opts = t.options.map((o, k) => ({ ...(typeof o === 'string' ? { t: o } : o), ok: k === 0 }));
      for (const o of shuffle(opts)) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o.t; b.dataset.ok = o.ok ? '1' : '';
        b.onclick = () => {
          if (over || b.classList.contains('wrong')) return;
          if (o.ok) { b.classList.add('right'); right(); } else { b.classList.add('wrong'); wrong(o.miss); if (over) c.querySelector('[data-ok="1"]').classList.add('right'); }
        };
        c.append(b);
      }
    } else if (t.kind === 'chips') {
      ans.innerHTML = `<div class="chips">${t.items.map((x, k) => `<button type="button" class="chip tog" data-k="${k}" aria-pressed="false">${x.t}</button>`).join('')}</div><button type="button" class="primary submit">Svara</button>`;
      ans.querySelectorAll('.tog').forEach((b) => { b.onclick = () => { if (!over) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }; });
      ans.querySelector('.submit').onclick = () => {
        const sel = [...ans.querySelectorAll('.tog[aria-pressed="true"]')].map((b) => t.items[+b.dataset.k]);
        if (!sel.length) { G.feedback(fb, false, 'Markera minst en först.'); return; }
        const r = t.check(sel); r === true ? right() : wrong(r);
      };
      t.reveal = () => ans.querySelectorAll('.tog').forEach((b) => b.setAttribute('aria-pressed', String(t.right.includes(t.items[+b.dataset.k]))));
    } else if (t.kind === 'live') {
      ans.innerHTML = `<p class="tip">${t.tip || 'Ändra i modellen och tryck <b>Kontrollera</b> när du tror att du har en lösning. Det finns mer än en väg.'}</p>`;
      livebar.hidden = false; liveSay(true, ''); livebar.querySelector('.livefb').className = 'livefb';
      livebar.querySelector('.livegoal').innerHTML = `<b>Mål:</b> ${t.prompt.replace(/^Utmaning: /, '')}`;
      const btn = livebar.querySelector('.livecheck'); btn.disabled = false;
      btn.onclick = () => { if (over) return; const r = t.check(model.get()); r === true ? right() : wrong(r); };
    }
  }

  function done() {
    const bonus = hintsAll === 0 && got >= n - 2 ? 1 : 0;
    reached[sid] = Math.max(reached[sid] || 0, top); myStore.set('reached', reached);
    if (bestStreak >= 4) { klar[sid] = true; myStore.set('klar', klar); }
    badge.textContent = `Högsta nivå: ${LV[top][0]}`; drawProg();
    if (model) { model.free(); if (livebar) livebar.hidden = true; }
    G.finish(sid, got + bonus, n + 1, box, `stjärnor<br><span class="sub">${got} av ${n} rätt på första försöket${bonus ? ' + 1 ⭐ för att du klarade dig utan ledtrådar' : hintsAll ? ` · ${hintsAll} ${hintsAll === 1 ? 'ledtråd' : 'ledtrådar'}` : ''}. Högsta nivå: <b>${lvName(top)}</b>.${bestStreak >= 4 ? ' Stationen är klar ✓ (minst fyra rätt i rad).' : ' Fyra rätt i rad gör stationen klar.'}</span>
      <p class="learned"><b>Det här kan du nu:</b> ${learned}</p>${discuss ? `<p class="discuss"><b>Fundera och prata:</b> ${discuss}</p>` : ''}`);
    showReach();
  }

  function startExplore() {
    model.free(); badge.textContent = 'Utforska'; badge.classList.remove('kluring'); prog.innerHTML = '';
    box.innerHTML = `<p class="kicker">Utforska först</p><div class="prompt">${explore.text}</div>
      <div class="predict"><p class="pq"><b>Gissa innan du testar:</b> ${explore.q}</p><div class="choices"></div><p class="feedback" aria-live="polite"></p></div>
      <button type="button" class="primary go">Starta uppgifterna →</button>`;
    const c = box.querySelector('.choices'), fb = box.querySelector('.feedback'); let said = false;
    explore.options.forEach((o, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o; b.dataset.ok = k ? '' : '1';
      b.onclick = () => {
        if (said) return; said = true;
        c.querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
        if (k) b.classList.add('wrong');
        fb.className = 'feedback ' + (k ? 'no' : 'ok');
        fb.innerHTML = `${k ? '<b>Inte riktigt – men bra att du gissade först.</b>' : '<b>✓ Bra gissat!</b>'} ${explore.why}`;
        explore.show?.(model);
        if (explore.example) fb.insertAdjacentHTML('afterend', `<div class="example"><b>Exempel – så räknar man:</b> ${explore.example}</div>`);
      };
      c.append(b);
    });
    shuffle([...c.children]).forEach((b) => c.append(b));
    box.querySelector('.go').onclick = () => showTask();
  }
  if (explore && model) startExplore(); else showTask();
}

// =========================================================================================
// The stations
// =========================================================================================
const LEARN = {
  andel: 'räkna ut delen, andelen och helheten – och se vilken av dem som är okänd: del = andel · helhet (MA.7-9.5.3).',
  former: 'skriva samma mängd som procent, decimaltal och bråk, jämföra dem och skilja procent från procentenheter (MA.7-9.5.3).',
  faktor: 'bestämma en förändringsfaktor och använda den för att räkna fram nya och gamla värden och förändringen i procent – också baklänges (MA.7-9.5.3).',
  jamfor: 'räkna ut och jämföra jämförpriser i kr/kg, kr/l och kr/st – också med g, cl, dl och hg – och se att den största förpackningen inte alltid är billigast (MA.7-9.5.2, MA.7-9.5.1).',
  fart: 'räkna med sträcka, hastighet och tid, göra om minuter till timmar (45 min = 0,75 h) och km/h till m/s (MA.7-9.5.2, MA.7-9.5.1).',
  quiz: 'kombinera andel, procentformer, förändringsfaktor, jämförpris och hastighet i blandade uppgifter (MA.7-9.5.2, MA.7-9.5.3).',
};
const unitConv = (lv) => gJmf(lv, ['juice', 'gradde']);
let M = {};
const G = game({ id: 'jamforpriset', stations: [
  { id: 'andel', max: 7, start: () => round({ sid: 'andel', model: M.andel, learned: LEARN.andel,
    gens: { 1: [gDel, gAndel], 2: [gHelhet, gWhichCalc, gDel, gAndel], 3: [gTwoStep, gHelhet, gAndel], 4: [gShareJoin, gSameAs, gTwoStep] },
    explore: { text: 'Hela stapeln är <b>helheten</b> – 100 %. Den färgade biten är <b>delen</b>, och hur stor bit den är kallas <b>andelen</b>. Dra i reglagen. Tryck sedan på det som ska vara okänt och se hur triangeln räknar.',
      q: 'Helheten är 240 kr och delen är 60 kr. Hur stor är andelen?', options: ['25 %', '4 %', '60 %', '40 %'],
      why: 'Andelen = delen / helheten = 60 / 240 = 0,25 = 25 %. 240 / 60 = 4 är fel håll – det säger bara att helheten är fyra gånger så stor. Modellen visar det nu.',
      example: 'Okänd helhet: 18 elever är 30 % av årskursen. Helheten = delen / andelen = 18 / 0,3 = 60 elever. Kontroll: 0,3 · 60 = 18. Täck det okända i triangeln: det som står kvar säger hur du räknar.',
      show: (m) => m.set({ H: 240, p: 25, unknown: 'andel', free: true }) } }) },
  { id: 'former', max: 7, start: () => round({ sid: 'former', model: M.former, learned: LEARN.former,
    gens: { 1: [gPctToDec, gDecToPct, gFracToPct], 2: [gSameValue, gFracToPct, gDecToPct, gPctToDec], 3: [gPoints, gCompare, gSameValue], 4: [gPctOfFrac, gSwap, gPoints, gCompare] },
    explore: { text: 'Rutnätet har 100 rutor. Dra med fingret för att färga rutor – eller tryck på ett bråk. Samma mängd står som bråk, decimaltal och procent.',
      q: 'Hur skrivs <b>3/8</b> i procent?', options: ['37,5 %', '38 %', '3,8 %', '0,375 %'],
      why: '3/8 = 3 / 8 = 0,375 = 37,5 % – 37 och en halv ruta. Rutnätet visar det nu.',
      example: '3/4: förläng till hundradelar, 3/4 = 75/100 = 0,75 = 75 %. Från procent till decimaltal: dela med 100 – 8 % = 0,08 (inte 0,8). Och 120 % = 1,2: mer än 100 % är mer än 1.',
      show: (m) => m.set({ n: 3, d: 8, free: true }) } }) },
  { id: 'faktor', max: 7, start: () => round({ sid: 'faktor', model: M.faktor, learned: LEARN.faktor,
    gens: { 1: [gFactorOf, gNewValue], 2: [gPctFromFactor, gOldValue, gNewValue], 3: [gFindChange, gTwoSteps, gOldValue], 4: [gBackTwo, gVat, gFindChange] },
    explore: { text: 'Vänster stapel är värdet före (100 %), höger värdet efter. Ändra förändringen och se faktorn: efter = före · faktor. Baklänges delar du med samma faktor.',
      q: 'Efter 20 % rabatt kostar en jacka 240 kr. Vad kostade den före rean?', options: ['300 kr', '288 kr', '260 kr', '192 kr'],
      why: '240 kr är 80 % av det gamla priset: före · 0,8 = 240, så före = 240 / 0,8 = 300 kr. 240 · 1,2 = 288 kr blir fel – rabatten räknades på 300 kr, inte på 240 kr.',
      example: 'Höjning med 15 %: faktorn 1,15, och 400 kr · 1,15 = 460 kr. Faktorn 0,85 betyder −15 % (85 % är kvar) – inte 0,15. Baklänges: 460 / 1,15 = 400 kr.',
      show: (m) => m.set({ old: 300, steps: [-20], free: true }) } }) },
  { id: 'jamfor', max: 7, start: () => round({ sid: 'jamfor', model: M.jamfor, learned: LEARN.jamfor,
    discuss: 'Är det billigaste per kilo alltid det bästa köpet? Vad mer spelar roll – hur mycket du hinner använda, hållbarhet, svinn?',
    gens: { 1: [gJmf, gJmfSt], 2: [gCheapest, unitConv, gJmf], 3: [gPriceFromJmf, gHg, gSave, gShelfGoal, gCheapest], 4: [gMore, gBreakEven, gShelfGoal] },
    explore: { text: 'Tre förpackningar havregryn på hyllan. Tryck på en förpackning och ändra pris och storlek. Hyllkanten visar <b>jämförpriset</b> – vad ett kilo skulle kosta. Byt vara med knapparna.',
      q: 'Havregryn: 750 g för 24,90 kr eller 1,5 kg för 52 kr. Vilken är billigast per kilo?', options: ['750 g för 24,90 kr', '1,5 kg för 52 kr', 'De kostar lika mycket per kilo'],
      why: '750 g: 24,90 / 0,75 = 33,20 kr/kg. 1,5 kg: 52 / 1,5 ≈ 34,67 kr/kg. Den stora förpackningen är inte alltid billigast – jämför priset per kilo.',
      example: 'Pasta, 500 g för 14 kr: 500 g = 0,5 kg, och 14 / 0,5 = 28 kr/kg. Ägg, 12 st för 42 kr: 42 / 12 = 3,50 kr/st. Juice, 25 cl för 11 kr: 25 cl = 0,25 l, och 11 / 0,25 = 44 kr/l.',
      show: (m) => m.set({ prod: 'havre', pk: [{ S: 750, P: 2490 }, { S: 1500, P: 5200 }, { S: 500, P: 1790 }], free: true }) } }) },
  { id: 'fart', max: 7, start: () => round({ sid: 'fart', model: M.fart, learned: LEARN.fart,
    gens: { 1: [gMinToH, gHToMin, gDistance], 2: [gDistance, gSpeed, gTime], 3: [gKmhMs, gAverage, gFastest, gTripGoal], 4: [gMeet, gCatchUp, gAverage] },
    explore: { text: 'Ställ in hastighet och tid och tryck <b>▶ Kör</b>. Klockorna visar hur stor del av en timme som har gått. Sträcka = hastighet · tid – med tiden i timmar.',
      q: 'En buss kör 60 km/h i 45 minuter. Hur långt kommer den?', options: ['45 km', '27 km', '2 700 km', '80 km'],
      why: '45 min = 45/60 h = 0,75 h, och 60 · 0,75 = 45 km. 60 · 0,45 = 27 km blir fel – 45 min är inte 0,45 h. Tryck ▶ Kör och se.',
      example: 'Cykel, 16 km/h i 1 h 30 min: 1 h 30 min = 1,5 h (inte 1,3 h), och 16 · 1,5 = 24 km. Från km/h till m/s: 54 km/h = 54 000 m på 3 600 s = 15 m/s – dela med 3,6.',
      show: (m) => { m.free(); m.note('Modellen visar nu gissningen: 60 km/h i 45 minuter. Tryck ▶ Kör och testa vidare.'); } } }) },
  { id: 'quiz', max: 9, start: () => round({ sid: 'quiz', n: 8, learned: LEARN.quiz,
    gens: { 1: [gDel, gPctToDec, gFactorOf, gJmf, gDistance, gMinToH],
      2: [gHelhet, gSameValue, gOldValue, gCheapest, gSpeed, gTime, gPctFromFactor, unitConv, gFracToPct],
      3: [gTwoStep, gPoints, gFindChange, gTwoSteps, gPriceFromJmf, gHg, gKmhMs, gAverage, gCompare],
      4: [gShareJoin, gPctOfFrac, gBackTwo, gVat, gMore, gBreakEven, gMeet, gCatchUp] } }) },
] });
M = { andel: AndelModel($('andel-model')), former: GridModel($('former-model')), faktor: FactorModel($('faktor-model')), jamfor: ShelfModel($('jamfor-model')), fart: TripModel($('fart-model')) };
for (const m of Object.values(M)) m.idle();
showReach();
