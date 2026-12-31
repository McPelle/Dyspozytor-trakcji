/* NADRZĘDNA ZASADA DYSPOZYTORA (23.12.2026) – NIE USUWAĆ: NIE DOTYKAĆ TEGO, CO DZIAŁA. Zmieniać WYŁĄCZNIE to, o co dyspozytor prosi. Przy każdej poprawce porównać wynik (program, druk, PDF, Excel) z poprzednią wersją – poza poprawianą rzeczą ma być 1:1 bez zmian. */
'use strict';
/* ====================== ARKUSZ "PRACA EZT + SA" ====================== */
const FIXED_COLS = [
  { k: 'ob', t: 'Obieg', w: 74, cls: 'ob', fz: 1 },
  { k: 'sl', t: 'Nr służby', w: 58, cls: 'slc', ed: 1, ac: 'sl', fz: 1 },
  { k: 'm1', t: 'Maszynista 1', w: 120, cls: 'm', ed: 1, ac: 'drv', fz: 1 },
  { k: 'rodz', t: 'Rodzaj poc.', w: 50, cls: 'p c bold', plan: 1, fz: 1 },
  { k: 'nr', t: 'Nr poc.', w: 92, cls: 'p c nrc', plan: 1, fz: 1 },
  { k: 'kurs', t: 'Kursuje', w: 50, cls: 'p c bold', plan: 1, fz: 1 },
  { k: 'km', t: 'KM', w: 50, cls: 'p r bold', plan: 1, fz: 1 },
  { k: 'seria', t: 'Seria taboru', w: 112, cls: 'p seria', plan: 1, fz: 1 },
  { k: 'od', t: 'Relacja pociągu – od', w: 136, cls: 'p rel', plan: 1, fz: 1 },
  { k: 'odj', t: 'odj.', w: 48, cls: 'p t', plan: 1, fz: 1 },
  { k: 'do', t: 'Relacja pociągu – do', w: 136, cls: 'p rel', plan: 1, fz: 1 },
  { k: 'prz', t: 'przyj.', w: 48, cls: 'p t', plan: 1, fz: 1 },
  { k: 'uw', t: 'UWAGI PRZEJŚCIA', w: 120, cls: 'p uw', ed: 1, ac: 'tag', fz: 1 },
];
const DATE_W = 104;
const G = { rows: [], cols: [], tds: [], sel: { r: 0, c: 0, ar: 0, ac: 0 }, ed: null, planEdit: true, flags: {}, issues: [], hits: [], hitIdx: -1 };

/* szerokość kolumny dnia rośnie z najdłuższym wpisem (2, 3 jednostki…) */
/* wszystkie dni tej samej szerokości – mieszczą 3 jednostki (np. 64+66+22); dłuższy wpis zmniejsza czcionkę zamiast poszerzać kolumnę */
const DAY_W = 122;
function dayWidth(p, d) { const g = +(S.settings.gfs || 1); return Math.round(DAY_W * g); }
function fitDayText(tds) {
  const list = tds || (G.tds || []).flatMap((row, r) => (row || []).filter((td, c) => td && G.cols[c] && G.cols[c].date));
  const fix = [];
  for (const td of list) {
    if (!td || !td.classList || !td.classList.contains('d')) continue;
    const el = td.firstElementChild && td.firstElementChild.classList.contains('vc') ? td.firstElementChild : null; if (!el) continue;
    fix.push([td, el]);
  }
  // rozmiar ustawia vcFit (tekst wypełnia komórkę); tu tylko korekta, gdy rzeczywista szerokość tekstu jest większa niż komórka
  const meas = fix.map(([td, el]) => [td, el, el.scrollWidth, el.clientWidth]);
  for (const [td, el, sw, cw] of meas) {
    if (!cw || !sw || el.classList.contains('vcw') || !el.style.fontSize) continue;
    const fs = parseFloat(el.style.fontSize) || 19.5, mx = 25 * +(S.settings.gfs || 1);
    if (sw > cw + 1 && fs * (cw - 1) / sw < 10.5 * +(S.settings.gfs || 1)) { td._fx = 1; /* 10.38: nawet mniejsza czcionka się nie mieści → łamiemy, wiersz rośnie */ el.classList.add('vcw'); el.style.fontSize = (13 * +(S.settings.gfs || 1)).toFixed(1) + 'px'; el.innerHTML = el.innerHTML.replace(/([+\/,\-])(?![^<]*>)/g, '$1<wbr>'); td.title = td.title || el.textContent; continue; }
    if (sw > cw + 1) { td._fx = 1; /* agI: komórka zmieniona po narysowaniu */ el.style.fontSize = Math.max(9, Math.floor(fs * (cw - 1) / sw * 10) / 10) + 'px'; td.title = td.title || el.textContent; }
    else if (sw < cw * 0.9 && fs < mx) { td._fx = 1; el.style.fontSize = Math.min(mx, Math.floor(fs * (cw - 4) / sw * 10) / 10) + 'px'; }
  }
}
const FZ_OLD = { rodz: 16, nr: 17, kurs: 16, km: 16, seria: 15, od: 15, odj: 16.5, do: 15, prz: 16.5 }; /* 10.61: rozmiary z 10.59 – rozkład Rodzaj…Przyj. ma teraz jedną czcionkę 17 (skin3d.css); do decyzji o przypięciu kolumn liczymy „jak w 10.59” */
const FZ15 = new Set(Object.keys(FZ_OLD));
function gridCols(p) {
  const hid = new Set(S.settings.ukryte || []);
  const cols = FIXED_COLS.filter(c => !hid.has(c.k)).map(c => ({ ...c }));
  const g = +(S.settings.gfs || 1);
  { const P = curPraca(); const fk = P ? P.id + ':' + P.obiegi.reduce((n, o) => n + o.rows.length, 0) + ':' + P.obiegi.length : ''; if (G._fitK !== fk) { G._fitK = fk; G.fitW = {}; G._fitTry = null; if (G._fitC === undefined) { G._fitC = {}; try { G._fitC = JSON.parse(localStorage.getItem('dtFitC') || '{}') || {}; } catch (e) { } } const e = P && (G._fitC[P.id + '@' + g] || G._fitC[P.id]); if (e && e.g === g && document.fonts.status === 'loaded') { G.fitW = { ...e.w }; G._fitTry = e; } } } // inne dane (import / cofnij) → szerokości od nowa
  /* MECHANIZM 10.84 „TE SAME KOLUMNY W KAŻDEJ PRACY” (dyspozytor 31.12.2026: grudzień D/C miał szersze kolumny niż styczeń – ciaśniej). Szerokość WSZYSTKICH kolumn Pracy
     (Rodzaj, Nr, Kurs, km, Seria, Relacja od / do, Odj., Przyj., Służba, Maszynista, Uwagi …; Obieg, UWAGI PRZEJŚCIA i dni – stałe, takie same wszędzie) = największa zmierzona w KTÓREJKOLWIEK Pracy (grudzień, styczeń, każda następna) przy tym samym powiększeniu.
     Tylko wygląd (pamięć przeglądarki dtFitC), dane użytkownika nietknięte; kolumny ustawione ręcznie (przeciągnięcie) – jak dotąd. Nie usuwać. */
  try { const C = G._fitC || {}; const F = (G.fitW ||= {}); for (const key in C) { const e = C[key]; if (!e || e.g !== g || !e.w) continue; for (const k in e.w) if (e.w[k] > (F[k] || 0)) F[k] = e.w[k]; /* wszystkie kolumny – też pomiary do przypięcia (_0, _s), żeby przypięte kolumny były te same co w grudniu */ } } catch (e) { }
  for (const c of cols) if (G.fitW && G.fitW[c.k] > c.w) c.w = G.fitW[c.k];
  // zamrożenie adaptacyjne: na wąskim ekranie (laptop) zamrażamy tyle kolumn, ile się mieści,
  // tak aby zawsze było widać co najmniej kilka dni – reszta kolumn przewija się razem z dniami
  const wr = document.getElementById('gridwrap'); const cw = (wr && wr.clientWidth) || window.innerWidth;
  const limit = S.settings.fzAll ? 1e9 : Math.max(cw * 0.5, cw - 3 * DAY_W * g);
  let left = 0, stop = false;
  /* 10.60 MECHANIZM: czcionka rozkładu 15→16 poszerza kolumny o kilka px – o tym, które kolumny są przypięte, decyduje szerokość „jak przy 15” (wd0 – tylko Seria / Relacja od / do),
     żeby po łatce przypięte zostało dokładnie to samo co przed nią (np. UWAGI PRZEJŚCIA). Nie usuwać. */
  const FZ_B = Object.fromEntries(FIXED_COLS.map(c => [c.k, c.w])); let lim0 = 0; const F0 = G.fitW || {};
  const wd0 = c => (FZ15.has(c.k) && !c.userW && c.w > FZ_B[c.k]) ? Math.max(FZ_B[c.k], Math.min(c.w, F0['_0' + c.k] || Math.ceil((c.w - 12) * FZ_OLD[c.k] / 17 + 12))) /* 10.61: nigdy nie więcej niż w 10.59 → przypięte zostaje CO NAJMNIEJ to samo (np. UWAGI PRZEJŚCIA nie odpada) */ : c.w; // szerokość „jak przy 15” – zmierzona w fitCols (_0…)
  for (const c of cols) { if (!c.fz) continue; const wd = wd0(c); if (stop || (lim0 + wd > limit && c.k !== 'ob')) { stop = true; c.fz = 0; continue; } c.left = left; left += c.w; lim0 += wd; }
  G.fzCut = stop;
  // kolumny zamrożone muszą być ciągłe – przenieś je na początek zachowując kolejność
  const fz = cols.filter(c => c.fz), rest = cols.filter(c => !c.fz);
  for (const d of pracaDates(p)) if (!hid.has('d:' + (p && p.id) + ':' + d) /* 10.77: dzień ukryty (Ukryj kolumny, jak Excel) – tylko widok, dane nietknięte */) rest.push({ k: 'd:' + d, date: d, t: shortDate(d), w: dayWidth(p, d), cls: 'd', ed: 1, ac: 'veh' });
  // szerokości ustawione ręcznie (przeciągnięcie krawędzi nagłówka, jak w Excelu)
  const CW = S.settings.colW || {}; for (const c of [...fz, ...rest]) { const w = CW[c.k] || (c.date && CW.date); if (w) { c.w = Math.round(w * g); c.userW = 1; } }
  /* MECHANIZM 10.84 „KURSUJE = SZEROKOŚĆ GODZINY” (dyspozytor 31.12.2026): kolumna Kursuje (D / C – jedna litera) ma tę samą szerokość co odj. / przyj.
     (większa z nich), w każdej Pracy. Gdy nagłówek „Kursuje” się nie mieści – „Kurs.”. Kolumna ustawiona ręcznie (przeciągnięcie) – jak dotąd. Nie usuwać. */
  try { const kc = [...fz, ...rest].find(c => c.k === 'kurs'); const tw = Math.max(...[...fz, ...rest].filter(c => c.k === 'odj' || c.k === 'prz').map(c => c.w), 0);
    if (kc && tw > 0 && !kc.userW) { const d = tw - kc.w; kc.w = tw; if (kc.fz) { let on = false; for (const c of fz) { if (on) c.left += d; if (c === kc) on = true; } }
      const th = document.querySelector('#gridwrap thead tr.h1 th[data-hc]'); const cx = gridCols.cx || (gridCols.cx = document.createElement('canvas').getContext('2d')); let need = 0;
      if (th) { const cs = getComputedStyle(th); cx.font = cs.font; const t = cs.textTransform === 'uppercase' ? 'KURSUJE' : 'Kursuje'; need = cx.measureText(t).width + t.length * (parseFloat(cs.letterSpacing) || 0) + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + 2; }
      if (need > kc.w) kc.t = 'Kurs.'; } } catch (e) { }
  return [...fz, ...rest];
}
/* kolejność przy zjazdach: zjazd na GP, zjazd do Cisowej | wyjazd z Cisowej, wyjazd z GP
   (gruba podwójna kreska między zjazdami a wyjazdami, gdy w bloku są oba punkty) */
const depotOf = x => /cis/i.test(x || '') ? 'cis' : /post|\bGP\b/i.test(x || '') ? 'gp' : '';
function depotOrder(rows) {
  const out = []; const mark = new Set(); let i = 0;
  while (i < rows.length) {
    const isDep = r => !/^R/i.test(r.rodz || '') && (depotOf(r.od) || depotOf(r.do));
    if (!isDep(rows[i])) { out.push(rows[i++]); continue; }
    let j = i; while (j < rows.length && isDep(rows[j])) j++;
    const blk = rows.slice(i, j);
    const rank = r => { const zj = !!depotOf(r.do) && !depotOf(r.od); const dp = depotOf(zj ? r.do : r.od) || depotOf(r.do); return zj ? (dp === 'gp' ? 0 : 1) : (dp === 'cis' ? 2 : 3); };
    const ranks = new Set(blk.map(rank)), deps = new Set(blk.map(r => depotOf(r.do) || depotOf(r.od)));
    if (deps.has('gp') && deps.has('cis') && blk.length > 1) {
      const srt = blk.map((r, k) => ({ r, k, q: rank(r) })).sort((a, b) => a.q - b.q || a.k - b.k).map(x => x.r);
      const lastZj = [...srt].reverse().find(r => rank(r) <= 1);
      if (lastZj && (ranks.has(2) || ranks.has(3))) mark.add(lastZj);
      out.push(...srt);
    } else out.push(...blk);
    i = j;
  }
  return { rows: out, sep: mark };
}
/* ---------- grupowanie obiegów (Excel: Dane → Grupuj, przyciski −/+) ---------- */
const obLabel = row => `<div class="obv" data-ob="${esc(row.ob.id)}"><span>${esc(row.ob.id)}</span></div>`;
function obZwiniety() { return false; } /* zwijanie obiegów usunięte – obiegi zawsze widoczne w całości */
function obZwin(id, on, all) {
  const p = curPraca(); if (!p) return; const z = ((S.settings.zwin ||= {})[p.id] ||= []);
  const ids = all ? p.obiegi.map(o => o.id) : [id];
  for (const x of ids) { const i = z.indexOf(x); if (on && i < 0) z.push(x); if (!on && i >= 0) z.splice(i, 1); }
  if (!z.length) delete S.settings.zwin[p.id];
  const keepOb = G.rows[G.sel.r] && G.rows[G.sel.r].ob;
  save(); renderGrid(true);
  if (keepOb) { const ri = G.rows.findIndex(x => x.ob === keepOb); if (ri >= 0) setSel(ri, G.sel.c); }
  toast(all ? (on ? 'Zwinięto wszystkie obiegi' : 'Rozwinięto wszystkie obiegi') : `${id}: ${on ? 'zwinięty' : 'rozwinięty'}`);
}
function buildRows(p) {
  const out = [];
  for (const ob of p.obiegi) {
    const o = ob.manual ? { rows: ob.rows } : depotOrder(ob.rows); if (o.rows.some((r, i) => r !== ob.rows[i])) ob.rows = o.rows.slice(); // dane w tej samej kolejności co na ekranie (wstawianie, przesuwanie, służba w dół)
    const isEzt = ob.rows.some(r => /EN\d|\dWE/i.test(r.seria || ''));
    const zw = obZwiniety(p, ob.id) && o.rows.length > 0;
    if (zw) { // obieg zwinięty (jak grupa w Excelu): sam wiersz podsumowania albo pierwszy kurs
      if (S.settings.sumRows !== false && isEzt) out.push({ ob, r: { uid: 'Σ' + ob.id, kurs: 'H', rodz: '', km: 0, sum: true }, sum: true, first: true, last: true, zw: true });
      else out.push({ ob, r: o.rows[0], first: true, last: true, zw: true });
      continue;
    }
    o.rows.forEach((r, i) => out.push({ ob, r, first: i === 0, last: false, zsep: !!(o.sep && o.sep.has(r)) }));
    if (S.settings.sumRows !== false && isEzt) out.push({ ob, r: { uid: 'Σ' + ob.id, kurs: 'H', rodz: '', km: 0, sum: true }, sum: true, first: false, last: true });
    else out[out.length - 1].last = true;
  }
  return typeof xfFilterRows === 'function' ? xfFilterRows(out, p) : out;
}
/* wartość komórki jako dane (do wypełniania): wiersz Σ i „X” (nie kursuje) to nie dane */
function dataVal(row, col, p) { if (!row || row.sum) return ''; if (col.date && !runsOn(row.r, col.date)) return ''; return cellText(row, col, p); }
const isSumTxt = v => /^\S+: [\d\s]+ \(\+[\d\s]+\)/.test(v) || /^Σ km/.test(v);
function isEditable(row, col) {
  if (row.sum) return false;
  if (col.date) return runsOn(row.r, col.date);
  if (col.ed) return true;
  return !!(col.plan && G.planEdit);
}
function cellText(row, col, p) {
  const r = row.r;
  if (row.sum) { if (col.date) return sumDay(row.ob, col.date, p).txt; return col.k === 'm1' ? 'Σ km od P1' : col.k === 'km' ? fmtKm(row.ob.rows.reduce((a, x) => a + (+x.km || 0), 0)) : ''; }
  if (col.k === 'ob') return row.first ? row.ob.id : '';
  if (col.date) return runsOn(r, col.date) ? getCell(p, r.uid, col.date) : 'X';
  if (col.k === 'km') return r.km ? String(Math.round(r.km)) : '';
  return r[col.k] ?? '';
}
/* każde nazwisko własnym, stałym kolorem (wg kolejności na liście maszynistów) */
const _nameCol = new Map();
const NAME_HUES = [0, 215, 130, 32, 285, 185, 330, 55, 245, 160, 15, 200, 305, 95, 265, 170, 345, 75, 230, 145];
function nameColor(n) {
  const k = n.toUpperCase(); if (_nameCol.has(k)) return _nameCol.get(k);
  if (!_nameCol.size) { const all = new Set(S.drivers.map(d => d.toUpperCase())); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) [r.m1, r.m2].join('/').split('/').map(x => x.trim().toUpperCase()).filter(x => x && x !== 'X').forEach(x => all.add(x)); _nameOrder = [...all].sort(); }
  let i = _nameOrder.indexOf(k); if (i < 0) { _nameOrder.push(k); i = _nameOrder.length - 1; }
  const hue = NAME_HUES[i % NAME_HUES.length], v = Math.floor(i / NAME_HUES.length) % 3;
  const c = { fg: `hsl(${hue} ${[85, 70, 95][v]}% ${[30, 24, 36][v]}%)`, bg: `hsl(${hue} 90% ${[92, 86, 95][v]}%)`, bd: `hsl(${hue} 70% 55%)` };
  _nameCol.set(k, c); return c;
}
let _nameOrder = [];
/* dyspozytorzy – każdy stały, wyraźnie inny kolor (można zmienić w Ustawieniach) */
const DYSP_PAL = ['#c8102e', '#0b5ed7', '#1a8a2e', '#7b2cbf', '#d9480f', '#008b8b', '#b8860b', '#c2185b', '#37474f', '#5d4037', '#1d3f8f', '#6a8e00', '#a0522d', '#00838f', '#8e24aa', '#ad1457', '#2e7d32', '#e65100', '#283593', '#4e342e'];
function dyspList() { return [...new Set([S.settings.dyspozytor, ...(S.settings.dyspozytorzy || []), ...S.fuel.map(f => f.dysp)].filter(Boolean).map(x => x.trim().toUpperCase()))].sort((a, b) => a.localeCompare(b, 'pl')); }
const DYSP_FIX = ['GÓRSKI', 'MISZTALEWSKA', 'ROPELA', 'ROSADA', 'CIEMIŃSKI'];
// każdy dyspozytor dostaje na stałe własny kolor (bez limitu): najpierw z palety, potem kolejne odcienie co 137,5°
function dyspHsl(i) { const hh = (i * 137.508) % 360, s = .72, l = .36, a = s * Math.min(l, 1 - l), f = k => { const kk = (k + hh / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(kk - 3, 9 - kk, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
function dyspColor(n) {
  if (!n) return '#333'; const k = n.trim().toUpperCase(); if (!k) return '#333'; const st = S.settings || (S.settings = {}), ov = st.dyspCol || {};
  if (ov[k] && /^#[0-9a-f]{3,8}$/i.test(ov[k])) return ov[k];
  const A = st.dyspAuto || (st.dyspAuto = {}); if (A[k]) return A[k];
  const fi = DYSP_FIX.indexOf(k); if (fi >= 0) return DYSP_PAL[fi];
  const used = new Set([...DYSP_PAL.slice(0, DYSP_FIX.length), ...Object.values(A), ...Object.values(ov)].map(x => String(x).toLowerCase()));
  let c = DYSP_PAL.find(x => !used.has(x)); for (let i = 1; !c && i < 5000; i++) { const x = dyspHsl(i); if (!used.has(x)) c = x; }
  A[k] = c || '#333'; clearTimeout(dyspColor._t); dyspColor._t = setTimeout(() => { try { save(); } catch (e) { } }, 400); return A[k];
}
function dyspSpan(n) { if (!n) return ''; const c = dyspColor(n); return `<span class="dy" style="color:${c}"><i style="background:${c}"></i>${esc(n.toUpperCase())}</span>`; }
/* służba w kolorze swojego maszynisty */
/* każda służba ma swój stały kolor; maszynista przy służbie dostaje kolor tej służby */
const _slCol = new Map();
const SL_PAL = ['#d00000', '#0050d0', '#008a00', '#8e24aa', '#e67e00', '#00838f', '#6d4c41', '#e91e63', '#1a237e', '#689f38', '#b8860b', '#5e35b1', '#ad1457', '#00695c', '#bf360c', '#0288d1', '#827717', '#c51162', '#37474f', '#2e7d32', '#ff6f00', '#283593', '#8d6e63', '#6a1b9a', '#00acc1', '#9e9d24', '#880e4f', '#455a64'];
/* każdy obieg ma swój kolor (ten sam w D i w C) – dla kresek w pustych służbach / nazwiskach */
const OB_PAL = ['#d00000', '#0050d0', '#008a00', '#8e24aa', '#e67e00', '#00838f', '#6d4c41', '#e91e63', '#1a237e', '#689f38', '#b8860b', '#5e35b1', '#00695c', '#bf360c', '#0288d1', '#c51162', '#37474f', '#827717'];
/* GENERATOR KOLORÓW – każda nowa służba / obieg dostaje własny, wyraźny kolor, maksymalnie różny od już użytych
   (czytelny na białym tle: ciemne, nasycone barwy). Kolor jest zapamiętywany na stałe. */
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function hslHex(hh, s, l) { s /= 100; l /= 100; const k = n => (n + hh / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); }
function colDist(a, b) { const [r1, g1, b1] = hexRgb(a), [r2, g2, b2] = hexRgb(b); const rm = (r1 + r2) / 2; const dr = r1 - r2, dg = g1 - g2, db = b1 - b2; return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db); }
const lumi = h => { const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
// tylko barwy dobrze czytelne na białym tle (kontrast ≥ 4,5:1), wyraźnie nasycone
const _genCands = (() => { const o = []; for (let hh = 0; hh < 360; hh += 5) for (const [s, l] of [[100, 42], [90, 36], [85, 30], [75, 24], [95, 48]]) { const c = hslHex(hh, s, l); if (1.05 / (lumi(c) + 0.05) >= 4.5) o.push(c); } return o; })();
function genDistinctColor(used) {
  let best = null, bd = -1;
  for (const c of _genCands) { let md = 1e9; for (const u of used) { const d = colDist(c, u); if (d < md) md = d; } if (md > bd) { bd = md; best = c; } }
  return best;
}
// kolor nr i z palety bazowej, a po jej wyczerpaniu – wygenerowany, najbardziej odróżniający się od poprzednich
function paletteColor(PAL, i, cache) {
  if (i < PAL.length) return PAL[i];
  while (cache.length <= i - PAL.length) cache.push(genDistinctColor([...PAL, ...cache]));
  return cache[i - PAL.length];
}
const _slGen = [], _obGen = [];
function obColor(id) {
  const ix = (S.settings.obIdx ||= {}); const k = String(id);
  if (ix[k] == null) {
    // kolejność obiegów jak w pracach – PKM 1 dostaje ten sam kolor w D i w C
    const all = []; for (const p of S.prace) for (const o of (p.obiegi || [])) if (!all.includes(o.id)) all.push(o.id);
    let n = Object.keys(ix).length; for (const o of all) if (ix[o] == null) ix[o] = n++;
    if (ix[k] == null) ix[k] = n; save();
  }
  return paletteColor(OB_PAL, ix[k], _obGen);
}
function slColor(sl) {
  const k = String(sl || '').trim(); if (!k) return '#000'; if (_slCol.has(k)) return _slCol.get(k);
  const ov = (S.settings.slCol || {})[k]; if (ov && /^#[0-9a-f]{3,8}$/i.test(ov)) { _slCol.set(k, ov); return ov; }
  const ix = S.settings.slIdx || (S.settings.slIdx = {});
  if (!Object.keys(ix).length) { const set = new Set(); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) String(r.sl || '').split('/').map(x => x.trim()).filter(Boolean).forEach(x => set.add(x)); [...set].sort((a, b) => (parseInt(a) || 1e9) - (parseInt(b) || 1e9) || a.localeCompare(b)).forEach((x, n) => ix[x] = n); }
  if (ix[k] == null) { ix[k] = Object.keys(ix).length; save(); } // nowa służba – kolejny wolny kolor, stały na zawsze
  const i = ix[k];
  const c = paletteColor(SL_PAL, i, _slGen); _slCol.set(k, c); return c;
}
const slParts = s => String(s || '').split('/').map(x => x.trim()).filter(Boolean);
function slSpanAll(sl) { return slParts(sl).map(x => `<span class="nm slc" style="color:${slColor(x)};--c:${slColor(x)}">${esc(x)}</span>`).join('<b class="nsep sls"> / </b>'); } /* 10.27: „12 / 13” */
function namesBySl(txt, sl) { const S_ = slParts(sl); return String(txt).split('/').map((n, i) => { n = n.trim(); if (!n || n === 'X') return esc(n); const s = S_[Math.min(i, S_.length - 1)]; return s ? `<span class="nm slc" style="color:${slColor(s)};--c:${slColor(s)}">${esc(n)}</span>` : nameSpan(n); }).join('<b class="nsep">/</b>'); }
/* „51-KOWALSKI” / „51 – Kowalski” w kolumnie Maszynista: inna służba (51) i maszynista tylko w tym kursie */
const MX_SL_RE = /^(\d{1,4}[A-Z]?)\s*[-–—]\s*(\S.*)$/i;
function mxSplit(n) { const m = MX_SL_RE.exec(String(n || '').trim()); return m ? { sl: m[1].toUpperCase(), name: m[2].trim() } : null; }
function mxSpanAll(txt) { return String(txt).split('/').map(n => { n = n.trim(); const x = mxSplit(n); return x ? `<span class="nm slc" style="color:${slColor(x.sl)};--c:${slColor(x.sl)}">${esc(n)}</span>` : nameSpan(n); }).join('<b class="nsep">/</b>'); }
function slSpan(sl, m) { if (!sl) return ''; const n = String(m || '').split('/')[0].trim(); if (!n || n === 'X') return esc(sl); return `<span class="nm slc" style="color:${slColor(slParts(sl)[0])};--c:${slColor(slParts(sl)[0])}">${esc(sl)}</span>`; }
/* zjazdy/wyjazdy: Gdynia Postojowa = niebieski, Gdynia Cisowa = fioletowy (cały wiersz) */
function depotCls(r) { if (/połud|polud/i.test((r.od || '') + ' ' + (r.do || ''))) return 'zgdp'; const t = x => /cis/i.test(x || '') ? 'zcis' : /post|\bGP\b/i.test(x || '') ? 'zpost' : ''; return t(r.do) || t(r.od); }
function nameSpan(n) { if (!n || n === 'X') return esc(n); const c = nameColor(n); return `<span class="nm" style="color:${c.fg}">${esc(n)}</span>`; }
/* wiersz podsumowania obiegu: km od ostatniego P1 dla jednostek wpisanych w obiegu (stan na koniec dnia) */
const kmI = n => NF0.format(Math.round(n));
/* licznik narastający pojazdu (jak w Excelu): suma km z obsadzonych kursów dzień po dniu, od ostatniego P1/PK
   (komórka z P1/PK/PK+PM w Pracy, wpis PK w PK+PH lub P1 w ewidencji); X / puste / inny pojazd = nie liczy się */
function vehRunKm(id, d) {
  const U = fleetUsage().get(id) || {}; let reset = '';
  // dopiski w komórce Pracy (np. „1250+1367-OBA PK!”) NIE zerują licznika – zeruje tylko P1/PK wpisany w PK+PH lub w ewidencji
  try { for (const e of MECH.veh(id) ? MECH.events(id, 'P1') : []) if (e.d < d && e.d >= reset && !e.praca) reset = addDays(e.d, 1); } catch (e) {}
  for (const [mon, rows] of Object.entries(S.pkph || {})) { const r = rows[id]; if (!r) continue; for (const [day, v] of Object.entries(r)) { const ds = `${mon}-${pad(+day)}`; if (/\bPK\b|\bP1\b/i.test(String(v)) && ds < d && addDays(ds, 1) > reset) reset = addDays(ds, 1); } }
  let cum = 0, days = 0, first = null; for (const [dd, x] of Object.entries(U).sort((a, b) => a[0].localeCompare(b[0]))) if (dd >= reset && dd <= d) { cum += x.km; days++; if (!first) first = dd; }
  const C = kmpkC(id); if (C) { const cd = Object.keys(C).filter(x => x >= reset && x <= d && isFinite(+C[x])).sort().pop(); if (cd) { cum = +C[cd]; for (const [dd, x] of Object.entries(U)) if (dd > cd && dd <= d) cum += x.km; } }
  return { cum, days, from: first, reset };
}
function runSv(t, dk, R, note) {
  return `<div class="sv unk run" title="${esc(t)} – licznik narastający: ${kmI(R.cum)} km${R.from ? ' od ' + plDate(R.from) : ''}${R.reset ? ' (po P1/PK)' : ''}, ${R.days} dn.\nTen dzień: +${kmI(dk)} km (tylko kursy, w których pojazd jest wpisany; X / puste / inny pojazd nie liczą się)\n${esc(note)}"><span>${esc(t)}</span> <b>${kmI(R.cum)}</b><i>+${kmI(dk)}</i></div>`;
}
const km1 = n => NF1.format(Math.round((+n || 0) * 10) / 10);
/* rozpiska dnia dla pojazdu: które kursy się liczą i ile km (dokładnie, jak w planie) */
function dayKmList(inf, p, d, t) {
  const L = inf.rows.filter(r => vehTokens(getCell(p, r.uid, d)).includes(t));
  if (!L.length) return '';
  const tot = L.reduce((a, r) => a + (+r.km || 0), 0);
  const sw = (inf.swaps || []).filter(x => x.t === t); const tot2 = tot + sw.reduce((a, x) => a + x.km, 0);
  return `\n— Ten dzień w obiegu: ${L.length} kurs${L.length === 1 ? '' : L.length < 5 ? 'y' : 'ów'}${sw.length ? ' + podmiana' : ''}, ${km1(tot2)} km (≈ ${kmI(tot2)}) —\n` + L.map(r => `${r.nr} ${r.od} ${r.odj} → ${r.do} ${r.prz}: ${km1(r.km)} km`).join('\n') + sw.map(x => '\n' + swapTxt(x)).join('');
}
/* 10.58 MECHANIZM (21.12.2026, dyspozytor): tylko przy włączonym „Liczniku km od PK” – w żółtym wierszu „stan na koniec dnia” JEDNA linijka na jednostkę:
   „1450: 340 → 820/1700 · do 28/12/2026” = km tego dnia → km od PK / limit · termin. Czerwone: ≤200 km do limitu albo termin minął. Wyłączony = po staremu.
   Tekst do kopiowania/Excela (txt) bez zmian. */
function sumL54(id, t, dk, used, cyc, st, d) { try {
  if (typeof lic54On !== 'function' || !lic54On() || !lic54Id(id) || !cyc || !cyc.km) return '';
  const pd = x => x ? x.slice(8, 10) + '/' + x.slice(5, 7) + '/' + x.slice(0, 4) : ''; const rk = cyc.km - used <= 200, rd = !!(st.due && d >= st.due);
  return `<span class="s54">${esc(t)}: <i>${kmI(dk)}</i> → <b${rk ? ' class="l54r"' : ''}>${kmI(used)}/${kmI(cyc.km)}</b>${cyc.dni && st.due ? ` · <em${rd ? ' class="l54r"' : ''}>do ${pd(st.due)}</em>` : ''}</span>`;
} catch (e) { return ''; } }
function sumDay(ob, d, p) {
  const inf = obiegDayInfo(p, ob, d); const out = []; const txt = [];
  for (const t of inf.veh) {
    const id = resolveVeh2(t); const f = id && MECH.veh(id);
    const dk = inf.kmBy.get(t) || 0;
    if (!f) { const R = vehRunKm(resolveVeh2(t) || t, d); out.push(runSv(t, dk, R, 'pojazd spoza ewidencji taboru – dopisz alias w karcie pojazdu, aby liczyć od P1 z ewidencji' + dayKmList(inf, p, d, t))); txt.push(`${t}: ${Math.round(R.cum)} (+${Math.round(dk)})`); continue; }
    const st = MECH.status(id, 'P1', d); const cyc = st && st.cyc;
    if (!st || st.kmLeft == null) { const R = vehRunKm(id, d); out.push(runSv(t, dk, R, 'brak daty/licznika ostatniego P1 w ewidencji – liczone od ostatniego P1/PK wpisanego w Pracy lub PK+PH (Ctrl+0 = zerówka)' + dayKmList(inf, p, d, t))); txt.push(`${t}: ${Math.round(R.cum)} (+${Math.round(dk)})`); continue; }
    const used = Math.max(0, Math.round(cyc.km - st.kmLeft)); const dd = st.dniLeft != null ? cyc.dni - st.dniLeft : null;
    const lim = st.kmLim != null ? st.kmLim : st.kmLeft;
    out.push(`<div class="sv ${st.lv}" title="${esc(id)} – P1 co ${kmI(cyc.km)} km${cyc.kmTol ? ' (+' + cyc.kmTol + '%)' : ''}${cyc.dni ? ' / ' + cyc.dni + ' dni' : ''}\nOd ostatniego P1 (${st.last ? plDate(st.last) : '?'}): ${kmI(used)} km${dd != null ? ', ' + dd + ' dni' : ''}\nZostało: ${kmI(lim)} km\n${esc(st.parts.join(' · '))}${esc(dayKmList(inf, p, d, t))}">${sumL54(id, t, dk, used, cyc, st, d) || `<span>${esc(t)}</span> <b>${kmI(used)}</b>${dd != null ? `<i>${dd}d</i>` : ''}`}<u style="width:${Math.min(100, Math.round(used / cyc.km * 100))}%"></u></div>`);
    txt.push(`${t}: ${used}`);
  }
  inf.veh.forEach((t, i) => { const id = resolveVeh2(t) || t; const C = S.kmpk && S.kmpk[id]; if (C && C[d] != null && out[i]) out[i] = out[i].replace('<div class="sv ', '<div class="sv kman ').replace('" title="', '" title="✎ Wpis ręczny: ' + kmI(+C[d]) + ' km na koniec dnia (Delete – liczy program)\n'); });
  if (!out.length) out.push(inf.rows.length ? `<div class="sv none" title="Brak pojazdu w obiegu tego dnia – nic się nie dolicza\nPlan obiegu: ${kmI(inf.km)} km">—</div>` : '');
  return { html: out.join(''), txt: txt.join('; ') };
}
// pojazd w komórce dnia: bez „kafelka”, tekst wypełnia komórkę, idealnie wyśrodkowany (1, 2 lub 3 jednostki); ręczny rozmiar czcionki ma pierwszeństwo
/* 10.60 MECHANIZM (22.12.2026, dyspozytor): numery pojazdów wpisywane w dni Pracy – czcionka wg VC_FS (10.60: 18; 10.61: z powrotem 16). Długi wpis nadal lekko się zmniejsza / łamie, żeby kolumna się nie rozciągała. Ręczny rozmiar ma pierwszeństwo. Nie usuwać. */
const VC_FS = 17; /* 10.67 (dyspozytor 23.12, 05:56): numery jednostek w dniach (kalendarz) każdej Pracy D/C = 17, na zawsze. Nie zmieniać. */ /* 10.61 (dyspozytor 22.12, wieczór): numery jednostek w dniach (kalendarz) – z powrotem 16, wspólny mechanizm dla każdej Pracy D/C, każdego miesiąca i roku */
function vcFit(inner, txt, col, p, row) {
  let manual = false, wrOn = false; try { const k0 = gridFmtKey(p, row, col), f = fmtEff(k0, S.fmt && S.fmt[k0]); manual = !!(f && (f.fs || f.sz || f.size || /font-size/.test(fmtCss(f) || ''))); wrOn = !!(f && f.wr); } catch (e) { }
  if (manual) return `<span class="vc vcw">${String(inner).replace(/([+\/,])(?![^<]*>)/g, '$1<wbr>')}</span>`; /* 10.23: ręczny rozmiar czcionki też łamie się do nowej linii (wiersz rośnie), nic nie ucięte */
  const g = +(S.settings.gfs || 1), w = Math.max(40, (col.w || 110) - 8 * g), n = Math.max(1, String(txt).length);
  if (wrOn) return `<span class="vc vcw" style="font-size:${(VC_FS * g).toFixed(1)}px">${String(inner).replace(/([+\/,\-])(?![^<]*>)/g, '$1<wbr>')}</span>`; /* 10.23: „Zawijaj tekst” w komórce pojazdu – pełna czcionka, tekst w kilku liniach zamiast pomniejszania */
  let fs = Math.min(VC_FS * g, w / (n * 0.63)), wrap = ''; /* Łatka 10.10: domyślnie Segoe UI 16 w komórkach jednostek (każda Praca D/C, dni robocze i nierobocze, każdy miesiąc); ręczny rozmiar ma pierwszeństwo */
  /* 10.14: tekst się nie mieści (np. 1247+1450) → łamiemy po +, / lub spacji i wiersz rośnie, jak przy nazwiskach */
  const segs = String(txt).split(/(?<=[+\/ ,])/).filter(x => x.trim()), L = Math.max(1, ...segs.map(x => x.length));
  /* Łatka 10.38: najpierw lekko mniejsza czcionka w jednej linii (wiersz zostaje domyślny); łamanie i wyższy wiersz dopiero, gdy i tak się nie mieści */
  if (fs >= 11 * g) return `<span class="vc" style="font-size:${fs.toFixed(1)}px">${inner}</span>`;
  if (fs < 14 * g && segs.length > 1) { fs = Math.max(12 * g, Math.min(VC_FS * g, w / (L * 0.63))); inner = String(inner).replace(/([+\/,])(?![^<]*>)/g, '$1<wbr>'); return `<span class="vc vcw" style="font-size:${fs.toFixed(1)}px">${inner}</span>`; }
  if (fs < 12.5 * g) { const per = Math.ceil(n / 2); fs = Math.max(10 * g, Math.min(13 * g, w / (per * 0.63))); wrap = ' vcw'; }
  return `<span class="vc${wrap}" style="font-size:${fs.toFixed(1)}px">${inner}</span>`;
}
function cellHTML(row, col, p, ci, ri) {
  if (row.sum) {
    const st = col.fz ? ` style="left:${col.left}px"` : '';
    let inner = '', cls = 'sum ' + (col.cls || '').replace(/\b(p|ob|slc|m|seria|uw|nrc|rel|t)\b/g, '');
    if (col.date) { inner = sumDay(row.ob, col.date, p).html; cls += ' d'; }
    else if (col.k === 'm1') inner = '<span class="slbl">Σ km od P1</span>';
    else if (col.k === 'nr') inner = '<span class="slbl2">stan na koniec dnia</span>';
    else if (col.k === 'km') inner = esc(cellText(row, col, p));
    if (col.k === 'ob') { if (row.first) { cls += ' ob obfirst obzw'; inner = obLabel(row); } else cls += ' ob obcont'; }
    return `<td class="${cls}${col.fz ? ' fz' : ''}" data-r="${ri}" data-c="${ci}"${st}>${inner}</td>`;
  }
  const r = row.r; let cls = col.cls || ''; let txt = cellText(row, col, p); let inner = esc(txt); let title = '';
  if (col.date) {
    const d = col.date;
    if (!runsOn(r, d)) { cls += ' x'; title = rowValid(r, d) ? `Nie kursuje (${r.kurs || '?'}) – ${DOW[dow(d)].toLowerCase()} ${plDate(d)}` : `Nie kursuje ${plDate(d)} – ${validTxt(r)}`; }
    else {
      if (!txt && propOn(row.ob, r.uid, d)) { cls += ' prop'; inner = esc(row.ob.prop.v); title = `Propozycja: stan z poprzedniej Pracy EZT + SA (dzień ${row.ob.prop.src}). Enter = zatwierdź`; }
      if (TAGS.some(t => hasTag(txt, t.key))) cls += ' tag';
      if (r.alt && r.alt[d]) { cls += ' alt'; title = `W tym dniu inne godziny: odj. ${r.alt[d][0]} → przyj. ${r.alt[d][1]} (plan: ${r.odj} → ${r.prz})`; }
      /* Łatka 10.12: bez czerwonych/pomarańczowych ramek w Pracy – ostrzeżenia tylko w „⚠ Kontrola” */
      if (isHol(d) || dow(d) === 0 || dow(d) === 6) cls += ' we';
      if (inner) inner = vcFit(inner, txt || (row.ob.prop && row.ob.prop.v) || '', col, p, row);
      if (txt) { let sw = []; try { sw = daySwaps(p, d).filter(x => x.r === r); } catch (e) { } if (sw.length) { const z = sw.filter(x => x.kind === 'zj'), w = sw.filter(x => x.kind === 'wy'); const dl = x => (x.dep === 'cis' ? 'CIS' : 'GP'); const kmS = L => '+' + Math.round(L.reduce((a, x) => a + x.km, 0) / L.length); void z, w, dl, kmS; title = (title ? title + '\n' : '') + 'Podmiana jednostek – doliczone do licznika:\n' + sw.map(swapTxt).join('\n') + '\n(dopisz w komórce GP albo CIS, aby wskazać zajezdnię)'; cls += ' swap'; } }
    }
  } else if (col.k === 'nr') {
    inner = esc(txt.replace(/\s*\*\)?\s*/g, ''));
    if (/^jazda/i.test(txt)) cls += ' jm';
    if (/P1/i.test(r.prz_k)) inner += '<span class="p1" title="Przegląd kontrolny P1">P1</span>';
    if (/paliw/i.test(r.uw || '')) /* 10.84: znaczek ⛽ tak jak żółta godzina – tylko z PALIWEM w UWAGACH PRZEJŚCIA */ inner += '<span class="fuel" title="Zjazd po paliwo">⛽</span>';
    if (r.uwagi) { cls += ' hasnote'; title = 'Uwagi RJ: ' + r.uwagi; }
    if (r.vf || r.vt || r.nx || r.vd) { cls += ' hasvalid'; title = (title ? title + '\n' : '') + validTxt(r); }
    if (r.fix) { cls += ' fixd'; title = (title ? title + '\n' : '') + '⚠ ' + r.fix; inner += '<span class="fixm">!</span>'; }
    if (r.edited && r.edited.nr) title = (title ? title + '\n' : '') + 'Zmieniono względem planu obiegów';
  } else if (['sl', 'm1', 'm2'].includes(col.k)) {
    if (r.carry && txt) { cls += ' carry'; title = r.inferred ? 'Uzupełnione wg ciągłości służby w obiegu – sprawdź' : 'Przeniesione z poprzedniej Pracy EZT + SA (wg nr pociągu)'; }
    if ((col.k === 'sl' && !r.sl) || (col.k === 'm1' && !r.m1 && !r.m2)) { cls += ' crewmiss'; inner = `<span class="obdash" style="color:${obColor(row.ob.id)}">—</span>`; title = 'Brak służby / maszynisty – uzupełnij'; }
    else if ((col.k === 'm1' || col.k === 'm2') && txt) { inner = r.mx ? (String(txt).split('/').some(n => mxSplit(n)) ? mxSpanAll(txt) : String(r.sl || '').trim() ? namesBySl(txt, r.sl) /* 10.22: nazwisko wpisane w kursie – zawsze w kolorze służby (jak w innych obiegach) */ : `<span class="mxn">${esc(txt)}</span>`) : (String(r.sl || '').trim() ? namesBySl(txt, r.sl) : `<span style="color:${obColor(row.ob.id)}">${esc(txt)}</span>`); if (r.mx) title = 'Wyjątek – maszynista wpisany tylko w tym kursie (Alt+Enter). Zwykły Enter = znów wg służby.'; }
    else if (col.k === 'sl' && txt) inner = slSpanAll(txt);
  } else if (col.plan && r.edited && r.edited[col.k]) { title = 'Zmieniono względem planu obiegów'; }
  if (col.k === 'uw') { // uwagi przejścia scalone w obrębie obiegu; wpis (np. PALIWO) jako osobna komórka między dwiema kreskami
    const nx = G.rows[ri + 1], pv = G.rows[ri - 1];
    if (!txt) { if (nx && !nx.sum && nx.ob === row.ob && !nx.r.uw) cls += ' uwm'; }
    else { cls += ' uwset' + (/paliw/i.test(txt) ? ' uwpal' : ''); if (pv && pv.ob === row.ob) cls += ' uwtop'; }
  }
  if (col.k === 'ob') { if (row.first) { cls += ' obfirst' + (row.zw ? ' obzw' : ''); inner = obLabel(row); } else cls += ' obcont'; }
  if (col.k === 'seria' && txt) title = seriaTitle(txt) + (r.serJ ? ' · w planie: ' + r.serJ : '');
  /* MECHANIZM 10.84 „ŻÓŁTA GODZINA = PALIWO W UWAGACH PRZEJŚCIA” (dyspozytor 31.12.2026, film): żółta godzina przyjazdu tylko, gdy w UWAGACH PRZEJŚCIA tego kursu jest PALIWO.
     Odznaczysz PALIWO → godzina wraca do białej (dopisek z rozkładu „*) zjazd po paliwo” w UWAGACH już jej nie zażółca). Zaznaczysz – żółta, jak dotąd. Nie usuwać. */
  if (col.k === 'prz' && /paliw/i.test(r.uw || '') && txt) { cls += ' fuelt'; inner = `<span class="fuelp" title="Zjazd po paliwo – przyjazd ${esc(txt)}">${esc(txt)}</span>`; }
  if ((col.k === 'odj' || col.k === 'prz') && r.alt) { cls += ' altt'; title = 'Inne godziny w dniach: ' + Object.entries(r.alt).map(([d, t]) => `${plDate(d)} ${t[0]}–${t[1]}`).join(', '); }
  if (col.k === 'od' || col.k === 'do') title = [r.od, r.odj, '→', r.do, r.prz, r.linia ? '· linia ' + r.linia : ''].join(' ');
  const fa = S.fmt ? fmtAttr(gridFmtKey(p, row, col)) : null; if (fa) cls += fa.cls;
  if (fa && fa.nt) { title = '📝 ' + fa.nt + (title ? '\n' + title : ''); inner += '<i class="ntri"></i>'; }
  const cf = S.settings.cf && S.settings.cf.length ? cfMatch(txt, col, col.date ? runsOn(r, col.date) : true) : ''; if (cf) cls += ' cfh';
  const st = col.fz || fa || cf ? ` style="${col.fz ? `left:${col.left}px;` : ''}${fa ? fa.css : ''}${cf}"` : '';
  return `<td class="${cls}${col.fz ? ' fz' : ''}" data-r="${ri}" data-c="${ci}"${st}${title ? ` title="${esc(title)}"` : ''}>${inner}</td>`;
}
function seriaTitle(s) {
  const sr = (window.GFX && GFX.SERIES) || {};
  const k = Object.keys(sr).sort((a, b) => b.length - a.length).find(k => s.replace(/\s/g, '').toUpperCase().startsWith(k.replace(/\s/g, '').toUpperCase()));
  if (!k) return s; const x = sr[k];
  return `${s}: ${x.seats ? x.seats + ' miejsc siedzących, ' : ''}${x.length} m, Vmax ${x.vmax} km/h`;
}
/* nazwa obiegu bokiem, na całą wysokość obiegu (jak scalona komórka w Excelu) */
/* kolumny obiegu poszerzają się same, by każdy wpis (seria, relacja, godzina…) mieścił się w jednej linii */
/* 10.47: skrót (2×32 bity) całej tabeli – do pamięci szerokości kolumn (dtFitC w pamięci przeglądarki, kilkaset bajtów; NIE są to dane użytkownika) */
function fitHash(t) { let a = 0x811c9dc5, b = 0x12345678; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 1597334677) + i | 0; } return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36) + '.' + t.length; }
function fitCols() {
  const wrap = $('#gridwrap'); if (!wrap) return;
  const cg = G.colEls || []; let ch = false; const pend = [];
  G.cols.forEach((c, ci) => {
    if (c.date || c.k === 'ob' || c.k === 'uw' || c.k === 'kurs' /* 10.84: Kursuje = szerokość godziny */ || c.userW) return;
    const cx = fitCols.cx || (fitCols.cx = document.createElement('canvas').getContext('2d'));
    let need = 0, lastF = '';
    const z15 = FZ15.has(c.k); let need0 = 0; // 10.60: równoległy pomiar „jak przy czcionce 15” – tylko do decyzji o przypięciu kolumn (gridCols)
    for (let r = 0; r < G.tds.length; r++) {
      if (G.rows[r] && G.rows[r].sum) continue;
      const td = G.tds[r] && G.tds[r][ci]; if (!td) continue; const t = (td.innerText || '').trim(); if (!t) continue; 
      const tgt = td.firstElementChild && td.children.length === 1 && t === (td.firstElementChild.innerText || '').trim() ? td.firstElementChild : td;
      const f = getComputedStyle(tgt).font; if (f !== lastF) { cx.font = f; lastF = f; }
      const w = cx.measureText(t).width + (tgt !== td ? 14 : 0); if (w > need) need = w;
      if (z15) { const gq = parseFloat(getComputedStyle(td).getPropertyValue('--gfs')) || 1, px = parseFloat((f.match(/([\d.]+)px/) || [])[1]) || 0; const k16 = Math.abs(px / gq - 17) < 0.05; /* tylko tam, gdzie jest nowe 17 */ let w0 = w; if (k16) { cx.font = f.replace(/([\d.]+)px/, (m, v) => (parseFloat(v) * FZ_OLD[c.k] / 17) + 'px'); w0 = cx.measureText(t).width + (tgt !== td ? 14 : 0); cx.font = f; } if (w0 > need0) need0 = w0; }
    }
    const th = wrap.querySelector(`thead tr.h1 th[data-hc="${ci}"]`);
    if (th) { const cs = getComputedStyle(th); cx.font = cs.font; lastF = ''; for (const wd of th.textContent.trim().split(/\s+/)) { const w = cx.measureText(cs.textTransform === 'uppercase' ? wd.toUpperCase() : wd).width + wd.length * (parseFloat(cs.letterSpacing) || 0); if (w > need) need = w; if (w > need0) need0 = w; } }
    need = Math.min(Math.ceil(need + 12), c.k === 'uwagi' || c.k === 'uw' ? 900 : 340); // limit – jeden zły wpis nie rozciągnie kolumny na cały ekran
    if (z15) { need0 = Math.min(Math.ceil(need0 + 12), 340); const F = (G.fitW ||= {}); if (need0 > (F['_0' + c.k] || 0)) F['_0' + c.k] = need0; }
    if (need > c.w) { c.w = need; pend.push(ci); ch = true; (G.fitW ||= {})[c.k] = need; }
  });
  for (const ci of pend) for (const ce of cg[ci] || []) ce.style.width = G.cols[ci].w + 'px'; // agI: zapis szerokości po wszystkich pomiarach (bez ponownego układania tabeli po każdej kolumnie)
  // zabezpieczenie: gdy mimo pomiaru tekst się nie mieści (inna czcionka w systemie, pogrubienie, znaczki) – kolumna rośnie wg rzeczywistej szerokości; godzina nigdy nie może być ucięta
  G.cols.forEach((c, ci) => {
    if (c.date || c.k === 'ob' || c.k === 'uw' || (c.k === 'kurs' && !c.userW) || (c.userW && !['odj', 'prz'].includes(c.k))) return;
    let need = 0;
    for (let r = 0; r < G.tds.length; r++) { const td = G.tds[r] && G.tds[r][ci]; if (!td || (G.rows[r] && G.rows[r].sum)) continue; const d = td.scrollWidth - td.clientWidth; if (d > 1) need = Math.max(need, c.w + d + 6); } need = Math.min(need, 340); if (FZ15.has(c.k) && need > c.w) { const F = (G.fitW ||= {}); F['_s' + c.k] = Math.max(F['_s' + c.k] || 0, need); } /* 10.60: szerokość z zabezpieczenia (nie z czcionki) */
    if (need > c.w) { c.w = need; for (const ce of cg[ci] || []) ce.style.width = c.w + 'px'; ch = true; (G.fitW ||= {})[c.k] = need; }
  });
  return ch;
}
/* tekst nigdy nie jest ucinany „…”: komórka (poza dniami z pojazdami), której treść się nie mieści, zawija się – wiersz rośnie */
function wrapOverflow() {
  const hit = [];
  G.cols.forEach((c, ci) => { if (c.date || c.k === 'ob') return; for (let r = 0; r < G.tds.length; r++) { const td = G.tds[r] && G.tds[r][ci]; if (td && !td.classList.contains('ovwrap') && td.scrollWidth > td.clientWidth + 1) hit.push([r, ci, td]); } });
  const rs = new Set(); /* 10.62: wiersze, w których coś się zawinęło – tylko je trzeba przeliczyć */
  for (const [r, ci, td] of hit) { td.classList.add('ovwrap'); td._fx = 1; const m = G.tdm && G.tdm[r] && G.tdm[r][ci]; if (m && m !== td) m.classList.add('ovwrap'); if (td.parentElement) rs.add(td.parentElement.rowIndex); }
  G._ovRows = rs;
  return hit.length;
}
/* panel zamrożonych kolumn: wysokości wierszy = wysokości w tabeli głównej */
function syncFz(sub) {
  const wrap = $('#gridwrap'); const fzT = wrap && wrap.querySelector('table.gfz'), mainT = wrap && wrap.querySelector('table.gmain'); if (!fzT || !mainT) return;
  const fw = G.cols.filter(c => c.fz).reduce((a, c) => a + c.w, 0); fzT.style.width = fw + 'px'; mainT.style.marginLeft = -fw + 'px';
  /* 10.44 MECHANIZM (19.12.2026): wiersz zamrożonej części (obieg…uwagi) i wiersz kalendarza ZAWSZE tej samej wysokości – wysokość = większa z obu,
     ustawiana w obu tabelach (wcześniej tylko lewa wg prawej: wyższe komórki po lewej rozjeżdżały kreski obiegów względem kalendarza, np. Praca C). Nie zmieniać. */
  const A = mainT.rows, B = fzT.rows, n = Math.min(A.length, B.length);
  const L = sub ? [...sub].filter(i => i >= 0 && i < n) : null; const N = L ? L.length : n; /* 10.62: tylko zmienione wiersze (L) albo wszystkie */
  /* 10.44 MECHANIZM (19.12.2026): wysokość wiersza ustawiona RĘCZNIE (przeciągnięcie dolnej krawędzi, agN: tr.dataset.agnh, „!important”) zostaje –
     syncFz jej nie kasuje, tylko przenosi na obie tabele. Wcześniej kasowała i przeciągnięcie krawędzi w Pracy nie działało (test agF nms). Nie usuwać. */
  const fx = []; for (let q = 0; q < N; q++) { const i = L ? L[q] : q; const a = A[i], b = B[i]; fx[i] = a.dataset.agnh ? a.style.getPropertyValue('height') : ''; /* źródło: tabela główna (agnRowHApply) */
    if (fx[i]) continue; if (b.dataset.fzh) { b.style.removeProperty('height'); delete b.dataset.fzh; } if (a.style.height) a.style.height = ''; if (b.style.height) b.style.height = ''; }
  const hs = []; for (let q = 0; q < N; q++) { const i = L ? L[q] : q; hs[i] = fx[i] ? 0 : Math.max(A[i].getBoundingClientRect().height, B[i].getBoundingClientRect().height); }
  for (let q = 0; q < N; q++) { const i = L ? L[q] : q; if (fx[i]) { A[i].style.setProperty('height', fx[i], 'important'); B[i].style.setProperty('height', fx[i], 'important'); B[i].dataset.fzh = 1; continue; } const v = hs[i] + 'px'; A[i].style.height = v; B[i].style.height = v; }
}
/* po wpisie: podpisy obiegów układamy w następnej klatce (raz, nawet przy kilku wpisach) – wpis od razu widoczny, bez czekania */
/* 10.62 MECHANIZM SZYBKOŚCI (22.12.2026): wysokości wierszy liczone TYLKO dla wierszy, które się zmieniły (np. wpis w jedną kratkę),
   zamiast wszystkich ~700 wierszy 2× przy każdym wpisie/otwarciu. Wysokość wiersza zależy tylko od jego własnych kratek (stałe szerokości kolumn),
   więc wynik jest 1:1 taki sam jak pełne przeliczenie. Bez podzbioru (wywołanie bez argumentu) = pełne przeliczenie jak wcześniej. Nie usuwać. */
let _obLblT = 0, _obSub; /* _obSub: undefined = nic nie czeka, null = pełne, Set = numery wierszy tabeli */
function obLabelsSoon(sub) { if (!sub) _obSub = null; else if (_obSub !== null) { _obSub = _obSub || new Set(); for (const i of sub) _obSub.add(i); } if (_obLblT) return; const go = () => { _obLblT = 0; const s0 = _obSub; _obSub = undefined; try { layoutObLabels(s0 || undefined); if (wrapOverflow()) layoutObLabels(G._ovRows); } catch (e) { } }; _obLblT = (window.requestAnimationFrame || setTimeout)(go); }
function layoutObLabels(sub) {
  const wrap = $('#gridwrap'); if (!wrap) return;
  const tbl = wrap.querySelector('table.gmain'); if (tbl) tbl.style.width = G.cols.reduce((a, c) => a + c.w, 0) + 'px';
  syncFz(sub);
  // lewe przesunięcia kolumn zamrożonych wg rzeczywistego układu tabeli
  const sx = wrap.scrollLeft; const fzh = [...wrap.querySelectorAll('thead tr.h1 th.fz')];
  const lefts = {}; let acc = 0; for (const th of fzh) { lefts[th.dataset.hc] = acc; acc += th.offsetWidth; }
  for (const th of fzh) { const v = lefts[th.dataset.hc] + 'px'; if (th.style.left !== v) th.style.left = v; }
  for (const td of wrap.querySelectorAll('tbody td.fz')) { const l = lefts[td.dataset.c]; if (l != null) { const v = l + 'px'; if (td.style.left !== v) td.style.left = v; } }
  const t0 = wrap.querySelector('thead th.title.fz'); if (t0) t0.style.width = acc + 'px';
  // najpierw wszystkie odczyty układu, potem zapisy (bez wielokrotnego przeliczania całej tabeli)
  const hs = [];
  for (const td of wrap.querySelectorAll('td.obfirst')) {
    const r0 = +td.dataset.r; let r1 = r0; while (G.rows[r1 + 1] && G.rows[r1 + 1].ob === G.rows[r0].ob) r1++;
    const last = G.tds[r1] && G.tds[r1][+td.dataset.c]; if (!last) continue;
    const d = td.firstElementChild; if (d) hs.push([d, (last.offsetTop + last.offsetHeight - td.offsetTop) + 'px']);
  }
  for (const [d, v] of hs) if (d.style.height !== v) d.style.height = v;
}
// zdublowane kursy w zakładce (np. po starym wczytaniu planu) – wyraźny pasek z przyciskiem do ponownego wczytania
function dupWarn(p) {
  const wrap = $('#gridwrap'); if (!wrap) return; let bar = document.getElementById('dupBar');
  const seen = new Map(); let n = 0;
  for (const ob of p.obiegi) for (const r of ob.rows) { // ten sam pociąg, ta sama godzina, nakładające się okresy kursowania
    const k = ob.id + '|' + normNr(r.nr) + '|' + r.odj + '|' + gkey(r.od || ''); const a0 = r.vf || '0000', a1 = r.vt || '9999';
    const L = seen.get(k) || []; if (L.some(([b0, b1]) => a0 <= b1 && b0 <= a1)) n++; L.push([a0, a1]); seen.set(k, L); }
  if (!n) { if (bar) bar.remove(); return; }
  /* 10.74 MECHANIZM (dyspozytor 25.12.2026, zdjęcie IMG_8231): pasek można zamknąć ✕ – nie wraca dla tej zakładki, dopóki liczba zdublowanych kursów się nie zmieni. Nie usuwać. */
  const dk = 'dupHide:' + p.id; let hid = ''; try { hid = localStorage.getItem(dk) || ''; } catch (e) { } if (hid === String(n)) { if (bar) bar.remove(); return; }
  if (!bar) { bar = h('div', { id: 'dupBar', style: 'background:#fff3cd;border:2px solid #d39e00;color:#5c3d00;font-weight:700;padding:8px 12px;margin:4px 0;border-radius:6px;display:flex;gap:12px;align-items:center' }); wrap.parentNode.insertBefore(bar, wrap); }
  bar.innerHTML = ''; bar.append(h('span', {}, `⚠ W tej zakładce jest ${n} zdublowanych kursów (stare wczytanie planu). Wczytaj plan obiegów jeszcze raz – program sam je usunie, Twoje wpisy zostaną.`),
    h('button', { class: 'btn pri', onclick: () => { showView('rozklad'); setTimeout(() => { const i = $('.gen input[type=file]'); if (i) i.click(); }, 80); } }, '📥 Wczytaj plan obiegów'),
    h('button', { class: 'btn sm dupx', title: 'Zamknij ten komunikat', style: 'margin-left:auto', onclick: () => { try { localStorage.setItem(dk, String(n)); } catch (e) { } bar.remove(); } }, '✕'));
}
function renderGrid(keepScroll = true) {
  const p = curPraca(); const wrap = $('#gridwrap');
  const sx = G._sx != null ? G._sx : wrap.scrollLeft, sy = G._sy != null ? G._sy : wrap.scrollTop;
  if (typeof _swapCache !== 'undefined') { _swapCache = new Map(); _depKm = null; }
  const _pk = G._pid === p.id && G.rows && G.rows.length ? [G.rows[G.sel.r], G.rows[G.sel.ar]].map(x => x && x.r.uid) : null;
  G.rows = buildRows(p); G.cols = gridCols(p); G._pid = p.id;
  if (_pk && _pk[0]) { const i = G.rows.findIndex(x => x.r.uid === _pk[0]); if (i >= 0 && i !== G.sel.r) { const j = G.rows.findIndex(x => x.r.uid === _pk[1]); G.sel.ar = j >= 0 ? j : i; G.sel.r = i; } }
  const v = validate(p); G.flags = v.cellFlags; G.issues = v.issues; updateIssueBadge();
  dupWarn(p);
  const today = todayIso();
  let html = '<table class="grid gmain"><colgroup>' + G.cols.map(c => `<col style="width:${c.w}px">`).join('') + '</colgroup><thead>';
  const FZ = G.cols.map((c, ci) => [c, ci]).filter(([c]) => c.fz); let fzh = '<table class="grid gfz"><colgroup>' + FZ.map(([c]) => `<col style="width:${c.w}px">`).join('') + '</colgroup><thead>';
  // wiersz 0: tytuł + dni tygodnia
  const nfz = G.cols.filter(c => !c.date).length;
  const fzW = G.cols.filter(c => c.fz).reduce((a, c) => a + c.w, 0);
  const nfzc = G.cols.filter(c => c.fz).length, ttl = `<span class="tunit">${esc(S.settings.jednostka)}</span> · PRACA EZT + SA „${esc(p.name.replace(/\s\d{4}\s/, ' ').replace(/ \d{4}/, ''))}” ${p.from.slice(0, 4)}r. <span class="tdate">· ${plDate(p.from)}–${plDate(p.to)} · ${esc(CAL_LABEL[p.cal])}</span>`;
  html += nfz > nfzc
    ? `<tr class="h0"><th class="title fz" colspan="${nfzc}" style="left:0">${ttl}</th><th class="title tcont" colspan="${nfz - nfzc}"></th>`
    : `<tr class="h0"><th class="title fz" colspan="${nfzc}" style="left:0">${ttl}</th>`;
  fzh += `<tr class="h0"><th class="title fz" colspan="${nfzc}">${ttl}</th></tr><tr class="h1">`;
  const xfB = (c, ci) => (typeof XF !== 'undefined' && XF.on) ? `<b class="xfbtn${XF.f[c.k] ? ' on' : ''}" data-ci="${ci}" title="Filtr kolumny">${XF.f[c.k] ? '⧩' : '⏷'}</b>` : '';
  FZ.forEach(([c, ci]) => { fzh += `<th class="fz" data-hc="${ci}" rowspan="2">${esc(c.t)}${xfB(c, ci)}</th>`; });
  fzh += '</tr><tr class="h2"></tr></thead><tbody>';
  G.cols.forEach((c, ci) => { if (c.date) { const hn = holName(c.date); html += `<th class="dow dw${dow(c.date)}${hn ? ' hol' : ''}${c.date === today ? ' today' : ''}" data-hc="${ci}" title="${hn ? esc(hn) : ''}">${hn ? 'ŚWIĘTO' : DOW[dow(c.date)]}</th>`; } });
  html += '</tr><tr class="h1">';
  G.cols.forEach((c, ci) => { if (!c.date) html += `<th class="${c.fz ? 'fz' : ''}" data-hc="${ci}" rowspan="2" ${c.fz ? `style="left:${c.left}px"` : ''}>${esc(c.t)}${xfB(c, ci)}</th>`; else html += `<th data-hc="${ci}" class="dw${dow(c.date)} ${isHol(c.date) ? 'hol' : ''}${c.date === today ? ' today' : ''}">${MONTHS[+c.date.slice(5, 7) - 1].slice(0, 3)} ${c.date.slice(0, 4)}</th>`; });
  html += '</tr><tr class="h2">';
  G.cols.forEach((c, ci) => { if (c.date) html += `<th data-hc="${ci}" class="dw${dow(c.date)} ${isHol(c.date) ? 'hol' : ''}${c.date === today ? ' today' : ''}">${+c.date.slice(8)}</th>`; });
  html += '</tr></thead><tbody>';
  const _rk = []; const _hd = [html, fzh, FZ.length, fzW].join('\u0001'); // agI: zapamiętane części tabeli (do ponownego użycia przy tej samej budowie)
  G.rows.forEach((row, ri) => {
    if (row.first && ri > 0) { html += `<tr><td class="gap" colspan="${G.cols.length}"></td></tr>`; fzh += `<tr><td class="gap" colspan="${nfzc}"></td></tr>`; }
    const rz = String(row.r.rodz || '').toUpperCase();
    const trc = (row.sum ? 'sumr ' : '') + (/^R/.test(rz) ? 'hand' : (/^PW|^PS/.test(rz) ? 'pw ' : /MAN/.test(rz) ? 'man ' : '') + depotCls(row.r)) + (row.zsep ? ' zsep' : '') + (row.r.strike ? ' strike' : '') + (row.first ? ' first' : '') + (row.last ? ' last' : '') + (p.obiegi.indexOf(row.ob) % 2 ? ' obB' : ' obA');
    const cells = G.cols.map((c, ci) => cellHTML(row, c, p, ci, ri)); _rk.push((row.first && ri > 0 ? 'g' : '') + trc); row._cs = cells;
    html += `<tr class="${trc}">` + cells.join('') + '</tr>';
    fzh += `<tr class="${trc}">` + FZ.map(([c, ci]) => cells[ci]).join('') + '</tr>';
  });
  /* 10.44 MECHANIZM (19.12.2026, dyspozytor): ten sam pasek co między obiegami także ZA OSTATNIM obiegiem (np. za 803-4 Chojnice) – w każdej Pracy D/C, każdy miesiąc i rok */
  if (G.rows.length) { html += `<tr><td class="gap" colspan="${G.cols.length}"></td></tr>`; fzh += `<tr><td class="gap" colspan="${nfzc}"></td></tr>`; }
  html += '</tbody></table>'; fzh += '</tbody></table>';
  /* 10.47 MECHANIZM (19.12.2026): pamięć dopasowanych szerokości kolumn każdej Pracy. Wcześniej każde wejście do Pracy (też eksport do Excela)
     rysowało tabelę 2 razy (fitCols poszerzał kolumny → drugi pełny rysunek). Teraz zapamiętane szerokości są użyte od razu – ale TYLKO gdy cała tabela
     (nagłówki + każda komórka) jest znak w znak taka sama jak przy zapamiętaniu; inaczej zwykła droga (rysunek od nowa). Wynik 1:1 jak wcześniej. Nie usuwać. */
  const _fsig = fitHash(html + '\u0002' + fzh); const _fwU = { ...(G.fitW || {}) };
  if (G._fitTry) { const e = G._fitTry; G._fitTry = null; if (e.h !== _fsig) { delete G._fitC[p.id]; delete G._fitC[p.id + '@' + (+(S.settings.gfs || 1))]; G._fitK = null; for (const row of G.rows) delete row._cs; return renderGrid(keepScroll); } }
  const _fsave = () => { if (document.fonts.status === 'loaded') { const C = (G._fitC ||= {}); const _gk = p.id + '@' + (+(S.settings.gfs || 1)); /* 10.62: osobno dla każdego powiększenia – powrót do znanego powiększenia bez podwójnego rysowania */ delete C[p.id]; const o = C[_gk]; if (o && o.h === _fsig && o.g === +(S.settings.gfs || 1) && JSON.stringify(o.w) === JSON.stringify(_fwU)) return; C[_gk] = { g: +(S.settings.gfs || 1), w: _fwU, h: _fsig, t: Date.now() }; const ks = Object.keys(C).sort((x, y) => (C[y].t || 0) - (C[x].t || 0)); for (const k of ks.slice(60)) delete C[k]; try { localStorage.setItem('dtFitC', JSON.stringify(C)); } catch (e) { } } };
  // agI: ta sama budowa tabeli (nagłówki, wiersze, kolumny) co w obecnej – podmień tylko zmienione komórki zamiast rysować wszystko od nowa (np. zmiana z pracy na żywo)
  const _o = G._hs; G._hs = null;
  if (G._ruOK && _o && _o.pid === p.id && _o.hd === _hd && wrap.firstElementChild === _o.node && _o.rk.length === _rk.length && _rk.every((k, i) => k === _o.rk[i]) && G.tds && G.tds.length >= _rk.length && !wrap.querySelector('input,textarea,select,[contenteditable]')) {
    const T = window.AGI_TRANSIENT || []; if (T.length) for (const el of wrap.querySelectorAll(T.map(c => '.' + c).join(','))) el.classList.remove(...T);
    for (let ri = 0; ri < _rk.length; ri++) { const A = G.rows[ri]._cs; for (let ci = 0; ci < A.length; ci++) { const old = G.tds[ri] && G.tds[ri][ci]; if (!old || (!old._fx && A[ci] === (old._h !== undefined ? old._h : old._s))) continue;
      const tmp = document.createElement('tbody'); tmp.innerHTML = '<tr>' + A[ci] + '</tr>'; const nw = tmp.firstChild.firstChild; const hid = G.tdm[ri] && G.tdm[ri][ci]; if (hid) { const c2 = nw.cloneNode(true); hid.replaceWith(c2); G.tdm[ri][ci] = c2; c2._s = A[ci]; } old.replaceWith(nw); G.tds[ri][ci] = nw; nw._s = A[ci]; } }
    for (const row of G.rows) delete row._cs;
    { const t = wrap.querySelector('table.gmain'); if (t) t.style.width = ''; } // jak w świeżej tabeli: szerokość ustawia dopiero layoutObLabels (pomiary tekstu dni muszą dać ten sam wynik)
    try { for (const k in XH) if (XH[k]) XH[k].n = null; } catch (e) { }
    G._hs = { pid: p.id, hd: _hd, node: _o.node, rk: _rk };
    if (keepScroll) { wrap.scrollLeft = sx; wrap.scrollTop = sy; G._sx = sx; G._sy = sy; } else { G._sx = G._sy = null; }
    if (fitCols() && !renderGrid._again) { G._hs = null; renderGrid._again = true; try { renderGrid(true); } finally { renderGrid._again = false; } return; }
    fitDayText(); layoutObLabels(); if (wrapOverflow()) layoutObLabels(G._ovRows); clampSel(); paintSel(); { const sq = $('#searchInp'); if (sq && sq.value.trim()) runSearch(sq.value); else applyHits(); }
    $('#pracaInfo').textContent = `${p.obiegi.length} obiegów · ${G.rows.length} kursów · ${pracaDates(p).length} dni · źródło: ${p.source}`;
    return;
  }
  // zamrożone kolumny = jeden przyklejony panel (zamiast tysięcy przyklejonych komórek) – płynne przewijanie
  wrap.innerHTML = FZ.length ? `<div class="gpane"><div class="fzpane">${fzh}</div>${html.replace('<table class="grid gmain"', `<table class="grid gmain" style="margin-left:-${fzW}px"`)}</div>` : html;
  const mainT = wrap.querySelector('table.gmain'), fzT = wrap.querySelector('table.gfz');
  G.colEls = G.cols.map(() => []); mainT.querySelectorAll('colgroup col').forEach((ce, i) => G.colEls[i].push(ce)); if (fzT) fzT.querySelectorAll('colgroup col').forEach((ce, i) => G.colEls[FZ[i][1]].push(ce));
  // rowspan dla tytułu – nagłówki stałych kolumn zajmują 2 wiersze
  G.tds = [];
  G.tdm = [];
  for (const td of mainT.querySelectorAll('td[data-r]')) { const r = +td.dataset.r, c = +td.dataset.c; (G.tds[r] = G.tds[r] || [])[c] = td; td._s = G.rows[r] && G.rows[r]._cs ? G.rows[r]._cs[c] : undefined; }
  if (fzT) for (const td of fzT.querySelectorAll('td[data-r]')) { const r = +td.dataset.r, c = +td.dataset.c; (G.tdm[r] = G.tdm[r] || [])[c] = G.tds[r][c]; G.tds[r][c] = td; td._s = G.tdm[r][c]._s; }
  for (const row of G.rows) delete row._cs;
  // nagłówki stałe: top offsety
  for (const th of wrap.querySelectorAll('tr.h1 th[rowspan]')) th.style.height = '52px';
  G._hs = { pid: p.id, hd: _hd, node: wrap.firstElementChild, rk: _rk };
  if (keepScroll) { wrap.scrollLeft = sx; wrap.scrollTop = sy; G._sx = sx; G._sy = sy; } else { G._sx = G._sy = null; }
  if (fitCols() && !renderGrid._again) { renderGrid._again = true; try { renderGrid(true); } finally { renderGrid._again = false; } return; }
  _fsave(); fitDayText(); layoutObLabels(); if (wrapOverflow()) layoutObLabels(G._ovRows); clampSel(); paintSel(); { const sq = $('#searchInp'); if (sq && sq.value.trim()) runSearch(sq.value); else applyHits(); }
  $('#pracaInfo').textContent = `${p.obiegi.length} obiegów · ${G.rows.length} kursów · ${pracaDates(p).length} dni · źródło: ${p.source}`;
}
function refreshCells(batch) {
  const p = curPraca();
  if (!G.rows.length) return;
  const v = validate(p); const oldFlags = G.flags; G.flags = v.cellFlags; G.issues = v.issues; updateIssueBadge();
  const touchedRows = new Set(batch ? batch.map(b => b.u) : []);
  MECH._st = {}; _usageCache = null;
  G.rows.forEach(row => { if (row.sum) touchedRows.add(row.r.uid); });
  const flagKeys = new Set([...Object.keys(oldFlags), ...Object.keys(G.flags)]);
  for (const k of flagKeys) if (oldFlags[k] !== G.flags[k]) touchedRows.add(k.split('|')[0]);
  const proposalsTouched = new Set(); const _fitL = []; const _rsub = new Set(); /* 10.62: wiersze ze zmienionymi kratkami */
  const tDates = new Set((batch || []).filter(b => String(b.f).startsWith('d:')).map(b => b.f.slice(2)));
  const bDate = new Map(); for (const b of batch || []) if (String(b.f).startsWith('d:')) { const d = b.f.slice(2); if (!bDate.has(d)) bDate.set(d, new Set()); bDate.get(d).add(b.u); }
  const propHit = new Map(); const obProp = ob => { if (!propHit.has(ob)) { const s = bDate.get(ob.prop.date); propHit.set(ob, !!(s && ob.rows.some(x => s.has(x.uid)))); } return propHit.get(ob); };
  G.rows.forEach((row, ri) => {
    const full = touchedRows.has(row.r.uid) || (row.ob.prop && batch && obProp(row.ob));
    if (!full && !tDates.size) return;
    G.cols.forEach((c, ci) => {
      if (!full && !(c.date && tDates.has(c.date))) return;
      const old = G.tds[ri][ci]; if (!old) return;
      const html = cellHTML(row, c, p, ci, ri);
      if (old._h === html) return; // komórka bez zmian – nie przerysowuj (szybkość na pełnym arkuszu)
      if (old._h === undefined && old.outerHTML === html) { const hd = G.tdm[ri] && G.tdm[ri][ci]; if (!hd || hd.outerHTML === html) { old._h = html; return; } } // agI: komórka z pierwszego rysowania, nietknięta i identyczna – też bez przerysowania
      const tmp = document.createElement('tbody'); tmp.innerHTML = '<tr>' + html + '</tr>';
      const nw = tmp.firstChild.firstChild; nw._h = html; const hid = G.tdm[ri] && G.tdm[ri][ci]; if (hid) { const c2 = nw.cloneNode(true); hid.replaceWith(c2); G.tdm[ri][ci] = c2; } old.replaceWith(nw); G.tds[ri][ci] = nw; if (c.date) _fitL.push(nw); if (nw.parentElement) _rsub.add(nw.parentElement.rowIndex);
    });
  });
  fitDayText(_fitL);
  for (const k in XH) if (XH[k]) XH[k].n = null;
  obLabelsSoon(_rsub); paintSel(); applyHits(); if ($('#side').classList.contains('on')) renderIssues();
  updateStatus();
}
/* ---------- zaznaczenie ---------- */
function clampSel() {
  const s = G.sel, R = G.rows.length - 1, C = G.cols.length - 1;
  s.r = Math.max(0, Math.min(R, s.r)); s.c = Math.max(0, Math.min(C, s.c)); s.ar = Math.max(0, Math.min(R, s.ar)); s.ac = Math.max(0, Math.min(C, s.ac));
}
const selRect = () => { const s = G.sel; return { r0: Math.min(s.r, s.ar), r1: Math.max(s.r, s.ar), c0: Math.min(s.c, s.ac), c1: Math.max(s.c, s.ac) }; };
let paintedSel = [];
function paintSel() {
  for (const td of paintedSel) td.classList.remove('insel', 'cur');
  for (const th of $$('#gridwrap th.colsel')) th.classList.remove('colsel');
  paintedSel = [];
  const { r0, r1, c0, c1 } = selRect();
  if ((r1 - r0 + 1) * (c1 - c0 + 1) <= 20000) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const td = G.tds[r] && G.tds[r][c]; if (td) { td.classList.add('insel'); paintedSel.push(td); } }
  const cur = G.tds[G.sel.r] && G.tds[G.sel.r][G.sel.c]; if (cur) { cur.classList.add('cur'); paintedSel.push(cur); }
  for (let c = c0; c <= c1; c++) for (const th of $$(`#gridwrap th[data-hc="${c}"]`)) th.classList.add('colsel');
  crossHair(G.sel.r, G.sel.c, 'colhl', 'rowhl');
  updateStatus(); if (window.fmtSync) fmtSync();
}
/* krzyż kursora: podświetla kolumnę (dzień) i wiersz pod kursorem / zaznaczeniem */
const XH = {};
function crossHair(r, c, cc, rc) {
  const o = XH[cc]; if (o && o.r === r && o.c === c && o.n === G.tds) return;
  if (o) for (const td of o.els) td.classList.remove(cc, rc);
  const els = [];
  if (r != null && G.tds[r]) {
    for (let i = 0; i < G.tds.length; i++) { const td = G.tds[i] && G.tds[i][c]; if (td) { td.classList.add(cc); els.push(td); } }
    for (const td of G.tds[r]) if (td) { td.classList.add(rc); els.push(td); }
  }
  for (const th of $$(`#gridwrap th.${cc}`)) th.classList.remove(cc);
  if (c != null) for (const th of $$(`#gridwrap th[data-hc="${c}"]`)) th.classList.add(cc);
  XH[cc] = { r, c, els, n: G.tds };
}
function setSel(r, c, extend) {
  G.sel.r = r; G.sel.c = c; if (!extend) { G.sel.ar = r; G.sel.ac = c; }
  clampSel(); paintSel(); ensureVisible(G.sel.r, G.sel.c);
}
function ensureVisible(r, c) {
  const wrap = $('#gridwrap'); const td = G.tds[r] && G.tds[r][c]; if (!td) return;
  /* 10.44 MECHANIZM (19.12.2026): wysokość nagłówka liczona NA ŻYWO (nie stałe 82 px) – od 10.44 nagłówek Pracy jest wyższy (wyrównane wiersze kalendarza),
     ze stałą 82 zaznaczona komórka chowała się pod nagłówkiem przy przewijaniu w górę (dwuklik trafiał w nagłówek – test agF/kb). */
  const thd = wrap.querySelector('thead'); const headH = Math.max(82, thd ? thd.offsetHeight : 0); const fzW = G.cols.filter(x => x.fz).reduce((a, x) => a + x.w, 0);
  const top = td.offsetTop, bottom = top + td.offsetHeight;
  if (top - headH < wrap.scrollTop) wrap.scrollTop = top - headH - 2;
  else if (bottom > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = bottom - wrap.clientHeight + 2;
  if (!G.cols[c].fz) {
    const left = td.offsetLeft, right = left + td.offsetWidth;
    if (left - fzW < wrap.scrollLeft) wrap.scrollLeft = left - fzW - 2;
    else if (right > wrap.scrollLeft + wrap.clientWidth) wrap.scrollLeft = right - wrap.clientWidth + 2;
  }
}
function updateStatus() {
  if (S.view !== 'grid') return;
  const row = G.rows[G.sel.r], col = G.cols[G.sel.c]; if (!row || !col) return;
  const p = curPraca(); const r = row.r;
  const { r0, r1, c0, c1 } = selRect();
  let info = row.sum ? `<b>${esc(row.ob.id)}</b> · podsumowanie obiegu · plan ${kmI(row.ob.rows.reduce((t, x) => t + (+x.km || 0), 0))} km${col.date ? ' · ' + esc(sumDay(row.ob, col.date, p).txt || 'brak pojazdu') : ''}` : `<b>${esc(row.ob.id)}</b> · ${esc(r.rodz)} <b>${esc(r.nr)}</b> ${esc(r.od)} ${esc(r.odj)} → ${esc(r.do)} ${esc(r.prz)}`;
  if (!row.sum) info += ` · ${fmtKm(r.km || 0)} km · ${esc(r.seria)}`;
  if (r.czysz) info += ` · czyszczenie: ${esc(r.czysz)}`;
  if (r.onp) info += ` · ON: ${esc(r.onp)}`;
  if (r.uwagi) info += ` · <span style="color:#ffd27a">⚑ ${esc(r.uwagi)}</span>`;
  if (col.date) { const hn = holName(col.date); info = `<b>${DOW[dow(col.date)].toLowerCase()} ${plDate(col.date)}</b>${hn ? ' (' + esc(hn) + ')' : ''} · ` + info; }
  $('#stInfo').innerHTML = info;
  // suma km w zaznaczeniu
  let km = 0, n = 0, filled = 0, kn = 0, ks = 0, kmin = Infinity, kmax = -Infinity, kurs = 0; const obs = new Set();
  for (let i = r0; i <= r1; i++) { const rw = G.rows[i]; if (!rw.sum) { kurs++; obs.add(rw.ob.id); } for (let j = c0; j <= c1; j++) { const c = G.cols[j]; n++;
    if (c.date && !rw.sum && !rw.r.strike && runsOn(rw.r, c.date) && vehTokens(getCell(p, rw.r.uid, c.date)).length) { filled++; km += (+rw.r.km || 0); }
    if (c.k === 'km' && !rw.sum) { const v = +rw.r.km || 0; kn++; ks += v; kmin = Math.min(kmin, v); kmax = Math.max(kmax, v); } } }
  const f1 = v => NFA.format(Math.round(v * 10) / 10);
  const kmTxt = kn ? `<span class="selsum" title="Kolumna KM w zaznaczeniu (bez wierszy Σ)\nmin ${f1(kmin)} · maks ${f1(kmax)} km">Suma KM: <b>${f1(ks)}</b> · Średnia: <b>${f1(ks / kn)}</b> · Licznik: <b>${kn}</b></span>` : '';
  $('#stSel').innerHTML = n > 1 ? `${kmTxt}Zaznaczono: <b>${r1 - r0 + 1}×${c1 - c0 + 1}</b> (${kurs} kursów${obs.size > 1 ? ', ' + obs.size + ' obiegów' : ''}) · obsadzone: <b>${filled}</b> · Σ km obsadzonych: <b>${kmI(km)}</b>` : `${colName(G.sel.c)}${G.sel.r + 4}`;
}
function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

/* ---------- edycja ---------- */
function startEdit(initial, opts = {}) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return; } /* podgląd – tylko do odczytu */
  const row = G.rows[G.sel.r], col = G.cols[G.sel.c]; if (!row || !col) return;
  const p = curPraca();
  if (row.sum && col.date) { sumKmEdit(row, col.date, initial); return; } // żółty „stan na koniec dnia” – ręczny wpis km
  if (!isEditable(row, col)) {
    if (row.sum) { toast('Wiersz podsumowania – wpisywać można w kolumnach z dniami (stan km na koniec dnia)'); return; }
    if (col.date) toast(`Pociąg ${row.r.nr} nie kursuje ${DOW[dow(col.date)].toLowerCase()} ${plDate(col.date)} (kod ${row.r.kurs || '?'})`);
    else if (col.plan) toast('Kolumna z planu obiegów – włącz edycję rozkładu (Ctrl+E)');
    return;
  }
  const td = G.tds[G.sel.r][G.sel.c]; const wrap = $('#gridwrap');
  ensureVisible(G.sel.r, G.sel.c);
  const wr = wrap.getBoundingClientRect(), tr = td.getBoundingClientRect();
  const inp = h('input', { class: 'editor', spellcheck: 'false', autocomplete: 'off' });
  inp.style.left = (tr.left - wr.left + wrap.scrollLeft) + 'px'; inp.style.top = (tr.top - wr.top + wrap.scrollTop) + 'px';
  inp.style.width = Math.max(tr.width, 90) + 'px'; inp.style.height = tr.height + 'px';
  if (!col.date) inp.style.font = '600 13px Arial';
  else inp.style.font = `900 ${(VC_FS * (+(S.settings.gfs || 1))).toFixed(1)}px "Segoe UI",Arial`; /* 10.68 MECHANIZM: wpisywanie w kratce dnia – czcionka 17 (VC_FS), jak w kratce po zatwierdzeniu. Nie usuwać. */
  let val = cellText(row, col, p);
  if (col.k === 'km' && !row.sum && row.r.km) val = String(+row.r.km).replace('.', ','); // pełna wartość km (bez zaokrąglenia)
  if (col.date && !val && propOn(row.ob, row.r.uid, col.date) && opts.acceptProp) val = row.ob.prop.v;
  inp.value = initial != null ? initial : val;
  wrap.append(inp); inp.focus();
  if (initial == null && opts.selAll) inp.select(); else inp.setSelectionRange(inp.value.length, inp.value.length);
  G.ed = { pid: p.id, single: !!opts.single, inp, row, col, orig: val, ac: null, acIdx: -1, acItems: [], quick: initial != null, t0: performance.now() };
  inp.addEventListener('input', () => acUpdate());
  if (initial != null && typeof draftWrite === 'function') draftWrite();
  inp.addEventListener('keydown', edKey);
  inp.addEventListener('blur', () => setTimeout(() => { if (G.ed && G.ed.inp === inp && document.activeElement !== inp) commitEdit(); }, 120));
  acUpdate();
}
function commitEdit(move, single) {
  const e = G.ed; if (!e) return;
  // przełączono zakładkę zanim edycja się zapisała – zapisz w Pracy, w której pisano (nie w nowo otwartej)
  if (e.pid && e.pid !== S.cur && S.prace.some(q => q.id === e.pid)) { const cur = S.cur, tab = S.tab; S.cur = e.pid; try { commitEdit0(null, single); } finally { S.cur = cur; S.tab = tab; renderAll(); } return; }
  return commitEdit0(move, single);
}
function commitEdit0(move, single) {
  const e = G.ed; if (!e) return; G.ed = null; single = single || e.single;
  if (typeof durClearSoon === 'function') durClearSoon(DRAFT_KEY, draftClear); else if (typeof draftClear === 'function') draftClear();
  let v = e.inp.value.trim();
  if (e.col.date) v = /^x$/i.test(v) ? 'X' : v.replace(/\s*\+\s*/g, '+'); // małe litery zostają tak, jak wpisano (pojazdy i tak rozpoznawane bez względu na wielkość liter)
  if (e.col.k === 'm1' || e.col.k === 'm2') v = v.toUpperCase();
  e.inp.remove(); acClose();
  const f = e.col.date ? 'd:' + e.col.date : e.col.k;
  if (e.col.k === 'km') { v = v.replace(/\s/g, '').replace(',', '.'); if (v !== '' && !isFinite(+v)) { toast('Km musi być liczbą (np. 123 albo 123,5) – nic nie zapisano', 'warn'); G.ed = null; refreshCells([]); return; } if (e.orig && v === String(e.orig).replace(',', '.')) v = e.orig; }
  if (v !== e.orig || (e.col.date && e.row.ob.prop && e.row.ob.prop.date === e.col.date)) {
    G.lastEntry = { v, date: !!e.col.date, k: e.col.k };
    const ch = [{ u: e.row.r.uid, f, v: e.col.k === 'km' ? (parseFloat(v) || 0) : v }];
    const isM = e.col.k === 'm1' || e.col.k === 'm2';
    if (isM && v && v.split('/').some(n => mxSplit(n))) single = true; /* „51-NAZWISKO” = tylko ten kurs, kolor służby 51 */
    if (isM && single) ch.push({ u: e.row.r.uid, f: 'mx', v: v ? 1 : '' }); // tylko ten kurs (Alt+Enter)
    else { if (isM && e.row.r.mx) ch.push({ u: e.row.r.uid, f: 'mx', v: '' }); ch.push(...crewChanges(e.row.r, e.col.k, v)); }
    const nOth = ch.filter(c => c.f !== 'mx' && c.u !== e.row.r.uid).length + ch.filter(c => c.u === e.row.r.uid && c.f !== f && c.f !== 'mx').length;
    applyChanges(ch, `Edycja ${e.row.ob.id} ${e.row.r.nr} ${e.col.date ? shortDate(e.col.date) : e.col.t}` + (isM && single ? ' (tylko ten kurs)' : nOth ? ` (+${nOth} kursów służby)` : ''));
    if (isM && single && v) toast(`${v} – wpisano tylko w kursie ${e.row.r.nr} (wyjątek, Alt+Enter)`, 'ok');
    else if (nOth) toast((e.col.k === 'sl' ? `Sł. ${v}: dociągnięto maszynistę` : `Sł. ${e.row.r.sl}: ${v} – wpisano automatycznie w ${nOth} innych kursach tej służby`), 'ok');
    if (e.col.k === 'm1' || e.col.k === 'm2') for (let n of v.split('/').map(s => s.trim())) { const x = mxSplit(n); if (x) n = x.name.toUpperCase(); if (n && n !== 'X' && !S.drivers.includes(n)) { S.drivers.push(n); S.drivers.sort(); } }
  }
  $('#gridwrap').focus({ preventScroll: true });
  if (move) moveCursor(move[0], move[1]);
}
/* Spójność drużyny: maszynista przypisany do służby jest wpisywany przy każdym jej kursie;
   wpisanie numeru służby dociąga maszynistę z innych kursów tej służby. */
function crewChanges(row, k, v) {
  // wpisz nazwisko raz – trafi do każdego kursu tej służby (także do służb łączonych, np. 52/53)
  const p = curPraca(); const out = []; const sp = x => String(x || '').split('/').map(t => t.trim());
  const want = new Map(); // u -> nowa wartość
  if ((k === 'm1' || k === 'm2') && row.sl) {
    const sls = sp(row.sl).filter(Boolean), ns = sp(v);
    const nameFor = s => { const i = sls.indexOf(s); return sls.length === 1 ? v : (ns[i] ?? ''); };
    for (const ob of p.obiegi) for (const r of ob.rows) {
      if (r === row || !r.sl) continue;
      /* MECHANIZM 10.82 „JEDNA SŁUŻBA = JEDNO NAZWISKO” (dyspozytor 29.12, IMG_8289/8290): kurs „tylko ten kurs” (mx) zostaje bez zmian
         TYLKO gdy ma wpis „NN-NAZWISKO” (inna służba). Zwykłe nazwisko z pozostawionym znacznikiem mx (np. po Nowym dniu) dostaje nazwisko służby. Nie usuwać. */
      if (r.mx && String(r[k] || '').split('/').some(n => mxSplit(n))) continue;
      const rs = sp(r.sl).filter(Boolean); if (!rs.some(x => sls.includes(x))) continue;
      let nv;
      if (rs.length === 1) nv = nameFor(rs[0]);
      else { const cur = sp(r[k]); while (cur.length < rs.length) cur.push(''); rs.forEach((x, j) => { if (sls.includes(x)) cur[j] = nameFor(x); }); nv = cur.join(' / '); }
      if (r[k] !== nv && (nv || String(r[k] || '').trim() === String(row[k] || '').trim())) want.set(r.uid, nv); // wpis i usunięcie działają na całą służbę
    }
  }
  for (const [u, nv] of want) { out.push({ u, f: k, v: nv }); const fr = findRow(p, u); if (fr && fr.r.mx) out.push({ u, f: 'mx', v: '' }); } /* 10.82: znacznik zdjęty razem z nowym nazwiskiem */
  if (k === 'sl' && v) {
    // wpisanie numeru służby dociąga maszynistę z innych kursów tej służby
    const crewOf = s => { for (const ob of p.obiegi) for (const r of ob.rows) if (r !== row && !r.mx && r.sl === s && (r.m1 || r.m2)) return r; return null; };
    const parts = sp(v).filter(Boolean);
    let m1 = row.m1 || '', m2 = row.m2 || '';
    const oldSl = String(row.sl || '').trim(), moved = oldSl && oldSl !== String(v).trim();
    let found = false;
    if (parts.length === 1) { const c = crewOf(parts[0]); if (c) { found = true; m1 = c.m1; m2 = c.m2 || ''; out.push({ u: row.uid, f: 'm1', v: c.m1 }); out.push({ u: row.uid, f: 'm2', v: c.m2 || '' }); } }
    else { const names = parts.map(x => { const c = crewOf(x); return c ? (c.m1 || '') : ''; }); if (names.some(Boolean)) { found = true; m1 = names.join(' / '); out.push({ u: row.uid, f: 'm1', v: m1 }); } }
    // kurs przeszedł z innej służby do nowej (jeszcze bez maszynisty) – nazwisko poprzedniej służby nie może tu zostać
    if (!found && moved && !row.mx && (row.m1 || row.m2)) { m1 = m2 = ''; out.push({ u: row.uid, f: 'm1', v: '' }); out.push({ u: row.uid, f: 'm2', v: '' }); }
    // służba trwa do zmiany: kolejne PUSTE kursy obiegu (bez służby) dostają nową służbę i jej maszynistę
    const ob = p.obiegi.find(o => o.rows.includes(row));
    if (ob) { const i = ob.rows.indexOf(row); for (let j = i + 1; j < ob.rows.length; j++) { const r = ob.rows[j]; const rs = String(r.sl || '').trim(); if (r.mx || rs) break; /* jak w Excelu: kursy, które już mają służbę, zostają bez zmian – uzupełniane są tylko puste */ out.push({ u: r.uid, f: 'sl', v }); if (m1) out.push({ u: r.uid, f: 'm1', v: m1 }); if (m2) out.push({ u: r.uid, f: 'm2', v: m2 }); } }
  }
  return out;
}
/* wklejanie / usuwanie: zmiana maszynisty lub służby obejmuje całą służbę (bez nadpisywania komórek zmienianych wprost) */
function addCrewProp(ch) {
  const p = curPraca(); const idx = new Map(); for (const ob of p.obiegi) for (const r of ob.rows) idx.set(r.uid, r);
  const seen = new Set(ch.map(c => c.u + '|' + c.f)); const extra = [];
  for (const c of ch) {
    if (!['m1', 'm2', 'sl'].includes(c.f)) continue; const r = idx.get(c.u); if (!r || r.mx) continue;
    const v = c.f === 'sl' ? String(c.v || '').trim() : String(c.v || '').toUpperCase().trim();
    for (const x of crewChanges(r, c.f, v)) { const k = x.u + '|' + x.f; if (seen.has(k)) continue; seen.add(k); extra.push(x); }
  }
  ch.push(...extra);
}
function cancelEdit() { const e = G.ed; if (!e) return; G.ed = null; if (typeof draftClear === 'function') draftClear(); e.inp.remove(); acClose(); $('#gridwrap').focus({ preventScroll: true }); }
function edKey(ev) {
  const e = G.ed; if (!e) return;
  ev.stopPropagation();
  const k = ev.key;
  if (e.ac && e.acItems.length) {
    if (k === 'ArrowDown') { ev.preventDefault(); e.acIdx = (e.acIdx + 1) % e.acItems.length; acPaint(); return; }
    if (k === 'ArrowUp') { ev.preventDefault(); e.acIdx = (e.acIdx - 1 + e.acItems.length) % e.acItems.length; acPaint(); return; }
    if ((k === 'Enter' || k === 'Tab') && e.acIdx >= 0) { ev.preventDefault(); acAccept(e.acItems[e.acIdx]); if (k === 'Tab') commitEdit([0, ev.shiftKey ? -1 : 1]); else commitEdit([ev.shiftKey ? -1 : 1, 0]); return; }
  }
  if (k === 'Enter' && ev.altKey) { ev.preventDefault(); commitEdit([1, 0], true); return; }
  if (k === 'Enter' && ev.ctrlKey && typeof xlFillSelection === 'function' && xlSelCount() > 1) { ev.preventDefault(); xlFillSelection(e.inp.value); return; }
  if (k === 'Enter' && ev.ctrlKey) { ev.preventDefault(); const r = G.sel.r, c = G.sel.c; commitEdit(); G.sel.r = r; G.sel.c = c; G.sel.ar = r; G.sel.ac = c; fillObieg(); return; }
  if (k === 'Enter') { ev.preventDefault(); commitEdit([ev.shiftKey ? -1 : 1, 0]); return; }
  if (k === 'Tab') { ev.preventDefault(); commitEdit([0, ev.shiftKey ? -1 : 1]); return; }
  if (k === 'Escape') { ev.preventDefault(); if (e.ac) acClose(); else cancelEdit(); return; }
  if (e.quick && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) && !ev.shiftKey) {
    ev.preventDefault(); const m = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k]; commitEdit(m); return;
  }
  if (k === 'F2') { ev.preventDefault(); e.quick = !e.quick; toast(e.quick ? 'Tryb wprowadzania (strzałki przechodzą dalej)' : 'Tryb edycji (strzałki w tekście)'); }
}
/* autouzupełnianie */
function acSource(col) {
  const p = curPraca();
  if (col.ac === 'drv') return S.drivers.map(d => ({ v: d, n: 'maszynista' }));
  if (col.ac === 'sl') { const set = new Set(); p.obiegi.forEach(o => o.rows.forEach(r => r.sl && set.add(r.sl))); return [...set].sort((a, b) => parseInt(a) - parseInt(b)).map(v => ({ v, n: 'służba' })); }
  if (col.ac === 'tag') return TAGS.map(t => ({ v: t.key, n: t.label }));
  if (col.ac === 'veh') {
    const m = new Map();
    const d0 = (G.ed && G.ed.col.date) || todayIso();
    for (const f of S.fleet) { const av = MECH.avail(f.id, d0); if (av !== 'GD') continue; const st = MECH.worst(f.id, d0); if (f.alias) f.alias.split(/[,\s]+/).filter(Boolean).forEach(a => m.set(a, f.id)); m.set(f.id, f.ser + (st === 'err' ? ' · ⚠ przegląd' : st === 'warn' ? ' · zbliża się przegląd' : '')); }
    for (const [rid, days] of Object.entries(p.cells)) for (const v of Object.values(days)) for (const t of vehTokens(v)) if (!m.has(t)) m.set(t, 'użyty w tej Pracy');
    const list = [...m.entries()].map(([v, n]) => ({ v, n }));
    for (const t of TAGS) list.push({ v: t.key, n: t.label, tag: true });
    list.push({ v: 'X', n: 'nie kursuje / odwołany' });
    return list;
  }
  return [];
}
function acUpdate() {
  const e = G.ed; if (!e) return;
  const src = acSource(e.col); if (!src.length) return acClose();
  const val = e.inp.value; let q = val, prefix = '';
  if (e.col.date) { const m = /^(.*[+\s-])([^+\s-]*)$/.exec(val); if (m) { prefix = m[1]; q = m[2]; } }
  const nq = norm(q);
  if (!nq && !(e.col.ac === 'tag' || (e.col.date && prefix))) return acClose();
  let items = src.filter(x => norm(x.v).startsWith(nq)).concat(src.filter(x => !norm(x.v).startsWith(nq) && norm(x.v).includes(nq) && nq));
  if (e.col.date && !prefix) items = items.filter(x => !x.tag);
  if (e.col.ac === 'sl') items = items.filter(x => norm(x.v).startsWith(nq));
  if (items.length === 1 && norm(items[0].v) === nq) return acClose();
  items = items.slice(0, 12).map(x => ({ ...x, full: prefix + x.v + (x.tag && prefix && !prefix.endsWith(' ') ? '' : '') }));
  if (!items.length) return acClose();
  e.acItems = items; e.acIdx = (e.col.date || ['sl', 'm1', 'm2', 'uw'].includes(e.col.k)) ? -1 : 0; // w dniach Enter zatwierdza to, co wpisano (np. 1250+1266); ↓ wybiera z listy
  if (!e.ac) { e.ac = h('div', { class: 'ac' }); e.ac.addEventListener('mousedown', ev => { ev.preventDefault(); ev.stopPropagation(); e.inp.focus(); }); $('#gridwrap').append(e.ac); }
  e.ac.style.left = e.inp.style.left; e.ac.style.top = (parseFloat(e.inp.style.top) + e.inp.offsetHeight) + 'px';
  acPaint();
}
function acPaint() {
  const e = G.ed; if (!e || !e.ac) return;
  e.ac.innerHTML = '';
  e.acItems.forEach((it, i) => {
    const d = h('div', { class: i === e.acIdx ? 'on' : '', onmousedown: ev => { ev.preventDefault(); acAccept(it); } }, h('span', {}, it.v), h('small', {}, it.n || ''));
    e.ac.append(d);
  });
}
function acAccept(it) {
  const e = G.ed; if (!e) return;
  let full = it.full;
  if (it.tag) { const base = e.inp.value.replace(/[+\s-][^+\s-]*$/, '').trim(); full = (base ? base + '-' : '') + it.v; }
  e.inp.value = full; acClose(); e.inp.focus();
}
function acClose() { const e = G.ed; if (e && e.ac) { e.ac.remove(); e.ac = null; e.acItems = []; } else $$('#gridwrap .ac').forEach(x => x.remove()); }

/* ---------- operacje ---------- */
function moveCursor(dr, dc, extend) {
  let r = G.sel.r + dr, c = G.sel.c + dc;
  setSel(r, c, extend);
}
function jumpEdge(dr, dc, extend) {
  // Ctrl+strzałka: w pionie – początek/koniec obiegu lub sąsiedni obieg; w poziomie – krawędź danych
  let r = G.sel.r, c = G.sel.c; if (!G.rows.length) return;
  if (dr) {
    if (!G.rows[r]) r = 0;
    if (G.rows[r].sum && dr > 0) { setSel(Math.min(G.rows.length - 1, r + 1), c, extend); return; }
    const ob = G.rows[r].ob;
    let first = G.rows.findIndex(x => x.ob === ob), last = first; while (G.rows[last + 1] && G.rows[last + 1].ob === ob) last++;
    if (dr > 0) r = r < last ? last : Math.min(G.rows.length - 1, last + 1);
    else r = r > first ? first : Math.max(0, first - 1);
    if (dr < 0 && r !== G.sel.r && r < first) { const ob2 = G.rows[r].ob; r = G.rows.findIndex(x => x.ob === ob2); }
  } else c = dc > 0 ? G.cols.length - 1 : 0;
  setSel(r, c, extend);
}
function selectedCells(onlyEditable = true) {
  const { r0, r1, c0, c1 } = selRect(); const out = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const row = G.rows[r], col = G.cols[c]; if (!row || !col) continue; if (!onlyEditable || isEditable(row, col)) out.push({ r, c, row, col }); }
  return out;
}
const fieldOf = col => col.date ? 'd:' + col.date : col.k;
/* propozycja (szary wpis z poprzedniego dnia) – czy pokazywać ją w tej komórce */
function propOn(ob, uid, d) { return !!(ob.prop && ob.prop.date === d && !(ob.prop.off && ob.prop.off[uid])); }
function clearSel(noProp) {
  if (!G.rows.length) return; if (typeof xaRo === 'function' && xaRo()) return;
  { const all = selectedCells(false); if (typeof sumKmClear === 'function' && all.length && all.every(x => x.row && x.row.sum)) { sumKmClear(all); return; } } // tylko żółte wiersze → usuń ręczne km
  const cells = selectedCells();
  if (cells.length > 200) { const nz = cells.filter(x => { try { return cellText(x.row, x.col, curPraca()) !== ''; } catch (e) { return true; } }).length; if (nz > 200 && !confirm(`Wyczyścić ${nz} wypełnionych komórek? Ctrl+Z przywraca.`)) return; }
  const ch = cells.map(x => ({ u: x.row.r.uid, f: fieldOf(x.col), v: x.col.k === 'km' ? 0 : '' }));
  // Delete na propozycji = odrzucenie propozycji w tych komórkach (z możliwością Ctrl+Z)
  const p = curPraca();
  const offs = cells.filter(x => x.col.date && !x.row.sum && !getCell(p, x.row.r.uid, x.col.date) && propOn(x.row.ob, x.row.r.uid, x.col.date)).map(x => ({ ob: x.row.ob, u: x.row.r.uid }));
  if (cells.length === 1 && !noProp) addCrewProp(ch); // jak w Excelu: czyści się tylko to, co zaznaczone
  const n = applyChanges(ch, 'Wyczyszczenie');
  if (offs.length) {
    const set = on => { for (const o of offs) { const pp = S.prace.find(x => x.id === p.id); const ob = (pp && pp.obiegi.find(b => b.id === o.ob.id)) || o.ob; if (!ob.prop) continue; o.ob = ob; ob.prop.off ||= {}; if (on) o.ob.prop.off[o.u] = 1; else delete o.ob.prop.off[o.u]; } save(); renderGrid(true); };
    set(true);
    undoStack.push({ label: 'usunięcie propozycji', custom: true, undo: () => set(false), redo: () => set(true) }); redoStack.length = 0;
    logChange(`${p.name}: usunięto ${offs.length} propozycji obsady`);
  }
  if (n || offs.length) toast(`Wyczyszczono ${n + offs.length} kom.`);
}
function copyTSV(cut) {
  const p = curPraca(); const { r0, r1, c0, c1 } = selRect(); const lines = [];
  for (let r = r0; r <= r1; r++) { const a = []; for (let c = c0; c <= c1; c++) { const row = G.rows[r], col = G.cols[c]; let t = cellText(row, col, p); if (!t && col.date && row && !row.sum && row.r && propOn(row.ob, row.r.uid, col.date)) t = row.ob.prop.v; a.push(t); } lines.push(a.join('\t')); }
  // jak w Excelu: kopiujemy też formatowanie (kolory, pogrubienie…)
  const fm = []; for (let r = r0; r <= r1; r++) { const a = []; for (let c = c0; c <= c1; c++) { const row = G.rows[r], col = G.cols[c]; const f = row && !row.sum && row.r && S.fmt ? S.fmt[gridFmtKey(p, row, col)] : null; a.push(f ? { ...f } : null); } fm.push(a); }
  const sumIdx = []; for (let r = r0; r <= r1; r++) if (G.rows[r] && G.rows[r].sum) sumIdx.push(r - r0);
  const nrun = []; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const row = G.rows[r], col = G.cols[c]; if (col && col.date && row && !row.sum && row.r && !runsOn(row.r, col.date)) nrun.push((r - r0) + ',' + (c - c0)); } /* „X” = dzień bez kursu (nie wpis) */
  const uids = []; for (let r = r0; r <= r1; r++) { const row = G.rows[r]; uids.push(row && row.r && !row.sum ? row.r.uid : null); } /* 10.75: tożsamość skopiowanych wierszy */
  G.clip = { tsv: lines.join('\n'), fmt: fm, sumIdx, nrun, t: Date.now(), uids, pid: p.id };
  try { localStorage.setItem('pracaSA.clipRows', JSON.stringify({ tsv: G.clip.tsv, uids, pid: p.id, sumIdx, nrun, t: G.clip.t })); } catch (e) { } /* ta sama Praca w innym oknie / po odświeżeniu też wie, z jakich wierszy kopiowano */
  if (cut) setTimeout(() => clearSel(true), 0);
  toast(`${cut ? 'Wycięto' : 'Skopiowano'} ${(r1 - r0 + 1) * (c1 - c0 + 1)} kom.`);
  return G.clip.tsv;
}
function pasteTSV(text, mode) { // mode: undefined = wszystko, 'values' = tylko wartości, 'formats' = tylko formaty
  if (text == null) return;
  if (typeof xaRo === 'function' && xaRo()) return; if (!G.rows.length) return;
  const rows = text.replace(/\r/g, '').replace(/\n$/, '').split('\n').map(l => l.split('\t'));
  const { r0, r1, c0, c1 } = selRect(); const ch = []; let skipped = 0;
  const single = rows.length === 1 && rows[0].length === 1;
  const norm0 = t => String(t || '').replace(/\r/g, '').replace(/\n$/, '');
  const ownClip = !!(G.clip && G.clip.tsv && G.clip.tsv.replace(/\r/g, '').replace(/\n$/, '') === text.replace(/\r/g, '').replace(/\n$/, ''));
  const sumSkip = new Set(ownClip ? G.clip.sumIdx || [] : []); const nrun = new Set(ownClip ? G.clip.nrun || [] : []);
  const R = single ? r1 - r0 + 1 : rows.length, C = single ? c1 - c0 + 1 : rows[0].length;
  /* 10.75 MECHANIZM (dyspozytor 26.12.2026: wklejenie 206 kratek w Pracy C rozrzuciło pojazdy po obcych wierszach w każdym obiegu): blok skopiowany w programie z TEJ SAMEJ Pracy wraca do SWOICH wierszy (ten sam pociąg), nawet gdy widok się zmienił między Ctrl+C a Ctrl+V (filtr, inna kolejność, inne okno, odświeżenie). Gdy kopiujesz jeden obieg i wklejasz na inny (inne wiersze) – wkleja się po kolei jak w Excelu. Nie usuwać. */
  let rmap = null; { let cl = ownClip ? G.clip : null; if (!cl || !cl.uids) { try { const x = JSON.parse(localStorage.getItem('pracaSA.clipRows') || 'null'); if (x && x.uids && norm0(x.tsv) === norm0(text)) cl = x; } catch (e) { } }
    const pp = curPraca(); if (!single && cl && cl.uids && cl.pid === (pp && pp.id) && (cl.uids.length === rows.length || cl.uids.length === norm0(text).split('\n').length + 1 || cl.uids.length === text.replace(/\r/g, '').split('\n').length) && rows.length > 1 /* ostatnia pusta kratka bloku = brak końcowej linii w tekście */) {
      const src = cl.uids, tgt = []; for (let i = 0; i < R; i++) { const rw = G.rows[r0 + i]; tgt.push(rw && rw.r && !rw.sum ? rw.r.uid : null); }
      const sv = src.filter(Boolean), same = src.every((u, i) => u === tgt[i]);
      const at = new Map(); G.rows.forEach((rw, k) => { if (rw && rw.r && !rw.sum) at.set(rw.r.uid, k); });
      if (!same && sv.length && sv.filter(u => at.has(u)).length * 2 >= sv.length) { /* wiersze źródła są w tej Pracy (widoczne teraz) */ const pos = src.map(u => (u && at.has(u)) ? at.get(u) : (u ? -1 : null)); const k0 = pos.findIndex(x => x != null && x >= 0); const ciag = k0 >= 0 && pos.every((x, i) => x == null || x === pos[k0] - k0 + i); /* wiersze źródła nadal leżą po kolei (widok się nie zmienił) → wklejanie po kolei jak w Excelu (np. z przesunięciem); rozsypane → każdy wiersz do swojego pociągu */ if (!ciag) rmap = pos.map(x => x == null ? -1 : x); }
      if (!ownClip && cl.sumIdx) { cl.sumIdx.forEach(k => sumSkip.add(k)); (cl.nrun || []).forEach(k => nrun.add(k)); }
    } }
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    const r = rmap ? rmap[i] : r0 + i, c = c0 + j; if (r < 0 || r >= G.rows.length || c >= G.cols.length) continue;
    const row = G.rows[r], col = G.cols[c]; let v = single ? rows[0][0] : (rows[i] || [])[j];
    if (v == null || mode === 'formats' || sumSkip.has(i)) continue; v = v.trim();
    if (isSumTxt(v) || /^stan na koniec/i.test(v)) continue;
    if (col.date && isSumTxt(v)) continue;
    if (col.date && /^x$/i.test(v) && nrun.has(single ? '0,0' : i + ',' + j)) continue; /* „X” = nie kursuje w źródle – nie wklejamy */
    if (!isEditable(row, col)) { if (v && v !== 'X') skipped++; continue; }
    if (col.date && /^x$/i.test(v)) v = 'X';
    if (col.k === 'm1' || col.k === 'm2') { v = v.toUpperCase(); for (const n of v.split('/').map(s => s.trim())) if (n && n !== 'X' && !S.drivers.includes(n)) { S.drivers.push(n); S.drivers.sort(); } }
    ch.push({ u: row.r.uid, f: fieldOf(col), v: col.k === 'km' ? (parseFloat(v.replace(',', '.')) || 0) : v });
  }
  // jak w Excelu: blok wkleja się dokładnie w zaznaczone komórki; tylko pojedyncza wartość w jedną komórkę rozchodzi się na całą służbę (jak przy wpisaniu)
  if (single && r0 === r1 && c0 === c1) { const mxc = ch.filter(c => (c.f === 'm1' || c.f === 'm2') && String(c.v).split('/').some(n => mxSplit(n))); if (mxc.length) mxc.forEach(c => ch.push({ u: c.u, f: 'mx', v: 1 })); else addCrewProp(ch); }
  // formatowanie z własnego schowka
  let fop = null;
  const norm = t => String(t || '').replace(/\r/g, '').replace(/\n$/, '');
  if (mode !== 'values' && G.clip && G.clip.fmt && norm(G.clip.tsv) === norm(text)) {
    const p = curPraca(); const keys = [], news = [];
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      const r = rmap ? rmap[i] : r0 + i, c = c0 + j; if (r < 0 || r >= G.rows.length || c >= G.cols.length) continue;
      const row = G.rows[r], col = G.cols[c]; if (!row || row.sum || !row.r) continue;
      const f = single ? G.clip.fmt[0][0] : (G.clip.fmt[i] || [])[j];
      keys.push(gridFmtKey(p, row, col)); news.push(f ? { ...f } : null);
    }
    const st = fmtStore(); const olds = keys.map(k => st[k] ? { ...st[k] } : null);
    news.forEach((f, i) => { const o = olds[i]; let n = f ? { ...f } : {}; delete n.nt; if (o && o.nt) n.nt = o.nt; news[i] = Object.keys(n).length ? n : null; });
    if (keys.some((k, i) => JSON.stringify(olds[i]) !== JSON.stringify(news[i]))) fop = { keys, olds, news };
  }
  const n = applyChanges(ch, 'Wklejenie');
  if (fop) {
    fmtPut(fop.keys, fop.news);
    if (n) undoStack[undoStack.length - 1].fmt = fop;
    else { undoStack.push({ label: 'Wklejenie formatu', custom: true, undo: () => { fmtPut(fop.keys, fop.olds); renderGrid(true); }, redo: () => { fmtPut(fop.keys, fop.news); renderGrid(true); } }); redoStack.length = 0; }
    renderGrid(true);
  }
  if (!single) { G.sel.ar = Math.min(G.rows.length - 1, r0 + R - 1); G.sel.ac = Math.min(G.cols.length - 1, c0 + C - 1); G.sel.r = r0; G.sel.c = c0; paintSel(); }
  toast(`Wklejono ${n} kom.` + (skipped ? ` · pominięto ${skipped} (nie kursuje / kolumna planu)` : ''));
}
function fillDir(dir) {
  const { r0, r1, c0, c1 } = selRect(); const p = curPraca(); const ch = [];
  if (dir === 'down') {
    if (r0 === r1) { if (r0 === 0) return; for (let c = c0; c <= c1; c++) { const src = dataVal(G.rows[r0 - 1], G.cols[c], p); if (G.cols[c].date && !(G.rows[r0 - 1] || {}).sum && !runsOn(G.rows[r0 - 1].r, G.cols[c].date)) continue; if (isEditable(G.rows[r0], G.cols[c]) && src !== 'X' && !(G.rows[r0 - 1] || {}).sum) ch.push({ u: G.rows[r0].r.uid, f: fieldOf(G.cols[c]), v: src }); } }
    else for (let c = c0; c <= c1; c++) { const src = dataVal(G.rows[r0], G.cols[c], p); if (G.rows[r0].sum || (G.cols[c].date && !runsOn(G.rows[r0].r, G.cols[c].date))) continue; for (let r = r0 + 1; r <= r1; r++) if (isEditable(G.rows[r], G.cols[c])) ch.push({ u: G.rows[r].r.uid, f: fieldOf(G.cols[c]), v: src }); }
  } else {
    if (c0 === c1) { if (c0 === 0) return; for (let r = r0; r <= r1; r++) { const src = dataVal(G.rows[r], G.cols[c0 - 1], p); if (isEditable(G.rows[r], G.cols[c0]) && !G.rows[r].sum && (!G.cols[c0 - 1].date || runsOn(G.rows[r].r, G.cols[c0 - 1].date))) ch.push({ u: G.rows[r].r.uid, f: fieldOf(G.cols[c0]), v: src }); } }
    else for (let r = r0; r <= r1; r++) { if (G.rows[r].sum) continue; const src = dataVal(G.rows[r], G.cols[c0], p); if (G.cols[c0].date && !runsOn(G.rows[r].r, G.cols[c0].date)) continue; for (let c = c0 + 1; c <= c1; c++) if (isEditable(G.rows[r], G.cols[c]) && src !== 'X') ch.push({ u: G.rows[r].r.uid, f: fieldOf(G.cols[c]), v: src }); }
  }
  for (const c of ch.filter(c => c.f === 'sl')) { const fr = findRow(p, c.u); if (fr) ch.push(...crewChanges(fr.r, 'sl', c.v).filter(x => x.u === c.u)); }
  const n = applyChanges(ch, dir === 'down' ? 'Wypełnij w dół' : 'Wypełnij w prawo'); toast(`Wypełniono ${n} kom.`);
}
/* Wypełnij cały obieg (dla każdego dnia w zaznaczeniu) wartością z komórki bieżącej */
function fillObieg(valueOverride) {
  const p = curPraca(); const { r0, r1, c0, c1 } = selRect(); const ch = [];
  const ccol = G.cols[G.sel.c];
  if (['sl', 'm1', 'm2'].includes(ccol.k)) {
    // Drużyna: przepisz służbę + maszynistów w dół obiegu aż do kursu z inną, ręcznie wpisaną służbą
    const row = G.rows[G.sel.r]; if (!row || row.sum) return; const ob = row.ob; const i0 = ob.rows.indexOf(row.r); if (i0 < 0) return;
    for (let i = i0 + 1; i < ob.rows.length; i++) {
      const r = ob.rows[i]; if (r.sl && !r.carry && r.sl !== row.r.sl) break;
      for (const k of ['sl', 'm1', 'm2']) if (r[k] !== row.r[k]) ch.push({ u: r.uid, f: k, v: row.r[k] });
    }
    // nocka (np. 205 góra/dół): maszynisty nie przepisujemy na drugą część służby – o to program pyta osobno przy wpisie
    let _nk = 0; try { const ids = slParts(row.r.sl); if (ids.length === 1 && typeof agsSplit === 'function') { const sp = agsSplit(p, ids[0]); const other = sp ? (sp.top.has(row.r.uid) ? sp.bot : sp.bot.has(row.r.uid) ? sp.top : null) : null; if (other) for (let j = ch.length - 1; j >= 0; j--) if ((ch[j].f === 'm1' || ch[j].f === 'm2') && other.has(ch[j].u)) { ch.splice(j, 1); _nk++; } } } catch (e) { }
    if (_nk) toast(`Druga część nocki służby ${row.r.sl} – maszynisty nie przepisano (wpisz go tam, jeśli robi drugą nockę)`, 'warn');
    const n = applyChanges(ch, 'Drużyna w dół obiegu'); toast(n ? `Służba ${row.r.sl || ''} przepisana na kolejne kursy obiegu` : 'Kolejne kursy mają już tę drużynę'); return;
  }
  const obs = [...new Set(G.rows.slice(r0, r1 + 1).map(x => x.ob))];
  for (let c = c0; c <= c1; c++) {
    const col = G.cols[c]; if (!col.date) continue;
    for (const ob of obs) {
      let v = valueOverride;
      if (v == null) {
        const rr = G.rows[G.sel.r]; v = rr.ob === ob && !rr.sum ? getCell(p, rr.r.uid, col.date) : '';
        if (!v) v = (ob.rows.map(r => getCell(p, r.uid, col.date)).find(Boolean)) || '';
        if (!v && ob.prop && ob.prop.date === col.date) v = ob.prop.v;
        v = vehTokens(v).join('+') || v;
      }
      if (!v) continue;
      for (const r of ob.rows) if (runsOn(r, col.date)) ch.push({ u: r.uid, f: 'd:' + col.date, v });
    }
  }
  const n = applyChanges(ch, 'Wypełnij obieg'); toast(n ? `Obieg wypełniony – ${n} kom.` : 'Brak wartości do rozpropagowania (wpisz pojazd w komórce)');
}
function copyPrevDay() {
  const p = curPraca(); const dates = pracaDates(p); const { r0, r1, c0, c1 } = selRect(); const ch = [];
  for (let c = c0; c <= c1; c++) {
    const col = G.cols[c]; if (!col.date) continue; const di = dates.indexOf(col.date);
    for (let r = r0; r <= r1; r++) {
      const row = G.rows[r]; if (!runsOn(row.r, col.date)) continue;
      let v = '';
      for (let k = di - 1; k >= 0 && !v; k--) if (runsOn(row.r, dates[k])) v = getCell(p, row.r.uid, dates[k]);
      v = vehTokens(v).join('+');
      if (v) ch.push({ u: row.r.uid, f: 'd:' + col.date, v });
    }
  }
  const n = applyChanges(ch, 'Kopia z dnia poprzedniego'); toast(n ? `Przeniesiono obsadę z dnia poprzedniego – ${n} kom.` : 'Brak danych w dniu poprzednim');
}
function toggleTag(tag) {
  const p = curPraca(); const ch = [];
  /* 10.38: kursor na godzinie przyjazdu (PRZYJ.) = ten sam wpis co w UWAGACH PRZEJŚCIA tego kursu (np. PALIWO – godzina przyjazdu się podkreśla) */
  const uwCol = G.cols.find(c => c.k === 'uw'), seen = new Set();
  const cells = selectedCells(false).map(x => x.col.k === 'prz' && uwCol && !(x.row && x.row.sum) ? { ...x, col: uwCol } : x).filter(x => (x.col.date || x.col.k === 'uw') && x.row && x.row.r && isEditable(x.row, x.col) && !seen.has(x.row.r.uid + '|' + x.col.k + '|' + (x.col.date || '')) && seen.add(x.row.r.uid + '|' + x.col.k + '|' + (x.col.date || '')));
  if (!cells.length) { toast(`„${tag}” – ustaw kursor w komórce dnia (pojazd), na godzinie przyjazdu albo w kolumnie UWAGI i kliknij ponownie`, 'warn'); gridFocus(); return; }
  const allHave = cells.every(x => hasTag(cellText(x.row, x.col, p), tag));
  for (const x of cells) {
    let v = cellText(x.row, x.col, p);
    if (allHave) v = v.replace(new RegExp('\\s*[-+]?\\s*' + tag.replace(/[.+]/g, '\\$&') + '\\.?', 'i'), '').trim();
    else if (!hasTag(v, tag)) v = v ? (x.col.date ? v + '-' + tag : v + ', ' + tag) : tag;
    ch.push({ u: x.row.r.uid, f: fieldOf(x.col), v });
  }
  const n = applyChanges(ch, (allHave ? 'Usunięto ' : 'Dodano ') + tag); if (n) toast(`${allHave ? 'Usunięto' : 'Dodano'} „${tag}” – ${n} kom.`); gridFocus();
}
function acceptProposals() {
  const p = curPraca(); const ch = [];
  for (const ob of p.obiegi) if (ob.prop) for (const r of ob.rows) if (runsOn(r, ob.prop.date) && !getCell(p, r.uid, ob.prop.date) && propOn(ob, r.uid, ob.prop.date)) ch.push({ u: r.uid, f: 'd:' + ob.prop.date, v: ob.prop.v });
  const n = applyChanges(ch, 'Zatwierdzenie propozycji obsady'); toast(n ? `Zatwierdzono propozycje – ${n} kom.` : 'Brak propozycji do zatwierdzenia', n ? 'ok' : '');
}
function selectObiegRows(ri, allCols) {
  const ob = G.rows[ri].ob; const first = G.rows.findIndex(x => x.ob === ob);
  let last = first; while (G.rows[last + 1] && G.rows[last + 1].ob === ob) last++;
  G.sel.ar = first; G.sel.r = last;
  if (allCols) { G.sel.ac = 0; G.sel.c = G.cols.length - 1; } else G.sel.ac = G.sel.c;
  paintSel();
}
/* ---------- wyszukiwanie ---------- */
function runSearch(q) {
  const p = curPraca(); G.hits = []; const nq = norm(q).trim();
  if (nq) G.rows.forEach((row, ri) => G.cols.forEach((col, ci) => { const t = cellText(row, col, p); if (t && t !== 'X' && norm(t).includes(nq)) G.hits.push([ri, ci]); }));
  G.hitIdx = -1; applyHits();
  $('#searchCount').textContent = nq ? `${G.hits.length} wyn.` : '';
  { const old = $('#searchOther'); if (old) old.remove(); }
  if (nq) try { // cały miesiąc: trafienia w drugiej Pracy (D / C) tego samego miesiąca
    const m0 = (pracaDates(p)[0] || '').slice(0, 7); const other = [];
    for (const q2 of S.prace) { if (q2 === p || !pracaDates(q2).some(d => d.slice(0, 7) === m0)) continue; let n = 0; const ds = pracaDates(q2);
      for (const ob of q2.obiegi) for (const r of ob.rows) { if ([r.nr, r.od, r.do, r.rodz, ob.id].some(v => v && norm(String(v)).includes(nq))) n++; for (const d of ds) { const v = getCell(q2, r.uid, d); if (v && v !== 'X' && norm(String(v)).includes(nq)) n++; } }
      if (n) other.push([q2, n]); }
    if (other.length) { const sp = h('span', { id: 'searchOther', class: 'muted', style: 'margin-left:4px' }, ' też w: ', ...other.map(([q2, n]) => h('a', { href: '#', style: 'font-weight:600', title: 'Przejdź do tej Pracy i szukaj tam', onclick: ev => { ev.preventDefault(); const qq = $('#searchInp').value; S.cur = q2.id; openTab('p:' + q2.id); setTimeout(() => { $('#searchInp').value = qq; runSearch(qq); nextHit(1); }, 50); } }, `${q2.name} (${n}) `)));
      $('#searchCount').after(sp); }
  } catch (e) { }
}
function applyHits() { $$('#gridwrap td.hit').forEach(td => td.classList.remove('hit')); for (const [r, c] of G.hits) { const td = G.tds[r] && G.tds[r][c]; if (td) td.classList.add('hit'); } }
function nextHit(dir = 1) {
  if (!G.hits.length) return;
  G.hitIdx = (G.hitIdx + dir + G.hits.length) % G.hits.length; const [r, c] = G.hits[G.hitIdx]; setSel(r, c);
  $('#searchCount').textContent = `${G.hitIdx + 1}/${G.hits.length}`;
}
function gotoRowUid(uidv, date) {
  if (S.view !== 'grid') showView('grid');
  if (curTabKey() !== 'p:' + S.cur) openTab('p:' + S.cur);
  let ri = G.rows.findIndex(x => x.r.uid === uidv);
  if (ri < 0) { const p = curPraca(); const ob = p.obiegi.find(o => o.rows.some(r => r.uid === uidv));
    if (ob && typeof obZwiniety === 'function' && obZwiniety(p, ob.id)) obZwin(ob.id, false);
    ri = G.rows.findIndex(x => x.r.uid === uidv);
    if (ri < 0 && ob && typeof xfActive === 'function' && xfActive()) { XF.f = {}; renderGrid(true); toast('Wyłączono filtr, żeby pokazać kurs'); ri = G.rows.findIndex(x => x.r.uid === uidv); }
    if (ri < 0) return; }
  let ci = date ? G.cols.findIndex(c => c.date === date) : G.cols.findIndex(c => c.k === 'nr');
  if (ci < 0) ci = G.sel.c;
  setSel(ri, ci); $('#gridwrap').focus({ preventScroll: true });
}

/* ---------- zdarzenia arkusza ---------- */
function initGridEvents() {
  const wrap = $('#gridwrap');
  let drag = false;
  wrap.addEventListener('mousedown', ev => {
    // kliknięcie w tabelę kończy wyszukiwanie – żółte wyniki znikają (jak w Excelu)
    if (G.hits && G.hits.length && ev.target.closest('td[data-r]')) { if (typeof closeSearch === 'function' && $('#search') && $('#search').classList.contains('on')) closeSearch(); else { G.hits = []; applyHits(); } }
    if (ev.target.closest('.editor,.ac')) return;
    const td = ev.target.closest('td[data-r]'); const th = ev.target.closest('th[data-hc]');
    if (G.ed) commitEdit();
    if (td) {
      const r = +td.dataset.r, c = +td.dataset.c;
      if (ev.button === 2) { const { r0, r1, c0, c1 } = selRect(); if (r < r0 || r > r1 || c < c0 || c > c1) setSel(r, c); return; }
      if (G.cols[c].k === 'ob' && !ev.shiftKey) { G.sel.c = c; selectObiegRows(r, ev.altKey); G.sel.c = Math.max(G.sel.c, 0); return; }
      setSel(r, c, ev.shiftKey); drag = true; ev.preventDefault(); wrap.focus({ preventScroll: true });
    } else if (th) {
      const c = +th.dataset.hc; if (ev.button === 2) return;
      if (ev.shiftKey) { G.sel.c = c; } else { G.sel.ac = c; G.sel.c = c; }
      G.sel.ar = 0; G.sel.r = G.rows.length - 1; paintSel(); ev.preventDefault(); wrap.focus({ preventScroll: true });
    }
  });
  let xhT = null, xhRaf = 0, lastScroll = 0; wrap.addEventListener('scroll', () => { lastScroll = performance.now(); G._sx = wrap.scrollLeft; G._sy = wrap.scrollTop; }, { passive: true });
  wrap.addEventListener('mousemove', ev => { if (performance.now() - lastScroll < 120) return; xhT = ev.target.closest('td[data-r]'); if (!xhRaf) xhRaf = requestAnimationFrame(() => { xhRaf = 0; if (xhT && xhT.isConnected) crossHair(+xhT.dataset.r, +xhT.dataset.c, 'colhov', 'rowhov'); }); });
  wrap.addEventListener('mouseleave', () => crossHair(null, null, 'colhov', 'rowhov'));
  wrap.addEventListener('mouseover', ev => { if (!drag) return; const td = ev.target.closest('td[data-r]'); if (td) { G.sel.r = +td.dataset.r; G.sel.c = +td.dataset.c; paintSel(); } });
  let asX = 0, asY = 0, asRaf = 0;
  const asStep = () => {
    asRaf = 0; if (!drag) return; const R = wrap.getBoundingClientRect(); const lx = R.left;
    const th = wrap.querySelector('thead'); const ty = R.top + (th ? th.offsetHeight : 0);
    const sp = (v, a, b) => v < a ? -Math.min(60, (a - v) * 0.6 + 4) : v > b ? Math.min(60, (v - b) * 0.6 + 4) : 0;
    const dy = sp(asY, ty + 18, R.bottom - 18), dx = sp(asX, lx + 18, R.right - 18);
    if (!dx && !dy) return;
    wrap.scrollTop += dy; wrap.scrollLeft += dx;
    const px = Math.max(lx + 4, Math.min(R.right - 6, asX)), py = Math.max(ty + 4, Math.min(R.bottom - 6, asY));
    const td = document.elementFromPoint(px, py); const t2 = td && td.closest && td.closest('td[data-r]');
    if (t2 && wrap.contains(t2)) { const r = +t2.dataset.r, c = +t2.dataset.c; if (r !== G.sel.r || c !== G.sel.c) { G.sel.r = r; G.sel.c = c; paintSel(); } }
    asRaf = requestAnimationFrame(asStep);
  };
  window.addEventListener('mousemove', ev => { if (!drag) return; if (!(ev.buttons & 1)) { drag = false; return; } asX = ev.clientX; asY = ev.clientY; if (!asRaf) asRaf = requestAnimationFrame(asStep); });
  window.addEventListener('mouseup', () => { drag = false; if (asRaf) { cancelAnimationFrame(asRaf); asRaf = 0; } });
  wrap.addEventListener('dblclick', ev => { const td = ev.target.closest('td[data-r]'); if (td) { setSel(+td.dataset.r, +td.dataset.c); startEdit(null, { acceptProp: true }); } });
  wrap.addEventListener('contextmenu', ev => { if (ev.target.closest('.editor')) return; ev.preventDefault();
    // jak w Excelu: prawy klik poza zaznaczeniem zaznacza klikniętą komórkę, w zaznaczeniu – zostawia zaznaczenie
    const td = ev.target.closest('td[data-r]'); if (td) { const r = +td.dataset.r, c = +td.dataset.c, q = selRect(); if (r < q.r0 || r > q.r1 || c < q.c0 || c > q.c1) setSel(r, c); }
    gridContextMenu(ev.clientX, ev.clientY); });
  wrap.addEventListener('scroll', () => { if (G.ed && performance.now() - (G.ed.t0 || 0) > 400) commitEdit(); });
  wrap.addEventListener('keydown', gridKey);
  document.addEventListener('copy', ev => { if (S.view !== 'grid' || G.ed || uiModalOpen() || $('#gridwrap').style.display === 'none' || (document.activeElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable))) return; if (getSelection && String(getSelection()).length && !wrap.contains(getSelection().anchorNode)) return; ev.preventDefault(); ev.clipboardData.setData('text/plain', copyTSV(false)); });
  document.addEventListener('cut', ev => { if (S.view !== 'grid' || G.ed || uiModalOpen() || $('#gridwrap').style.display === 'none' || (document.activeElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable))) return; ev.preventDefault(); ev.clipboardData.setData('text/plain', copyTSV(true)); });
  document.addEventListener('paste', ev => { if (S.view !== 'grid' || G.ed || uiModalOpen() || $('#gridwrap').style.display === 'none' || (document.activeElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable))) return; ev.preventDefault(); pasteTSV(ev.clipboardData.getData('text/plain')); });
  afterChangeHooks.push(batch => {
    const p = curPraca(); const resized = G.cols.some(c => c.date && dayWidth(p, c.date) !== c.w);
    if (resized || (batch || []).some(b => ['uw', 'od', 'do', 'rodz', 'seria', 'kurs'].includes(b.f))) renderGrid(true); else refreshCells(batch);
  });
}
function gridKey(ev) {
  if (G.ed || uiModalOpen()) return;
  const k = ev.key, ctrl = ev.ctrlKey || ev.metaKey, sh = ev.shiftKey;
  // AltGr (Ł, Ś, Ą…) na polskiej klawiaturze = Ctrl+Alt – ma zaczynać wpisywanie jak zwykła litera
  if (k.length === 1 && ((ev.getModifierState && ev.getModifierState('AltGraph')) || (ev.altKey && /^[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ€]$/.test(k)))) { ev.preventDefault(); startEdit(k); return; }
  const page = Math.max(5, Math.floor($('#gridwrap').clientHeight / 23) - 4);
  const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
  if (mv) { ev.preventDefault(); if (ctrl) jumpEdge(mv[0], mv[1], sh); else moveCursor(mv[0], mv[1], sh); return; }
  if (k === 'PageDown' || k === 'PageUp') { if (ev.altKey && !sh) return; ev.preventDefault(); if (ev.altKey) { moveCursor(0, (k === 'PageDown' ? 1 : -1) * 5); } else moveCursor((k === 'PageDown' ? 1 : -1) * page, 0, sh); return; }
  if (k === 'Home') { ev.preventDefault(); if (ctrl) setSel(0, 0, sh); else setSel(G.sel.r, 0, sh); return; }
  if (k === 'End') { ev.preventDefault(); if (ctrl) setSel(G.rows.length - 1, G.cols.length - 1, sh); else setSel(G.sel.r, G.cols.length - 1, sh); return; }
  if (k === 'Tab') { ev.preventDefault(); moveCursor(0, sh ? -1 : 1); return; }
  if (k === '0' && ctrl) { ev.preventDefault(); zerowkaHere(); return; }
  if (ev.altKey && !ev.ctrlKey && !ev.metaKey && k === '=' && !ev.shiftKey && ev.code !== 'NumpadAdd' && typeof xrFunc === 'function') { ev.preventDefault(); xrFunc('SUMA'); return; } // Alt+= Autosumowanie (jak Excel)
  if (ev.altKey && (k === '-' || k === '_' || k === '+' || ev.code === 'NumpadAdd' || ev.code === 'NumpadSubtract')) { ev.preventDefault(); setGfs(k === '-' || k === '_' ? -1 : 1); return; }
  if (k === 'Enter' && ev.altKey) { ev.preventDefault(); const c = G.cols[G.sel.c]; if (c && (c.k === 'm1' || c.k === 'm2')) startEdit(null, { single: true }); else toast('Alt+Enter – maszynista tylko w tym jednym kursie: ustaw kursor w kolumnie MASZYNISTA', 'warn'); return; }
  if (k === 'Enter' && ctrl) { ev.preventDefault(); fillObieg(); return; }
  if (k === 'Enter' || k === 'F2') { ev.preventDefault(); if (k === 'Enter' && sh) { moveCursor(-1, 0); return; } startEdit(null, { acceptProp: true, selAll: k === 'Enter' }); return; }
  if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); clearSel(); return; }
  if (k === 'Escape') { G.sel.ar = G.sel.r; G.sel.ac = G.sel.c; paintSel(); return; }
  if (ctrl && !ev.altKey) {
    const kk = k.toLowerCase();
    if (kk === 'a') { ev.preventDefault(); G.sel.ar = 0; G.sel.ac = 0; G.sel.r = G.rows.length - 1; G.sel.c = G.cols.length - 1; paintSel(); return; }
    if (kk === 'd' && sh) { ev.preventDefault(); copyPrevDay(); return; }
    if (kk === 'd') { ev.preventDefault(); fillDir('down'); return; }
    if (kk === 'r') { ev.preventDefault(); fillDir('right'); return; }
    if (kk === 'c' || kk === 'x' || kk === 'v') {
      // obsługa przez zdarzenia copy/cut/paste; awaryjnie gdy schowek systemowy niedostępny
      if (kk === 'v' && G.clip && !navigator.clipboard) { ev.preventDefault(); pasteTSV(G.clip.tsv); }
      return;
    }
    if (k === ' ') { ev.preventDefault(); G.sel.ar = 0; G.sel.r = G.rows.length - 1; paintSel(); return; }
  }
  if (sh && k === ' ') { ev.preventDefault(); G.sel.ac = 0; G.sel.c = G.cols.length - 1; paintSel(); return; }
  if (ev.altKey && !ctrl) {
    const t = TAGS.find(t => t.alt === k.toLowerCase()); if (t) { ev.preventDefault(); toggleTag(t.key); return; }
  }
  if (k.length === 1 && !ctrl && !ev.altKey && k !== ' ') { ev.preventDefault(); startEdit(k); return; }
  if (k === ' ' && !ctrl && !sh) { ev.preventDefault(); startEdit(' '); }
}
const RJ_COLS = ['prz_k', 'czysz', 'dk', 'uwagi'];
function toggleRjCols() { const st = S.settings; const h = new Set(st.ukryte || []); const on = RJ_COLS.some(k => h.has(k)); RJ_COLS.forEach(k => on ? h.delete(k) : h.add(k)); st.ukryte = [...h]; save(); renderGrid(); toast(on ? 'Pokazano wszystkie dane z planu obiegów' : 'Ukryto dodatkowe kolumny planu obiegów'); }
function togglePlanEdit() { G.planEdit = true; delete S.settings.planLock; toast('Rozkład jest zawsze edytowalny – jak w Excelu (Ctrl+Z cofa)', 'ok'); }
/* Ctrl+0 – „zerówka”: jednostki z komórki wyjechały po P1 (0 km) */
function zerowkaHere() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return; } /* podgląd – tylko do odczytu */
  const row = G.rows[G.sel.r], col = G.cols[G.sel.c]; if (!row || !col || !col.date) { toast('Ustaw kursor w kolumnie dnia, w wierszu z pojazdem lub w wierszu Σ', 'warn'); return; }
  const p = curPraca(); const d = col.date;
  const toks = row.sum ? obiegDayInfo(p, row.ob, d).veh : vehTokens(getCell(p, row.r.uid, d));
  const ids = [...new Set(toks.map(t => resolveVeh2(t)).filter(Boolean))];
  if (!ids.length) { toast('Brak rozpoznanych pojazdów w tej komórce', 'warn'); return; }
  const pd = addDays(d, -1); const inPk = id => /\b(P1|PK)\b/i.test(String(((S.pkph || {})[pd.slice(0, 7)] || {})[id] && S.pkph[pd.slice(0, 7)][id][+pd.slice(8)] || ''));
  const on = !ids.every(inPk);
  if (!on && ids.some(id => !inPk(id) && MECH.events(id, 'P1').some(e => e.d === pd))) toast('Część P1 pochodzi z Pracy / historii pojazdu – zmień ją tam', 'warn');
  const olds = ids.map(id => MECH.zerowka(id, d, on));
  const redraw = () => { MECH.invalidate(); refreshCells([]); };
  undoStack.push({ label: 'zerówka ' + ids.join(', '), custom: true,
    undo: () => { ids.forEach((id, k) => { const pd = addDays(d, -1); S.pkph = S.pkph || {}; const pm = S.pkph[pd.slice(0, 7)] = S.pkph[pd.slice(0, 7)] || {}; const r = pm[id] = pm[id] || {}; if (olds[k]) r[+pd.slice(8)] = olds[k]; else delete r[+pd.slice(8)]; }); save(); redraw(); },
    redo: () => { ids.forEach(id => MECH.zerowka(id, d, on)); redraw(); } });
  redoStack.length = 0; logChange(`Zerówka (P1 przed wyjazdem ${plDate(d)}): ${ids.join(', ')}`);
  redraw(); toast(on ? `Zerówka: ${ids.join(', ')} – licznik od P1 = 0 km od ${plDate(d)}` : `Usunięto zerówkę: ${ids.join(', ')}`, 'ok');
}
const edSelRowsN = () => { try { return edSelRows().length; } catch (e) { return 0; } };
function gridContextMenu(x, y) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return; } 
  const row = G.rows[G.sel.r], col = G.cols[G.sel.c];
  if (!row) { if (typeof newObieg === 'function') showContext(x, y, [{ hd: 'Pusta Praca' }, { t: 'Nowy obieg…', f: newObieg }]); return; }
  const items = [
    { hd: `${row.ob.id} · ${row.r.nr}${col.date ? ' · ' + shortDate(col.date) : ''}` },
    { t: 'Edytuj komórkę', k: 'F2 / Enter', f: () => startEdit(null, { acceptProp: true }) },
    { t: 'Maszynista tylko w tym kursie (wyjątek)', k: 'Alt+Enter', f: () => { G.sel.c = G.cols.findIndex(c => c.k === 'm1'); paintSel(); startEdit(null, { single: true }); }, dis: row.sum || G.cols.findIndex(c => c.k === 'm1') < 0 },
    { t: 'Wypełnij cały obieg tym pojazdem', k: 'Ctrl+Enter', f: fillObieg, dis: !col.date || row.sum },
    { t: 'Zerówka – wyjazd po P1 (0 km)', k: 'Ctrl+0', f: zerowkaHere, dis: !col.date },
    { t: 'Kopiuj obsadę z dnia poprzedniego', k: 'Ctrl+Shift+D', f: copyPrevDay, dis: !col.date },
    { t: 'Wypełnij w dół', k: 'Ctrl+D', f: () => fillDir('down') },
    { t: 'Wypełnij w prawo', k: 'Ctrl+R', f: () => fillDir('right') },
    { sep: 1 },
    { t: 'Kopiuj', k: 'Ctrl+C', f: () => { const t = copyTSV(); navigator.clipboard && navigator.clipboard.writeText(t).catch(() => { }); } },
    { t: 'Wklej', k: 'Ctrl+V', f: async () => { try { pasteTSV(await navigator.clipboard.readText()); } catch (e) { if (G.clip) pasteTSV(G.clip.tsv); else toast('Użyj Ctrl+V'); } } },
    { t: 'Wyczyść zawartość', k: 'Del', f: clearSel },
    { sep: 1 },
    { t: 'Wstaw wiersz poniżej', k: 'Ctrl+Shift++', f: () => insertRow(true), dis: typeof insertRow !== 'function' },
    { t: 'Wstaw wiersz powyżej', k: 'Ctrl+Alt++', f: () => insertRow(false), dis: typeof insertRow !== 'function' || row.sum },
    { t: 'Usuń wiersz' + (edSelRowsN() > 1 ? 'e (' + edSelRowsN() + ')' : ''), k: 'Ctrl+-', f: () => deleteRows(), dis: typeof deleteRows !== 'function' || !edSelRowsN() },
    { t: 'Wstaw kolumnę z dniem…', k: '', f: () => insertDayCol(col.date ? nextFreeDay(curPraca(), col.date) : null) },
    { t: col.date ? `Usuń kolumnę ${selDayCols().length > 1 ? 'z dniami (' + selDayCols().length + ')' : plDate(col.date).slice(0, 5)}` : 'Usuń kolumnę z dniem', k: '', f: () => deleteDayCols(), dis: !col.date },
    ...(row.sum && col.date ? [{ t: 'Wpisz stan km na koniec dnia…', k: 'Enter', f: () => sumKmEdit(row, col.date) }, { t: 'Usuń ręczny stan km (liczy program)', k: 'Del', f: () => clearSel() }] : []),
    { sep: 1 },
    { t: '🪣 Kolor wypełnienia…', k: '', f: () => fmtPalette({ getBoundingClientRect: () => ({ left: x, top: y, bottom: y }) }, 'bg') },
    { t: 'A  Kolor czcionki…', k: '', f: () => fmtPalette({ getBoundingClientRect: () => ({ left: x, top: y, bottom: y }) }, 'fc') },
    { t: 'Bez wypełnienia (białe tło)', k: '', f: () => fmtSet('bg', null, 'bez wypełnienia') },
    { t: 'Wyczyść formatowanie', k: 'Ctrl+\\', f: fmtClear },
    { sep: 1 }, { hd: 'Adnotacje' },
    ...TAGS.map(t => ({ t: t.label, k: 'Alt+' + t.alt.toUpperCase(), f: () => toggleTag(t.key) })),
    { sep: 1 },
    { t: 'Zaznacz cały obieg', k: 'klik w obieg', f: () => selectObiegRows(G.sel.r) },
    ...(typeof editMenuItems === 'function' ? editMenuItems(row).filter(i => !/^(Wstaw kurs poniżej|Wstaw kurs powyżej|Usuń zaznaczone kursy)$/.test(i.t || '')) : []),
    { t: 'Pokaż dzień na wykresie', k: '', f: () => { if (col.date) GV.date = col.date; GV.sel = row.r.uid; showView('gantt'); }, dis: !col.date },
    { t: 'Karta służby ' + (row.r.sl || ''), k: '', f: () => { DV.sel = String(row.r.sl).split('/')[0].trim(); showView('druzyny'); }, dis: !row.r.sl },
    { t: 'Zatwierdź propozycje obsady (z poprz. Pracy EZT + SA)', k: '', f: acceptProposals },
  ];
  showContext(x, y, items);
}

/* zmiana rozmiaru okna → ponowne dopasowanie zamrożonych kolumn */
window.addEventListener('resize', () => { clearTimeout(window._rsz); window._rsz = setTimeout(() => { if (S && S.view === 'grid' && !G.ed && $('#gridwrap').style.display !== 'none') renderGrid(true); }, 220); });
/* Klik w przycisk (pasek narzędzi, wstążka, PALIWO…) w trakcie wpisywania: najpierw zatwierdź wpis, potem wykonaj polecenie
   – inaczej polecenie działa na starej wartości, a zatwierdzenie po chwili je nadpisuje (np. znikał dopisek PALIWO). */
document.addEventListener('mousedown', e => {
  try {
    if (!G.ed || e.button !== 0) return; const t = e.target; if (!t || !t.closest) return;
    if (t.closest('.editor, .ac') || (G.ed.inp && G.ed.inp.contains(t))) return;
    if (!t.closest('button, .btn')) return;
    if (t.closest('#fmtBar, .fmtpal, .ctx, .uiov, .modal-bg, .xfbar, #fbar')) return; // wstążka / formatowanie części tekstu – działa NA edytowanym tekście
    commitEdit();
  } catch (err) { }
}, true);
