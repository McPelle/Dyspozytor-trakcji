/* ====================== ŻYWE FORMUŁY (jak w Excelu) ======================
   Jeden mechanizm dla każdej zakładki (Praca D/C i wszystkie arkusze – przez XA).
   W komórce zapisuje się WYNIK (reszta programu widzi zwykłą wartość), a formuła
   jest pamiętana obok w S.xfx[klucz komórki] = { f: '=…', v: 'ostatni wynik' }.
   Zmiana liczby → przeliczenie zależnych formuł; Ctrl+Z cofa wpis razem z przeliczeniem.
   Nadpisanie komórki zwykłą wartością (wpis, wklejenie, Delete) usuwa jej formułę. */
const XFM = { busy: 0, hl: [] };
const xfOn = () => S.xfx && typeof S.xfx === 'object' && Object.keys(S.xfx).length > 0;
const xfOff = () => typeof XA === 'undefined' || !XA.ok();
// wiersz w adresie: arkusze od 1, Praca od 4 (jak w polu nazwy)
const xfRowOff = () => XA.sh() ? 1 : 4;
const xfColIdx = s => { let n = 0; for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const xfAddr = (r, c) => colName(c) + (r + xfRowOff());
const xfNorm = s => String(s).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ł/g, 'L');
class XfErr extends Error { constructor(code) { super(code); this.code = code; } }

/* ---------- tokenizer + parser (składnia polskiego Excela: ; rozdziela argumenty, przecinek dziesiętny) ---------- */
function xfTok(src) {
  const T = []; let i = 0; const s = src;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '"') { let j = i + 1, t = ''; while (j < s.length) { if (s[j] === '"') { if (s[j + 1] === '"') { t += '"'; j += 2; continue; } break; } t += s[j++]; } if (j >= s.length) throw new XfErr('#ARG!'); T.push({ t: 'str', v: t }); i = j + 1; continue; }
    let shn = null; { const q = /^(?:'((?:[^']|'')+)'|([A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż_][A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż_0-9.+]*))!/.exec(s.slice(i)); if (q) { shn = (q[1] != null ? q[1].replace(/''/g, "'") : q[2]); i += q[0].length; } }
    if (shn != null) { const q = /^\$?([A-Za-z]{1,3})\$?(\d{1,6})(?::\$?([A-Za-z]{1,3})\$?(\d{1,6}))?/.exec(s.slice(i)); if (!q) throw new XfErr('#ADR!'); const a = { r: +q[2], c: xfColIdx(q[1].toUpperCase()) }; T.push(q[3] ? { t: 'rng', a, b: { r: +q[4], c: xfColIdx(q[3].toUpperCase()) }, sh: shn } : { t: 'ref', a, sh: shn }); i += q[0].length; continue; }
    let m = /^\$?([A-Za-z]{1,3})\$?(\d{1,6})(?::\$?([A-Za-z]{1,3})\$?(\d{1,6}))?(?![A-Za-z0-9_.(])/.exec(s.slice(i));
    if (m) { const a = { r: +m[2], c: xfColIdx(m[1].toUpperCase()) }; T.push(m[3] ? { t: 'rng', a, b: { r: +m[4], c: xfColIdx(m[3].toUpperCase()) } } : { t: 'ref', a }); i += m[0].length; continue; }
    m = /^\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?/.exec(s.slice(i));
    if (m) { T.push({ t: 'num', v: +m[0].replace(',', '.') }); i += m[0].length; continue; }
    m = /^[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż_][A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż_0-9.]*/.exec(s.slice(i));
    if (m) { T.push({ t: 'name', v: m[0] }); i += m[0].length; continue; }
    const two = s.slice(i, i + 2); if (two === '<=' || two === '>=' || two === '<>') { T.push({ t: 'op', v: two }); i += 2; continue; }
    if ('+-*/^&=<>%(),;'.includes(ch)) { T.push({ t: ch === '(' || ch === ')' || ch === ';' || ch === ',' ? ch : 'op', v: ch }); i++; continue; }
    throw new XfErr('#ARG!');
  }
  return T;
}
function xfParse(src) {
  const T = xfTok(src); let p = 0;
  const peek = () => T[p], eat = (t, v) => { const k = T[p]; if (k && k.t === t && (v == null || k.v === v)) { p++; return k; } return null; };
  const need = (t, v) => { const k = eat(t, v); if (!k) throw new XfErr('#ARG!'); return k; };
  const cmp = () => { let a = add(); for (;;) { const k = peek(); if (k && k.t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(k.v)) { p++; a = { k: 'bin', o: k.v, a, b: add() }; } else return a; } };
  const add = () => { let a = mul(); for (;;) { const k = peek(); if (k && k.t === 'op' && (k.v === '+' || k.v === '-' || k.v === '&')) { p++; a = { k: 'bin', o: k.v, a, b: mul() }; } else return a; } };
  const mul = () => { let a = una(); for (;;) { const k = peek(); if (k && k.t === 'op' && (k.v === '*' || k.v === '/')) { p++; a = { k: 'bin', o: k.v, a, b: una() }; } else return a; } };
  const una = () => { const k = peek(); if (k && k.t === 'op' && (k.v === '-' || k.v === '+')) { p++; const x = una(); return k.v === '-' ? { k: 'neg', a: x } : x; } return pow(); };
  const pow = () => { let a = pct(); while (eat('op', '^')) a = { k: 'bin', o: '^', a, b: pct() }; return a; };
  const pct = () => { let a = prim(); while (eat('op', '%')) a = { k: 'bin', o: '/', a, b: { k: 'num', v: 100 } }; return a; };
  const prim = () => {
    const k = T[p++]; if (!k) throw new XfErr('#ARG!');
    if (k.t === 'num') return { k: 'num', v: k.v };
    if (k.t === 'str') return { k: 'str', v: k.v };
    if (k.t === 'ref') return { k: 'ref', a: k.a, sh: k.sh };
    if (k.t === 'rng') return { k: 'rng', a: k.a, b: k.b, sh: k.sh };
    if (k.t === '(') { const e = cmp(); need(')'); return e; }
    if (k.t === 'name') {
      const n = xfNorm(k.v);
      if (n === 'PRAWDA' || n === 'TRUE') { if (eat('(')) need(')'); /* 10.111: PRAWDA bez nawiasów nie zjada „)” funkcji */ return { k: 'num', v: 1, b: true }; }
      if (n === 'FALSZ' || n === 'FALSE') { if (eat('(')) need(')'); /* 10.111: PRAWDA bez nawiasów nie zjada „)” funkcji */ return { k: 'num', v: 0, b: true }; }
      need('('); const args = [];
      if (!eat(')')) { for (;;) { const nx = peek(); args.push(nx && (nx.t === ';' || nx.t === ',' || nx.t === ')') ? { k: 'str', v: '' } : cmp()); if (eat(';') || eat(',')) continue; need(')'); break; } }
      if (!XF_FN[n]) throw new XfErr('#NAZWA?');
      return { k: 'fn', n, args };
    }
    throw new XfErr('#ARG!');
  };
  const e = cmp(); if (p < T.length) throw new XfErr('#ARG!'); return e;
}

/* ---------- wartości ---------- */
const xfNum = v => { if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; const t = String(v ?? '').replace(/[\s ]|km|zł/gi, '').replace(',', '.'); if (t === '') return 0; if (isNaN(+t)) throw new XfErr('#ARG!'); return +t; };
const xfIsNum = v => typeof v === 'number' || (String(v ?? '').trim() !== '' && xrNum(v) != null);
const xfFlat = (args, ctx) => { const out = []; for (const a of args) { if (a.k === 'rng' || a.k === 'ref') out.push(...xfCells(a, ctx).map(x => ({ v: x, cell: true }))); else out.push({ v: xfEval(a, ctx), cell: false }); } return out; };
const xfNums = (args, ctx) => xfFlat(args, ctx).filter(x => x.cell ? xfIsNum(x.v) : true).map(x => x.cell ? xrNum(x.v) : xfNum(x.v));
function xfCrit(c) { const m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(String(c)); const op = m[1] || '=', rhs = m[2]; const rn = xrNum(rhs);
  return v => { const vn = xrNum(v); if (rn != null && vn != null) { return { '=': vn === rn, '<>': vn !== rn, '<': vn < rn, '>': vn > rn, '<=': vn <= rn, '>=': vn >= rn }[op]; }
    const a = String(v ?? '').trim().toLowerCase(), b = rhs.trim().toLowerCase(); const re = /[*?]/.test(b) ? new RegExp('^' + b.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null;
    const eq = re ? re.test(a) : a === b; return op === '<>' ? !eq : op === '=' ? eq : false; }; }
const xfRound = (x, d, f) => { const k = Math.pow(10, d); return f(x * k) / k; };
const XF_FN = {
  SUMA: (a, c) => xfNums(a, c).reduce((s, x) => s + x, 0),
  SREDNIA: (a, c) => { const L = xfNums(a, c); if (!L.length) throw new XfErr('#DZIEL/0!'); return L.reduce((s, x) => s + x, 0) / L.length; },
  MIN: (a, c) => { const L = xfNums(a, c); return L.length ? Math.min(...L) : 0; },
  MAX: (a, c) => { const L = xfNums(a, c); return L.length ? Math.max(...L) : 0; },
  'ILE.LICZB': (a, c) => xfNums(a, c).length,
  'ILE.NIEPUSTYCH': (a, c) => xfFlat(a, c).filter(x => String(x.v ?? '').trim() !== '').length,
  'LICZ.PUSTE': (a, c) => xfFlat(a, c).filter(x => String(x.v ?? '').trim() === '').length,
  JEZELI: (a, c) => { const t = xfTruth(xfEval(a[0], c)); return t ? (a[1] ? xfEval(a[1], c) : true) : (a[2] ? xfEval(a[2], c) : false); },
  ORAZ: (a, c) => xfFlat(a, c).every(x => xfTruth(x.v)),
  LUB: (a, c) => xfFlat(a, c).some(x => xfTruth(x.v)),
  NIE: (a, c) => !xfTruth(xfEval(a[0], c)),
  ZAOKR: (a, c) => xfRound(xfNum(xfEval(a[0], c)), a[1] ? xfNum(xfEval(a[1], c)) : 0, x => Math.sign(x) * Math.round(Math.abs(x))),
  'ZAOKR.GORA': (a, c) => xfRound(xfNum(xfEval(a[0], c)), a[1] ? xfNum(xfEval(a[1], c)) : 0, x => Math.sign(x) * Math.ceil(Math.abs(x))),
  'ZAOKR.DOL': (a, c) => xfRound(xfNum(xfEval(a[0], c)), a[1] ? xfNum(xfEval(a[1], c)) : 0, x => Math.sign(x) * Math.floor(Math.abs(x))),
  'MODUL.LICZBY': (a, c) => Math.abs(xfNum(xfEval(a[0], c))),
  'SUMA.JEZELI': (a, c) => { const R = xfCells(a[0], c), S2 = a[2] ? xfCells(a[2], c) : R, f = xfCrit(xfEval(a[1], c)); let s = 0; R.forEach((v, i) => { if (f(v) && xfIsNum(S2[i])) s += xrNum(S2[i]); }); return s; },
  'LICZ.JEZELI': (a, c) => { const f = xfCrit(xfEval(a[1], c)); return xfCells(a[0], c).filter(v => f(v)).length; },
  'SREDNIA.JEZELI': (a, c) => { const R = xfCells(a[0], c), S2 = a[2] ? xfCells(a[2], c) : R, f = xfCrit(xfEval(a[1], c)); const L = []; R.forEach((v, i) => { if (f(v) && xfIsNum(S2[i])) L.push(xrNum(S2[i])); }); if (!L.length) throw new XfErr('#DZIEL/0!'); return L.reduce((s, x) => s + x, 0) / L.length; },
  'ZLACZ.TEKSTY': (a, c) => xfFlat(a, c).map(x => xfStr(x.v)).join(''),
  DZIS: () => plDate(xfToday ? xfToday() : new Date().toISOString().slice(0, 10)),
  'CZY.PUSTA': (a, c) => String(xfEval(a[0], c) ?? '').trim() === '',
  'JEZELI.BLAD': (a, c) => { try { return xfEval(a[0], c); } catch (e) { if (e instanceof XfErr && e.code !== '#CYKL!') return a[1] ? xfEval(a[1], c) : ''; throw e; } },
};
// nazwy angielskie i bez polskich znaków
Object.assign(XF_FN, { SUM: XF_FN.SUMA, AVERAGE: XF_FN.SREDNIA, COUNT: XF_FN['ILE.LICZB'], COUNTA: XF_FN['ILE.NIEPUSTYCH'], COUNTBLANK: XF_FN['LICZ.PUSTE'], IF: XF_FN.JEZELI, AND: XF_FN.ORAZ, OR: XF_FN.LUB, NOT: XF_FN.NIE, ROUND: XF_FN.ZAOKR, ROUNDUP: XF_FN['ZAOKR.GORA'], ROUNDDOWN: XF_FN['ZAOKR.DOL'], ABS: XF_FN['MODUL.LICZBY'], SUMIF: XF_FN['SUMA.JEZELI'], COUNTIF: XF_FN['LICZ.JEZELI'], AVERAGEIF: XF_FN['SREDNIA.JEZELI'], CONCAT: XF_FN['ZLACZ.TEKSTY'], CONCATENATE: XF_FN['ZLACZ.TEKSTY'], TODAY: XF_FN.DZIS, ISBLANK: XF_FN['CZY.PUSTA'], IFERROR: XF_FN['JEZELI.BLAD'] });
function xfToday() { try { return typeof isoDate === 'function' ? isoDate(new Date()) : new Date().toISOString().slice(0, 10); } catch (e) { return new Date().toISOString().slice(0, 10); } }
const xfTruth = v => typeof v === 'boolean' ? v : typeof v === 'number' ? v !== 0 : /^(prawda|true)$/i.test(String(v).trim()) ? true : xrNum(v) != null ? xrNum(v) !== 0 : String(v ?? '').trim() !== '' && !/^(fałsz|falsz|false)$/i.test(String(v).trim());
const xfStr = v => typeof v === 'boolean' ? (v ? 'PRAWDA' : 'FAŁSZ') : typeof v === 'number' ? xfFmtNum(v) : String(v ?? '');
const xfFmtNum = x => { if (!isFinite(x)) throw new XfErr('#DZIEL/0!'); const r = Math.round(x * 1e10) / 1e10; return String(r).replace('.', ','); };

/* ---------- obliczanie ---------- */
// ctx: { pos: Map 'r,c' -> klucz formuły, memo: Map, stack: Set }
/* ---------- odwołania do innej zakładki: ='PARAMETRY TABORU'!B2 ---------- */
// wartości innych zakładek – zapamiętany widok (odświeżany przy każdym otwarciu / zmianie tamtej zakładki), tylko lokalnie
const xfNmK = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toUpperCase().replace(/\s+/g, ' ').trim();
let XF_SNAP = null; const xfSnapAll = () => { if (!XF_SNAP) { try { XF_SNAP = JSON.parse(localStorage.getItem('dt_xfsnap') || '{}') || {}; } catch (e) { XF_SNAP = {}; } } return XF_SNAP; };
function xfSnapNamesWanted() { const w = new Set(); for (const o of Object.values(S.xfx || {})) { const f = o && o.f; if (!f || f.indexOf('!') < 0) continue; try { (function walk(n) { if (!n) return; if (n.sh != null) w.add(xfNmK(n.sh)); ['a', 'b'].forEach(x => n[x] && typeof n[x] === 'object' && n[x].k && walk(n[x])); (n.args || []).forEach(walk); })(xfParse(f.slice(1))); } catch (e) { } } return w; }
function xfCurNames() { const sh = XA.sh(); const L = sh ? [sh.cfg.name, sh.cfg.fmtName, sh.cfg.title && typeof sh.cfg.title === 'string' ? sh.cfg.title : null] : [(curPraca() || {}).name, (curPraca() || {}).id]; try { const ck = typeof curTabKey === 'function' ? curTabKey() : S.tab; const t = (typeof sheetTabsAll === 'function' ? sheetTabsAll() : []).find(t => t.key === ck); if (t) L.push(t.t); } catch (e) { } return [...new Set(L.filter(x => typeof x === 'string' && x).map(xfNmK))]; }
function xfSnapTake() {
  const want = xfSnapNamesWanted(); if (!want.size) return; const names = xfCurNames().filter(n => want.has(n)); if (!names.length) return;
  const nR = XA.nR(), nC = XA.nC(), m = []; for (let r = 0; r < nR; r++) { const a = []; for (let c = 0; c < nC; c++) a.push(XA.txt(r, c)); m.push(a); }
  const all = xfSnapAll(), rec = { off: xfRowOff(), m, t: Date.now() }; for (const n of names) all[n] = rec; try { localStorage.setItem('dt_xfsnap', JSON.stringify(all)); } catch (e) { }
}
// brak zapamiętanych wartości zakładki źródłowej – na moment ją otwórz i wróć (raz na nazwę)
let XF_SNAP_TRY = new Set(), XF_SNAP_BUSY = false;
function xfSnapFill() {
  if (XF_SNAP_BUSY || typeof openTab !== 'function' || typeof curTabKey !== 'function') return; const all = xfSnapAll();
  const miss = [...xfSnapNamesWanted()].filter(n => !all[n] && !XF_SNAP_TRY.has(n)); if (!miss.length) return;
  const tabs = sheetTabsAll(), back = curTabKey(), cur = XA.cur ? XA.cur() : null; let done = 0;
  XF_SNAP_BUSY = true; try { for (const n of miss) { XF_SNAP_TRY.add(n); const t = tabs.find(t => xfNmK(t.t) === n); if (t && t.key !== back) { openTab(t.key); done++; } } if (done) { openTab(back); if (cur) try { XA.select(cur.r, cur.c); } catch (e) { } } } finally { XF_SNAP_BUSY = false; }
  if (done) setTimeout(() => { try { xfRecalc(true); } catch (e) { } }, 0);
}
// po otwarciu zakładki z odwołaniami do innych zakładek – przelicz (raz, bez pętli)
let XF_XR = false; function xfXRecalc() { if (XF_XR || XF_SNAP_BUSY || (S.settings && S.settings.xfManual)) return; const { at } = xfPos(); try { if (at.size && !XFM.busy && xfFixRefs(at)) { setTimeout(() => { try { XFM.busy++; try { xfRecalc(); } finally { XFM.busy--; } } catch (e) { } }, 0); return; } } catch (e) { } if (![...at.keys()].some(k => (S.xfx[k].f || '').indexOf('!') >= 0)) return; XF_XR = true; setTimeout(() => { try { XFM.busy++; try { xfRecalc(); } finally { XFM.busy--; } } catch (e) { } XF_XR = false; }, 0); }
function xfSnapCells(node) {
  const rec = xfSnapAll()[xfNmK(node.sh)];
  if (!rec) { if (!XF_SNAP_TRY.has(xfNmK(node.sh))) setTimeout(xfSnapFill, 0); if (xfCurNames().includes(xfNmK(node.sh))) { node = { ...node, sh: null }; return xfCells(node, { pos: new Map(), memo: new Map(), stack: new Set() }); } throw new XfErr('#ADR!'); }
  const a = node.a, b = node.k === 'rng' ? node.b : node.a, r0 = Math.min(a.r, b.r) - rec.off, r1 = Math.max(a.r, b.r) - rec.off, c0 = Math.min(a.c, b.c), c1 = Math.max(a.c, b.c);
  if (r0 < 0 || c0 < 0) throw new XfErr('#ADR!'); const out = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push(((rec.m[r] || [])[c]) ?? '');
  return out;
}
function xfCellVal(r, c, ctx) {
  const k = ctx.pos.get(r + ',' + c);
  if (k && S.xfx[k]) return xfCalcKey(k, r, c, ctx);
  return XA.txt(r, c);
}
function xfCells(node, ctx) {
  if (node.sh != null && (node.k === 'ref' || node.k === 'rng')) return xfSnapCells(node);
  if (node.k === 'ref') { const r = node.a.r - xfRowOff(); if (r < 0 || node.a.c < 0) throw new XfErr('#ADR!'); return [xfCellVal(r, node.a.c, ctx)]; }
  if (node.k !== 'rng') return [xfEval(node, ctx)];
  const o = xfRowOff(); const r0 = Math.min(node.a.r, node.b.r) - o, r1 = Math.max(node.a.r, node.b.r) - o, c0 = Math.min(node.a.c, node.b.c), c1 = Math.max(node.a.c, node.b.c);
  if (r0 < 0 || c0 < 0) throw new XfErr('#ADR!');
  const nR = XA.nR(), nC = XA.nC(); const out = [];
  for (let r = r0; r <= Math.min(r1, nR - 1); r++) for (let c = c0; c <= Math.min(c1, nC - 1); c++) { const row = XA.row(r); if (row && (row._new)) continue; out.push(xfCellVal(r, c, ctx)); }
  return out;
}
function xfEval(n, ctx) {
  switch (n.k) {
    case 'num': return n.b ? !!n.v : n.v;
    case 'str': return n.v;
    case 'ref': { const v = xfCells(n, ctx)[0]; return xfIsNum(v) ? xrNum(v) : v; }
    case 'rng': { const L = xfCells(n, ctx); if (L.length === 1) return xfIsNum(L[0]) ? xrNum(L[0]) : L[0]; throw new XfErr('#ARG!'); }
    case 'neg': return -xfNum(xfEval(n.a, ctx));
    case 'fn': return XF_FN[n.n](n.args, ctx);
    case 'bin': {
      const a = xfEval(n.a, ctx), b = xfEval(n.b, ctx);
      if (n.o === '&') return xfStr(a) + xfStr(b);
      if (['=', '<>', '<', '>', '<=', '>='].includes(n.o)) { const bothN = (typeof a === 'number' || xfIsNum(a)) && (typeof b === 'number' || xfIsNum(b)); const x = bothN ? xfNum(a) : xfStr(a).toLowerCase(), y = bothN ? xfNum(b) : xfStr(b).toLowerCase(); return { '=': x === y, '<>': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[n.o]; }
      const x = xfNum(a), y = xfNum(b);
      if (n.o === '+') return x + y; if (n.o === '-') return x - y; if (n.o === '*') return x * y;
      if (n.o === '/') { if (y === 0) throw new XfErr('#DZIEL/0!'); return x / y; }
      if (n.o === '^') return Math.pow(x, y);
    }
  }
  throw new XfErr('#ARG!');
}
function xfCalcKey(k, r, c, ctx) {
  if (ctx.memo.has(k)) return ctx.memo.get(k);
  if (ctx.stack.has(k)) throw new XfErr('#CYKL!');
  ctx.stack.add(k); let out;
  try { const v = xfEval(xfParse(S.xfx[k].f.slice(1)), ctx); out = xfStr(v); }
  catch (e) { if (e instanceof XfErr) { if (e.code === '#CYKL!' && ctx.stack.size > 1) { ctx.stack.delete(k); throw e; } out = e.code; } else out = '#ARG!'; }
  ctx.stack.delete(k); ctx.memo.set(k, out); return out;
}
// mapa położeń formuł w bieżącym arkuszu (klucz komórki jest stały przy sortowaniu)
function xfPos() {
  const pos = new Map(), at = new Map(); if (!xfOn() || xfOff()) return { pos, at };
  const pre = XA.sh() ? 's|' + (XA.sh().cfg.fmtName || XA.sh().cfg.name) + '|' : 'g|' + (curPraca() || {}).id + '|';
  if (!Object.keys(S.xfx).some(k => k.startsWith(pre))) return { pos, at };
  const nR = XA.nR(), nC = XA.nC();
  for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) { const k = XA.fkey(r, c); if (k && S.xfx[k]) { pos.set(r + ',' + c, k); at.set(k, [r, c]); } }
  return { pos, at };
}
const xfKeyAt = (r, c) => { if (!xfOn() || xfOff()) return null; const k = XA.fkey(r, c); return k && S.xfx[k] ? k : null; };

/* ---------- zapis jednej komórki (bez zmiany zaznaczenia) ---------- */
function xfPut(r, c, v) {
  const sh = XA.sh(), row = XA.row(r), col = XA.col(c); if (!row || !col) return;
  if (sh) { sh.set([{ row, col, v }], sh.cfg.name + ': przeliczenie formuły'); return; }
  if (row.sum || !row.r) return;
  const f = col.date ? 'd:' + col.date : col.k;
  applyChanges([{ u: row.r.uid, f, v: col.k === 'km' ? (parseFloat(String(v).replace(',', '.')) || 0) : (col.date ? String(v).toUpperCase() : v) }], 'Przeliczenie formuły');
}
// przelicz wszystkie formuły bieżącego arkusza; nadpisane ręcznie komórki tracą formułę
function xfRecalc(force) {
  try { xfSnapTake(); } catch (e) { } /* zakładka zmieniona – odśwież jej zapamiętane wartości dla odwołań z innych zakładek */
  if (!xfOn() || xfOff()) return 0;
  if (S.settings.xfManual && !force) return 0;
  const { pos, at } = xfPos(); if (!at.size) return 0;
  try { if (xfFixRefs(at)) { const q = xfPos(); pos.clear(); at.clear(); q.pos.forEach((v, k) => pos.set(k, v)); q.at.forEach((v, k) => at.set(k, v)); } } catch (e) { }
  // komórka zmieniona ręcznie (inna wartość niż ostatni wynik formuły) – formuła znika jak w Excelu
  for (const [k, [r, c]] of at) if (S.xfx[k] && S.xfx[k].v != null && XA.txt(r, c) !== S.xfx[k].v) { delete S.xfx[k]; pos.delete(r + ',' + c); at.delete(k); }
  const ctx = { pos, memo: new Map(), stack: new Set() }; let n = 0;
  XFM.busy++;
  try {
    for (const [k, [r, c]] of at) {
      const v = xfCalcKey(k, r, c, ctx);
      if (S.xfx[k].c !== v || (force && XA.txt(r, c) !== S.xfx[k].v)) { xfPut(r, c, v); n++; }
      if (S.xfx[k]) { S.xfx[k].c = v; S.xfx[k].v = XA.txt(r, c); }
    }
  } finally { XFM.busy--; }
  return n;
}

/* ---------- wstawione / usunięte wiersze: odwołania idą za wierszem (jak w Excelu) ----------
   Każda formuła pamięta, na którą komórkę (klucz wiersza+kolumny) wskazuje każdy adres.
   Gdy wiersze się przesuną (wstawienie, usunięcie, sortowanie) – adres w formule zmienia się sam;
   gdy wskazanego wiersza nie widać (filtr) albo go usunięto – adres zostaje bez zmian. Jeden mechanizm dla każdej zakładki. */
function xfMapRefs(f, fn) {
  let out = '', i = 0; const s = String(f);
  while (i < s.length) {
    if (s[i] === '"') { const j = s.indexOf('"', i + 1); const e = j < 0 ? s.length : j + 1; out += s.slice(i, e); i = e; continue; }
    if (s[i] === "'") { let j = i + 1; while (j < s.length && !(s[j] === "'" && s[j + 1] !== "'")) j += s[j] === "'" ? 2 : 1; const e = Math.min(s.length, j + 1); out += s.slice(i, e); i = e; continue; }
    const prev = i ? s[i - 1] : '';
    const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})(?![A-Za-z0-9_.(!])/.exec(s.slice(i));
    if (m && prev !== '!' && !/[A-Za-z0-9_.ĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(prev)) { out += fn(m); i += m[0].length; continue; }
    const w = /^[A-Za-z0-9_.ĄĆĘŁŃÓŚŹŻąćęłńóśźż!]+/.exec(s.slice(i)); if (w) { out += w[0]; i += w[0].length; continue; }
    out += s[i++];
  }
  return out;
}
const xfRefRC = m => [+m[4] - xfRowOff(), xfColIdx(m[2].toUpperCase())];
function xfFixRefs(at) {
  let where = null, changed = 0; const nR = XA.nR(), nC = XA.nC();
  const keyAt = (r, c) => (r >= 0 && c >= 0 && r < nR && c < nC) ? XA.fkey(r, c) : null;
  const find = fk => { if (!where) { where = new Map(); for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) { const k = XA.fkey(r, c); if (k) where.set(k, [r, c]); } } return where.get(fk); };
  for (const [k] of at) {
    const o = S.xfx[k]; if (!o || !o.f) continue;
    if (!o.rk || o.rkf !== o.f) { const rk = {}; xfMapRefs(o.f, m => { const [r, c] = xfRefRC(m); const fk = keyAt(r, c); if (fk) rk[m[2].toUpperCase() + m[4]] = fk; return m[0]; }); o.rk = rk; o.rkf = o.f; continue; }
    let dirty = false; const rk2 = {};
    const nf = xfMapRefs(o.f, m => { const id = m[2].toUpperCase() + m[4], fk = o.rk[id]; if (!fk) return m[0]; const [r, c] = xfRefRC(m);
      if (keyAt(r, c) === fk) { rk2[id] = fk; return m[0]; }
      const p = find(fk); if (!p) { rk2[id] = fk; return m[0]; } /* wiersz niewidoczny (filtr) albo usunięty – zostaw adres bez zmian */ dirty = true;
      const nid = colName(p[1]) + (p[0] + xfRowOff()); rk2[nid] = fk; return m[1] + colName(p[1]) + m[3] + (p[0] + xfRowOff()); });
    if (dirty) { o.f = nf; o.rk = rk2; o.rkf = nf; o.c = null; changed++; }
  }
  if (changed) try { toast(`Formuły: poprawiono adresy po przesunięciu wierszy (${changed})`, 'ok'); } catch (e) { }
  return changed;
}
/* ---------- grupowanie w jedno Ctrl+Z ---------- */
function xfRunOp(op, redo) {
  if (op.custom) { (redo ? op.redo : op.undo)(); return; }
  const p = S.prace.find(x => x.id === op.batch[0].p); if (!p) return;
  for (const b of (redo ? op.batch : [...op.batch].reverse())) { const val = redo ? b.v : b.old; if (b.f.startsWith('d:')) setCellRaw(p, b.u, b.f.slice(2), val); else { const fr = findRow(p, b.u); if (fr) { fr.r[b.f] = val; const fl = redo ? b.fl2 : b.fl; if (fl) { if (fl.c === undefined) delete fr.r.carry; else fr.r.carry = fl.c; if (fl.e === undefined) delete fr.r.edited; else fr.r.edited = { ...fl.e }; } } } }
  afterChange(op.batch);
}
function xfGroup(fn, label) {
  const n0 = undoStack.length, x0 = JSON.stringify(S.xfx || {}); let res;
  XFM.busy++; try { res = fn(); } finally { XFM.busy--; }
  try { xfRecalc(); } catch (e) { console.warn('xf', e); }
  const x1 = JSON.stringify(S.xfx || {}); const ops = undoStack.splice(n0);
  if (!ops.length && x0 === x1) return res;
  if (ops.length === 1 && x0 === x1) { undoStack.push(ops[0]); return res; }
  const put = j => { S.xfx = JSON.parse(j); };
  const tab = typeof curTabKey === 'function' ? curTabKey() : null;
  undoStack.push({ label: label || (ops[0] && ops[0].label) || 'formuła', custom: true, tab, view: S.view,
    undo: () => { for (const op of [...ops].reverse()) xfRunOp(op, false); put(x0); save(); XA.refresh(); },
    redo: () => { for (const op of ops) xfRunOp(op, true); put(x1); save(); XA.refresh(); } });
  redoStack.length = 0; save(); xfDecor();
  return res;
}
/* ---------- wpis formuły w komórkę ---------- */
const xfLooks = v => /^=\s*\S/.test(v) && !/^==/.test(v);
// zwraca wynik do wpisania (albo null, gdy to nie formuła)
// tylko poprawna formuła (albo nieznana nazwa funkcji) – inaczej zwykły tekst, np. uwaga „=> zjazd”
function xfPrep(v) { if (!xfLooks(v)) return null; try { xfParse(v.slice(1)); return true; } catch (e) { return e instanceof XfErr && e.code === '#NAZWA?' ? e.code : null; } }
function xfEnter(r, c, f, doWrite) {
  // doWrite(v) – zapisuje wynik w komórce zwykłą drogą (ruch kursora, nowy wiersz itd.); zwraca [r,c] komórki docelowej
  return xfGroup(() => {
    S.xfx = S.xfx || {};
    const { pos } = xfPos(); const ctx = { pos, memo: new Map(), stack: new Set() };
    const k0 = XA.fkey(r, c); const tmp = k0 || '__xf_new'; const had = S.xfx[tmp];
    S.xfx[tmp] = { f }; ctx.pos.set(r + ',' + c, tmp);
    let v; try { v = xfCalcKey(tmp, r, c, ctx); } finally { if (had) S.xfx[tmp] = had; else delete S.xfx[tmp]; }
    const tgt = doWrite(v) || [r, c];
    const k = XA.fkey(tgt[0], tgt[1]);
    if (!k) { toast('Tutaj nie można zapisać formuły – wpisano sam wynik', 'warn'); return; }
    S.xfx[k] = { f, c: v, v: XA.txt(tgt[0], tgt[1]) };
    if (v === '#CYKL!') toast('Formuła odwołuje się sama do siebie (odwołanie cykliczne)', 'warn');
    else if (/^#/.test(v)) toast('Błąd formuły ' + v + ' – sprawdź adresy i nazwy funkcji (np. =SUMA(B2:B9))', 'warn');
  }, 'Formuła ' + f);
}
// pasek formuły i F2 pokazują formułę, nie wynik
const xfFormulaAt = (r, c) => { const k = xfKeyAt(r, c); return k ? S.xfx[k].f : null; };

/* ---------- podpięcie do edycji (arkusze i Praca) ---------- */
(function xfHook() {
  const SP = SimpleSheet.prototype;
  const oCommit = SP.commit;
  SP.commit = function (move) {
    const e = this.ed; if (!e) return oCommit.call(this, move);
    const v = e.inp.value.trim(); const ok = xfPrep(v);
    if (ok == null) return oCommit.call(this, move);
    const r = this.sel.r, c = this.sel.c, self = this;
    return xfEnter(r, c, v, res => { e.inp.value = res; oCommit.call(self, move); const tgt = self.lastCreated ? self.rows.indexOf(self.lastCreated) : r; return [tgt >= 0 ? tgt : r, c]; });
  };
  const oSet = SP.set;
  SP.set = function (changes, label) { if (XFM.busy || !xfOn()) return oSet.call(this, changes, label); return xfGroup(() => oSet.call(this, changes, label)); };
  const oEdit = SP.edit;
  SP.edit = function (initial) { const r = oEdit.call(this, initial); if (initial == null && this.ed) { const f = xfFormulaAt(this.sel.r, this.sel.c); if (f) { this.ed.inp.value = f; const L = f.length; try { this.ed.inp.setSelectionRange(L, L); } catch (e) { } } } return r; };
  const oRender = SP.render;
  SP.render = function () { const r = oRender.apply(this, arguments); try { if (xfOn()) xfDecor(); } catch (e) { } try { if (XA.sh() === this) { xfSnapTake(); xfXRecalc(); } } catch (e) { } return r; };
  // Praca
  const oC0 = commitEdit0;
  commitEdit0 = function (move, single) {
    const e = G.ed; if (!e) return oC0(move, single);
    const v = e.inp.value.trim(); const ok = xfPrep(v);
    if (ok == null) return oC0(move, single);
    const r = G.sel.r, c = G.sel.c;
    return xfEnter(r, c, v, res => { e.inp.value = res; oC0(move, single); return [r, c]; });
  };
  const oApply = applyChanges;
  applyChanges = function (changes, label) { if (XFM.busy || !xfOn() || xfOff() || XA.sh()) return oApply(changes, label); return xfGroup(() => oApply(changes, label)); };
  const oStart = startEdit;
  startEdit = function (initial, opts) { const r = oStart(initial, opts); if (initial == null && G.ed) { const f = xfFormulaAt(G.sel.r, G.sel.c); if (f) { G.ed.inp.value = f; const L = f.length; try { G.ed.inp.setSelectionRange(L, L); } catch (e) { } } } return r; };
  const oRG = renderGrid;
  renderGrid = function () { const r = oRG.apply(this, arguments); try { if (xfOn()) xfDecor(); } catch (e) { } try { if (!XA.sh()) { xfSnapTake(); xfXRecalc(); } } catch (e) { } return r; };
  const oFx = fxCur;
  fxCur = function () { const c = oFx(); if (c && !(c.sh ? c.sh.ed : G.ed)) { const r = c.sh ? c.sh.sel.r : G.sel.r, cc = c.sh ? c.sh.sel.c : G.sel.c; const f = xfFormulaAt(r, cc); if (f) c.val = f; } return c; };
})();

/* ---------- Pokaż formuły (Ctrl+`) i oznaczenie komórek z formułą ---------- */
function xfTd(r, c) { const sh = XA.sh(); if (sh) return sh.tds && sh.tds[r] && sh.tds[r][c]; return (G.tds && G.tds[r] && G.tds[r][c]) || null; }
function xfDecor() {
  if (xfOff()) return; document.querySelectorAll('.xf-cell').forEach(td => { td.classList.remove('xf-cell', 'xf-show'); if (td.dataset.xfOld != null) { td.innerHTML = td.dataset.xfOld; delete td.dataset.xfOld; } });
  if (!xfOn()) return; const { at } = xfPos(); const show = !!S.settings.xfShow;
  for (const [k, [r, c]] of at) { const td = xfTd(r, c); if (!td) continue; td.classList.add('xf-cell'); td.title = 'Formuła: ' + S.xfx[k].f; if (show) { td.dataset.xfOld = td.innerHTML; td.classList.add('xf-show'); td.textContent = S.xfx[k].f; } }
}
function xfShowToggle() { S.settings.xfShow = !S.settings.xfShow; save(); XA.refresh(); xfDecor(); toast(S.settings.xfShow ? 'Pokazuję formuły w komórkach (Ctrl+` – wyłącz)' : 'Pokazuję wyniki formuł'); }
function xfRecalcForceIn() { const n0 = undoStack.length; const x0 = JSON.stringify(S.xfx || {}); XFM.busy++; let n = 0; try { n = xfRecalc(true); } finally { XFM.busy--; } const ops = undoStack.splice(n0); if (ops.length) { const x1 = JSON.stringify(S.xfx || {}); undoStack.push({ label: 'Przelicz teraz (Shift+F9)', custom: true, view: S.view, tab: curTabKey(), undo: () => { for (const op of [...ops].reverse()) xfRunOp(op, false); S.xfx = JSON.parse(x0); save(); XA.refresh(); }, redo: () => { for (const op of ops) xfRunOp(op, true); S.xfx = JSON.parse(x1); save(); XA.refresh(); } }); redoStack.length = 0; } save(); xfDecor(); toast(n ? `Przeliczono – zmieniono ${n} kom.` : 'Przeliczono – wszystkie formuły aktualne', 'ok'); }
function xfManual(on) { S.settings.xfManual = !!on; save(); toast(on ? 'Obliczanie RĘCZNE – formuły przeliczysz klawiszami Shift+F9' : 'Obliczanie AUTOMATYCZNE', 'ok'); if (!on) xfRecalcForceIn(); }

/* ---------- Śledź poprzedniki / zależności ---------- */
function xfRefsOf(f) { const out = []; try { (function walk(n) { if (!n) return; if (n.sh != null) return; if (n.k === 'ref') out.push([n.a.r, n.a.c, n.a.r, n.a.c]); else if (n.k === 'rng') out.push([n.a.r, n.a.c, n.b.r, n.b.c]); ['a', 'b'].forEach(x => n[x] && typeof n[x] === 'object' && n[x].k && walk(n[x])); (n.args || []).forEach(walk); })(xfParse(f.slice(1))); } catch (e) { } const o = xfRowOff(); return out.map(([r0, c0, r1, c1]) => ({ r0: Math.min(r0, r1) - o, r1: Math.max(r0, r1) - o, c0: Math.min(c0, c1), c1: Math.max(c0, c1) })); }
function xfClearHl(quiet) { const n = XFM.hl.length; XFM.hl.forEach(d => d.remove()); XFM.hl = []; if (quiet === 'btn' && typeof toast === 'function') toast(n ? 'Usunięto strzałki śledzenia' : 'Brak strzałek śledzenia do usunięcia', 'ok'); } /* 10.30: widoczna reakcja przycisku */
function xfBox(R, color) {
  const a = xfTd(R.r0, R.c0), b = xfTd(Math.min(R.r1, XA.nR() - 1), Math.min(R.c1, XA.nC() - 1)); if (!a || !b) return;
  const A = a.getBoundingClientRect(), B2 = b.getBoundingClientRect();
  const d = h('div', { class: 'xf-hl', style: `position:fixed;left:${A.left - 1}px;top:${A.top - 1}px;width:${B2.right - A.left + 1}px;height:${B2.bottom - A.top + 1}px;border:2px solid ${color};background:${color}22;pointer-events:none;z-index:900;border-radius:2px` });
  document.body.append(d); XFM.hl.push(d);
}
const XF_COL = ['#1f6fd1', '#d1401f', '#1f9d4a', '#8a3fd1', '#d18a1f', '#1fb3c4'];
function xfTracePrec() {
  if (xfOff()) return; xfClearHl(); const { r, c } = XA.cur(); const f = xfFormulaAt(r, c);
  if (!f) { toast('W tej komórce nie ma formuły – zaznacz komórkę z formułą (np. =SUMA(B2:B9))', 'warn'); return; }
  const L = xfRefsOf(f); L.forEach((R, i) => xfBox(R, XF_COL[i % XF_COL.length])); xfBox({ r0: r, r1: r, c0: c, c1: c }, '#000');
  toast(L.length ? `Poprzedniki ${f}: ` + L.map(R => xfAddr(R.r0, R.c0) + (R.r1 !== R.r0 || R.c1 !== R.c0 ? ':' + xfAddr(R.r1, R.c1) : '')).join(', ') + ' (Esc / „Usuń strzałki” – schowaj)' : 'Formuła nie korzysta z innych komórek', 'ok');
  setTimeout(xfClearHl, 15000);
}
function xfTraceDep() {
  if (xfOff()) return; xfClearHl(); const { r, c } = XA.cur(); const { at } = xfPos(); const deps = [];
  for (const [k, [fr, fc]] of at) if (xfRefsOf(S.xfx[k].f).some(R => r >= R.r0 && r <= R.r1 && c >= R.c0 && c <= R.c1)) deps.push([fr, fc]);
  if (!deps.length) { toast(`Żadna formuła nie korzysta z komórki ${xfAddr(r, c)}`, 'warn'); return; }
  xfBox({ r0: r, r1: r, c0: c, c1: c }, '#000'); deps.forEach(([fr, fc], i) => xfBox({ r0: fr, r1: fr, c0: fc, c1: fc }, XF_COL[i % XF_COL.length]));
  toast(`Z komórki ${xfAddr(r, c)} korzysta: ` + deps.map(([fr, fc]) => xfAddr(fr, fc)).join(', '), 'ok'); setTimeout(xfClearHl, 15000);
}
function xfListAll() {
  if (xfOff()) return; const { at } = xfPos(); if (!at.size) { toast('W tej zakładce nie ma formuł', 'warn'); return; }
  const L = [...at].map(([k, [r, c]]) => ({ t: `${xfAddr(r, c)}   ${S.xfx[k].f}   → ${XA.txt(r, c)}`, f: () => XA.select(r, c) }));
  showContext(Math.round(innerWidth / 2 - 160), 140, L);
}
document.addEventListener('keydown', e => {
  if (S.view !== 'grid' || xfOff()) return; const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && (e.code === 'Backquote' || e.key === '`')) { e.preventDefault(); e.stopPropagation(); xfShowToggle(); return; }
  if (e.key === 'F9' && (e.shiftKey || (e.ctrlKey && e.altKey))) { /* Shift+F9 = przelicz (jak w Excelu); samo F9 = ✔ Jutro */ e.preventDefault(); e.stopPropagation(); xfRecalcForceIn(); return; }
  if (e.key === 'Escape' && XFM.hl.length) xfClearHl();
}, true);
addEventListener('scroll', () => XFM.hl.length && xfClearHl(), true);

/* ====================== kopiowanie / wypełnianie formuł (adresy względne, $ = stały) ====================== */
// przesuwa adresy w formule o dr wierszy i dc kolumn; $ blokuje przesunięcie (jak w Excelu)
function xfShift(f, dr, dc) {
  let out = '', i = 0; const s = String(f);
  while (i < s.length) {
    if (s[i] === '"') { const j = s.indexOf('"', i + 1); const e = j < 0 ? s.length : j + 1; out += s.slice(i, e); i = e; continue; }
    if (s[i] === "'") { let j = i + 1; while (j < s.length && !(s[j] === "'" && s[j + 1] !== "'")) j += s[j] === "'" ? 2 : 1; const e = Math.min(s.length, j + 1); out += s.slice(i, e); i = e; continue; } /* nazwa zakładki w apostrofach – bez przesuwania */
    const prev = i ? s[i - 1] : '';
    const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})(?![A-Za-z0-9_.(])/.exec(s.slice(i));
    if (m && !/[A-Za-z0-9_.ĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(prev)) {
      let c = xfColIdx(m[2].toUpperCase()), r = +m[4];
      if (!m[1]) c += dc; if (!m[3]) r += dr;
      out += c < 0 || r < 1 ? '#ADR!' : m[1] + colName(c) + m[3] + r; i += m[0].length; continue;
    }
    const w = /^[A-Za-z0-9_.ĄĆĘŁŃÓŚŹŻąćęłńóśźż]+/.exec(s.slice(i)); if (w) { out += w[0]; i += w[0].length; continue; }
    out += s[i++];
  }
  return out;
}
// wpisuje formuły w wiele komórek naraz (w jednym kroku cofania); L = [{r,c,f}]
function xfPlace(L) {
  if (!L.length) return 0; S.xfx = S.xfx || {}; let n = 0;
  for (const x of L) { const k = XA.fkey(x.r, x.c); if (!k) continue; S.xfx[k] = { f: x.f, c: null, v: null }; n++; }
  return n;
}
XFM.clip = null; XFM.paste = 0; XFM.fill = 0; XFM.fillUntil = 0;
// zapamiętaj formuły kopiowanego obszaru
function xfClipRec() {
  if (xfOff() || !xfOn()) { XFM.clip = null; return; }
  const R = XA.rect(); const cells = [];
  for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const k = xfKeyAt(r, c); if (k) cells.push({ dr: r - R.r0, dc: c - R.c0, f: S.xfx[k].f, v: XA.txt(r, c), r, c }); }
  XFM.clip = cells.length ? { cells, t: Date.now(), tab: curTabKey() } : null;
}
// po wklejeniu: komórki, które dostały wartość skopiowanej formuły, dostają formułę z przesuniętymi adresami
function xfAfterPaste(R) {
  const C = XFM.clip; if (!C || Date.now() - C.t > 3600e3) return 0; const L = [];
  for (const x of C.cells) { const r = R.r0 + x.dr, c = R.c0 + x.dc; if (r >= XA.nR() || c >= XA.nC()) continue; if (XA.txt(r, c) !== x.v) continue; L.push({ r, c, f: xfShift(x.f, r - x.r, c - x.c) }); }
  return xfPlace(L);
}
// po wypełnieniu (Ctrl+D, Ctrl+R, uchwyt, Wypełnij): komórka z tą samą wartością co formuła w tej samej kolumnie / wierszu dostaje przesuniętą formułę
function xfAfterFill(R) {
  const { at } = xfPos(); if (!at.size) return 0; const F = []; for (const [k, [r, c]] of at) if (r >= R.r0 && r <= R.r1 && c >= R.c0 && c <= R.c1) F.push({ r, c, f: S.xfx[k].f, v: XA.txt(r, c), stale: S.xfx[k].v != null && XA.txt(r, c) !== S.xfx[k].v });
  if (!F.length) return 0; const L = [];
  for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) {
    if (xfKeyAt(r, c)) continue; const v = XA.txt(r, c); if (v === '') continue;
    let best = null, bd = 1e9; for (const x of F) { if (x.stale || x.v !== v || (x.r !== r && x.c !== c)) continue; const d = Math.abs(x.r - r) + Math.abs(x.c - c); if (d < bd) { bd = d; best = x; } }
    if (best) L.push({ r, c, f: xfShift(best.f, r - best.r, c - best.c) });
  }
  return xfPlace(L);
}
const xfUnion = (A, B) => ({ r0: Math.min(A.r0, B.r0), r1: Math.max(A.r1, B.r1), c0: Math.min(A.c0, B.c0), c1: Math.max(A.c1, B.c1) });
// tryb operacji ustawiany przez skróty / uchwyt / menu, zużywany w xfGroup
(function xfHook2() {
  const oGroup = xfGroup;
  xfGroup = function (fn, label) {
    const mode = XFM.paste ? 'paste' : (XFM.fill || Date.now() < XFM.fillUntil) ? 'fill' : null;
    if (!mode || xfOff()) return oGroup(fn, label);
    const R0 = XA.rect();
    return oGroup(() => { const res = fn(); try { const R1 = XA.rect(); if (mode === 'paste') xfAfterPaste(R0); else xfAfterFill(xfUnion(R0, R1)); } catch (e) { console.warn('xf fill', e); } return res; }, label);
  };
  const SP = SimpleSheet.prototype;
  const oTsv = SP.tsv; SP.tsv = function () { try { if (this === XA.sh()) xfClipRec(); } catch (e) { } return oTsv.apply(this, arguments); };
  const oCopy = copyTSV; copyTSV = function () { try { if (XA.grid()) xfClipRec(); } catch (e) { } return oCopy.apply(this, arguments); };
  const wrapPaste = o => function (t, mode) { if (mode === 'values' || mode === 'formats') return o.apply(this, arguments); XFM.paste++; try { return o.apply(this, arguments); } finally { XFM.paste--; } };
  SP.paste = wrapPaste(SP.paste); pasteTSV = wrapPaste(pasteTSV);
  const wrapFill = o => function () { XFM.fill++; try { return o.apply(this, arguments); } finally { XFM.fill--; } };
  fillDir = wrapFill(fillDir); if (typeof x2Fill === 'function') x2Fill = wrapFill(x2Fill);
  const oKey = SP.key; SP.key = function (e) { const k = String(e && e.key || '').toLowerCase(); if (e && (e.ctrlKey || e.metaKey) && !e.altKey && (k === 'd' || k === 'r')) { XFM.fill++; try { return oKey.apply(this, arguments); } finally { XFM.fill--; } } return oKey.apply(this, arguments); };
  // Ctrl+D / Ctrl+R w Pracy i przeciąganie uchwytu (arkusze i Praca)
  document.addEventListener('keydown', e => { const k = String(e.key || '').toLowerCase(); if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'd' || k === 'r') && !(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) XFM.fillUntil = Date.now() + 400; }, true);
  document.addEventListener('mousedown', e => { if (e.target && e.target.closest && e.target.closest('#xlFill, .ssfh')) XFM.fillUntil = Date.now() + 3600e3; }, true);
  document.addEventListener('mouseup', () => { if (XFM.fillUntil > Date.now() + 1000) XFM.fillUntil = Date.now() + 600; }, true);
  // Ctrl+Enter z formułą w kilku komórkach arkusza – każda dostaje formułę z przesuniętymi adresami
  const oSet = SP.set;
  SP.set = function (changes, label) {
    const ch = (changes || []).filter(x => x && x.row && x.col);
    if (XFM.busy || ch.length < 2 || this !== XA.sh() || !ch.every(x => x.v === ch[0].v) || xfPrep(String(ch[0].v || '').trim()) == null) return oSet.call(this, changes, label);
    const f0 = String(ch[0].v).trim(); const r0 = this.sel.r, c0 = this.sel.c; const self = this;
    return xfGroup(() => {
      const L = ch.map(x => ({ x, r: self.rows.indexOf(x.row), c: self.cols.indexOf(x.col) })).filter(o => o.r >= 0 && o.c >= 0 && !o.x.row._new);
      S.xfx = S.xfx || {}; L.forEach(o => { o.f = xfShift(f0, o.r - r0, o.c - c0); const k = XA.fkey(o.r, o.c); if (k) S.xfx[k] = { f: o.f, c: null, v: null }; });
      XFM.busy++; try { return oSet.call(self, L.map(o => ({ row: o.x.row, col: o.x.col, v: '' })), label); } finally { XFM.busy--; }
    }, label);
  };
})();
// F4 w trakcie pisania formuły: A1 → $A$1 → A$1 → $A1 → A1
document.addEventListener('keydown', e => {
  if (e.key !== 'F4' || e.ctrlKey || e.altKey) return; const t = e.target; if (!t || t.tagName !== 'INPUT' || !(t.classList.contains('editor') || t.id === 'fxInp')) return;
  const v = t.value; if (!/^=/.test(v)) return; e.preventDefault(); e.stopImmediatePropagation();
  const pos = t.selectionStart; const re = /\$?[A-Za-z]{1,3}\$?\d{1,6}/g; let m, hit = null;
  while ((m = re.exec(v))) { if (pos >= m.index && pos <= m.index + m[0].length) { hit = m; break; } }
  if (!hit) return; const p = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/.exec(hit[0]); const st = (p[1] ? 2 : 0) + (p[3] ? 1 : 0);
  const nx = { 0: 3, 3: 1, 1: 2, 2: 0 }[st]; const rep = (nx & 2 ? '$' : '') + p[2] + (nx & 1 ? '$' : '') + p[4];
  t.value = v.slice(0, hit.index) + rep + v.slice(hit.index + hit[0].length); const np = hit.index + rep.length; t.setSelectionRange(np, np);
  t.dispatchEvent(new Event('input', { bubbles: true }));
}, true);
