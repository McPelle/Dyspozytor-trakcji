/* agS: służba NOCNA rozdzielona w tabeli na dwie części (np. 205):
   GÓRA = koniec nocki rano (np. do 07:00, nocka z wczoraj na dziś),
   DÓŁ  = początek kolejnej nocki wieczorem (np. od 19:00 do północy / po północy, nocka z dziś na jutro).
   To DWIE RÓŻNE nocki. Wpisanie maszynisty w jedną część NIE przechodzi samo na drugą:
   program pyta „Czy maszynista X robi drugą nockę z rzędu?”
     TAK → ten sam maszynista także w drugiej części (cała służba, razem ze zjazdami na GP / Cisową),
     NIE → druga część bez maszynisty („—”) do końca, razem ze zjazdami.
   Jeden mechanizm w każdej Pracy (D, C, H), w każdym miesiącu: wpisywanie, wklejanie, Ctrl+D/R, Ctrl+Enter, wypełnianie
   – wszystko idzie przez crewChanges + applyChanges. Druga część z INNYM maszynistą (już obsadzona) zostaje nietknięta. */
const AGS = { pend: [], running: false, busy: false, t: 0 };
const AGS_GAP = 300; // przerwa ≥ 5 h między częściami = dwie osobne zmiany
/* 10.73 MECHANIZM (dyspozytor 25.12.2026, Praca C, służba 52: koniec nocki rano jest w wierszu łączonym „52 / 53”, początek nocki wieczorem
   w wierszach samej 52 – wpis wieczorem zmieniał też poranek): gdy z samych wierszy pojedynczych nie wychodzą dwie części, liczymy jeszcze raz
   RAZEM z wierszami łączonymi tej służby. Tam, gdzie podział już był, nic się nie zmienia. Każda Praca (D, C, H), każdy miesiąc. Test testy/nocka73.js. Nie usuwać.
   Do tego (też tylko gdy wcześniej podziału nie było): przerwa ≥ 5 h, a od początku pierwszej części do końca drugiej ponad 12 h
   (np. 52: rano 05:46–07:15, wieczorem 22:25–00:16; sezon: 05:40–16:33 i 22:15–23:18) = dwie różne zmiany – jeden maszynista nie robi ponad 12 h.
   Druga część MUSI kończyć się późno (po 22:59) – zwykła dniówka z długą przerwą (np. 05:46–10:20 i 15:30–17:04) zostaje jedną służbą (10.73, test sez73.js). */
function agsSplit(p, sl) { return agsSplit0(p, sl, false) || agsSplit0(p, sl, true) || agsSplit0(p, sl, true, true); }
function agsSplit0(p, sl, withJoined, late) {
  // części służby wg godzin (te same zasady co przy nockach: kurs przed 02:00 należy do wieczora)
  const L = [];
  for (const ob of p.obiegi || []) for (const r of ob.rows) {
    if (r.strike) continue; const ids = slParts(r.sl); if (withJoined ? !ids.includes(sl) : (ids.length !== 1 || ids[0] !== sl)) continue;
    const sp = rowSpan(r); if (!sp) continue; L.push({ r, a: sp[0], b: sp[1] });
  }
  if (L.length < 2) return null;
  L.sort((x, y) => x.a - y.a || x.b - y.b);
  let gi = -1, gap = 0, end = L[0].b;
  for (let i = 1; i < L.length; i++) { const g = L[i].a - end; if (g > gap) { gap = g; gi = i; } end = Math.max(end, L[i].b); }
  if (gi < 0 || gap < AGS_GAP) return null;
  const st = S.settings || {}, pr = +st.przyg || 0, zd = +st.zdanie || 0;
  const top = L.slice(0, gi), bot = L.slice(gi);
  const topA = Math.min(...top.map(x => x.a)) - pr, topB = Math.max(...top.map(x => x.b)) + zd, botA = Math.min(...bot.map(x => x.a)) - pr, botB = Math.max(...bot.map(x => x.b)) + zd;
  // góra = koniec nocki (praca przed 05:01), dół = początek nocki (praca po 22:59)
  /* 10.38: dół nie musi kończyć się po 22:59 (np. 213: 17:19–19:46, dalej nocka po przerwie) – góra przed 05:01 i od początku góry do końca dołu ponad 12 h = dwie różne zmiany (dwóch maszynistów) */
  if (late ? !(botB > AGE_NIGHT_B && botB - topA > 720) : !(topA < AGE_NIGHT_A && (botB > AGE_NIGHT_B || botB - topA > 720))) return null;
  return { top: new Set(top.map(x => x.r.uid)), bot: new Set(bot.map(x => x.r.uid)), topA, topB, botA, botB };
}
const agsHM = m => ageHM(m);
/* ZASADA STAŁA (od dyspozytora): służby łączone = maszyniści zmieniają się NA SZLAKU (na stacji / przystanku pośrednim, nie na stacji
   końcowej, np. 62/54 zmiana w Kuźnicy). Dotyczy trakcji elektrycznej, spalinowej i hybryd; w sezonie takich służb będzie dużo.
   Dotyczy NOCEK i DNIÓWEK: dniówka (bez podziału góra/dół) = jeden maszynista na całą służbę; w wierszu łączonym każda
   służba ma swoją pozycję („62 / 54” → nazwisko 62 / nazwisko 54), wpis zmienia tylko pozycję swojej służby.
   10.38 – BEZBŁĘDNY MECHANIZM także dla wierszy łączonych (np. „62 / 54”): każda część służby (góra = koniec nocki rano,
   dół = początek nocki wieczorem) jest osobna. Wiersz łączony należy do tej części, do której jest bliżej godzinowo.
   Wpis w jednej części NIGDY nie zmienia drugiej – ani wierszy pojedynczych, ani pozycji tej służby w wierszach łączonych. */
const agsSl = x => String(x || '').split('/').map(t => t.trim());
function agsPartOf(sp, r) {
  if (sp.top.has(r.uid)) return 'top'; if (sp.bot.has(r.uid)) return 'bot';
  const s = rowSpan(r); if (!s) return null;
  return s[0] >= (sp.topB + sp.botA) / 2 ? 'bot' : 'top';
}
function agsNameAt(r, sl, k) { const rs = agsSl(r.sl).filter(Boolean); if (rs.length <= 1) return ageNm(r[k]); const i = rs.indexOf(sl); return i < 0 ? '' : ageNm(agsSl(r[k])[i] || ''); }
function agsSetAt(r, sl, k, nm) { const rs = agsSl(r.sl).filter(Boolean); if (rs.length <= 1) return nm; const cur = agsSl(r[k]); while (cur.length < rs.length) cur.push(''); const i = rs.indexOf(sl); if (i >= 0) cur[i] = nm; return cur.some(x => String(x || '').trim()) ? cur.join(' / ') : ''; } /* 10.73: wiersz łączony bez żadnego maszynisty = pusta kratka, nie „ / ” */
crewChanges = (orig => function (row, k, v) {
  const out = orig.apply(this, arguments);
  try {
    /* MECHANIZM 10.82 „NOCKA + ZNACZNIK mx” (ZESTAW pkt 58): znacznik „tylko ten kurs” liczy się TYLKO przy wpisie „NN-NAZWISKO”.
       Zwykłe nazwisko w kursie z pozostawionym mx też chroni drugą część nocki (góra/dół). Nie usuwać. */
    const mxR = (r, val) => !!(r && r.mx && String(val ?? '').split('/').some(n => mxSplit(n)));
    if (AGS.busy || !(k === 'm1' || k === 'm2') || !row || mxR(row, v)) return out;
    const p = curPraca(); if (!p) return out;
    const ids = slParts(row.sl).filter(Boolean); if (!ids.length) return out;
    const ns = agsSl(v);
    const byU = new Map(); for (const ob of p.obiegi) for (const r of ob.rows) byU.set(r.uid, r);
    let res = out.slice();
    for (const sl of ids) {
      const sp = agsSplit(p, sl); if (!sp) continue;
      const mine = agsPartOf(sp, row); if (!mine) continue;
      // wiersze tej służby w DRUGIEJ części – ich pozycja tej służby zostaje bez zmian
      const otherRows = []; for (const ob of p.obiegi) for (const r of ob.rows) { if (r === row || mxR(r, r[k]) || r.strike) continue; if (!slParts(r.sl).includes(sl)) continue; const pt = agsPartOf(sp, r); if (pt && pt !== mine) otherRows.push(r); }
      const oth = new Map(otherRows.map(r => [r.uid, r]));
      res = res.map(c => {
        if (c.f !== k || !oth.has(c.u)) return c;
        const r = oth.get(c.u), rs = agsSl(r.sl).filter(Boolean);
        if (rs.length <= 1) return null;
        const nv = agsSl(c.v), old = agsSl(r[k]); while (nv.length < rs.length) nv.push(''); while (old.length < rs.length) old.push('');
        const j = rs.indexOf(sl); if (j >= 0) nv[j] = old[j];
        const val = nv.join(' / ');
        return val === String(r[k] || '') || (!nv.some(x => x) && !String(r[k] || '').trim()) ? null : { ...c, v: val };
      }).filter(Boolean);
      const X = ageNm(ids.length === 1 ? v : (ns[ids.indexOf(sl)] || ''));
      if (!ageIsName(X)) continue;
      if (mine === 'bot') continue; /* wpis na dole (początek nocki) – tylko dół, bez pytania, góra nietknięta */
      const oRows = otherRows.filter(r => r && !mxR(r, r[k]));
      if (!oRows.length || oRows.every(r => agsNameAt(r, sl, k) === X)) continue;
      const nmv = ids.length === 1 ? v : (ns[ids.indexOf(sl)] || '');
      AGS.pend = AGS.pend.filter(x => !(x.pid === p.id && x.sl === sl && x.k === k));
      AGS.pend.push({ pid: p.id, sl, k, X, v: nmv, side: mine, uids: oRows.map(r => r.uid), mineU: [row.uid], sp, t: Date.now() });
    }
    return res;
  } catch (e) { console.warn('agS', e); return out; }
})(crewChanges);
applyChanges = (orig => function (changes, label) {
  const n = orig.apply(this, arguments);
  if (AGS.pend.length && !AGS.busy) setTimeout(agsRun, 0);
  return n;
})(applyChanges);
async function agsRun() {
  if (AGS.running) return; AGS.running = true;
  try {
    while (AGS.pend.length) {
      while (typeof AGE_N !== 'undefined' && AGE_N.running) await new Promise(r => setTimeout(r, 200)); // najpierw pytanie o trzecią nockę / start wcześniej
      const it = AGS.pend.shift(); if (Date.now() - it.t > 30 * 60000) continue; // czekanie na odpowiedź w poprzednim oknie nie gubi pytania (stan i tak jest sprawdzany niżej)
      const p = S.prace.find(x => x.id === it.pid); if (!p) continue;
      // wpis musiał się naprawdę zapisać w części, w którą wpisano
      const mineU = [...(it.side === 'top' ? it.sp.top : it.sp.bot), ...(it.mineU || [])];
      const byU = new Map(); for (const ob of p.obiegi) for (const r of ob.rows) byU.set(r.uid, r);
      if (!mineU.some(u => byU.get(u) && agsNameAt(byU.get(u), it.sl, it.k) === it.X)) continue;
      if (it.uids.every(u => byU.get(u) && agsNameAt(byU.get(u), it.sl, it.k) === it.X)) continue; // druga część już z tym maszynistą
      const othN = [...new Set(it.uids.map(u => byU.get(u) && agsNameAt(byU.get(u), it.sl, it.k)).filter(x => ageIsName(x) && x !== it.X))];
      const S2 = it.sp, top = `${agsHM(S2.topA)}–${agsHM(S2.topB)}`, bot = `${agsHM(S2.botA)}–${agsHM(S2.botB)}`;
      const msg = it.side === 'top'
        ? `Czy maszynista ${it.X} robi DRUGĄ NOCKĘ Z RZĘDU?\n\nSłużba ${it.sl}: wpisano go u góry – kończy nockę rano (${top}).\nNa dole ta sama służba zaczyna kolejną nockę wieczorem (${bot}).\n\nTAK – wpisz go też na dole (druga nocka z rzędu).\nNIE – dół służby ${it.sl} bez maszynisty („—”) do końca, razem ze zjazdami; wpiszesz tam kogoś innego.`
        : `Czy maszynista ${it.X} robi DRUGĄ NOCKĘ Z RZĘDU?\n\nSłużba ${it.sl}: wpisano go na dole – zaczyna nockę wieczorem (${bot}).\nU góry ta sama służba kończy poprzednią nockę rano (${top}).\n\nTAK – wpisz go też u góry (druga nocka z rzędu).\nNIE – góra służby ${it.sl} bez maszynisty („—”); wpiszesz tam kogoś innego.`;
      const ans = othN.length ? await uiChoice(msg + `\n\nTeraz na ${it.side === 'top' ? 'dole' : 'górze'}: ${othN.join(', ')}.`, [{ t: 'NIE – bez maszynisty („—”)', v: 'no' }, { t: `NIE – zostaw ${othN.join(', ')}`, v: 'keep' }, { t: 'TAK', v: 'yes', pri: true }]) : await uiChoice(msg, [{ t: 'NIE', v: 'no' }, { t: 'TAK', v: 'yes', pri: true }]);
      if (ans === 'keep' || ans == null) continue; /* Esc – nic nie zmienia */
      const ch = [];
      for (const u of it.uids) { const r = byU.get(u); if (!r || r.mx) continue; const nv = agsSetAt(r, it.sl, it.k, ans === 'yes' ? it.v : ''); if (String(r[it.k] || '') !== nv) ch.push({ u, f: it.k, v: nv }); }
      if (!ch.length) continue;
      const cur = S.cur, tab = S.tab, sw = S.cur !== p.id; if (sw) S.cur = p.id;
      const part = it.side === 'top' ? 'dół' : 'góra';
      AGS.busy = true; let n = 0;
      try { n = applyChanges(ch, ans === 'yes' ? `Druga nocka z rzędu – ${it.X}: służba ${it.sl} (${part})` : `Służba ${it.sl} (${part}) bez maszynisty – ${it.X} bez drugiej nocki`); }
      finally { AGS.busy = false; if (sw) { S.cur = cur; S.tab = tab; renderAll(); } }
      if (n) toast(ans === 'yes' ? `${it.X} – druga nocka z rzędu: wpisano też ${part === 'dół' ? 'na dole' : 'u góry'} służby ${it.sl}. Ctrl+Z cofa.` : `Służba ${it.sl} – ${part === 'dół' ? 'dół' : 'góra'} bez maszynisty („—”). Wpisz tam innego maszynistę. Ctrl+Z cofa.`, ans === 'yes' ? 'ok' : 'warn');
    }
  } finally { AGS.running = false; }
}
try {
  const i = TUT.findIndex(t => t.g === 'Nowości');
  TUT.splice(i < 0 ? TUT.length : i, 0,
    { g: 'Nowości', t: 'Nocka u góry i na dole tej samej służby (np. 205) – pytanie o drugą nockę', ic: '🌙', kw: 'nocka druga nocka z rzędu służba 205 góra dół koniec nocki rano początek nocki wieczorem myślnik zjazd gp cisowa maszynista',
      s: ['Służba nocna (np. <b>205</b>) ma w tabeli dwie części: <b>u góry</b> – koniec nocki rano (np. do 7:00), <b>na dole</b> – początek kolejnej nocki wieczorem (np. od 19:00 do północy). To <b>dwie różne nocki</b>: z 15 na 16 i z 16 na 17.',
        'Wpisz maszynistę u góry 205 (kończy nockę rano). Program wpisze go tylko u góry – na dół sam nie przechodzi.',
        'Od razu zapyta: <b>„Czy maszynista … robi drugą nockę z rzędu?”</b>',
        '<b>TAK</b> – ten sam maszynista także na dole 205 (druga nocka z rzędu).',
        '<b>NIE</b> – dół 205 dostaje myślniki („—”) do końca, razem ze zjazdami na GP / Cisową. Wpisz tam innego maszynistę.',
        'Tak samo w drugą stronę (wpis na dole → pytanie o górę), w każdej Pracy (D, C), w każdym miesiącu, przy wpisywaniu i wklejaniu. Program pyta tylko, gdy druga część jest pusta – jeśli jest tam już ktoś, nie rusza go i nie pyta. Ctrl+Z cofa.'] });
} catch (e) { console.warn('agS TUT', e); }
