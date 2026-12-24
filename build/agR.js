/* agR: prace posegregowane ROK → MIESIĄC.
   Górny pasek: tylko dwa przyciski [2027 ▾] [STYCZEŃ ▾]. Klik → rozwijana lista lat; kliknięty rok rozwija swoje 12 miesięcy (2026: sam grudzień). „＋ następny rok” – bez końca.
   Miesiąc z danymi → od razu wszystkie jego zakładki (ten sam mechanizm co dotąd: selectMonth).
   Miesiąc pusty (w przyszłości) → pytanie i założenie go jako kopii poprzedniego (ensureMonths) – istniejących miesięcy NIE zmienia.
   Panel tylko pokazuje – niczego nie usuwa i nie edytuje. */
const YM = { y: null, open: false, foc: null };
function ymYears() {
  const ms = months(), nowY = +todayIso().slice(0, 4);
  const lo = Math.min(ms.length ? +ms[0].slice(0, 4) : nowY, nowY), hi = Math.max(ms.length ? +ms[ms.length - 1].slice(0, 4) : nowY, nowY + 1, YM.y || 0, YM.extra || 0);
  const ys = []; for (let y = lo; y <= hi; y++) ys.push(y); return ys;
}
function ymInfo(m) {
  const ms = months();
  if (ms.includes(m)) {
    return { st: 'ok', txt: '✓ otwórz' };
  }
  if (!ms.length || m < ms[0]) return { st: 'past', txt: 'brak – przed pierwszą pracą w programie' };
  if (m < ms[ms.length - 1]) return { st: 'past', txt: 'brak danych' };
  return { st: 'new', txt: '＋ utwórz' };
}
/* rozwijana lista: lata jeden pod drugim, kliknięty rok rozwija swoje 12 miesięcy */
function ymClose() { YM.open = false; const p = $('#ymPanel'); if (p) p.remove(); document.removeEventListener('mousedown', ymOut, true); document.removeEventListener('keydown', ymKey, true); }
function ymOut(e) { const p = $('#ymPanel'); if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('#monSel'))) ymClose(); }
function ymKey(e) { if (!YM.open) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ymClose(); const b = $('#monSel .ymmb'); if (b) b.focus(); return; }
  const a = document.activeElement, p = $('#ymPanel'); if (!p || !p.contains(a)) return; /* strzałki: poruszanie po miesiącach i latach, Enter wybiera */
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key]; if (!d) return;
  const L = [...p.querySelectorAll('.ymy, .ymm:not([disabled])')]; let i = L.indexOf(a); if (i < 0) return;
  if (a.classList.contains('ymm') && Math.abs(d) === 3) { const g = [...a.parentElement.querySelectorAll('.ymm:not([disabled])')], j = g.indexOf(a) + d; if (j >= 0 && j < g.length) { e.preventDefault(); e.stopPropagation(); g[j].focus(); return; } }
  i = Math.max(0, Math.min(L.length - 1, i + Math.sign(d))); e.preventDefault(); e.stopPropagation(); L[i].focus(); L[i].scrollIntoView({ block: 'nearest' }); }
function ymPanel() {
  const old = $('#ymPanel'), keepScroll = old ? old.querySelector('.ymyl').scrollTop : 0; if (old) old.remove();
  const anchor = ($('#monSel') && $('#monSel').getBoundingClientRect().width) ? $('#monSel') : ($('#monSel .ymyb') || $('#monSel')); if (!anchor) return; /* 10.50: #monSel bywa display:contents (równe kafelki) */
  const cur = curMonth(), now = todayIso().slice(0, 7), first = months()[0] || now, nowY = +now.slice(0, 4), years = ymYears();
  const ro = typeof LIVE !== 'undefined' && LIVE.mode === 'view';
  const list = h('div', { class: 'ymyl' });
  for (const yy of years) {
    const openY = yy === YM.y;
    list.append(h('button', { class: 'ymy' + (openY ? ' on' : '') + (yy === nowY ? ' now' : ''), 'data-y': String(yy), 'aria-expanded': openY ? 'true' : 'false', title: openY ? `Zwiń rok ${yy}` : `Rozwiń 12 miesięcy roku ${yy}`, onclick: () => { YM.y = openY ? null : yy; ymPanel(); } },
      h('span', { class: 'ymarrow' }, openY ? '▼' : '▶'), ` ${yy}`));
    if (!openY) continue;
    const grid = h('div', { class: 'ymgrid' });
    for (let i = 1; i <= 12; i++) {
      const m = `${yy}-${pad(i)}`; if (m < first) continue; // 2026: program zaczyna się od grudnia
      const I = ymInfo(m); if (I.st === 'past') continue;
      const dis = I.st === 'new' && ro;
      grid.append(h('button', { class: `ymm ${I.st}` + (m === cur ? ' on' : '') + (m === now ? ' now' : ''), 'data-m': m, disabled: dis ? '' : null,
        title: `${MONTHS[i - 1]} ${yy}` + (I.st === 'new' ? (ro ? ' – jeszcze nie ma' : ' – jeszcze nie ma, kliknij, aby utworzyć') : ' – na dole wszystkie zakładki tego miesiąca'), onclick: () => { ymClose(); ymPick(m); } },
        h('b', {}, MONTHS[i - 1]), h('small', {}, I.st === 'new' ? (ro ? 'jeszcze nie ma' : '＋ utwórz') : '✓ otwórz')));
    }
    list.append(grid);
  }
  const nx = years[years.length - 1] + 1;
  list.append(h('button', { class: 'ymy ymnext', title: 'Dodaj następny rok', onclick: () => { YM.y = nx; YM.extra = Math.max(YM.extra || 0, nx); ymPanel(); } }, `＋ ${nx}`));
  const p = h('div', { id: 'ymPanel', class: 'ympanel', role: 'dialog', 'aria-label': 'Wybór roku i miesiąca' },
    h('div', { class: 'ymhd' }, h('span', { class: 'ymt' }, 'Kliknij rok, potem miesiąc'), h('button', { class: 'ymx', title: 'Zamknij (Esc)', onclick: ymClose }, '✕')), list);
  const r = anchor.getBoundingClientRect(); p.style.top = Math.round(r.bottom + 6) + 'px'; p.style.left = Math.max(8, Math.min(Math.round(r.left), innerWidth - 490)) + 'px';
  document.body.append(p); list.scrollTop = keepScroll;
  setTimeout(() => { const f = p.querySelector('.ymm.on') || p.querySelector('.ymgrid .ymm:not([disabled])') || p.querySelector('.ymy.on') || p.querySelector('.ymy'); if (f && p.isConnected) f.focus({ preventScroll: true }); }, 0);
  const on = list.querySelector('.ymy.on'); if (on) { const g = on.nextElementSibling; const top = on.offsetTop - list.offsetTop, bot = (g && g.classList.contains('ymgrid') ? g.offsetTop + g.offsetHeight : on.offsetTop + on.offsetHeight) - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top - 4; else if (bot > list.scrollTop + list.clientHeight) list.scrollTop = Math.min(top - 4, bot - list.clientHeight + 4); }
}
function ymToggle(y) {
  if (YM.open) { ymClose(); return; }
  YM.open = true; YM.y = y || +curMonth().slice(0, 4); ymPanel();
  document.addEventListener('mousedown', ymOut, true); document.addEventListener('keydown', ymKey, true);
}
async function ymPick(m) {
  const I = ymInfo(m);
  if (I.st === 'ok') { if (S.view !== 'grid' && typeof showView === 'function') showView('grid'); selectMonth(m); renderMonthSel(); return; }
  if (I.st !== 'new') return;
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const ms = months(), chain = []; for (let x = monNext(ms[ms.length - 1]); x <= m && chain.length < 25; x = monNext(x)) chain.push(x);
  if (chain.length > 24) { toast('Najwyżej 24 miesiące naprzód naraz – wybierz bliższy miesiąc', 'warn'); return; }
  ymClose();
  const nm = x => `${monName(x).toLowerCase()} ${x.slice(0, 4)}`;
  const ok = await uiConfirm(`Utworzyć ${nm(m)}?\nProgram założy Pracę (D) i (C), PALIWO i PK+PH jako kopię poprzedniego miesiąca${chain.length > 1 ? `.\nPo kolei powstaną też: ${chain.slice(0, -1).map(nm).join(', ')}` : ''}.\nIstniejące miesiące (np. ${nm(ms[ms.length - 1])}) zostają bez żadnej zmiany. Ctrl+Z cofa.`);
  if (!ok) return;
  const before = JSON.stringify({ prace: S.prace, fmt: S.fmt || {} }), cur0 = S.cur, tab0 = S.tab;
  const made = ensureMonths(S, null, true, m);
  if (!months().includes(m)) { const P = S.planFile, pe = P && P.to && P.to < `${m}-01` ? ` – rozkład obiegów jest ważny tylko do ${plDate(P.to)}. Wczytaj nowy rozkład obiegów (Rozkład / import), wtedy miesiąc powstanie` : ' (brak pełnego poprzedniego miesiąca do skopiowania)'; toast('Nie udało się utworzyć ' + (made.length ? nm(m) + ' – utworzono tylko: ' + made.join(', ') : nm(m)) + pe, 'warn'); if (made.length) { MECH.invalidate(); save(); renderAll(); } return; }
  const after = JSON.stringify({ prace: S.prace, fmt: S.fmt || {} });
  const put = (js, c, t) => { const o = JSON.parse(js); S.prace = o.prace; S.fmt = o.fmt; S.cur = S.prace.some(p => p.id === c) ? c : S.prace[0].id; S.tab = t && monthOfKey(t) ? t : 'p:' + S.cur; save(); MECH.invalidate(); renderAll(); if (S.view === 'grid') openTab(S.tab); };
  MECH.invalidate(); save();
  selectMonth(m); const tab1 = S.tab, cur1 = S.cur;
  undoStack.push({ label: 'Utworzenie miesiąca: ' + made.join(', '), custom: true, snap: true, undo: () => put(before, cur0, tab0), redo: () => put(after, cur1, tab1) }); redoStack.length = 0;
  renderMonthSel();
  toast('Utworzono: ' + made.join(', ') + ' (+ PALIWO i PK+PH) – Ctrl+Z cofa', 'ok');
}
renderMonthSel = function () {
  const el = $('#monSel'); if (!el) return; const cur = curMonth(), now = todayIso().slice(0, 7);
  el.innerHTML = '';
  // tylko DWA przyciski: rok i miesiąc (w całości, nic nie ucięte)
  el.append(h('button', { class: 'mbtn ymyb' + (cur.slice(0, 4) === now.slice(0, 4) ? ' now' : ''), title: `Rok ${cur.slice(0, 4)} – kliknij: lista lat, każdy rok rozwija 12 miesięcy`, onclick: () => ymToggle() }, `${cur.slice(0, 4)} ▾`),
    h('button', { class: 'mbtn on ymmb' + (cur === now ? ' now' : ''), title: `${monName(cur)} ${cur.slice(0, 4)} – na dole wszystkie zakładki tego miesiąca. Kliknij, aby wybrać inny miesiąc`, onclick: () => ymToggle() }, `${monName(cur)} ▾`));
  if (el._m !== cur || !el._z) { el._z = 1; el.scrollLeft = 0; } el._m = cur; /* 10.71 SZYBKOŚĆ: przewinięcie paska tylko przy zmianie miesiąca – bez zbędnego przeliczania całej Pracy przy każdym rysowaniu (powiększanie). Nie usuwać. */
  if (YM.open) ymPanel();
  const pi = $('#pracaInfo'); if (pi) pi.style.visibility = curTabKey().startsWith('p:') ? '' : 'hidden';
};
try {
  const st = document.createElement('style'); st.textContent = `
.top .monsel{flex:none;overflow:visible;gap:6px}
.top{box-sizing:border-box;max-width:100vw;min-width:0}
.top>*{min-width:0}
.top #pracaInfo{flex:0 100 auto;min-width:0}
.top .logo{flex:0 1 auto;overflow:hidden}
.top .logo>div{min-width:0;overflow:hidden}
.top .logo>div,.top .logo small{text-overflow:ellipsis}
.top .liveind{flex:none !important;min-width:max-content !important;max-width:none !important;overflow:visible !important;text-overflow:clip !important}
.top #clock{flex:none !important;min-width:max-content !important;overflow:visible !important}
@media (max-width:760px){.top .liveind{min-width:0 !important;max-width:calc(100vw - 24px) !important;white-space:normal !important}}
.top .monsel .ymyb{font-size:13px;padding:4px 12px;background:rgba(0,0,0,.22);border-color:rgba(255,255,255,.7)}
.ympanel{position:fixed;z-index:9000;width:480px;max-width:calc(100vw - 16px);background:#fff;color:#222;border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.32);border:1px solid #d6d6d6;font:14px "Segoe UI",Arial;padding:10px 12px}
.ympanel .ymhd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.ympanel .ymt{font-weight:800;color:#b3001b;font-size:16px}
.ympanel .ymx{border:0;background:none;font-size:22px;cursor:pointer;color:#666}
.ympanel .ymyl{display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - 140px);overflow-y:scroll;overflow-x:hidden;padding-right:6px;scrollbar-width:auto;scrollbar-color:#b3001b #eee}
.ympanel .ymyl::-webkit-scrollbar{width:14px}
.ympanel .ymyl::-webkit-scrollbar-track{background:#eee;border-radius:7px}
.ympanel .ymyl::-webkit-scrollbar-thumb{background:#b3001b;border-radius:7px;border:3px solid #eee}
.ympanel .ymy{display:flex;align-items:center;gap:6px;border:1px solid #c9c9c9;background:#f6f6f6;border-radius:10px;padding:8px 14px;font:800 18px "Segoe UI",Arial;cursor:pointer;color:#333;text-align:left}
.ympanel .ymy .ymarrow{font-size:13px;width:16px;color:#b3001b}
.ympanel .ymy.on{background:#b3001b;border-color:#b3001b;color:#fff}
.ympanel .ymy.on .ymarrow{color:#fff}
.ympanel .ymy.now:not(.on){border-color:#3ddc84;border-width:2px}
.ympanel .ymnext{font-size:15px;background:#fff;border-style:dashed;color:#666;justify-content:center}
.ympanel button:focus-visible{outline:3px solid #1a73e8;outline-offset:2px}
.top .monsel .mbtn.ymyb,.top .monsel .mbtn.ymmb{font-size:14px;min-height:32px;padding:5px 14px}
.ympanel .ymgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 0 4px 22px}
.ympanel .ymm{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid #8bc79a;background:#eef8f0;border-radius:10px;padding:8px 10px;cursor:pointer;color:#222;min-height:54px}
.ympanel .ymm b{font:800 15px "Segoe UI",Arial;letter-spacing:.2px}
.ympanel .ymm small{font-size:13px;color:#1b7a3a;font-weight:700}
.ympanel .ymm.new{background:#fff;border:1px dashed #aaa}
.ympanel .ymm.new small{color:#666}
.ympanel .ymm.on{background:#b3001b;border-color:#b3001b;color:#fff}
.ympanel .ymm.on small{color:#ffe0e4}
.ympanel .ymm.now b::after{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#3ddc84;margin-left:6px;vertical-align:middle}
.ympanel .ymm[disabled]{opacity:.5;cursor:default}
.ympanel .ymy:hover,.ympanel .ymm:not([disabled]):hover{filter:brightness(.95)}`;
  document.head.append(st);
} catch (e) { }
try {
  const i = TUT.findIndex(t => t.g === 'Nowości');
  TUT.splice(i < 0 ? TUT.length : i, 0,
    { g: 'Nowości', t: 'Rok i miesiąc: rozwijana lista lat, każdy rok ma swoje 12 miesięcy', ic: '📅', kw: 'rok miesiąc wybór grudzień styczeń 2026 2027 zakładki prace segregowanie kalendarz nowy miesiąc',
      s: ['Na górnym czerwonym pasku są tylko dwa przyciski: <b>rok</b> (np. <b>2026 ▾</b>) i <b>miesiąc</b> (np. <b>GRUDZIEŃ ▾</b>).',
        'Kliknij którykolwiek – rozwinie się lista lat: <b>▶ 2026</b>, <b>▶ 2027</b>…',
        'Kliknij rok (np. <b>2027</b>) – pod nim rozwiną się jego <b>12 miesięcy</b>. Kliknij rok jeszcze raz – zwinie się.',
        'Kliknij miesiąc – na dole od razu pojawią się wszystkie zakładki tego miesiąca: Praca (D), (C), PALIWO, PK+PH, Sytuacja, Liczniki, Oznaczenia, Parametry.',
        'Rok <b>2026</b> ma tylko <b>Grudzień</b> (od niego zaczyna się program). Od <b>2027</b> każdy rok ma 12 miesięcy. „＋ 2029” na dole listy dodaje kolejny rok – lat jest bez końca.',
        'Miesiąc z napisem <b>＋ utwórz</b> jeszcze nie istnieje – po kliknięciu program zapyta i założy go jako kopię poprzedniego. <b>Istniejące miesiące (np. grudzień) zostają bez żadnej zmiany.</b> Ctrl+Z cofa. Esc zamyka listę.'] },
    { g: 'Nowości', t: 'Górny pasek: zielony napis „PODGLĄD” i zegar zawsze w całości', ic: '🟢', kw: 'pasek górny podgląd zielony napis na żywo odświeżono zegar ucięty',
      s: ['Zielony napis na górnym pasku (np. <b>„● PODGLĄD · odświeżono 23:21:34”</b>) jest zawsze widoczny <b>w całości</b> – nic nie jest ucięte.',
        'Tak samo zegar i godzina wersji. Gdy ekran jest węższy, zmniejsza się tylko podtytuł programu.'] });
} catch (e) { console.warn('agR TUT', e); }
