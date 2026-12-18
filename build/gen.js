/* ==================================================================
   GENERATOR DODATKÓW – wgraj plik (nowe obiegi / dodatek do rozkładu),
   a program sam: rozpozna układ, poprawi błędy, sprawdzi ciągłość,
   pokaże zmiany i naniesie je bez utraty wpisów (tabor, służby, formatowanie).
   Działa w przeglądarce – online i offline, bez żadnych usług zewnętrznych.
   ================================================================== */
const GEN = { res: null };

/* ---------- słowniki ---------- */
const GEN_HDR = [ // [pole, wzorzec nagłówka]
  ['ob', /^(nr\.?\s*)?obieg|^obieg|^nr obiegu|^turnus/],
  ['sl', /s[łl]u[żz]b/],
  ['m1', /maszynist/],
  ['rodz', /^rodz|^kat|rodzaj/],
  ['nr', /^nr\.?\s*poc|numer poc|^poci[ąa]g$|^nr$|^nr poc/],
  ['linia', /^linia|^lin\.?$|^nr linii/],
  ['okres', /^okres|wa[żz]no[śs]|^obowi[ąa]zuje|kursuje w okres|^termin kurs|^daty? kurs|^w dniach/],
  ['kurs', /kursuj|^term|^dni kurs|^kurs/],
  ['od', /^od$|^relacja od|^stacja pocz|^z stacji|^z$|^skąd|^stacja wyj/],
  ['odj', /^(godz\.?\s*|godzina\s*|czas\s*)?odj|odjazd/],
  ['do', /^do$|^stacja ko[nń]c|^do stacji|^dok[ąa]d|^stacja doc/],
  ['prz', /^(godz\.?\s*|godzina\s*|czas\s*)?prz(?!ej)|przyjazd|^(godz\.?\s*)?przyj/],
  ['km', /^km|kilometr|^d[łl]ugo/],
  ['vmax', /vmax|pr[ęe]dk/],
  ['mpu', /^macierzyst|punkt utrzym/],
  ['dt', /^dru[żz]yna trakc/],
  ['seria', /seria|tabor|^pojazd|^typ/],
  ['ile', /^ile|^liczba/],
  ['uw', /uwagi przej/],
  ['uwagi', /^uwagi$|^uwagi rj|^uwagi(?! przej)/],
  ['rel', /^relacja$|^relacja poc/],
];
const GEN_FIELDS = ['rodz', 'nr', 'linia', 'kurs', 'od', 'odj', 'do', 'prz', 'km', 'vmax', 'seria', 'ile', 'uwagi', 'vf', 'vt', 'nx', 'vd'];
const GEN_LBL = { rodz: 'rodzaj', nr: 'nr poc.', linia: 'linia', kurs: 'kursuje', od: 'od', odj: 'odj.', do: 'do', prz: 'przyj.', km: 'km', vmax: 'Vmax', seria: 'seria', ile: 'ile', uwagi: 'uwagi', vf: 'kursuje od', vt: 'kursuje do', nx: 'nie kursuje', vd: 'tylko w dniach' };
const gkey = s => norm(s).replace(/[^a-z0-9]/g, '');

function genStations() { // nazwy stacji używane w planach (kanoniczne formy) + sieć mapy
  const cnt = new Map();
  const add = (n, w = 1) => { n = String(n || '').trim(); if (n) cnt.set(n, (cnt.get(n) || 0) + w); };
  for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) { add(r.od); add(r.do); }
  for (const pl of Object.values(BOOT.plans || {})) for (const ob of pl.obiegi || []) for (const r of ob.rows) { add(r.od); add(r.do); }
  if (window.GFX && GFX.NET) for (const s of GFX.NET.stations) if (s.kind !== 'node') add(s.name, 0.5);
  return cnt;
}
function lev(a, b) { const m = a.length, n = b.length; if (Math.abs(m - n) > 3) return 9; const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
function genStationFix(name, dict) {
  const s = String(name || '').replace(/\s+/g, ' ').trim(); if (!s) return s;
  if (dict.has(s)) return s;
  const k = gkey(s);
  // ta sama nazwa inaczej zapisana (wielkość liter, kropki, ogonki)
  let best = null, bw = -1;
  for (const [c, w] of dict) if (gkey(c) === k && w > bw) { best = c; bw = w; }
  if (best) return best;
  // skróty: każdy wyraz jest początkiem kolejnego wyrazu nazwy (np. „Gd. Wrzeszcz”, „Gdynia Gl”)
  const tk = norm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  const cands = [];
  for (const [c, w] of dict) { const ck = norm(c).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); if (ck.length === tk.length && tk.every((t, i) => ck[i].startsWith(t) || t.startsWith(ck[i]))) cands.push([c, w]); }
  if (cands.length) { cands.sort((a, b) => b[1] - a[1]); return cands[0][0]; }
  // literówka (do 2 znaków)
  let bd = 3; best = null;
  for (const [c] of dict) { const d = lev(k, gkey(c)); if (d < bd || (d === bd && best && dict.get(c) > dict.get(best))) { bd = d; best = c; } }
  return bd <= (k.length > 8 ? 2 : 1) ? best : s;
}
function genTime(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return `${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}`;
  if (typeof v === 'number') { const two = Math.abs(v * 100 - Math.round(v * 100)) < 1e-6; if (v >= 1 && v < 24 && two && !Number.isInteger(v)) { const [hh, mm] = v.toFixed(2).split('.'); if (+mm < 60) return `${pad(+hh)}:${mm}`; } if (v < 1 || (v < 1.5 && !two)) { const m = Math.round(v * 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; } v = String(v); }
  let t = String(v).trim(); if (/^\d{1,2}[.,]\d$/.test(t)) t += '0'; t = t.replace(/[.,;h]/, ':').replace(/\s/g, '');
  if (/^\d{3,4}$/.test(t)) t = t.slice(0, -2) + ':' + t.slice(-2);
  if (/^\d{1,2}$/.test(t)) t += ':00';
  const m = /^(\d{1,2}):(\d{1,2})(?::\d{1,2})?$/.exec(t); if (!m) return String(v).trim();
  let hh = +m[1], mm = +m[2]; if (hh >= 24) hh -= 24;
  return hh < 24 && mm < 60 ? `${pad(hh)}:${pad(mm)}` : String(v).trim();
}
const gMin = t => /^\d{2}:\d{2}$/.test(t || '') ? +t.slice(0, 2) * 60 + +t.slice(3) : null;
function genKurs(v) {
  const s = String(v || '').trim(); const n = norm(s).replace(/\s/g, '');
  if (!n) return '';
  const z = n.replace(/[.]/g, '');
  if (/^codz\w*(oprocz|opr|bez|zwyj\w*)(nd|ndz|niedz)\w*$/.test(z)) return '1-6';
  if (/^codz\w*(oprocz|opr|bez|zwyj\w*)(sb|sob)\w*$/.test(z)) return '1-5,7';
  if (/^(codz\w*|h|\(h\)|1-7|pn-nd|pon-ndz|pn-n|wszystkie\w*|codziennie)$/.test(z)) return 'H';
  if (z === '1-5') return '1-5';
  if (/^(6,?7|6-7)$/.test(z)) return '6-7';
  if (/^(pn-?pt|pon-?pt|pon-?pi\w*|robocze|wr|wdni\w*robocze|dnirobocze|\(d\)|d)$/.test(z)) return 'D';
  if (/^(sb,?nd|sb-?nd|sob\w*-?ndz\w*|sob\w*,?ndz\w*|so,?n|so-?n|6,?7|6-7|swieta|wolne|\(c\)|c|weekend\w*|wdni\w*wolne\w*)$/.test(z) || /^(sb|sob\w*),?(nd|ndz\w*|niedz\w*)(i|,)?(sw|swiet\w*)$/.test(z)) return 'C';
  if (/^(sb|sob\w*|wsob\w*|6)$/.test(z)) return '6';
  if (/^(nd|ndz\w*|niedz\w*|wniedz\w*|7)$/.test(z)) return '7';
  if (/^(pn-?sb|pn-?so|pon\w*-?sob\w*|1-6)$/.test(z)) return '1-6';
  return s.toUpperCase().replace(/[()\s]/g, '');
}
function genSeries() { const set = new Set(); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) String(r.seria || '').split('+').forEach(x => x && set.add(x.trim())); if (window.GFX && GFX.SERIES) Object.keys(GFX.SERIES).forEach(x => set.add(x)); return [...set]; }
function genSeria(v, known) {
  const s = String(v || '').trim(); if (!s) return s;
  return s.split('+').map(part => { const p = part.replace(/\s+/g, ''); const hit = known.find(k => k.replace(/\s/g, '').toUpperCase() === p.toUpperCase()); return hit || p.toUpperCase().replace(/HB$/, 'hb').replace(/(EN57AL|EN57AP)D$/, '$1d').replace(/ALD$/, 'ALd'); }).join('+');
}

/* ---------- odczyt plików ---------- */
async function genReadFile(file) {
  const name = file.name, low = name.toLowerCase();
  if (low.endsWith('.json')) {
    const j = JSON.parse(await file.text());
    if (j.prace) return { kind: 'backup', name, sheets: j.prace.map(p => ({ name: p.name, rows: p.obiegi.flatMap(ob => ob.rows.map(r => ({ ...r, ob: ob.id }))), meta: { from: p.from, to: p.to, cal: p.cal } })) };
    if (j.obiegi) return { kind: 'json', name, sheets: [{ name, rows: j.obiegi.flatMap(ob => ob.rows.map(r => ({ ...r, ob: ob.id }))) }] };
    throw new Error('Nie rozpoznano pliku JSON');
  }
  let grids = [];
  if (/\.(xls|ods|doc|docx)$/.test(low)) throw new Error(`format „${name.split('.').pop()}” – otwórz plik w Excelu i zapisz jako „Skoroszyt programu Excel (.xlsx)” albo wgraj PDF`);
  if (low.endsWith('.pdf')) grids = await genPdfGrids(file);
  else if (low.endsWith('.csv') || low.endsWith('.txt')) {
    const txt = (await file.text()).replace(/^\uFEFF/, '').replace(/\r/g, ''); const head = txt.split('\n').slice(0, 12).join('\n').replace(/"[^"]*"/g, '');
    const sep = [';', '\t', ','].map(c => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const split = l => { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
    grids.push({ name, cells: txt.split('\n').map(split) });
  } else {
    if (!window.ExcelJS) throw new Error('Brak biblioteki Excel');
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const WS = []; wb.eachSheet(ws => WS.push(ws)); /* 10.26: arkusz po arkuszu z przerwą – okno nie zamarza („Strona nie odpowiada”) */
    for (const ws of WS) { await new Promise(r => setTimeout(r, 0));
      if (typeof kkIsCopy === 'function' && kkIsCopy(wb, ws)) continue; /* 10.36: widoczna kopia kartki – dane są w ukrytym „_d …” */ if (ws.state && ws.state !== 'visible' && !/^_d /.test(ws.name)) { (GEN.skipped ||= []).push(ws.name); continue; } // ukryte arkusze = stare plany, nie wczytujemy
      const cells = []; const nCol = Math.min(ws.actualColumnCount || ws.columnCount || 60, 60); /* 10.26: liczone raz na arkusz (wcześniej przy każdej komórce – 20 s) */
      ws.eachRow({ includeEmpty: true }, (row, rn) => { const a = []; for (let c = 1; c <= nCol; c++) { let v = row.getCell(c).value; if (v && typeof v === 'object' && !(v instanceof Date)) v = v.result ?? v.text ?? (v.richText ? v.richText.map(x => x.text).join('') : ''); a.push(v == null ? '' : v); } cells[rn - 1] = a; });
      for (let i = 0; i < cells.length; i++) cells[i] = cells[i] || [];
      grids.push({ name: ws.name.replace(/^_d /, ''), cells });
    }
  }
  return { kind: 'table', name, sheets: grids.map(genParseGrid).filter(s => s.rows.length) };
}
/* ---------- okres kursowania z tekstu ----------
   „od 20.06”, „do 24.06.2027”, „20.06–24.06”, „20-24.06”, „w dn. 20.06, 27.06”, „nie kursuje 25.06-30.06”, „kursuje 1.07-31.08 oprócz 15.08” */
function genDate(d, m, y, ref) {
  d = +d; m = +m; if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12)) return null;
  let yy = y ? (+y < 100 ? 2000 + +y : +y) : +ref.slice(0, 4);
  if (!y) { const rm = +ref.slice(5, 7); if (m < rm - 6) yy++; else if (m > rm + 6) yy--; }
  return `${yy}-${pad(m)}-${pad(d)}`;
}
function genRanges(txt, ref) { // „20.06-24.06, 27.06, 1-3.07, 6, 13, 20.12” → [[od, do], …]
  const out = []; const re = /(\d{1,2})(?:\.(\d{1,2})(?:\.(\d{2,4}))?)?\s*-\s*(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?|(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?|(\d{1,2})(?=\s*(?:,|;|\bi\b)\s*\d)/g; let m, pend = [], last = 0;
  while ((m = re.exec(txt))) {
    if (pend.length && !/^[\s,;i]*$/.test(txt.slice(last, m.index))) pend = [];
    last = m.index + m[0].length;
    if (m[10]) { pend.push(m[10]); continue; }
    if (m[4]) {
      const b = genDate(m[4], m[5], m[6], ref); let a = genDate(m[1], m[2] || m[5], m[3] || m[6], ref);
      if (a && b && a > b && !m[3]) { const a2 = (+a.slice(0, 4) - 1) + a.slice(4); if (a2 <= b) a = a2; }
      if (a && b) out.push(a <= b ? [a, b] : [b, a]);
      for (const d of pend) { const x = genDate(d, m[2] || m[5], m[3] || m[6], ref); if (x) out.push([x, x]); }
    } else { const a = genDate(m[7], m[8], m[9], ref); if (a) out.push([a, a]); for (const d of pend) { const x = genDate(d, m[8], m[9], ref); if (x) out.push([x, x]); } }
    pend = [];
  }
  return out;
}
function genValidity(txt, ref, column) {
  let t = ' ' + String(txt || '').toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ') + ' ';
  if (!t.trim() || !/\d{1,2}\.\d{1,2}/.test(t)) return null;
  if (/\d{1,2}:\d{2}/.test(t) || /\b(godz|odj|przyj|post[óo]j)\w*\.?\s*\d{1,2}\.\d{2}\b/.test(t) || [...t.matchAll(/(?<![\d.])\b\d{1,2}\.(\d{2})\b(?!\.\d)/g)].some(x => +x[1] > 12)) return null; // godziny w tekście („20-21.12 kursuje 0:28 – 0:35”) to inne godziny w dniach, nie okres
  const kw = /kurs|w\s*dn|okres|obowi|wa[żz]n|sezon|tylko|oprócz|opr\.|z wyj[ąa]t/.test(t);
  if (!column && !kw) return null; // „przejazd do 5.10 Gdynia”, „postój do 10.05” – to nie okres kursowania
  const o = {}; const nx = [], vd = [];
  t = t.replace(/(?:nie\s*kurs\w*\.?|oprócz|opr\.|z wyj[ąa]tkiem|bez)\s*(?:w\s*dn\w*\.?\s*)?((?:\d{1,2}(?:\.\d{1,2}(?:\.\d{2,4})?)?\s*(?:-\s*\d{1,2}\.\d{1,2}(?:\.\d{2,4})?)?[\s,;i]*)+)/g, (m0, list) => { nx.push(...genRanges(list, ref)); return ' '; });
  t = t.replace(/\bod\s*(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?/g, (m0, d, m, y) => { o.vf = genDate(d, m, y, ref); return ' '; });
  t = t.replace(/\bdo\s*(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?/g, (m0, d, m, y) => { o.vt = genDate(d, m, y, ref); return ' '; });
  const keyword = column || kw;
  const rs = keyword ? genRanges(t, ref) : [];
  if (rs.length === 1 && rs[0][0] !== rs[0][1] && !o.vf && !o.vt) { o.vf = rs[0][0]; o.vt = rs[0][1]; }
  else if (rs.length) { if (rs.every(r => r[0] === r[1])) vd.push(...rs.map(r => r[0])); else { o.vf = o.vf || rs.reduce((a, r) => r[0] < a ? r[0] : a, rs[0][0]); o.vt = o.vt || rs.reduce((a, r) => r[1] > a ? r[1] : a, rs[0][1]); } }
  if (nx.length) o.nx = nx.map(([a, b]) => a === b ? a : a + '..' + b).join(';');
  if (vd.length) o.vd = vd.join(';');
  for (const k of Object.keys(o)) if (!o[k]) delete o[k];
  return Object.keys(o).length ? o : null;
}
// rozpoznanie nagłówka i kolumn w dowolnym układzie
function genParseGrid(g) {
  const C = g.cells; let hr = -1, map = null, best = 0;
  for (let r = 0; r < Math.min(25, C.length); r++) {
    const m = {}; let sc = 0;
    { const rowT = (C[r] || []).map(v => norm(String(v || '')).replace(/\s+/g, ' ').trim()); const rc = rowT.findIndex(t => /^relacja i godz|^relacja.*godz/.test(t));
      if (rc >= 0 && rowT[rc + 1] === rowT[rc] && rowT[rc + 2] === rowT[rc] && rowT[rc + 3] === rowT[rc]) { m.od = rc; m.odj = rc + 1; m.do = rc + 2; m.prz = rc + 3; m._rel = 1; sc += 4; } } // scalona „Relacja i godziny kursowania” = stacja | godz. | stacja | godz.
    (C[r] || []).forEach((v, c) => { const t = norm(String(v || '')).replace(/\s+/g, ' ').trim(); if (!t || t.length > 40) return; if (m._rel && c >= m.od && c <= m.od + 3) return; for (const [f, re] of GEN_HDR) if (m[f] == null && re.test(t)) { m[f] = c; sc++; break; } });
    if (sc > best && (m.nr != null) && (m.odj != null || m.od != null)) { best = sc; hr = r; map = m; }
  }
  // układ „Szkic – Plan obiegów” bez rozpoznawalnych nagłówków
  if (!map) { map = { ob: 0, rodz: 1, nr: 2, linia: 3, kurs: 4, od: 5, odj: 6, do: 7, prz: 8, km: 9, vmax: 10, seria: 11 }; hr = -1; }
  // kolumny dni (eksport Pracy): w wierszach nagłówka liczby 1–31 + „MIESIĄC ROK”
  const days = [];
  if (hr >= 0) {
    let mon = null;
    for (let r = Math.max(0, hr - 3); r <= hr; r++) for (const v of C[r] || []) { const m = /([A-ZĄĆĘŁŃÓŚŹŻ]{3,})\s+(\d{4})/.exec(String(v).toUpperCase()); if (m) { const i = MONTHS.indexOf(m[1]); if (i >= 0) mon = `${m[2]}-${pad(i + 1)}`; } if (v instanceof Date) mon = mon || `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}`; }
    const used = new Set(Object.values(map));
    (C[hr] || []).forEach((v, c) => { if (used.has(c)) return; if (v instanceof Date) days.push([c, iso(v)]); else if (mon && /^\d{1,2}$/.test(String(v).trim()) && +v >= 1 && +v <= 31) days.push([c, `${mon}-${pad(+v)}`]); });
  }
  // data odniesienia (rok) i okres całego arkusza – z nazwy arkusza i wierszy nad nagłówkiem („obowiązuje od 10.06.2027 do 20.06.2027”)
  const headTxt = [g.name, ...C.slice(0, Math.max(0, hr)).map(a => (a || []).map(v => v instanceof Date ? `${v.getUTCDate()}.${v.getUTCMonth() + 1}.${v.getUTCFullYear()}` : String(v ?? '')).join(' '))].join(' ');
  const fd = /\d{1,2}\.(\d{1,2})\.(\d{4})/.exec(headTxt), fyy = /\b(20\d{2})\s*\/\s*(?:20)?\d{2}\b/.exec(headTxt), fy = /\b(20\d{2})\b/.exec(headTxt);
  const ref = fd ? `${fd[2]}-${fd[1].padStart(2, '0')}-15` : fyy ? `${fyy[1]}-12-15` : fy ? `${fy[1]}-${todayIso().slice(5, 7)}-15` : todayIso();
  const shV = genValidity(headTxt.slice(String(g.name).length), ref, true) || genValidity(headTxt, ref, true); let meta = null; // najpierw wiersze nad tabelą („obowiązujący od … do …”), potem nazwa arkusza
  if (shV && shV.vf && shV.vt) meta = { from: shV.vf, to: shV.vt };
  const obFrom = t => { const m = /obieg\w*\s*(?:nr\.?\s*)?([A-Z0-9ĄĆĘŁŃÓŚŹŻ][\w\-\/.]*(?:\s\d+)?)/i.exec(String(t || '')); return m ? m[1].trim() : ''; };
  const rows = []; let curOb = map.ob == null ? (obFrom(g.name) || obFrom(headTxt.replace(g.name, ''))) : '', obV = null;
  for (let r = hr + 1; r < C.length; r++) {
    const a = C[r] || []; const get = f => map[f] == null ? '' : a[map[f]];
    const nonEmpty = [...new Set(a.map(x => String(x ?? '').trim()).filter(Boolean))]; // scalone komórki dają tę samą wartość wiele razy
    let obv = String(get('ob') ?? '').trim(), obRodz = ''; // „803-30 PWJ” – rodzaj sklejony z obiegiem (PDF)
    if (map.rodz != null && !String(get('rodz') ?? '').trim()) { const m = /^(.+?)\s+(ROJ|ROP|RO|PWJ|PW|PS|PST|MAN|MO|PWS)$/i.exec(obv); if (m) { obv = m[1]; obRodz = m[2].toUpperCase(); } }
    // wiersz-nagłówek obiegu (np. „PKM 2” albo „Obieg 803-1” w pierwszej kolumnie, reszta pusta)
    if (obv && gkey(obv) !== gkey(curOb) && nonEmpty.length > 1) obV = null;
    if (obv && nonEmpty.length > 1) curOb = obv;
    if (nonEmpty.length === 1 && String(a[0] ?? '').trim() && !/\d{4,}/.test(String(a[0]).replace(/\d{1,2}\.\d{1,2}(\.\d{2,4})?/g, ''))) {
      // nagłówek obiegu, może z okresem: „Obieg 803-4 (kursuje 20.06–31.08)”
      const raw = String(a[0]); obV = genValidity(raw, ref, false); curOb = raw.replace(/\(.*\)/, '').replace(/\b(kursuje|obowi\S*|wa[żz]ny|od|do|sezon\S*)\b.*$/i, '').replace(/^obieg\s*/i, '').trim(); continue; }
    if (nonEmpty.length > 3 && nonEmpty.every(v => /^\d{1,2}$/.test(v))) continue; // wiersz numeracji kolumn 1 2 3 …
    const nr = String(get('nr') ?? '').trim();
    if (!nr || !/\d|jazda|manewr/i.test(nr) || /σ|suma|razem/i.test(nonEmpty.join(' '))) continue;
    const row = { ob: curOb, _src: `${g.name} w.${r + 1}` };
    for (const f of ['sl', 'm1', 'rodz', 'linia', 'kurs', 'od', 'do', 'seria', 'uwagi', 'uw', 'vmax', 'ile', 'okres', 'mpu', 'dt']) { const v0 = get(f); row[f] = v0 instanceof Date ? (f === 'okres' ? `${v0.getUTCDate()}.${v0.getUTCMonth() + 1}.${v0.getUTCFullYear()}` : genTime(v0)) : String(v0 ?? '').trim(); }
    // godzina w kolumnie stacji = przesunięte kolumny w pliku: godzina do „przyj.”/„odj.”, stacja zostaje pusta (do uzupełnienia), zamiast śmieci
    for (const [f, t] of [['do', 'prz'], ['od', 'odj']]) if (/^\d{1,2}:\d{2}$/.test(row[f])) { if (map[t] == null || !String(get(t) ?? '').trim()) row['_' + t] = row[f]; row[f] = ''; }
    { const v = (row.okres && genValidity(row.okres, ref, true)) || genValidity(row.uwagi, ref, false) || obV; if (v) Object.assign(row, v); delete row.okres; }
    row.nr = nr; { const T = v => v instanceof Date ? genTime(v) : v; row.odj = T(get('odj')); row.prz = T(get('prz')); const k = get('km'); row.km = k instanceof Date ? '' : k; } if (row._odj && !String(row.odj ?? '').trim()) row.odj = row._odj; if (row._prz && !String(row.prz ?? '').trim()) row.prz = row._prz; delete row._odj; delete row._prz;
    for (const f of ['odj', 'prz']) { const v = row[f]; if (typeof v !== 'string') continue; const m = /^(.*?)\s*\b(\d{1,2}[:.]\d{2})\b\s*(.*)$/.exec(v.trim()); if (!m || !(m[1] + m[3]).trim() || /\d{1,2}[:.]\d{2}/.test(m[1] + m[3])) continue; const rest = [m[1], m[3]].filter(Boolean).join(' ').trim(); if (/[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{3,}/.test(rest)) { const tgt = !row.do ? 'do' : (f === 'odj' && !row.od ? 'od' : null); if (tgt) { row[tgt] = rest; row[f] = m[2]; } } }
    if (!row.rodz && obRodz) row.rodz = obRodz;
    if (map.rel != null && (!row.od || !row.do)) { const p = String(get('rel')).split(/\s+[–—-]\s+/); if (p.length === 2) { row.od = row.od || p[0].trim(); row.do = row.do || p[1].trim(); } }
    if (days.length) { row._days = {}; for (const [c, d] of days) { const v = String(a[c] ?? '').trim(); if (v && v !== 'X') row._days[d] = v; } }
    rows.push(row);
  }
  return { name: g.name, rows, map, headerRow: hr + 1, days: days.length, meta, noHdr: hr < 0 };
}

/* ---------- auto-poprawki + kontrola ---------- */
function genFixAndCheck(rows, log, fromFile) {
  const dict = genStations(), series = genSeries(); const fix = (r, f, a, b) => { if (String(a ?? '') !== String(b ?? '')) log.push({ lv: 'fix', ob: r.ob, nr: r.nr, txt: `${GEN_LBL[f] || f}: „${a ?? ''}” → „${b}”` }); };
  // km z istniejących planów wg relacji
  const kmOf = new Map(); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) if (r.km) { kmOf.set(gkey(r.od) + '>' + gkey(r.do), r.km); kmOf.set(gkey(r.do) + '>' + gkey(r.od), r.km); }
  for (const r of rows) {
    let v;
    v = String(r.nr).trim().replace(/\s+/g, ''); if (/^jazda|manewr/i.test(r.nr)) v = r.nr.trim(); fix(r, 'nr', r.nr, v); r.nr = v;
    if (/\*/.test(r.nr)) { v = r.nr.replace(/\s*\*\)?\s*/g, ''); fix(r, 'nr', r.nr, v); r.nr = v; if (!/paliw/i.test(r.uwagi || '')) r.uwagi = ((r.uwagi || '') + ' zjazd po paliwo').trim(); }
    v = String(r.rodz || '').toUpperCase().replace(/\s/g, ''); fix(r, 'rodz', r.rodz, v); r.rodz = v;
    v = genKurs(r.kurs); fix(r, 'kurs', r.kurs, v); r.kurs = v;
    if (v && !/^(H|A|B|C|D|E|[1-7,\-]+)$/.test(v.replace(/[\sW()]/g, ''))) log.push({ lv: 'warn', ob: r.ob, nr: r.nr, txt: `nieznane oznaczenie kursowania „${v}” – przyjęto: codziennie; sprawdź` });
    for (const f of ['odj', 'prz']) { const raw = r[f]; v = genTime(raw); if (typeof raw === 'string' || raw === '') fix(r, f, raw, v); r[f] = v; }
    for (const f of ['od', 'do']) { v = genStationFix(r[f], dict); fix(r, f, r[f], v); r[f] = v; }
    v = genSeria(r.seria, series); fix(r, 'seria', r.seria, v); r.seria = v;
    if (fromFile) { const n = parseInt(String(r.ile ?? '').trim(), 10); if (n >= 2 && n <= 6 && r.seria && !/[+\/\s,;&]|lub|albo/i.test(r.seria)) r.seria = Array(n).fill(r.seria).join('+'); } // zestawienie: „Liczba pojazdów” 2 × EN57 → EN57+EN57
    let km = typeof r.km === 'number' ? r.km : parseFloat(String(r.km ?? '').replace(',', '.'));
    if (!(km > 0)) { const k = kmOf.get(gkey(r.od) + '>' + gkey(r.do)); if (k) { log.push({ lv: 'fix', ob: r.ob, nr: r.nr, txt: `km uzupełnione z planu: ${Math.round(k * 10) / 10}` }); km = k; } }
    r.km = km > 0 ? km : 0;
    if (r.vf || r.vt || r.nx || r.vd) log.push({ lv: 'info', ob: r.ob, nr: r.nr, txt: 'okres kursowania: ' + validTxt(r) });
    if (r.vf && r.vt && r.vf > r.vt) log.push({ lv: 'warn', ob: r.ob, nr: r.nr, txt: `okres „od” po „do” (${plDate(r.vf)} > ${plDate(r.vt)}) – sprawdź` });
    if (!r.ob) log.push({ lv: 'err', ob: '?', nr: r.nr, txt: 'brak numeru obiegu – wiersz pominięty' });
    if (!r.odj || !r.prz) log.push({ lv: 'err', ob: r.ob, nr: r.nr, txt: `brak godziny ${!r.odj ? 'odjazdu' : 'przyjazdu'}` });
    else if (gMin(r.odj) == null || gMin(r.prz) == null) log.push({ lv: 'err', ob: r.ob, nr: r.nr, txt: `nieczytelna godzina: ${r.odj} / ${r.prz}` });
    if (!r.od || !r.do) log.push({ lv: 'err', ob: r.ob, nr: r.nr, txt: 'brak stacji początkowej lub końcowej' });
    else for (const f of ['od', 'do']) if (!dict.has(r[f])) log.push({ lv: 'warn', ob: r.ob, nr: r.nr, txt: `nowa / nieznana stacja: „${r[f]}”` });
    if (r.km && gMin(r.odj) != null && gMin(r.prz) != null) { let d = gMin(r.prz) - gMin(r.odj); if (d < 0) d += 1440; const vm = +r.vmax || 120; if (d > 0 && r.km >= 5 && r.km / ((d + 1) / 60) > vm * 1.1) log.push({ lv: 'warn', ob: r.ob, nr: r.nr, txt: `nierealna prędkość ${Math.round(r.km / (d / 60))} km/h (${r.km} km w ${d} min)` }); }
  }
  const out = rows.filter(r => r.ob);
  // grupowanie w obiegi, usunięcie duplikatów, kolejność chronologiczna z przejściem przez północ
  const obs = new Map(); for (const r of out) { if (!obs.has(r.ob)) obs.set(r.ob, []); obs.get(r.ob).push(r); }
  // pary kolejnych kursów, które już są w bieżącej Pracy – to stan zatwierdzony, więc tylko informacja
  const known = new Set(); try { for (const ob of curPraca().obiegi) for (let i = 1; i < ob.rows.length; i++) known.add(normNr(ob.rows[i - 1].nr) + '>' + normNr(ob.rows[i].nr)); } catch (e) {}
  const lvOf = (a, b) => known.has(normNr(a.nr) + '>' + normNr(b.nr)) ? 'info' : 'warn';
  for (const [id, L] of obs) {
    if (!fromFile) fixTechSeria(L, (r, a, b) => log.push({ lv: 'fix', ob: id, nr: r.nr, txt: `seria przejazdu technicznego wg składu obiegu: „${a}” → „${b}”` }));
    const seen = new Map();
    for (let i = L.length - 1; i >= 0; i--) { const k = [L[i].nr, L[i].odj, L[i].kurs, L[i].od, L[i].do, L[i].vf, L[i].vt, L[i].nx, L[i].vd].map(x => x ?? '').join('|'); if (seen.has(k)) { const keep = seen.get(k); if (L[i]._days) keep._days = { ...L[i]._days, ...(keep._days || {}) }; log.push({ lv: 'fix', ob: id, nr: L[i].nr, txt: 'usunięto zdublowany wiersz (wpisy pojazdów połączone)' }); L.splice(i, 1); } else seen.set(k, L[i]); }
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1], b = L[i]; if (a.kurs && b.kurs && a.kurs !== b.kurs && !/H/.test(a.kurs + b.kurs)) continue;
      if (normNr(a.nr) && normNr(a.nr) === normNr(b.nr)) continue; // ten sam pociąg: łączenie / rozłączanie składu
      if (a.do && b.od && gkey(a.do).slice(0, 6) !== gkey(b.od).slice(0, 6) && !(gMin(b.odj) != null && gMin(a.prz) != null && gMin(b.odj) < gMin(a.prz) && gMin(a.prz) - gMin(b.odj) < 720)) log.push({ lv: lvOf(a, b), ob: id, nr: b.nr, txt: `brak ciągłości: ${a.nr} kończy w „${a.do}”, a ${b.nr} rusza z „${b.od}”` });
      const pa = gMin(a.prz), ob_ = gMin(b.odj); if (pa != null && ob_ != null) { let gap = ob_ - pa; if (gap < -720) gap += 1440; if (gap < 0 && gkey(a.do).slice(0, 6) === gkey(b.od).slice(0, 6)) log.push({ lv: lvOf(a, b), ob: id, nr: b.nr, txt: `${b.nr} odjeżdża (${b.odj}) przed przyjazdem ${a.nr} (${a.prz})` }); else if (gap < (S.settings.minNawrot || 4) && /^RO|^MO/.test(b.rodz)) log.push({ lv: lvOf(a, b), ob: id, nr: b.nr, txt: `krótki nawrót ${gap} min po ${a.nr}` }); }
    }
  }
  return obs;
}

/* ---------- porównanie z istniejącą Pracą ---------- */
function genDiff(obs, target, cut) {
  const d = { add: [], chg: [], del: [], newOb: [] };
  if (!target) { for (const [id, L] of obs) { d.newOb.push(id); L.forEach(r => d.add.push({ ob: id, r })); } return d; }
  const tob = new Map(target.obiegi.map(o => [o.id, o]));
  for (const [id, L] of obs) {
    const ob = tob.get(id) || target.obiegi.find(o => gkey(o.id) === gkey(id));
    if (!ob) { d.newOb.push(id); L.forEach(r => d.add.push({ ob: id, r })); continue; }
    const used = new Set(cut ? ob.rows.filter(x => x.vt && x.vt < cut) : []); // kursy, które już się skończyły przed zmianą rozkładu – historia, nie ruszamy
    for (const r of L) {
      const m = genMatch(ob.rows, r, used);
      if (!m) { d.add.push({ ob: ob.id, r }); continue; }
      used.add(m);
      const VF = ['vf', 'vt', 'nx', 'vd'], vch = VF.some(f => String(m[f] ?? '') !== String(r[f] ?? ''));
      const ch = GEN_FIELDS.filter(f => { const a = m[f] ?? '', b = r[f] ?? ''; if (VF.includes(f)) return vch; if (b === '' && f !== 'nr') return false; if (f === 'km') return Math.abs((+a || 0) - (+b || 0)) > 0.05 && +b > 0; if (f === 'uwagi' || f === 'vmax' || f === 'ile' || f === 'linia') return b !== '' && String(a) !== String(b); return String(a) !== String(b); });
      if (ch.length) d.chg.push({ ob: ob.id, old: m, r, f: ch });
    }
    for (const x of ob.rows) if (!used.has(x)) d.del.push({ ob: ob.id, old: x });
  }
  if (cut) d.del = d.del.filter(x => !(x.old.vt && x.old.vt < cut));
  return d;
}
function genMatch(rows, r, used) { // ten sam pociąg: numer (+ kursowanie), a dla „jazda manewr.” – stacja i godzina
  const n = normNr(r.nr);
  let c = rows.filter(x => !used.has(x) && n && normNr(x.nr) === n);
  if (c.length > 1) c = c.filter(x => x.kurs === r.kurs).concat(c.filter(x => x.kurs !== r.kurs));
  if (c.length > 1) c.sort((a, b) => Math.abs((gMin(a.odj) || 0) - (gMin(r.odj) || 0)) - Math.abs((gMin(b.odj) || 0) - (gMin(r.odj) || 0)));
  if (c.length) return c[0];
  return rows.find(x => !used.has(x) && gkey(x.od) === gkey(r.od) && x.odj === r.odj) || null;
}

/* ---------- naniesienie ---------- */
function genRowFrom(r) { const o = { uid: uid() }; for (const f of GEN_FIELDS) o[f] = r[f] ?? ''; o.sl = r.sl || ''; o.m1 = ''; o.m2 = ''; o.uw = r.uw || (/paliw/i.test(r.uwagi) ? 'PALIWO' : ''); return o; }
// nowe kursy wewnątrz trwającej służby dziedziczą służbę (i maszynistę) po sąsiadach
function genFillCrew(ob, fresh) {
  ob.rows.forEach((r, i) => { if (!fresh.has(r) || r.sl) return; const a = ob.rows.slice(0, i).reverse().find(x => x.sl), b = ob.rows.slice(i + 1).find(x => x.sl); const src = a && b && a.sl === b.sl ? a : (a && !b ? a : null); if (src) { r.sl = src.sl; r.m1 = src.m1; r.m2 = src.m2; r.carry = true; } });
}
/* ---------- zakładki wg pliku: miesiące × kalendarz (H – codziennie, jedna zakładka; D / C – osobno) ---------- */
function genPlanTabs(R, from, to) {
  const all = [...R.obs.values()].flat(); const tabs = [];
  for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = monNext(m)) {
    const pf = `${m}-01` < from ? from : `${m}-01`, pt = monLast(m) > to ? to : monLast(m);
    const dates = []; for (let d = pf; d <= pt; d = addDays(d, 1)) dates.push(d);
    const runs = all.filter(r => dates.some(d => runsOn(r, d))); if (!runs.length) continue;
    const daily = runs.every(r => { const c = String(r.kurs || '').toUpperCase().replace(/[\s()]/g, ''); return !c || c === 'H'; });
    const cals = daily ? ['H'] : ['D', 'C'].filter(cal => calDates(cal, pf, pt).some(d => runs.some(r => runsOn(r, d))));
    for (const cal of cals) tabs.push({ m, from: pf, to: pt, cal, name: `${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}` + (cal === 'H' ? '' : ` w (${cal})`) });
  }
  return tabs;
}
function genNewPraca(R, o) { // o: { name, from, to, cal }
  const crew = new Map(); for (const q of S.prace) if (q.cal === o.cal || o.cal === 'H' || q.cal === 'H') for (const ob of q.obiegi) for (const r of ob.rows) if (r.sl && normNr(r.nr)) crew.set(normNr(r.nr), r);
  const dates = calDates(o.cal, o.from, o.to);
  const obiegi = [];
  for (const [id, L] of R.obs.entries()) {
    const keep = L.filter(r => dates.some(d => runsOn(r, d))); if (!keep.length) continue;
    const ob = { id, rows: keep.map(r => { const x = genRowFrom(r); const c = normNr(r.nr) && crew.get(normNr(r.nr)); if (!x.sl && c) { x.sl = c.sl; x.m1 = c.m1; x.m2 = c.m2; x.carry = true; } x._src = r; return x; }) };
    obiegi.push(ob);
  }
  const p = { id: uid(), name: o.name, from: o.from, to: o.to, cal: o.cal, obiegi, cells: {}, source: 'Generator: ' + R.files.join(', '), created: new Date().toISOString() };
  for (const ob of obiegi) for (const x of ob.rows) { const dd = x._src._days; delete x._src; if (dd) for (const [d, v] of Object.entries(dd)) if (d >= o.from && d <= o.to) setCellRaw(p, x.uid, d, v); }
  return p;
}
// miesiące, do których rozkład wchodzi od razu: te, które już są w programie, bieżący i pierwszy miesiąc pliku
function genTabsNow(tabs) {
  const have = new Set(S.prace.map(q => q.from.slice(0, 7))), now = todayIso().slice(0, 7), first = tabs.length ? tabs[0].m : now;
  return tabs.filter(t => have.has(t.m) || t.m === now || t.m === first);
}
// puste zakładki przyszłych miesięcy (bez żadnego wpisu), założone automatycznie albo z poprzedniego wczytania – rozkład je zastępuje
function genDropEmptyFuture(tabs) {
  const now = todayIso().slice(0, 7), first = tabs.length ? tabs[0].m : now, lim = first > now ? first : now, out = [];
  const used = q => Object.values(q.cells || {}).some(c => c && Object.keys(c).length);
  const cov = new Set(tabs.map(t => t.m)); /* 10.32: tylko miesiące, które nowy plik obejmuje – plik na kawałek okresu nie kasuje zaplanowanych dalszych miesięcy */
  for (const q of [...S.prace]) if (q.from.slice(0, 7) > lim && cov.has(q.from.slice(0, 7)) && (q.auto || /^Generator/.test(q.source || '')) && !used(q) && S.prace.length > 1) { S.prace = S.prace.filter(z => z !== q); out.push(q.name); }
  return out;
}
// rozkład na dalsze miesiące – zapamiętany; Praca na kolejny miesiąc zakłada się z niego (5 dni przed końcem miesiąca, jak zawsze)
function genStorePlan(R, later, only) {
  if (only) { later = later.filter(t => t.cal === only); if (!later.length) return; const from = later[0].from, to = later[later.length - 1].to; const obs = [...R.obs].map(([id, L]) => [id, L.filter(r => !r.vt || r.vt >= from).map(r => { const o = {}; for (const f of GEN_FIELDS) if (r[f] != null && r[f] !== '') o[f] = r[f]; return o; })]).filter(([, L]) => L.length); S.planFileCal = { ...(S.planFileCal || {}), [only]: { files: R.files, from, to, at: new Date().toISOString(), obs } }; return; } // „tylko D / tylko C” – plan na dalsze miesiące tylko dla tego kalendarza
  if (!later.length) { if (S.planFile && S.planFile.to < todayIso()) delete S.planFile; return; }
  const from = later[0].from, to = later[later.length - 1].to;
  const obs = [...R.obs].map(([id, L]) => [id, L.filter(r => !r.vt || r.vt >= from).map(r => { const o = {}; for (const f of GEN_FIELDS) if (r[f] != null && r[f] !== '') o[f] = r[f]; return o; })]).filter(([, L]) => L.length);
  S.planFile = { files: R.files, from, to, at: new Date().toISOString(), obs };
}
/* 10.23: obiegi Chojnic bez dojazdu do Gdyni / na Hel nie należą do PRS Gdynia – nie wchodzą do Pracy (jak w naprawie po starym wczytaniu) */
function genHomeR(R) {
  const home = /gdyni|\bhel\b|w[łl]adys[łl]aw|wejherow|\breda\b|rumia|puck|jastarn|gda[nń]sk|sopot|kartuz|somonin|ko[śs]cierzyn|l[eę]bork|s[łl]upsk/i;
  const obs = new Map(); for (const [id, L] of R.obs) { const st = L.map(r => (r.od || '') + ' ' + (r.do || '')).join(' '); if (/chojnic|krzy[zż]|pi[łl]a/i.test(st) && !home.test(st)) continue; obs.set(id, L); }
  return { ...R, obs };
}
function genApplyAuto(opt) {
  const R = genHomeR(GEN.res); const before = JSON.stringify(S.prace); const curBefore = S.cur;
  const all0 = genPlanTabs(R, opt.from, opt.to), only = opt.only === 'D' || opt.only === 'C' ? opt.only : null; const all = only ? all0.filter(t => t.cal === only) : all0; if (!all.length) { if (only) { toast(`W pliku nie ma kursów kalendarza ${only} w tym okresie`, 'warn'); return; } toast('W tym okresie żaden kurs z pliku nie kursuje', 'warn'); return; }
  const removed = genDropEmptyFuture(all);
  const tabs = all.slice(), later = []; /* 10.23: od razu cała Praca na wszystkie miesiące z pliku (np. 13.12–13.03 → grudzień, styczeń, luty, marzec) */
  genStorePlan(R, all.length && (!S.planFile || all[all.length - 1].to > S.planFile.to) ? all : later, only); if (!only && S.planFileCal) delete S.planFileCal; /* 10.32: nowy rozkład sięgający dalej = zapamiętany (ważność dalszych miesięcy); korekta w środku okresu nie nadpisuje */
  const made = [], merged = [], doneH = new Set();
  for (const t of tabs) {
    // puste miesiące założone automatycznie (bez wpisów taboru) w tym okresie – zastępuje je rozkład z pliku
    for (const q of S.prace.filter(q => q.auto === t.m && q.from <= t.to && q.to >= t.from && !Object.keys(q.cells || {}).length && !tabs.some(x => x.m === t.m && x.cal === q.cal))) { S.prace = S.prace.filter(z => z !== q); removed.push(q.name); }
    const ex = S.prace.find(q => (q.cal === t.cal || q.cal === 'H') && q.from <= t.to && q.to >= t.from && q.from.slice(0, 7) === t.m);
    if (only && ex && ex.cal !== only) continue; // „tylko D / tylko C” – inne zakładki zostają bez zmian
    if (ex && ex.cal === 'H' && t.cal !== 'H') { if (doneH.has(ex)) continue; doneH.add(ex); } // arkusz „codziennie” – plik D i C nanosimy raz, razem
    const tcal = ex && ex.cal === 'H' ? 'H' : t.cal;
    const dts = calDates(tcal, t.from, t.to); const Rf = { ...R, obs: new Map([...R.obs].map(([id, L]) => [id, L.filter(r => dts.some(d => runsOn(r, d)))]).filter(([, L]) => L.length)) };
    if (ex) {
      delete ex.auto; delete ex.autoInfo; for (const ob of ex.obiegi) delete ob.prop; // po wczytaniu rozkładu – bez podpowiedzi pojazdów z poprzedniego miesiąca
      const cut = R.meta && R.meta.from;
      if (!Object.keys(ex.cells || {}).length && (!cut || cut <= ex.from)) { // arkusz bez wpisów (np. założony automatycznie) – cały w nowym rozkładzie
        const np = genNewPraca(R, { ...t, from: ex.from < t.from ? ex.from : t.from, to: ex.to > t.to ? ex.to : t.to, cal: ex.cal });
        ex.obiegi = np.obiegi; ex.cells = np.cells; ex.source = np.source; delete ex.auto; delete ex.autoInfo; merged.push(ex.name); continue; }
      genMergeInto(ex, Rf, { addOb: true, del: !!opt.del, replace: true, cut }); if (ex.from > t.from) ex.from = t.from; if (ex.to < t.to) ex.to = t.to; merged.push(ex.name); continue; }
    const p = genNewPraca(R, t); S.prace.push(p); made.push(p.name);
  }
  S.prace.sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : (a.cal || '').localeCompare(b.cal || ''));
  const first = S.prace.find(q => q.name === (made[0] || merged[0])); if (first) S.cur = first.id;
  genAfterApply({ mode: 'new', quiet: true }, first || S.prace[0], before, curBefore);
  if (later.length) try { const mm = ensureMonths(S); if (mm.length) MECH.invalidate(); } catch (e) {}
  toast(`Rozkład z pliku: ${made.length ? 'nowe zakładki – ' + made.join(', ') : ''}${merged.length ? (made.length ? ' · ' : '') + 'zaktualizowane – ' + merged.join(', ') : ''}${removed.length ? ' · usunięte puste: ' + removed.join(', ') : ''}${later.length ? ` · kolejne miesiące (${[...new Set(later.map(t => MONTHS[+t.m.slice(5) - 1]))].join(', ')}) program założy sam z tego rozkładu w swoim czasie` : ''} (Ctrl+Z cofa)`, 'ok');
}
function genApply(opt) {
  const R = GEN.res; if (!R) return;
  try { if (typeof snapPut === 'function') snapPut('imp', 'Przed wczytaniem rozkładu', JSON.parse(JSON.stringify(S))).catch(() => { }); } catch (e) { }
  if (opt.mode === 'new' && opt.cal === 'AUTO') return genApplyAuto(opt);
  const before = JSON.stringify(S.prace); const curBefore = S.cur;
  let p;
  if (opt.mode === 'new') {
    const crew = new Map(); for (const q of S.prace) if (q.cal === opt.cal) for (const ob of q.obiegi) for (const r of ob.rows) if (r.sl && normNr(r.nr)) crew.set(normNr(r.nr), r);
    const obiegi = [...R.obs.entries()].map(([id, L]) => { const ob = { id, rows: L.map(r => { const o = genRowFrom(r); const c = normNr(r.nr) && crew.get(normNr(r.nr)); if (!o.sl && c) { o.sl = c.sl; o.m1 = c.m1; o.m2 = c.m2; o.carry = true; } return o; }) }; return ob; });
    p = { id: uid(), name: opt.name, from: opt.from, to: opt.to, cal: opt.cal, obiegi, cells: {}, source: 'Generator: ' + R.files.join(', '), created: new Date().toISOString() };
    for (const ob of obiegi) { const L = R.obs.get(ob.id); ob.rows.forEach((o, i) => { const dd = L[i]._days; if (dd) for (const [d, v] of Object.entries(dd)) setCellRaw(p, o.uid, d, v); }); }
    S.prace.push(p); S.cur = p.id;
    return genAfterApply(opt, p, before, curBefore);
  } else {
    const p0 = S.prace.find(x => x.id === opt.target); if (!p0) return;
    const M = R.meta || {};
    // pełny plan obiegów (okres pliku obejmuje całą zakładkę) – zawsze ta sama droga co „Automatycznie wg pliku”: 1:1, bez dubli, bez zakładania dalszych miesięcy
    if (M.from && M.to && daysBetween(M.from, M.to) >= 27 && M.from <= p0.to && M.to >= p0.from) return genApplyAuto({ from: M.from, to: M.to, del: !!opt.del, only: opt.only }); // plan na cały okres rozkładu (≥ 4 tygodnie), także gdy zaczyna się w środku miesiąca
    // plik obejmuje dalsze miesiące, których jeszcze nie ma – załóż je (kopia obiegów)
    // dalszych miesięcy NIE zakładamy – program zakłada je sam (5 dni przed końcem miesiąca); dodatek trafia do zakładek, które już są
    const targets = (opt.multi || M.from) ? S.prace.filter(x => (x.cal === p0.cal || x.from <= p0.to && x.to >= p0.from || x.from > p0.to) && x.to >= p0.from && (!M.from || x.to >= M.from) && (!M.to || x.from <= M.to)) : [p0];
    if (!targets.includes(p0)) targets.unshift(p0);
    if (opt.only && !targets.some(x => x.cal === opt.only)) { toast(`Wybrana Praca nie jest z kalendarza ${opt.only} – wybierz zakładkę (${opt.only}) albo „wszystko”`, 'warn'); return; }
    for (const tp of targets.filter(x => !opt.only || x.cal === opt.only)) { const dts = calDates(tp.cal, tp.from, tp.to); const Rf = { ...R, obs: new Map([...R.obs].map(([id, L]) => [id, L.filter(r => dts.some(d => runsOn(r, d)))]).filter(([, L]) => L.length)) }; genMergeInto(tp, Rf, opt); }
    p = p0; S.cur = p0.id;
  }
  genAfterApply(opt, p, before, curBefore);
}
function genMergeInto(p, R, opt) {
  {
    const inP = d => d >= p.from && d <= p.to;
    if (opt.replace && opt.cut && opt.cut > p.to) return; // arkusz kończy się przed nowym rozkładem – zostaje bez zmian
    // nowy rozkład od dnia „cut” w środku arkusza: do cut-1 jeżdżą stare kursy, od cut – nowe (okresy kursowania w wierszach)
    const cut = opt.cut && opt.cut > p.from && opt.cut <= p.to ? opt.cut : null, cutPrev = cut && addDays(cut, -1);
    const D = genDiff(R.obs, p, cut); const fresh = new Set();
    if (opt.replace) { // obiegi nieobecne w nowym rozkładzie też się kończą
      const inFile = new Set([...R.obs.keys()].map(gkey)); for (const ob of p.obiegi) if (!inFile.has(gkey(ob.id))) for (const x of ob.rows) if (!(cut && x.vt && x.vt < cut)) D.del.push({ ob: ob.id, old: x });
    }
    if (cut) for (const c of D.chg) {
      const old = c.old, ob = p.obiegi.find(o => o.rows.includes(old)); if (!ob) continue;
      if (old.vf && old.vf >= cut) continue; // stary wiersz i tak zaczyna się po zmianie – zmieniamy go w miejscu
      const cp = JSON.parse(JSON.stringify(old)); cp.uid = uid(); cp.vt = old.vt && old.vt < cutPrev ? old.vt : cutPrev;
      ob.rows.splice(ob.rows.indexOf(old), 0, cp);
      const C = p.cells[old.uid]; if (C) for (const d of Object.keys(C)) if (d < cut) { (p.cells[cp.uid] ||= {})[d] = C[d]; delete C[d]; }
      if (!c.r.vf || c.r.vf < cut) c.r = { ...c.r, vf: cut }; if (!c.f.includes('vf')) c.f.push('vf');
    }
    for (const c of D.chg) for (const f of c.f) { const v = c.r[f]; if (v == null || v === '') { if (['vf', 'vt', 'nx', 'vd'].includes(f)) delete c.old[f]; else c.old[f] = ''; } else c.old[f] = v; }
    for (const c of D.chg) if (!c.old.uw && /paliw/i.test(c.old.uwagi || '')) c.old.uw = 'PALIWO'; // „*)” w pliku = zjazd po paliwo → UWAGI PRZEJŚCIA
    { const inF = new Set([...R.obs.keys()].map(gkey)); for (const ob of p.obiegi) if (inF.has(gkey(ob.id))) for (const x of ob.rows) if (x.fix && x.nr !== '?') delete x.fix; } /* plan z pliku zastępuje stare oznaczenia „!” ze Szkicu */
    const timed = new Set(D.chg.filter(c => c.f.includes('odj')).map(c => c.ob)); // zmienione godziny – kolejność kursów wg nowego rozkładu (służby i maszyniści zostają)
    for (const a of D.add) {
      let ob = p.obiegi.find(o => o.id === a.ob); if (!ob) { if (!opt.addOb) continue; ob = { id: a.ob, rows: [] }; p.obiegi.push(ob); }
      const o = genRowFrom(a.r); if (cut && (!o.vf || o.vf < cut)) o.vf = cut; fresh.add(o); ob.rows.push(o);
      if (a.r._days) for (const [d, v] of Object.entries(a.r._days)) if (inP(d) && (!cut || d >= cut)) setCellRaw(p, o.uid, d, v);
    }
    if (opt.del || opt.replace) for (const x of D.del) {
      const ob = p.obiegi.find(o => o.id === x.ob); if (!ob) continue;
      if (cut && !(x.old.vf && x.old.vf >= cut)) { if (!x.old.vt || x.old.vt > cutPrev) x.old.vt = cutPrev; const C = p.cells[x.old.uid]; if (C) { const nx = [...fresh].find(o => normNr(o.nr) && normNr(o.nr) === normNr(x.old.nr) && ob.rows.includes(o)) || [...fresh].find(o => normNr(o.nr) && normNr(o.nr) === normNr(x.old.nr)); if (nx) for (const d of Object.keys(C)) if (d >= cut) { const T = (p.cells[nx.uid] ||= {}); if (T[d] == null || T[d] === '') T[d] = C[d]; delete C[d]; } } continue; } /* wpisy od dnia zmiany przechodzą na ten sam pociąg w nowym rozkładzie; gdy go nie ma – zostają zachowane */ // kursuje do dnia przed zmianą rozkładu
      ob.rows = ob.rows.filter(r => r !== x.old); delete p.cells[x.old.uid];
    }
    if (opt.replace) p.obiegi = p.obiegi.filter(o => o.rows.length);
    // kolejność kursów wg godzin (z przejściem przez północ), służby dla nowych kursów
    for (const ob of p.obiegi) {
      let off = 0, prev = null; const ab = new Map(); for (const r of ob.rows) { const m = gMin(r.odj); if (m == null) { ab.set(r, prev ?? 0); continue; } if (prev != null && m + off < prev - 720) off += 1440; prev = m + off; ab.set(r, m + off); }
      if ([...fresh].some(r => ob.rows.includes(r)) || timed.has(ob.id)) { ob.rows.sort((a, b) => ab.get(a) - ab.get(b)); genFillCrew(ob, fresh); }
    }
    p.source = (p.source ? p.source + ' + ' : '') + 'dodatek: ' + R.files.join(', ');
  }
}
function genAfterApply(opt, p, before, curBefore) {
  save(); MECH.invalidate(); G.fitW = {};
  const label = opt.mode === 'new' ? `Generator: nowa Praca „${p.name}”` : `Generator: dodatek do „${p.name}”${opt.multi ? ' i kolejnych miesięcy' : ''}`;
  const after = JSON.stringify(S.prace); const curAfter = S.cur;
  const put = (js, cur) => { S.prace = JSON.parse(js); S.cur = cur; if (S.tab && /^p:/.test(S.tab) && !S.prace.some(q => 'p:' + q.id === S.tab)) S.tab = 'p:' + cur; save(); MECH.invalidate(); renderAll(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before, curBefore), redo: () => put(after, curAfter) }); redoStack.length = 0;
  S.tab = 'p:' + S.cur; logChange(label); renderAll(); showView('grid');
  if (!opt.quiet) toast(label + ' – gotowe (Ctrl+Z cofa)', 'ok');
  if (typeof mapAutoAfterImport === 'function') setTimeout(() => mapAutoAfterImport(), 800);
}

/* ---------- kontrola bieżącej Pracy (bez pliku) ---------- */
function genCheckCurrent() {
  const p = curPraca(); const rows = []; for (const ob of p.obiegi) for (const r of ob.rows) rows.push({ ...r, ob: ob.id, _ref: r });
  const log = []; const obs = genFixAndCheck(rows, log);
  GEN.res = { files: ['bieżąca Praca: ' + p.name], obs, log, self: p, sig: JSON.stringify(p.obiegi) };
  genRender();
}
function genApplySelfFixes() {
  const R = GEN.res; if (!R || !R.self) return; const p = R.self;
  if (!S.prace.includes(p) || p !== curPraca() || JSON.stringify(p.obiegi) !== R.sig) { genCheckCurrent(); toast('Praca zmieniła się od sprawdzenia – sprawdzono ją ponownie. Przejrzyj wynik i nanieś jeszcze raz.', 'warn'); return; }
  const before = JSON.stringify(S.prace);
  let n = 0;
  for (const [id, L] of R.obs) { const ob = p.obiegi.find(o => o.id === id); if (!ob) continue; for (const r of L) { const t = r._ref; for (const f of GEN_FIELDS) if (String(t[f] ?? '') !== String(r[f] ?? '')) { t[f] = r[f]; n++; } } const keep = new Set(L.map(r => r._ref)); const order = L.map(r => r._ref); const rest = ob.rows.filter(r => !keep.has(r)); ob.rows = [...order]; if (rest.length) n += rest.length; for (const r of rest) delete p.cells[r.uid]; }
  save(); MECH.invalidate();
  const after = JSON.stringify(S.prace); const put = js => { S.prace = JSON.parse(js); save(); MECH.invalidate(); renderAll(); };
  undoStack.push({ label: 'Generator: poprawki Pracy', custom: true, snap: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0;
  S.tab = 'p:' + p.id; logChange(`Generator: ${n} poprawek w „${p.name}”`); renderAll(); showView('grid'); toast(`Naniesiono ${n} poprawek (Ctrl+Z cofa)`, 'ok');
}

/* ---------- obiegi innych sekcji (Chojnice): wczytujemy tylko te, które dojeżdżają w rejon Gdyni (tur Chojnice – Hel) ---------- */
const GEN_HOME = /gdyni|\bhel\b|w[łl]adys[łl]aw|wejherow|\breda\b|rumia|puck|jastarn/i;
function genDropForeign(obs, log) {
  const drop = [];
  for (const [id, L] of obs) {
    const own = L.map(r => String(r.mpu || '') + ' ' + String(r.dt || '')).join(' ');
    if (!/chojnic/i.test(own) || /gdyni/i.test(L.map(r => r.mpu || '').join(' '))) continue; // obieg z Gdyni (punkt utrzymania Gdynia) zostaje zawsze
    if (L.some(r => GEN_HOME.test(r.od || '') || GEN_HOME.test(r.do || ''))) { log.push({ lv: 'info', ob: id, nr: '', txt: 'obieg Chojnic dojeżdżający do Gdyni / na Hel – wczytany' }); continue; }
    obs.delete(id); drop.push(id);
  }
  if (drop.length) log.push({ lv: 'info', ob: '', nr: '', txt: `Pominięte obiegi Chojnic (nie dojeżdżają do Gdyni): ${drop.join(', ')}` });
  for (const L of obs.values()) for (const r of L) { delete r.mpu; delete r.dt; }
}
/* ---------- wgranie plików ---------- */
const genBusy = t => { const o = document.getElementById('genOut'); if (o) o.innerHTML = `<div class="gbusy">⏳ ${esc(t)}</div>`; };
async function genLoad(files) {
  if (GEN.loading) { toast('Poczekaj – poprzedni plik jeszcze się wczytuje', 'warn'); return; }
  GEN.loading = true; try { return await genLoad_(files); } finally { GEN.loading = false; }
}
async function genLoad_(files) {
  genBusy('Wczytuję plik… (duży PDF może potrwać kilkanaście sekund)'); await new Promise(r => setTimeout(r, 30));
  const all = []; const log = []; const names = []; let meta = null;
  GEN.skipped = [];
  for (const f of files) {
    try { const x = await genReadFile(f); names.push(f.name); const anyHdr = x.sheets.some(s => !s.noHdr); for (const sh of x.sheets) { { const okT = v => v instanceof Date || /\d{1,2}[:.]\d{2}/.test(String(v ?? '')); const n = sh.rows.length, good = sh.rows.filter(r => okT(r.odj) || okT(r.prz) || /\d{1,2}[:.]\d{2}/.test(String(r.od ?? '') + ' ' + String(r.do ?? ''))).length; if (!n || good < Math.max(1, n * 0.2)) { log.push({ lv: 'info', ob: '', nr: '', txt: `${f.name} › ${sh.name}: pominięty (to nie jest tabela rozkładu: ${good}/${n} wierszy z godzinami)` }); continue; } }
        if (anyHdr && sh.noHdr) { log.push({ lv: 'info', ob: '', nr: '', txt: `${f.name} › ${sh.name}: pominięty (brak nagłówka rozkładu)` }); continue; } if (sh.meta) for (const r of sh.rows) if (!r.vf && !r.vt && !r.vd) { r.vf = sh.meta.from; r.vt = sh.meta.to; } // kilka arkuszy z różnymi okresami (Czerwiec, Lipiec…)
        if (sh.meta) meta = meta ? { from: sh.meta.from < meta.from ? sh.meta.from : meta.from, to: sh.meta.to > meta.to ? sh.meta.to : meta.to } : { ...sh.meta }; all.push(...sh.rows); log.push({ lv: 'info', ob: '', nr: '', txt: `${f.name} › ${sh.name}: ${sh.rows.length} kursów${sh.headerRow ? ` (nagłówek w wierszu ${sh.headerRow})` : ''}${sh.days ? `, ${sh.days} kolumn dni` : ''}` }); } }
    catch (e) { log.push({ lv: 'err', ob: '', nr: '', txt: `${f.name}: ${e.message || e}` }); }
  }
  if (GEN.skipped.length) log.push({ lv: 'info', ob: '', nr: '', txt: 'Pominięte ukryte arkusze (stare plany): ' + GEN.skipped.join(', ') });
  genBusy('Sprawdzam i poprawiam kursy…'); await new Promise(r => setTimeout(r, 0));
  if (!all.length) { GEN.res = { files: names, obs: new Map(), log }; genRender(); toast('Nie znaleziono kursów w pliku', 'warn'); return; }
  const obs = genFixAndCheck(all, log, true); // z pliku: treść 1:1 (bez przestawiania serii przejazdów technicznych)
  genDropForeign(obs, log);
  GEN.res = { files: names, obs, log, meta };
  genRender();
}

/* ---------- widok ---------- */
function genRender() {
  const host = $('#genOut'); if (!host) return; const R = GEN.res; host.innerHTML = '';
  if (!R) return;
  const cnt = lv => R.log.filter(x => x.lv === lv).length;
  const nKurs = [...R.obs.values()].reduce((a, L) => a + L.length, 0);
  const calGuess = (() => { const c = {}; for (const L of R.obs.values()) for (const r of L) c[r.kurs] = (c[r.kurs] || 0) + 1; return (c.C || 0) > (c.D || 0) ? 'C' : (c.H || 0) > (c.D || 0) ? 'H' : 'D'; })();
  host.append(h('div', { class: 'gsum' },
    h('div', { class: 'gk' }, h('b', {}, String(R.obs.size)), h('span', {}, 'obiegów')), h('div', { class: 'gk' }, h('b', {}, String(nKurs)), h('span', {}, 'kursów')),
    h('div', { class: 'gk ok' }, h('b', {}, String(cnt('fix'))), h('span', {}, 'auto-poprawek')), h('div', { class: 'gk warn' }, h('b', {}, String(cnt('warn'))), h('span', {}, 'ostrzeżeń')), h('div', { class: 'gk err' }, h('b', {}, String(cnt('err'))), h('span', {}, 'błędów'))));
  // zmiany względem wybranej Pracy
  const tabs = h('div', { class: 'gtabs' }); const body = h('div', { class: 'gbody' });
  const show = k => { $$('.gtabs button', host).forEach(b => b.classList.toggle('on', b.dataset.k === k)); body.innerHTML = ''; body.append(pane[k]()); };
  const lst = (arr, f) => { const t = h('div', { class: 'glist' }); arr.slice(0, 600).forEach(x => t.append(f(x))); if (arr.length > 600) t.append(h('div', { class: 'muted' }, `… i ${arr.length - 600} więcej`)); if (!arr.length) t.append(h('div', { class: 'muted' }, 'Brak.')); return t; };
  const logRow = x => h('div', { class: 'gl ' + x.lv }, h('i', {}, { fix: '✔', warn: '⚠', err: '✖', info: 'ℹ' }[x.lv]), h('b', {}, [x.ob, x.nr].filter(Boolean).join(' · ')), h('span', {}, x.txt));
  let target = R.self ? R.self.id : (S.prace.find(p => p.id === S.cur) || S.prace[0]).id;
  if (!R.self && R.meta && R.meta.from) { const c = R.meta.cal || null; const hit = S.prace.find(p => (!c || p.cal === c) && p.from <= R.meta.from && p.to >= R.meta.from); if (hit) target = hit.id; }
  const pane = {
    fix: () => lst(R.log.filter(x => x.lv === 'fix'), logRow),
    err: () => lst(R.log.filter(x => x.lv === 'err' || x.lv === 'warn'), logRow),
    info: () => lst(R.log.filter(x => x.lv === 'info'), logRow),
    diff: () => { const p = S.prace.find(x => x.id === target); const D = genDiff(R.obs, p); const t = h('div', { class: 'glist' });
      t.append(h('div', { class: 'gdh' }, `Porównanie z „${p ? p.name : '—'}”: +${D.add.length} nowych · ~${D.chg.length} zmienionych · −${D.del.length} nieobecnych w pliku${D.newOb.length ? ` · nowe obiegi: ${D.newOb.join(', ')}` : ''}`));
      D.add.slice(0, 300).forEach(x => t.append(h('div', { class: 'gl add' }, h('i', {}, '+'), h('b', {}, `${x.ob} · ${x.r.nr}`), h('span', {}, `${x.r.od} ${x.r.odj} → ${x.r.do} ${x.r.prz} (${x.r.kurs})`))));
      D.chg.slice(0, 300).forEach(x => t.append(h('div', { class: 'gl chg' }, h('i', {}, '~'), h('b', {}, `${x.ob} · ${x.r.nr}`), h('span', {}, x.f.map(f => `${GEN_LBL[f]}: ${x.old[f] || '—'} → ${x.r[f] || '—'}`).join(' · ')))));
      D.del.slice(0, 300).forEach(x => t.append(h('div', { class: 'gl del' }, h('i', {}, '−'), h('b', {}, `${x.ob} · ${x.old.nr}`), h('span', {}, `${x.old.od} ${x.old.odj} → ${x.old.do} ${x.old.prz}`))));
      return t; },
    prev: () => { const t = h('div', { class: 'gprev' }); for (const [id, L] of [...R.obs.entries()].slice(0, 60)) { t.append(h('div', { class: 'gpo' }, id)); const tb = h('table', { class: 'tbl' }); tb.innerHTML = '<tr><th>rodz</th><th>nr</th><th>kurs</th><th>od</th><th>odj</th><th>do</th><th>prz</th><th>km</th><th>seria</th></tr>' + L.map(r => `<tr><td>${esc(r.rodz)}</td><td><b>${esc(r.nr)}</b></td><td>${esc(r.kurs)}</td><td>${esc(r.od)}</td><td>${esc(r.odj)}</td><td>${esc(r.do)}</td><td>${esc(r.prz)}</td><td>${r.km ? Math.round(r.km * 10) / 10 : ''}</td><td>${esc(r.seria)}</td></tr>`).join(''); t.append(tb); } return t; },
  };
  [['diff', 'Zmiany'], ['fix', `Auto-poprawki (${cnt('fix')})`], ['err', `Błędy i ostrzeżenia (${cnt('err') + cnt('warn')})`], ['prev', 'Podgląd'], ['info', 'Pliki i uwagi']].forEach(([k, t]) => tabs.append(h('button', { class: 'btn sm', 'data-k': k, onclick: () => show(k) }, t)));
  // panel naniesienia
  const act = h('div', { class: 'gact' });
  if (R.self) {
    act.append(h('button', { class: 'btn pri', onclick: genApplySelfFixes }, `✔ Nanieś ${cnt('fix')} auto-poprawek do „${R.self.name}”`));
  } else if (R.obs.size) {
    const today = todayIso(); const M = R.meta || {};
    const nm = h('input', { class: 'inp', value: `${MONTHS[+((M.from || today).slice(5, 7)) - 1]} ${(M.from || today).slice(0, 4)} w (${M.cal || calGuess}) – generator`, style: 'width:260px' });
    const fr = h('input', { class: 'inp', type: 'date', value: M.from || today }), to = h('input', { class: 'inp', type: 'date', value: M.to || today.slice(0, 8) + '28' });
    const auto = genPlanTabs(R, M.from || today, M.to || monLast(today.slice(0, 7)));
    const cal = h('select', { class: 'inp', onchange: () => { nm.disabled = cal.value === 'AUTO'; }, html: `<option value="AUTO" selected>Automatycznie wg pliku (zalecane)</option>` + Object.entries(CAL_LABEL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('') });
    const autoInfo = h('div', { class: 'muted gauto' });
    const upd = () => { const t = fr.value && to.value && to.value >= fr.value ? genPlanTabs(R, fr.value, to.value) : []; autoInfo.textContent = cal.value === 'AUTO' ? (t.length ? (() => { return 'Rozkład wejdzie od razu do: ' + t.map(x => x.name + ` (${plDate(x.from).slice(0, 5)}–${plDate(x.to).slice(0, 5)})`).join(', ') + ' · wcześniejsze dni i miesiące zostają bez zmian'; /* 10.32: zgodnie z tym, co robi przycisk (od 10.23 wszystkie miesiące od razu) */ })() : 'W tym okresie żaden kurs z pliku nie kursuje') : ''; };
    void auto;
    const tg = h('select', { class: 'inp', onchange: e => { target = e.target.value; show('diff'); }, html: S.prace.map(p => `<option value="${esc(p.id)}"${p.id === target ? ' selected' : ''}>${esc(p.name)}</option>`).join('') });
    const onlyS = h('select', { class: 'inp', title: 'Które zakładki ma zmienić wczytany plik', html: '<option value="">wszystko (D i C)</option><option value="D">tylko D (dni robocze)</option><option value="C">tylko C (soboty, niedziele, święta)</option>' }); GEN.only = ''; onlyS.addEventListener('change', () => { GEN.only = onlyS.value; });
    const delC = h('input', { type: 'checkbox' }), addC = h('input', { type: 'checkbox', checked: true }), mulC = h('input', { type: 'checkbox', checked: true });
    act.append(
      h('div', { class: 'gmode gonly' }, h('label', { class: 'ufield' }, h('span', {}, '📅 Wczytaj do'), onlyS), h('span', { class: 'muted' }, ' wszystko albo tylko D / tylko C – pozostałe zakładki zostają bez zmian (dotyczy ① i ②)')),
      h('div', { class: 'gmode' }, h('h4', {}, '① Dodatek do istniejącej Pracy'), h('p', { class: 'muted' }, 'Zmienia godziny, relacje i serie wg pliku; dodaje nowe kursy (z ciągłością służby), zachowuje tabor w dniach, służby, maszynistów i formatowanie.'),
        h('label', { class: 'ufield' }, h('span', {}, 'Praca'), tg),
        h('label', { class: 'gchk' }, delC, ' usuń kursy nieobecne w pliku (tylko w obiegach z pliku)'), h('label', { class: 'gchk' }, addC, ' dodaj nowe obiegi z pliku'),
        h('label', { class: 'gchk' }, mulC, ' nanieś też na kolejne miesiące tego kalendarza (i załóż brakujące wg dat w pliku)'),
        h('button', { class: 'btn pri', onclick: async () => { if (cnt('err') && !(await uiConfirm(`Plik ma ${cnt('err')} błędów (zob. zakładkę). Nanieść mimo to?`))) return; genApply({ mode: 'merge', target, del: delC.checked, addOb: addC.checked, multi: mulC.checked, only: GEN.only }); } }, '✔ Nanieś dodatek')),
      h('div', { class: 'gmode' }, h('h4', {}, '② Nowe zakładki z pliku (np. nowy rozkład, sezon)'), h('p', { class: 'muted' }, 'Program sam odczyta z pliku dni i okresy kursowania: gdy wszystkie pociągi jeżdżą codziennie – jedna zakładka na miesiąc, gdy osobno dni robocze i weekendy – zakładki (D) i (C); okres dłuższy niż miesiąc – zakładki na każdy miesiąc. Kursy jeżdżące tylko w części okresu (np. od 20.06, sezon do 24.06) mają X w pozostałe dni. Istniejące zakładki tego miesiąca są aktualizowane (tabor, służby i maszyniści zostają), puste zakładki założone automatycznie są zastępowane.'),
        h('label', { class: 'ufield' }, h('span', {}, 'Nazwa'), nm), h('label', { class: 'ufield' }, h('span', {}, 'Od – do'), h('span', {}, fr, ' – ', to)), h('label', { class: 'ufield' }, h('span', {}, 'Kalendarz'), cal), autoInfo,
        h('button', { class: 'btn', onclick: async () => { if (!fr.value || !to.value || to.value < fr.value) { toast('Podaj poprawny zakres dat', 'warn'); return; } if (cnt('err') && !(await uiConfirm(`Plik ma ${cnt('err')} błędów. Utworzyć mimo to?`))) return; genApply({ mode: 'new', name: nm.value.trim() || 'Nowa Praca', from: fr.value, to: to.value, cal: cal.value, only: GEN.only }); } }, '＋ Utwórz zakładki z pliku')));
    nm.disabled = true; [fr, to, cal].forEach(x => x.addEventListener('change', upd)); upd();
  }
  host.append(act, tabs, body); show(R.self ? 'fix' : 'diff');
}
addEventListener('dragover', e => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
addEventListener('drop', e => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
function genView(el) {
  const card = h('div', { class: 'dcard gen' });
  const inp = h('input', { type: 'file', multiple: true, accept: '.xlsx,.xlsm,.pdf,.csv,.txt,.json', style: 'display:none', onchange: e => { if (e.target.files.length) genLoad([...e.target.files]); e.target.value = ''; } });
  const drop = h('div', { class: 'gdrop', onclick: () => inp.click() }, h('div', { class: 'gdi' }, '⇪'), h('b', {}, 'Przeciągnij tu plik albo kliknij, aby wybrać'), h('span', { class: 'muted' }, 'Excel (.xlsx), PDF, CSV lub kopia JSON · nowy rozkład, sezon, dodatek, korekta godzin · można kilka plików naraz'));
  ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('on'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('on'); }));
  drop.addEventListener('drop', e => { const f = [...(e.dataTransfer.files || [])]; if (f.length) genLoad(f); });
  card.append(h('h3', {}, '⚙ Generator dodatków i nowych obiegów'),
    h('p', { class: 'muted ssimple', style: 'margin:0 0 10px;font-size:16px' }, '👉 Nowy rozkład z pracy (Excel albo PDF): przeciągnij plik na pole poniżej albo kliknij pole. Program pokaże zmiany, zanim cokolwiek wpisze.'), h('p', { class: 'muted adv', style: 'margin:0 0 10px' }, 'Program sam rozpozna układ pliku, poprawi zapis godzin, stacji, serii i kursowania, uzupełni kilometry, ułoży kursy, sprawdzi ciągłość obiegów i pokaże zmiany przed naniesieniem. Działa online i offline; każde naniesienie można cofnąć (Ctrl+Z).'),
    drop, inp, h('div', { style: 'display:flex;gap:8px;margin-top:10px' }, h('button', { class: 'btn', onclick: genCheckCurrent }, '🔍 Sprawdź i popraw bieżącą Pracę')), h('div', { id: 'genOut' }));
  el.append(card);
  if (GEN.res) genRender();
}

/* ---------- PDF: tekst z położeniem → tabela (kolumny wg nagłówka) ---------- */
async function genPdfLib() {
  if (window.pdfjsLib) return window.pdfjsLib;
  const src = document.getElementById('lib-pdfjs'), wk = document.getElementById('lib-pdfjs-worker');
  if (!src || !wk) throw new Error('ta wersja programu nie ma modułu PDF – zapisz plik jako Excel');
  const lib = await import(URL.createObjectURL(new Blob([src.textContent], { type: 'text/javascript' })));
  lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([wk.textContent], { type: 'text/javascript' }));
  return (window.pdfjsLib = lib);
}
/* pionowe linie tabeli (krawędzie komórek) na stronie PDF – dokładne granice kolumn */
async function genPdfVLines(page, lib) {
  const out = []; let ol; try { ol = await page.getOperatorList(); } catch (e) { return out; }
  const O = lib.OPS; let ctm = [1, 0, 0, 1, 0, 0]; const st = [];
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const ap = (x, y) => [x * ctm[0] + y * ctm[2] + ctm[4], x * ctm[1] + y * ctm[3] + ctm[5]];
  const vseg = (x0, y0, x1, y1) => { if (Math.abs(x1 - x0) < 2.5 && Math.abs(y1 - y0) > 4) out.push({ x: (x0 + x1) / 2, y0: Math.min(y0, y1), y1: Math.max(y0, y1) }); };
  for (let i = 0; i < ol.fnArray.length && out.length < 20000; i++) {
    const fn = ol.fnArray[i], a = ol.argsArray[i];
    if (fn === O.save) st.push(ctm); else if (fn === O.restore) ctm = st.pop() || [1, 0, 0, 1, 0, 0]; else if (fn === O.transform) ctm = mul(ctm, a);
    else if (fn === O.constructPath) {
      const ops = a[0], args = a[1]; let k = 0, cx = 0, cy = 0;
      for (const op of ops) {
        if (op === O.rectangle) { const [x, y, w, h] = args.slice(k, k + 4); k += 4; const p = [ap(x, y), ap(x + w, y), ap(x, y + h), ap(x + w, y + h)]; const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if (x1 - x0 < 2.5) vseg(x0, y0, x1, y1); else if (y1 - y0 > 4) { vseg(x0, y0, x0, y1); vseg(x1, y0, x1, y1); } }
        else if (op === O.moveTo) { [cx, cy] = ap(args[k], args[k + 1]); k += 2; }
        else if (op === O.lineTo) { const [nx, ny] = ap(args[k], args[k + 1]); k += 2; vseg(cx, cy, nx, ny); cx = nx; cy = ny; }
        else if (op === O.curveTo) k += 6; else if (op === O.curveTo2 || op === O.curveTo3) k += 4;
      }
    }
  }
  return out;
}
async function genPdfGrids(file) {
  const lib = await genPdfLib();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const cells = []; let hdr = null, nText = 0;
  const isHdr = txt => /\bnr\b|poci[ąa]g|numer/.test(txt) && /odj|odjazd|\bod\b|relacja|stacja/.test(txt);
  for (let pn = 1; pn <= doc.numPages; pn++) {
    genBusy(`Czytam PDF – strona ${pn} z ${doc.numPages}…`); if (pn > 1) await new Promise(r => setTimeout(r, 0)); // okno nie zamarza przy długim PDF
    const page = await doc.getPage(pn); const tc = await page.getTextContent();
    const it = tc.items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str.replace(/\s+/g, ' ').trim(), x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.abs(i.transform[3]) || 8 }));
    nText += it.length;
    it.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = []; for (const t of it) { const L = lines.find(l => Math.abs(l.y - t.y) < Math.max(2, t.h * 0.45)); if (L) L.items.push(t); else lines.push({ y: t.y, items: [t] }); }
    lines.sort((a, b) => b.y - a.y);
    // słowa z szacowaną pozycją (PDF potrafi skleić kilka komórek w jeden napis)
    // pozycje słów w napisie: szerokości znaków zmierzone czcionką (proporcjonalne), przeskalowane do szerokości napisu z PDF
    const mctx = genPdfGrids._c || (genPdfGrids._c = document.createElement('canvas').getContext('2d')); mctx.font = '10px Arial, Helvetica, sans-serif';
    const words = L => { const o = []; for (const p of L.items.sort((a, b) => a.x - b.x)) { const tot = mctx.measureText(p.s).width || 1; const k = p.w / tot; let pos = 0; for (const wd of p.s.split(' ')) { const w0 = mctx.measureText(p.s.slice(0, pos)).width; if (wd) o.push({ s: wd, x: p.x + w0 * k, w: mctx.measureText(wd).width * k }); pos += wd.length + 1; } } return o; };
    const cellsOf = L => { const o = []; for (const p of L.items.sort((a, b) => a.x - b.x)) { const q = o[o.length - 1]; if (q && p.x - (q.x + q.w) < Math.max(1.2, p.h * 0.12)) { q.s += ' ' + p.s; q.w = p.x + p.w - q.x; } else o.push({ ...p }); } return o; };
    let hi = lines.findIndex(L => isHdr(norm(L.items.map(p => p.s).join(' '))) && L.items.length >= 3);
    if (hi >= 0) { hdr = { cells: cellsOf(lines[hi]) }; }
    for (let li = 0; li < (hi >= 0 ? hi : 0); li++) cells.push(cellsOf(lines[li]).map(p => p.s));
    if (!hdr) { for (const L of lines) cells.push(cellsOf(L).map(p => p.s)); continue; }
    // nagłówek: komórki; jeżeli PDF skleił nagłówek, rozbij go na słowa wg wzorców kolumn
    let H = hdr.cells; if (H.length < 4 && hi >= 0) { const W = words(lines[hi]); const out = []; for (const w of W) { const last = out[out.length - 1]; const joined = last ? norm(last.s + ' ' + w.s) : ''; if (last && (GEN_HDR.some(([, re]) => re.test(joined)) && !GEN_HDR.some(([, re]) => re.test(norm(w.s))) || /^(poc\.?|poci[ąa]gu|odjazdu|przyjazdu|\[km\]|taboru|obiegu)$/i.test(w.s))) { last.s += ' ' + w.s; last.w = w.x + w.w - last.x; } else out.push({ ...w }); } H = out; hdr.cells = H; }
    if (hi >= 0 && H.length >= 4) { const out = []; for (const p of H) { const ws = words({ items: [p] }); const hit = ws.map(w => GEN_HDR.some(([, re]) => re.test(norm(w.s)))); if (ws.length < 2 || hit.filter(Boolean).length < 2) { out.push(p); continue; } let cur = null; ws.forEach((w, i) => { if (!cur || (hit[i] && i > 0)) { cur = { ...w, h: p.h }; out.push(cur); } else { cur.s += ' ' + w.s; cur.w = w.x + w.w - cur.x; } }); } H = out; hdr.cells = H; }
    if (hi >= 0) cells.push(H.map(p => p.s));
    // kolumny z danych: pionowe „szczeliny” bez tekstu we wszystkich wierszach tabeli
    const data = lines.slice(hi + 1).filter(L => L.items.length > 1);
    const HC = H.map(p => p.x + p.w / 2); const glued = it => HC.filter(c => c > it.x + 1 && c < it.x + it.w - 1).length >= 2 && /\s/.test(it.s); // napis sklejony z kilku komórek
    const W = data.flatMap(L => L.items.flatMap(it => glued(it) ? words({ items: [it] }) : [it])); const minX = Math.min(...H.map(p => p.x), ...W.map(w => w.x)), maxX = Math.max(...H.map(p => p.x + p.w), ...W.map(w => w.x + w.w));
    const cov = new Uint16Array(Math.ceil(maxX - minX) + 2); for (const w of W) for (let x = Math.floor(w.x - minX); x <= Math.ceil(w.x + w.w - minX); x++) cov[x]++;
    const segs = []; let st = -1; for (let x = 0; x < cov.length; x++) { if (cov[x] && st < 0) st = x; if ((!cov[x] || x === cov.length - 1) && st >= 0) { segs.push([st + minX, x + minX]); st = -1; } }
    // szczeliny węższe niż odstęp między słowami → łączymy
    const gap = 3.5; const S1 = []; for (const g of segs) { const q = S1[S1.length - 1]; if (q && g[0] - q[1] < gap) q[1] = g[1]; else S1.push([...g]); }
    // szczelina obejmuje kilka nagłówków (wąskie kolumny, np. „Obieg” + „Rodzaj”, „Odj.” + „Do”) → dziel w miejscu najmniejszego pokrycia między nimi
    const S2 = []; const hc = H.map(p => p.x + p.w / 2).sort((a, b) => a - b);
    for (const [a, b] of S1) {
      const inn = hc.filter(c => c >= a - 2 && c <= b + 2); if (inn.length < 2) { S2.push([a, b]); continue; }
      let s0 = a;
      for (let i = 1; i < inn.length; i++) {
        let bx = -1, bv = Infinity; const lo = Math.max(Math.ceil(inn[i - 1] - minX) + 1, Math.ceil(s0 - minX) + 1), hi = Math.min(Math.floor(inn[i] - minX) - 1, Math.floor(b - minX) - 1);
        for (let x = lo; x <= hi; x++) if (cov[x] < bv || (cov[x] === bv && x - lo < (hi - lo) / 2)) { bv = cov[x]; bx = x; }
        if (bx < 0) continue; S2.push([s0, bx + minX]); s0 = bx + minX + 0.01;
      }
      S2.push([s0, b]);
    }
    // tabela z liniami: granice kolumn wprost z pionowych kresek (dokładniej niż szczeliny w tekście)
    if (data.length) {
      const ys = data.map(L => L.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const vl = (await genPdfVLines(page, lib)).filter(v => v.y1 > y0 - 2 && v.y0 < y1 + 2 && v.x > minX - 40 && v.x < maxX + 40).map(v => v.x).sort((a, b) => a - b);
      const bx = []; for (const x of vl) { if (bx.length && x - bx[bx.length - 1] < 2) continue; bx.push(x); }
      const segsV = []; for (let i = 1; i < bx.length; i++) segsV.push([bx[i - 1] + 0.5, bx[i] - 0.5]);
      const hcs = H.map(p => p.x + p.w / 2); const covered = hcs.filter(c => segsV.some(([a, b]) => c >= a && c <= b)).length;
      if (segsV.length >= H.length - 1 && covered >= H.length - 1) { S2.length = 0; S2.push(...segsV.filter(([a, b]) => hcs.some(c => c >= a && c <= b) || W.some(w => w.x + w.w / 2 >= a && w.x + w.w / 2 <= b))); }
    }
    // każda kolumna danych → najbliższy nagłówek (środek)
    const segCol = S2.map(([a, b]) => { const c = (a + b) / 2; let best = 0, bd = Infinity; H.forEach((p, i) => { const pc = p.x + p.w / 2; const inside = pc >= a - 2 && pc <= b + 2 ? 0 : 1; const d = inside * 1e4 + Math.abs(pc - c); if (d < bd) { bd = d; best = i; } }); return best; });
    // komórki zawinięte w kilka linii (np. „Gdynia / Postojowa”, „PKM / 10”): linie bez numeru pociągu tuż nad / pod wierszem z numerem doklejamy do tego wiersza
    const nrCol = H.findIndex(p => /\bnr\b|numer|poci[ąa]g/.test(norm(p.s)));
    const recs = [];
    for (const L of lines.slice(hi + 1)) {
      const h = Math.max(...L.items.map(p => p.h)) || 8;
      const row = new Array(H.length).fill('');
      const pieces = []; for (const it of L.items.sort((a, b) => a.x - b.x)) { if (!glued(it) && S2.some(([a, b]) => it.x >= a - 1.5 && it.x + it.w <= b + 1.5)) pieces.push(it); else pieces.push(...words({ items: [it] })); }
      for (const w of pieces) { const cx = w.x + w.w / 2; let k = S2.findIndex(([a, b]) => cx >= a - 1 && cx <= b + 1); if (k < 0) { let bd = Infinity; S2.forEach(([a, b], i) => { const d = Math.min(Math.abs(cx - a), Math.abs(cx - b)); if (d < bd) { bd = d; k = i; } }); } const c = segCol[k] ?? 0; row[c] = row[c] ? row[c] + ' ' + w.s : w.s; }
      if (isHdr(norm(row.join(' '))) && L.items.length >= 3) continue; // powtórzony nagłówek
      const single = L.items.length === 1 && !/^\d/.test(L.items[0].s);
      recs.push({ y: L.y, h, row, single, txt: L.items.map(p => p.s).join(' '), anchor: nrCol >= 0 && /\d|^\s*jazda/i.test(row[nrCol] || '') });
    }
    if (nrCol >= 0) for (let pass = 0; pass < 4; pass++) { // linie wielowyrazowe – do najbliższego wiersza z numerem; pojedyncze słowa – łańcuchem do najbliższej linii już przypiętej
      let moved = 0;
      for (const r of recs) {
        if (r.anchor || r.merged) continue; let best = null, bd = Infinity;
        for (const a of recs) { const own = a.anchor ? a : a.merged ? a.own : null; if (!own || a === r || (!a.anchor && !r.single)) continue; const d = Math.abs(a.y - r.y); if (d < bd) { bd = d; best = own; } }
        if (best && bd < (r.single ? 0.8 : 1.25) * Math.max(r.h, best.h)) { (best.cont ||= []).push(r); r.merged = true; r.own = best; moved++; }
      }
      if (!moved) break;
    }
    for (const r of recs) {
      if (r.merged) continue;
      if (!r.anchor && r.single) { cells.push([r.txt]); continue; } // nagłówek obiegu / tytuł
      if (r.cont) { const parts = [...r.cont, r].sort((a, b) => b.y - a.y); r.row = r.row.map((_, c) => parts.map(q => q.row[c]).filter(Boolean).reduce((a, s) => !a ? s : /[-\/]$/.test(a) ? a + s : a + ' ' + s, '')); }
      cells.push(r.row);
    }
  }
  if (!nText) throw new Error('PDF bez warstwy tekstowej (skan) – potrzebny PDF z tekstem albo plik Excel');
  return [{ name: file.name.replace(/\.pdf$/i, ''), cells }];
}
