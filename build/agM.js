/* =====================================================================
   agM – JAK W EXCELU, w każdej zakładce (Praca D/C i wszystkie arkusze):
   1) Formatowanie FRAGMENTU tekstu w komórce (rich text): w trybie edycji (F2 / dwuklik) zaznacz część
      tekstu i naciśnij Ctrl+B / Ctrl+I / Ctrl+U / Ctrl+5, Ctrl+Shift+> / <, albo kliknij na wstążce
      B / I / U / kolor czcionki / rozmiar. Zapis: S.fmt[klucz].rt = { tekst: [[od, do, {b,i,u,s,fc,fs}], …] }
      – przebiegi są przypięte do tekstu komórki (gdy tekst zmieni automat, wklejenie albo cofnięcie – pokazują
      się przebiegi pasujące do aktualnego tekstu; Ctrl+Z przywraca poprzedni tekst razem z jego formatowaniem).
   2) Ukrywanie wierszy: Ctrl+9 ukryj, Ctrl+Shift+9 odkryj, menu prawego przycisku „Ukryj wiersze” / „Odkryj wiersze”;
      podwójna linia w miejscu ukrytych wierszy; zapis per zakładka w S.rowHid (synchronizuje się jak plik Excela).
      Ukrycie dotyczy tylko wyświetlania i wydruku (jak w Excelu) – dane, sumy, filtry i formuły bez zmian.
   ===================================================================== */
const AGM = { keep: 0, painted: new Set() };
const AGM_P = ['b', 'i', 'u', 's', 'fc', 'fs'];
const agmSortO = o => { const x = {}; for (const k of Object.keys(o || {}).sort()) x[k] = o[k]; return x; };
const agmJ = o => JSON.stringify(agmSortO(o));
function agmChars(T, runs) { const a = Array.from({ length: T.length }, () => null); for (const [x, y, p] of runs || []) for (let i = Math.max(0, x); i < Math.min(T.length, y); i++) a[i] = { ...(a[i] || {}), ...p }; return a; }
function agmRuns(ch) {
  const o = []; let cur = null;
  for (let i = 0; i < ch.length; i++) { const p = ch[i] && Object.keys(ch[i]).length ? ch[i] : null; const j = p ? agmJ(p) : '';
    if (cur && cur.j === j) cur.z = i + 1; else { if (cur && cur.j) o.push([cur.a, cur.z, JSON.parse(cur.j)]); cur = { a: i, z: i + 1, j }; } }
  if (cur && cur.j) o.push([cur.a, cur.z, JSON.parse(cur.j)]); return o;
}
const agmRunsOf = (f, T) => f && f.rt && typeof f.rt === 'object' && Array.isArray(f.rt[T]) && f.rt[T].length ? f.rt[T] : null;
// przeniesienie formatów znaków na zmieniony tekst (jak w Excelu: formaty zostają na pozostałych znakach, wstawione znaki – jak znak przed nimi)
function agmMap(oT, ch, nT) {
  if (oT === nT) return ch.slice(); const A = oT.toLowerCase(), B = nT.toLowerCase(); if (A.length !== oT.length || B.length !== nT.length) return Array.from({ length: nT.length }, () => null);
  let p = 0; while (p < A.length && p < B.length && A[p] === B[p]) p++;
  let s = 0; while (s < A.length - p && s < B.length - p && A[A.length - 1 - s] === B[B.length - 1 - s]) s++;
  const mid = nT.length - p - s; const fill = !p && !s ? null : p > 0 ? ch[p - 1] : ch[oT.length - s];
  return [...ch.slice(0, p), ...Array.from({ length: mid }, () => fill ? { ...fill } : null), ...ch.slice(oT.length - s)];
}
const agmOkC = v => /^#[0-9a-f]{3,8}$/i.test(String(v || '')) || /^[a-z]{3,20}$/i.test(String(v || '')) || /^rgb\(\s*\d+,\s*\d+,\s*\d+\s*\)$/.test(String(v || ''));
function agmCss(p, emBase) {
  if (!p) return ''; let s = '';
  if (p.b != null) s += `font-weight:${p.b ? 900 : 400}!important;`;
  if (p.i != null) s += `font-style:${p.i ? 'italic' : 'normal'}!important;`;
  if (p.u != null || p.s != null) { const L = [p.u && 'underline', p.s && 'line-through'].filter(Boolean).join(' '); s += `text-decoration:${L || 'none'}!important;`; }
  if (p.fc && agmOkC(p.fc)) s += `color:${p.fc}!important;`;
  if (+p.fs > 0) s += emBase ? `font-size:${(+p.fs / emBase).toFixed(3)}em!important;` : `font-size:calc(${+p.fs}px * var(--gfs, 1))!important;`; /* 10.44: ta sama skala co reszta komórek */
  return s;
}
function agmSegs(T, ch) { const o = []; let i = 0; while (i < T.length) { const j0 = agmJ(ch[i]); let j = i + 1; while (j < T.length && agmJ(ch[j]) === j0) j++; o.push([T.slice(i, j), ch[i] && Object.keys(ch[i]).length ? ch[i] : null]); i = j; } return o; }
// HTML fragmentu z przebiegami (wydruk, schowek)
function agmRtHtml(td, txt) {
  const A = td && td._agm; if (!A || A.T !== txt) return esc(txt);
  let base = 0; try { const cs = getComputedStyle(td); base = parseFloat(cs.fontSize) || 0; const g = parseFloat(cs.getPropertyValue('--gfs')); if (g > 0) base = base / g; } catch (e) { }
  /* MECHANIZM 10.81 „CZĘŚĆ TEKSTU NA WYDRUKU = JAK W PROGRAMIE” (dyspozytor 28.12.2026, IMG_8278/8279, Nie usuwać): rozmiar części tekstu (np. „PK” 24 przy komórce 20/22)
     liczony względem USTAWIONEGO rozmiaru komórki, nie rozmiaru na ekranie po powiększeniu (--gfs) – wcześniej na wydruku/PDF „PK” wychodziło ~1,7× zamiast 1,2×. Test: testy/rt81.js */
  return agmSegs(A.T, agmChars(A.T, A.runs)).map(([t, p]) => p ? `<span style="${agmCss(p, base)}">${esc(t)}</span>` : esc(t)).join('');
}

/* ---------------- wyświetlanie przebiegów w komórkach ---------------- */
function agmUnwrap(td) { if (!td || !td._agm) return; for (const sp of td.querySelectorAll('span.agmr')) sp.replaceWith(document.createTextNode(sp.textContent)); td.normalize(); delete td._agm; td.classList.remove('agmrt'); }
function agmPaintTd(td, T, runs) {
  agmUnwrap(td); if (!T || !runs || !runs.length) return;
  const w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && n.parentElement.closest('.ddb,.xfbtn,.syhint') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nodes = []; let n, s = ''; while ((n = w.nextNode())) { nodes.push([n, s.length]); s += n.nodeValue; }
  /* 10.75 MECHANIZM (26.12.2026, dyspozytor): kilka spacji z rzędu w kratce jest wyświetlane jako twarde spacje (\u00a0, od 10.71) – przy szukaniu fragmentu twarda spacja = zwykła spacja (ta sama długość), inaczej np. „P2   ZDEMONTOWANO…” traci rozmiar 22 po wyjściu z edycji. Nie usuwać. */ const nb = x => x.replace(/\u00a0/g, ' '); let at = nb(s).indexOf(nb(T)); if (at < 0) { /* 10.75: kratka pokazuje tekst bez spacji na początku/końcu – szukamy środka, przebiegi przesunięte o odciętą część */ const tt = nb(T).trim(), lead = nb(T).length - nb(T).trimStart().length, j = tt ? nb(s).indexOf(tt) : -1; if (j < 0) return; at = j - lead; } const ch = agmChars(T, runs); const pr = g => { const i = g - at; return i >= 0 && i < T.length ? ch[i] : null; };
  for (const [node, g0] of nodes) { const v = node.nodeValue; if (g0 + v.length <= at || g0 >= at + T.length) continue;
    const frag = document.createDocumentFragment(); let i = 0;
    while (i < v.length) { const p = pr(g0 + i), j0 = agmJ(p); let j = i + 1; while (j < v.length && agmJ(pr(g0 + j)) === j0) j++; const piece = v.slice(i, j);
      if (p && Object.keys(p).length) { const sp = document.createElement('span'); sp.className = 'agmr'; sp.setAttribute('style', agmCss(p)); sp.textContent = piece; frag.append(sp); } else frag.append(document.createTextNode(piece)); i = j; }
    node.replaceWith(frag); }
  td._agm = { T, runs }; td.classList.add('agmrt'); AGM.painted.add(td);
}
const agmRtKeys = pre => S.fmt ? Object.keys(S.fmt).filter(k => k.startsWith(pre) && S.fmt[k] && S.fmt[k].rt) : [];
const agmShPre = sh => `s|${sh.cfg.fmtName || sh.cfg.name}|`;
const agmShRid = (sh, row) => { if (!row || row._new || row._sum) return null; const pre = agmShPre(sh); return sh.fmtKey(row, { k: '' }).slice(pre.length, -1); };
const agmGRid = row => row && row.r ? String(row.r.uid) : null; // wiersz sumy ma uid „Σ…”
function agmPaintSheet(sh) {
  if (!sh || !sh.tds || !S.fmt) return; const pre = agmShPre(sh); const L = agmRtKeys(pre); if (!L.length) return;
  const rows = sh.rows, cols = sh.cols; const ri = new Map(), ci = new Map(); rows.forEach((r, i) => { const id = agmShRid(sh, r); if (id != null && !ri.has(id)) ri.set(id, i); }); cols.forEach((c, i) => ci.set(String(c.k), i));
  for (const k of L) { const rest = k.slice(pre.length), j = rest.lastIndexOf('|'); const r = ri.get(rest.slice(0, j)), c = ci.get(rest.slice(j + 1)); if (r == null || c == null) continue;
    const td = sh.tds[r] && sh.tds[r][c]; if (!td || (sh.ed && sh.ed.row === rows[r] && sh.ed.col === cols[c])) continue; let v = ''; try { v = sh.val(rows[r], cols[c]); } catch (e) { } const T = String(v == null ? '' : v); const runs = agmRunsOf(S.fmt[k], T); if (runs) agmPaintTd(td, T, runs); }
}
function agmPaintGrid() {
  const p = typeof curPraca === 'function' && curPraca(); if (!p || !S.fmt || !G.tds) return; const pre = `g|${p.id}|`; const L = agmRtKeys(pre); if (!L.length) return;
  const ri = new Map(), ci = new Map(); G.rows.forEach((r, i) => { if (!r.sum && r.r && !ri.has(String(r.r.uid))) ri.set(String(r.r.uid), i); }); G.cols.forEach((c, i) => ci.set(c.date ? 'd:' + c.date : String(c.k), i));
  for (const k of L) { const rest = k.slice(pre.length), j = rest.lastIndexOf('|'); const r = ri.get(rest.slice(0, j)), c = ci.get(rest.slice(j + 1)); if (r == null || c == null) continue;
    const row = G.rows[r], col = G.cols[c]; let T = ''; try { T = String(cellText(row, col, p) ?? ''); } catch (e) { } const runs = agmRunsOf(S.fmt[k], T); if (!runs) continue;
    for (const td of new Set([G.tds[r] && G.tds[r][c], G.tdm && G.tdm[r] && G.tdm[r][c]])) if (td) agmPaintTd(td, T, runs); }
}
function agmPaintAll() {
  try { for (const td of AGM.painted) if (td.isConnected) agmUnwrap(td); AGM.painted.clear(); if (!S || S.view !== 'grid') return;
    const sh = XA.sh(); if (sh) { agmPaintSheet(sh); agmRowsApply(sh); } else if (XA.grid()) { agmPaintGrid(); agmRowsApply(null); } } catch (e) { console.warn('agm', e); }
}

/* ---------------- edycja: pole edycji z formatowaniem fragmentów ---------------- */
function agmEdCtx() { if (typeof S === 'undefined' || !S || S.view !== 'grid' || typeof XA === 'undefined') return null; const sh = XA.sh(); if (sh) return sh.ed ? { sh, ed: sh.ed } : null; return typeof G !== 'undefined' && G.ed ? { sh: null, ed: G.ed } : null; }
function agmEdKey(c) {
  const { sh, ed } = c; if (!ed || !ed.row || !ed.col) return null;
  if (sh) return !ed.row._new && !ed.row._sum && !ed.row.lbl ? sh.fmtKey(ed.row, ed.col) : null;
  if (ed.row.sum || !ed.row.r) return null; const p = (S.prace || []).find(q => q.id === ed.pid) || curPraca(); return p ? gridFmtKey(p, ed.row, ed.col) : null;
}
function agmEdOrig(c) { const { sh, ed } = c; if (sh) { let v = ''; try { v = sh.val(ed.row, ed.col); } catch (e) { } return String(v == null ? '' : v); } return String(ed.orig == null ? '' : ed.orig); }
function agmEdTd(c) { const { sh } = c; if (sh) return sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c]; return G.tds && G.tds[G.sel.r] && G.tds[G.sel.r][G.sel.c]; }
const agmCommitCtx = c => { try { if (c.sh) c.sh.commit(); else commitEdit(); } catch (e) { console.warn('agm commit', e); } };
// zamiana zwykłego pola edycji na pole z formatowaniem (contenteditable) – dotychczasowa obsługa klawiszy dalej działa na starym polu
function agmRich(c) {
  const ed = c.ed; if (ed._agm) return ed._agm; const key = agmEdKey(c); if (!key) return null;
  const el = ed.inp; if (!el || !el.isConnected) return null;
  const T0 = String(el.value); let a0 = T0.length, b0 = T0.length; try { a0 = el.selectionStart ?? a0; b0 = el.selectionEnd ?? b0; } catch (e) { }
  const oT = agmEdOrig(c); const f = S.fmt && S.fmt[key]; const ch = agmMap(oT, agmChars(oT, agmRunsOf(f, oT)), T0);
  const td = agmEdTd(c); const cs = td ? getComputedStyle(td) : null;
  const base = cs ? { b: +cs.fontWeight >= 600 ? 1 : 0, i: cs.fontStyle === 'italic' ? 1 : 0, u: /underline/.test(cs.textDecorationLine) ? 1 : 0, s: /line-through/.test(cs.textDecorationLine) ? 1 : 0, fc: cs.color, fs: Math.round((parseFloat(cs.fontSize) || 14) / (parseFloat(cs.getPropertyValue('--gfs')) || 1) * 10) / 10 } : { b: 0, i: 0, u: 0, s: 0, fc: '#000', fs: 14 }; /* 10.49: rozmiar bazowy w tej samej skali co pole rozmiaru i przebiegi (px / --gfs) – przy zoomie ≠ 100% A+ na fragmencie zawsze powiększa */
  const div = h('div', { class: 'editor agmrte', contenteditable: 'true', spellcheck: 'false' });
  div.style.cssText = el.style.cssText; const H0 = el.offsetHeight || parseFloat(el.style.height) || 24;
  if (cs) Object.assign(div.style, { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, color: cs.color });
  if (cs) { const g = cs.getPropertyValue('--gfs'); if (g && parseFloat(g) > 0) div.style.setProperty('--gfs', g.trim()); } /* MECHANIZM 10.81 (Nie usuwać): edytor w tej samej skali co komórka (Sytuacja ma własne --gfs dopasowania) – „PK” 24 w edycji = tak jak po zatwierdzeniu. Test: testy/rt81.js */
  const W0 = el.offsetWidth || parseFloat(el.style.width) || 90; Object.assign(div.style, { height: 'auto', minHeight: H0 + 'px', width: 'max-content', minWidth: W0 + 'px', maxWidth: '900px', display: el.style.display === 'none' ? '' : el.style.display });
  /* MECHANIZM 10.82 (dyspozytor 29.12, film IMG_8295 – Uwagi „…WZORCOWANIE WINDY-TDT”): kratka z zawijaniem (np. Uwagi) – pole edycji ma szerokość kratki
     i ZAWIJA tekst w dół, jak Excel; nic nie wychodzi za prawy brzeg ekranu, każdy fragment widać i można w niego kliknąć. Inne kratki – nie dalej niż do brzegu okna. Nie usuwać. */
  try { const wrapTd = cs && !/^(nowrap|pre)$/.test(cs.whiteSpace); const r0 = el.getBoundingClientRect(); const room = Math.max(W0, Math.floor((document.documentElement.clientWidth || innerWidth) - r0.left - 6));
    if (wrapTd) Object.assign(div.style, { width: W0 + 'px', minWidth: W0 + 'px', maxWidth: W0 + 'px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'normal', textAlign: cs.textAlign });
    else div.style.maxWidth = Math.min(900, room) + 'px'; } catch (e) { }
  const R = { el, div, base, T: T0, ch, pend: null, lastSel: [a0, b0], key, ed };
  R.render = () => { div.textContent = ''; for (const [t, p] of agmSegs(R.T, R.ch)) { if (p) { const sp = document.createElement('span'); sp.className = 'agmr'; sp.dataset.p = JSON.stringify(p); sp.setAttribute('style', agmCss(p)); sp.textContent = t; div.append(sp); } else div.append(document.createTextNode(t)); } R.fit(); };
  R.fit = () => { const lh = (parseFloat(getComputedStyle(div).fontSize) || 14) * 1.25; div.style.paddingTop = div.style.paddingBottom = Math.max(0, Math.floor((H0 - 4 - lh) / 2)) + 'px'; };
  R.read = () => { let T = ''; const out = [];
    const walk = (node, p) => { for (const x of node.childNodes) { if (x.nodeType === 3) { const t = x.nodeValue.replace(/ /g, ' '); T += t; for (let i = 0; i < t.length; i++) out.push(p ? { ...p } : null); }
      else if (x.nodeType === 1) { if (x.tagName === 'BR') { if (!(node === div && x === div.lastChild)) { T += '\n'; out.push(p ? { ...p } : null); } continue; }
        let q = p; if (x.dataset && x.dataset.p) { try { q = { ...(p || {}), ...JSON.parse(x.dataset.p) }; } catch (e) { } }
        else { const tg = x.tagName; if (tg === 'B' || tg === 'STRONG') q = { ...(q || {}), b: 1 }; if (tg === 'I' || tg === 'EM') q = { ...(q || {}), i: 1 }; if (tg === 'U') q = { ...(q || {}), u: 1 }; if (tg === 'S' || tg === 'STRIKE') q = { ...(q || {}), s: 1 }; if ((tg === 'DIV' || tg === 'P') && T.length && !T.endsWith('\n')) { T += '\n'; out.push(null); } }
        walk(x, q); } } };
    walk(div, null); R.T = T; R.ch = out; };
  R.sel = () => { const s = getSelection(); if (!s || !s.rangeCount || !div.contains(s.anchorNode)) return R.lastSel.slice(); const off = (nd, o) => { const r = document.createRange(); r.setStart(div, 0); try { r.setEnd(nd, o); } catch (e) { return 0; } return r.toString().length; }; const a = off(s.anchorNode, s.anchorOffset), b = off(s.focusNode, s.focusOffset); return [Math.min(a, b), Math.max(a, b)]; };
  R.setSel = (a, b) => { a = Math.max(0, Math.min(R.T.length, a)); b = Math.max(0, Math.min(R.T.length, b == null ? a : b));
    const pos = x => { const w = document.createTreeWalker(div, NodeFilter.SHOW_TEXT); let nd, acc = 0, last = null; while ((nd = w.nextNode())) { const L = nd.nodeValue.length; if (x <= acc + L) return [nd, x - acc]; acc += L; last = nd; } return last ? [last, last.nodeValue.length] : [div, 0]; };
    const [n1, o1] = pos(a), [n2, o2] = pos(b); try { getSelection().setBaseAndExtent(n1, o1, n2, o2); } catch (e) { } R.lastSel = [a, b]; };
  R.insert = t => { const [a, b] = R.sel(); const fill = R.pend || (a > 0 ? R.ch[a - 1] : R.ch[b] || null); R.T = R.T.slice(0, a) + t + R.T.slice(b); R.ch.splice(a, b - a, ...Array.from({ length: t.length }, () => fill ? { ...fill } : null)); R.pend = null; R.render(); R.setSel(a + t.length); el.dispatchEvent(new Event('input', { bubbles: true })); };
  // stare pole: wartość i zaznaczenie czytane z nowego pola
  Object.defineProperty(el, 'value', { configurable: true, get: () => R.T, set: v => { v = String(v == null ? '' : v); R.ch = agmMap(R.T, R.ch, v); R.T = v; R.render(); R.setSel(v.length); } });
  Object.defineProperty(el, 'selectionStart', { configurable: true, get: () => R.sel()[0] });
  Object.defineProperty(el, 'selectionEnd', { configurable: true, get: () => R.sel()[1] });
  el.setSelectionRange = (a, b) => R.setSel(a, b); el.select = () => R.setSel(0, R.T.length); el.focus = () => div.focus({ preventScroll: true });
  const oRm = el.remove.bind(el); el.remove = () => { div.remove(); oRm(); };
  el.addEventListener('blur', ev => ev.stopImmediatePropagation(), true); // fokus przechodzi na nowe pole – to nie koniec edycji
  el.style.visibility = 'hidden'; el.style.pointerEvents = 'none'; div._agmR = R;
  div.addEventListener('beforeinput', () => { R.pre = R.sel(); R.preLen = R.T.length; });
  div.addEventListener('input', () => { R.read(); if (R.pend && R.pre && R.T.length >= R.preLen - (R.pre[1] - R.pre[0])) { const a = R.pre[0], n = R.T.length - R.preLen + (R.pre[1] - R.pre[0]); for (let i = a; i < a + n && i < R.ch.length; i++) R.ch[i] = Object.keys(R.pend).length ? { ...R.pend } : null; R.pend = null; R.render(); R.setSel(a + n); } el.dispatchEvent(new Event('input', { bubbles: true })); });
  div.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; R.insert(t.replace(/\r/g, '').replace(/\n+$/, '')); });
  div.addEventListener('drop', e => e.preventDefault());
  div.addEventListener('mousedown', e => { R.pend = null; e.stopPropagation(); });
  div.addEventListener('blur', () => setTimeout(() => { const c2 = agmEdCtx(); if (!c2 || c2.ed !== ed || document.activeElement === div || AGM.keep > Date.now()) return; agmCommitCtx(c2); }, 150));
  el.after(div); ed._agm = R; R.render(); div.focus({ preventScroll: true }); R.setSel(a0, b0);
  /* 10.82: dwuklik w tekst – kursor tam, gdzie kliknięto (jak Excel), nie na końcu */
  try { const P0 = window._agmStart ? window._agmPt : null; if (P0 && performance.now() - P0.t < 900) { let nd = null, off = 0; if (document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(P0.x, P0.y); if (q) { nd = q.offsetNode; off = q.offset; } } else if (document.caretRangeFromPoint) { const q = document.caretRangeFromPoint(P0.x, P0.y); if (q) { nd = q.startContainer; off = q.startOffset; } }
    if (nd && div.contains(nd)) { const rg = document.createRange(); rg.setStart(div, 0); rg.setEnd(nd, off); const k = rg.toString().length; R.setSel(k, k); } window._agmPt = null; } } catch (e) { }
  return R;
}
// formatowanie zaznaczonego fragmentu (mode: 'toggle' prop | 'set' {fc|fs} | 'size' ±1)
function agmEdApply(c, mode, arg) {
  const R = agmRich(c); if (!R) { toast('Tej komórki nie można formatować fragmentami', 'warn'); return true; }
  const [a, b] = document.activeElement === R.div ? R.sel() : R.lastSel; AGM.keep = 0;
  const eff = (x, p) => x && x[p] != null ? x[p] : R.base[p];
  const setp = (x, p, v) => { x = { ...(x || {}) }; if (v == null || (/^(b|i|u|s)$/.test(p) && +v === +R.base[p]) || (p === 'fs' && Math.abs(+v - R.base.fs) < 0.01)) delete x[p]; else x[p] = v; return Object.keys(x).length ? x : null; };
  let fnc;
  if (mode === 'toggle') { const on = a === b ? !eff({ ...(R.ch[a - 1] || {}), ...(R.pend || {}) }, arg) : !R.ch.slice(a, b).every(x => eff(x, arg)); fnc = x => setp(x, arg, on ? 1 : 0); }
  else if (mode === 'set') fnc = x => { for (const k of Object.keys(arg)) x = setp(x, k, arg[k] == null || arg[k] === '' ? null : (k === 'fs' ? +arg[k] : arg[k])); return x; };
  else fnc = x => { const cur = +eff(x, 'fs') || 14; const L = FMT_SIZES; let nv; if (arg > 0) nv = L.find(s => s > cur + 0.01) || L[L.length - 1]; else nv = [...L].reverse().find(s => s < cur - 0.01) || L[0]; return setp(x, 'fs', nv); };
  if (a === b) { R.pend = fnc({ ...(R.ch[a - 1] || {}), ...(R.pend || {}) }) || {}; R.div.focus({ preventScroll: true }); R.setSel(a); return true; }
  for (let i = a; i < b; i++) R.ch[i] = fnc(R.ch[i]);
  R.render(); R.div.focus({ preventScroll: true }); R.setSel(a, b); return true;
}
// zapis przebiegów dla tekstu komórki (bez zmian tekstu → osobny wpis cofania)
function agmRtPut(key, T, runs, undoLbl) {
  const st = fmtStore(); const old = st[key] ? JSON.parse(JSON.stringify(st[key])) : null; const f = old ? JSON.parse(JSON.stringify(old)) : {};
  const rt = { ...(f.rt && typeof f.rt === 'object' ? f.rt : {}) }; const had = rt[T]; delete rt[T]; if (runs && runs.length) rt[T] = runs; else if (!had) return false;
  const ks = Object.keys(rt); while (ks.length > 4) delete rt[ks.shift()]; if (Object.keys(rt).length) f.rt = rt; else delete f.rt;
  const nw = Object.keys(f).length ? f : null; if (JSON.stringify(old) === JSON.stringify(nw)) return false;
  const put = v => { const s = fmtStore(); if (v) s[key] = JSON.parse(JSON.stringify(v)); else delete s[key]; save(); agmPaintAll(); };
  put(nw); if (undoLbl) { undoStack.push({ label: undoLbl, custom: true, view: S.view, undo: () => put(old), redo: () => put(nw) }); redoStack.length = 0; }
  return true;
}
function agmPre(c) { if (!c || !c.ed) return null; const key = agmEdKey(c); if (!key) return null; const R = c.ed._agm; return { key, sh: c.sh, row: c.ed.row, col: c.ed.col, pid: c.ed.pid, oT: agmEdOrig(c), quick: !!c.ed.quick, R: R ? { T: R.T, ch: R.ch.slice() } : null }; }
function agmPost(I) {
  if (!I) return; let T = null;
  try {
    if (I.sh) { const sh = SimpleSheet.active && SimpleSheet.active.cfg && SimpleSheet.active.cfg.name === I.sh.cfg.name ? SimpleSheet.active : I.sh; const row = sh.rows.find(r => !r._new && !r._sum && sh.fmtKey(r, I.col) === I.key) || I.row; const v = sh.val(row, I.col); T = String(v == null ? '' : v); }
    else { const p = (S.prace || []).find(q => q.id === I.pid) || curPraca(); const uid = I.row.r.uid; const row = (p && p.id === (curPraca() || {}).id && G.rows.find(r => !r.sum && r.r && r.r.uid === uid)) || I.row; T = String(cellText(row, I.col, p) ?? ''); }
  } catch (e) { return; }
  if (I.R) { const ch = agmMap(I.R.T.trim() === I.R.T ? I.R.T : I.R.T, I.R.ch, T); const runs = agmRuns(ch); agmRtPut(I.key, T, runs, T === I.oT ? 'Formatowanie fragmentu tekstu' : null); }
  else if (T !== I.oT && window._fxEdit != null && window._fxEdit === I.oT) { /* MECHANIZM 10.82 (film IMG_8295): poprawka w pasku fx (np. spacja w „WINDY-TDT”) = poprawka tego samego tekstu – formatowanie fragmentów (czerwony, rozmiar) przechodzi na nowy tekst, jak Excel. Nie usuwać. */
    const f = S.fmt && S.fmt[I.key]; const runs = agmRunsOf(f, I.oT); if (runs) { const ch = agmMap(I.oT, agmChars(I.oT, runs), T); agmRtPut(I.key, T, agmRuns(ch), null); } }
  else if (T !== I.oT) { const f = S.fmt && S.fmt[I.key]; if (agmRunsOf(f, T)) agmRtPut(I.key, T, null, null); } // nowy wpis z klawiatury = bez starych formatów fragmentów
  window._fxEdit = null; agmPaintAll();
}

/* ---------------- ukrywanie wierszy ---------------- */
const agmTabK = () => { const sh = XA.sh(); if (sh) return agmShPre(sh).slice(0, -1); const p = XA.grid() && curPraca(); return p ? 'g|' + p.id : null; };
const agmHid = tab => new Set(((S.rowHid || {})[tab]) || []);
const agmRowId = r => { const sh = XA.sh(); const row = XA.row(r); return sh ? agmShRid(sh, row) : (row && !row._new ? agmGRid(row) : null); };
function agmTrs(sh, r) { const s = new Set(); const T = sh ? [sh.tds && sh.tds[r]] : [G.tds && G.tds[r], G.tdm && G.tdm[r]]; for (const L of T) if (L) for (const td of L) if (td && td.parentElement) s.add(td.parentElement); return [...s]; }
function agmRowsApply(sh) {
  const tab = sh ? agmShPre(sh).slice(0, -1) : (curPraca() ? 'g|' + curPraca().id : null); const H = agmHid(tab); if (!H.size) return;
  const rows = sh ? sh.rows : G.rows; const hid = rows.map(row => H.has(sh ? agmShRid(sh, row) : agmGRid(row)));
  let lastVis = -1;
  rows.forEach((row, r) => { const trs = agmTrs(sh, r); for (const tr of trs) { tr.style.display = hid[r] ? 'none' : ''; tr.classList.toggle('agmhb', !hid[r] && r > 0 && hid[r - 1]); tr.classList.remove('agmha'); } if (!hid[r]) lastVis = r; });
  if (lastVis >= 0 && lastVis < rows.length - 1 && hid[lastVis + 1]) for (const tr of agmTrs(sh, lastVis)) tr.classList.add('agmha');
}
function agmHideRows(on) {
  if (!XA.ok() || xaRo()) return; const tab = agmTabK(); if (!tab) return; const old = [...agmHid(tab)]; const H = new Set(old);
  const rects = typeof agfRects === 'function' ? agfRects() : [XA.rect()]; const ids = []; for (const R of rects) for (let r = R.r0; r <= R.r1; r++) { const id = agmRowId(r); if (id != null) ids.push([r, id]); }
  let n = 0;
  if (on) { for (const [, id] of ids) if (!H.has(id)) { H.add(id); n++; } if (!n) { toast('Zaznaczone wiersze są już ukryte', 'warn'); return; } }
  else { for (const [, id] of ids) if (H.delete(id)) n++;
    if (!n) { const R = XA.rect(); const nR = XA.nR(); for (const d of [-1, 1]) { let r = d < 0 ? R.r0 - 1 : R.r1 + 1; while (r >= 0 && r < nR) { const id = agmRowId(r); if (!H.has(id)) break; H.delete(id); n++; r += d; } } }
    if (!n) { toast(H.size ? 'W zaznaczeniu nie ma ukrytych wierszy – zaznacz wiersze nad i pod podwójną linią (albo Ctrl+A) i odkryj' : 'Na tej zakładce nie ma ukrytych wierszy', 'warn'); return; } }
  const nw = [...H]; const put = arr => { S.rowHid = S.rowHid || {}; if (arr.length) S.rowHid[tab] = arr; else delete S.rowHid[tab]; if (!Object.keys(S.rowHid).length) delete S.rowHid; save(); if (agmTabK() === tab) XA.refresh(); };
  put(nw); undoStack.push({ label: on ? 'Ukrycie wierszy' : 'Odkrycie wierszy', custom: true, view: S.view, undo: () => put(old), redo: () => put(nw) }); redoStack.length = 0;
  toast(on ? `Ukryto ${n} wiersz(y) – Ctrl+Shift+9 albo prawy przycisk → Odkryj wiersze` : `Odkryto ${n} wiersz(y)`, 'ok');
}
function agmUnhideAll() { const tab = agmTabK(); const n = agmHid(tab).size; if (!n) return; const nR = XA.nR(); const s = XA.sh() ? XA.sh().sel : G.sel; const keep = { ...s }; Object.assign(s, { ar: 0, r: nR - 1 }); try { agmHideRows(false); } finally { Object.assign(s, keep); XA.refresh(); } }
function agmSkip(r0) {
  if (!XA.ok() || agmEdCtx()) return; const H = agmHid(agmTabK()); if (!H.size) return; const sh = XA.sh(); const s = sh ? sh.sel : G.sel; const n = XA.nR(); const hid = r => H.has(agmRowId(r)); if (!hid(s.r)) return;
  const single = s.ar === s.r && s.ac === s.c; let d = s.r >= r0 ? 1 : -1; let r = s.r; while (r >= 0 && r < n && hid(r)) r += d; if (r < 0 || r >= n) { d = -d; r = s.r; while (r >= 0 && r < n && hid(r)) r += d; } if (r < 0 || r >= n) return;
  s.r = r; if (single) s.ar = r; if (sh) { sh.paint(); try { sh.vis(); } catch (e) { } } else { paintSel(); try { ensureVisible(r, s.c); } catch (e) { } }
}

/* ---------------- podpięcia ---------------- */
(function () {
  const oR = renderGrid; renderGrid = function () { const r = oR.apply(this, arguments); agmPaintAll(); return r; };
  const oF = refreshCells; refreshCells = function () { const r = oF.apply(this, arguments); agmPaintAll(); return r; };
  const P = SimpleSheet.prototype, oS = P.render; P.render = function () { const r = oS.apply(this, arguments); try { if (XA.sh() === this) agmPaintAll(); else { agmPaintSheet(this); agmRowsApply(this); } } catch (e) { } return r; };
  // start edycji (F2 / dwuklik / Enter): komórka z formatowaniem fragmentów → od razu pole z formatowaniem
  const oE = startEdit; startEdit = function (initial) { const r = oE.apply(this, arguments); try { const c = agmEdCtx(); if (c && initial == null) { const k = agmEdKey(c); if (k && agmRunsOf(S.fmt && S.fmt[k], agmEdOrig(c))) agmRich(c); } } catch (e) { console.warn('agm', e); } return r; };
  /* 10.82: miejsce dwukliku – do ustawienia kursora w polu edycji */
  document.addEventListener('dblclick', e => { window._agmPt = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  const oPE = P.edit; P.edit = function (initial) { const r = oPE.apply(this, arguments); try { const c = agmEdCtx(); if (c && c.sh === this && initial == null) { const k = agmEdKey(c); const el = c.ed && c.ed.inp; const td = agmEdTd(c); const long = !!(el && td && el.tagName === 'INPUT' && el.scrollWidth > el.clientWidth + 2 && !/^(nowrap|pre)$/.test(getComputedStyle(td).whiteSpace)); /* 10.82: długi tekst w kratce z zawijaniem – pole zawijające (jak Excel) */ if (k && (long || agmRunsOf(S.fmt && S.fmt[k], agmEdOrig(c)))) { window._agmStart = true; try { agmRich(c); } finally { window._agmStart = false; } } window._agmPt = null; } } /* 10.82: kursor z miejsca dwukliku tylko przy otwarciu pola, nie przy późniejszym formatowaniu fragmentu */ catch (e) { console.warn('agm', e); } return r; };
  const oC = commitEdit0; commitEdit0 = function () { const I = agmPre(G.ed ? { sh: null, ed: G.ed } : null); const r = oC.apply(this, arguments); try { agmPost(I); } catch (e) { console.warn('agm', e); } return r; };
  const oPC = P.commit; P.commit = function () { const I = agmPre(this.ed ? { sh: this, ed: this.ed } : null); const r = oPC.apply(this, arguments); try { agmPost(I); } catch (e) { console.warn('agm', e); } return r; };
  // wstążka w trakcie edycji: B/I/U/S, kolor czcionki, rozmiar → zaznaczony fragment; inne polecenia → najpierw zatwierdź wpis
  const oT = fmtToggle; fmtToggle = function (prop) { const c = agmEdCtx(); if (c && AGM_P.includes(prop)) { agmEdApply(c, 'toggle', prop); return; } return oT.apply(this, arguments); };
  const oZ = fmtSize; fmtSize = function (step) { const c = agmEdCtx(); if (c) { agmEdApply(c, 'size', step); return; } return oZ.apply(this, arguments); };
  const oA = fmtApply; fmtApply = function (label, fn) {
    const c = agmEdCtx();
    if (c) { let n = null; try { n = fn({}, null, null); } catch (e) { n = null; } if (n) { delete n.fsN; delete n.fcM; } const ks = n ? Object.keys(n) : []; if (ks.length && ks.every(k => k === 'fc' || k === 'fs')) { agmEdApply(c, 'set', n); return; } agmCommitCtx(c); } /* 10.74 MECHANIZM (dyspozytor 25.12.2026, zdjęcie IMG_8230: „PK” na 24 obok reszty na 20 – był ten sam rozmiar): znacznik ręcznego rozmiaru fsN (10.62) nie może zamieniać formatu FRAGMENTU na format całej kratki. Test testy/rt74.js. Nie usuwać. */
    // formatowanie całej komórki zdejmuje tę samą cechę z fragmentów (jak w Excelu)
    return oA.call(this, label, function (f, pos, t) { const before = { ...(f || {}) }; const n = fn.apply(this, arguments); if (n && n.rt && typeof n.rt === 'object') { const chg = AGM_P.filter(p => JSON.stringify(before[p]) !== JSON.stringify(n[p])); if (chg.length) { const rt = {}; for (const [T, runs] of Object.entries(n.rt)) { const rr = (runs || []).map(([a, z, p]) => { const q = { ...p }; chg.forEach(k => delete q[k]); return [a, z, q]; }).filter(x => Object.keys(x[2]).length); if (rr.length) rt[T] = rr; } n.rt = Object.keys(rt).length ? rt : null; } } return n; });
  };
  // menu prawego przycisku
  const oX = xaCellItems; xaCellItems = function () { const L = oX.apply(this, arguments); try { const n = agmHid(agmTabK()).size; const i = L.findIndex(x => x && x.t === 'Wyczyść zawartość');
    L.splice(i >= 0 ? i + 1 : L.length, 0, { t: 'Ukryj wiersze', k: 'Ctrl+9', f: () => agmHideRows(true) }, { t: 'Odkryj wiersze', k: 'Ctrl+Shift+9', f: () => agmHideRows(false), dis: !n }, ...(n ? [{ t: `Odkryj wszystkie wiersze (${n})`, k: '', f: agmUnhideAll }] : [])); } catch (e) { } return L; };
  // schowek: przebiegi w formacie komórki i w HTML (Excel, Arkusze Google, Word)
  if (typeof AGF_FMT_KEYS !== 'undefined' && !AGF_FMT_KEYS.includes('rt')) AGF_FMT_KEYS.push('rt');
  const oH = agfHtml; agfHtml = function (M, F) {
    const rich = {}; const M2 = M.map((a, i) => a.map((v, j) => { const f = F && F[i] && F[i][j]; const T = String(v == null ? '' : v); const runs = agmRunsOf(f, T); if (!runs) return v; const id = `\u0001AGM${i}_${j}\u0001`; rich[id] = agmSegs(T, agmChars(T, runs)).map(([t, p]) => { if (!p) return esc(t); let s = agmCss(p).replace(/!important/g, '').replace(/font-weight:900/, 'font-weight:700'); if (+p.fs > 0) s = s.replace(/font-size:[\d.]+px/, `font-size:${Math.round(+p.fs * 7.5) / 10}pt`); return `<font style="${s}">${esc(t)}</font>`; }).join(''); return id; }));
    let html = oH.call(this, M2, F); for (const id in rich) html = html.split(esc(id)).join(rich[id]); return html; };
  const oHP = agfHtmlParse; agfHtmlParse = function (html) { const X = oHP.apply(this, arguments); try { if (X) agmHtmlRuns(html, X); } catch (e) { console.warn('agm html', e); } return X; };
  // eksport do Excela (arkusze z widoku): przebiegi tekstu + ukryte wiersze
  const oXV = xlSheetFromView; xlSheetFromView = function (wb, sh) { const ws = oXV.apply(this, arguments); try { if (ws) agmXlFromView(ws, sh); } catch (e) { console.warn('agm xl', e); } return ws; };
})();
function agmHtmlRuns(html, X) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html'); const tbl = doc.querySelector('table'); if (!tbl) return;
  const cls = {}; for (const st of doc.querySelectorAll('style')) { const txt = st.textContent.replace(/<!--|-->/g, ''); for (const m of txt.matchAll(/([^{}]+)\{([^}]*)\}/g)) for (const sel of m[1].split(',')) { const mm = /^\s*(?:\w+)?\.([\w-]+)\s*$/i.exec(sel); if (mm) cls[mm[1]] = (cls[mm[1]] || '') + ';' + m[2]; } }
  const decl = s => { const o = {}; for (const part of String(s || '').split(';')) { const i = part.indexOf(':'); if (i < 0) continue; o[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim().replace(/\s*!important$/, ''); } return o; };
  const col = v => { v = String(v || '').trim().toLowerCase(); if (!v || /^(windowtext|auto|inherit|initial|transparent)$/.test(v)) return null; const m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(v); if (m) return '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join(''); return agmOkC(v) ? v : null; };
  const propsOf = (el, own) => { const d = {}; for (const c of (el.getAttribute('class') || '').split(/\s+/)) if (cls[c]) Object.assign(d, decl(cls[c])); Object.assign(d, decl(el.getAttribute('style'))); const p = {}; const tg = el.tagName;
    if (!own) { if (tg === 'B' || tg === 'STRONG') p.b = 1; if (tg === 'I' || tg === 'EM') p.i = 1; if (tg === 'U') p.u = 1; if (tg === 'S' || tg === 'STRIKE' || tg === 'DEL') p.s = 1; if (tg === 'FONT' && el.getAttribute('color')) { const c = col(el.getAttribute('color')); if (c) p.fc = c; } }
    const fw = d['font-weight']; if (fw) p.b = /^(bold|bolder|[6-9]00)$/.test(fw) ? 1 : 0; if (d['font-style']) p.i = /italic|oblique/.test(d['font-style']) ? 1 : 0;
    const tdc = d['text-decoration'] || d['text-decoration-line']; if (tdc) { p.u = /underline/.test(tdc) ? 1 : 0; p.s = /line-through/.test(tdc) ? 1 : 0; } if (/single|double/.test(d['text-underline-style'] || '')) p.u = 1;
    if (d.color) { const c = col(d.color); if (c) p.fc = c; } const fs = /^([\d.]+)\s*(pt|px)?$/.exec(d['font-size'] || ''); if (fs) { const px = fs[2] === 'px' ? +fs[1] : +fs[1] * 4 / 3; /* 10.13: bez rozmiaru z Excela */ }
    return p; };
  const V = []; [...tbl.rows].forEach((tr, i) => { const a = V[i] = V[i] || []; let j = 0; for (const td of tr.cells) { while (a[j] !== undefined) j++; const cs = Math.max(1, +td.colSpan || 1), rs = Math.max(1, +td.rowSpan || 1);
    for (let y = 0; y < rs; y++) for (let x = 0; x < cs; x++) { const A = V[i + y] = V[i + y] || []; A[j + x] = 1; }
    const own = propsOf(td, true); const raw = []; const walk = (n, p) => { for (const x of n.childNodes) { if (x.nodeType === 3) for (const chr of x.nodeValue) raw.push([chr === ' ' ? ' ' : chr, p]); else if (x.nodeType === 1) { if (x.tagName === 'BR') { raw.push(['\n', p]); continue; } const q = { ...(p || {}), ...propsOf(x, false) }; walk(x, Object.keys(q).length ? q : null); } } }; walk(td, null);
    // ta sama normalizacja co w odczycie tekstu: biały znak z \n → spacja, obcięcie końców
    const out = []; for (let k = 0; k < raw.length; k++) { if (/\s/.test(raw[k][0])) { let e = k; let nl = false; while (e < raw.length && /\s/.test(raw[e][0])) { if (raw[e][0] === '\n') nl = true; e++; } if (nl) { out.push([' ', raw[k][1]]); k = e - 1; continue; } } out.push(raw[k]); }
    while (out.length && /\s/.test(out[0][0])) out.shift(); while (out.length && /\s/.test(out[out.length - 1][0])) out.pop();
    const T = out.map(x => x[0]).join(''); const t = X.v[i] && X.v[i][j]; if (T && t === T) { const ch = out.map(x => { const p = x[1]; if (!p) return null; const q = {}; for (const k of AGM_P) if (p[k] != null && JSON.stringify(p[k]) !== JSON.stringify(own[k] ?? (k === 'b' || k === 'i' || k === 'u' || k === 's' ? 0 : undefined))) q[k] = p[k]; return Object.keys(q).length ? q : null; });
      const js = new Set(ch.map(agmJ)); if (js.size > 1) { const runs = agmRuns(ch); const f = { ...((X.f[i] && X.f[i][j]) || {}) }; for (const k of AGM_P) { delete f[k]; if (own[k] != null && own[k] !== 0) f[k] = own[k]; } if (own.b === 0 && f.b == null) { } f.rt = { [T]: runs }; X.f[i] = X.f[i] || []; X.f[i][j] = f; } }
    j += cs; } });
}
function agmArgb(c) { c = String(c || '').trim(); let m = /^#([0-9a-f]{3})$/i.exec(c); if (m) return 'FF' + m[1].split('').map(x => x + x).join('').toUpperCase(); m = /^#([0-9a-f]{6})$/i.exec(c); if (m) return 'FF' + m[1].toUpperCase();
  try { const d = document.createElement('i'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); const q = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(v); if (q) return 'FF' + [q[1], q[2], q[3]].map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase(); } catch (e) { } return null; }
function agmXlRunsFont(p, baseFont, sizeOf) { const f = { ...(baseFont || {}) }; if (p.b != null) f.bold = !!p.b; if (p.i != null) f.italic = !!p.i; if (p.u != null) f.underline = !!p.u; if (p.s != null) f.strike = !!p.s; if (p.fc) { const a = agmArgb(p.fc); if (a) f.color = { argb: a }; } if (+p.fs > 0) f.size = sizeOf(+p.fs); return f; }
function agmXlRich(cell, T, runs, sizeOf) { cell.value = { richText: agmSegs(T, agmChars(T, runs)).map(([t, p]) => ({ text: t, font: p ? agmXlRunsFont(p, cell.font, sizeOf) : { ...(cell.font || {}) } })) }; }
// Praca (io.js): wywoływane dla każdej komórki z kluczem formatu
function agmXlCell(c, key, f) {
  try { const m = /^g\|([^|]+)\|(.+)\|[^|]+$/.exec(key); if (m && agmHid('g|' + m[1]).has(m[2])) c.worksheet.getRow(c.row).hidden = true; } catch (e) { }
  try { const v = c.value; const T = v == null ? '' : typeof v === 'object' ? null : String(v); const runs = T != null && agmRunsOf(f, T); if (runs) agmXlRich(c, T, runs, px => f && f.fs ? px : Math.round(px * 0.75 * 2) / 2); } catch (e) { }
}
function agmXlFromView(ws, sh) {
  const tbl = sh.wrap && sh.wrap.querySelector('table.grid'); if (!tbl) return;
  [...tbl.querySelectorAll('tbody tr')].forEach((tr, ri) => { const r = ri + 3; if (tr.style.display === 'none') ws.getRow(r).hidden = true;
    let cx = 0; for (const td of tr.cells) { const ci = cx; cx += td.colSpan || 1; const A = td._agm; if (!A) continue; const cell = ws.getCell(r, ci + 1); const v = cell.value; if (v == null || typeof v === 'object' || String(v) !== A.T) continue;
      const tcs = getComputedStyle(td); const px = (parseFloat(tcs.fontSize) || 14) / (parseFloat(tcs.getPropertyValue('--gfs')) || 1); /* 10.81: ustawiony rozmiar, nie ekranowy (jak agmRtHtml) */ const pt = (cell.font && cell.font.size) || 11; agmXlRich(cell, A.T, A.runs, q => Math.round(pt * q / px * 2) / 2); } });
}

/* ---------------- klawiatura ---------------- */
addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.classList || !t.classList.contains('editor')) return; const c = agmEdCtx(); if (!c) return;
  const R = t._agmR; const ctrl = (e.ctrlKey || e.metaKey) && !(typeof agfAltGr === 'function' ? agfAltGr(e) : (e.ctrlKey && e.altKey));
  const go = f => { e.preventDefault(); e.stopImmediatePropagation(); f(); };
  if (ctrl && !e.altKey) {
    if (e.code === 'KeyB' && !e.shiftKey) return go(() => agmEdApply(c, 'toggle', 'b'));
    if (e.code === 'KeyI' && !e.shiftKey) return go(() => agmEdApply(c, 'toggle', 'i'));
    if (e.code === 'KeyU' && !e.shiftKey) return go(() => agmEdApply(c, 'toggle', 'u'));
    if (e.code === 'Digit5' && !e.shiftKey) return go(() => agmEdApply(c, 'toggle', 's'));
    if (e.shiftKey && (e.code === 'Period' || e.key === '>')) return go(() => agmEdApply(c, 'size', 1));
    if (e.shiftKey && (e.code === 'Comma' || e.key === '<')) return go(() => agmEdApply(c, 'size', -1));
  }
  if (!R) return; // dalej tylko pole z formatowaniem
  if (e.key === 'Enter' && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) return go(() => R.insert('\n'));
  if (/^(Arrow|Home|End|Page)/.test(e.key)) R.pend = null;
  // pozostałe klawisze – do dotychczasowej obsługi pola edycji (Enter, Tab, Esc, strzałki, podpowiedzi…)
  const k = new KeyboardEvent('keydown', { key: e.key, code: e.code, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey, repeat: e.repeat, bubbles: true, cancelable: true });
  e.stopImmediatePropagation(); R.el.dispatchEvent(k); if (k.defaultPrevented) e.preventDefault();
}, true);
document.addEventListener('selectionchange', () => { const a = document.activeElement; if (a && a._agmR) a._agmR.lastSel = a._agmR.sel(); });
// klik na wstążce / palecie kolorów w trakcie edycji – pole edycji zostaje (jak w Excelu)
document.addEventListener('mousedown', e => { const c = agmEdCtx(); if (!c) return; const t = e.target; if (!t || !t.closest || !t.closest('#fmtBar, .fmtpal, .fszlist, .xcdlg')) return; /* 10.74: lista rozmiarów i okno „Kolory” też nie zamykają edycji fragmentu */
  if (t.closest('select, input, label, option')) { const R = agmRich(c); if (R) AGM.keep = Date.now() + 20000; return; } e.preventDefault(); }, true);
// Ctrl+9 / Ctrl+Shift+9 – ukryj / odkryj wiersze
addEventListener('keydown', e => {
  if (e.code !== 'Digit9' || !(e.ctrlKey || e.metaKey) || e.altKey) return; if (!S || S.view !== 'grid' || uiModalOpen() || !XA.ok() || agmEdCtx()) return;
  const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
  e.preventDefault(); e.stopImmediatePropagation(); agmHideRows(!e.shiftKey);
}, true);
// strzałki / Enter / PgUp / PgDn omijają ukryte wiersze
addEventListener('keydown', e => { if (!/^(ArrowUp|ArrowDown|PageUp|PageDown|Enter|Home|End|Tab)$/.test(e.key)) return; if (!S || S.view !== 'grid' || typeof XA === 'undefined' || !XA.ok()) return; const tab = agmTabK(); if (!tab || !agmHid(tab).size) return; const r0 = XA.cur().r; setTimeout(() => agmSkip(r0), 0); }, true);

document.head.append(h('style', {}, `
.editor.agmrte{white-space:pre;overflow:hidden;cursor:text;text-align:left;line-height:1.25;box-sizing:border-box}
/* 10.51 (20.12.2026, zgłoszenie IMG_7999/IMG_8010): BEZ podwójnej zielonej kreski przy ukrytych wierszach – użytkownik nie chce jej widzieć. Ukryte wiersze dalej są ukryte (dane bez zmian); odkrywanie: prawy przycisk → Odkryj wszystkie wiersze / Ctrl+Shift+9. */


`));

/* ---------------- Samouczek ---------------- */
TUT.splice(Math.max(0, TUT.findIndex(t => t.g === 'Nowości')), 0,
  { g: 'Nowości', t: 'Pogrubienie lub kolor tylko części tekstu w komórce', ic: '🅱', kw: 'fragment tekstu część komórki pogrubienie kolor czcionki kursywa podkreślenie przekreślenie rozmiar f2 dwuklik zaznacz litery ctrl b ctrl i ctrl u ctrl 5 rich text',
    s: ['Kliknij dwa razy komórkę (albo naciśnij <b>F2</b>) – zaczynasz pisać w komórce.', 'Zaznacz myszą lub <b>Shift+strzałkami</b> tylko część tekstu, np. „PK” w „1482-PK”.', 'Naciśnij <b>Ctrl+B</b> (pogrubienie), <b>Ctrl+I</b> (kursywa), <b>Ctrl+U</b> (podkreślenie), <b>Ctrl+5</b> (przekreślenie) albo kliknij na wstążce <b>B</b>, <b>I</b>, <b>U</b>, <b>kolor czcionki</b> lub rozmiar. Zmieni się tylko zaznaczony fragment.', 'Naciśnij <b>Enter</b>. Formatowanie zostaje zapisane, kopiuje się (Ctrl+C / Ctrl+V, także do Excela), drukuje i trafia do pliku Excela. Gdy nie edytujesz – B, I, U i kolory działają na całą komórkę, jak dawniej.', 'Od 10.49 pole <b>rozmiaru czcionki</b> na wstążce pokazuje rozmiar zaznaczonego fragmentu (np. „PK” po A+ → od razu nowa liczba), a A+ / A− działa dobrze przy każdym zoomie.'] },
  { g: 'Nowości', t: 'Ukrywanie wierszy (Ctrl+9) – jak w Excelu', ic: '🙈', kw: 'ukryj wiersze odkryj wiersze odkryj wszystkie wiersze ctrl 9 ctrl shift 9 podwójna linia schowaj wiersz wydruk',
    s: ['Zaznacz wiersz lub kilka wierszy (wystarczy jedna komórka w każdym) i naciśnij <b>Ctrl+9</b> – albo kliknij prawym przyciskiem i wybierz <b>Ukryj wiersze</b>.', 'W miejscu ukrytych wierszy widać <b>podwójną zieloną linię</b>. Dane nie znikają – liczą się w sumach i formułach, tylko nie są pokazane ani drukowane.', 'Aby pokazać je z powrotem: zaznacz komórki nad i pod podwójną linią i naciśnij <b>Ctrl+Shift+9</b> albo prawy przycisk → <b>Odkryj wiersze</b> / <b>Odkryj wszystkie wiersze</b>. Jeśli przeglądarka zajmuje Ctrl+9 – użyj prawego przycisku myszy.'] });
/* 10.49 MECHANIZM (20.12.2026, dyspozytor): pole ROZMIARU czcionki na wstążce pokazuje rozmiar ZAZNACZONEGO FRAGMENTU tekstu w trakcie edycji
   (np. samo „PK” powiększone A+ → w polu od razu nowy rozmiar), jak w Excelu. Różne rozmiary w zaznaczeniu → pole puste (jak Excel).
   Odświeżane po A+ / A− / wyborze rozmiaru i przy każdej zmianie zaznaczenia w edytowanej komórce. Nie usuwać. */
function agmFsOfSel() {
  const el = document.activeElement; const R = el && el._agmR; if (!R || !R.ch) return null;
  const [a, b] = R.sel(); const bs = R.base && R.base.fs != null ? +R.base.fs : null; const v = x => x && x.fs != null ? +x.fs : bs;
  if (a === b) return v({ ...(R.ch[a - 1] || {}), ...(R.pend || {}) });
  const set = new Set(); for (let i = a; i < b; i++) set.add(v(R.ch[i])); return set.size === 1 ? [...set][0] : '';
}
(function () {
  const oS = fmtSync; fmtSync = function () { const r = oS.apply(this, arguments); try { if (agmEdCtx() && FMT.ui && FMT.ui.fs) { const fs = agmFsOfSel(); if (fs !== null && fs !== undefined) { const s = fs === '' ? '' : String(Math.round(+fs * 10) / 10); if (document.activeElement !== FMT.ui.fs) FMT.ui.fs.value = s; } } } catch (e) { } return r; }; window.fmtSync = fmtSync;
  const oA = agmEdApply; agmEdApply = function () { const r = oA.apply(this, arguments); try { fmtSync(); } catch (e) { } return r; };
  let t = 0; document.addEventListener('selectionchange', () => { const a = document.activeElement; if (!a || !a._agmR) return; cancelAnimationFrame(t); t = requestAnimationFrame(() => { try { fmtSync(); } catch (e) { } }); });
})();
