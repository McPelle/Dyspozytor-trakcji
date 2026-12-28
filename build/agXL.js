/* MECHANIZM 10.80 „POPRAWKA PRZECHODZI NA KOLEJNE DNI” (dyspozytor 28.12.2026, Nie usuwać):
   Gdy dzień 28/29 jest już zrobiony („＋ Nowy dzień” = kopia 1:1), a dyspozytor potem poprawi coś w 27/28 – wpis (Praca, Położenie, Uwagi, daty…),
   rozmiar / rodzaj / kolor czcionki, wypełnienie, pogrubienie, część tekstu, notatkę – ta sama poprawka przechodzi ŻYWCEM do 28/29 (i dalej do 29/30…),
   ale TYLKO tam, gdzie ta komórka w następnym dniu jest jeszcze kopią (ma to samo, co było przed poprawką).
   Komórka, którą w następnym dniu już zmieniono osobno, zostaje nietknięta (nic nie kasujemy). Plan z Pracy na następny dzień zostaje (pociąg/położenie
   z Pracy nie są nadpisywane). Działa tylko przy wpisie dyspozytora (klawiatura / mysz / wklejanie) w otwartej zakładce dnia. Ctrl+Z cofa też przeniesienie.
   Seria i numer (tożsamość wiersza) nie są przenoszone. */
let AXL_ON = true;
(function () {
  let SH = null, lastIn = 0, busy = false;
  for (const ev of ['keydown', 'pointerdown', 'mousedown', 'touchstart', 'paste', 'input', 'drop', 'cut']) try { addEventListener(ev, e => { if (e && e.isTrusted) lastIn = Date.now(); }, true); } catch (e) { }
  const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d);
  const curDay = () => { try { const k = curTabKey(); return /^y:\d{4}-\d\d-\d\d$/.test(k) && S.sytu && S.sytu[k.slice(2)] && !S.sytu[k.slice(2)]._auto ? k.slice(2) : null; } catch (e) { return null; } };
  const chain = d => { const L = [d]; let x = d; for (let i = 0; i < 70; i++) { x = addDays(x, 1); const o = S.sytu[x]; if (!o || typeof o !== 'object' || o._auto) break; L.push(x); } return L; };
  const SKIP = { lp: 1, ser: 1, nr: 1 };
  const cells = d => { const D = S.sytu[d] || {}, M = {}; const put = (box, pre) => { for (const [id, o] of Object.entries(box || {})) { if (id[0] === '_' || !o || typeof o !== 'object') continue; for (const [k, v] of Object.entries(o)) if (k[0] !== '_' && !SKIP[k] && v != null && v !== '') M[pre + id + '|' + k] = String(v); if (o._c) for (const k of Object.keys(o._c)) if (o._c[k]) M[pre + id + '|' + k + '|#c'] = '1'; } }; put(D, ''); put(D._hala, 'H|'); return M; };
  const fmts = days => { const R = {}; for (const d of days) R[d] = {}; const st = S.fmt || {}; for (const k of Object.keys(st)) { if (!k.startsWith('s|SYTU ')) continue; const d = k.slice(7, 17); if (R[d]) R[d][k.slice(18)] = JSON.stringify(st[k]); } return R; };
  const disp = d => { const M = {}; for (const f of S.fleet || []) for (const k of ['pr', 'pol']) { try { M[f.id + '|' + k] = sytuGet(d, { id: f.id, f }, k) || ''; } catch (e) { } } return M; };
  const build = () => { const d = curDay(); if (!d) { SH = null; return; } const days = chain(d); const data = {}; for (const x of days) data[x] = cells(x); SH = { day: d, sy: S.sytu, fm: S.fmt, days, data, fmt: fmts(days), disp: disp(d) }; };
  const boxOf = (d, hal, mk) => { const D = S.sytu[d]; if (!D) return null; if (!hal) return D; if (!D._hala && mk) D._hala = {}; return D._hala || null; };
  function propagate() {
    if (!AXL_ON || busy || !SH) return 0; if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return 0;
    const d = curDay(); if (d !== SH.day || SH.sy !== S.sytu || SH.fm !== S.fmt) return -1;
    if (Date.now() - lastIn > 5000) return -1; /* tylko zmiana zrobiona przez dyspozytora (nie wczytanie, nie odświeżenie na żywo) */
    const nw = cells(d), od = SH.data[d] || {}; const ch = new Set(); for (const k of new Set([...Object.keys(nw), ...Object.keys(od)])) if (nw[k] !== od[k]) ch.add(k.replace(/\|#c$/, ''));
    const fNow = fmts(SH.days), fOld = SH.fmt; const fch = []; { const a = fNow[d] || {}, b = fOld[d] || {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) fch.push(k); }
    if (!ch.size && !fch.length) return 0;
    let n = 0; busy = true;
    try {
      const nd0 = SH.days.slice(1); const chNext = {}; for (const x of nd0) { const c2 = cells(x), o2 = SH.data[x] || {}; const s = new Set(); for (const k of new Set([...Object.keys(c2), ...Object.keys(o2)])) if (c2[k] !== o2[k]) s.add(k.replace(/\|#c$/, '')); chNext[x] = s; }
      const dNew = disp(d);
      for (const ck of ch) {
        const hal = ck.startsWith('H|'); const rest = hal ? ck.slice(2) : ck; const i = rest.lastIndexOf('|'); const id = rest.slice(0, i), k = rest.slice(i + 1);
        const pp = !hal && (k === 'pr' || k === 'pol'); const f = !hal ? (S.fleet || []).find(x => x.id === id) : null; if (!hal && !f) continue;
        const oldV = pp ? (SH.disp[id + '|' + k] || '') : (od[ck] || ''); const newV = pp ? (dNew[id + '|' + k] || '') : (nw[ck] || '');
        if (oldV === newV) continue;
        for (const x of nd0) {
          if (chNext[x].has(ck)) break; /* w tym dniu ta komórka zmieniła się teraz osobno – nie ruszamy */
          const box = boxOf(x, hal, false); const o = box && box[id]; const cur = (o && o[k] != null) ? String(o[k]) : '';
          if (pp) { if (!cur || cur !== oldV) break; } else if (cur !== oldV) break; /* następny dzień już ma inny wpis – zostaje */
          if (pp && !newV) { try { sytuSet(x, { id, f }, k, ''); } catch (e) { } }
          else { const B = boxOf(x, hal, true); const oo = B[id] = B[id] || {}; if (newV) oo[k] = newV; else delete oo[k]; if (oo._c) { delete oo._c[k]; if (!Object.keys(oo._c).length) delete oo._c; } if (!pp && oo._s) { delete oo._s[k]; if (!Object.keys(oo._s).length) delete oo._s; } if (!Object.keys(oo).length) delete B[id]; if (hal && !Object.keys(B).length) delete S.sytu[x]._hala; }
          n++;
        }
      }
      if (fch.length) { const st = S.fmt || (S.fmt = {});
        for (const fk of fch) { const oldJ = (fOld[d] || {})[fk], newJ = (fNow[d] || {})[fk];
          for (const x of nd0) { const nowX = (fNow[x] || {})[fk], wasX = (fOld[x] || {})[fk]; if (nowX !== wasX) break; if (nowX !== oldJ) break;
            const key = 's|SYTU ' + x + '|' + fk; if (newJ) st[key] = JSON.parse(newJ); else delete st[key]; n++; } } }
    } finally { busy = false; }
    return n;
  }
  window.axlPropagate = propagate; window.axlBuild = build;
  const oS = save; save = function () { let r = 0; try { r = propagate(); } catch (e) { r = -1; } try { if (r !== 0 || !SH || SH.day !== curDay() || SH.sy !== S.sytu || SH.fm !== S.fmt) build(); else if (r === 0) { /* bez zmian w otwartym dniu – stan innych dni mógł się zmienić */ build(); } } catch (e) { SH = null; } return oS.apply(this, arguments); };
  const oR = renderSheet; renderSheet = function () { const r = oR.apply(this, arguments); try { if (!SH || SH.day !== curDay() || SH.sy !== S.sytu || SH.fm !== S.fmt) build(); } catch (e) { SH = null; } return r; };
})();
/* MECHANIZM 10.80 „CAŁA KOMÓRKA = CAŁY TEKST” (dyspozytor 28.12.2026, Nie usuwać): jak w Excelu – gdy zaznaczysz komórki (np. całą kolumnę Uwag)
   i ustawisz rozmiar / rodzaj / kolor / pogrubienie / kursywę / podkreślenie / przekreślenie, zmienia się CAŁY tekst w każdej zaznaczonej komórce –
   także części tekstu wyróżnione wcześniej osobno (np. „ZDEMONTOWANY DŁAWIK” zostawał na 20, gdy kolumnę ustawiono na 22). Inne cechy wyróżnionej części
   (np. czerwony kolor samego „PK” przy zmianie rozmiaru) zostają. Formatowanie części tekstu w trakcie edycji komórki działa jak dotąd. Każda zakładka. */
(function () {
  const RUNP = ['fs', 'ff', 'fc', 'b', 'i', 'u', 's'];
  const strip = (o, props) => { if (!o || !o.rt || !props.length) return o; const rt = {}; for (const [T, L] of Object.entries(o.rt)) { const L2 = []; for (const r of L || []) { if (!Array.isArray(r) || !r[2]) continue; const st = { ...r[2] }; for (const p of props) delete st[p]; if (Object.keys(st).length) L2.push([r[0], r[1], st]); } if (L2.length) rt[T] = L2; } if (Object.keys(rt).length) o.rt = rt; else delete o.rt; return o; };
  window.axlRunStrip = strip;
  const oF = fmtApply; fmtApply = function (label, fn) {
    if (typeof fn !== 'function') return oF.apply(this, arguments);
    const fn2 = function (o) { const touched = new Set(); const px = new Proxy(o || {}, { set(t, k, v) { touched.add(k); t[k] = v; return true; }, deleteProperty(t, k) { touched.add(k); delete t[k]; return true; } });
      const before = JSON.stringify(o || {}); let n = fn.apply(this, [px, ...[].slice.call(arguments, 1)]); if (n === px) n = o; if (!n || typeof n !== 'object') return n;
      if (n !== o) { const b = JSON.parse(before); for (const p of RUNP) if (JSON.stringify(n[p]) !== JSON.stringify(b[p])) touched.add(p); }
      return strip(n, RUNP.filter(p => touched.has(p))); };
    return oF.call(this, label, fn2);
  };
})();
/* 10.80 (Nie usuwać): rodzaj czcionki ustawiony na komórce obejmuje też wyróżnione części tekstu (np. samo „PK”) – wcześniej ogólna reguła Sytuacji
   (Calibri dla wszystkiego w komórce) była silniejsza i części zostawały w Calibri. */
try { const st = document.createElement('style'); st.textContent = '#sheethost.syhost .grid.ss td.fmtff *, #sheethost .grid td.fmtff *, .grid td.fmtff .agmr{font-family:inherit!important}'; document.head.appendChild(st); } catch (e) { }
