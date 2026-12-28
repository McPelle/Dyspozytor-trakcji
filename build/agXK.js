/* =====================================================================================================
   agXK.js – 10.79 (dyspozytor 27.12: „wszystkie opcje z Excela do naszego programu”, NADRZĘDNY PRIORYTET)
   MECHANIZM – nie usuwać. Każda rzecz tylko DOKŁADA możliwości, niczego istniejącego nie zmienia.
   1) Komentarze z odpowiedziami (jak nowy „Komentarz” w Excelu: wątek, odpowiedzi, Rozwiąż) – osobno od notatek (Shift+F2 bez zmian).
      Zapis: S.cth[klucz komórki] = { tab, th: [{ a: autor, t: tekst, d: data }], ok: rozwiązany }. Fioletowy róg w komórce.
      Nie trafia do druku / PDF / Excela (tak jak dotąd – druk 1:1). Każda zmiana = jedno Ctrl+Z.
   2) Okno czujki (Formuły → Okno czujki): wybrane komórki z dowolnych zakładek i ich bieżące wartości w małym oknie.
   3) Szacuj formułę (Formuły → Szacuj formułę): formuła aktywnej komórki liczona krok po kroku.
   ===================================================================================================== */
/* ---------- 1) Komentarze z odpowiedziami ---------- */
try { if (typeof AGJ_SKIP !== 'undefined') AGJ_SKIP.add('cth'); } catch (e) { } /* bez powiadomień o „zmianie zakładki” */
const axkTh = () => (S.cth = S.cth || {});
function axkSet(k, v, label) { const old = S.cth && S.cth[k] ? JSON.parse(JSON.stringify(S.cth[k])) : null; const put = x => { if (x) axkTh()[k] = JSON.parse(JSON.stringify(x)); else if (S.cth) { delete S.cth[k]; if (!Object.keys(S.cth).length) delete S.cth; } save(); axkMark(); };
  put(v); undoStack.push({ label, custom: true, view: S.view, undo: () => put(old), redo: () => put(v) }); redoStack.length = 0; }
async function axkMe() { let me = S.settings.cthMe; if (me) return me; me = await uiPrompt('Podpis pod Twoimi komentarzami (np. imię i nazwisko dyspozytora) – zapamiętam go:', ''); if (me == null) return null; me = String(me).trim().slice(0, 40) || 'Dyspozytor'; S.settings.cthMe = me; save(); return me; }
const axkNow = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function axkCurKey() { if (!XA.ok()) return null; const { r, c } = XA.cur(); let k = null; try { k = XA.fkey(r, c); } catch (e) { } return k ? { k, r, c } : null; }
async function axkDlg() {
  const K = axkCurKey(); if (!K) { toast('Kliknij komórkę, do której chcesz dodać komentarz'); return; }
  const cur = S.cth && S.cth[K.k]; const addr = xaAddr(K.r, K.c);
  const list = h('div', { class: 'axkl' }); const ta = h('textarea', { class: 'inp axkta', rows: 3, placeholder: cur ? 'Odpowiedz…' : 'Napisz komentarz… (np. @Kowalski sprawdź jutro)', maxlength: 1000 });
  (cur ? cur.th : []).forEach((x, i) => list.append(h('div', { class: 'axki' + (i ? ' re' : '') }, h('b', {}, x.a), h('span', { class: 'muted' }, ' · ' + x.d), h('div', {}, x.t))));
  if (cur && cur.ok) list.append(h('div', { class: 'muted', style: 'margin:4px 0' }, '✔ Wątek rozwiązany'));
  const send = async () => { const t = ta.value.trim(); if (!t) { ta.focus(); return; } if (xaRo()) return; const me = await axkMe(); if (!me) return; const nv = cur ? JSON.parse(JSON.stringify(cur)) : { tab: curTabKey(), th: [] }; nv.th.push({ a: me, t: t.slice(0, 1000), d: axkNow() }); delete nv.ok; closeModal(); axkSet(K.k, nv, cur ? 'Odpowiedź w komentarzu' : 'Nowy komentarz'); toast(cur ? 'Odpowiedź dodana' : 'Komentarz dodany – fioletowy róg w komórce, najedź myszą, aby przeczytać', 'ok'); };
  const foot = [h('button', { class: 'btn pri', onclick: send }, cur ? 'Odpowiedz' : 'Opublikuj')];
  if (cur) foot.push(h('button', { class: 'btn', onclick: () => { if (xaRo()) return; const nv = JSON.parse(JSON.stringify(cur)); if (nv.ok) delete nv.ok; else nv.ok = 1; closeModal(); axkSet(K.k, nv, nv.ok ? 'Rozwiąż wątek' : 'Otwórz wątek ponownie'); } }, cur.ok ? 'Otwórz ponownie' : '✔ Rozwiąż wątek'),
    h('button', { class: 'btn danger', onclick: () => { if (xaRo()) return; closeModal(); axkSet(K.k, null, 'Usuń wątek'); toast('Wątek usunięty (Ctrl+Z przywraca)', 'ok'); } }, 'Usuń wątek'));
  foot.push(h('button', { class: 'btn', onclick: closeModal }, 'Zamknij'));
  modal('💬 Komentarz – ' + addr, h('div', { class: 'axkdlg' }, list, ta), foot, { w: '460px' });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }); setTimeout(() => ta.focus(), 30);
}
function axkMark() { try { if (!S || S.view !== 'grid') return; const host = XA.sh() ? XA.sh().wrap : document.getElementById('gridwrap'); if (!host) return;
  host.querySelectorAll('td.axkth').forEach(td => { td.classList.remove('axkth', 'axkok'); delete td.dataset.axk; });
  const C = S.cth; if (!C) return; const tab = curTabKey(); const want = new Set(Object.keys(C).filter(k => C[k].tab === tab)); if (!want.size) return;
  const T = XA.sh() ? XA.sh().tds : G.tds; if (!T) return; const nR = XA.nR(), nC = XA.nC();
  for (let r = 0; r < nR && r < T.length; r++) for (let c = 0; c < nC; c++) { const td = T[r] && T[r][c]; if (!td) continue; let k; try { k = XA.fkey(r, c); } catch (e) { k = null; } if (k && want.has(k)) { const L = [td]; if (!XA.sh()) host.querySelectorAll(`td[data-r="${r}"][data-c="${c}"]`).forEach(x => { if (x !== td) L.push(x); }); for (const x of L) { x.classList.add('axkth'); if (C[k].ok) x.classList.add('axkok'); x.dataset.axk = k; } } } } catch (e) { } }
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); if (S.cth) try { axkMark(); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); if (S.cth) try { axkMark(); } catch (e) { } return r; }; })();
(function () { const o = save; let q = 0; save = function () { const r = o.apply(this, arguments); if (S.cth && !q) q = requestAnimationFrame(() => { q = 0; axkMark(); }); return r; }; })();
/* dymek po najechaniu myszą */
let AXK_TIP = null;
document.addEventListener('mouseover', e => { const td = e.target.closest && e.target.closest('td.axkth'); if (!td) { if (AXK_TIP) { AXK_TIP.remove(); AXK_TIP = null; } return; } const x = S.cth && S.cth[td.dataset.axk]; if (!x) return;
  if (AXK_TIP && AXK_TIP._k === td.dataset.axk) return; if (AXK_TIP) AXK_TIP.remove(); AXK_TIP = h('div', { class: 'axktip' }, ...x.th.slice(0, 6).map((y, i) => h('div', { class: i ? 're' : '' }, h('b', {}, y.a + ': '), y.t)), x.th.length > 6 ? h('div', { class: 'muted' }, '… i ' + (x.th.length - 6) + ' więcej') : '', x.ok ? h('div', { class: 'muted' }, '✔ rozwiązany') : '', h('div', { class: 'muted' }, 'Prawy przycisk → Komentarz… – odpowiedz'));
  AXK_TIP._k = td.dataset.axk; document.body.appendChild(AXK_TIP); const b = td.getBoundingClientRect(); AXK_TIP.style.left = Math.min(innerWidth - AXK_TIP.offsetWidth - 8, b.right + 6) + 'px'; AXK_TIP.style.top = Math.max(4, Math.min(innerHeight - AXK_TIP.offsetHeight - 8, b.top)) + 'px'; }, true);
function axkGo(d) { const C = S.cth || {}; const tab = curTabKey(); const nR = XA.nR(), nC = XA.nC(); const L = []; for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) { let k; try { k = XA.fkey(r, c); } catch (e) { k = null; } if (k && C[k] && C[k].tab === tab) L.push({ r, c, k }); }
  if (!L.length) { toast('Na tej zakładce nie ma komentarzy z odpowiedziami', 'ok'); return; } const { r, c } = XA.cur(); const pos = r * 1e4 + c; const x = d > 0 ? (L.find(n => n.r * 1e4 + n.c > pos) || L[0]) : ([...L].reverse().find(n => n.r * 1e4 + n.c < pos) || L[L.length - 1]); XA.select(x.r, x.c); const t = C[x.k].th[0]; toast(`💬 ${xaAddr(x.r, x.c)} – ${t.a}: ${t.t}` + (C[x.k].th.length > 1 ? ` (+${C[x.k].th.length - 1} odp.)` : '')); }
/* ---------- 2) Okno czujki ---------- */
const AXK = { wv: null };
function axkWatchList() { return (S.settings.watch = S.settings.watch || []); }
function axkWatchAdd() { const K = axkCurKey(); if (!K) { toast('Zaznacz komórkę do obserwowania'); return; } const R = XA.rect(); const L = axkWatchList(); const tab = curTabKey(); let n = 0;
  for (let r = R.r0; r <= R.r1 && n < 50; r++) for (let c = R.c0; c <= R.c1 && n < 50; c++) { let k; try { k = XA.fkey(r, c); } catch (e) { k = null; } if (!k || L.some(x => x.k === k)) continue; L.push({ k, tab, a: xaAddr(r, c), v: XA.txt(r, c), f: (S.xfx && S.xfx[k] && S.xfx[k].f) || '' }); n++; }
  if (L.length > 200) L.splice(0, L.length - 200); save(); axkWatchShow(true); toast(n ? 'Dodano do okna czujki: ' + n : 'Te komórki już są w oknie czujki', 'ok'); }
function axkWatchSync() { const L = S.settings.watch; if (!L || !L.length || !XA.ok()) return false; const tab = curTabKey(); const mine = L.filter(x => x.tab === tab); if (!mine.length) return false; const want = new Map(mine.map(x => [x.k, x])); const nR = XA.nR(), nC = XA.nC(); let ch = false;
  for (let r = 0; r < nR && want.size; r++) for (let c = 0; c < nC; c++) { let k; try { k = XA.fkey(r, c); } catch (e) { k = null; } const x = k && want.get(k); if (!x) continue; want.delete(k); const v = XA.txt(r, c), a = xaAddr(r, c), f = (S.xfx && S.xfx[k] && S.xfx[k].f) || ''; if (x.v !== v || x.a !== a || x.f !== f) { x.v = v; x.a = a; x.f = f; ch = true; } }
  return ch; }
function axkWatchShow(open) {
  let w = document.getElementById('axkwatch'); if (open === false) { if (w) w.remove(); S.settings.watchOn = 0; return; } if (!w && !open && !S.settings.watchOn) return;
  S.settings.watchOn = 1; axkWatchSync(); const L = axkWatchList();
  if (!w) { w = h('div', { id: 'axkwatch', class: 'axkwatch' }); document.body.appendChild(w); }
  const tt = k => { try { const t = sheetTabsAll().find(x => x.key === k); return t ? t.t : k; } catch (e) { return k; } };
  w.innerHTML = ''; w.append(h('div', { class: 'axkwh' }, h('b', {}, '👁 Okno czujki'), h('span', { style: 'flex:1' }), h('button', { class: 'btn sm', title: 'Dodaj zaznaczone komórki', onclick: axkWatchAdd }, '+ Dodaj czujkę'), h('button', { class: 'btn sm', title: 'Zamknij okno czujki', onclick: () => axkWatchShow(false) }, '✕')));
  const tb = h('table', { class: 'axkwt' }, h('tr', {}, ...['Zakładka', 'Komórka', 'Wartość', 'Formuła', ''].map(x => h('th', {}, x))));
  if (!L.length) tb.append(h('tr', {}, h('td', { colspan: 5, class: 'muted' }, 'Zaznacz komórki i kliknij „+ Dodaj czujkę”.')));
  L.forEach((x, i) => tb.append(h('tr', { title: 'Kliknij – przejdź do komórki', onclick: e => { if (e.target.closest('button')) return; axkWatchGo(x); } }, h('td', {}, tt(x.tab)), h('td', {}, x.a), h('td', { class: 'v' }, String(x.v ?? '')), h('td', { class: 'muted' }, x.f), h('td', {}, h('button', { class: 'btn sm', title: 'Usuń czujkę', onclick: () => { L.splice(i, 1); save(); axkWatchShow(true); } }, '✕')))));
  w.append(tb);
}
function axkWatchGo(x) { try { if (curTabKey() !== x.tab) openTab(x.tab); const nR = XA.nR(), nC = XA.nC(); for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) if (XA.fkey(r, c) === x.k) { XA.select(r, c); return; } toast('Tej komórki już nie ma na zakładce', 'warn'); } catch (e) { } }
(function () { const o = save; let q = 0; save = function () { const r = o.apply(this, arguments); if (S.settings && S.settings.watchOn && !q) q = setTimeout(() => { q = 0; if (document.getElementById('axkwatch')) { const ch = axkWatchSync(); if (ch) axkWatchShow(true); } }, 120); return r; }; })();
/* ---------- 3) Szacuj formułę ---------- */
let AXK_FNM = null; const AXK_FN_PL = () => { if (AXK_FNM) return AXK_FNM; AXK_FNM = {}; const L = ['ŚREDNIA', 'JEŻELI', 'LICZ.JEŻELI', 'SUMA.JEŻELI', 'ŚREDNIA.JEŻELI', 'ZŁĄCZ.TEKSTY', 'DZIŚ', 'CZY.PUSTA', 'JEŻELI.BŁĄD', 'MODUŁ.LICZBY', 'ZAOKR.GÓRA', 'ZAOKR.DÓŁ', 'FAŁSZ']; try { for (const g of Object.values(AXJ_FXG)) L.push(...g); } catch (e) { } for (const x of L) AXK_FNM[xfNorm(x)] = x; return AXK_FNM; };
function axkFxText(n) { const L = c => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = (c - m - 1) / 26; } return s; }; const sh = n.sh != null ? `'${n.sh}'!` : '';
  switch (n.k) { case 'num': return n.b ? (n.v ? 'PRAWDA' : 'FAŁSZ') : xfStr(n.v); case 'str': return '"' + n.v + '"'; case 'ref': return sh + L(n.a.c) + n.a.r; case 'rng': return sh + L(n.a.c) + n.a.r + ':' + L(n.b.c) + n.b.r; case 'neg': return '-' + axkFxText(n.a); case 'fn': return (AXK_FN_PL()[n.n] || n.n) + '(' + n.args.map(axkFxText).join(';') + ')'; case 'bin': return axkFxText(n.a) + n.o + axkFxText(n.b); case 'val': return n.t; } return '?'; }
function axkFxStep(n, ctx) { /* jeden krok: najgłębsze odwołanie → wartość, potem najgłębsza funkcja / działanie */
  const lit = x => x.k === 'num' || x.k === 'str' || x.k === 'val';
  const val = v => typeof v === 'number' || typeof v === 'boolean' ? { k: 'num', v: typeof v === 'boolean' ? (v ? 1 : 0) : v, b: typeof v === 'boolean' } : { k: 'str', v: String(v ?? '') };
  const go = x => { if (x.k === 'ref') { let v; try { v = xfEval(x, ctx); } catch (e) { return { k: 'val', t: e.code || '#ARG!', err: 1 }; } return val(v); }
    if (x.k === 'neg') { if (!lit(x.a)) { const a = go(x.a); return a ? { ...x, a } : null; } try { return val(xfEval(x, ctx)); } catch (e) { return { k: 'val', t: e.code || '#ARG!', err: 1 }; } }
    if (x.k === 'bin') { if (!lit(x.a)) { const a = go(x.a); if (a) return { ...x, a }; } if (!lit(x.b)) { const b = go(x.b); if (b) return { ...x, b }; } if (x.a.err) return x.a; if (x.b.err) return x.b; try { return val(xfEval(x, ctx)); } catch (e) { return { k: 'val', t: e.code || '#ARG!', err: 1 }; } }
    if (x.k === 'fn') { for (let i = 0; i < x.args.length; i++) { const a = x.args[i]; if (a.k === 'rng' || lit(a)) continue; const g = go(a); if (g) { const args = x.args.slice(); args[i] = g; return { ...x, args }; } } try { return val(XF_FN[x.n](x.args, ctx)); } catch (e) { return { k: 'val', t: e.code || '#ARG!', err: 1 }; } }
    return null; };
  return go(n); }
function axkEval() {
  const K = axkCurKey(); const o = K && S.xfx && S.xfx[K.k]; if (!o || !o.f) { toast('W tej komórce nie ma formuły – kliknij komórkę z formułą (=…)'); return; }
  let n; try { n = xfParse(o.f.slice(1)); } catch (e) { toast('Formuła z błędem: ' + (e.code || '#ARG!'), 'warn'); return; }
  const ctx = { pos: xfPos().pos, memo: new Map(), stack: new Set() }; const steps = ['=' + axkFxText(n)];
  for (let i = 0; i < 60; i++) { const nx = axkFxStep(n, ctx); if (!nx || JSON.stringify(nx) === JSON.stringify(n)) break; n = nx; steps.push('=' + axkFxText(n)); if (n.k === 'num' || n.k === 'str' || n.k === 'val') break; }
  let i = 0; const box = h('div', { class: 'axkev' }); const show = () => { box.innerHTML = ''; steps.slice(0, i + 1).forEach((s, j) => box.append(h('div', { class: j === i ? 'cur' : 'muted' }, (j ? (j + '. ') : 'Formuła: ') + s))); bt.disabled = i >= steps.length - 1; bt.textContent = i >= steps.length - 1 ? 'Gotowe – wynik' : 'Szacuj ▶'; };
  const bt = h('button', { class: 'btn pri', onclick: () => { if (i < steps.length - 1) { i++; show(); } } }, 'Szacuj ▶');
  modal('ƒx Szacuj formułę – ' + xaAddr(K.r, K.c), box, [bt, h('button', { class: 'btn', onclick: () => { i = 0; show(); } }, 'Uruchom ponownie'), h('button', { class: 'btn', onclick: closeModal }, 'Zamknij')], { w: '560px' }); show();
  AXK.steps = steps;
}
/* ---------- wstążka i menu komórki ---------- */
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try {
  const B = (t, ti, f, cls) => h('button', { class: 'btn sm fb ' + cls, title: ti, onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); f(); } }, t);
  const kom = [...document.querySelectorAll('#fmtBar .xrgrp')].find(x => x.title === 'Komentarze');
  if (kom && !kom.querySelector('.axkcb')) kom.append(B('💬 Komentarz z odpowiedziami', 'Wątek: komentarz, odpowiedzi, Rozwiąż (jak nowy Komentarz w Excelu)', axkDlg, 'axkcb'), B('◀💬', 'Poprzedni wątek', () => axkGo(-1), 'axkcp'), B('💬▶', 'Następny wątek', () => axkGo(1), 'axkcn'));
  const ins = [...document.querySelectorAll('#fmtBar .xrgrp')].find(x => x.title === 'Inspekcja formuł');
  if (ins && !ins.querySelector('.axkeb')) ins.append(B('ƒx Szacuj formułę', 'Policz formułę aktywnej komórki krok po kroku', axkEval, 'axkeb'), B('👁 Okno czujki', 'Obserwuj wartości wybranych komórek (także z innych zakładek)', () => axkWatchShow(true), 'axkwb'));
} catch (e) { } return r; }; })();
xaCellItems = (o => function () { const L = o.apply(this, arguments); try { if (Array.isArray(L) && !L.some(it => it && it.t === '💬 Komentarz z odpowiedziami…')) { const i = L.findIndex(it => it && typeof it.t === 'string' && /notatk/i.test(it.t)); const item = { t: '💬 Komentarz z odpowiedziami…', f: () => setTimeout(axkDlg, 0) }; if (i >= 0) L.splice(i + 1, 0, item); else L.push(item); } } catch (e) { } return L; })(xaCellItems);
setTimeout(() => { try { if (S.settings && S.settings.watchOn) axkWatchShow(); } catch (e) { } }, 1500);
(function () { const st = document.createElement('style'); st.textContent = `td.axkth{background-image:linear-gradient(225deg,#7b3fb8 0 7px,transparent 7px)!important}td.axkth.axkok{background-image:linear-gradient(225deg,#b9a3d1 0 7px,transparent 7px)!important}
.axktip{position:fixed;z-index:60;max-width:320px;background:#fff;border:1px solid #7b3fb8;border-left:4px solid #7b3fb8;border-radius:6px;padding:6px 8px;font:12px/1.35 Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.18);pointer-events:none}.axktip .re{margin-left:10px;border-left:2px solid #ddd;padding-left:6px;margin-top:3px}
.axkdlg .axki{padding:6px 8px;border:1px solid #e3dcef;border-radius:6px;margin-bottom:6px;background:#faf7fe}.axkdlg .axki.re{margin-left:18px}.axkta{width:100%;box-sizing:border-box;margin-top:4px}
.axkwatch{position:fixed;right:12px;bottom:56px;z-index:45;width:min(560px,94vw);max-height:40vh;overflow:auto;background:#fff;border:1px solid #9a9a9a;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.2);font:12px Arial,sans-serif}.axkwh{display:flex;gap:6px;align-items:center;padding:5px 8px;background:#f2f2f2;border-bottom:1px solid #ccc;position:sticky;top:0}
.axkwt{width:100%;border-collapse:collapse}.axkwt th,.axkwt td{border-bottom:1px solid #eee;padding:3px 6px;text-align:left}.axkwt tr:hover td{background:#eef5ff;cursor:pointer}.axkwt td.v{font-weight:600}
.axkev div{font:13px/1.6 Consolas,monospace;word-break:break-all}.axkev .cur{background:#fff7c2;padding:2px 4px;border-radius:4px}
@media print{.axkwatch,.axktip{display:none!important}td.axkth{background-image:none!important}}`; document.head.appendChild(st); })();
/* ---------- 4) Widoki niestandardowe (Widok → Widoki niestandardowe…, jak Excel) ----------
   Zapamiętuje pod nazwą: zakładkę, zaznaczoną komórkę, przewinięcie, powiększenie, ukryte kolumny (Praca i arkusze), nagłówki,
   numery wierszy, linie siatki. „Pokaż” przywraca ten wygląd. Wpisy w komórkach bez zmian – to tylko wygląd. */
const AXK_VK = ['ukryte', 'ssHid', 'nohead', 'rowNums', 'nogrid', 'gfs'];
function axkViewTake(name) { const wr = XA.sh() ? XA.sh().wrap : document.getElementById('gridwrap'); const v = { n: name, tab: curTabKey(), sel: XA.ok() ? XA.cur() : null, sl: wr ? wr.scrollLeft : 0, st: wr ? wr.scrollTop : 0, s: {} };
  for (const k of AXK_VK) if (S.settings[k] != null) v.s[k] = JSON.parse(JSON.stringify(S.settings[k])); return v; }
function axkViewShow(v) { try { for (const k of AXK_VK) { if (v.s[k] != null) S.settings[k] = JSON.parse(JSON.stringify(v.s[k])); else delete S.settings[k]; }
    if (!sheetTabsAll().some(t => t.key === v.tab)) toast('Zakładki z tego widoku już nie ma – przywrócono resztę ustawień', 'warn'); save(); try { setGfs(0); } catch (e) { } try { renderSheetTabs(); } catch (e) { }
    if (sheetTabsAll().some(t => t.key === v.tab)) openTab(v.tab); else { try { if (XA.sh()) XA.sh().render(); else renderGrid(true); } catch (e) { } }
    try { document.body.classList.toggle('nohead', !!S.settings.nohead); } catch (e) { }
    setTimeout(() => { try { if (XA.sh()) XA.sh().render(); else renderGrid(true); if (v.sel && XA.ok()) XA.select(Math.min(v.sel.r, XA.nR() - 1), Math.min(v.sel.c, XA.nC() - 1)); const wr = XA.sh() ? XA.sh().wrap : document.getElementById('gridwrap'); if (wr) { wr.scrollLeft = v.sl; wr.scrollTop = v.st; } } catch (e) { } }, 30);
    toast('Widok „' + v.n + '” pokazany', 'ok'); } catch (e) { toast('Nie udało się pokazać widoku', 'warn'); } }
async function axkViews() {
  const L = S.settings.views || []; const list = h('div', { class: 'axkvl' }); let pick = L.length ? 0 : -1;
  const draw = () => { list.innerHTML = ''; if (!L.length) list.append(h('div', { class: 'muted', style: 'padding:8px' }, 'Brak widoków. Ustaw wygląd (zakładka, ukryte kolumny, powiększenie…) i kliknij „Dodaj…”.')); L.forEach((v, i) => list.append(h('div', { class: 'axkvi' + (i === pick ? ' on' : ''), onclick: () => { pick = i; draw(); }, ondblclick: () => { closeModal(); axkViewShow(v); } }, h('b', {}, v.n), h('span', { class: 'muted' }, ' – ' + (sheetTabsAll().find(t => t.key === v.tab) || { t: v.tab }).t)))); };
  draw();
  modal('Widoki niestandardowe', list, [h('button', { class: 'btn pri', onclick: () => { if (pick < 0) return; const v = L[pick]; closeModal(); axkViewShow(v); } }, 'Pokaż'),
    h('button', { class: 'btn', onclick: async () => { closeModal(); const n = await uiPrompt('Nazwa widoku (np. „Praca – tylko dziś”):', ''); if (!n || !String(n).trim()) return; const nm = String(n).trim().slice(0, 40); const V = (S.settings.views || []).filter(x => x.n !== nm); V.push(axkViewTake(nm)); S.settings.views = V.slice(-30); save(); toast('Widok „' + nm + '” zapisany', 'ok'); } }, 'Dodaj…'),
    h('button', { class: 'btn danger', onclick: () => { if (pick < 0) return; L.splice(pick, 1); if (L.length) S.settings.views = L; else delete S.settings.views; save(); pick = L.length ? 0 : -1; draw(); } }, 'Usuń'),
    h('button', { class: 'btn', onclick: closeModal }, 'Zamknij')], { w: '420px' });
}
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrpane[data-p="view"] .xrgrp')][0];
  if (g && !document.querySelector('.axkvb')) g.append(h('button', { class: 'btn sm fb axkvb', title: 'Zapisz i przywracaj wygląd: zakładka, ukryte kolumny, powiększenie (jak Excel)', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); axkViews(); } }, 'Widoki niestandardowe…')); } catch (e) { } return r; }; })();
(function () { const st = document.createElement('style'); st.textContent = '.axkvl{max-height:50vh;overflow:auto;border:1px solid #ddd;border-radius:6px}.axkvi{padding:6px 10px;cursor:pointer;border-bottom:1px solid #eee}.axkvi.on{background:#d9ecdf}'; document.head.appendChild(st); })();
/* ---------- 5) Mini wykresy – wykresy przebiegu w czasie (Wstawianie → Mini wykresy: Liniowy / Kolumnowy / Zysk-strata, jak Excel) ----------
   S.settings.spark = [{tab, type:'line'|'col'|'wl', loc: fkey komórki z wykresem, src:[fkey…]}]. Rysowane tylko na ekranie jako tło komórki
   (bez zmiany wpisu, druku, PDF, Excela). Zmiana liczb w zakresie od razu zmienia wykres. Ctrl+Z cofa dodanie i czyszczenie. MECHANIZM – nie usuwać. */
const axkA1 = s => { const m = String(s || '').trim().toUpperCase().match(/^([A-Z]{1,3})(\d{1,5})$/); if (!m) return null; let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64; return { r: +m[2] - 1, c: c - 1 }; };
function axkSparkSet(nv, label) { const ov = S.settings.spark ? JSON.parse(JSON.stringify(S.settings.spark)) : null; const put = x => { if (x && x.length) S.settings.spark = JSON.parse(JSON.stringify(x)); else delete S.settings.spark; save(); axkSparkApply(); };
  put(nv); undoStack.push({ label, custom: true, view: S.view, undo() { put(ov); }, redo() { put(nv); } }); redoStack.length = 0; }
async function axkSparkAdd(type) { if (!XA.ok()) { toast('Otwórz arkusz i zaznacz liczby'); return; } if (xaRo()) return; const R = XA.rect();
  const horiz = R.r1 > R.r0 || R.c1 === R.c0 ? (R.c1 > R.c0) : true; const rows = horiz ? R.r1 - R.r0 + 1 : 1; const cols = horiz ? 1 : R.c1 - R.c0 + 1;
  if ((horiz ? R.c1 - R.c0 : R.r1 - R.r0) < 1) { toast('Zaznacz co najmniej 2 komórki z liczbami (w wierszu albo kolumnie)'); return; }
  const def = horiz ? xaAddr(R.r0, Math.min(XA.nC() - 1, R.c1 + 1)) : xaAddr(Math.min(XA.nR() - 1, R.r1 + 1), R.c0);
  const a = await uiPrompt('Mini wykres – ' + ({ line: 'liniowy', col: 'kolumnowy', wl: 'zysk/strata' })[type] + '\nZakres danych: ' + xaAddr(R.r0, R.c0) + ':' + xaAddr(R.r1, R.c1) + '\nKomórka na wykres (pierwsza – kolejne ' + (horiz ? 'w dół' : 'w prawo') + '):', def); if (a == null) return;
  const p = axkA1(a); if (!p || p.r >= XA.nR() || p.c >= XA.nC()) { toast('Zły adres komórki (np. ' + def + ')', 'warn'); return; }
  const tab = curTabKey(); const L = (S.settings.spark || []).slice(); let n = 0;
  for (let i = 0; i < (horiz ? rows : cols); i++) { const lr = horiz ? p.r + i : p.r, lc = horiz ? p.c : p.c + i; if (lr >= XA.nR() || lc >= XA.nC()) break; const loc = XA.fkey(lr, lc); if (!loc) continue;
    const src = []; if (horiz) for (let c = R.c0; c <= R.c1; c++) src.push(XA.fkey(R.r0 + i, c) || ''); else for (let r = R.r0; r <= R.r1; r++) src.push(XA.fkey(r, R.c0 + i) || '');
    if (src.includes(loc)) { toast('Komórka na wykres nie może leżeć w zakresie danych', 'warn'); return; }
    for (let j = L.length - 1; j >= 0; j--) if (L[j].tab === tab && L[j].loc === loc) L.splice(j, 1); L.push({ tab, type, loc, src }); n++; }
  if (!n) { toast('Nie można tu wstawić wykresu'); return; } axkSparkSet(L.slice(-500), 'Mini wykres'); toast('Mini wykres wstawiony (' + n + ')', 'ok'); }
function axkSparkClear() { if (!XA.ok() || !S.settings.spark) { toast('Brak mini wykresów'); return; } const R = XA.rect(); const ks = new Set(); for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const k = XA.fkey(r, c); if (k) ks.add(k); } const tab = curTabKey();
  const L = S.settings.spark.filter(s => !(s.tab === tab && ks.has(s.loc))); if (L.length === S.settings.spark.length) { toast('W zaznaczeniu nie ma mini wykresów'); return; } axkSparkSet(L, 'Wyczyść mini wykresy'); toast('Mini wykresy wyczyszczone', 'ok'); }
function axkSparkSvg(type, V, w, h) { const nums = V.filter(v => v != null); if (!nums.length) return null; const n = V.length, pad = 3, W = Math.max(10, w - 2 * pad), H = Math.max(6, h - 2 * pad);
  let mn = Math.min(...nums), mx = Math.max(...nums); if (type === 'col') { mn = Math.min(0, mn); mx = Math.max(0, mx); } if (mx === mn) { mx += 1; mn -= 1; } const y = v => pad + H - (v - mn) / (mx - mn) * H; let g = '';
  if (type === 'line') { const P = []; V.forEach((v, i) => { if (v != null) P.push([(pad + (n === 1 ? W / 2 : i * W / (n - 1))).toFixed(1), y(v).toFixed(1)]); }); g = '<polyline fill="none" stroke="#2e75b6" stroke-width="1.6" stroke-linejoin="round" points="' + P.map(q => q.join(',')).join(' ') + '"/>';
    const hi = nums.indexOf(mx), last = P[P.length - 1]; if (last) g += '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="1.8" fill="#c00000"/>'; }
  else { const bw = W / n; V.forEach((v, i) => { if (v == null) return; const x = (pad + i * bw + bw * 0.12).toFixed(1), ww = Math.max(1, bw * 0.76).toFixed(1);
      if (type === 'wl') { if (v === 0) return; const y0 = pad + H / 2; g += '<rect x="' + x + '" y="' + (v > 0 ? pad : y0 + 0.5).toFixed(1) + '" width="' + ww + '" height="' + (H / 2 - 0.5).toFixed(1) + '" fill="' + (v > 0 ? '#2e75b6' : '#c00000') + '"/>'; }
      else { const y0 = y(0), yv = y(v); g += '<rect x="' + x + '" y="' + Math.min(y0, yv).toFixed(1) + '" width="' + ww + '" height="' + Math.max(0.8, Math.abs(y0 - yv)).toFixed(1) + '" fill="' + (v < 0 ? '#c00000' : '#2e75b6') + '"/>'; } }); }
  return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' + g + '</svg>') + '")'; }
function axkSparkApply() { try { if (!S || S.view !== 'grid') return; const host = XA.sh() ? XA.sh().wrap : document.getElementById('gridwrap'); if (!host) return;
    host.querySelectorAll('.axksp').forEach(td => { td.classList.remove('axksp'); td.style.removeProperty('background-image'); td.style.removeProperty('background-repeat'); td.style.removeProperty('background-size'); delete td.dataset.axksp; });
    const tab = curTabKey(); const L = (S.settings.spark || []).filter(s => s.tab === tab); if (!L.length || !XA.ok()) return; const T = XA.sh() ? XA.sh().tds : G.tds; if (!T) return;
    const need = new Set(); L.forEach(s => { need.add(s.loc); s.src.forEach(k => k && need.add(k)); }); const at = new Map(); const nR = XA.nR(), nC = XA.nC();
    for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) { const k = XA.fkey(r, c); if (k && need.has(k) && !at.has(k)) at.set(k, [r, c]); }
    for (const s of L) { const q = at.get(s.loc); if (!q) continue; const td = T[q[0]] && T[q[0]][q[1]]; if (!td || !td.isConnected) continue;
      const V = s.src.map(k => { const z = at.get(k); return z ? axjNum(XA.txt(z[0], z[1])) : null; }); const b = td.getBoundingClientRect(); const img = axkSparkSvg(s.type, V, Math.round(b.width) || 60, Math.round(b.height) || 18); if (!img) continue;
      td.classList.add('axksp'); td.dataset.axksp = s.type; td.style.backgroundImage = img; td.style.backgroundRepeat = 'no-repeat'; td.style.backgroundSize = '100% 100%'; } } catch (e) { } }
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); if (S.settings && S.settings.spark) try { axkSparkApply(); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); if (S.settings && S.settings.spark) try { axkSparkApply(); } catch (e) { } return r; }; })();
(function () { const o = save; let q = 0; save = function () { const r = o.apply(this, arguments); if (S.settings && S.settings.spark && !q) q = requestAnimationFrame(() => { q = 0; axkSparkApply(); }); return r; }; })();
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrpane[data-p="ins"] .xrgrp')].find(x => /Wykresy/.test(x.title || x.textContent)); const B = (t, ti, f, cl) => h('button', { class: 'btn sm fb ' + cl, title: ti, onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); f(); } }, t);
  if (g && !document.querySelector('.axkspb')) { const G2 = h('span', { class: 'xrgrp axkspg', title: 'Mini wykresy' }, B('〰 Mini: liniowy', 'Mini wykres liniowy w jednej komórce (zaznacz liczby w wierszu)', () => axkSparkAdd('line'), 'axkspb'), B('▮▯ Mini: kolumnowy', 'Mini wykres kolumnowy w jednej komórce', () => axkSparkAdd('col'), 'axkspc'), B('± Mini: zysk/strata', 'Na plus – niebieski, na minus – czerwony', () => axkSparkAdd('wl'), 'axkspw'), B('✕ Wyczyść mini', 'Usuń mini wykresy z zaznaczonych komórek', axkSparkClear, 'axkspx')); g.after(G2); } } catch (e) { } return r; }; })();
(function () { const st = document.createElement('style'); st.textContent = '@media print{.axksp{background-image:none!important}}'; document.head.appendChild(st); })();
/* ---------- 6) Zablokuj komórkę (Narzędzia główne → Format → Zablokuj komórkę, jak Excel) ----------
   Domyślnie każda komórka jest zablokowana (tak jak w Excelu). „Zablokuj komórkę” przełącza zaznaczone komórki na odblokowane (S.settings.ulk {fkey:1}).
   Działa dopiero przy CHRONIONYM arkuszu: wtedy odblokowane komórki można wpisywać, wklejać do nich i cofać (Ctrl+Z), a reszta zostaje zablokowana.
   Bez ochrony arkusza nic się nie zmienia. Zmienić blokadę można tylko przy wyłączonej ochronie. MECHANIZM – nie usuwać. */
AXK.pass = 0;
const axkUl = k => !!(k && S.settings && S.settings.ulk && S.settings.ulk[k]);
const axkAllUl = ks => ks.length > 0 && ks.every(axkUl);
(function () { const oP = protOn; protOn = function (key) { const r = oP.apply(this, arguments); if (!r || !AXK.pass) return r; if (key && key !== curTabKey()) return r; return false; }; })();
function axkPass(ok, fn, self, args, mark) { if (!ok || !S.settings || !S.settings.ulk || !protOn()) return fn.apply(self, args); const t0 = undoStack[undoStack.length - 1]; AXK.pass++; try { return fn.apply(self, args); } finally { AXK.pass--; const t1 = undoStack[undoStack.length - 1]; if (mark && t1 && t1 !== t0) t1.axkUl = 1; } } /* MECHANIZM 10.80 (28.12.2026, ZESTAW pkt 47, Nie usuwać): nowy krok cofania poznajemy po ZMIANIE ostatniego wpisu, nie po długości – przy pełnym stosie (300 kroków, długa zmiana) długość się nie zmienia, a wpis w odblokowanej komórce musi dać się cofnąć Ctrl+Z */
(function () {
  const oA = applyChanges; applyChanges = function (changes) { const p = curPraca(); let ok = false; try { ok = !!p && Array.isArray(changes) && axkAllUl(changes.map(c => c && c.u != null && c.f ? `g|${p.id}|${c.u}|${c.f}` : null)); } catch (e) { } return axkPass(ok, oA, this, arguments, true); };
  const P = SimpleSheet.prototype, oS = P.set; P.set = function (changes) { let ok = false; try { const L = (changes || []).filter(x => x && x.row && x.col); ok = this === XA.sh() && axkAllUl(L.map(x => x.row._new || x.row._sum ? null : this.fmtKey(x.row, x.col))); } catch (e) { } return axkPass(ok, oS, this, arguments, true); };
  const oE = P.edit; P.edit = function () { let ok = false; try { const c = XA.cur(); ok = this === XA.sh() && axkUl(XA.fkey(c.r, c.c)); } catch (e) { } return axkPass(ok, oE, this, arguments); };
  const oG = startEdit; startEdit = function () { let ok = false; try { if (!XA.sh()) { const c = XA.cur(); ok = axkUl(XA.fkey(c.r, c.c)); } } catch (e) { } return axkPass(ok, oG, this, arguments); };
  const oR = xaRo; xaRo = function () { let ok = false; try { if (XA.ok()) { const R = XA.rect(); const ks = []; if ((R.r1 - R.r0 + 1) * (R.c1 - R.c0 + 1) <= 20000) for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) ks.push(XA.fkey(r, c)); ok = axkAllUl(ks); } } catch (e) { } return axkPass(ok, oR, this, arguments); };
  const oU = undoRedo; undoRedo = function (redo) { const st = redo ? redoStack : undoStack, op = st[st.length - 1]; return axkPass(!!(op && op.axkUl), oU, this, arguments); };
})();
function axkLockToggle() { if (!XA.ok()) { toast('Otwórz arkusz i zaznacz komórki'); return; } if (protOn()) { toast('Najpierw wyłącz ochronę arkusza (Format → Nie chroń arkusza)', 'warn'); return; }
  const R = XA.rect(); const ks = []; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const k = XA.fkey(r, c); if (k) ks.push(k); } if (!ks.length) return;
  const unlock = !axkAllUl(ks); const ov = S.settings.ulk ? { ...S.settings.ulk } : null; const nv = { ...(ov || {}) }; for (const k of ks) { if (unlock) nv[k] = 1; else delete nv[k]; }
  const put = x => { if (x && Object.keys(x).length) S.settings.ulk = { ...x }; else delete S.settings.ulk; save(); };
  put(nv); undoStack.push({ label: unlock ? 'Odblokuj komórki' : 'Zablokuj komórki', custom: true, view: S.view, undo() { put(ov); }, redo() { put(nv); } }); redoStack.length = 0;
  toast(unlock ? '🔓 Komórki odblokowane (' + ks.length + ') – przy chronionym arkuszu będzie można je zmieniać' : '🔒 Komórki zablokowane (' + ks.length + ')', 'ok'); }
showContext = (o => function (x, y, items) { try { if (Array.isArray(items) && items.some(it => it && (it.t === 'Chroń arkusz…' || it.t === 'Nie chroń arkusza')) && items.some(it => it && it.hd === 'Organizuj arkusze') && !items.some(it => it && /^(🔒|🔓) Zablokuj komórkę/.test(it.t || ''))) {
  items = items.slice(); const i = items.findIndex(it => it && (it.t === 'Chroń arkusz…' || it.t === 'Nie chroń arkusza')); let lk = true; try { const R = XA.rect(); const ks = []; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) ks.push(XA.fkey(r, c)); lk = !axkAllUl(ks.filter(Boolean)); } catch (e) { }
  items.splice(i + 1, 0, { t: (lk ? '🔒' : '🔓') + ' Zablokuj komórkę' + (lk ? ' ✓' : ''), f: () => axkLockToggle() }); } } catch (e) { } return o.apply(this, arguments); })(showContext);
/* ---------- 7) Fragmentator (Wstawianie → Fragmentator, jak Excel) ----------
   Okienko z przyciskami wszystkich wartości kolumny zaznaczonej komórki. Klik = pokaż tylko tę wartość, Ctrl+klik albo „☑ Wiele” = kilka naraz,
   ✕ = pokaż wszystko. Praca: ten sam filtr co autofiltr (XF.f – dokładne wartości). Arkusze: osobny filtr dokładnych wartości AXK.slc[rodzaj][kolumna]
   (nakładany na wynik zwykłego filtra). Tylko widok – wpisy, druk i Excel bez zmian. Zamknięcie okienka zdejmuje jego filtr. MECHANIZM – nie usuwać. */
AXK.slc = {}; AXK.slcs = [];
(function () { const o = ssViewRows; ssViewRows = function (sh, all) { const res = o.apply(this, arguments); try { const F = AXK.slc[ssKind(sh)]; if (!F || !Object.keys(F).length) return res; const cols = sh.cfg.cols(); const E = Object.entries(F).map(([k, set]) => [cols.find(x => x.k === k), set]).filter(x => x[0]);
  if (!E.length) return res; return res.filter(r => r._new || r.lbl || r._sum || E.every(([c, set]) => set.has(String(ssCellTxt(sh, r, c) || '').trim()))); } catch (e) { return res; } }; })();
function axkSlcVals(sh, col) { const out = new Set(); if (sh) { for (const r of sh.cfg.rows()) { if (r._new || r.lbl || r._sum) continue; out.add(String(ssCellTxt(sh, r, col) || '').trim()); } }
  else { const p = curPraca(); for (const ob of p.obiegi) for (const r of ob.rows) out.add(col.k === 'ob' ? ob.id : (cellText({ ob, r }, col, p) || '')); }
  return [...out].sort((a, b) => a.localeCompare(b, 'pl', { numeric: true })).slice(0, 300); }
function axkSlcSet(s, set) { const sh = XA.sh(); if (s.tab !== curTabKey()) return; if (s.sheet) { const K = AXK.slc[s.kind] = AXK.slc[s.kind] || {}; if (set) K[s.k] = set; else { delete K[s.k]; if (!Object.keys(K).length) delete AXK.slc[s.kind]; } if (sh) ssRefresh(sh); }
  else { if (set) { XF.on = true; XF.f[s.k] = set; } else delete XF.f[s.k]; renderGrid(true); try { fmtSync(); } catch (e) { } } }
function axkSlcCur(s) { return s.sheet ? ((AXK.slc[s.kind] || {})[s.k] || null) : (XF.f[s.k] || null); }
function axkSlcPaint(s) { const set = axkSlcCur(s); s.list.innerHTML = ''; for (const v of s.vals) { const on = !set || set.has(v); s.list.append(h('button', { class: 'axkslb' + (on ? ' on' : ''), title: v || '(puste)', onmousedown: e => e.preventDefault(), onclick: e => {
    let cur = axkSlcCur(s); let nx; if (e.ctrlKey || e.metaKey || s.multi) { nx = new Set(cur ? [...cur] : s.vals); if (cur && nx.has(v)) nx.delete(v); else if (!cur) { nx = new Set(s.vals); nx.delete(v); } else nx.add(v); if (!nx.size || nx.size === s.vals.length) nx = null; } else nx = (cur && cur.size === 1 && cur.has(v)) ? null : new Set([v]);
    axkSlcSet(s, nx); axkSlcPaint(s); } }, v || '(puste)')); }
  s.clr.disabled = !set; }
function axkSlicer() { if (!XA.ok()) { toast('Otwórz arkusz i kliknij komórkę w kolumnie'); return; } const sh = XA.sh(); const { c } = XA.cur(); const col = XA.col(c); if (!col) return;
  const tab = curTabKey(); if (AXK.slcs.some(s => s.tab === tab && s.k === col.k)) { toast('Ten fragmentator już jest otwarty'); return; }
  const vals = axkSlcVals(sh, col); if (vals.length < 2) { toast('W tej kolumnie jest za mało różnych wartości'); return; }
  const name = String(col.t || col.k).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || col.k;
  const s = { tab, k: col.k, sheet: !!sh, kind: sh ? ssKind(sh) : null, vals, multi: false }; s.list = h('div', { class: 'axksll' });
  s.clr = h('button', { class: 'btn sm', title: 'Wyczyść filtr (pokaż wszystko)', onclick: () => { axkSlcSet(s, null); axkSlcPaint(s); } }, '⨯ Filtr');
  const mb = h('button', { class: 'btn sm', title: 'Wybór wielokrotny (jak Ctrl+klik)', onclick: () => { s.multi = !s.multi; mb.classList.toggle('pri', s.multi); } }, '☑ Wiele');
  const n = AXK.slcs.filter(x => x.tab === tab).length;
  s.box = h('div', { class: 'axkslc', style: `right:${16 + n * 210}px` }, h('div', { class: 'axkslh' }, h('b', {}, name), mb, s.clr, h('button', { class: 'btn sm', title: 'Zamknij fragmentator (zdejmuje jego filtr)', onclick: () => axkSlcClose(s) }, '✕')), s.list);
  document.body.append(s.box); AXK.slcs.push(s); axkSlcPaint(s); }
function axkSlcClose(s) { try { if (axkSlcCur(s)) { if (s.tab === curTabKey()) axkSlcSet(s, null); else if (s.sheet) { const K = AXK.slc[s.kind]; if (K) { delete K[s.k]; if (!Object.keys(K).length) delete AXK.slc[s.kind]; } } } } catch (e) { } s.box.remove(); AXK.slcs = AXK.slcs.filter(x => x !== s); }
(function () { const o = openTab; openTab = function () { const r = o.apply(this, arguments); try { const tk = curTabKey(); for (const s of AXK.slcs.slice()) { if (!s.sheet && s.tab !== tk) { axkSlcClose(s); continue; } s.box.style.display = s.tab === tk ? '' : 'none'; if (s.tab === tk) axkSlcPaint(s); } } catch (e) { } return r; }; })();
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrpane[data-p="ins"] .xrgrp')].find(x => /Tabele/.test(x.title || '')); if (g && !document.querySelector('.axkslcb')) g.append(h('button', { class: 'btn sm fb axkslcb', title: 'Przyciski filtra dla kolumny zaznaczonej komórki (jak Excel)', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); axkSlicer(); } }, '▦ Fragmentator')); } catch (e) { } return r; }; })();
(function () { const st = document.createElement('style'); st.textContent = '.axkslc{position:fixed;bottom:44px;width:200px;max-height:46vh;background:#fff;border:1px solid #9bb7d4;border-radius:6px;box-shadow:0 4px 16px rgba(0,0,0,.18);z-index:60;display:flex;flex-direction:column;font-size:12px}.axkslh{display:flex;gap:3px;align-items:center;padding:4px 6px;border-bottom:1px solid #e3eaf2;background:#f3f7fb}.axkslh b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.axkslh .btn{padding:1px 5px;font-size:11px}.axksll{overflow:auto;padding:5px;display:flex;flex-direction:column;gap:3px}.axkslb{border:1px solid #c9d6e3;background:#f7f7f7;color:#777;border-radius:4px;padding:3px 6px;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:inherit}.axkslb.on{background:#dcebf7;color:#14385c;border-color:#7aa7d1}@media print{.axkslc{display:none!important}}'; document.head.appendChild(st); })();
/* ---------- 8) Szybka analiza (Ctrl+Q) – dodatkowe karty jak w Excelu: Formatowanie (paski, skala, ikony), Wykresy, Mini wykresy, Sumy ----------
   Dokłada pozycje do istniejącego menu Szybkiej analizy (agnQuick) – stare pozycje bez zmian. MECHANIZM – nie usuwać. */
showContext = (o => function (x, y, items) { try { if (Array.isArray(items) && items[0] && typeof items[0].hd === 'string' && /^Szybka analiza – /.test(items[0].hd) && !items.some(it => it && it.axkq)) {
  items = items.slice(); const ro = () => { try { return xaRo(); } catch (e) { return false; } };
  items.push({ sep: 1, axkq: 1 }, { hd: 'Formatowanie' }, { t: '▬ Paski danych', f: () => { if (!ro()) axjCfxAdd('bar', 'b'); } }, { t: '🌈 Skala kolorów', f: () => { if (!ro()) axjCfxAdd('scale', 'gyr'); } }, { t: '➚ Zestaw ikon', f: () => { if (!ro()) axjCfxAdd('icon', 'arr'); } },
    { hd: 'Wykresy' }, { t: '📊 Wykres kolumnowy', f: () => xrChart('col') }, { t: '📈 Wykres liniowy', f: () => xrChart('line') },
    { hd: 'Mini wykresy' }, { t: '〰 Liniowy', f: () => setTimeout(() => axkSparkAdd('line'), 0) }, { t: '▮▯ Kolumnowy', f: () => setTimeout(() => axkSparkAdd('col'), 0) }, { t: '± Zysk/strata', f: () => setTimeout(() => axkSparkAdd('wl'), 0) },
    { hd: 'Inne' }, { t: '▦ Fragmentator tej kolumny', f: () => setTimeout(axkSlicer, 0) }, { t: '🔎 Inteligentne wyszukiwanie', f: () => axkSmart() }); } } catch (e) { } return o.apply(this, arguments); })(showContext);
/* ---------- 9) Inteligentne wyszukiwanie (Recenzja → Szczegółowe informacje, jak Excel) ----------
   Otwiera w nowej karcie wyszukiwanie zaznaczonego tekstu w Wikipedii. Nic nie wysyła samo z siebie – tylko po kliknięciu. MECHANIZM – nie usuwać. */
function axkSmart() { if (!XA.ok()) { toast('Zaznacz komórkę z tekstem'); return; } const { r, c } = XA.cur(); const t = String(XA.txt(r, c) || '').replace(/\s+/g, ' ').trim().slice(0, 120); if (!t) { toast('Zaznacz komórkę z tekstem'); return; }
  const u = 'https://pl.wikipedia.org/w/index.php?search=' + encodeURIComponent(t); AXK.lastSmart = u; try { window.open(u, '_blank', 'noopener'); } catch (e) { } }
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrpane[data-p="rev"] .xrgrp')].find(x => /Sprawdzanie/.test(x.title || '')); if (g && !document.querySelector('.axksmb')) g.append(h('button', { class: 'btn sm fb axksmb', title: 'Szczegółowe informacje: wyszukaj tekst zaznaczonej komórki w Wikipedii (nowa karta)', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); axkSmart(); } }, '🔎 Inteligentne wyszukiwanie')); } catch (e) { } return r; }; })();
/* ---------- 10) Pobierz dane: z pliku tekstowego/CSV (Dane → Dane zewnętrzne, jak Excel „Z tekstu/CSV”) ----------
   Wybierasz plik .csv/.txt → podgląd → „Wstaw od zaznaczonej komórki”. Działa jak wklejenie (te same zabezpieczenia, Ctrl+Z cofa).
   Separator rozpoznawany sam (średnik, tabulator, przecinek). Nic nie trafia do sieci. MECHANIZM – nie usuwać. */
function axkCsvParse(txt) { txt = String(txt || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); const first = txt.split('\n').slice(0, 5).join('\n'); const cnt = ch => (first.match(new RegExp(ch === '\t' ? '\t' : '\\' + ch, 'g')) || []).length;
  const sep = cnt('\t') ? '\t' : cnt(';') >= cnt(',') ? ';' : ','; const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i]; if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
    if (ch === '"' && cur === '') { q = true; continue; } if (ch === sep) { row.push(cur); cur = ''; continue; } if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; continue; } cur += ch; }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); } while (rows.length && rows[rows.length - 1].every(x => x === '')) rows.pop(); return { sep, rows }; }
function axkCsvInsert(M) { if (!XA.ok()) { toast('Otwórz arkusz i kliknij komórkę, od której wstawić dane'); return false; } if (xaRo()) return false; const { r, c } = XA.cur(); const w = Math.max(...M.map(a => a.length)); const R = M.slice(0, Math.max(0, XA.nR() - r)).map(a => { const b = a.slice(0, Math.max(0, XA.nC() - c)); while (b.length < Math.min(w, XA.nC() - c)) b.push(''); return b; });
  if (!R.length || !R[0].length) { toast('Brak miejsca na dane od tej komórki'); return false; } XA.select(r, c); XA.write(R); XA.select(r, c, r + R.length - 1, c + R[0].length - 1); toast('Wstawiono dane z pliku: ' + R.length + ' wierszy × ' + R[0].length + ' kolumn (Ctrl+Z cofa)', 'ok'); return true; }
function axkCsvDlg() { const inp = h('input', { type: 'file', accept: '.csv,.txt,.tsv,text/csv,text/plain', style: 'display:none' }); document.body.append(inp);
  inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; let txt = ''; try { const buf = await f.arrayBuffer(); txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { try { txt = new TextDecoder('windows-1250').decode(await f.arrayBuffer()); } catch (e2) { toast('Nie udało się odczytać pliku', 'warn'); return; } }
    const P = axkCsvParse(txt); AXK.csv = P; if (!P.rows.length) { toast('Plik jest pusty'); return; }
    const tb = h('table', { class: 'axkcsvt' }, ...P.rows.slice(0, 12).map(a => h('tr', {}, ...a.slice(0, 10).map(v => h('td', {}, v)))));
    modal('Pobierz dane – ' + f.name, h('div', {}, h('div', { class: 'muted', style: 'margin-bottom:6px' }, 'Wierszy: ' + P.rows.length + ', separator: ' + ({ '\t': 'tabulator', ';': 'średnik', ',': 'przecinek' })[P.sep] + '. Dane trafią od zaznaczonej komórki w prawo i w dół (jak wklejenie).'), h('div', { style: 'max-height:45vh;overflow:auto' }, tb)),
      [h('button', { class: 'btn pri', onclick: () => { closeModal(); axkCsvInsert(P.rows); } }, 'Wstaw od zaznaczonej komórki'), h('button', { class: 'btn', onclick: closeModal }, 'Anuluj')], { w: '640px' }); };
  inp.click(); }
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrpane[data-p="dat"] .xrgrp')].find(x => /Dane zewnętrzne/.test(x.title || '')); if (g && !document.querySelector('.axkcsvb')) g.append(h('button', { class: 'btn sm fb axkcsvb', title: 'Pobierz dane z pliku tekstowego/CSV do arkusza (od zaznaczonej komórki)', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); axkCsvDlg(); } }, '📄 Z tekstu/CSV')); } catch (e) { } return r; }; })();
(function () { const st = document.createElement('style'); st.textContent = '.axkcsvt{border-collapse:collapse;font-size:12px}.axkcsvt td{border:1px solid #ddd;padding:2px 6px;white-space:nowrap;max-width:160px;overflow:hidden;text-overflow:ellipsis}'; document.head.appendChild(st); })();
