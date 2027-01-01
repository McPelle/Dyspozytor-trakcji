/* ==================================================================
   FORMATOWANIE KOMÓREK – jak w Excelu (wstążka „Narzędzia główne”)
   czcionka, rozmiar, B/I/U/S, kolor tekstu, wypełnienie, wyrównanie,
   malarz formatów, wyczyść formatowanie; skróty Ctrl+B/I/U/5, Ctrl+Shift+>/<
   ================================================================== */
const FMT = { painter: null, lastFc: '#e3001b', lastBg: '#fff2cc' };
const FMT_FONTS = ['Domyślna', 'Agency FB', 'Algerian', 'Aptos', 'Aptos Display', 'Aptos Narrow', 'Arial', 'Arial Black', 'Arial Narrow', 'Arial Rounded MT Bold', 'Bahnschrift', 'Baskerville Old Face', 'Bauhaus 93', 'Bell MT', 'Berlin Sans FB', 'Bernard MT Condensed', 'Blackadder ITC', 'Bodoni MT', 'Book Antiqua', 'Bookman Old Style', 'Bradley Hand ITC', 'Britannic Bold', 'Broadway', 'Brush Script MT', 'Calibri', 'Calibri Light', 'Californian FB', 'Calisto MT', 'Cambria', 'Cambria Math', 'Candara', 'Castellar', 'Centaur', 'Century', 'Century Gothic', 'Century Schoolbook', 'Chiller', 'Colonna MT', 'Comic Sans MS', 'Consolas', 'Constantia', 'Cooper Black', 'Copperplate Gothic Bold', 'Copperplate Gothic Light', 'Corbel', 'Courier New', 'Curlz MT', 'Ebrima', 'Edwardian Script ITC', 'Elephant', 'Engravers MT', 'Eras Bold ITC', 'Eras Demi ITC', 'Eras Light ITC', 'Eras Medium ITC', 'Felix Titling', 'Footlight MT Light', 'Forte', 'Franklin Gothic Book', 'Franklin Gothic Demi', 'Franklin Gothic Heavy', 'Franklin Gothic Medium', 'Freestyle Script', 'French Script MT', 'Gabriola', 'Gadugi', 'Garamond', 'Georgia', 'Gigi', 'Gill Sans MT', 'Gill Sans MT Condensed', 'Gloucester MT Extra Condensed', 'Goudy Old Style', 'Goudy Stout', 'Haettenschweiler', 'Harlow Solid Italic', 'Harrington', 'High Tower Text', 'Impact', 'Imprint MT Shadow', 'Informal Roman', 'Ink Free', 'Javanese Text', 'Jokerman', 'Juice ITC', 'Kristen ITC', 'Kunstler Script', 'Leelawadee UI', 'Lucida Bright', 'Lucida Calligraphy', 'Lucida Console', 'Lucida Fax', 'Lucida Handwriting', 'Lucida Sans', 'Lucida Sans Typewriter', 'Lucida Sans Unicode', 'Magneto', 'Maiandra GD', 'Malgun Gothic', 'Matura MT Script Capitals', 'Microsoft Himalaya', 'Microsoft JhengHei', 'Microsoft New Tai Lue', 'Microsoft PhagsPa', 'Microsoft Sans Serif', 'Microsoft Tai Le', 'Microsoft YaHei', 'Microsoft Yi Baiti', 'MingLiU-ExtB', 'Mistral', 'Modern No. 20', 'Mongolian Baiti', 'Monotype Corsiva', 'MS Gothic', 'MS Outlook', 'MS Reference Sans Serif', 'MS Reference Specialty', 'MT Extra', 'MV Boli', 'Myanmar Text', 'Niagara Engraved', 'Niagara Solid', 'Nirmala UI', 'OCR A Extended', 'Old English Text MT', 'Onyx', 'Palace Script MT', 'Palatino Linotype', 'Papyrus', 'Parchment', 'Perpetua', 'Perpetua Titling MT', 'Playbill', 'Poor Richard', 'Pristina', 'Rage Italic', 'Ravie', 'Rockwell', 'Rockwell Condensed', 'Rockwell Extra Bold', 'Script MT Bold', 'Segoe MDL2 Assets', 'Segoe Print', 'Segoe Script', 'Segoe UI', 'Segoe UI Black', 'Segoe UI Emoji', 'Segoe UI Historic', 'Segoe UI Light', 'Segoe UI Semibold', 'Segoe UI Semilight', 'Segoe UI Symbol', 'Showcard Gothic', 'SimSun', 'Sitka Banner', 'Sitka Display', 'Sitka Heading', 'Sitka Small', 'Sitka Subheading', 'Sitka Text', 'Snap ITC', 'Stencil', 'Sylfaen', 'Symbol', 'Tahoma', 'Tempus Sans ITC', 'Times New Roman', 'Trebuchet MS', 'Tw Cen MT', 'Tw Cen MT Condensed', 'Verdana', 'Viner Hand ITC', 'Vivaldi', 'Vladimir Script', 'Webdings', 'Wide Latin', 'Wingdings', 'Wingdings 2', 'Wingdings 3', 'Yu Gothic', 'Yu Gothic UI']; /* 10.50: pełna lista czcionek jak w Excelu (Windows + Office); bez czcionki w systemie – podobna zastępcza */
const FMT_SIZES = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72]; /* 10.50: lista rozmiarów 1:1 jak w Excelu; dowolny inny (np. 15) wpisujesz ręcznie w pole rozmiaru (1–409, co 0,5) */
const FMT_THEME = ['#ffffff', '#000000', '#e7e6e6', '#44546a', '#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];
const FMT_STD = ['#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0'];

const fmtStore = () => S.fmt || (S.fmt = {});
function fmtPut(keys, arr) { const st = fmtStore(); keys.forEach((k, i) => { if (arr[i]) st[k] = arr[i]; else delete st[k]; }); save(); }
const gridFmtKey = (p, row, col) => `g|${p.id}|${row.r.uid}|${col.date ? 'd:' + col.date : col.k}`;
function fmtCss(f) {
  if (!f) return '';
  let s = ''; const okC = v => /^#[0-9a-f]{3,8}$/i.test(String(v)) || /^[a-z]{3,20}$/i.test(String(v));
  if (f.fc && okC(f.fc)) s += `color:${f.fc}!important;`;
  if (f.bg && okC(f.bg)) s += `background-color:${f.bg}!important;`;
  if (f.b != null) s += `font-weight:${f.b ? 900 : 400}!important;`;
  if (f.i) s += 'font-style:italic!important;';
  const td = [f.u && 'underline', f.s && 'line-through'].filter(Boolean).join(' ');
  if (td) s += `text-decoration:${td}!important;`;
  if (f.fs && +f.fs > 0) s += `font-size:calc(${+f.fs}px * var(--gfs, 1))!important;`; /* 10.44: ręczny rozmiar w tej samej skali co automatyczny (pasek pokazuje px / --gfs) – „16” ręcznie = „16” obok, w każdej zakładce */
  if (f.ff) s += `font-family:'${String(f.ff).replace(/["'<>;{}\\&]/g, "")}',sans-serif!important;`;
  if (/^(left|center|right|justify)$/.test(f.al)) s += `text-align:${f.al}!important;`;
  if (/^(top|middle|bottom)$/.test(f.va)) s += `vertical-align:${f.va}!important;`;
  if (f.wr) s += 'white-space:normal!important;overflow-wrap:anywhere;text-overflow:clip!important;line-height:1.15!important;';
  if (+f.in > 0) s += `padding-left:${Math.min(15, +f.in) * 12 + 4}px!important;`;
  if (f.rot === 'up' || f.rot === 'down') s += `writing-mode:vertical-rl!important;${f.rot === 'up' ? 'transform:rotate(180deg);' : ''}white-space:nowrap!important;`;
  if (f.bd) { const c = /^#[0-9a-f]{3,8}$/i.test(f.bdc || '') ? f.bdc : '#000'; const W = { 1: '1.5px solid ', 2: '3px solid ', 3: '4px double ' }; for (const [k, v] of Object.entries(f.bd)) if (W[v] && 'tblr'.includes(k)) s += `--b${k}:${W[v]}${c};`; }
  return s;
}
function fmtCls(f) {
  if (!f) return '';
  return ' fmt' + (f.fc ? ' fmtc' : '') + (f.bg ? ' fmtbg' : '') + (f.b != null ? ' fmtb' : '') + (f.i ? ' fmti' : '') + (f.u || f.s ? ' fmtu' : '') + (f.fs ? ' fmtfs' : '') + (f.ff ? ' fmtff' : '') + (f.bd && Object.keys(f.bd).length ? ' fmtbd' : '') + (f.wr ? ' fmtwr' : '') + (f.mgc ? ' fmtmgc' : '') + (Array.isArray(f.mg) ? ` fmtmg mg-${+f.mg[0] || 1}-${+f.mg[1] || 1}` : '') + (/^(num|d2|pct|th|cur|txt)$/.test(f.nf || '') || f.dp != null ? ` fmtnf nf-${f.nf || 'num'}-${f.dp == null ? 'x' : +f.dp}` : '') + (f.nt ? ' fmtnt' : '');
}
// atrybuty dla <td>: dodatkowe klasy + styl (dokleja się do istniejącego left:…)
/* Łatka 10.12: Sytuacja – P2 zawsze bordo, Mycie PUC4 zawsze granat; kolor z Excela (wczytany/wklejony/skopiowany) tego nie zmienia, tylko kolor wybrany ręcznie w programie */
/* 10.48 MECHANIZM (20.12.2026, dyspozytor): Sytuacja – kolumna „P2” ZAWSZE bordo, kolumna „Mycie PUC4” ZAWSZE jasny niebieski (#0070c0), w każdej komórce,
   na ekranie, w wydruku, PDF i Excelu – niezależnie od koloru z Excela, wklejenia, kopiowania dnia i koloru wybranego ręcznie. Dane nie są zmieniane (tylko wyświetlanie). Nie zmieniać. */
const SY_DEFC = { p2: '#7b0a1e', puc: '#0070c0' };
/* Łatka 10.13: rozmiar czcionki wklejony/wczytany z Excela nie zmienia rozmiaru programu (te same liczby = ta sama wielkość w każdej zakładce); liczy się tylko rozmiar wybrany w programie (fsM) */
/* 10.60 MECHANIZM (22.12.2026, dyspozytor): Sytuacja taborowa – od Lp do Położenia (lp, seria, numer, PK data/godz., P2, PUC4, PRACA/USTERKA/REZERWA/PO, Położenie)
   ZAWSZE czcionka 22, UWAGI też 22 od 10.61 (polregio.css). Stary ręczny rozmiar z tych kolumn jest pomijany na ekranie, wydruku i w plikach – dane formatu zostają nietknięte. Nie usuwać. */
const SY22_RE = /^s\|SYTU [^|]*\|(?!H:).*\|(lp|ser|nr|pd|pg|p2|puc|pr|pol|uw)$/; /* wiersze HALI (H:…) – domyślnie 22, ale ręczny rozmiar działa */ /* także UWAGI – 10.60: 20, 10.61: 22 (dyspozytor) */
/* 10.62 MECHANIZM (22.12.2026, dyspozytor): w Sytuacji (Lp…Uwagi) działa KAŻDY rozmiar wybrany ręcznie od 10.62 (znacznik fsN). Pomijany jest tylko stary rozmiar
   sprzed 10.62 (bez fsN) – wtedy obowiązuje domyślne 22 (Lp…Położenie) / 20 (Uwagi). Nie usuwać. */
function fmtEff(key, f) { if (f && f.fs && !f.fsN && SY22_RE.test(String(key || ''))) { f = { ...f }; delete f.fs; } if (f && f.fs && !f.fsM && !/^s\|SYTU /.test(String(key || ''))) { f = { ...f }; delete f.fs; } if (!f || !f.fc) return f; const m = /^s\|SYTU [^|]+\|.+\|(p2|puc)$/.exec(String(key || '')); return m ? { ...f, fc: SY_DEFC[m[1]] } : f; }
function fmtAttr(key) { const f = fmtEff(key, S.fmt && S.fmt[key]); return f ? { cls: fmtCls(f), css: fmtCss(f), nt: f.nt || '' } : null; }

/* --- cel formatowania: zaznaczenie w głównym rozkładzie albo w arkuszu --- */
function fmtSheetOn() { const sh = $('#sheethost'); return sh && sh.style.display === 'flex' && SimpleSheet.active; }
function fmtTarget() {
  if (S.view !== 'grid') return null;
  const sh = fmtSheetOn();
  if (sh) {
    /* 10.62 MECHANIZM: komórka scalona (np. wiersz HALI w Sytuacji: Seria…Uwagi = jedna komórka) – format zawsze pod kluczem PIERWSZEJ kolumny scalenia,
       tej samej, którą rysuje program; dlatego ręczny rozmiar/kolor działa w każdej kolumnie scalonej komórki. Nie usuwać. */
    const mc = (row, ci) => { try { if (sh.cfg.span) while (ci > 0 && sh.cfg.span(row, sh.cols[ci], ci) === 0) ci--; } catch (e) { } return sh.cols[ci]; };
    const seen = new Set(); const cells = sh.cells().filter(x => x.row && !x.row._new && !x.row._sum && !(sh.cfg.lock && sh.cfg.lock(x.row, sh.cols[x.c]))).map(x => ({ ...x, col: mc(x.row, x.c) })) /* 10.74: PK+PH poza Gdynią – bez formatu */.filter(x => { const k = sh.fmtKey(x.row, x.col); if (seen.has(k)) return false; seen.add(k); return true; });
    return { pos: cells.map(x => [x.r, x.c]), keys: cells.map(x => sh.fmtKey(x.row, x.col)), cur: sh.rows[sh.sel.r] && !sh.rows[sh.sel.r]._new ? sh.fmtKey(sh.rows[sh.sel.r], mc(sh.rows[sh.sel.r], sh.sel.c)) : null, refresh: () => { if (sh.wrap && sh.wrap.isConnected) sh.render(); else if (SimpleSheet.active && SimpleSheet.active.wrap && SimpleSheet.active.wrap.isConnected) SimpleSheet.active.render(); else if (typeof renderSheet === 'function') renderSheet(); } };
  }
  const p = curPraca(); if (!p) return null;
  const cells = selectedCells(false).filter(x => x.row && !x.row.sum && x.row.r);
  const cr = G.rows[G.sel.r], cc = G.cols[G.sel.c];
  return { pos: cells.map(x => [x.r, x.c]), keys: cells.map(x => gridFmtKey(p, x.row, x.col)), cur: cr && !cr.sum && cr.r ? gridFmtKey(p, cr, cc) : null, refresh: () => renderGrid(true) };
}
// zmiana z cofaniem: fn(stary format) → nowy format (albo null = brak)
function fmtApply(label, fn) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return; } 
  const t = fmtTarget(); if (!t || !t.keys.length) { toast('Zaznacz komórki do sformatowania'); return; }
  const st = fmtStore(); const olds = t.keys.map(k => st[k] ? { ...st[k] } : null);
  const news = t.keys.map((k, i) => { const n = fn(olds[i] ? { ...olds[i] } : {}, t.pos ? t.pos[i] : null, t); if (!n) return null; if (n.fc && n.fc !== (olds[i] && olds[i].fc)) n.fcM = 1; else if (!n.fc) delete n.fcM; if (n.fs && n.fs !== (olds[i] && olds[i].fs)) n.fsM = 1; else if (!n.fs) delete n.fsM; if (n.bg && n.bg !== (olds[i] && olds[i].bg)) n.bgT = Date.now(); else if (!n.bg) delete n.bgT; /* 10.44: chwila nadania koloru (odbarwianie po przyjeździe) */ /* Łatka 10.12: kolor czcionki wybrany w programie = ręczny */ for (const x in n) if (n[x] == null || n[x] === '' || n[x] === false) delete n[x]; return Object.keys(n).length ? n : null; });
  const put = arr => { const st = fmtStore(); t.keys.forEach((k, i) => { if (arr[i]) st[k] = arr[i]; else delete st[k]; }); save(); t.refresh(); fmtSync(); };
  put(news);
  undoStack.push({ label: 'Formatowanie: ' + label, custom: true, snap: true, undo: () => put(olds), redo: () => put(news), view: S.view }); redoStack.length = 0;
}
function fmtCurrent() { const t = fmtTarget(); return (t && t.cur && S.fmt && S.fmt[t.cur]) || {}; }
/* MECHANIZM 10.82 „BIEŻĄCY KOLOR” (dyspozytor 29.12): paleta wypełnienia / czcionki i „Więcej kolorów…” pokazują kolor, który zaznaczona kratka MA NAPRAWDĘ
   (Twój kolor albo kolor programu: fiolet km, kolor grupy, kolor służby, czarny tekst) – jak Excel. Odczyt z ekranu bez znaczników zaznaczenia. Cały program. Nie usuwać. */
function fmtCss2Hex(c) { const m = /rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,/]+([\d.]+))?/.exec(String(c || '')); if (!m || (m[4] != null && +m[4] === 0)) return null; return fmtRgb2Hex(+m[1], +m[2], +m[3]); }
function fmtActiveTd() { try { if (S.view !== 'grid') return null; const sh = fmtSheetOn(); if (sh) return sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c] || null; return G.tds && G.tds[G.sel.r] && G.tds[G.sel.r][G.sel.c] || null; } catch (e) { return null; } }
function fmtEffColor(prop) { const own = fmtCurrent()[prop]; if (own && /^#[0-9a-f]{6}$/i.test(own)) return own.toLowerCase();
  const td = fmtActiveTd(); if (!td) return prop === 'fc' ? '#000000' : '#ffffff';
  const SEL = ['cur', 'insel', 'colhl', 'rowhl', 'sel', 'hl']; const had = SEL.filter(c => td.classList.contains(c)); had.forEach(c => td.classList.remove(c));
  let v = null; try { if (prop === 'fc') { const el = td.firstElementChild && td.children.length === 1 && td.textContent.trim() === td.firstElementChild.textContent.trim() ? td.firstElementChild : td; v = fmtCss2Hex(getComputedStyle(el).color); }
    else { for (let e = td; e && e !== document.body && !v; e = e.parentElement) v = fmtCss2Hex(getComputedStyle(e).backgroundColor); } } catch (e) { }
  had.forEach(c => td.classList.add(c)); return v || (prop === 'fc' ? '#000000' : '#ffffff'); }
// przełącznik: włączony, gdy aktywna komórka NIE ma cechy → ustaw we wszystkich; inaczej zdejmij
function fmtToggle(prop, label) {
  const cf = fmtCurrent(); let on = !cf[prop];
  if (prop === 'b' && cf.b == null) { const sh = fmtSheetOn(); const td = sh ? (sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c]) : (typeof G !== 'undefined' && G.sel ? document.querySelector(`#gridwrap .gmain td[data-r="${G.sel.r}"][data-c="${G.sel.c}"]`) : null); if (td && +getComputedStyle(td).fontWeight >= 600) { fmtApply('pogrubienie ✗', f => { f.b = 0; return f; }); return; } }
  fmtApply(label + (on ? ' ✓' : ' ✗'), f => { if (prop === 'b') f.b = on ? 1 : null; else f[prop] = on ? 1 : null; return f; });
}
const fmtSet = (prop, v, label) => fmtApply(label, f => { f[prop] = v; if (prop === 'fs') { if (v) f.fsN = 1; else delete f.fsN; } /* 10.62: ręczny rozmiar */ return f; });
/* 10.32: wyrównanie jak w Excelu – klik na aktywne wyrównanie przywraca zwykłe */
const fmtAlign = (v, label) => { const on = fmtCurrent().al !== v; fmtApply(label + (on ? '' : ' ✗'), f => { if (on) f.al = v; else delete f.al; return f; }); };
function fmtShownFs() { try { const sh = fmtSheetOn && fmtSheetOn(); const td = sh ? (sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c]) : (S.view === 'grid' && typeof G !== 'undefined' && G.sel ? document.querySelector(`#gridwrap .gmain td[data-r="${G.sel.r}"][data-c="${G.sel.c}"]`) || document.querySelector(`#gridwrap td[data-r="${G.sel.r}"][data-c="${G.sel.c}"]`) : null); if (!td) return 0; const inn = td.querySelector('.vc'); const cs = getComputedStyle(inn || td); const g = parseFloat(cs.getPropertyValue('--gfs')) || 1; const v = parseFloat(cs.fontSize) / g; return v ? Math.round(v * 2) / 2 : 0; } catch (e) { return 0; } }
function fmtSize(step) {
  /* 10.50 MECHANIZM (20.12.2026): rozmiar startowy = to, co WIDAĆ w komórce (px / --gfs), w każdej zakładce (Praca, arkusze), przy każdym zoomie.
     Wcześniej w Pracy brało 14 × zoom (np. 85% → 12) – pierwszy „A+” na „SA133” (seria 13,5–15) dawał 13, czyli MNIEJ. */
  let base = 0; { const t = fmtTarget(); const f = t && t.cur ? fmtEff(t.cur, S.fmt && S.fmt[t.cur]) : null; base = (f && +f.fs) || fmtShownFs() || 14; } /* rozmiar ręczny (działający) albo widoczny */
  let i = FMT_SIZES.findIndex(s => s >= base); if (i < 0) i = FMT_SIZES.length - 1;
  if (step > 0) i = FMT_SIZES[i] > base ? i : Math.min(FMT_SIZES.length - 1, i + 1); else i = Math.max(0, (FMT_SIZES[i] >= base ? i - 1 : i));
  fmtSet('fs', FMT_SIZES[i], 'rozmiar ' + FMT_SIZES[i]);
}
function fmtClear() { fmtApply('wyczyść', f => f.nt ? { nt: f.nt } : null); } // jak w Excelu: „Wyczyść formaty” nie usuwa notatek
function fmtPainter(sticky) {
  if (FMT.painter) { FMT.painter = null; fmtSync(); toast('Malarz formatów wyłączony'); return; }
  FMT.painter = { f: { ...fmtCurrent() }, sticky: !!sticky }; fmtSync();
  toast('Malarz formatów: zaznacz myszką komórki docelowe' + (sticky ? ' (Esc kończy)' : ''));
}
document.addEventListener('mouseup', e => {
  if (!FMT.painter) return;
  if (!e.target.closest('#gridwrap, .gridwrap.ss')) return;
  setTimeout(() => { const P = FMT.painter; if (!P) return; fmtApply('malarz formatów', o => { const n = { ...P.f }; delete n.nt; if (o && o.nt) n.nt = o.nt; return Object.keys(n).length ? n : null; }); if (!P.sticky) { FMT.painter = null; fmtSync(); } }, 30);
}, true);

/* --- paleta kolorów (jak w Excelu: motyw + odcienie + standardowe + więcej) --- */
function fmtMix(hex, t) { // t>0 rozjaśnij, t<0 przyciemnij
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = c => Math.round(t > 0 ? c + (255 - c) * t : c * (1 + t));
  return '#' + [f(r), f(g), f(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
/* 10.74 MECHANIZM (dyspozytor 25.12.2026, zdjęcia z Excela): paleta 1:1 jak w Excelu – Kolory motywu 10×6 (odcienie liczone jak w Excelu, w HSL),
   Kolory standardowe 10, Ostatnie kolory, Brak wypełnienia / Automatyczny, „Więcej kolorów…” → okno „Kolory” (karta Standardowy: plaster miodu + szarości,
   karta Niestandardowy: widmo + suwak jasności + Czerwony/Zielony/Niebieski 0–255, podgląd Nowy/Bieżący, OK/Anuluj). Wypełnienie i kolor czcionki, każda zakładka,
   wstążka i menu prawego przycisku. Test testy/pal74.js. Nie usuwać. */
function fmtHex2Rgb(x) { const n = parseInt(String(x || '#000000').slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function fmtRgb2Hex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function fmtRgb2Hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; const d = mx - mn;
  if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function fmtHsl2Rgb(h, s, l) { if (!s) return [l * 255, l * 255, l * 255]; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return 255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p); }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; }
/* odcień jak w Excelu: t>0 = jaśniejszy o t (L + (1−L)·t), t<0 = ciemniejszy (L·(1+t)) */
function fmtTint(hex, t) { const [h, s, l] = fmtRgb2Hsl(...fmtHex2Rgb(hex)); const L = t > 0 ? l + (1 - l) * t : l * (1 + t); return fmtRgb2Hex(...fmtHsl2Rgb(h, s, L)); }
/* 6 wierszy motywu: kolor + 5 odcieni (jak Excel: biały −5/−15/−25/−35/−50 %, czarny +50/+35/+25/+15/+5 %, jasnoszary −10/−25/−50/−75/−90 %, reszta +80/+60/+40/−25/−50 %) */
function fmtThemeTints(c, i) { return i === 0 ? [-.05, -.15, -.25, -.35, -.5] : i === 1 ? [.5, .35, .25, .15, .05] : i === 2 ? [-.1, -.25, -.5, -.75, -.9] : [.8, .6, .4, -.25, -.5]; }
/* dokładne wartości palety Excela (motyw Office) – wiersze odcieni 1–5; gdy motyw inny, odcienie liczone fmtTint */
const FMT_XL_TINTS = ['f2f2f2 808080 d0cece d6dce4 d9e1f2 fce4d6 ededed fff2cc ddebf7 e2efda', 'd9d9d9 595959 aeaaaa acb9ca b4c6e7 f8cbad dbdbdb ffe699 bdd7ee c6e0b4',
  'bfbfbf 404040 757171 8497b0 8ea9db f4b084 c9c9c9 ffd966 9bc2e6 a9d08e', 'a6a6a6 262626 3a3838 333f4f 305496 c65911 7b7b7b bf8f00 2f75b5 548235', '808080 0d0d0d 161616 222b35 203764 833c0c 525252 806000 1f4e78 375623'].map(r => r.split(' ').map(x => '#' + x));
const FMT_TINT_LBL = t => t > 0 ? `jaśniejszy ${Math.round(t * 100)}%` : `ciemniejszy ${Math.round(-t * 100)}%`;
const FMT_NAMES = ['Biały, tło 1', 'Czarny, tekst 1', 'Szary, tło 2', 'Niebieskoszary, tekst 2', 'Niebieski, akcent 1', 'Pomarańczowy, akcent 2', 'Szary, akcent 3', 'Złoty, akcent 4', 'Niebieski, akcent 5', 'Zielony, akcent 6'];
const FMT_STD_NAMES = ['Ciemnoczerwony', 'Czerwony', 'Pomarańczowy', 'Żółty', 'Jasnozielony', 'Zielony', 'Jasnoniebieski', 'Niebieski', 'Ciemnoniebieski', 'Purpurowy'];
function fmtRecent() { try { return JSON.parse(localStorage.getItem('dtRecentCols') || '[]').filter(x => /^#[0-9a-f]{6}$/i.test(x)).slice(0, 10); } catch (e) { return []; } }
function fmtRecentAdd(c) { try { const L = [c, ...fmtRecent().filter(x => x !== c)].slice(0, 10); localStorage.setItem('dtRecentCols', JSON.stringify(L)); } catch (e) { } }
function fmtPalette(anchor, kind, onPick) {
  $$('.fmtpal').forEach(x => { if (!(onPick && x.contains(anchor))) x.parentNode.removeChild(x); }); $$('.xcdlg').forEach(x => x.parentNode.removeChild(x));
  const prop = kind === 'fc' ? 'fc' : 'bg', lbl = kind === 'fc' ? 'kolor czcionki' : 'wypełnienie';
  const close = () => { if (pal.parentNode) pal.parentNode.removeChild(pal); };
  const pick = c => { close(); if (onPick) { onPick(c); return; } if (c) FMT[kind === 'fc' ? 'lastFc' : 'lastBg'] = c; fmtSync(); fmtSet(prop, c, lbl); };
  const sw = (col, title) => h('button', { class: 'fps', title, 'data-c': col, style: `background:${col}`, onclick: () => pick(col) });
  const pal = h('div', { class: 'fmtpal xlpal' });
  if (kind === 'fc' && !onPick) pal.append(h('button', { class: 'xlmi fpauto', onclick: () => pick(null) }, h('span', { class: 'fpico', style: 'background:#000' }), 'Automatyczny'));
  const effC = onPick ? (anchor && anchor._cur) : fmtEffColor(prop);
  if (effC) pal.append(h('div', { class: 'fpcur', title: 'Kolor, który ma teraz zaznaczona kratka' }, h('span', { class: 'fpico', style: `background:${effC}` }), `Bieżący: ${String(effC).toUpperCase()}`));
  pal.append(h('div', { class: 'fph' }, 'Kolory motywu'));
  const top = h('div', { class: 'fpg' }); FMT_THEME.forEach((c, i) => top.append(sw(c, FMT_NAMES[i])));
  const tg = h('div', { class: 'fpg fpt' });
  for (let k = 0; k < 5; k++) FMT_THEME.forEach((c, i) => { const t = fmtThemeTints(c, i)[k]; const col = FMT_THEME.join() === '#ffffff,#000000,#e7e6e6,#44546a,#4472c4,#ed7d31,#a5a5a5,#ffc000,#5b9bd5,#70ad47' ? FMT_XL_TINTS[k][i] : fmtTint(c, t); tg.append(sw(col, `${FMT_NAMES[i]}, ${FMT_TINT_LBL(t)}`)); });
  pal.append(top, tg, h('div', { class: 'fph' }, 'Kolory standardowe'));
  const std = h('div', { class: 'fpg' }); FMT_STD.forEach((c, i) => std.append(sw(c, FMT_STD_NAMES[i]))); pal.append(std);
  const rec = fmtRecent(); if (rec.length) { pal.append(h('div', { class: 'fph' }, 'Ostatnie kolory')); const rg = h('div', { class: 'fpg' }); rec.forEach(c => rg.append(sw(c, c.toUpperCase()))); pal.append(rg); }
  pal.append(h('div', { class: 'fpsep' }));
  if (kind !== 'fc' || onPick) pal.append(h('button', { class: 'xlmi fpnone', onclick: () => pick(null) }, h('span', { class: 'fpico fpx' }), onPick ? 'Brak koloru' : 'Brak wypełnienia'));
  pal.append(h('button', { class: 'xlmi fpmore', onclick: () => { close(); const cur = effC || (kind === 'fc' ? FMT.lastFc : FMT.lastBg); /* 10.82: Bieżący = kolor kratki */ fmtColorDlg(cur || '#ffffff', c => { fmtRecentAdd(c); pick(c); }); } }, h('span', { class: 'fpico fpwheel' }), 'Więcej kolorów…'));
  if (effC) pal.querySelectorAll('.fps').forEach(x => { if (String(x.dataset.c || '').toLowerCase() === String(effC).toLowerCase()) x.classList.add('fpon'); });
  document.body.append(pal);
  const r = anchor.getBoundingClientRect(); pal.style.left = Math.max(4, Math.min(innerWidth - pal.offsetWidth - 8, r.left)) + 'px'; const ph = pal.offsetHeight; pal.style.top = Math.max(4, (r.bottom + 4 + ph > innerHeight - 4) ? Math.min(innerHeight - ph - 4, (r.top != null ? r.top : r.bottom) - ph - 4) : r.bottom + 4) + 'px';
  setTimeout(() => document.addEventListener('mousedown', function off(e) { if (!pal.contains(e.target)) { close(); document.removeEventListener('mousedown', off); } }), 0);
}
/* plaster miodu jak w Excelu: 127 kolorów (wiersze 7…13…7), środek biały, na zewnątrz pełne barwy; obok szarości od białego do czarnego */
function fmtHoney() { const out = []; const R = 6; for (let q = -R; q <= R; q++) { const r1 = Math.max(-R, -q - R), r2 = Math.min(R, -q + R); for (let r = r1; r <= r2; r++) {
  const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(-q - r)); const x = q + r / 2, y = r * Math.sqrt(3) / 2; let hue = (Math.atan2(y, x) / (2 * Math.PI) + 1) % 1;
  const L = d === 0 ? 1 : 1 - .5 * d / R + (d === R ? 0 : 0); const S = d === 0 ? 0 : 1; const col = fmtRgb2Hex(...fmtHsl2Rgb((hue + 1 / 12) % 1, S, Math.max(.5, L)));
  out.push({ q, r, col }); } } return out; }
const FMT_GREYS = ['#ffffff', '#f8f8f8', '#dddddd', '#b2b2b2', '#969696', '#808080', '#5f5f5f', '#4d4d4d', '#333333', '#292929', '#1c1c1c', '#111111', '#080808', '#000000'];
/* 10.74: przycisk-próbka koloru (zamiast systemowego okienka) – otwiera paletę jak w Excelu; value = kolor startowy */
function fmtColorBtn(value, onChange, kind) { const b = h('button', { type: 'button', class: 'btn sm fpcb', title: 'Wybierz kolor', style: `background:${value || '#ffffff'}` }, '▾');
  b.value = value || ''; b._cur = value; b.onclick = e => { e.preventDefault(); fmtPalette(b, kind || 'bg', c => { b.value = c || ''; b._cur = c; b.style.background = c || '#ffffff'; onChange(c); }); }; return b; }
function fmtColorDlg(cur, ok) {
  $$('.xcdlg').forEach(x => x.parentNode.removeChild(x));
  let nw = /^#[0-9a-f]{6}$/i.test(cur || '') ? cur.toLowerCase() : '#ffffff'; const old = nw;
  const ov = h('div', { class: 'uiov xcdlg' }); const box = h('div', { class: 'xcbox', role: 'dialog', 'aria-label': 'Kolory' });
  const tabs = h('div', { class: 'xctabs' }); const tS = h('button', { class: 'xct on' }, 'Standardowy'), tN = h('button', { class: 'xct' }, 'Niestandardowy'); tabs.append(tS, tN);
  const pS = h('div', { class: 'xcpane' }), pN = h('div', { class: 'xcpane', style: 'display:none' });
  const prevN = h('div', { class: 'xcprev', style: `background:${nw}` }), prevB = h('div', { class: 'xcprev', style: `background:${old}` });
  const side = h('div', { class: 'xcside' }, h('button', { class: 'btn primary xcok', onclick: () => { done(); ok(nw); } }, 'OK'), h('button', { class: 'btn xccancel', onclick: () => done() }, 'Anuluj'),
    h('div', { class: 'xcpv' }, h('small', {}, 'Nowy'), prevN, prevB, h('small', {}, 'Bieżący')));
  const done = () => { if (ov.parentNode) ov.parentNode.removeChild(ov); document.removeEventListener('keydown', kd, true); };
  const set = (c, from) => { nw = c; prevN.style.background = c; if (from !== 'rgb') { const [r, g, b] = fmtHex2Rgb(c); iR.value = r; iG.value = g; iB.value = b; } if (from !== 'spec') syncSpec(); $$('.xchx', pS).forEach(x => x.classList.toggle('on', x.dataset.c === c)); };
  /* Standardowy */
  pS.append(h('div', { class: 'xclbl' }, 'Kolory:'));
  const svg = ['<svg class="xchoney" viewBox="-7.2 -6.4 14.4 12.8" width="216" height="192">']; const hexP = (cx, cy, s) => [0, 1, 2, 3, 4, 5].map(k => { const a = Math.PI / 6 + k * Math.PI / 3; return (cx + s * Math.cos(a)).toFixed(3) + ',' + (cy + s * Math.sin(a)).toFixed(3); }).join(' ');
  for (const c of fmtHoney()) { const cx = c.q + c.r / 2, cy = c.r * Math.sqrt(3) / 2; svg.push(`<polygon class="xchx" data-c="${c.col}" points="${hexP(cx, cy, .577)}" fill="${c.col}" stroke="#fff" stroke-width=".04"/>`); }
  svg.push('</svg>');
  const gs = ['<svg class="xcgrey" viewBox="0 0 4 9" width="60" height="135">']; FMT_GREYS.forEach((c, i) => { const big = i === 0 || i === FMT_GREYS.length - 1; const cx = big ? 2 : (i % 2 ? 1.5 : 2.5), cy = big ? (i ? 8.2 : .8) : 1.6 + Math.floor((i - 1) / 2) * .9 + (i % 2 ? 0 : .45); gs.push(`<polygon class="xchx" data-c="${c}" points="${hexP(cx, cy, big ? .75 : .5)}" fill="${c}" stroke="#999" stroke-width=".03"/>`); }); gs.push('</svg>');
  const hw = h('div', { class: 'xchw', html: svg.join('') + gs.join('') }); pS.append(hw);
  hw.addEventListener('click', e => { const t = e.target.closest('.xchx'); if (t) set(t.dataset.c); }); hw.addEventListener('dblclick', e => { const t = e.target.closest('.xchx'); if (t) { set(t.dataset.c); done(); ok(nw); } });
  /* Niestandardowy */
  const cv = h('canvas', { class: 'xcspec', width: 220, height: 170 }), sl = h('canvas', { class: 'xclum', width: 16, height: 170 });
  const mk = h('div', { class: 'xcmk' }), arr = h('div', { class: 'xcarr' }); let H = 0, Sa = 0, Lu = 1;
  const g = cv.getContext('2d'); for (let x = 0; x < 220; x++) { const gr = g.createLinearGradient(0, 0, 0, 170); const hh = x / 220; gr.addColorStop(0, 'rgb(' + fmtHsl2Rgb(hh, 1, .5).map(Math.round) + ')'); gr.addColorStop(1, 'rgb(' + fmtHsl2Rgb(hh, 0, .5).map(Math.round) + ')'); g.fillStyle = gr; g.fillRect(x, 0, 1, 170); }
  const drawLum = () => { const q = sl.getContext('2d'); for (let y = 0; y < 170; y++) { q.fillStyle = 'rgb(' + fmtHsl2Rgb(H, Sa, 1 - y / 169).map(Math.round) + ')'; q.fillRect(0, y, 16, 1); } };
  const syncSpec = () => { const [h1, s1, l1] = fmtRgb2Hsl(...fmtHex2Rgb(nw)); H = h1; Sa = s1; Lu = l1; mk.style.left = (H * 220) + 'px'; mk.style.top = ((1 - Sa) * 170) + 'px'; arr.style.top = ((1 - Lu) * 169) + 'px'; drawLum(); };
  const fromHSL = () => set(fmtRgb2Hex(...fmtHsl2Rgb(H, Sa, Lu)), 'spec');
  const drag = (el, fn) => el.addEventListener('pointerdown', e => { e.preventDefault(); const r = el.getBoundingClientRect(); const mv = ev => fn(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height))); mv(e); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
  const specW = h('div', { class: 'xcsw' }, cv, mk), lumW = h('div', { class: 'xclw' }, sl, arr);
  drag(specW, (x, y) => { H = Math.min(.999, x); Sa = 1 - y; if (Lu <= 0 || Lu >= 1) Lu = .5; mk.style.left = (H * 220) + 'px'; mk.style.top = (y * 170) + 'px'; drawLum(); arr.style.top = ((1 - Lu) * 169) + 'px'; fromHSL(); });
  drag(lumW, (x, y) => { Lu = 1 - y; arr.style.top = (y * 169) + 'px'; fromHSL(); });
  const num = lb => { const i = h('input', { type: 'number', min: 0, max: 255, step: 1, class: 'xcnum', 'aria-label': lb }); i.addEventListener('input', () => { const v = [iR, iG, iB].map(x => Math.max(0, Math.min(255, parseInt(x.value, 10) || 0))); set(fmtRgb2Hex(...v), 'rgb'); syncSpec(); }); i.addEventListener('change', () => { i.value = Math.max(0, Math.min(255, parseInt(i.value, 10) || 0)); }); return i; };
  const iR = num('Czerwony'), iG = num('Zielony'), iB = num('Niebieski');
  pN.append(h('div', { class: 'xclbl' }, 'Kolory:'), h('div', { class: 'xcspecrow' }, specW, lumW),
    h('div', { class: 'xcrow' }, h('label', {}, 'Model kolorów:'), h('select', { class: 'xcmodel', disabled: true }, h('option', {}, 'RGB'))),
    h('div', { class: 'xcrow' }, h('label', {}, 'Czerwony:'), iR), h('div', { class: 'xcrow' }, h('label', {}, 'Zielony:'), iG), h('div', { class: 'xcrow' }, h('label', {}, 'Niebieski:'), iB));
  tS.onclick = () => { tS.classList.add('on'); tN.classList.remove('on'); pS.style.display = ''; pN.style.display = 'none'; };
  tN.onclick = () => { tN.classList.add('on'); tS.classList.remove('on'); pN.style.display = ''; pS.style.display = 'none'; syncSpec(); };
  box.append(h('div', { class: 'xchd' }, h('b', {}, 'Kolory'), h('button', { class: 'xcx', title: 'Zamknij', onclick: () => done() }, '✕')), h('div', { class: 'xcbody' }, h('div', { class: 'xcmain' }, tabs, pS, pN), side));
  ov.append(box); document.body.append(ov); set(nw);
  const kd = e => { if (!ov.parentNode) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } else if (e.key === 'Enter' && !/^(BUTTON)$/.test(e.target.tagName)) { e.preventDefault(); e.stopPropagation(); done(); ok(nw); } };
  document.addEventListener('keydown', kd, true);
  return ov;
}

/* --- wstążka --- */
/* 10.50 MECHANIZM (20.12.2026, dyspozytor): pole rozmiaru czcionki jak w Excelu – lista (▾) ALBO wpisz dowolną liczbę (np. 15, 10,5) i Enter / Tab / klik obok.
   Zakres 1–409, co 0,5 (jak Excel). Działa na zaznaczone komórki i na zaznaczony fragment tekstu w edycji (F2). Zła wartość → komunikat, rozmiar bez zmian. */
function fmtFsParse(v) { const t = String(v ?? '').trim().replace(',', '.'); if (!/^\d{1,3}(\.\d+)?$/.test(t)) return null; const n = Math.round(parseFloat(t) * 2) / 2; return n >= 1 && n <= 409 ? n : null; }
function fmtFsCombo() {
  const inp = h('input', { class: 'fsel fsize', type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', title: 'Rozmiar czcionki – wybierz z listy albo wpisz liczbę (np. 15) i Enter', 'aria-label': 'Rozmiar czcionki' });
  let old = ''; const back = () => { try { const d = document.querySelector('.agmrte[contenteditable]'); if (d && d.isConnected && d._agmR) { const R = d._agmR, ls = R.lastSel.slice(); d.focus({ preventScroll: true }); R.setSel(ls[0], ls[1]); return; } } catch (e) { } try { const sh = typeof XA !== 'undefined' && XA.sh && XA.sh(); const ed = sh ? sh.ed : (typeof G !== 'undefined' ? G.ed : null); if (ed && ed.inp && ed.inp.isConnected) { ed.inp.focus({ preventScroll: true }); return; } const w = sh ? sh.wrap : document.querySelector('#gridwrap'); if (w) w.focus({ preventScroll: true }); } catch (e) { } };
  const apply = () => { const t = inp.value.trim(); if (t === old.trim()) return false; if (t === '' || /^auto$/i.test(t)) { inp.value = old; return false; } const n = fmtFsParse(t); if (n == null) { toast('Rozmiar czcionki: wpisz liczbę od 1 do 409 (np. 15 albo 10,5)', 'warn'); inp.value = old; return false; } inp.value = String(n); old = inp.value; fmtSet('fs', n, 'rozmiar ' + String(n).replace('.', ',')); return true; };
  inp.addEventListener('focus', () => { old = inp.value; const v0 = inp.value; setTimeout(() => { try { if (document.activeElement === inp && inp.value === v0) inp.select(); } catch (e) { } }, 0); }); /* 10.52: zaznacz liczbę tylko gdy kursor nadal w polu i nic nie wpisano – select() w Chrome sam ustawiał kursor w polu (zabierał go z komórki po Enter albo kasował pierwszą cyfrę: 15 → 5) */
  inp.addEventListener('mousedown', e => { if (document.activeElement !== inp) { e.preventDefault(); old = inp.value; inp.focus(); try { inp.select(); } catch (er) { } /* 10.85 MECHANIZM „KLIK = ZAZNACZ LICZBĘ” (jak Excel): od razu cała liczba zaznaczona – wpis 24 zastępuje 22 (wcześniej rzadko dopisywał się: 2224 → odrzucone). Nie usuwać. */ } });
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); apply(); back(); } else if (e.key === 'Escape') { e.preventDefault(); inp.value = old; back(); } else if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); openL(); } });
  ['keyup', 'keypress', 'input', 'paste', 'copy', 'cut'].forEach(t => inp.addEventListener(t, e => e.stopPropagation()));
  inp.addEventListener('blur', () => { if (inp.value.trim() !== old.trim()) apply(); });
  let L = null; const closeL = () => { if (L) { L.remove(); L = null; document.removeEventListener('mousedown', outL, true); } }; const outL = e => { if (L && !L.contains(e.target) && e.target !== btn) closeL(); };
  const openL = () => { if (L) { closeL(); return; } const r = inp.getBoundingClientRect(); L = h('div', { class: 'fszlist', role: 'listbox' }, ...FMT_SIZES.map(v => h('div', { class: 'fszit' + (String(v) === inp.value.replace(',', '.') ? ' on' : ''), role: 'option', onmousedown: e => { e.preventDefault(); e.stopPropagation(); closeL(); old = inp.value; inp.value = String(v); apply(); back(); } }, String(v).replace('.', ','))));
    L.style.cssText = `position:fixed;left:${Math.round(r.left)}px;top:${Math.round(r.bottom + 2)}px;min-width:${Math.round(r.width + 22)}px;max-height:min(60vh,420px);overflow:auto;z-index:100000;background:#fff;border:1px solid #9aa7b4;border-radius:6px;box-shadow:0 6px 18px rgba(0,0,0,.22);font:600 13px "Segoe UI",Arial;color:#111`;
    /* 10.54 (21.12.2026, dyspozytor – zdjęcie IMG_8015): lista rozmiarów jak w Excelu – każda pozycja w osobnym, wyraźnym wierszu z odstępem, podświetlenie pod myszą, bieżący rozmiar zaznaczony. Nie usuwać. */
    if (!document.getElementById('fszcss')) { const st = document.createElement('style'); st.id = 'fszcss'; st.textContent = '.fszlist{padding:4px 0}.fszlist .fszit{display:block;padding:5px 16px 5px 12px;line-height:20px;min-height:20px;white-space:nowrap;cursor:pointer;font-variant-numeric:tabular-nums}.fszlist .fszit:hover{background:#dbeafe}.fszlist .fszit.on{background:#bfdbfe;font-weight:800}'; document.head.append(st); }
    L.style.minWidth = Math.max(70, Math.round(r.width + 22)) + 'px';
    document.body.append(L); const on = L.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' }); setTimeout(() => document.addEventListener('mousedown', outL, true), 0); };
  const btn = h('button', { class: 'btn sm fdd fszbtn', title: 'Lista rozmiarów', type: 'button', onmousedown: e => { e.preventDefault(); e.stopPropagation(); openL(); } }, '▾');
  const box = h('span', { class: 'fsplit fszbox' }, inp, btn); box._inp = inp; inp._apply = apply; inp._open = openL; return box;
}
function fmtInit() {
  const bar = $('#fmtBar'); if (!bar || bar.dataset.ok) return; bar.dataset.ok = 1;
  const B = (html, title, f, cls = '') => h('button', { class: 'btn sm fb ' + cls, title, html, onmousedown: e => e.preventDefault(), onclick: f });
  const ff = h('select', { class: 'fsel ffam', title: 'Czcionka', onchange: e => { fmtSet('ff', e.target.value === 'Domyślna' ? null : e.target.value, 'czcionka'); } }, ...FMT_FONTS.map(f => h('option', { value: f, style: f === 'Domyślna' ? '' : `font-family:"${f}"` }, f)));
  const fsBox = fmtFsCombo(), fs = fsBox._inp;
  const fcBar = h('i', { class: 'fbar', style: `background:${FMT.lastFc}` }), bgBar = h('i', { class: 'fbar', style: `background:${FMT.lastBg}` });
  const fcB = h('span', { class: 'fsplit' }, B('<b class="fA">A</b>', 'Kolor czcionki', () => fmtSet('fc', FMT.lastFc, 'kolor czcionki')), h('button', { class: 'btn sm fdd', title: 'Wybierz kolor czcionki', onmousedown: e => e.preventDefault(), onclick: e => fmtPalette(e.currentTarget.parentNode, 'fc') }, '▾'));
  fcB.firstChild.append(fcBar);
  const bgB = h('span', { class: 'fsplit' }, B('<span class="fBucket">🪣</span>', 'Kolor wypełnienia', () => fmtSet('bg', FMT.lastBg, 'wypełnienie')), h('button', { class: 'btn sm fdd', title: 'Wybierz kolor wypełnienia', onmousedown: e => e.preventDefault(), onclick: e => fmtPalette(e.currentTarget.parentNode, 'bg') }, '▾'));
  bgB.firstChild.append(bgBar);
  FMT.ui = { ff, fs, fcBar, bgBar };
  const paint = B('🖌', 'Malarz formatów (klik = raz, dwuklik = wielokrotnie)', () => {}, 'fpaint');
  let pt = 0; paint.onclick = () => { clearTimeout(pt); pt = setTimeout(() => fmtPainter(false), 220); }; paint.ondblclick = () => { clearTimeout(pt); FMT.painter = null; fmtPainter(true); };
  bar.style.display = S.settings.fmtHide ? 'none' : ''; setTimeout(() => $('#btnFmt') && $('#btnFmt').classList.toggle('on', !S.settings.fmtHide), 0);
  bar.append(
    h('span', { class: 'flbl' }, 'Czcionka'), ff, fsBox,
    B('A<sup>+</sup>', 'Zwiększ rozmiar (Ctrl+Shift+>)', () => fmtSize(1)), B('A<sup>−</sup>', 'Zmniejsz rozmiar (Ctrl+Shift+<)', () => fmtSize(-1)),
    h('span', { class: 'sep' }),
    B('<b>B</b>', 'Pogrubienie (Ctrl+B)', () => fmtToggle('b', 'pogrubienie'), 'fB'), B('<i>I</i>', 'Kursywa (Ctrl+I)', () => fmtToggle('i', 'kursywa'), 'fI'),
    B('<u>U</u>', 'Podkreślenie (Ctrl+U)', () => fmtToggle('u', 'podkreślenie'), 'fU'), B('<s>S</s>', 'Przekreślenie (Ctrl+5)', () => fmtToggle('s', 'przekreślenie'), 'fS'),
    h('span', { class: 'sep' }), fcB, bgB,
    h('span', { class: 'sep' }),
    B('<span class="al al-l"></span>', 'Wyrównaj do lewej', () => fmtAlign('left', 'do lewej'), 'fL'), B('<span class="al al-c"></span>', 'Wyśrodkuj', () => fmtAlign('center', 'środek'), 'fC'), B('<span class="al al-r"></span>', 'Wyrównaj do prawej', () => fmtAlign('right', 'do prawej'), 'fR'),
    h('span', { class: 'sep' }), paint, B('⌫ Wyczyść format', 'Wyczyść formatowanie zaznaczonych komórek', fmtClear)
  );
  try { xlRibbon(bar, B); } catch (e) { console.warn('wstążka', e); }
  fmtSync();
}
// stan przycisków wg aktywnej komórki
function fmtSync() { /* 10.85 MECHANIZM „WPISYWANY ROZMIAR NIE GINIE”: gdy kursor jest w polu rozmiaru (dyspozytor właśnie wpisuje np. 24), odświeżenie wstążki NIE nadpisuje wpisu (wcześniej rzadko 24 → 22). Nie usuwać. */
  const bar = $('#fmtBar'); if (!bar || !FMT.ui) return; const fsTyping = document.activeElement === FMT.ui.fs ? FMT.ui.fs.value : null, fsSel = fsTyping !== null ? [FMT.ui.fs.selectionStart, FMT.ui.fs.selectionEnd, FMT.ui.fs.selectionDirection] : null;
  let f = fmtCurrent();
  /* 10.66 MECHANIZM (23.12.2026, dyspozytor: „PRACA / USTERKA / PO pokazuje 20, ma być 22”): pole rozmiaru na wstążce pokazuje rozmiar, który NAPRAWDĘ obowiązuje
     w komórce (fmtEff) – stary ręczny rozmiar sprzed 10.62 (bez fsN), pomijany na ekranie/wydruku/w plikach, nie jest już wyświetlany; wtedy pole pokazuje widoczne 22 (od 10.84 także Uwagi 22). Dane formatu nietknięte. Nie usuwać. */
  try { const t = fmtTarget(); if (t && t.cur && f.fs) { const fe = fmtEff(t.cur, f); if (!fe || !fe.fs) { f = { ...f }; delete f.fs; } } } catch (e) { }
  const tg = (c, on) => { const b = bar.querySelector('.' + c); if (b) b.classList.toggle('on', !!on); };
  tg('fB', f.b); tg('fI', f.i); tg('fU', f.u); tg('fS', f.s); tg('fL', f.al === 'left'); tg('fC', f.al === 'center'); tg('fR', f.al === 'right'); tg('fpaint', FMT.painter); tg('fWr', f.wr); tg('fVt', f.va === 'top'); tg('fVm', f.va === 'middle'); tg('fVb', f.va === 'bottom'); tg('fFilt', typeof XF !== 'undefined' && XF.on);
  FMT.ui.ff.value = f.ff || 'Domyślna'; FMT.ui.fs.value = f.fs || '';
  try { if (!f.ff && !f.fs && !(fmtSheetOn && fmtSheetOn()) && S.view === 'grid' && typeof G !== 'undefined' && G.sel && G.cols && G.cols[G.sel.c] && G.cols[G.sel.c].date) { FMT.ui.ff.value = 'Segoe UI'; FMT.ui.fs.value = String(typeof VC_FS !== 'undefined' ? VC_FS : 17); } } catch (e) { } /* komórki jednostek w Pracy: domyślnie Segoe UI 16 */
  { const sh = fmtSheetOn && fmtSheetOn(); const td = sh ? (sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c]) : (S.view === 'grid' && typeof G !== 'undefined' && G.sel ? document.querySelector(`#gridwrap .gmain td[data-r="${G.sel.r}"][data-c="${G.sel.c}"]`) : null); if (td) { const inn = td.querySelector('.vc'); const cs = getComputedStyle(inn || td); if (!f.fs) { const g = parseFloat(cs.getPropertyValue('--gfs')) || 1; const px = Math.round(parseFloat(cs.fontSize) / g * 2) / 2; if (px) { FMT.ui.fs.value = String(px); } } if (f.ff == null) { const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(); if (fam && [...FMT.ui.ff.options].some(o => o.value === fam)) FMT.ui.ff.value = fam; } if (f.b == null) tg('fB', +cs.fontWeight >= 600); } }
  FMT.ui.fcBar.style.background = FMT.lastFc; FMT.ui.bgBar.style.background = FMT.lastBg; if (fsTyping !== null) { if (FMT.ui.fs.value !== fsTyping) FMT.ui.fs.value = fsTyping; try { FMT.ui.fs.setSelectionRange(fsSel[0], fsSel[1], fsSel[2] || 'none'); } catch (e) { } } /* 10.85: też ZAZNACZENIE w polu wraca (samo przypisanie tej samej wartości kasowało zaznaczenie po Ctrl+A → 24 dopisywało się: 2224) */
}
// skróty klawiszowe (gdy fokus w rozkładzie/arkuszu i nie trwa edycja)
document.addEventListener('keydown', e => {
  if (S == null || S.view !== 'grid' || uiModalOpen()) return;
  if (e.target.closest && (e.target.closest('input,textarea,select') || !e.target.closest('#gridwrap, .gridwrap.ss'))) return;
  if (e.key === 'Escape' && FMT.painter) { FMT.painter = null; fmtSync(); return; }
  const ctrl = e.ctrlKey || e.metaKey; if (!ctrl || e.altKey) return;
  const k = e.key.toLowerCase();
  const go = f => { e.preventDefault(); e.stopPropagation(); f(); };
  if (k === 'b' && !e.shiftKey) return go(() => fmtToggle('b', 'pogrubienie'));
  if (k === 'i' && !e.shiftKey) return go(() => fmtToggle('i', 'kursywa'));
  if (k === 'u' && !e.shiftKey) return go(() => fmtToggle('u', 'podkreślenie'));
  if (k === '5') return go(() => fmtToggle('s', 'przekreślenie'));
  if (e.shiftKey && (k === '>' || k === '.')) return go(() => fmtSize(1));
  if (e.shiftKey && (k === '<' || k === ',')) return go(() => fmtSize(-1));
  if (k === '\\' || (e.key === ' ' && e.shiftKey && false)) return go(fmtClear);
}, true);

function fmtToggleBar(force) {
  const on = force != null ? force : !!S.settings.fmtHide; S.settings.fmtHide = !on; save();
  $('#fmtBar').style.display = on ? '' : 'none'; $('#btnFmt') && $('#btnFmt').classList.toggle('on', on); document.querySelectorAll('.btnfmt2').forEach(b => b.classList.toggle('on', on));
  if (S.view === 'grid' && $('#gridwrap').style.display !== 'none') renderGrid(true);
}
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'F1') { e.preventDefault(); e.stopImmediatePropagation(); fmtToggleBar(); } }, true);


/* ==================================================================
   PAKIET EXCEL: obramowania, zawijanie, wyrównanie w pionie, notatki,
   style komórek, okno „Formatuj komórki” (Ctrl+1), wklej specjalnie,
   autofiltr (Ctrl+Shift+L), ukrywanie kolumn, Ctrl+; data, Ctrl+Shift+; godzina
   ================================================================== */
const XL_BORDERS = [
  ['all', '▦', 'Wszystkie krawędzie'], ['out', '▢', 'Krawędzie zewnętrzne'], ['thick', '▣', 'Gruba krawędź zewnętrzna'],
  ['b', '▁', 'Krawędź dolna'], ['t', '▔', 'Krawędź górna'], ['l', '▏', 'Krawędź lewa'], ['r', '▕', 'Krawędź prawa'],
  ['b2', '▂', 'Gruba krawędź dolna'], ['bb', '═', 'Podwójna krawędź dolna'], ['tb', '☰', 'Krawędź górna i dolna'], ['none', '⬚', 'Brak krawędzi'],
];
function fmtBorder(kind, color) {
  const lbl = (XL_BORDERS.find(x => x[0] === kind) || [0, 0, 'obramowanie'])[2];
  fmtApply(lbl.toLowerCase(), (f, pos, t) => {
    let r0 = 1e9, r1 = -1, c0 = 1e9, c1 = -1; for (const [r, c] of t.pos || []) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    const [r, c] = pos || [0, 0]; const bd = { ...(f.bd || {}) };
    const set = (k, v) => { if (v) bd[k] = v; else delete bd[k]; };
    if (kind === 'none') { delete f.bd; delete f.bdc; return f; }
    if (kind === 'all') for (const k of 'tblr') set(k, 1);
    if (kind === 'out' || kind === 'thick') { const w = kind === 'thick' ? 2 : 1; if (r === r0) set('t', w); if (r === r1) set('b', w); if (c === c0) set('l', w); if (c === c1) set('r', w); }
    if (kind === 'b' && r === r1) set('b', 1); if (kind === 't' && r === r0) set('t', 1); if (kind === 'l' && c === c0) set('l', 1); if (kind === 'r' && c === c1) set('r', 1);
    if (kind === 'b2' && r === r1) set('b', 2); if (kind === 'bb' && r === r1) set('b', 3);
    if (kind === 'tb') { if (r === r0) set('t', 1); if (r === r1) set('b', 1); }
    if (Object.keys(bd).length) { f.bd = bd; if (color) f.bdc = color; } else { delete f.bd; delete f.bdc; }
    return f;
  });
  FMT.lastBd = kind;
}
function fmtBorderMenu(anchor) {
  $$('.fmtpal').forEach(x => x.remove());
  const pal = h('div', { class: 'fmtpal xlbdm' }); const col = fmtColorBtn(FMT.bdc || '#000000', c => { FMT.bdc = c || '#000000'; }, 'fc');
  pal.append(h('div', { class: 'fph' }, 'Obramowanie'));
  for (const [k, ic, t] of XL_BORDERS) pal.append(h('button', { class: 'xlmi', onclick: () => { pal.remove(); fmtBorder(k, FMT.bdc && FMT.bdc !== '#000000' ? FMT.bdc : null); } }, h('span', { class: 'xlic' }, ic), t));
  pal.append(h('div', { class: 'fpa' }, h('label', { class: 'btn sm' }, 'Kolor linii ', col)));
  document.body.append(pal);
  const r = anchor.getBoundingClientRect(); pal.style.left = Math.max(4, Math.min(innerWidth - pal.offsetWidth - 8, r.left)) + 'px'; const ph = pal.offsetHeight; pal.style.top = Math.max(4, r.bottom + 4 + ph > innerHeight - 4 ? r.top - ph - 4 : r.bottom + 4) + 'px';
  setTimeout(() => document.addEventListener('mousedown', function off(e) { if (!pal.contains(e.target)) { pal.remove(); document.removeEventListener('mousedown', off); } }), 0);
}
/* style komórek – jak „Style komórki” w Excelu */
const XL_STYLES = [
  ['Normalny', null], ['Dobry', { bg: '#c6efce', fc: '#006100' }], ['Zły', { bg: '#ffc7ce', fc: '#9c0006' }], ['Neutralny', { bg: '#ffeb9c', fc: '#9c5700' }],
  ['Uwaga', { bg: '#ffffcc', bd: { t: 1, b: 1, l: 1, r: 1 }, bdc: '#b2b2b2' }], ['Ostrzeżenie', { fc: '#ff0000', b: 1 }], ['Obliczenia', { bg: '#f2f2f2', fc: '#fa7d00', b: 1 }],
  ['Nagłówek', { b: 1, bd: { b: 2 }, bdc: '#4472c4' }], ['Tytuł', { b: 1, fs: 18, fc: '#44546a' }], ['Akcent 1', { bg: '#4472c4', fc: '#ffffff' }], ['Akcent 2', { bg: '#ed7d31', fc: '#ffffff' }], ['Akcent 6', { bg: '#70ad47', fc: '#ffffff' }],
];
function fmtStyleMenu(anchor) {
  $$('.fmtpal').forEach(x => x.remove());
  const pal = h('div', { class: 'fmtpal xlstm' }); pal.append(h('div', { class: 'fph' }, 'Style komórki'));
  const g = h('div', { class: 'xlstg' });
  for (const [n, f] of XL_STYLES) g.append(h('button', { class: 'xlst', style: fmtCss(f || {}).replace(/!important/g, '').replace(/--b(\w):([^;]+);/g, (m, k, v) => `border-${{ t: 'top', b: 'bottom', l: 'left', r: 'right' }[k]}:${v};`), onclick: () => { pal.remove(); fmtApply('styl ' + n, o => f ? { ...(o.nt ? { nt: o.nt } : {}), ...JSON.parse(JSON.stringify(f)) } : (o.nt ? { nt: o.nt } : null)); } }, n));
  pal.append(g); document.body.append(pal);
  const r = anchor.getBoundingClientRect(); pal.style.left = Math.max(4, Math.min(innerWidth - pal.offsetWidth - 8, r.left)) + 'px'; pal.style.top = (r.bottom + 4) + 'px';
  setTimeout(() => document.addEventListener('mousedown', function off(e) { if (!pal.contains(e.target)) { pal.remove(); document.removeEventListener('mousedown', off); } }), 0);
}
/* notatki (Shift+F2) */
async function fmtNote(del) {
  const t = fmtTarget(); if (!t || !t.keys.length) { toast('Zaznacz komórkę'); return; }
  if (del) { fmtApply('usuń notatkę', f => { delete f.nt; return f; }); return; }
  const cur = fmtCurrent().nt || '';
  const v = await uiPrompt(cur ? 'Edytuj notatkę (pusta = usuń):' : 'Nowa notatka do komórki:', cur); if (v == null) return;
  const txt = String(v).trim().slice(0, 500);
  fmtApply(txt ? 'notatka' : 'usuń notatkę', f => { if (txt) f.nt = txt; else delete f.nt; return f; });
  if (txt) toast('Notatka dodana – czerwony trójkąt w rogu, najedź myszą, aby przeczytać', 'ok');
}
/* wstążka – dodatkowe grupy */
function xlRibbon(bar, B) {
  const bdB = h('span', { class: 'fsplit' }, B('<span class="xlic">▦</span>', 'Obramowanie (ostatnio użyte)', () => fmtBorder(FMT.lastBd || 'all', FMT.bdc && FMT.bdc !== '#000000' ? FMT.bdc : null)), h('button', { class: 'btn sm fdd', title: 'Obramowanie – wybierz rodzaj', onmousedown: e => e.preventDefault(), onclick: e => fmtBorderMenu(e.currentTarget.parentNode) }, '▾'));
  bar.append(
    h('span', { class: 'sep' }), bdB,
    B('<span class="xlic">⤶</span>', 'Zawijaj tekst', () => fmtToggle('wr', 'zawijanie'), 'fWr'),
    B('<span class="xlic">⤒</span>', 'Wyrównaj do góry', () => fmtSet('va', 'top', 'do góry'), 'fVt'), B('<span class="xlic">↕</span>', 'Wyrównaj do środka (pionowo)', () => fmtSet('va', 'middle', 'środek w pionie'), 'fVm'), B('<span class="xlic">⤓</span>', 'Wyrównaj do dołu', () => fmtSet('va', 'bottom', 'do dołu'), 'fVb'),
    h('span', { class: 'sep' }),
    h('button', { class: 'btn sm fb', title: 'Style komórki', onmousedown: e => e.preventDefault(), onclick: e => fmtStyleMenu(e.currentTarget) }, 'Style ▾'),
    B('📝', 'Wstaw / edytuj notatkę (Shift+F2)', () => fmtNote()),
    B('⚙ Formatuj…', 'Formatuj komórki (Ctrl+1)', () => fmtDialog()),
    B('<span class="xlic">◧</span> Warunkowe', 'Formatowanie warunkowe – podświetl komórki spełniające warunek (np. jednostkę 1250 we wszystkich obiegach)', () => cfDialog()),
    B('<span class="xlic">⏷</span> Filtr', 'Autofiltr (Ctrl+Shift+L)', () => xfToggle(), 'fFilt'));
}
/* ---------- formatowanie warunkowe (jak w Excelu: Formatowanie warunkowe → Reguły wyróżniania komórek) ---------- */
const CF_OPS = [['zaw', 'zawiera'], ['rown', 'jest równa'], ['zacz', 'zaczyna się od'], ['nie', 'nie zawiera'], ['pusta', 'jest pusta (kurs kursuje)'], ['x', 'to X (bez pojazdu / odwołany)']];
const CF_SCOPE = [['d', 'dni (pojazdy)'], ['m', 'maszyniści'], ['sl', 'służby'], ['all', 'wszystkie kolumny']];
const cfCol = (v, d) => /^#[0-9a-f]{3,8}$/i.test(String(v || '')) ? v : d;
function cfMatch(txt, col, runs) { const r = cfRule(txt, col, runs); return r ? `background:${cfCol(r.bg, '#ffeb3b')}!important;color:${cfCol(r.fc, '#000000')}!important;${r.b ? 'font-weight:900!important;' : ''}` : ''; }
function cfRule(txt, col, runs) {
  const L = S.settings.cf; if (!L || !L.length) return '';
  const t = String(txt || '').toUpperCase().trim();
  for (const r of L) {
    if (r.on === false) continue;
    if (r.sc === 'd' && !col.date) continue; if (r.sc === 'm' && !/^m[12]$/.test(col.k)) continue; if (r.sc === 'sl' && col.k !== 'sl') continue;
    const v = String(r.v || '').toUpperCase().trim(); let ok = false;
    switch (r.op) {
      case 'zaw': ok = !!v && t.includes(v); break;
      case 'rown': ok = !!v && t === v; break;
      case 'zacz': ok = !!v && t.startsWith(v); break;
      case 'nie': ok = !!v && !!t && !t.includes(v); break;
      case 'pusta': ok = !t && runs; break;
      case 'x': ok = t === 'X'; break;
    }
    if (ok) return r; // pierwsza pasująca reguła wygrywa
  }
  return null;
}
function cfDialog() {
  const t0 = (() => { try { const row = G.rows[G.sel.r], col = G.cols[G.sel.c]; return row && col && !row.sum ? cellText(row, col, curPraca()) : ''; } catch (e) { return ''; } })();
  const R = JSON.parse(JSON.stringify(S.settings.cf || []));
  const close = () => ov.remove();
  const list = h('div', { class: 'cflist' });
  const sel = (opts, v, on) => h('select', { class: 'inp', onchange: e => on(e.target.value) }, ...opts.map(([val, txt]) => h('option', { value: val, selected: v === val }, txt)));
  const draw = () => {
    list.innerHTML = '';
    if (!R.length) list.append(h('div', { class: 'muted', style: 'padding:8px' }, 'Brak reguł. Kliknij „Dodaj regułę”.'));
    R.forEach((r, i) => {
      const prev = h('span', { class: 'cfprev', style: `background:${r.bg};color:${r.fc};font-weight:${r.b ? 900 : 400}` }, r.op === 'x' ? 'X' : r.op === 'pusta' ? '(pusto)' : (r.v || 'przykład'));
      const vIn = h('input', { class: 'inp', value: r.v || '', placeholder: 'np. 1250', disabled: r.op === 'pusta' || r.op === 'x', oninput: e => { r.v = e.target.value; prev.textContent = r.v || 'przykład'; } });
      list.append(h('div', { class: 'cfrow' },
        h('input', { type: 'checkbox', title: 'Reguła włączona', checked: r.on !== false, onchange: e => { r.on = e.target.checked; } }),
        sel(CF_SCOPE, r.sc, v => { r.sc = v; }),
        sel(CF_OPS, r.op, v => { r.op = v; draw(); }), vIn,
        h('label', { title: 'Tło' }, '▇ ', h('input', { type: 'color', value: r.bg, oninput: e => { r.bg = e.target.value; prev.style.background = r.bg; } })),
        h('label', { title: 'Kolor tekstu' }, 'A ', h('input', { type: 'color', value: r.fc, oninput: e => { r.fc = e.target.value; prev.style.color = r.fc; } })),
        h('label', { class: 'xlchk', title: 'Pogrubienie' }, h('input', { type: 'checkbox', checked: !!r.b, onchange: e => { r.b = e.target.checked; prev.style.fontWeight = r.b ? 900 : 400; } }), 'B'),
        prev,
        h('button', { class: 'btn sm', title: 'Wyżej (ważniejsza)', disabled: !i, onclick: () => { [R[i - 1], R[i]] = [R[i], R[i - 1]]; draw(); } }, '↑'),
        h('button', { class: 'btn sm danger', title: 'Usuń regułę', onclick: () => { R.splice(i, 1); draw(); } }, '✕')));
    });
  };
  const PAL = [['#ffeb3b', '#000000'], ['#c8f7c5', '#0b5d1e'], ['#ffd6d6', '#9c0006'], ['#d6e6ff', '#0b3d91'], ['#ffe0b2', '#8a4b00']];
  const box = h('div', { class: 'uidlg xlfmt cfdlg', tabindex: '-1' },
    h('h3', {}, 'Formatowanie warunkowe'),
    h('div', { class: 'muted', style: 'margin:-4px 0 8px' }, 'Komórki spełniające warunek dostają wybrane kolory – na wszystkich zakładkach Pracy. Pierwsza pasująca reguła (od góry) wygrywa. Np. „dni · zawiera · 1250” podświetli tę jednostkę we wszystkich obiegach.'),
    list,
    h('div', { class: 'uibtn', style: 'justify-content:flex-start' },
      h('button', { class: 'btn sm', onclick: () => { const [bg, fc] = PAL[R.length % PAL.length]; R.push({ on: true, sc: 'd', op: 'zaw', v: t0 && t0 !== 'X' ? t0.split(/[+\s]/)[0] : '', bg, fc, b: true }); draw(); } }, '+ Dodaj regułę'),
      h('button', { class: 'btn sm', onclick: () => { R.push({ on: true, sc: 'd', op: 'pusta', v: '', bg: '#ffd6d6', fc: '#9c0006', b: false }); draw(); } }, '+ Puste komórki kursów'),
      h('button', { class: 'btn sm', disabled: false, onclick: () => { R.length = 0; draw(); } }, 'Wyczyść wszystkie')),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj'), h('button', { class: 'btn pri', onclick: () => {
      if (LIVE && LIVE.mode === 'view') { liveRoWarn(); return; }
      S.settings.cf = R.filter(r => r.op === 'pusta' || r.op === 'x' || String(r.v || '').trim()); save(); close(); renderGrid(true);
      toast(S.settings.cf.length ? `Formatowanie warunkowe: ${S.settings.cf.length} reguł` : 'Formatowanie warunkowe wyłączone', 'ok');
    } }, 'OK')));
  const ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  document.body.append(ov); draw(); setTimeout(() => { const b = box.querySelector('.btn.pri'); b && b.focus(); }, 0);
}
/* okno „Formatuj komórki” (Ctrl+1) */
function fmtDialog() {
  const t = fmtTarget(); if (!t || !t.keys.length) { toast('Zaznacz komórki do sformatowania'); return; }
  const f0 = { ...fmtCurrent() }; const f = JSON.parse(JSON.stringify(f0)); f.bd = f.bd || {};
  const close = () => ov.remove();
  const sel = (opts, v, on) => h('select', { class: 'inp', onchange: e => on(e.target.value) }, ...opts.map(([val, txt]) => h('option', { value: val, selected: String(v ?? '') === String(val) }, txt)));
  const chk = (lbl, k) => h('label', { class: 'xlchk' }, h('input', { type: 'checkbox', checked: !!f[k], onchange: e => { f[k] = e.target.checked ? 1 : null; upd(); } }), lbl);
  const prev = h('div', { class: 'xlprev' }, 'AaBbCc 1250+1266');
  const upd = () => { prev.style.cssText = fmtCss({ ...f, bd: Object.keys(f.bd || {}).length ? f.bd : null }).replace(/!important/g, '').replace(/--b(\w):([^;]+);/g, (m, k, v) => `border-${{ t: 'top', b: 'bottom', l: 'left', r: 'right' }[k]}:${v};`); };
  const colorRow = (lbl, k, none) => { const inp = fmtColorBtn(f[k] || (k === 'fc' ? '#000000' : '#ffffff'), c => { f[k] = c || null; upd(); }, k === 'fc' ? 'fc' : 'bg'); return h('div', { class: 'xlrow' }, h('span', {}, lbl), inp, h('button', { class: 'btn sm', onclick: () => { f[k] = null; upd(); } }, none)); };
  const bdSide = (k, lbl) => sel([['', 'brak'], [1, 'cienka'], [2, 'gruba'], [3, 'podwójna']], f.bd[k], v => { if (v) f.bd[k] = +v; else delete f.bd[k]; upd(); });
  const nt = h('textarea', { class: 'inp', rows: 3, placeholder: 'Notatka do komórki (widoczna po najechaniu myszą)' }, f.nt || ''); nt.addEventListener('input', () => { f.nt = nt.value.trim() || null; });
  const box = h('div', { class: 'uidlg xlfmt', tabindex: '-1' },
    h('h3', {}, 'Formatuj komórki' + (t.keys.length > 1 ? ` (${t.keys.length})` : '')),
    h('div', { class: 'xlgrid' },
      h('fieldset', {}, h('legend', {}, 'Czcionka'),
        h('div', { class: 'xlrow' }, h('span', {}, 'Krój'), sel(FMT_FONTS.map(x => [x === 'Domyślna' ? '' : x, x]), f.ff || '', v => { f.ff = v || null; upd(); })),
        h('div', { class: 'xlrow' }, h('span', {}, 'Rozmiar'), sel([['', 'auto'], ...FMT_SIZES.map(x => [x, x])], f.fs || '', v => { f.fs = v ? +v : null; upd(); })),
        h('div', { class: 'xlrow' }, chk('Pogrubienie', 'b'), chk('Kursywa', 'i'), chk('Podkreślenie', 'u'), chk('Przekreślenie', 's')),
        colorRow('Kolor', 'fc', 'Automatyczny')),
      h('fieldset', {}, h('legend', {}, 'Wypełnienie'), colorRow('Tło', 'bg', 'Brak wypełnienia')),
      h('fieldset', {}, h('legend', {}, 'Wyrównanie'),
        h('div', { class: 'xlrow' }, h('span', {}, 'Poziomo'), sel([['', 'ogólne'], ['left', 'do lewej'], ['center', 'do środka'], ['right', 'do prawej']], f.al || '', v => { f.al = v || null; upd(); })),
        h('div', { class: 'xlrow' }, h('span', {}, 'Pionowo'), sel([['', 'ogólne'], ['top', 'do góry'], ['middle', 'do środka'], ['bottom', 'do dołu']], f.va || '', v => { f.va = v || null; upd(); })),
        h('div', { class: 'xlrow' }, chk('Zawijaj tekst', 'wr'))),
      h('fieldset', {}, h('legend', {}, 'Obramowanie (tej komórki)'),
        h('div', { class: 'xlrow' }, h('span', {}, 'Góra'), bdSide('t'), h('span', {}, 'Dół'), bdSide('b')),
        h('div', { class: 'xlrow' }, h('span', {}, 'Lewa'), bdSide('l'), h('span', {}, 'Prawa'), bdSide('r')),
        h('div', { class: 'xlrow' }, h('span', {}, 'Kolor linii'), fmtColorBtn(f.bdc || '#000000', c => { f.bdc = c || '#000000'; upd(); }, 'fc'))),
      h('fieldset', { class: 'wide' }, h('legend', {}, 'Notatka'), nt),
      h('fieldset', { class: 'wide' }, h('legend', {}, 'Podgląd'), prev)),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj'), h('button', { class: 'btn pri', onclick: () => {
      close();
      // zmieniamy tylko to, co zmieniono w oknie – reszta formatu każdej komórki zostaje (jak w Excelu przy wielu komórkach)
      const diff = {}; for (const k of new Set([...Object.keys(f), ...Object.keys(f0)])) if (JSON.stringify(f[k] ?? null) !== JSON.stringify(f0[k] ?? (k === 'bd' ? {} : null))) diff[k] = f[k];
      if (diff.bd && !Object.keys(diff.bd).length) diff.bd = null;
      if (!Object.keys(diff).length) return;
      fmtApply('formatuj komórki', o => { for (const k in diff) o[k] = diff[k] == null ? null : JSON.parse(JSON.stringify(diff[k])); if ('fs' in diff) { if (diff.fs) o.fsN = 1; else delete o.fsN; } /* 10.62: ręczny rozmiar */ return o; });
    } }, 'OK')));
  const ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') box.querySelector('.btn.pri').click(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  document.body.append(ov); upd(); setTimeout(() => box.querySelector('.btn.pri').focus(), 0);
}
/* wklej specjalnie */
async function xlClipText() { try { if (navigator.clipboard && navigator.clipboard.readText) { const t = await navigator.clipboard.readText(); if (t) return t; } } catch (e) { } if (G.clip && Date.now() - (G.clip.t || 0) < 120e3) return G.clip.tsv; toast('Przeglądarka nie dała dostępu do schowka – wklej zwykłym Ctrl+V', 'warn'); return ''; }
async function xlPasteSpecial(mode) {
  if (!mode) mode = await uiChoice('Wklej specjalnie – co wkleić?', [{ t: 'Anuluj', v: null }, { t: 'Tylko formaty', v: 'formats' }, { t: 'Tylko wartości', v: 'values' }, { t: 'Wszystko', v: 'all', pri: true }]);
  if (!mode) return;
  if (mode === 'formats') { if (!G.clip || !G.clip.fmt) { toast('Najpierw skopiuj komórki w programie (Ctrl+C)', 'warn'); return; } return pasteTSV(G.clip.tsv, 'formats'); }
  const t = await xlClipText(); if (!t) { toast('Schowek jest pusty', 'warn'); return; }
  pasteTSV(t, mode === 'values' ? 'values' : undefined);
}
/* autofiltr */
const XF = { on: false, f: {} }; // f: klucz kolumny → Set dozwolonych wartości
function xfToggle(force) {
  if (fmtSheetOn()) { ssFilterMenu(fmtSheetOn()); return; }
  XF.on = force != null ? force : !XF.on; if (!XF.on) XF.f = {};
  renderGrid(true); fmtSync(); toast(XF.on ? 'Autofiltr włączony – kliknij ⏷ w nagłówku kolumny' : 'Autofiltr wyłączony – pokazano wszystkie kursy');
}
function xfActive() { return XF.on && Object.keys(XF.f).length > 0; }
function xfFilterRows(out, p) {
  if (XF.pid !== p.id) { XF.f = {}; XF.pid = p.id; }
  if (!xfActive()) return out;
  const cols = (G.cols && G.cols.length ? G.cols : gridCols(p));
  const ks = Object.keys(XF.f).map(k => [k, cols.find(c => c.k === k)]).filter(x => x[1]);
  const xv = (row, k, col) => k === 'ob' ? row.ob.id : (cellText(row, col, p) || '');
  const okR = (row, r) => ks.every(([k, col]) => XF.f[k].has(xv({ ob: row.ob, r }, k, col)));
  const keep = out.filter(row => row.zw ? row.ob.rows.some(r => okR(row, r)) : (row.sum || okR(row, row.r)));
  const vis = new Set(keep.filter(r => !r.sum || r.zw).map(r => r.ob));
  const res = keep.filter(r => !r.sum || r.zw || vis.has(r.ob));
  let prev = null; for (const r of res) { r.first = r.ob !== prev; prev = r.ob; } res.forEach((r, i) => { r.last = !res[i + 1] || res[i + 1].ob !== r.ob; });
  G.xfInfo = `Filtr: ${res.filter(r => !r.sum).length} z ${out.filter(r => !r.sum).length} kursów`;
  return res;
}
function xfMenu(ci, anchor) {
  const col = G.cols[ci]; if (!col) return; const p = curPraca();
  const all = []; for (const ob of p.obiegi) for (const r of ob.rows) all.push({ ob, r });
  const vals = [...new Set(all.map(row => col.k === 'ob' ? row.ob.id : (cellText(row, col, p) || '')))].sort((a, b) => a.localeCompare(b, 'pl', { numeric: true }));
  const cur = XF.f[col.k]; const chosen = new Set(cur ? [...cur] : vals);
  $$('.fmtpal').forEach(x => x.remove());
  const pal = h('div', { class: 'fmtpal xlfilt' });
  const q = h('input', { class: 'inp', placeholder: 'Szukaj…' });
  const list = h('div', { class: 'xflist' });
  const paint = () => { list.innerHTML = ''; const nq = norm(q.value); for (const v of vals) { if (nq && !norm(v).includes(nq)) continue; list.append(h('label', {}, h('input', { type: 'checkbox', checked: chosen.has(v), onchange: e => { if (e.target.checked) chosen.add(v); else chosen.delete(v); } }), v === '' ? '(puste)' : v)); } };
  q.addEventListener('input', paint);
  const done = () => { pal.remove(); if (chosen.size === vals.length) delete XF.f[col.k]; else XF.f[col.k] = new Set(chosen); renderGrid(true); if (G.xfInfo && xfActive()) toast(G.xfInfo); };
  pal.append(h('div', { class: 'fph' }, 'Filtr: ' + (col.t || col.k)),
    h('div', { class: 'fpa' }, h('button', { class: 'btn sm', onclick: () => { vals.forEach(v => chosen.add(v)); paint(); } }, 'Zaznacz wszystko'), h('button', { class: 'btn sm', onclick: () => { chosen.clear(); paint(); } }, 'Odznacz')),
    q, list,
    h('div', { class: 'fpa' }, h('button', { class: 'btn sm', onclick: () => { delete XF.f[col.k]; pal.remove(); renderGrid(true); } }, 'Wyczyść filtr'), h('button', { class: 'btn sm pri', onclick: done }, 'OK')));
  paint(); document.body.append(pal);
  const r = anchor.getBoundingClientRect(); pal.style.left = Math.max(4, Math.min(innerWidth - pal.offsetWidth - 8, r.left)) + 'px'; pal.style.top = Math.min(innerHeight - pal.offsetHeight - 4, r.bottom + 2) + 'px';
  q.focus();
  setTimeout(() => document.addEventListener('mousedown', function off(e) { if (!pal.contains(e.target)) { pal.remove(); document.removeEventListener('mousedown', off); } }), 0);
}
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('.xfbtn'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); xfMenu(+b.dataset.ci, b); }, true);
/* menu nagłówka kolumny: ukryj / odkryj / szerokość / filtr */
document.addEventListener('contextmenu', e => {
  const th = e.target.closest && e.target.closest('#gridwrap thead th[data-hc]'); if (!th || S.view !== 'grid') return;
  e.preventDefault(); e.stopPropagation();
  const col = G.cols[+th.dataset.hc]; if (!col) return; const hid = S.settings.ukryte || [];
  const setHid = arr => { S.settings.ukryte = arr; G.fitW = {}; G._fitC = {}; save(); renderGrid(true); };
  if (typeof axhSelCol === 'function') axhSelCol(+th.dataset.hc); /* 10.76: jak Excel – prawy klik na nagłówku zaznacza kolumnę, menu kolumny z Excela (agXH.js) */
  showContext(e.clientX, e.clientY, [
    { hd: col.date ? 'Dzień ' + plDate(col.date) : 'Kolumna: ' + (col.t || col.k) },
    ...(typeof axhColTop === 'function' ? axhColTop() : []),
    { t: col.date ? 'Wstaw kolumnę z dniem (następny dzień)…' : 'Wstaw kolumnę z dniem…', k: 'Ctrl+Shift++', f: () => insertDayCol(col.date ? nextFreeDay(curPraca(), col.date) : null) },
    { t: col.date ? 'Usuń kolumnę ' + plDate(col.date).slice(0, 5) : 'Usuń kolumnę z dniem', k: 'Ctrl+-', f: () => deleteDayCols(col.date ? [col.date] : []), dis: !col.date },
    { t: 'Wyczyść zawartość', k: 'Del', f: xaClear },
    { sep: 1 },
    ...(typeof axhColSize === 'function' ? axhColSize() : [{ t: 'Szerokość automatyczna', f: () => { const W = S.settings.colW || {}; delete W[col.date ? 'date' : col.k]; S.settings.colW = W; G.fitW = {}; G._fitC = {}; save(); renderGrid(true); } }]),
    { sep: 1 },
    { t: XF.on ? 'Wyłącz autofiltr' : 'Włącz autofiltr', k: 'Ctrl+Shift+L', f: () => xfToggle() },
    { t: 'Filtruj tę kolumnę…', f: () => { if (!XF.on) xfToggle(true); setTimeout(() => { const b = document.querySelector(`.xfbtn[data-ci="${+th.dataset.hc}"]`); xfMenu(+th.dataset.hc, b || th); }, 50); } },
  ]);
}, true);
/* skróty: Ctrl+1, Shift+F2, Ctrl+Shift+L, Ctrl+Alt+V, Ctrl+Shift+V, Ctrl+Shift+7 (krawędź zewn.), Ctrl+Shift+_ (bez krawędzi), Ctrl+; / Ctrl+Shift+; */
document.addEventListener('keydown', e => {
  if (S == null || S.view !== 'grid') return;
  const inEd = typeof G !== 'undefined' && G.ed && e.target === G.ed.inp;
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && (e.key === ';' || e.code === 'Semicolon') && (inEd || (e.target.closest && e.target.closest('#gridwrap')))) {
    e.preventDefault(); e.stopPropagation();
    const txt = e.shiftKey ? plHM() : plDate(todayIso());
    if (inEd) { const i = G.ed.inp; const a = i.selectionStart, b = i.selectionEnd; i.value = i.value.slice(0, a) + txt + i.value.slice(b); i.setSelectionRange(a + txt.length, a + txt.length); i.dispatchEvent(new Event('input')); }
    else startEdit(txt);
    return;
  }
  if (e.target.closest && (e.target.closest('input,textarea,select') || !e.target.closest('#gridwrap, .gridwrap.ss'))) return;
  if ($('.uiov') || $('.modal-bg')) return;
  const go = f => { e.preventDefault(); e.stopImmediatePropagation(); f(); };
  if (ctrl && !e.altKey && !e.shiftKey && (e.key === '1' || e.code === 'Digit1')) return go(fmtDialog);
  if (e.key === 'F2' && e.shiftKey && !ctrl) return go(() => fmtNote());
  const onP = curTabKey().startsWith('p:'); // PALIWO / PK+PH mają własne wklejanie
  if (ctrl && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'l') return go(() => xfToggle()); /* 10.32: autofiltr w każdej zakładce (jak Excel) */
  if (onP && ctrl && e.altKey && e.key.toLowerCase() === 'v') return go(() => xlPasteSpecial());
  if (onP && ctrl && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'v') return go(() => xlPasteSpecial('values'));
  if (ctrl && e.shiftKey && (e.key === '&' || e.code === 'Digit7')) return go(() => fmtBorder('out'));
}, true);
