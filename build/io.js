'use strict';
/* ====================== EKSPORT / IMPORT EXCEL ====================== */
async function exportExcel() {
  if (!window.ExcelJS) { toast('Brak biblioteki ExcelJS', 'err'); return; }
  toast('⏳ Tworzę skoroszyt – kartki 1:1, chwilę to potrwa…', 'ok');
  const wb = new ExcelJS.Workbook(); wb.creator = S.settings.dyspozytor; wb.created = new Date();
  const thin = { style: 'thin', color: { argb: 'FFBFBFBF' } }; const B = { top: thin, left: thin, bottom: thin, right: thin };
  const fill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + c } });
  // formatowanie użytkownika (wstążka) → Excel
  const xlFmt = (c, key) => { const f = typeof odbF === 'function' ? odbF(key, S.fmt && S.fmt[key]) : S.fmt && S.fmt[key]; /* 10.44: kolor po przyjeździe – biały, jak w programie */ if (typeof agmXlCell === 'function' && !f) agmXlCell(c, key, f); if (!f) return; const fo = { ...(c.font || {}) };
    if (f.fc) fo.color = { argb: 'FF' + f.fc.slice(1).toUpperCase() }; if (f.b != null) fo.bold = !!f.b; if (f.i) fo.italic = true; if (f.u) fo.underline = true; if (f.s) fo.strike = true; if (f.fs) fo.size = +f.fs; if (f.ff) fo.name = f.ff;
    c.font = fo; if (f.bg) c.fill = fill(f.bg.slice(1).toUpperCase()); if (f.al) c.alignment = { ...(c.alignment || {}), horizontal: f.al }; if (typeof agmXlCell === 'function') agmXlCell(c, key, f); };
  // nazwy arkuszy Excela: bez znaków zabronionych, max 31 znaków, bez powtórzeń
  const usedWs = new Set(); const wsName = base => { let b = String(base).replace(/[\\/?*\[\]:]/g, '').trim().slice(0, 31) || 'Arkusz'; let n = b, i = 2; while (usedWs.has(n.toLowerCase())) { const suf = ` (${i++})`; n = b.slice(0, 31 - suf.length) + suf; } usedWs.add(n.toLowerCase()); return n; };
  const XK = ['ob', 'sl', 'm1', 'rodz', 'nr', 'kurs', 'km', 'seria', 'od', 'odj', 'do', 'prz', 'uw'];
  const back = curTabKey(), cur0 = S.cur, mon0 = (typeof curMonth === 'function' && curMonth()) || ''; const wait = ms => new Promise(r => setTimeout(r, ms));
  const af = (c, f) => { if (f) c.font = { ...(c.font || {}), name: f.name, size: f.size, bold: f.bold, italic: f.italic }; };
  const pfont = () => { const F = {}; const q = (ri, ci) => ri >= 0 && ci >= 0 ? document.querySelector(`#gridwrap td[data-r="${ri}"][data-c="${ci}"]`) : null;
    const nri = G.rows.findIndex(r => !r.sum && r.r); const sri = G.rows.findIndex(r => r.sum);
    G.cols.forEach((c, ci) => { if (!c.date) F[c.k] = xlFontOf(q(nri, ci)); });
    const dci = G.cols.findIndex(c => c.date);
    if (dci >= 0) { for (let ri = 0; ri < G.rows.length && !(F.dRun && F.dX); ri++) { const r = G.rows[ri]; if (r.sum || !r.r) continue; if (runsOn(r.r, G.cols[dci].date)) F.dRun = F.dRun || xlFontOf(q(ri, dci)); else F.dX = F.dX || xlFontOf(q(ri, dci)); } F.dSum = xlFontOf(q(sri, dci)); }
    F.sumLbl = xlFontOf(q(sri, G.cols.findIndex(c => c.k === 'm1')));
    F.title = xlFontOf(document.querySelector('#gridwrap th.title')); F.head = xlFontOf(document.querySelector('#gridwrap thead th.fz:not(.title)'));
    const hr = [...document.querySelectorAll('#gridwrap thead tr')].map(tr => [...tr.children].find(th => !th.classList.contains('fz') && !th.classList.contains('title') && th.textContent.trim())).filter(Boolean);
    F.dow = xlFontOf(document.querySelector('#gridwrap thead th.dow')); F.mon = xlFontOf([...document.querySelectorAll('#gridwrap thead th')].find(th => /^\S{3,} \d{4}$/.test(th.textContent.trim()))); F.day = xlFontOf(hr.find(th => /^\d{1,2}$/.test(th.textContent.trim())));
    F.colW = {}; G.cols.forEach(c => { if (!c.date) F.colW[c.k] = c.w; else F.colWd = c.w; }); return F; };
  const KKP = [];
  try {
  for (const p of S.prace) {
    let F = {}; try { if (!(curTabKey() === 'p:' + p.id && S.view === 'grid' && document.querySelector('#gridwrap td'))) { openTab('p:' + p.id); await wait(80); } F = pfont(); } catch (e) { F = {}; } /* 10.44: zakładka już narysowana – bez ponownego rysowania (szybszy zapis, ten sam wynik) */
    let PRH = null; try { if (typeof pracaHtmls === 'function') PRH = pracaHtmls('p:' + p.id); } catch (e) { PRH = null; } /* 10.37: kartki 1:1 */
    const ws = wb.addWorksheet(wsName(p.name), { views: [{ state: 'frozen', xSplit: 6, ySplit: 3 }] });
    if (PRH && PRH.htmls.length) KKP.push([ws, PRH]);
    const dates = pracaDates(p);
    const head = ['Obieg', 'Nr służby', 'Maszynista 1', 'Rodzaj poc.', 'Nr poc.', 'Kursuje', 'KM', 'Seria taboru', 'Relacja od', 'odj.', 'do', 'przyj.', 'UWAGI PRZEJŚCIA'].map(x => x.toUpperCase());
    const nf = head.length;
    ws.mergeCells(1, 1, 1, nf); const t = ws.getCell(1, 1);
    t.value = `PRACA EZT + SA ${S.settings.jednostka} „${p.name}” · ${plDate(p.from)}–${plDate(p.to)} · ${CAL_LABEL[p.cal]}`;
    t.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF006600' } }; t.fill = fill('D8D8D8'); af(t, F.title);
    dates.forEach((d, i) => {
      const c1 = ws.getCell(1, nf + 1 + i); c1.value = holName(d) ? 'ŚWIĘTO' : DOW[dow(d)];
      const c2 = ws.getCell(2, nf + 1 + i); c2.value = `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
      const c3 = ws.getCell(3, nf + 1 + i); c3.value = +d.slice(8);
      const col = isHol(d) || dow(d) === 0 ? 'F8D0D0' : dow(d) === 6 ? 'CFEABD' : 'DFE7F3';
      [c1, c2, c3].forEach(c => { c.fill = fill(col); c.font = { bold: true, size: c === c3 ? 14 : 9 }; c.alignment = { horizontal: 'center' }; c.border = B; }); af(c1, F.dow); af(c2, F.mon); af(c3, F.day);
      ws.getColumn(nf + 1 + i).width = F.colWd ? Math.round(F.colWd / 0.75 / 7 * 10) / 10 : 14;
    });
    head.forEach((x, i) => { const c = ws.getCell(3, i + 1); c.value = x; c.font = { bold: true, size: 9 }; c.fill = fill('E4E8EE'); c.border = B; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; af(c, F.head); });
    [8, 7, 18, 7, 10, 8, 8, 11, 18, 7, 18, 7, 18].forEach((w, i) => ws.getColumn(i + 1).width = F.colW && F.colW[XK[i]] ? Math.round(F.colW[XK[i]] / 0.75 / 7 * 10) / 10 : w);
    let rn = 4;
    p.obiegi.forEach((ob, oi) => {
      const dO = depotOrder(ob.rows);
      dO.rows.forEach((r, i) => {
        const vals = [i === 0 ? ob.id : '', slFmt(r.sl || ''), [r.m1, r.m2].filter(x => x && x !== 'X').join(' / '), r.rodz, r.nr, r.kurs, r.km ? Math.round(r.km * 1000) / 1000 : '', r.seria, r.od, r.odj, r.do, r.prz, r.uw || ''];
        const row = ws.getRow(rn);
        vals.forEach((v, j) => { const c = row.getCell(j + 1); c.value = v; c.border = B; c.fill = fill('FFFFFF'); });
        const pw = /^PW|^PS/i.test(r.rodz);
        row.getCell(1).font = { bold: true, size: 12, color: { argb: 'FFD5001C' } };
        row.getCell(2).font = { bold: true, color: { argb: 'FF663300' } };
        row.getCell(5).font = { bold: true, size: 12, color: { argb: pw ? 'FF7030A0' : 'FF000000' } };
        row.getCell(8).font = { bold: true, size: 16, color: { argb: 'FF00B0F0' } }; /* 10.60: Seria taboru 16 (jak na ekranie) */
        row.getCell(13).font = { color: { argb: 'FFC00000' } };
        row.getCell(10).font = { bold: true, size: 12 }; row.getCell(12).font = { bold: true, size: 12 };
        for (let j = 4; j <= 12; j++) { const c = row.getCell(j); c.font = { ...(c.font || {}), bold: true, size: 17 }; } /* 10.61: Rodzaj poc. … Przyj. = 17 (jak na ekranie) */
        row.getCell(7).numFmt = '0';
        dates.forEach((d, k) => {
          const c = row.getCell(nf + 1 + k); c.border = B;
          if (!runsOn(r, d)) { c.value = 'X'; c.font = { color: { argb: 'FFA0A0A0' } }; c.fill = fill('EEEEEE'); }
          else { c.value = getCell(p, r.uid, d) || ''; c.font = { name: 'Times New Roman', size: 14, bold: true }; c.fill = fill(isHol(d) || dow(d) === 0 ? 'FDE8E8' : dow(d) === 6 ? 'E6F5DC' : 'F3F6FB'); }
          c.alignment = { horizontal: 'center' };
        });
        XK.forEach((k, j) => { if (k !== 'ob') af(row.getCell(j + 1), F[k]); }); dates.forEach((d, k) => af(row.getCell(nf + 1 + k), runsOn(r, d) ? F.dRun : F.dX));
        if (S.fmt) { XK.forEach((k, j) => xlFmt(row.getCell(j + 1), `g|${p.id}|${r.uid}|${k}`)); dates.forEach((d, k) => xlFmt(row.getCell(nf + 1 + k), `g|${p.id}|${r.uid}|d:${d}`)); }
        // formatowanie warunkowe – te same reguły i kolory co w programie (nadpisują format ręczny, jak w Excelu)
        if (S.settings.cf && S.settings.cf.length) {
          const ap = (c, rule) => { if (!rule) return; const hx = v => 'FF' + String(v || '').replace('#', '').toUpperCase(); c.fill = fill(String(rule.bg || '#ffeb3b').replace('#', '').toUpperCase()); c.font = { ...(c.font || {}), color: { argb: hx(rule.fc || '#000000') }, bold: rule.b ? true : (c.font || {}).bold }; };
          XK.forEach((k, j) => { if (k === 'ob') return; ap(row.getCell(j + 1), cfRule(row.getCell(j + 1).value, { k }, true)); });
          dates.forEach((d, k) => { if (!runsOn(r, d)) return; ap(row.getCell(nf + 1 + k), cfRule(getCell(p, r.uid, d) || '', { k: 'd:' + d, date: d }, true)); });
        }
        if (i === 0) row.eachCell(c => { c.border = { ...c.border, top: { style: 'medium', color: { argb: 'FFD5001C' } } }; });
        if (dO.sep.has(r)) row.eachCell({ includeEmpty: true }, (c, cn) => { if (cn < 2 || cn > nf || cn === 13) return; /* 10.44: linia podziału obiegu nie przechodzi przez Uwagi przejścia */ c.border = { ...c.border, bottom: { style: 'double', color: { argb: 'FF1A1A1A' } } }; });
        rn++;
      });
      // UWAGI PRZEJŚCIA scalone jak w Excelu: puste odcinki obiegu w jedną komórkę, wpis (PALIWO) osobno
      { const uwc = 13, r0 = rn - dO.rows.length; let st = null;
        const flush = e => { if (st != null && e > st) ws.mergeCells(st, uwc, e, uwc); st = null; };
        dO.rows.forEach((r, i) => { const R = r0 + i; if (r.uw) { flush(R - 1); const c = ws.getRow(R).getCell(uwc); c.font = { bold: true, color: { argb: 'FFC00000' } }; c.alignment = { horizontal: 'center', vertical: 'middle' }; c.border = { ...B }; /* 10.44: bez grubych kresek przy wpisie w Uwagach przejścia */ } else if (st == null) st = R; });
        flush(r0 + dO.rows.length - 1); }
      // nazwa obiegu bokiem, scalona na cały obieg (jak w Pracy)
      const ezt = ob.rows.some(r => /EN\d|\dWE/i.test(r.seria || ''));
      { const a = rn - dO.rows.length, e = rn - 1 + (ezt ? 1 : 0); if (e > a) ws.mergeCells(a, 1, e, 1); const c = ws.getCell(a, 1); c.value = ob.id; c.alignment = { textRotation: 90, vertical: 'middle', horizontal: 'center' }; c.font = { bold: true, italic: true, size: 16, color: { argb: 'FFD5001C' } }; af(c, F.ob); }
      // wiersz Σ km od P1 – tylko obiegi EZT
      if (!ezt) { rn += 1; return; }
      const row = ws.getRow(rn); row.getCell(3).value = 'Σ km od P1'; row.getCell(3).font = { bold: true, color: { argb: 'FFD5001C' } }; af(row.getCell(3), F.sumLbl);
      dates.forEach((d, k) => { const c = row.getCell(nf + 1 + k); c.value = sumDay(ob, d, p).txt || ''; c.font = { size: 9, bold: true }; af(c, F.dSum); c.alignment = { horizontal: 'center', wrapText: true }; });
      for (let j = 1; j <= nf + dates.length; j++) { const c = row.getCell(j); c.fill = fill('FFF8E1'); c.border = { ...B, bottom: { style: 'medium', color: { argb: 'FFD5001C' } } }; }
      rn += 2;
    });
  }
  if (typeof kkSwap === 'function') for (const [w, g] of KKP) { try { await kkSwap(wb, w, g.htmls, g.land); } catch (e) { console.warn('kkSwap praca', e); } } /* 10.37: Praca = kartka 1:1, dane w ukrytym „_d …” */
  // PALIWO i PK+PH dla każdego miesiąca
  for (const m of months()) {
    const nm = MONTHS[+m.slice(5) - 1];
    fuelOrdFix(); const recs = (typeof fuelTailBlank === 'function' ? fuelTailBlank : x => x)(fuelDayOrder(S.fuel.filter(f => String(f.date || '').startsWith(m)).sort(fuelCmp)));
    const fromView = async (key, nm2) => { try { if (!sheetTabsAll().some(x => (x.key || x.k) === key)) return false; { const pp = typeof XP !== 'undefined' && XP.printing; if (typeof XP !== 'undefined') XP.printing = true; try { openTab(key); } finally { if (typeof XP !== 'undefined') XP.printing = pp; } } await wait(120); const sh = SimpleSheet.active; if (!sh || !sh.wrap || !sh.wrap.isConnected) return false; XL_HINTS = []; const w = xlSheetFromView(wb, sh, wsName(nm2), [{ t: xlTitleOf(sh) || String(sh.cfg.name || nm2) }]); XL_HINTS = null; if (w && typeof kkSwap === 'function' && typeof pgGenHtmls === 'function') { try { const g = pgGenHtmls(key); if (g && g.htmls.length) await kkSwap(wb, w, g.htmls, g.land); } catch (e) { console.warn('kkSwap ' + key, e); } } /* 10.43: PALIWO i PK+PH też jako kartka 1:1 (jak zapis pojedynczej zakładki), dane w ukrytym „_d …” */ return !!w; } catch (e) { XL_HINTS = null; return false; } };
    const ySfx = months().some(x => x !== m && x.slice(5) === m.slice(5)) ? ' ' + m.slice(0, 4) : '';
    if (recs.length && await fromView('f:' + m, `PALIWO ${nm}${ySfx}`)) { /* 1:1 z widoku */ } else
    if (recs.length) {
      const ws = wb.addWorksheet(wsName(`PALIWO ${nm}${months().some(x => x !== m && x.slice(5) === m.slice(5)) ? ' ' + m.slice(0, 4) : ''}`));
      ws.addRow(['DZIEŃ', 'GODZ.', 'MIEJSCE', 'NUMER POJAZDU', 'SŁUŻBA', 'MASZYNISTA', 'DYSPOZYTOR', 'LITRY', 'UWAGI']).eachCell(c => { c.font = { bold: true }; c.fill = fill('FFD9A8'); c.border = B; });
      for (const f of recs) { const cr = fuelCrew(f) || {}; { const rw = ws.addRow([f.dclr ? '' : +f.date.slice(8), f.time, f.place, f.veh, ((typeof fuelSlOv === 'function' && fuelSlOv(f) != null) ? fuelSlOv(f) : (cr.sl || '')), (f.masz || '').toUpperCase(), f.dysp, +f.l || 0, f.uw]); rw.eachCell(c => c.border = B); rw.getCell(6).font = { bold: true, color: { argb: 'FF111111' } }; if (f.dysp) rw.getCell(7).font = { bold: true, color: { argb: 'FF' + dyspColor(f.dysp).slice(1).toUpperCase() } }; ['day', 'time', 'place', 'veh', 'sl', 'masz', 'dysp', 'l', 'uw'].forEach((k, j) => xlFmt(rw.getCell(j + 1), `s|Paliwo ${monName(m)}|${f.id}|${k}`)); } }
      ws.columns.forEach((c, i) => c.width = [7, 8, 14, 16, 8, 20, 14, 9, 30][i]);
    }
    if (await fromView('k:' + m, `PK+PH ${nm}${ySfx}`)) continue;
    const ws = wb.addWorksheet(wsName(`PK+PH ${nm}${months().some(x => x !== m && x.slice(5) === m.slice(5)) ? ' ' + m.slice(0, 4) : ''}`), { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
    const nd = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
    ws.addRow(['Pojazd', 'Lokalizacja', 'Licznik', ...Array.from({ length: nd }, (_, i) => i + 1), 'P1', 'P2', 'PH']).eachCell(c => { c.font = { bold: true }; c.fill = fill('EADCF8'); c.border = B; });
    const last = `${m}-${pad(nd)}`;
    for (const f of S.fleet) {
      const row = [f.id, MECH.availLabel[MECH.avail(f.id, last)], MECH.counter(f.id, last) ?? ''];
      for (let d = 1; d <= nd; d++) { const ds = `${m}-${pad(d)}`; const a = MECH.avail(f.id, ds); row.push(((S.pkph[m] || {})[f.id] || {})[d] || (a !== 'GD' ? a : '')); }
      ['P1', 'P2', 'PH'].forEach(t => { const s = MECH.status(f.id, t, last); row.push(s ? s.parts.join(' · ') : ''); });
      ws.addRow(row).eachCell(c => c.border = B);
    }
    ws.getColumn(1).width = 14; for (let i = 4; i < 4 + nd; i++) ws.getColumn(i).width = 5;
  }
  } finally { try { if (S.prace.some(p => p.id === cur0)) S.cur = cur0; if (curTabKey() === back && S.view === 'grid') { S.tab = back; if (back.startsWith('p:')) { try { $('#pracaSel').value = S.cur; } catch (e) { } } save(); } else openTab(back); } catch (e) { } } /* 10.44: ta sama zakładka – bez ponownego rysowania */ /* 10.31: wraca do tej samej Pracy i miesiąca */
  if (typeof xlWmAll === 'function') await xlWmAll(wb); const buf = await wb.xlsx.writeBuffer();
  const okx = await saveBlob(dlName(`Praca EZT SA ${monTxt(mon0 ? mon0 + '-01' : (((S.prace || []).find(p => p.id === S.cur) || {}).from || todayIso()))}`, 'xlsx'), new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  if (okx) { toast('Zapisano skoroszyt Excel', 'ok'); logChange('Eksport do Excela'); }
}

/* Import planu obiegów z pliku xlsx (układ „Szkic – Plan obiegów”) */
async function importPlan(file) { try { return await importPlan_(file); } catch (e) { toast('Nie udało się odczytać pliku: ' + (e && e.message || e), 'err'); } }
async function importPlan_(file) {
  if (!window.ExcelJS) { toast('Brak biblioteki ExcelJS', 'err'); return; }
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
  const out = $('#impOut'); out.innerHTML = '';
  const val = c => { const v = c && c.value; if (v == null) return ''; if (v instanceof Date) return `${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}`; if (typeof v === 'object') return v.result ?? v.text ?? (v.richText ? v.richText.map(x => x.text).join('') : ''); return v; };
  const found = [];
  wb.eachSheet(ws => {
    if (typeof kkIsCopy === 'function' && kkIsCopy(wb, ws)) return; /* 10.37: kopia kartki */
    const rows = []; let cur = '';
    ws.eachRow((row) => {
      const a = String(val(row.getCell(1))).trim(), nr = String(val(row.getCell(3))).trim();
      if (a) cur = a;
      if (!nr || !/\d/.test(nr) || !cur) return;
      const t = x => { const s = String(val(row.getCell(x))); return /^\d{1,2}:\d{2}/.test(s) ? s.slice(0, 5) : (typeof row.getCell(x).value === 'number' ? (() => { const m = Math.round(row.getCell(x).value * 1440); return `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`; })() : s); };
      rows.push({ ob: cur, rodz: String(val(row.getCell(2))).trim(), nr, linia: String(val(row.getCell(4))), kurs: String(val(row.getCell(5))).trim(), od: String(val(row.getCell(6))).trim(), odj: t(7), do: String(val(row.getCell(8))).trim(), prz: t(9), km: parseFloat(String(val(row.getCell(10))).replace(',', '.')) || 0, seria: String(val(row.getCell(12))).trim() });
    });
    if (rows.length > 5) found.push({ name: ws.name.replace(/^_d /, ''), rows });
  });
  if (!found.length) { out.innerHTML = '<p class="err">Nie znaleziono arkuszy z planem obiegów.</p>'; return; }
  out.innerHTML = `<p>Znalezione arkusze: ${found.map(f => `<label><input type="checkbox" checked data-n="${esc(f.name)}"> ${esc(f.name)} (${f.rows.length} poc.)</label>`).join('<br>')}</p>
    <label>Od <input type="date" class="inp" id="impFrom"></label> <label>do <input type="date" class="inp" id="impTo"></label>
    <label>kalendarz <select class="inp" id="impCal"><option value="D">w (D) – robocze</option><option value="C">w (C) – sb, nd, święta</option><option value="H">codziennie</option></select></label>
    <button class="btn pri" id="impGo">Utwórz Pracę EZT + SA</button>`;
  $('#impGo').onclick = () => {
    const from = $('#impFrom').value, to = $('#impTo').value, cal = $('#impCal').value; if (!from || !to) { toast('Podaj zakres dat', 'warn'); return; } if (from > to) { toast('Data „od” jest późniejsza niż „do”', 'warn'); return; } if ($('#impGo').disabled) return; $('#impGo').disabled = true;
    const sel = found.filter(f => out.querySelector(`input[data-n="${CSS.escape(f.name)}"]`).checked);
    // mapa służb wg numeru pociągu z istniejących Prac SA (przeniesienie obsady)
    const crew = new Map(); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) if (r.sl) crew.set(normNr(r.nr) + '|' + p.cal, r);
    const obMap = new Map();
    for (const f of sel) for (const r of f.rows) { if (!obMap.has(r.ob)) obMap.set(r.ob, []); const c = crew.get(normNr(r.nr) + '|' + cal); obMap.get(r.ob).push({ uid: uid(), ...r, sl: c ? c.sl : '', m1: c ? c.m1 : '', m2: c ? c.m2 : '', carry: !!c, uw: '' }); }
    const obiegi = [...obMap.entries()].map(([id, rows]) => { const ob = { id, rows }; propagateCrew(ob); return ob; });
    const name = `${MONTHS[+from.slice(5, 7) - 1]} ${from.slice(0, 4)} w (${cal}) – import`;
    const p = { id: uid(), name, from, to, cal, obiegi, cells: {}, source: file.name, created: new Date().toISOString() };
    S.prace.push(p); S.cur = p.id; S.tab = 'p:' + p.id; save(); MECH.invalidate();
    toast(`Utworzono „${name}”: ${obiegi.length} obiegów, ${obiegi.reduce((a, o) => a + o.rows.length, 0)} pociągów`, 'ok'); logChange('Import planu: ' + file.name);
    renderAll(); showView('grid');
  };
}
