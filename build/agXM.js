/* MECHANIZM 10.81 „SUWAKI ZAWSZE SZARE” (dyspozytor 28.12.2026, film IMG_8274, Nie usuwać):
   każdy pasek przewijania (pionowy i poziomy) w KAŻDEJ zakładce – PK+PH, Ewidencja napraw, Praca, Sytuacja, panel roku, okna… i w każdej zakładce dodanej później –
   ma jeden jednolity szary kolor. Po najechaniu / przeciąganiu tylko trochę ciemniejszy szary – NIGDY czerwony. Grubość pasków bez zmian.
   Reguła ogólna (:root:root:root body *) jest silniejsza od wszystkich wcześniejszych, więc obejmuje też przyszłe zakładki bez dopisywania. */
try {
  const css = ':root:root:root body *::-webkit-scrollbar-thumb,:root:root:root body::-webkit-scrollbar-thumb{background:#8d99aa!important;background-color:#8d99aa!important;background-image:none!important}' +
    ':root:root:root body *::-webkit-scrollbar-thumb:hover,:root:root:root body *::-webkit-scrollbar-thumb:active,:root:root:root body::-webkit-scrollbar-thumb:hover,:root:root:root body::-webkit-scrollbar-thumb:active{background:#6f7c8e!important;background-color:#6f7c8e!important;background-image:none!important}' +
    ':root:root:root body .ympanel .ymyl,:root:root:root body .gridwrap{scrollbar-color:#8d99aa #e6eaf0!important}';
  const st = document.createElement('style'); st.id = 'axmScroll'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  /* zawsze na końcu <head> – reguły dodawane później przez inne części programu nie mogą tego nadpisać */
  new MutationObserver(() => { const h = document.head; if (h && h.lastElementChild !== st && st.parentNode === h && h.lastElementChild && h.lastElementChild.tagName === 'STYLE') h.appendChild(st); }).observe(document.head, { childList: true });
} catch (e) { }
/* MECHANIZM 10.81 „PALIWO: BIAŁE TŁO” (dyspozytor 28.12.2026, film IMG_8276, Nie usuwać): w Ewidencji paliwa każda kratka (też DZIEŃ MIESIĄCA – bez różowego/zielonego
   tła soboty, niedzieli i świąt, też kolumny zablokowane) ma tło BIAŁE. Zostaje tylko żółta kolumna Σ SŁUŻBA oraz kolory, które dyspozytor nadał sam (Wypełnienie). */
try { const st3 = document.createElement('style'); st3.id = 'axmFuelWhite'; st3.textContent = ':root:root body #sheethost.fuhost .grid.ss tbody tr td:not(.fmtbg):not(.fdsum),:root:root body #sheethost.fuhost .grid.ss tbody tr td.fz:not(.fmtbg):not(.fdsum),:root:root body #sheethost.fuhost .grid.ss tbody tr.fd td.fday:not(.fmtbg){background-color:#fff!important}'; (document.head || document.documentElement).appendChild(st3); } catch (e) { }
/* MECHANIZM 10.81 „DYSPOZYTOR: KROPKA = NAZWISKO” (dyspozytor 28.12.2026, zdjęcie IMG_8277, Nie usuwać): kropka i nazwisko dyspozytora mają ZAWSZE jeden,
   jego unikalny kolor (dyspColor) – w Paliwie, liście, Ustawieniach, każdej zakładce i w przyszłych. Kolor czcionki nadany kratce (Wypełnienie/Kolor czcionki,
   formatowanie warunkowe) nie może przemalować samego nazwiska na inny kolor niż kropka. */
try {
  if (typeof dyspSpan === 'function') {
    dyspSpan = function (n) { if (!n) return ''; const c = dyspColor(n); return `<span class="dy" style="color:${c}!important"><i style="background:${c}!important"></i>${esc(n.toUpperCase())}</span>`; };
    window.dyspSpan = dyspSpan;
  }
} catch (e) { }
