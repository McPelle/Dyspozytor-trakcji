/* ===== Łatka 10.22 – JEDEN NIEZAWODNY MECHANIZM DRUKU dla każdej zakładki-arkusza (PALIWO, PK+PH, Oznaczenia, Parametry, Zmiany EZT,
   Przekroczenia, Taśmy i każda nowa zakładka): wydruk z programu, PDF i Excel to TE SAME kartki A4 (ten sam obraz strony).
   Sytuacja i Liczniki mają swój (ten sam w działaniu) mechanizm. ===== */
const PG = { minRowMM: 3.4 };
function pgKind(k) { k = k || curTabKey(); if (/^[ylp]:/.test(k)) return ''; if (xtIs(k)) return 'xt'; const sh = SimpleSheet.active; return sh && sh.wrap && sh.wrap.isConnected ? 'gen' : ''; }
function pgName(k) { k = k || curTabKey(); if (xtIs(k)) return xtDocName(k[0]); const t = String(tabTitle(k) || 'Arkusz').replace(/<[^>]+>/g, ' ').replace(/[\\/*?:\[\]]/g, '.').replace(/\s+/g, ' ').trim(); return t || 'Arkusz'; }
/* kartka pozioma: te same zamiany co w Zmianach/Przekroczeniach */
function pgLand(html) { return html.replace('size:A4 portrait', 'size:A4 landscape').replace('#pg{width:196mm', '#pg{width:283mm').replace(/279\*MM/g, '192*MM').replace(/283\*MM/g, '196*MM').replace(/K=([\d.]+)/, (_, x) => 'K=' + (x * 278 / 191).toFixed(5)); }
/* zwykła zakładka-arkusz → kartki (html): szeroka tabela = poziomo; za dużo wierszy na czytelną kartkę = kolejne kartki z nagłówkiem */
function pgGenHtmls(k) {
  const sh = SimpleSheet.active; if (!sh || !sh.wrap || !sh.wrap.isConnected) return null; const tbl = sh.wrap.querySelector('table.grid'); if (!tbl) return null;
  const colW = [...tbl.querySelectorAll('colgroup col')].map(c => parseFloat(c.style.width) || 0); const totW = colW.reduce((a, b) => a + b, 0) || 1;
  const land = totW > 1400; const avail = land ? 170 : 255; /* mm na wiersze (bez tytułu i nagłówka) */
  const per = Math.max(8, Math.floor(avail / PG.minRowMM));
  const trs = [...tbl.querySelectorAll('tbody tr')].filter(tr => tr.style.display !== 'none' && tr.cells.length);
  const body = trs.filter(tr => !/^\s*[+＋]\s*$/.test(tr.textContent) && !tr.classList.contains('ssnew')); /* bez wiersza „+” (dodawanie) */
  const chunks = []; if (body.length <= per) chunks.push(body); else { const n = Math.ceil(body.length / per), sz = Math.ceil(body.length / n); for (let i = 0; i < body.length; i += sz) chunks.push(body.slice(i, i + sz)); }
  const title = esc(xlTitleOf(sh) || pgName(k)); const name = pgName(k); const out = [];
  chunks.forEach((ch, i) => { const keep = new Set(ch); const saved = trs.map(tr => tr.style.display); trs.forEach(tr => { if (!keep.has(tr)) tr.style.display = 'none'; });
    let html = null; try { html = ssPrintSnapshot(sh, title + (chunks.length > 1 ? ` <span style="font-size:.7em;color:#555">(kartka ${i + 1}/${chunks.length})</span>` : ''), name, ''); } finally { trs.forEach((tr, j) => { tr.style.display = saved[j]; }); }
    if (html) out.push(land ? pgLand(html) : html); });
  return out.length ? { land, htmls: out, name } : null;
}
/* kartki danej zakładki jako obrazy A4 (png = do Excela i do wydruku) */
async function pgPages(k, png) {
  k = k || curTabKey(); let land = false, htmls = [], name = pgName(k);
  if (xtIs(k)) { const x = k[0]; if (x === 't') { const pg = xtTasPages(xtTasRecs(), 6); land = pg.land; htmls = pg.pages; } else { const h1 = xtSnapHtml(x); if (h1) htmls = [h1]; land = !!XT[x].land; } }
  else { const g = pgGenHtmls(k); if (g) { land = g.land; htmls = g.htmls; } }
  const pages = []; for (let i = 0; i < htmls.length; i++) { const p = await pgImg(htmls[i], land, 2.2, png); p.html = htmls[i]; p.bm = htmls.length > 1 ? `${name} – kartka ${i + 1}` : name; pages.push(p); }
  return { land, pages, name };
}
async function pgImg(html, land, scale, png) {
  if (!png) return xtPageImg(html, land, scale);
  const W = land ? 1123 : 794, H = land ? 794 : 1123; const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = `position:fixed;left:-3000px;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none`; document.body.append(fr);
  try { const doc = fr.contentDocument; doc.open(); doc.write(html.replace('<body>', `<body style="padding:7mm;width:${land ? 297 : 210}mm;height:${land ? 210 : 297}mm;overflow:hidden">`)); doc.close();
    await new Promise(r => setTimeout(r, 60)); try { await doc.fonts.ready; } catch (e) { } if (!/fit\(\);one\(\);window\.addEventListener\('beforeprint'/.test(html)) try { fr.contentWindow.dispatchEvent(new Event('beforeprint')); } catch (e) { } /* 10.37: dopasowanie już zrobione przy wczytaniu – ten sam wynik, bez drugiego liczenia */
    for (const sc of doc.querySelectorAll('script')) sc.remove();
    const xml = new XMLSerializer().serializeToString(doc.documentElement);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xml}</foreignObject></svg>`); await img.decode();
    const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return { png: c.toDataURL('image/png'), w: c.width, h: c.height, land };
  } finally { fr.remove(); }
}
/* Excel: obok danych kartki A4 (obraz przypięty do komórek), obszar wydruku = tylko kartki, „dopasuj do strony” → cała kartka na każdej drukarce */
function xlPrintPages(wb, ws, imgs, land) {
  if (!imgs || !imgs.length) return false;
  const colL = n => { let t = ''; while (n > 0) { const m = (n - 1) % 26; t = String.fromCharCode(65 + m) + t; n = Math.floor((n - 1) / 26); } return t; };
  const NC = land ? 14 : 10, NR = land ? 28 : 40; const c0 = (ws.columnCount || 1) + 2, top0 = (ws.rowCount || 1) + 3;
  for (let c = c0; c < c0 + NC; c++) ws.getColumn(c).width = (79 - 5) / 7;
  if (Array.isArray(ws.rowBreaks)) ws.rowBreaks.length = 0; let last = top0;
  imgs.forEach((img, i) => { const top = top0 + i * NR; for (let r = top; r < top + NR; r++) ws.getRow(r).height = 21;
    const im = wb.addImage({ base64: img.png.split(',')[1], extension: 'png' });
    const aw = NC * 79, ah = NR * 28, k = Math.min((aw - 3) / (land ? 1123 : 794), (ah - 3) / (land ? 794 : 1123)); /* dokładnie proporcje kartki, minimalnie mniejszy niż obszar → nic nie ucięte */
    ws.addImage(im, { tl: { col: c0 - 1, row: top - 1 }, ext: { width: Math.floor((land ? 1123 : 794) * k), height: Math.floor((land ? 794 : 1123) * k) }, editAs: 'oneCell' });
    last = top + NR - 1; if (i < imgs.length - 1) ws.getRow(last).addPageBreak(); });
  const ps = { ...(ws.pageSetup || {}) }; delete ps.scale; delete ps.printTitlesRow; delete ps.printTitlesColumn; /* bez powtarzanych wierszy danych nad kartką */
  ws.pageSetup = { ...ps, paperSize: 9, orientation: land ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: imgs.length, horizontalCentered: true, verticalCentered: true,
    margins: { left: 0, right: 0, top: 0, bottom: 0, header: 0, footer: 0 }, printArea: `${colL(c0)}$${top0}:${colL(c0 + NC - 1)}$${last}` };
  ws.headerFooter = { oddHeader: '', oddFooter: '' };
  return true;
}
async function pgXlAdd(wb, ws, k) { try { const r = await pgPages(k, true); if (typeof kkSwap === 'function') { try { if (await kkSwap(wb, ws, r.pages.map(p => p.html), r.land)) return true; } catch (e) { } } return xlPrintPages(wb, ws, r.pages, r.land); } catch (e) { console.warn('pgXlAdd', e); return false; } }
/* wydruk z programu = te same obrazy kartek co PDF i Excel */
async function pgPrint(k) {
  k = k || curTabKey(); if (xtIs(k)) return xtPrint(k[0]);
  toast('Przygotowuję wydruk…', 'ok'); let r = null; try { r = await pgPages(k, true); } catch (e) { r = null; }
  if (!r || !r.pages.length) { toast('Nie udało się przygotować wydruku', 'warn'); return; }
  const W = r.land ? 297 : 210, H = r.land ? 210 : 297;
  const html = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(r.name)}</title><style>@page{size:A4 ${r.land ? 'landscape' : 'portrait'};margin:0}html,body{margin:0;padding:0}img{display:block;width:${W}mm;height:${H}mm;break-after:page;page-break-after:always}img:last-child{break-after:auto;page-break-after:auto}</style></head><body>${r.pages.map(p => `<img src="${p.png}">`).join('')}</body></html>`;
  PG._last = { pages: r.pages.length, land: r.land }; xtPrintFrame(html, r.land, r.name);
}
/* PDF = te same kartki, z zakładkami (spis) jak arkusze w Excelu */
async function pgPdf(k) {
  k = k || curTabKey(); let r = null; try { r = await pgPages(k, false); } catch (e) { r = null; }
  if (!r || !r.pages.length) { toast('Nie udało się utworzyć PDF', 'err'); return null; }
  const blob = pgPdfBlob(r.pages, r.name); PG._lastPdf = { pages: r.pages.length, land: r.land, size: blob.size };
  const ok = await saveBlob(dlName(r.name, 'pdf'), blob); if (ok) { toast(`Zapisano PDF (${r.pages.length} str. A4 ${r.land ? 'poziomo' : 'pionowo'})`, 'ok'); if (typeof logChange === 'function') logChange('PDF: ' + r.name); }
  return blob;
}
/* xtPdfBlob + spis (zakładki) w PDF – po jednej na kartkę */
function pgPdfBlob(pages, title) {
  const enc = new TextEncoder(); const parts = []; let len = 0; const off = [];
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { off[n] = len; put(`${n} 0 obj\n`); for (const b of [].concat(body)) put(b); put('\nendobj\n'); };
  const u16 = s => { let h = 'FEFF'; for (const ch of String(s)) { const c = ch.codePointAt(0); if (c > 0xffff) { const v = c - 0x10000; h += (0xd800 + (v >> 10)).toString(16).padStart(4, '0') + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, '0'); } else h += c.toString(16).padStart(4, '0'); } return '<' + h.toUpperCase() + '>'; };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const N = pages.length, kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' '); const olBase = 4 + N * 3, info = olBase + N;
  obj(1, `<< /Type /Catalog /Pages 2 0 R /Outlines 3 0 R /PageMode /UseOutlines >>`); obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
  obj(3, `<< /Type /Outlines /First ${olBase} 0 R /Last ${olBase + N - 1} 0 R /Count ${N} >>`);
  pages.forEach((p, i) => { const pn = 4 + i * 3, cn = pn + 1, im = pn + 2; const PW = p.land ? '841.89' : '595.28', PH = p.land ? '595.28' : '841.89'; const cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
    obj(pn, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${cn} 0 R >>`);
    obj(cn, [`<< /Length ${cs.length} >>\nstream\n`, cs, '\nendstream']);
    const hex = p.idx ? Array.from(p.pal, v => v.toString(16).padStart(2, '0')).join('') : '';
    obj(im, [p.idx ? `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace [/Indexed /DeviceRGB ${p.pal.length / 3 - 1} <${hex}>] /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 1 /BitsPerComponent 8 /Columns ${p.w} >> /Length ${p.bytes.length} >>\nstream\n`
      : `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`, p.bytes, '\nendstream']); });
  pages.forEach((p, i) => { const PH = p.land ? '595.28' : '841.89'; obj(olBase + i, `<< /Title ${u16(p.bm || title)} /Parent 3 0 R${i ? ` /Prev ${olBase + i - 1} 0 R` : ''}${i < N - 1 ? ` /Next ${olBase + i + 1} 0 R` : ''} /Dest [${4 + i * 3} 0 R /XYZ 0 ${PH} null] >>`); });
  const tt = plAscii(String(title || '')).replace(/[()\\]/g, '').replace(/[^\x20-\x7e]/g, '');
  obj(info, `<< /Title (${tt}) /Producer (Dyspozytor Trakcji PRS Gdynia) >>`);
  const xref = len; let x = `xref\n0 ${info + 1}\n0000000000 65535 f \n`; for (let n = 1; n <= info; n++) x += String(off[n]).padStart(10, '0') + ' 00000 n \n';
  put(x + `trailer\n<< /Size ${info + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
/* Ctrl+P, „Drukuj”, szybkie drukowanie – w zwykłej zakładce-arkuszu: te same kartki co PDF i Excel */
(function () { const o = printView; printView = function () { try { if (S.view === 'grid' && pgKind() === 'gen' && !(typeof XP !== 'undefined' && XP.all)) return pgPrint(); } catch (e) { } return o.apply(this, arguments); }; })();
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && String(e.key || '').toLowerCase() === 'p' && S.view === 'grid' && pgKind() === 'gen' && !document.querySelector('.uiov')) { e.preventDefault(); e.stopImmediatePropagation(); pgPrint(); } }, true);
/* XT (Zmiany, Przekroczenia, Taśmy): PDF ze spisem + Excel z kartkami */
xtPdfBlob = (function () { return function (pages, title) { const nm = title; pages.forEach((p, i) => { if (!p.bm) p.bm = pages.length > 1 ? `${nm} – kartka ${i + 1}` : nm; }); return pgPdfBlob(pages, title); }; })();
