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
function agsSplit(p, sl) {
  // części służby wg godzin (te same zasady co przy nockach: kurs przed 02:00 należy do wieczora)
  const L = [];
  for (const ob of p.obiegi || []) for (const r of ob.rows) {
    if (r.strike) continue; const ids = slParts(r.sl); if (ids.length !== 1 || ids[0] !== sl) continue;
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
  if (!(topA < AGE_NIGHT_A && botB > AGE_NIGHT_B)) return null;
  return { top: new Set(top.map(x => x.r.uid)), bot: new Set(bot.map(x => x.r.uid)), topA, topB, botA, botB };
}
const agsHM = m => ageHM(m);
crewChanges = (orig => function (row, k, v) {
  const out = orig.apply(this, arguments);
  try {
    if (AGS.busy || !(k === 'm1' || k === 'm2') || !row || row.mx) return out;
    const ids = slParts(row.sl); if (ids.length !== 1) return out;
    const p = curPraca(); if (!p) return out;
    const sp = agsSplit(p, ids[0]); if (!sp) return out;
    const mine = sp.top.has(row.uid) ? 'top' : sp.bot.has(row.uid) ? 'bot' : null; if (!mine) return out;
    const other = mine === 'top' ? sp.bot : sp.top;
    const kept = out.filter(c => !(c.f === k && other.has(c.u)));
    const X = ageNm(v);
    if (!ageIsName(X)) return kept; // usunięcie maszynisty – tylko w tej części
    // druga część: pytamy tylko, gdy jest PUSTA („—”); gdy jest tam już ktoś – zostaje nietknięta, bez pytania
    const byU = new Map(); for (const ob of p.obiegi) for (const r of ob.rows) byU.set(r.uid, r);
    const oRows = [...other].map(u => byU.get(u)).filter(r => r && !r.mx);
    if (!oRows.length || !oRows.every(r => !ageIsName(ageNm(r[k])))) return kept;
    AGS.pend = AGS.pend.filter(x => !(x.pid === p.id && x.sl === ids[0] && x.k === k));
    AGS.pend.push({ pid: p.id, sl: ids[0], k, X, v, side: mine, uids: oRows.map(r => r.uid), sp, t: Date.now() });
    return kept;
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
      const mineU = [...(it.side === 'top' ? it.sp.top : it.sp.bot)];
      const byU = new Map(); for (const ob of p.obiegi) for (const r of ob.rows) byU.set(r.uid, r);
      if (!mineU.some(u => byU.get(u) && ageNm(byU.get(u)[it.k]) === it.X)) continue;
      if (!it.uids.every(u => byU.get(u) && !ageIsName(ageNm(byU.get(u)[it.k])))) continue; // druga część już obsadzona (np. wklejono w obie) – nie pytaj
      const S2 = it.sp, top = `${agsHM(S2.topA)}–${agsHM(S2.topB)}`, bot = `${agsHM(S2.botA)}–${agsHM(S2.botB)}`;
      const msg = it.side === 'top'
        ? `Czy maszynista ${it.X} robi DRUGĄ NOCKĘ Z RZĘDU?\n\nSłużba ${it.sl}: wpisano go u góry – kończy nockę rano (${top}).\nNa dole ta sama służba zaczyna kolejną nockę wieczorem (${bot}).\n\nTAK – wpisz go też na dole (druga nocka z rzędu).\nNIE – dół służby ${it.sl} bez maszynisty („—”) do końca, razem ze zjazdami; wpiszesz tam kogoś innego.`
        : `Czy maszynista ${it.X} robi DRUGĄ NOCKĘ Z RZĘDU?\n\nSłużba ${it.sl}: wpisano go na dole – zaczyna nockę wieczorem (${bot}).\nU góry ta sama służba kończy poprzednią nockę rano (${top}).\n\nTAK – wpisz go też u góry (druga nocka z rzędu).\nNIE – góra służby ${it.sl} bez maszynisty („—”); wpiszesz tam kogoś innego.`;
      const ans = await uiChoice(msg, [{ t: 'NIE', v: 'no' }, { t: 'TAK', v: 'yes', pri: true }]);
      const ch = [];
      for (const u of it.uids) { const r = byU.get(u); if (!r || r.mx) continue; const nv = ans === 'yes' ? it.v : ''; if (String(r[it.k] || '') !== nv) ch.push({ u, f: it.k, v: nv }); }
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
