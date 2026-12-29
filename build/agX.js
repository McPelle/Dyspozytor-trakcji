/* ===== Łatka 10.36 – EXCEL = KOPIA KARTKI 1:1 (każda zakładka, także przyszłe) =====
   Arkusz, który widać i drukuje się w Excelu, jest budowany komórka po komórce z TEJ SAMEJ kartki A4,
   co wydruk z programu i PDF: te same położenia, szerokości, wysokości, czcionki, kolory, ramki, plakietka daty.
   Dane do ponownego wczytania zostają w ukrytym arkuszu „_d …” (import działa jak dotąd). */
const KK = { tol: 3 };
async function kkLayout(html, land) {
  const W = land ? 1123 : 794, H = land ? 794 : 1123; const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = `position:fixed;left:-4000px;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none`; document.body.append(fr);
  try {
    const doc = fr.contentDocument; doc.open(); doc.write(html.replace('<body>', `<body style="padding:7mm;width:${land ? 297 : 210}mm;height:${land ? 210 : 297}mm;overflow:hidden">`)); doc.close();
    try { void doc.body.offsetHeight; for (let i = 0; i < 30 && doc.fonts && doc.fonts.status !== 'loaded'; i++) await new Promise(r => setTimeout(r, 20)); await doc.fonts.ready; } catch (e) { } /* 10.80: najpierw układ strony (żeby przeglądarka zaczęła ładować czcionki), potem czekamy aż się wczytają – inaczej dopasowanie liczyło się zastępczą czcionką i Excel miał inne rozmiary niż druk/PDF */ /* 10.45: bez stałego czekania 60 ms (kartka gotowa po zamknięciu dokumentu i czcionkach) – szybszy Excel, plik identyczny */ /* MECHANIZM 10.80 (Nie usuwać): ZAWSZE dopasowanie jak przed drukiem (po wczytaniu czcionek) – Excel bierze kartkę DOKŁADNIE taką jak druk i PDF (rozmiar i rodzaj czcionki w każdej komórce) */ try { fr.contentWindow.dispatchEvent(new Event('beforeprint')); } catch (e) { } /* Sytuacja/Liczniki: kartka już dopasowana przy wczytaniu – drugi raz to samo (sprawdzone), tylko wolniej */
    await new Promise(r => setTimeout(r, 0));
    const win = fr.contentWindow, gcs = el => win.getComputedStyle(el);
    const fontOf = cs => ({ name: xlFam(cs.fontFamily), size: Math.max(4, Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2), bold: +cs.fontWeight >= 600, italic: cs.fontStyle === 'italic', color: { argb: cssArgb(cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color && !/rgba?\(0, 0, 0, 0\)/.test(cs.webkitTextFillColor) ? cs.webkitTextFillColor : cs.color) || 'FF000000' }, strike: /line-through/.test(cs.textDecorationLine) || undefined, underline: /underline/.test(cs.textDecorationLine) || undefined });
    const side = (cs, s) => { const w = parseFloat(cs['border' + s + 'Width']) || 0; if (!w || cs['border' + s + 'Style'] === 'none' || cs['border' + s + 'Style'] === 'hidden') return null; const col = cssArgb(cs['border' + s + 'Color']); if (!col) return null; return { style: w >= 2.6 ? 'thick' : w >= 1.6 ? 'medium' : cs['border' + s + 'Style'] === 'dashed' ? 'dashed' : cs['border' + s + 'Style'] === 'dotted' ? 'dotted' : 'thin', color: { argb: col } }; };
    /* kreski rysowane cieniem (box-shadow inset, np. wiersze grup „ELEKTRYCZNE…”, „I RZUT – HALA”) → ramka Excela */
    const shadowB = (cs, B) => { const sh = cs.boxShadow; if (!sh || sh === 'none') return B; for (const part of sh.split(/,(?![^(]*\))/)) { if (!/inset/.test(part)) continue; const col = cssArgb(part); const nums = (part.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+px/g) || []).map(parseFloat); if (!col || nums.length < 2) continue; const [x, y] = nums; const w = Math.max(Math.abs(x), Math.abs(y)); const st = { style: w >= 2.6 ? 'thick' : w >= 1 ? 'medium' : 'thin', color: { argb: col } };
      if (y > 0) B.top = st; else if (y < 0) B.bottom = st; if (x > 0) B.left = st; else if (x < 0) B.right = st; } return B; };
    const bgOf = el => { for (let e = el; e && e !== doc.body; e = e.parentElement) { const b = cssArgb(gcs(e).backgroundColor); if (b) return b; if (/^(TD|TH)$/.test(e.tagName)) return null; } return null; };
    const R = (el, pad) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const pills = el => [...el.querySelectorAll('span,b,i,em,strong,div')].filter(s => { const cs = gcs(s); return cs.display !== 'none' && cssArgb(cs.backgroundColor) && s.getBoundingClientRect().width > 8 && s.textContent.trim(); });
    const runsOf = (root, skip) => { const out = []; const tw = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n; const rg = doc.createRange(); let lastTop = null, lastH = 0;
      const push = (text, font) => out.push({ text, font });
      while ((n = tw.nextNode())) { if (skip && skip.some(s => s === n || s.contains(n))) continue; if (n.nodeType === 1) { if (n.tagName === 'BR') { push('\n', null); lastTop = null; } continue; }
        const p = n.parentElement; const cs = gcs(p); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const f = fontOf(cs); const up = cs.textTransform === 'uppercase'; const v = n.nodeValue; let buf = '';
        /* szybko: cały tekst w jednej linii (i ta sama linia co poprzedni) → bez mierzenia każdej litery (spacje dalej mierzone) */
        rg.selectNodeContents(n); const R1 = rg.getClientRects(); const one = R1.length === 1 && R1[0].width > 0 && (lastTop == null || Math.abs(R1[0].top - lastTop) <= Math.max(2, Math.min(R1[0].height || lastH, lastH || R1[0].height) * 0.5));
        for (let k = 0; k < v.length; k++) { let ch = v[k]; if (/\s/.test(ch)) ch = ' '; let rs; if (one && ch !== ' ') rs = R1; else { rg.setStart(n, k); rg.setEnd(n, k + 1); rs = rg.getClientRects(); }
          if (!rs.length || !rs[0].width && ch === ' ') { if (ch === ' ' && buf && !/[ \n]$/.test(buf)) { /* zwinięta spacja */ } continue; }
          const tp = rs[0].top, hh = rs[0].height || lastH; /* nowa linia na kartce → „\n” w komórce (te same łamania co w programie) */
          if (lastTop != null && tp > lastTop + Math.max(2, Math.min(hh, lastH || hh) * 0.5)) { const all = out.map(x => x.text).join('') + buf; if (all.trim()) { buf = buf.replace(/ +$/, ''); if (!buf && out.length) out[out.length - 1].text = out[out.length - 1].text.replace(/ +$/, ''); buf += '\n'; } if (ch === ' ') { lastTop = tp; lastH = hh; continue; } }
          lastTop = tp; lastH = hh; if (ch === ' ' && /[ \n]$/.test(buf)) continue; buf += up ? ch.toUpperCase() : ch; }
        if (buf) push(buf, f); }
      const m = []; for (const x of out) { const L = m[m.length - 1]; if (L && (x.font == null || (L.font && JSON.stringify(L.font) === JSON.stringify(x.font)))) L.text += x.text; else m.push({ ...x, font: x.font || (L && L.font) || null }); }
      if (m.length) { m[0].text = m[0].text.replace(/^\s+/, ''); const z = m[m.length - 1]; z.text = z.text.replace(/\s+$/, ''); }
      return m.filter(x => x.text); };
    const regs = [];
    const add = (rc, el, runs, extra) => { if (rc.r - rc.l < 1 || rc.b - rc.t < 1 || rc.t >= H || rc.l >= W) return; rc.b = Math.min(rc.b, H); rc.r = Math.min(rc.r, W); regs.push({ ...rc, el, runs, ...extra }); };
    const alignH = cs => cs.textAlign === 'right' || cs.textAlign === 'end' ? 'right' : cs.textAlign === 'center' || cs.textAlign === '-webkit-center' ? 'center' : 'left';
    /* jeden element z tekstem (komórka tabeli, tytuł, stopka…): tło, ramka, wyrównanie, „plakietki” */
    const emit = (el, isCell) => { const cs = gcs(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const rc = R(el); if (rc.r - rc.l < 1 || rc.b - rc.t < 1) return;
      /* 10.44 MECHANIZM (19.12.2026, prośba użytkownika: hala I/II/III RZUT od lewej w Excelu jak w programie i PDF): gdy w komórce kartki tekst ma własne
         wyrównanie (div .x ze stylem text-align / justify-content – tak zapisuje je wydruk programu), Excel bierze TO wyrównanie, a nie wyrównanie całej komórki. Tylko wiersze hali (tr.hz) – reszta kartki bez zmian. */
      let ha = alignH(cs); if (isCell && el.closest && el.closest('tr.hz')) { const xi = [...el.children].find(c => c.classList && c.classList.contains('x')); if (xi && xi.style) { const ta = xi.style.textAlign, jc = xi.style.justifyContent;
          if (ta === 'left' || jc === 'flex-start' || jc === 'start' || jc === 'left') ha = 'left'; else if (ta === 'right' || jc === 'flex-end' || jc === 'end' || jc === 'right') ha = 'right'; else if (ta === 'center' || jc === 'center') ha = 'center'; } }
      const va = isCell ? (cs.verticalAlign === 'top' ? 'top' : cs.verticalAlign === 'bottom' ? 'bottom' : 'middle') : 'middle';
      const B = { top: side(cs, 'Top'), bottom: side(cs, 'Bottom'), left: side(cs, 'Left'), right: side(cs, 'Right') }; const bg = isCell ? bgOf(el) : cssArgb(cs.backgroundColor);
      shadowB(cs, B);
      const loose = !isCell && !bg && !B.top && !B.bottom && !B.left && !B.right;
      const P0 = pills(el); const P = P0.filter(p => !P0.some(q => q !== p && q.contains(p)));
      if (!P.length) { add(rc, el, runsOf(el), { bg, B, ha, va, loose }); return; }
      /* „plakietka” (np. data na czerwonym tle): tekst przed | plakietka | reszta – osobne komórki */
      const pr = P.map(p => ({ p, rc: R(p) })).sort((a, b) => a.rc.l - b.rc.l);
      add({ l: rc.l, t: rc.t, r: pr[0].rc.l, b: rc.b }, el, runsOf(el, P), { bg, B: { top: B.top, bottom: B.bottom, left: B.left }, ha: 'right', va });
      pr.forEach((q, i) => { const nx = i < pr.length - 1 ? pr[i + 1].rc.l : rc.r; const vt = Math.max(rc.t, q.rc.t), vb = Math.min(rc.b, q.rc.b);
        add({ l: q.rc.l, t: vt, r: q.rc.r, b: vb }, q.p, runsOf(q.p), { bg: cssArgb(gcs(q.p).backgroundColor), B: {}, ha: 'center', va: 'middle', pill: 1, host: rc });
        /* nad i pod plakietką – tło i ramka paska (bez białych przerw) */
        if (vt - rc.t >= 1) add({ l: q.rc.l, t: rc.t, r: q.rc.r, b: vt }, el, [], { bg, B: { top: B.top }, ha: 'left', va });
        if (rc.b - vb >= 1) add({ l: q.rc.l, t: vb, r: q.rc.r, b: rc.b }, el, [], { bg, B: { bottom: B.bottom }, ha: 'left', va });
        add({ l: q.rc.r, t: rc.t, r: nx, b: rc.b }, el, [], { bg, B: { top: B.top, bottom: B.bottom, right: i === pr.length - 1 ? B.right : null }, ha: 'left', va }); }); };
    for (const cell of doc.querySelectorAll('td,th')) emit(cell, true);
    /* tekst poza tabelami (tytuł, „Wydruk: …” na dole kartki) */
    for (const el of doc.body.querySelectorAll('*')) { if (el.closest('td,th') || /^(TABLE|TBODY|THEAD|TR|COL|COLGROUP|STYLE|SCRIPT|svg|IMG)$/i.test(el.tagName)) continue; if (el.parentElement && el.parentElement !== doc.body && el.parentElement.closest('h1,h2,h3,p,.foot')) continue;
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()); if (!own || el.querySelector('table')) continue; emit(el, false); }
    /* ramki-pudełka (np. granatowa ramka kartki, ramka tytułu) */
    const boxes = []; for (const el of doc.body.querySelectorAll('div,table,section')) { const cs = gcs(el); const B = { top: side(cs, 'Top'), bottom: side(cs, 'Bottom'), left: side(cs, 'Left'), right: side(cs, 'Right') }; if (!B.top && !B.bottom && !B.left && !B.right) continue; if (el.tagName === 'TABLE' && cs.borderCollapse === 'collapse') { /* tabela – ramka zewnętrzna */ }
      const rc = R(el); if (rc.r - rc.l < 20 || rc.b - rc.t < 10) continue; boxes.push({ ...rc, B, bg: cssArgb(cs.backgroundColor) }); }
    /* zaokrąglone rogi (ramka kartki, pasek tytułu, plakietka daty) – Excel ich nie ma w komórkach → nakładka-obraz w tym samym miejscu */
    const rounds = []; for (const el of doc.body.querySelectorAll('*')) { const cs = gcs(el); if (cs.display === 'none') continue; const rad = parseFloat(cs.borderTopLeftRadius) || 0; if (rad < 1) continue;
      const hasB = (parseFloat(cs.borderTopWidth) || 0) > 0 && cssArgb(cs.borderTopColor); const hasBg = cssArgb(cs.backgroundColor); if (!hasB && !hasBg) continue; const rc = R(el); if (rc.r - rc.l < 4 || rc.b - rc.t < 4) continue;
      rounds.push({ ...rc, rad, bw: hasB ? parseFloat(cs.borderTopWidth) : 0, bc: hasB ? cs.borderTopColor : null, el }); }
    const big = r => (r.b - r.t) > 90; const out = []; for (const r of rounds) { if (big(r)) { out.push({ ...r, kind: 'stroke' }); continue; } if (rounds.some(q => q !== r && !big(q) && q.el.contains(r.el))) continue; out.push({ ...r, kind: 'crop' }); }
    for (const b of boxes) b.round = out.some(r => r.kind === 'stroke' && Math.abs(r.l - b.l) < 2 && Math.abs(r.t - b.t) < 2);
    /* kartka już dopasowana (skrypt A4 policzony) – obrazek zaokrągleń robimy z niej, bez ponownego liczenia */
    let frozen = null; try { const bi = html.indexOf('<body>'); if (bi > 0 && out.some(r => r.kind === 'crop')) frozen = (html.slice(0, bi) + '<body>' + doc.body.innerHTML + '</body></html>').replace(/<script\b[\s\S]*?<\/script>/gi, ''); } catch (e) { frozen = null; }
    return { W, H, regs, boxes, rounds: out.map(({ el, ...r }) => r), frozen };
  } finally { fr.remove(); }
}
/* krawędzie → siatka kolumn/wierszy Excela */
let KK_M = { x: [0, 0], y: [0, 0] }; const KK_CW = 0.942; /* 10.58: 7 / 7,43 px – cyfra Calibri 11 na ekranie vs na drukarce */
function kkSnap(vals, tol) { const s = [...vals].sort((a, b) => a - b); const out = []; for (const v of s) { if (out.length && v - out[out.length - 1] <= tol) continue; out.push(v); } return out; }
function kkIdx(edges, v) { let bi = 0, bd = Infinity; for (let i = 0; i < edges.length; i++) { const d = Math.abs(edges[i] - v); if (d < bd) { bd = d; bi = i; } } return bi; }
async function kkBuildSheet(ws, htmls, land, wb) {
  const pages = []; for (const h of htmls) { if (!h) continue; try { { const L = await kkLayout(h, land); L.html = L.frozen || h; pages.push(L); } } catch (e) { console.warn('kkLayout', e); } }
  if (!pages.length) return false;
  const W = pages[0].W, H = pages[0].H, tol = KK.tol;
  /* wspólne kolumny dla wszystkich kartek (te same szerokości na każdej) */
  const xs = new Set([0, W]); for (const p of pages) { for (const g of p.regs) { if (g.loose) continue; xs.add(Math.round(g.l)); xs.add(Math.round(g.r)); } for (const b of p.boxes) { xs.add(Math.round(b.l)); xs.add(Math.round(b.r)); } }
  const X = kkSnap(xs, tol); X[0] = 0; X[X.length - 1] = W;
  for (let c = 1; c < X.length; c++) { const px = (X[c] - X[c - 1]) * KK_CW; /* 10.58: Excel przy druku liczy kolumny czcionką drukarki (~6% szersze niż na ekranie) → kartka wychodziła mniejsza niż PDF; kolumny węższe o tyle samo = wydruk 1:1 z PDF */ ws.getColumn(c).width = px < 12 ? Math.max(0.05, Math.round(px / 12 * 1000) / 1000) : Math.round(px / 7 * 1000) / 1000; } /* Excel: kolumna < 1 znaku = 12 px na jednostkę, szersza = 7 px (Calibri 11) */ /* szerokość zapisana w pliku × 7 = piksele (Calibri 11) */
  const NC = X.length - 1; let row0 = 0; const breaks = [];
  /* 10.58 MECHANIZM (21.12.2026, dyspozytor – zdjęcie 3 wydruków): biały brzeg kartki (7 mm) był w komórkach, a Excel przy marginesach 0 i tak
     drukuje w obszarze drukarki (~96%) → kartka z Excela mniejsza niż z programu. Teraz brzeg = marginesy strony Excela (7 mm jak w programie),
     kolumna/wiersz brzegowy prawie zerowy → ramka drukuje się w tym samym miejscu i rozmiarze co z programu. */
  const PAD = 27, mx = [NC > 2 && X[1] <= PAD ? 1 : 0, NC > 2 && W - X[NC - 1] <= PAD ? 1 : 0]; let my = [0, 0];
  if (mx[0]) ws.getColumn(1).width = 0.05; if (mx[1]) ws.getColumn(NC).width = 0.05;
  for (const p of pages) {
    const ys = new Set([0, H]); for (const g of p.regs) { ys.add(Math.round(g.t)); ys.add(Math.round(g.b)); } for (const b of p.boxes) { ys.add(Math.round(b.t)); ys.add(Math.round(b.b)); }
    const Y = kkSnap(ys, 2); Y[0] = 0; Y[Y.length - 1] = H;
    for (let r = 1; r < Y.length; r++) { const row = ws.getRow(row0 + r); row.height = Math.max(0.75, Math.round((Y[r] - Y[r - 1]) * 0.75 * 100) / 100); }
    const NR = Y.length - 1; const used = new Set();
    const ym = [NR > 2 && Y[1] <= PAD ? 1 : 0, NR > 2 && H - Y[NR - 1] <= PAD ? 1 : 0]; if (row0 === 0) my = ym; if (ym[0]) ws.getRow(row0 + 1).height = 0.75; if (ym[1]) ws.getRow(row0 + NR).height = 0.75; KK_M = { x: mx, y: ym };
    const order = p.regs.slice().sort((a, b) => (a.pill ? 1 : 0) - (b.pill ? 1 : 0));
    for (const g of order) {
      let c1 = kkIdx(X, g.l) + 1, c2 = kkIdx(X, g.r), r1 = kkIdx(Y, g.t) + 1, r2 = kkIdx(Y, g.b);
      if (g.loose) { c1 = Math.max(1, Math.min(NC, c1)); c2 = Math.max(c1, Math.min(NC, c2)); }
      if (c2 < c1 || r2 < r1) continue; let clash = false; for (let r = r1; r <= r2 && !clash; r++) for (let c = c1; c <= c2; c++) if (used.has(r + ':' + c)) { clash = true; break; }
      if (clash) { if (g.loose) continue; /* nakładanie – zostaje pierwsza */ continue; }
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) used.add(r + ':' + c);
      const R1 = row0 + r1, R2 = row0 + r2; if (R2 > R1 || c2 > c1) { try { ws.mergeCells(R1, c1, R2, c2); } catch (e) { } }
      const cell = ws.getCell(R1, c1); const runs = g.runs || [];
      if (runs.length) { /* zapas: tekst w kilku liniach musi zmieścić się w wysokości komórki (Excel ma większy odstęp między liniami) */
        let hpt = 0; for (let r = R1; r <= R2; r++) hpt += ws.getRow(r).height || 15; const nl = runs.map(x => x.text).join('').split('\n').length; const mx = Math.max(...runs.map(x => (x.font && x.font.size) || 11));
        /* MECHANIZM 10.80 (Nie usuwać): czcionka w Excelu = DOKŁADNIE ta ustawiona w programie (jak druk/PDF) – nigdy jej nie zmniejszamy.
           Gdy kilka linii nie mieści się w wysokości (Excel ma większy odstęp linii), podnosimy minimalnie ostatni wiersz komórki;
           strona dalej ma tyle samo kartek (fitToHeight), więc całość zostaje 1:1. Wcześniej czcionka spadała nawet do 60% – błąd z wydruku 28.12. */
        const need = nl > 1 ? nl * mx * 1.2 + 1 : 0; if (need > hpt) { const rr = ws.getRow(R2); rr.height = Math.round(((rr.height || 15) + need - hpt) * 100) / 100; } const fz = f => f;
        const f0 = fz(runs[0].font || { name: 'Calibri', size: 11 }); cell.value = runs.length === 1 ? runs[0].text : { richText: runs.map(x => ({ text: x.text, font: fz(x.font) || f0 })) }; cell.font = f0; }
      const multi = runs.some(x => /\n/.test(x.text)); /* łamania linii jak na kartce; jedna linia – nigdy nie łamana (najwyżej lekko zmniejszona) */
      cell.alignment = { horizontal: g.ha || 'left', vertical: g.va === 'top' ? 'top' : g.va === 'bottom' ? 'bottom' : 'middle', wrapText: multi || undefined, shrinkToFit: !multi || undefined, indent: 0 };
      const fill = g.bg ? { type: 'pattern', pattern: 'solid', fgColor: { argb: g.bg } } : null;
      for (let r = R1; r <= R2; r++) for (let c = c1; c <= c2; c++) { const x = ws.getCell(r, c); if (fill) x.fill = fill; const b = { ...(x.border || {}) };
        if (r === R1 && g.B.top) b.top = g.B.top; if (r === R2 && g.B.bottom) b.bottom = g.B.bottom; if (c === c1 && g.B.left) b.left = g.B.left; if (c === c2 && g.B.right) b.right = g.B.right; x.border = b; }
    }
    /* pudełka: ramka po obwodzie + tło pustych komórek wewnątrz */
    for (const bx of p.boxes) { if (bx.round) continue; const c1 = kkIdx(X, bx.l) + 1, c2 = kkIdx(X, bx.r), r1 = row0 + kkIdx(Y, bx.t) + 1, r2 = row0 + kkIdx(Y, bx.b); if (c2 < c1 || r2 < r1) continue;
      const setB = (r, c, k, v) => { if (r < 1 || c < 1 || c > NC) return; const x = ws.getCell(r, c); x.border = { ...(x.border || {}), [k]: v }; };
      if (bx.bg) for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const x = ws.getCell(r, c); if (!x.fill) x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bx.bg } }; }
      /* ramka pudełka wygrywa i jest wpisana po obu stronach krawędzi – jednakowa z każdej strony */
      for (let c = c1; c <= c2; c++) { if (bx.B.top) { setB(r1, c, 'top', bx.B.top); if (r1 > row0 + 1) setB(r1 - 1, c, 'bottom', bx.B.top); } if (bx.B.bottom) { setB(r2, c, 'bottom', bx.B.bottom); setB(r2 + 1, c, 'top', bx.B.bottom); } }
      for (let r = r1; r <= r2; r++) { if (bx.B.left) { setB(r, c1, 'left', bx.B.left); setB(r, c1 - 1, 'right', bx.B.left); } if (bx.B.right) { setB(r, c2, 'right', bx.B.right); setB(r, c2 + 1, 'left', bx.B.right); } } }
    try { await kkRounds(wb, ws, p, X, Y, row0, land); } catch (e) { console.warn('kkRounds', e); }
    row0 += NR; breaks.push(row0);
  }
  breaks.slice(0, -1).forEach(r => { try { ws.getRow(r).addPageBreak(); } catch (e) { } });
  const colL = n => { let t = ''; while (n > 0) { const m = (n - 1) % 26; t = String.fromCharCode(65 + m) + t; n = Math.floor((n - 1) / 26); } return t; };
  ws.pageSetup = { paperSize: 9, orientation: land ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: pages.length, horizontalCentered: true, verticalCentered: true,
    margins: { left: mx[0] ? X[1] / 96 : 0, right: mx[1] ? (W - X[NC - 1]) / 96 : 0, top: my[0] ? 7 / 25.4 : 0, bottom: my[1] ? 7 / 25.4 : 0, header: 0, footer: 0 }, printArea: `A1:${colL(NC)}${row0}` };
  ws.headerFooter = { oddHeader: '', oddFooter: '' }; ws.views = [{ showGridLines: false, zoomScale: 100 }]; ws.__xr = { pages: pages.length, cols: NC, rows: row0 };
  return true;
}
/* podmiana: widoczny arkusz = kopia kartki, dane → ukryty „_d …” zaraz za nim */
async function kkSwap(wb, ws, htmls, land) {
  if (!ws || !htmls || !htmls.filter(Boolean).length) return false;
  const name = ws.name; const tmp = wb.addWorksheet(('~' + name).slice(0, 31) + '_' + ws.id);
  let ok = false; try { ok = await kkBuildSheet(tmp, htmls, land, wb); } catch (e) { console.warn('kkBuildSheet', e); ok = false; }
  if (!ok) { wb.removeWorksheet(tmp.id); return false; }
  let dn = ('_d ' + name).slice(0, 31); while (wb.getWorksheet(dn)) dn = dn.slice(0, 30) + '_';
  ws.name = dn; ws.state = 'hidden'; tmp.name = name; try { tmp.properties.tabColor = ws.properties.tabColor; } catch (e) { }
  const o = ws.orderNo; ws.orderNo = tmp.orderNo; tmp.orderNo = o; tmp.__xrData = dn; return tmp;
}
/* import: gdy jest ukryty „_d X”, czytamy go zamiast widocznej kopii kartki X */
function kkIsCopy(wb, ws) { return !!(ws && !/^_d /.test(ws.name) && wb.getWorksheet(('_d ' + ws.name).slice(0, 31))); }

/* nakładki: obraz wycięty z tej samej kartki (mały element) albo sama zaokrąglona ramka (duży) */
async function kkRounds(wb, ws, p, X, Y, row0, land) {
  if (!wb || !p.rounds || !p.rounds.length) return;
  const SC = 2; let page = null;
  if (p.rounds.some(r => r.kind === 'crop')) { const pj = land && typeof pgImg === 'function' ? await pgImg(p.html, true, SC, true) : await a4PageJpeg(p.html, SC, true); if (pj && pj.png) { page = new Image(); page.src = pj.png; await page.decode(); } }
  const at = (E, v, k = 1) => { const M = E === X ? KK_M.x : KK_M.y; if (M[0] && v < E[1]) v = E[1]; if (M[1] && v > E[E.length - 2]) v = E[E.length - 2]; /* 10.58: marginesy kartki są marginesami strony Excela (kolumna/wiersz brzegowy prawie zerowy) */ let i = 0; while (i < E.length - 2 && E[i + 1] <= v) i++; return [i, Math.max(0, Math.round((v - E[i]) * 9525 * k))]; };
  /* 10.57 MECHANIZM (21.12.2026): najpierw wycinki (pasek tytułu, plakietka daty), na końcu ramka kartki – ramka zawsze NA WIERZCHU, wycinek nie zasłania jej kreski (prawy górny róg przy tytule). */
  for (const r of p.rounds.filter(q => q.kind === 'crop').concat(p.rounds.filter(q => q.kind !== 'crop'))) { const pad = r.kind === 'crop' ? 4 : 0; /* zapas = tolerancja siatki – bez resztek kresek komórek przy zaokrągleniu */ const l = Math.max(0, r.l - pad), t = Math.max(0, r.t - pad), w = Math.min(p.W, r.r + pad) - l, h = Math.min(p.H, r.b + pad) - t; if (w < 2 || h < 2) continue;
    const cv = document.createElement('canvas'); cv.width = Math.round(w * SC); cv.height = Math.round(h * SC); const cx = cv.getContext('2d');
    if (r.kind === 'crop') { if (!page) continue; cx.drawImage(page, l * SC, t * SC, w * SC, h * SC, 0, 0, cv.width, cv.height); }
    else { const bw = Math.max(1, r.bw) * SC; cx.strokeStyle = r.bc || '#1d2b3e'; cx.lineWidth = bw; cx.beginPath(); const x0 = bw / 2, y0 = bw / 2, ww = cv.width - bw, hh = cv.height - bw, rr = Math.min(r.rad * SC, ww / 2, hh / 2);
      if (cx.roundRect) cx.roundRect(x0, y0, ww, hh, rr); else { cx.moveTo(x0 + rr, y0); cx.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, rr); cx.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, rr); cx.arcTo(x0, y0 + hh, x0, y0, rr); cx.arcTo(x0, y0, x0 + ww, y0, rr); cx.closePath(); } cx.stroke(); }
    /* MECHANIZM 10.81 (dyspozytor 28.12.2026, zdjęcie IMG_8280 – „Picture 2”, Nie usuwać): ramka kartki NIE jest jednym obrazem na całej tabeli (Excel łapał obraz zamiast kratki
       i nie dało się edytować). Ta sama ramka (ten sam wygląd, zaokrąglone rogi) = 4 wąskie paski tylko na brzegu – środek tabeli wolny, każda kratka klikalna i edytowalna. */
    /* 10.81: pasek tytułu / plakietka daty – zostają tylko 4 małe zaokrąglone rogi (obraz), reszta to same kratki (kolor, ramka, tekst) – do edycji */
    if (r.kind === 'crop' && AXN.cropCorners) { const C = Math.ceil((r.rad || 0) + pad + 2); if (w > 2 * C + 4 && h > 2 * C + 4) {
      for (const [sx, sy] of [[0, 0], [w - C, 0], [0, h - C], [w - C, h - C]]) { const c2 = document.createElement('canvas'); c2.width = Math.round(C * SC); c2.height = Math.round(C * SC); c2.getContext('2d').drawImage(cv, sx * SC, sy * SC, C * SC, C * SC, 0, 0, c2.width, c2.height);
        const id2 = wb.addImage({ base64: c2.toDataURL('image/png').split(',')[1], extension: 'png' });
        const [a0, ao] = at(X, l + sx, KK_CW), [b0, bo] = at(Y, t + sy), [a1, ao1] = at(X, l + sx + C, KK_CW), [b1, bo1] = at(Y, t + sy + C);
        ws.addImage(id2, { tl: { nativeCol: a0, nativeColOff: ao, nativeRow: row0 + b0, nativeRowOff: bo }, br: { nativeCol: a1, nativeColOff: ao1, nativeRow: row0 + b1, nativeRowOff: bo1 }, editAs: 'twoCell' }); }
      continue; } }
    if (r.kind !== 'crop') { const T = Math.ceil(Math.max(r.rad || 0, r.bw || 1) + 3); if (w > 2 * T + 4 && h > 2 * T + 4) {
      const strips = [[0, 0, w, T], [0, h - T, w, T], [0, T, T, h - 2 * T], [w - T, T, T, h - 2 * T]];
      for (const [sx, sy, sw, sh] of strips) { const c2 = document.createElement('canvas'); c2.width = Math.max(1, Math.round(sw * SC)); c2.height = Math.max(1, Math.round(sh * SC)); c2.getContext('2d').drawImage(cv, sx * SC, sy * SC, sw * SC, sh * SC, 0, 0, c2.width, c2.height);
        const id2 = wb.addImage({ base64: c2.toDataURL('image/png').split(',')[1], extension: 'png' });
        const [a0, ao] = at(X, l + sx, KK_CW), [b0, bo] = at(Y, t + sy), [a1, ao1] = at(X, l + sx + sw, KK_CW), [b1, bo1] = at(Y, t + sy + sh);
        ws.addImage(id2, { tl: { nativeCol: a0, nativeColOff: ao, nativeRow: row0 + b0, nativeRowOff: bo }, br: { nativeCol: a1, nativeColOff: ao1, nativeRow: row0 + b1, nativeRowOff: bo1 }, editAs: 'twoCell' }); }
      continue; } }
    const id = wb.addImage({ base64: cv.toDataURL('image/png').split(',')[1], extension: 'png' });
    const [c0, co] = at(X, l, KK_CW), [ri, ro] = at(Y, t), [c1, co1] = at(X, l + w, KK_CW), [ri1, ro1] = at(Y, t + h);
    /* 10.57 MECHANIZM (21.12.2026, dyspozytor – zdjęcie z Excela): ramka/plakietka przypięta do komórek DWOMA rogami (twoCell), a nie stałym rozmiarem w pikselach –
       w każdym Excelu (inna czcionka domyślna, skala ekranu 125%, LibreOffice) ramka kartki rozciąga się razem z kolumnami i cała tabela jest W ŚRODKU ramki. Nie wracać do ext/oneCell. */
    ws.addImage(id, { tl: { nativeCol: c0, nativeColOff: co, nativeRow: row0 + ri, nativeRowOff: ro }, br: { nativeCol: c1, nativeColOff: co1, nativeRow: row0 + ri1, nativeRowOff: ro1 }, editAs: 'twoCell' }); }
}
