/* ====================================================================================================
   agXI.js – łatka 10.77 (dyspozytor 27.12.2026, audyt „Excel ↔ nasz program”)
   MECHANIZM – nie usuwać:
   1) Podwójna kreska w nagłówku w miejscu ukrytych kolumn (Praca i arkusze) – jak w Excelu; tylko ekran, druk bez zmian.
   2) (Skróty Alt na wstążce są już od dawna w agN.js pkt 7 – tu nic nie dodajemy.)
   3) Numery wierszy 1, 2, 3 (szare, jak w Excelu) – Widok → Numery wierszy (wł./wył., domyślnie wyłączone, żeby wygląd
      programu został taki jak był). Tylko ekran – wydruk, PDF i Excel bez zmian.
   Zasada dyspozytora: „wszystko inne dookoła, co już jest stworzone, musi działać. Tak jak jest.”
   ==================================================================================================== */
const AXI = {};
/* ---------- 1) podwójna kreska przy ukrytych kolumnach ---------- */
function axiGaps(sh) {
  try {
    const host = sh ? sh.wrap : document.getElementById('gridwrap'); if (!host) return;
    host.querySelectorAll('th.axigap').forEach(t => t.classList.remove('axigap'));
    let full, vis;
    if (sh) { full = sh.cfg.cols().map(c => c.k); vis = sh.cols.map(c => c.k); }
    else { const P = curPraca(); if (!P || !G.cols) return; full = axhAllCols().map(c => c.k); vis = G.cols.map(c => c.date ? 'd:' + P.id + ':' + c.date : c.k); }
    const pos = new Map(full.map((k, i) => [k, i])); let prev = -1;
    vis.forEach((k, i) => { const p = pos.get(k); if (p == null) return; if (p - prev > 1) host.querySelectorAll(`thead th[data-hc="${i}"]`).forEach(t => t.classList.add('axigap')); prev = Math.max(prev, p); });
  } catch (e) { }
}
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); axiGaps(null); axiNums(null); return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); axiGaps(this); axiNums(this); return r; }; })();
/* ---------- 3) numery wierszy ---------- */
function axiNums(sh) {
  try {
    document.body.classList.toggle('axirn', !!S.settings.rowNums); if (!S.settings.rowNums) return;
    const T = sh ? sh.tds : G.tds; if (!T) return;
    T.forEach((L, r) => { const td = L && L.find(Boolean); if (td) { td.dataset.rn = r + 1; if (getComputedStyle(td).position === 'static') td.classList.add('axirel'); } });
  } catch (e) { }
}
function axiRowNumsToggle() { S.settings.rowNums = !S.settings.rowNums; save(); if (!S.settings.rowNums) document.querySelectorAll('td[data-rn]').forEach(td => { delete td.dataset.rn; td.classList.remove('axirel'); }); XA.refresh(); toast(S.settings.rowNums ? 'Numery wierszy włączone (Widok → Numery wierszy)' : 'Numery wierszy wyłączone', 'ok'); }
/* ---------- wstążka: Widok → Pokazywanie → Numery wierszy (obok istniejącego „Nagłówki” – ten ukrywa nagłówki kolumn, nie ruszamy go) ---------- */
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrpane[data-p="view"] .xrgrp')].find(x => x.title === 'Pokazywanie'); if (g && !g.querySelector('.axirnb')) { const b = h('button', { class: 'btn sm fb axirnb', title: 'Numery wierszy 1, 2, 3 po lewej (jak w Excelu) – pokaż / ukryj; tylko ekran, wydruk bez zmian', html: 'Numery wierszy', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); axiRowNumsToggle(); } }); g.appendChild(b); } } catch (e) { } return r; }; })();
/* ---------- style ---------- */
(function () { if (document.getElementById('axicss')) return; const st = document.createElement('style'); st.id = 'axicss';
  st.textContent = 'thead th.axigap{border-left:3px double #217346 !important}'
    + 'body.axirn td.axirel{position:relative}'
    + 'body.axirn td[data-rn]::before{content:attr(data-rn);position:absolute;left:1px;top:0;font:9px/10px Arial,sans-serif;color:#8a8a8a;pointer-events:none;z-index:1}'
    + '@media print{thead th.axigap{border-left:inherit !important}body.axirn td[data-rn]::before{content:none}}';
  document.head.appendChild(st); })();
