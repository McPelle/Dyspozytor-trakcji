/* MECHANIZM 10.81 „EXCEL DO EDYCJI, ZNAK WODNY ZOSTAJE” (dyspozytor 28.12.2026, zdjęcie IMG_8280 – „Picture 2”, Nie usuwać):
   herb (znak wodny) w każdym pliku Excel z programu NIE leży już na kratkach jako obraz (Excel łapał obraz i nie dało się edytować tabeli),
   tylko w NAGŁÓWKU STRONY – tak jak prawdziwy znak wodny w Excelu: widać go w Układzie strony i na wydruku, nie da się go kliknąć, każda kratka edytowalna.
   Obraz herbu i wszystkie dane bez zmian. Plik .xlsx dopisywany po zapisie (bez dodatkowych bibliotek). */
const AXN = { on: true, cropCorners: false }; /* rogi-tylko psuły wygląd paska tytułu (ramka) – wycinek tytułu/daty zostaje cały (tylko nagłówek kartki, nie dane) */
async function axnInflate(u8) { const ds = new DecompressionStream('deflate-raw'); const s = new Blob([u8]).stream().pipeThrough(ds); return new Uint8Array(await new Response(s).arrayBuffer()); }
function axnCrc(u8) { let c, crc = 0xFFFFFFFF; const T = axnCrc.T || (axnCrc.T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })()); for (let i = 0; i < u8.length; i++) crc = T[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0; }
async function axnUnzip(buf) { const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = new Map(), td = new TextDecoder();
  for (let i = 0; i < n; i++) { const m = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), fl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true); const name = td.decode(u8.subarray(p + 46, p + 46 + fl));
    const lfl = dv.getUint16(lo + 26, true), lxl = dv.getUint16(lo + 28, true); const d = u8.subarray(lo + 30 + lfl + lxl, lo + 30 + lfl + lxl + cs); out.set(name, m === 0 ? d.slice() : await axnInflate(d)); p += 46 + fl + xl + cl; }
  return out; }
function axnZip(files) { const te = new TextEncoder(); const parts = [], cen = []; let off = 0;
  for (const [name, data] of files) { const nb = te.encode(name), crc = axnCrc(data); const h = new Uint8Array(30 + nb.length), hv = new DataView(h.buffer); hv.setUint32(0, 0x04034b50, true); hv.setUint16(4, 20, true); hv.setUint16(6, 0x0800, true); hv.setUint32(14, crc, true); hv.setUint32(18, data.length, true); hv.setUint32(22, data.length, true); hv.setUint16(26, nb.length, true); h.set(nb, 30);
    const c = new Uint8Array(46 + nb.length), cv = new DataView(c.buffer); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true); c.set(nb, 46);
    parts.push(h, data); cen.push(c); off += h.length + data.length; }
  const cs = cen.reduce((a, b) => a + b.length, 0); const e = new Uint8Array(22), ev = new DataView(e.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.size, true); ev.setUint16(10, files.size, true); ev.setUint32(12, cs, true); ev.setUint32(16, off, true);
  return new Blob([...parts, ...cen, e]).arrayBuffer(); }
/* wpisanie herbu do nagłówka strony wskazanych arkuszy */
async function axnApply(buf, W) { const F = await axnUnzip(buf); const td = new TextDecoder(), te = new TextEncoder(); const S8 = k => td.decode(F.get(k)), P8 = (k, s) => F.set(k, te.encode(s));
  const wbx = S8('xl/workbook.xml'), wbr = S8('xl/_rels/workbook.xml.rels'); const png = Uint8Array.from(atob(W.b64), c => c.charCodeAt(0)); let n = 0;
  for (const SE of W.sheets) { const nm = SE.name; const esc = String(nm).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
    const m = new RegExp('<sheet [^>]*name="' + esc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*r:id="([^"]+)"').exec(wbx) || new RegExp('<sheet [^>]*r:id="([^"]+)"[^>]*name="' + esc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"').exec(wbx); if (!m) continue;
    const t = new RegExp('Id="' + m[1] + '"[^>]*Target="([^"]+)"').exec(wbr) || new RegExp('Target="([^"]+)"[^>]*Id="' + m[1] + '"').exec(wbr); if (!t) continue;
    const sp = 'xl/' + t[1].replace(/^\/?xl\//, ''), base = sp.split('/').pop(), relp = 'xl/worksheets/_rels/' + base + '.rels'; if (!F.has(sp)) continue; n++;
    const img = `xl/media/axnwm${n}.png`, vml = `xl/drawings/axnwm${n}.vml`; F.set(img, png);
    P8(`xl/drawings/_rels/axnwm${n}.vml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/axnwm${n}.png"/></Relationships>`);
    P8(vml, `<xml xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><o:shapelayout v:ext="edit"><o:idmap v:ext="edit" data="${100 + n}"/></o:shapelayout><v:shapetype id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m@4@5l@4@11@9@11@9@5xe" filled="f" stroked="f"><v:stroke joinstyle="miter"/><v:formulas><v:f eqn="if lineDrawn pixelLineWidth 0"/><v:f eqn="sum @0 1 0"/><v:f eqn="sum 0 0 @1"/><v:f eqn="prod @2 1 2"/><v:f eqn="prod @3 21600 pixelWidth"/><v:f eqn="prod @3 21600 pixelHeight"/><v:f eqn="sum @0 0 1"/><v:f eqn="prod @6 1 2"/><v:f eqn="prod @7 21600 pixelWidth"/><v:f eqn="sum @8 21600 0"/><v:f eqn="prod @7 21600 pixelHeight"/><v:f eqn="sum @10 21600 0"/></v:formulas><v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/><o:lock v:ext="edit" aspectratio="t"/></v:shapetype><v:shape id="CH" o:spid="_x0000_s${(100 + n) * 1024 + 1}" type="#_x0000_t75" style="position:absolute;margin-left:0;margin-top:0;width:${SE.wpt}pt;height:${SE.hpt}pt;z-index:1"><v:imagedata o:relid="rId1" o:title="herb"/><o:lock v:ext="edit" rotation="t"/></v:shape></xml>`);
    let rels = F.has(relp) ? S8(relp) : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
    const rid = 'rIdAxnWm' + n; rels = rels.replace('</Relationships>', `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/vmlDrawing" Target="../drawings/axnwm${n}.vml"/></Relationships>`); P8(relp, rels);
    let x = S8(sp); const hdr = '&amp;C' + '&#10;'.repeat(SE.nl) + '&amp;G';
    if (/<headerFooter[^>]*\/>/.test(x)) x = x.replace(/<headerFooter[^>]*\/>/, `<headerFooter><oddHeader>${hdr}</oddHeader></headerFooter>`);
    else if (/<headerFooter[^>]*>/.test(x)) { x = x.replace(/<oddHeader>[\s\S]*?<\/oddHeader>/, ''); x = x.replace(/(<headerFooter[^>]*>)/, `$1<oddHeader>${hdr}</oddHeader>`); }
    else { const after = /<\/pageSetup>|<pageSetup[^>]*\/>|<pageMargins[^>]*\/>/g; let last = null, mm; while ((mm = after.exec(x))) last = mm; const at = last ? last.index + last[0].length : x.indexOf('</worksheet>'); x = x.slice(0, at) + `<headerFooter><oddHeader>${hdr}</oddHeader></headerFooter>` + x.slice(at); }
    if (!/xmlns:r=/.test(x.slice(0, 600))) x = x.replace('<worksheet ', '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ');
    const tag = `<legacyDrawingHF r:id="${rid}"/>`; const nx = /<(picture|oleObjects|controls|webPublishItems|tableParts|extLst)\b/.exec(x); x = nx ? x.slice(0, nx.index) + tag + x.slice(nx.index) : x.replace('</worksheet>', tag + '</worksheet>'); P8(sp, x); }
  if (!n) return buf; let ct = S8('[Content_Types].xml'); if (!/Extension="vml"/.test(ct)) ct = ct.replace('<Default ', '<Default Extension="vml" ContentType="application/vnd.openxmlformats-officedocument.vmlDrawing"/><Default '); if (!/Extension="png"/.test(ct)) ct = ct.replace('<Default ', '<Default Extension="png" ContentType="image/png"/><Default '); P8('[Content_Types].xml', ct);
  return axnZip(F); }
(function () {
  if (typeof xlWmAll !== 'function' || typeof DecompressionStream === 'undefined') return; /* bardzo stara przeglądarka – zostaje dotychczasowy znak wodny */
  const oW = xlWmAll; xlWmAll = async function (wb) {
    if (!AXN.on) return oW.apply(this, arguments);
    /* ten sam herb co dotąd (ta sama przezroczystość) – oryginał dodaje go jako obraz; zabieramy go z kratek i przenosimy do nagłówka */
    const before = new Map(wb.worksheets.map(ws => [ws, (ws.getImages ? ws.getImages() : []).length]));
    const r = await oW.apply(this, arguments); const W = { sheets: [], b64: null, wpt: 0, hpt: 0, nl: 0 };
    for (const ws of wb.worksheets) { const L = ws.getImages ? ws.getImages() : []; const k0 = before.get(ws) || 0; if (L.length <= k0) continue; const im = L[L.length - 1]; const media = wb.getImage ? wb.getImage(+im.imageId) : (wb.model.media || [])[+im.imageId];
      if (!media || !media.base64 && !media.buffer) continue; W.b64 = W.b64 || (media.base64 || btoa(String.fromCharCode(...new Uint8Array(media.buffer))));
      const ext = (im.range && im.range.ext) || { width: 400, height: 400 };
      /* rozmiar na kartce: arkusz jest zmniejszany do szerokości A4 (Dopasuj), obraz w nagłówku nie – liczymy tę samą skalę; pozycja: środek kartki (Enter w nagłówku ≈ 14,4 pt) */
      let sw = 0; for (let i = 1; i <= ws.columnCount; i++) { const c = ws.getColumn(i); if (!c.hidden) sw += ((c.width || 9) * 7 + 5) * 0.75; }
      const pm = ws.pageSetup && ws.pageSetup.margins || {}; const land = ws.pageSetup && ws.pageSetup.orientation === 'landscape'; const PW = land ? 842 : 595, PH = land ? 595 : 842;
      const pw = PW - ((pm.left || 0.7) + (pm.right || 0.7)) * 72; const k = sw > 0 ? Math.min(1, pw / sw) : 1;
      const wpt = Math.max(20, Math.round(ext.width * 0.75 * k)), hpt = Math.max(20, Math.round(ext.height * 0.75 * k)); const nl = Math.max(0, Math.min(40, Math.round(((PH - hpt) / 2 - (pm.header || 0) * 72) / 14.4)));
      try { ws._media = (ws._media || []).filter(x => x !== im && !(x && x.imageId === im.imageId && x.range === im.range)); } catch (e) { }
      if ((ws.getImages ? ws.getImages() : []).length >= L.length) continue; W.sheets.push({ name: ws.name, wpt, hpt, nl }); }
    if (W.sheets.length && W.b64) { const oB = wb.xlsx.writeBuffer.bind(wb.xlsx); wb.xlsx.writeBuffer = async function () { const b = await oB.apply(this, arguments); try { return await axnApply(b, W); } catch (e) { console.warn('axn', e); return b; } }; }
    return r; };
})();
