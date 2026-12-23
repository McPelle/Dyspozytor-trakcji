'use strict';
/* ====================== agI – SZYBKOŚĆ (bez zmiany wyglądu i działania) ======================
   1. Praca (D)/(C): powrót do zakładki Pracy, której dane się nie zmieniły, nie buduje tabeli od nowa
      (ta sama tabela zostaje w pamięci; dla drugiej Pracy – odłożona i wstawiona z powrotem).
      O tym, czy dane się zmieniły, decyduje treść S (to samo co zapis do pamięci przeglądarki),
      dzień, wielkość okna, filtr, tryb podglądu – każda różnica = pełne rysowanie jak dotąd.
   2. Pełne rysowanie Pracy: odczyt szerokości obszaru bez przeliczania układu starej (znikającej) tabeli.
   3. Rysowanie Pracy przy otwieraniu zakładki i przy zmianie z pracy na żywo: gdy budowa tabeli (nagłówki, wiersze, kolumny)
      jest taka sama, podmieniane są tylko komórki o innej treści (renderGrid w grid.js, G._ruOK).
   Każdy inny przypadek (edycja w toku, formuły w trakcie, rysowanie wywołane po zmianie danych) – bez zmian. */
const AGI = {
  rs: 0, inRG: 0, stamp: null, stash: new Map(), dim: null, _cs: null, _cn: 0, _xs: null, _xn: 0,
  // klasy chwilowe (zaznaczenie, krzyż kursora, wyniki szukania, podgląd wypełniania) – świeża tabela ich nie ma
  transient: ['insel', 'cur', 'colsel', 'colhl', 'rowhl', 'colhov', 'rowhov', 'hit', 'xlfp', 'agxs', 'agmv', 'agfnl'],
  stats: { hit: 0, swap: 0, full: 0 },
  bodyTransient: ['ssmode', 'xrec'] // klasy body zależne tylko od otwartej zakładki / nagrywania – nie zmieniają wyglądu Pracy
};
window.AGI_TRANSIENT = AGI.transient;
/* numer treści danych: zmienia się tylko, gdy zmieni się cokolwiek w zapisywanych danych (poza: otwarta zakładka/widok/czas zapisu/ostatnio używane) */
function agiContentId() {
  /* 10.63 MECHANIZM SZYBKOŚCI (23.12.2026, dyspozytor): _mwb = znacznik czasu zapisu (scalanie dwóch okien, agP) – zmienia się przy KAŻDYM zapisie,
     także przy samym przejściu między zakładkami, a nie zmienia wyglądu Pracy. Liczony był jako „zmiana danych”, więc Praca rysowała się od nowa
     (~1 s) przy każdym wejściu. Pomijany jak _t/_e. Wynik 1:1 (test perf + eq). Nie usuwać. */
  const o = { ...S }; for (const k of ['cur', 'tab', 'view', '_t', '_e', '_fresh', '_mwb']) delete o[k];
  if (o.settings) { o.settings = { ...o.settings }; delete o.settings.recent; }
  let s; try { s = JSON.stringify(o); } catch (e) { return 'x' + Math.random(); }
  if (s !== AGI._cs) { AGI._cs = s; AGI._cn++; }
  let x = null; try { x = localStorage.getItem('dt_xfsnap'); } catch (e) { }
  if (x !== AGI._xs) { AGI._xs = x; AGI._xn++; }
  return AGI._cn + '.' + AGI._xn;
}
function agiKey(p) {
  let xf = ''; try { xf = (XF.on ? 1 : 0) + JSON.stringify(Object.entries(XF.f || {}).map(([k, v]) => [k, [...(v || [])]])) + (typeof XAF !== 'undefined' ? JSON.stringify(XAF.adv || null) : ''); } catch (e) { xf = 'e' + Math.random(); }
  const side = $('#side');
  return [agiContentId(), p.id, todayIso(), innerWidth, innerHeight, devicePixelRatio, G.planEdit ? 1 : 0, xf,
    (typeof LIVE !== 'undefined' ? LIVE.mode || '' : ''), side && side.classList.contains('on') ? 1 : 0, [...document.body.classList].filter(c => !AGI.bodyTransient.includes(c)).sort().join(' '),
    document.fonts ? document.fonts.status : '', typeof xfOn === 'function' ? (xfOn() ? 1 : 0) : ''].join('|');
}
const agiFk = P => P ? P.id + ':' + P.obiegi.reduce((n, o) => n + o.rows.length, 0) + ':' + P.obiegi.length : ''; // jak w gridCols
const agiEditing = wrap => !!(G.ed || wrap.querySelector('input,textarea,select,.editor,[contenteditable]'));
function agiClean(wrap) {
  const sel = AGI.transient.map(c => '.' + c).join(',');
  for (const el of wrap.querySelectorAll(sel)) el.classList.remove(...AGI.transient);
  try { for (const k in XH) if (XH[k]) XH[k].n = null; } catch (e) { }
}
/* to, co pełne rysowanie robi po zbudowaniu tabeli, a co zależy od chwili (zaznaczenie, szukanie, pasek stanu) */
function agiPost(p, wrap, keepScroll, sx, sy, info) {
  updateIssueBadge(); dupWarn(p);
  if (keepScroll) { wrap.scrollLeft = sx; wrap.scrollTop = sy; G._sx = sx; G._sy = sy; } else { G._sx = G._sy = null; }
  clampSel(); paintSel(); { const sq = $('#searchInp'); if (sq && sq.value.trim()) runSearch(sq.value); else applyHits(); }
  $('#pracaInfo').textContent = info;
  try { xmBgApply(); } catch (e) { }
  try { if (S.settings.split) x2SplitDraw(); x2RulerApply(); } catch (e) { }
  try { x2Post(wrap); } catch (e) { }
  try { if (wrap.firstElementChild) AGI.dim = { node: wrap.firstElementChild, ow: wrap.offsetWidth, oh: wrap.offsetHeight, cw: wrap.clientWidth, sh: wrap.scrollHeight }; } catch (e) { }
}
function agiGState() { return { rows: G.rows, cols: G.cols, flags: G.flags, issues: G.issues, tds: G.tds, tdm: G.tdm, colEls: G.colEls, _pid: G._pid, fzCut: G.fzCut, _fitK: G._fitK, fitW: G.fitW, xfInfo: G.xfInfo, _hs: G._hs }; }
function agiTryRestore(p, keepScroll) {
  const wrap = $('#gridwrap'); if (!wrap || !AGI.stamp || agiEditing(wrap)) return false;
  const st0 = AGI.stamp; const same = G._pid === p.id && st0.pid === p.id && wrap.firstElementChild === st0.node && st0.node;
  const sv = same ? null : AGI.stash.get(p.id); if (!same && !sv) return false;
  const k = agiKey(p);
  const sx = G._sx != null ? G._sx : wrap.scrollLeft, sy = G._sy != null ? G._sy : wrap.scrollTop;
  if (same) {
    if (st0.key !== k) return false;
    agiClean(wrap); agiPost(p, wrap, keepScroll, sx, sy, st0.info); AGI.stats.hit++; return true;
  }
  if (sv.key !== k) { AGI.stash.delete(p.id); return false; }
  agiStashCur(wrap);
  AGI.stash.delete(p.id);
  wrap.replaceChildren(...sv.nodes); Object.assign(G, sv.g);
  AGI.stamp = { key: k, pid: p.id, node: wrap.firstElementChild, info: sv.info, fresh: true };
  agiClean(wrap); agiPost(p, wrap, keepScroll, sx, sy, sv.info); AGI.stats.swap++;
  return true;
}
/* odłóż tabelę bieżącej Pracy (tylko gdy jest aktualna i narysowana „od zera” – wtedy jest identyczna z nowym rysowaniem) */
function agiStashCur(wrap) {
  const st = AGI.stamp; if (!st || !st.fresh || st.pid !== G._pid || wrap.firstElementChild !== st.node || agiEditing(wrap)) return;
  AGI.stash.set(st.pid, { key: st.key, nodes: [...wrap.childNodes], g: agiGState(), info: st.info });
  while (AGI.stash.size > 6) AGI.stash.delete(AGI.stash.keys().next().value);
}
/* zmiana z pracy na żywo rysuje otwartą zakładkę dwa razy z rzędu (renderAll, potem showView) – przy tych samych danych
   drugi raz dla arkuszy (PK+PH, Sytuacja, PALIWO…) jest pomijany: wynik byłby identyczny */
function agiLiveRSKey() { return [curTabKey(), S.view, agiContentId(), innerWidth, innerHeight, devicePixelRatio, document.body.className].join('|'); }
renderSheet = (o => function () {
  let lk = null;
  try { if (typeof LIVE !== 'undefined' && LIVE.applying && S.view === 'grid' && !curTabKey().startsWith('p:')) { lk = agiLiveRSKey(); const h = $('#sheethost'), L = AGI.liveRS;
    if (L && L.key === lk && h && h.firstElementChild === L.node && L.node && SimpleSheet.active && L.sh === SimpleSheet.active && !SimpleSheet.active.ed && !h.querySelector('input,textarea,select,[contenteditable]')) { AGI.stats.liveSkip = (AGI.stats.liveSkip || 0) + 1; return; } } } catch (e) { lk = null; }
  AGI.rs++; try { return o.apply(this, arguments); } finally { AGI.rs--;
    if (lk) { try { const h = $('#sheethost'); AGI.liveRS = { key: agiLiveRSKey(), node: h && h.firstElementChild, sh: SimpleSheet.active }; } catch (e) { AGI.liveRS = null; } } }
})(renderSheet);
if (typeof liveApply === 'function') liveApply = (o => function () { AGI.liveRS = null; try { return o.apply(this, arguments); } finally { AGI.liveRS = null; } })(liveApply);
renderGrid = (o => function (keepScroll = true) {
  if (AGI.inRG || renderGrid._again) return o.apply(this, arguments);
  const p = curPraca(); const wrap = $('#gridwrap');
  if (AGI.rs && p && wrap) { try { if (agiTryRestore(p, keepScroll)) return; } catch (e) { console.warn('agI', e); } }
  const fresh = !!p && G._fitK !== agiFk(p);
  if (p && wrap && G._pid && G._pid !== p.id) { try { agiStashCur(wrap); } catch (e) { } }
  AGI.stamp = null;
  // szerokość obszaru bez przeliczania układu starej tabeli (jest wysoka – pasek przewijania na pewno jest)
  let hid = null;
  try {
    const d = AGI.dim;
    const ruP = (AGI.rs || (typeof LIVE !== 'undefined' && LIVE.applying)) && G._hs && G._hs.pid === (p && p.id) && G._hs.node === (wrap && wrap.firstElementChild); // tabela może zostać użyta ponownie – nie ukrywaj jej
    if (!ruP && wrap && d && wrap.firstElementChild === d.node && G._sx != null && G._sy != null && d.sh > d.oh + 400) {
      hid = [...wrap.children].map(el => [el, el.getAttribute('style')]); for (const [el] of hid) el.style.display = 'none';
      if (wrap.offsetWidth === d.ow && wrap.offsetHeight < d.sh - 400) { const cw = d.cw; Object.defineProperty(wrap, 'clientWidth', { configurable: true, get() { delete wrap.clientWidth; return cw; } }); }
      else { for (const [el, s] of hid) s == null ? el.removeAttribute('style') : el.setAttribute('style', s); hid = null; }
    }
  } catch (e) { hid = null; }
  AGI.inRG++; let r; const ru0 = G._ruOK; G._ruOK = !!(AGI.rs || (typeof LIVE !== 'undefined' && LIVE.applying));
  try { r = o.apply(this, arguments); }
  finally {
    AGI.inRG--; G._ruOK = ru0;
    try { delete wrap.clientWidth; } catch (e) { }
    if (hid) for (const [el, s] of hid) s == null ? el.removeAttribute('style') : el.setAttribute('style', s);
  }
  AGI.stats.full++;
  try {
    if (p && wrap && wrap.firstElementChild) {
      AGI.stamp = { key: agiKey(p), pid: p.id, node: wrap.firstElementChild, info: $('#pracaInfo').textContent, fresh };
      AGI.dim = { node: wrap.firstElementChild, ow: wrap.offsetWidth, oh: wrap.offsetHeight, cw: wrap.clientWidth, sh: wrap.scrollHeight };
    }
  } catch (e) { AGI.stamp = null; }
  return r;
})(renderGrid);

/* 3. Mapa 3D przygotowywana w tle (gdy nic nie robisz): ruch myszy też liczy się jako praca – przygotowanie nie zacznie się
      w chwili, gdy sięgasz myszą po przycisk (wtedy program by na moment „stanął”). */
{ let t = 0; addEventListener('pointermove', () => { const n = Date.now(); if (n - t > 250) { t = n; try { _lastInput = n; } catch (e) { } } }, { capture: true, passive: true }); }

/* Samouczek – Nowości */
try {
  const i0 = TUT.findIndex(t => t.g === 'Nowości'); TUT.splice(i0 < 0 ? TUT.length : i0, 0,
    { g: 'Nowości', t: 'Program działa szybciej', ic: '⚡', kw: 'na żywo szybciej szybkość wolno zawiesza laguje przełączanie zakładek praca d c paliwo pk+ph sytuacja zapis start',
      s: ['Nic nie musisz robić – program sam działa szybciej.', 'Kliknij zakładkę, np. <b>GRUDZIEŃ w (D)</b>, potem <b>PALIWO</b> i z powrotem – Praca otwiera się od razu, bez czekania.', 'Szybciej działa też przechodzenie między (D) i (C), wpisywanie w PK+PH i uruchamianie programu.', 'Przy pracy na żywo zmiany od drugiego dyspozytora pojawiają się szybciej, a program nie „staje” w trakcie Twojej pracy.', 'Wygląd i wszystkie wpisy są takie same jak wcześniej.'] });
} catch (e) { console.warn('agI TUT', e); }
