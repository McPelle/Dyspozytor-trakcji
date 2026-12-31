/* 10.62 MECHANIZM (22.12.2026, dyspozytor): ZANIM cokolwiek się uruchomi – na komputerze dyspozytora (praca na żywo w trybie EDYCJI albo ta sama praca
   co w linku) zapamiętany link „#podglad=…” jest usuwany, żeby program NIGDY nie otworzył się tam jako „PODGLĄD – tylko do odczytu” (bez wstążki i formatowania,
   bez zapisu na dysk). Na innych urządzeniach link podglądu działa jak wcześniej. To samo sprawdza liveInit (live.js). Nie usuwać. */
(function noViewOnEditorPc() {
  try {
    const m = /#podglad=([a-z0-9]{8,64})@/i.exec(location.hash || ''); if (!m) return;
    let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('pracaSA.live') || '{}') || {}; } catch (e) { }
    /* 10.69 MECHANIZM (23.12.2026): TYLKO komputer w trybie EDYCJI na żywo – urządzenie, które kiedyś edytowało (edycja wyłączona), otwiera podgląd jak w 10.61. Nie zmieniać. */
    if (cfg.mode === 'edit' && cfg.db && cfg.room) {
      history.replaceState(null, '', location.href.split('#')[0]);
      try { if (/^#podglad=/i.test(localStorage.getItem('pracaSA.viewLink') || '')) localStorage.removeItem('pracaSA.viewLink'); } catch (e) { }
    }
  } catch (e) { }
})();
'use strict';
const _uiOv = document.getElementsByClassName('uiov'), _uiMb = document.getElementsByClassName('modal-bg'); const _xpOv = document.getElementsByClassName('xpov'); const uiModalOpen = () => _uiOv.length > 0 || _uiMb.length > 0 || _xpOv.length > 0;
/* ====================== NARZĘDZIA ====================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const clone = o => JSON.parse(JSON.stringify(o));
const fmtKm = n => NF0.format(Math.round(+n || 0)); // kilometry zawsze w liczbach całkowitych
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');

/* ====================== KALENDARZ ====================== */
const DOW = ['NIEDZIELA', 'PONIEDZIAŁEK', 'WTOREK', 'ŚRODA', 'CZWARTEK', 'PIĄTEK', 'SOBOTA'];
const DOW_S = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];
/* nazwy pobieranych plików: „Sytuacja taborowa grudzień 2026.pdf” – miesiąc + rok, polskie litery, bez znaków zakazanych w Windows */
const monTxt = m => { m = String(m || '').slice(0, 7); const i = +m.slice(5, 7) - 1; return i >= 0 && i < 12 ? `${MONTHS[i].toLowerCase()} ${m.slice(0, 4)}` : ''; };
const dlName = (base, ext) => (String(base).replace(/[\\/]/g, '-').replace(/[:*?"<>|\u0000-\u001f]/g, '').replace(/[_.–—]/g, ' ').replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '') || 'plik') + '.' + ext;
const MONTHS = ['STYCZEŃ', 'LUTY', 'MARZEC', 'KWIECIEŃ', 'MAJ', 'CZERWIEC', 'LIPIEC', 'SIERPIEŃ', 'WRZESIEŃ', 'PAŹDZIERNIK', 'LISTOPAD', 'GRUDZIEŃ'];
const pad = n => String(n).padStart(2, '0');
const D = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = dt => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
const _adC = new Map(), _dwC = new Map(); // agI: pamięć wyników (te same daty liczone tysiące razy przy rysowaniu)
const addDays = (s, n) => { const k = typeof s === 'string' && typeof n === 'number' ? s + '|' + n : null; if (k !== null) { const v = _adC.get(k); if (v !== undefined) return v; } const d = D(s); d.setUTCDate(d.getUTCDate() + n); const r = iso(d); if (k !== null) { if (_adC.size > 100000) _adC.clear(); _adC.set(k, r); } return r; };
const dow = s => { if (typeof s !== 'string') return D(s).getUTCDay(); let v = _dwC.get(s); if (v === undefined) { v = D(s).getUTCDay(); if (_dwC.size > 20000) _dwC.clear(); _dwC.set(s, v); } return v; };
const plDate = s => { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
const shortDate = s => { const [, m, d] = s.split('-'); return `${d}.${m}`; };
/* CZAS POLSKI: zawsze strefa Europe/Warsaw (CET/CEST – zmiana czasu w ostatnią niedzielę marca i października), niezależnie od ustawień komputera */
let _plFmt = null;
function plParts(dt) { dt = dt || new Date(); try { _plFmt = _plFmt || new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    const o = {}; for (const p of _plFmt.formatToParts(dt)) o[p.type] = p.value; return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second }; }
  catch (e) { return { y: dt.getFullYear(), mo: dt.getMonth() + 1, d: dt.getDate(), h: dt.getHours(), mi: dt.getMinutes(), s: dt.getSeconds() }; } }
/* agI: data polska dla chwili – zapamiętany przedział czasu, w którym na pewno jest ten sam dzień (sprawdzony na obu końcach, także przy zmianie czasu) */
const _plIsoC = [];
const _plIsoF = dt => { const p = plParts(dt); return `${p.y}-${pad(p.mo)}-${pad(p.d)}`; };
const plIso = dt => {
  const t = dt instanceof Date ? dt.getTime() : dt == null ? new Date().getTime() : NaN; if (!(t === t)) return _plIsoF(dt);
  for (const c of _plIsoC) if (t >= c[0] && t <= c[1]) return c[2];
  const p = plParts(new Date(t)), v = `${p.y}-${pad(p.mo)}-${pad(p.d)}`, sec = p.h * 3600 + p.mi * 60 + p.s;
  try { let lo = t - sec * 1000, hi = t + (86399 - sec) * 1000; if (_plIsoF(new Date(lo)) !== v) lo = t - Math.max(0, sec - 3700) * 1000; if (_plIsoF(new Date(hi)) !== v) hi = t + Math.max(0, 86399 - sec - 3700) * 1000;
    if (hi >= lo && _plIsoF(new Date(lo)) === v && _plIsoF(new Date(hi)) === v) { _plIsoC.unshift([lo, hi, v]); if (_plIsoC.length > 6) _plIsoC.pop(); } } catch (e) { }
  return v; };
const plHM = dt => { const p = plParts(dt); return `${pad(p.h)}:${pad(p.mi)}`; };
const todayIso = () => plIso(new Date());
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), hh = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - hh - k) % 7, m = Math.floor((a + 11 * hh + 22 * l) / 451),
    mo = Math.floor((hh + l - 7 * m + 114) / 31), da = ((hh + l - 7 * m + 114) % 31) + 1;
  return `${y}-${pad(mo)}-${pad(da)}`;
}
const _hol = {};
function holidays(y) {
  if (_hol[y]) return _hol[y];
  const e = easter(y), m = {};
  const fix = { '01-01': 'Nowy Rok', '01-06': 'Trzech Króli', '05-01': 'Święto Pracy', '05-03': 'Święto Konstytucji 3 Maja', '08-15': 'Wniebowzięcie NMP', '11-01': 'Wszystkich Świętych', '11-11': 'Święto Niepodległości', '12-25': 'Boże Narodzenie (1. dzień)', '12-26': 'Boże Narodzenie (2. dzień)' };
  if (y >= 2025) fix['12-24'] = 'Wigilia Bożego Narodzenia';
  for (const [k, v] of Object.entries(fix)) m[`${y}-${k}`] = v;
  m[e] = 'Wielkanoc'; m[addDays(e, 1)] = 'Poniedziałek Wielkanocny'; m[addDays(e, 49)] = 'Zielone Świątki'; m[addDays(e, 60)] = 'Boże Ciało';
  return (_hol[y] = m);
}
const holName = s => holidays(+s.slice(0, 4))[s];
const isHol = s => !!holName(s);
const isWork = s => { const w = dow(s); return w >= 1 && w <= 5 && !isHol(s); };
const isCday = s => { const w = dow(s); return w === 0 || w === 6 || isHol(s); };
/* Kod kursowania -> czy kursuje danego dnia.  (A) pn-pt, (B) codz. oprócz sobót, (C) sob/ndz/święta,
   (D) pn-pt oprócz świąt, (E) pn-sob oprócz świąt, (H) codziennie, (1)...(7) dni tygodnia */
/* czy kurs jedzie w dniu s: kod kursowania (D, C, H, 1-5…) + okres ważności kursu z rozkładu
   (vf – od, vt – do, nx – „nie kursuje a..b;c..d”, vd – tylko w dniach „a;b;c”). Można podać wiersz albo sam kod. */
function rowValid(r, s) {
  if (r.vf && s < r.vf) return false; if (r.vt && s > r.vt) return false;
  if (r.nx) for (const p of String(r.nx).split(';')) { const [a, b] = p.split('..'); if (a && s >= a && s <= (b || a)) return false; }
  if (r.vd && !String(r.vd).split(';').includes(s)) return false;
  return true;
}
function validTxt(r) {
  const o = []; if (r.vd) o.push('kursuje tylko: ' + String(r.vd).split(';').map(plDate).join(', '));
  if (r.vf || r.vt) o.push('kursuje ' + [r.vf ? 'od ' + plDate(r.vf) : '', r.vt ? 'do ' + plDate(r.vt) : ''].filter(Boolean).join(' '));
  if (r.nx) o.push('nie kursuje: ' + String(r.nx).split(';').map(p => { const [a, b] = p.split('..'); return plDate(a) + (b && b !== a ? '–' + plDate(b) : ''); }).join(', '));
  return o.join(' · ');
}
/* pamięć podręczna kursowania (kod|data) – tylko w obrębie jednego zdarzenia; czyszczona też przy save */
let _roC = null;
function runsOn(code, s) {
  if (code && typeof code === 'object') { if (!rowValid(code, s)) return false; code = code.kurs; }
  if (!_roC) { _roC = new Map(); setTimeout(() => { _roC = null; }, 0); }
  const k = code + '|' + s; let v = _roC.get(k);
  if (v === undefined) { v = runsOn_(code, s); _roC.set(k, v); }
  return v;
}
const DAYAS_REF = { D: '2026-12-09', C: '2026-12-13' }; // dzień „jak D” = zwykła środa, „jak C” = niedziela
function runsOn_(code, s) {
  const c = String(code || '').toUpperCase().replace(/\s|W|\(|\)/g, '');
  const as = typeof S !== 'undefined' && S && S.dayAs && S.dayAs[s]; if (as && DAYAS_REF[as]) s = DAYAS_REF[as]; // dzień wstawiony ręcznie do D / C
  if (!c || c.includes('H')) return true;
  const w = dow(s), wd = w === 0 ? 7 : w;
  if (/^[1-7,\-]+$/.test(c)) {
    const set = new Set();
    for (const part of c.split(',')) { const [a, b] = part.split('-').map(Number); for (let i = a; i <= (b || a); i++) set.add(i); }
    return set.has(wd);
  }
  if (c === 'A') return wd <= 5;
  if (c === 'B') return wd !== 6;
  if (c === 'C') return isCday(s);
  if (c === 'D') return isWork(s);
  if (c === 'E') return wd <= 6 && !isHol(s);
  return true;
}
const CAL_LABEL = { D: 'w (D) – dni robocze pn–pt', C: 'w (C) – soboty, niedziele i święta', H: 'codziennie (H)' };
function calDates(cal, from, to) {
  const out = [];
  for (let s = from; s <= to; s = addDays(s, 1)) if (cal === 'H' || (cal === 'D' && isWork(s)) || (cal === 'C' && isCday(s))) out.push(s);
  return out;
}

/* ====================== CZAS ====================== */
const tmin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
const tfmt = m => m == null ? '' : `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(((m % 60) + 60) % 60)}`;
const durFmt = m => `${Math.floor(m / 60)}:${pad(Math.round(m % 60))}`;
/* przedział [start,end] w minutach "doby obiegowej" (od 02:00); kursy po północy przesuwane na +24h */
function rowSpan(r, d) {
  const al = d && r.alt && r.alt[d];
  let a = tmin(al ? al[0] : r.odj), b = tmin(al ? al[1] : r.prz);
  if (a == null) return null;
  if (b == null) b = a;
  if (a < 120) a += 1440;
  if (b < a) b += 1440;
  return [a, b];
}

/* ====================== POJAZDY (tokeny w komórkach) ====================== */
const TAGS = [
  { key: 'PALIWO', alt: 'p', label: 'Tankowanie (PALIWO)' },
  { key: 'PK+PM', alt: 'k', label: 'Przegląd kontrolny + mycie (PK+PM)' },
  { key: 'ADBLUE', alt: 'a', label: 'Uzupełnienie AdBlue' },
  { key: 'NAPRAWA', alt: 'n', label: 'Naprawa / usterka' },
  { key: 'NB', alt: 'b', label: 'Nieobsadzony / do decyzji (NB)' },
  { key: 'ŁĄCZ.', alt: 'l', label: 'Łączenie składów' },
];
/* rozbijanie wpisu na pojazdy – czysta funkcja tekstu, zapamiętywana (kopia tablicy przy zwrocie) */
const _vtC = new Map();
function vehTokens(v) {
  if (!v) return [];
  const k = String(v); let r = _vtC.get(k);
  if (!r) { r = vehTokens_(v); if (_vtC.size > 50000) _vtC.clear(); _vtC.set(k, r); }
  return r.slice();
}
function vehTokens_(v) {
  if (!v) return [];
  let s = String(v).toUpperCase().trim();
  if (s === 'X') return [];
  // wagon rowerowy 120A między autobusami: „18+115-+19” = „18+115B+19” (nr wagonu z kreską = wagon B)
  if (/-/.test(s)) s = s.replace(/(^|[+\s])(005|045|115|136|244|367|372|385)\s*-\s*(?=\+|$)/g, '$1$2B');
  // pełne numery; „SA136-016+017” = SA136-016 i SA136-017
  const re = /\b((?:SA|SN|EN)\d{2,3}[A-Z]{0,3}|3\dWE[A-Z]{1,3})-(\d{3,4})((?:\s*\+\s*\d{3,4}\b(?!-))*)/g; const full = []; let m;
  { const cut = s.search(/\s*-\s*(?=[A-ZĄĆĘŁŃÓŚŹŻ])(?!(?:SA|SN|EN)\d)/); const st = cut > 0 ? s.slice(0, cut) : s; if (st !== s && /\d/.test(st)) { const tk = vehTokens_(st); if (tk.length) return tk; } }
  // skład mieszany do 3 jednostek: „SA133-025+63+138-001”, „137-001+136-013”, „2208+1450”
  const grp = []; let rest = s.replace(re, (m0, a, b, more) => { const g = [a + '-' + b]; for (const x of (more || '').split('+').map(t => t.trim()).filter(Boolean)) g.push(a + '-' + x); full.push(...g); grp.push(g); return ' + #' + (grp.length - 1) + '# + '; });
  // „136-013+136-016” / „136-013+016” = seria-numer bez liter
  const re2 = /(?<![\d-])(\d{3})-(\d{3})(?![\d-])((?:\s*\+\s*(?:\d{3}-)?\d{3}(?![\d-]))*)/g;
  rest = rest.replace(re2, (m0, a, b, more) => { const g = [a + '-' + b]; for (const x of (more || '').split('+').map(t => t.trim()).filter(Boolean)) g.push(x.includes('-') ? x : a + '-' + x); full.push(...g); grp.push(g); return ' + #' + (grp.length - 1) + '# + '; });
  if (full.length) { const pre = rest.split(/\s+-\s+|\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ]{2,})/)[0]; const out = [], used = new Set();
    for (const x of pre.split(/\s*\+\s*|\s+/).map(x => x.trim())) { const gm = /^#(\d+)#$/.exec(x); if (gm) { used.add(+gm[1]); out.push(...grp[+gm[1]]); } else if (/^\d{1,4}[A-Z]?$/.test(x)) out.push(x); }
    grp.forEach((g, i) => { if (!used.has(i)) out.push(...g); }); return [...new Set(out)]; }
  const prefix = s.split(/\s*-\s*|\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ]{2,})/)[0];
  // „1250 1266” = dwa pojazdy (jak „1250+1266”)
  return [...new Set(prefix.split(/\s*[+\/,;]\s*|\s+/).map(x => x.trim()).filter(x => /^\d{1,4}[A-Z]?$/.test(x)))];
}
const hasTag = (v, t) => String(v || '').toUpperCase().includes(t.replace('.', ''));

/* ====================== STAN ====================== */
const LS_KEY = 'pracaSA.prsGdynia.v2';
let S; // stan główny
let BOOT_LS_T = null; // czas zapisu wczytanego przy starcie z pamięci przeglądarki (do porównania z kopią bieżącą)
let BOOT; // dane startowe (wstrzykiwane)
function defaultSettings() {
  return {
    dyspozytor: '', jednostka: 'PRS GDYNIA', przyg: 30, zdanie: 15, maxPraca: 12 * 60, minNawrot: 4,
    dyspozytorzy: ['CIEMIŃSKI', 'GÓRSKI', 'MISZTALEWSKA', 'ROPELA', 'ROSADA'], p1Dni: 3, phDni: 7, kontrolaCiaglosci: true, ukryte: [], firstRun: true,
  };
}
/* 10.27: łamana służba zawsze „12 / 13” (spacja, kreska, spacja) – w całym programie */
function slFmt(v) { const s = String(v ?? ''); if (!s.includes('/')) return s; return s.split('/').map(x => x.trim()).filter(Boolean).join(' / '); }
function slNormAll(prace) { for (const p of prace || []) for (const ob of p.obiegi || []) for (const r of ob.rows || []) if (r.sl && String(r.sl).includes('/')) { const n = slFmt(r.sl); if (n !== r.sl) r.sl = n; } }
function normNr(nr) { return String(nr || '').replace(/[^0-9/]/g, '').split('/')[0]; }
function makePracaFromPlan(name, sources, from, to, cal, opts = {}) {
  const obiegi = [];
  for (const src of sources) {
    for (const ob of src.obiegi) {
      if (src.filter && !src.filter(ob)) continue;
      obiegi.push({
        id: ob.id, group: ob.group,
        rows: ob.rows.map(r => {
          const row = { uid: uid(), ...r, sl: '', m1: '', m2: '', uw: '' };
          const m = opts.mapping && opts.mapping[normNr(r.nr)];
          const pick = m && (m[cal] || m.D || m.C);
          if (pick && r.rodz) { row.sl = pick.sl; row.m1 = pick.m1; row.m2 = pick.m2; row.carry = true; }
          if (/paliwo/i.test(r.uwagi)) row.uw = 'PALIWO';
          return row;
        }),
      });
    }
  }
  for (const ob of obiegi) propagateCrew(ob);
  return { id: uid(), name, from, to, cal, source: sources.map(s => s.label).join(' + '), created: new Date().toISOString(), obiegi, cells: {} };
}
/* Każdy kurs musi mieć służbę i maszynistę: kurs bez przypisania dziedziczy po poprzednim w obiegu
   (służba trwa do zmiany), a kursy przed pierwszym przypisaniem – po następnym. */
function propagateCrew(ob) {
  let last = null;
  for (const r of ob.rows) { if (r.sl) last = r; else if (last) { r.sl = last.sl; r.m1 = last.m1; r.m2 = last.m2; r.carry = true; r.inferred = true; } }
  let next = null;
  for (let i = ob.rows.length - 1; i >= 0; i--) { const r = ob.rows[i]; if (r.sl && !r.inferredBack) next = r; else if (!r.sl && next) { r.sl = next.sl; r.m1 = next.m1; r.m2 = next.m2; r.carry = true; r.inferred = true; r.inferredBack = true; } }
  // ujednolicenie: maszynista wg służby w obrębie obiegu
}
/* maszyniści przypisani do służby (z pierwszego wiersza, który ich ma) */
function crewOfSl(p, sl) {
  if (!sl) return null;
  for (const ob of p.obiegi) for (const r of ob.rows) if (r.sl === sl && (r.m1 || r.m2)) return { m1: r.m1, m2: r.m2 };
  return null;
}
const crewLabel = r => [r.sl ? 'sł. ' + r.sl : '', [r.m1, r.m2].filter(x => x && x !== 'X').join(' / ')].filter(Boolean).join(' ') || 'brak służby';
function oldObName(id) {
  const s = id.replace(/\s/g, '');
  const m = /^803-(\d)$/.exec(s);
  return m ? '8030' + m[1] : s;
}
/* ERRATA do Szkicu (26.11) + godziny obowiązujące w wybrane dni (z kolumny Uwagi) */
const ERRATA_803_3 = { // w Szkicu wszystkie kursy 803-3 mają nr 90402*) – numery ustalone z kolejności rozkładu R12
  'Hel|04:33': '90402', 'Gdynia Gł.|07:04': '90303', 'Hel|09:06': '90408', 'Gdynia Gł.|12:31': '90309',
  'Hel|14:41': '90414', 'Gdynia Gł.|16:56': '90315', 'Hel|18:57': '90420', 'Gdynia Gł.|20:31': '90319',
  // przejazdy PWM – numery wg ciągów numeracji z obiegów 803-1/803-2 (Gł.→Cis. 5561xx nieparz., Cis.→Gł. / Post.→Gł. parzyste, Gł.→Post. 5560xx)
  'Gdynia Gł.|10:53': '556115', 'Gdynia Cis.|12:08': '556106', 'Gdynia Post.|12:05': '556098', 'Gdynia Gł.|11:00': '556075' };
function parseAltTimes(uw, y) {
  // np. "13.12 kursuje 6:06 - 6:08", "19-20.12, 20-21.02 kursuje 12:25 - 12:37", "13-23.12 kursuje 13:38 - 13:46"
  const out = {}; const re = /((?:\d{1,2}(?:-\d{1,2})?\.\d{2}\s*,?\s*)+)kursuje\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g; let m;
  while ((m = re.exec(uw || ''))) {
    const t1 = m[2].padStart(5, '0'), t2 = m[3].padStart(5, '0');
    for (const part of m[1].split(',')) { const q = /(\d{1,2})(?:-(\d{1,2}))?\.(\d{2})/.exec(part); if (!q) continue;
      const mo = +q[3], yy = mo >= 12 ? 2026 : 2027; for (let dd = +q[1]; dd <= +(q[2] || q[1]); dd++) out[`${yy}-${pad(mo)}-${pad(dd)}`] = [t1, t2]; }
  }
  return Object.keys(out).length ? out : null;
}
/* seria wg liczby pojazdów w składzie: EN57 ×2 → EN57+EN57 */
function normSeria(prace) {
  for (const p of prace) for (const ob of p.obiegi) for (const r of ob.rows) {
    if (/\*/.test(r.nr || '')) { r.nr = String(r.nr).replace(/\s*\*\)?\s*/g, '').trim(); if (!/paliw/i.test(r.uwagi || '')) r.uwagi = ((r.uwagi || '') + ' zjazd po paliwo').trim(); }
    if (r.uwagi) r.uwagi = String(r.uwagi).replace(/\*\)\s*/g, '').replace(/;\s*$/, '').trim();
    // seria bez numerów pojazdów: SA136-016+017 → SA136+SA136, 36WEhb-005+007 → 36WEhb+36WEhb, SA136-019 → SA136
    if (/-\d|\+\d/.test(r.seria || '')) { let last = ''; const parts = String(r.seria).split('+').map(x => x.trim()).map(x => { const m = /^([A-Z0-9]*[A-Z][A-Za-z0-9]*?)(?:-\d+)?$/.exec(x); if (m && /[A-Za-z]/.test(m[1])) { last = m[1]; return last; } return last || x; }); r.serJ = r.serJ || r.seria; r.seria = parts.join('+'); }
    const n = parseInt(r.ile, 10), s0 = String(r.seria || '').trim();
    if (n > 1 && s0 && !s0.includes('+')) { r.seria0 = s0; r.seria = Array(n).fill(s0).join('+'); }
  }
}
/* przejazdy techniczne (PWM/PWJ/manewry, zjazdy na bazę) jadą tym samym składem co pociąg przed nimi (albo po nich) –
   seria musi się zgadzać ze składem obiegu, np. PKM 5 (SA133) – zjazd na AGP też SA133 */
const isTechRow = r => /^(PW|MAN)/i.test(String(r.rodz || '').trim()) || /^jazda|manewr/i.test(String(r.nr || ''));
function fixTechSeria(rows, onFix) {
  const L = rows || []; let n = 0;
  for (let i = 0; i < L.length; i++) { const r = L[i]; if (!isTechRow(r) || !r.seria) continue;
    let ref = null; for (let j = i - 1; j >= 0 && !ref; j--) if (!isTechRow(L[j]) && L[j].seria) ref = L[j];
    for (let j = i + 1; j < L.length && !ref; j++) if (!isTechRow(L[j]) && L[j].seria) ref = L[j];
    if (ref && ref.seria !== r.seria) { if (onFix) onFix(r, r.seria, ref.seria); r.seria = ref.seria; if (ref.seria0) r.seria0 = ref.seria0; else delete r.seria0; n++; } }
  return n;
}
function fixPwSeria(prace) { let n = 0; for (const p of prace) for (const ob of p.obiegi || []) n += fixTechSeria(ob.rows); return n; }
function applyErrata(prace) {
  let n = 0;
  for (const p of prace) for (const ob of p.obiegi) for (const r of ob.rows) {
    const alt = parseAltTimes(r.uwagi); if (alt && !r.alt) { r.alt = alt; n++; }
    if (ob.id.replace(/\s/g, '') === '803-3' && /90402\*\)/.test(r.nr)) {
      const k = ERRATA_803_3[r.od + '|' + r.odj];
      if (k) { r.nr = k; r.fix = 'W Szkicu błędnie 90402 – numer ustalony z kolejności rozkładu linii R12'; }
      else { r.nr = '?'; r.fix = 'W Szkicu błędnie 90402 – brak numeru przejazdu w planie, uzupełnij (Edycja rozkładu)'; }
      if (k === '90402') r.fix = ''; if (k === '556075') r.fix += ' (numer najmniej pewny – między 556067 a 556077)'; n++;
    }
  }
  return n;
}
/* Obiegi D i C budowane od nowa z całego Szkicu (26.11): najpierw poprawki planu, potem obsada */
function buildPrace() {
  const P = JSON.parse(JSON.stringify(BOOT.plans)), map = BOOT.mapping;
  applyErrata([P.SA, P['PKM D do 31.12'], P['PKM C do 27.12']]);
  normSeria([P.SA, P['PKM D do 31.12'], P['PKM C do 27.12']]);
  fixPwSeria([P.SA, P['PKM D do 31.12'], P['PKM C do 27.12']]);
  const hel = { label: 'SA (Hel 803-1…3)', obiegi: P.SA.obiegi.filter(o => /^803-[123]$/.test(o.id)) };
  const mk = (sheet) => ({ label: sheet, obiegi: P[sheet].obiegi });
  const prace = [
    makePracaFromPlan('GRUDZIEŃ 2026 w (D)', [mk('PKM D do 31.12'), hel], '2026-12-13', '2026-12-31', 'D', { mapping: map }),
    makePracaFromPlan('GRUDZIEŃ 2026 w (C)', [mk('PKM C do 27.12'), hel], '2026-12-13', '2026-12-31', 'C', { mapping: map }),
  ];
  for (const pr of prace) {
    const lv = BOOT.lastveh[pr.cal] || {};
    const d0 = calDates(pr.cal, pr.from, pr.to)[0];
    for (const ob of pr.obiegi) {
      const l = lv[oldObName(ob.id)];
      if (l) setProp(ob, vehTokens(l.v).join('+') || l.v, `${l.day} (${l.dow.toLowerCase()})`, d0);
    }
  }
  return prace;
}
/* przebudowa z zachowaniem wpisów użytkownika (pojazdy w dniach, ręczne drużyny, uwagi) */
function rebuildPrace(s) {
  const fresh = buildPrace(); const key = (ob, r) => [ob.id.replace(/\s/g, ''), r.od, r.odj, r.do].join('|');
  for (const np of fresh) {
    const op = s.prace.find(p => p.name === np.name); if (!op) continue;
    np.id = op.id; const old = new Map();
    for (const ob of op.obiegi) for (const r of ob.rows) old.set(key(ob, r), r);
    for (const ob of np.obiegi) for (const r of ob.rows) {
      const o = old.get(key(ob, r)); if (!o) continue;
      if (op.cells[o.uid]) np.cells[r.uid] = op.cells[o.uid]; if (o.uid) r.uid = o.uid; if (o.strike) r.strike = o.strike; if (o.edited) r.edited = o.edited;
      if (!o.carry && (o.sl || o.m1 || o.m2)) { r.sl = o.sl; r.m1 = o.m1; r.m2 = o.m2; r.carry = false; r.inferred = false; }
      if (o.uw) r.uw = o.uw; if (o.mx) r.mx = o.mx;
    }
    const oo = new Map(op.obiegi.map(o => [o.id, o])); for (const ob of np.obiegi) if (oo.get(ob.id) && oo.get(ob.id).prop === undefined) delete ob.prop;
  }
  s.prace = [...fresh, ...s.prace.filter(p => !fresh.some(n => n.name === p.name))]; return s;
}
function bootstrapState() {
  const prace = buildPrace();
  const fleet = seedFleet();
  // ewidencja paliwa z pliku (listopad / grudzień)
  let mon = '2026-11';
  const fuel = BOOT.fuelNov.map((f, i, arr) => {
    if (i > 0 && +f.d < +arr[i - 1].d) mon = '2026-12';
    const v = f.v.replace(/^SA\s*/, '');
    return { id: uid(), date: `${mon}-${pad(+f.d)}`, time: f.h, place: f.m || 'Gdynia', veh: /^36/.test(v) ? v : 'SA' + v, masz: f.masz, dysp: f.dysp, l: +f.l || 0, uw: '' };
  });
  // tylko grudzień – listopad nie jest potrzebny
  for (let i = fuel.length - 1; i >= 0; i--) if (!fuel[i].date.startsWith('2026-12') || (/^SA$/i.test(fuel[i].veh) && !fuel[i].l)) fuel.splice(i, 1);
  clearCrew(prace);
  return {
    v: 1, crew0: true, onlyDec2: true, errata1: true, errata2: true, rebuild3: true, seria2: true, seria3: true, seria4: true, seria5: true, settings: defaultSettings(), prace, cur: prace[0].id, fleet, fuel, rules: defaultRules(), pkph: {}, drivers: BOOT.drivers.slice(),
    rawPlans: BOOT.plans, view: 'grid', log: [],
  };
}
/* PKM (SA) i EZT: na razie bez służb i maszynistów – kreski w kolorze obiegu; obiegi helskie 803-1..3 bez zmian */
function clearCrew(prace) {
  for (const p of prace) for (const ob of (p.obiegi || [])) if (!/^803-[123]$/.test(ob.id)) for (const r of ob.rows) { r.sl = ''; r.m1 = ''; r.m2 = ''; delete r.carry; delete r.inferred; delete r.mx; }
}
function load(raw, strict) {
  try { const s = raw || JSON.parse(localStorage.getItem(LS_KEY)); if (!raw) BOOT_LS_T = (s && s._t) || 0; if (s && s.v === 1) {
      s.settings = { ...defaultSettings(), ...s.settings };
      { const L = s.settings.dyspozytorzy ||= []; if (!L.some(x => /^CIEMI[NŃ]SKI$/i.test(x))) L.push('CIEMIŃSKI'); }
      if (!s.settings.dyspAnon) { if (/^ropela$/i.test(String(s.settings.dyspozytor || '').trim())) s.settings.dyspozytor = ''; s.settings.dyspAnon = 1; }
      if (!s.onlyDec2) { // jednorazowo: zostaw tylko grudzień (D, C, PALIWO, PK+PH)
        s.onlyDec2 = true; // (dawniej: usuwanie stycznia – wyłączone, żeby nigdy nie kasować zakładek Pracy przy wczytaniu kopii)
      }
      if (!s.errata1) { applyErrata(s.prace); s.errata1 = true; }
      if (!s.seria4) { normSeria(s.prace); s.seria2 = s.seria3 = s.seria4 = true; }
      slNormAll(s.prace); /* 10.27 */
      if (!s.seria5) { fixPwSeria(s.prace); s.seria5 = true; }
      if (!s.rebuild3) { rebuildPrace(s); s.rebuild3 = s.errata1 = s.errata2 = true; }
      if (!s.errata2) { for (const p of s.prace) for (const ob of p.obiegi) for (const r of ob.rows) if (r.nr === '?' && /90402/.test(r.fix || '')) r.nr = '90402*)'; applyErrata(s.prace); s.errata2 = true; }
      if (!s.crew0) { clearCrew(s.prace); s.crew0 = true; }
      return s;
    } } catch (e) {
    console.warn(e); if (strict) throw new Error('kopia jest uszkodzona lub niepełna – nic nie zmieniono');
    // uszkodzony zapis: zachowaj kopię surowych danych zamiast nadpisywać je startowym stanem
    try { const rawS = raw ? JSON.stringify(raw) : localStorage.getItem(LS_KEY); if (rawS) { try { const old = Object.keys(localStorage).filter(k => k.startsWith(LS_KEY + '.bad.')).sort(); for (const k of old.slice(0, Math.max(0, old.length - 1))) localStorage.removeItem(k); } catch (e2) { } localStorage.setItem(LS_KEY + '.bad.' + Date.now(), rawS); setTimeout(() => toast('Zapis w przeglądarce był uszkodzony – kopię zachowano (' + LS_KEY + '.bad…), dane wczytam z konta, jeśli są', 'warn'), 1500); } } catch (e2) {}
  }
  const b = bootstrapState(); b._fresh = true; return b;
}
/* znacznik ostatniej zmiany użytkownika (nie startu programu) – decyduje, czy wczytać dane z konta */
let userActed = false;
['keydown', 'pointerdown', 'input', 'drop', 'paste'].forEach(ev => window.addEventListener(ev, () => { userActed = true; }, { capture: true, passive: true }));
let saveT = null, lastSaved = null, saveRunT = 0;
let DATA_REV = 0, _viewSave = false;
function save(now) {
  try { if (typeof oznAliasSync === 'function' && typeof S !== 'undefined' && S) oznAliasSync(); } catch (e) { } /* 10.72: Oznaczenia SA → Praca */
  if (typeof S !== 'undefined' && S && S.prace) slNormAll(S.prace); /* 10.27: „12 / 13” */
  if (!_viewSave) DATA_REV++;
  if (typeof _rv2C !== 'undefined') _rv2C = null; _roC = null;
  clearTimeout(saveT);
  const go = () => { saveT = null;
    // przy starcie: dopóki nie wiadomo, czy zapis na dysku (IndexedDB) nie jest nowszy niż localStorage – nie zapisuj (stary stan dostałby nowy czas i wygrałby)
    if (typeof DUR_BOOTED !== 'undefined' && !DUR_BOOTED && typeof DUR_READY !== 'undefined') { saveT = -2; DUR_READY.then(() => { if (saveT === -2) { saveT = null; save(); } }); return; }
    if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; // podgląd na żywo – nic nie zapisuj lokalnie
    if (typeof mwBeforeSave === 'function') mwBeforeSave(); // drugie okno programu zapisało coś nowszego – najpierw scal
    S._t = Math.max(Date.now(), (S._t || 0) + 1); /* rośnie zawsze – także gdy zegar komputera cofnięto (bateria BIOS, zmiana czasu) */ if (userActed) { S._e = S._t; delete S._fresh; }
    let ok = false, js = null; try { js = JSON.stringify(S); try { localStorage.setItem(LS_KEY, js); } catch (q) { for (const k of ['prs_wx', 'prs_mapext', 'dtFitC']) try { localStorage.removeItem(k); } catch (e3) { } localStorage.setItem(LS_KEY, js); } ok = true; if (typeof mwAfterSave === 'function') mwAfterSave(js); } catch (e) { if (js && typeof durSave === 'function') { durSave(S._t, js); js = null; ok = true; if (!window._lsFullWarn) { window._lsFullWarn = 1; toast('Pamięć przeglądarki pełna – dane zapisuję w zapasowej bazie na dysku. Zrób kopię do pliku.', 'warn'); } } else if (!(typeof CLOUD !== 'undefined' && CLOUD.db)) toast('Nie udało się zapisać w pamięci przeglądarki: ' + e.message, 'err'); }
    if (js && typeof durSave === 'function') durSave(S._t, js);
    if (ok) { lastSaved = new Date(); updateSaveInd(); }
    if (typeof cloudSave === 'function') cloudSave();
    if (typeof safeAfterSave === 'function') safeAfterSave();
    if (typeof liveSave === 'function' && !(typeof LIVE !== 'undefined' && LIVE.applying)) liveSave();
  };
  // pojedyncza zmiana – zapis zaraz po zakończeniu bieżącej operacji (najkrótsze okno przy zaniku prądu); seria zmian – zbiorczo co 40 ms
  if (now) go(); else if (userActed && Date.now() - saveRunT > 250) { saveRunT = Date.now(); saveT = -1; queueMicrotask(() => { if (saveT === -1) go(); }); } else saveT = setTimeout(go, 40);
}
addEventListener('pagehide', () => { if (saveT) save(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) save(true); });
function updateSaveInd() { const el = $('#saveInd'); if (el && lastSaved) el.textContent = 'Zapisano ' + lastSaved.toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
const curPraca = () => S.prace.find(p => p.id === S.cur) || S.prace[0];
function pracaDates(p) { // + dni wstawione ręcznie (p.dAdd), − dni usunięte (p.dDel)
  let ds = calDates(p.cal, p.from, p.to);
  if (p.dDel && p.dDel.length) { const x = new Set(p.dDel); ds = ds.filter(d => !x.has(d)); }
  if (p.dAdd && p.dAdd.length) { const x = new Set(p.dDel || []); ds = [...new Set([...ds, ...p.dAdd.filter(d => !x.has(d))])].sort(); }
  return ds;
}

/* ====================== AUTOMATYCZNE MIESIĄCE ======================
   Na 5 dni przed końcem ostatniego miesiąca w Pracy (i zawsze, gdy miesiąc już się zaczął) tworzy
   Pracę na kolejny miesiąc dla każdego kalendarza (D, C …) – kopia obiegów i kursów z poprzedniego miesiąca,
   bez wpisanych pojazdów; propozycja pojazdu = stan z ostatniego dnia poprzedniego miesiąca.
   Zakładki PALIWO i PK+PH miesiąca pojawiają się same (wynikają z dat Pracy). */
const monLast = m => { const [y, mo] = m.split('-').map(Number); return `${m}-${pad(new Date(Date.UTC(y, mo, 0)).getUTCDate())}`; };
const monNext = m => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${pad(mo + 1)}`; };
const isoToday = () => todayIso();
function lastVehOf(p, ob) {
  const ds = pracaDates(p);
  for (let i = ds.length - 1; i >= 0; i--) {
    const d = ds[i]; let v = '';
    for (const r of ob.rows) { const t = vehTokens(getCell(p, r.uid, d)); if (t.length) v = t.join('+'); }
    if (v) return { v, d };
  }
  return null;
}
const fbkId = x => { x = String(x); let a = 0x811c9dc5, b = 0x01000193 ^ x.length; for (let i = 0; i < x.length; i++) { const c = x.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }; // stały identyfikator z tekstu
/* ---------- nowy miesiąc: kopia planu z poprzedniego miesiąca ----------
   Zasady (jak robi to dyspozytor ręcznie, tylko bez pomyłek):
   • źródło = wszystkie zakładki danego kalendarza, które kursują w ostatnim dniu miesiąca (plan główny + dodatki sięgające końca miesiąca);
   • kursy, których okres kursowania skończył się przed nowym miesiącem (np. „kursuje do 31.12”, sezon), NIE są przenoszone;
   • kursy, które zaczną kursować dopiero w nowym miesiącu albo później, zostają (z oznaczeniem X do dnia startu);
   • godziny inne w wybranych dniach (alt) – zostają tylko te, które dotyczą nowego miesiąca;
   • służby, maszyniści i wyjątki (Alt+Enter) przechodzą z kursem; formatowanie kolumn planu (kolory, pogrubienia, notatki) też;
   • pojazdy NIE są kopiowane – w pierwszym dniu jest szara propozycja = stan z ostatniego dnia poprzedniego miesiąca;
   • obiegi bez żadnego kursu w nowym miesiącu nie są zakładane; kolejność obiegów i kursów bez zmian;
   • identyfikatory stałe (z poprzednich) – dwóch dyspozytorów na żywo zakłada TEN SAM miesiąc, bez dubli. */
function monthSources(s, cal, m) {
  const last = monLast(m);
  return s.prace.filter(p => p.cal === cal && p.from <= last && p.to === last).sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0) || (b.obiegi.length - a.obiegi.length));
}
function rowStillRuns(r, from, to) {
  if (r.vt && r.vt < from) return false;
  if (r.vf && r.vf > to) return true; // zacznie kursować później – zostaje w planie
  if (r.vd) return String(r.vd).split(';').some(d => d >= from) ;
  return true;
}
/* Łatka 10.38: do Pracy Gdyni wchodzą tylko obiegi, które jeżdżą w rejonie Gdyni (Gdynia, Hel, Władysławowo, Wejherowo, Reda, Rumia, Puck, Jastarnia) – obiegi gdyńskie i tur Chojnice – Hel.
   Obiegi Chojnic (Tczew, Słupsk, Piła, Kwidzyn…) i innych zakładów (Poznań: Krzyż – Chojnice – Piła) – nigdy. */
const OB_HOME = /gdyni|\bhel\b|w[łl]adys[łl]aw|wejherow|\breda\b|rumia|puck|jastarn/i;
function obIsHome(L) { const st = (L || []).map(r => (r.od || '') + ' ' + (r.do || '')).join(' '); return !st.trim() || OB_HOME.test(st); }
/* nowy miesiąc z wczytanego rozkładu (S.planFile) zamiast kopii poprzedniego – służby i maszyniści przechodzą po numerze pociągu */
const GEN_EMPTY = () => { const o = {}; for (const f of (typeof GEN_FIELDS !== 'undefined' ? GEN_FIELDS : ['rodz', 'nr', 'linia', 'kurs', 'od', 'odj', 'do', 'prz', 'km', 'vmax', 'seria', 'ile', 'uwagi'])) if (!['vf', 'vt', 'nx', 'vd'].includes(f)) o[f] = ''; return o; }; /* 10.23: brak pustych pól (np. rodzaj) psuł widok zakładki */
function planFillMonth(s, np, cal, m) {
  const P = (s.planFileCal && s.planFileCal[cal] && s.planFileCal[cal].to >= `${m}-01` && s.planFileCal[cal]) || s.planFile; if (!P || !P.obs || P.from > monLast(m) || P.to < `${m}-01`) return false;
  const dates = calDates(cal, np.from, np.to), nn = x => String(x || '').replace(/\D/g, '');
  const crew = new Map(); for (const ob of np.obiegi) for (const r of ob.rows) if (r.sl && nn(r.nr)) crew.set(nn(r.nr), r);
  const obiegi = [];
  for (const [id, L] of P.obs) {
    if (!obIsHome(L)) continue; /* 10.38: obiegi spoza Gdyni nigdy */
    const keep = L.filter(r => dates.some(d => runsOn(r, d))); if (!keep.length) continue;
    obiegi.push({ id, rows: keep.map((r, i) => { const x = { ...GEN_EMPTY(), ...r, uid: 'p' + fbkId(np.id + '|' + id + '|' + i + '|' + r.nr + '|' + r.odj), sl: '', m1: '', m2: '' }; x.uw = x.uw || (/paliw/i.test(x.uwagi || '') ? 'PALIWO' : ''); const c = crew.get(nn(r.nr)); if (c) { x.sl = c.sl; x.m1 = c.m1 || ''; x.m2 = c.m2 || ''; x.carry = true; } return x; }) });
  }
  if (!obiegi.length) return false;
  np.obiegi = obiegi; np.source = 'Automatycznie z rozkładu: ' + (P.files || []).join(', ');
  if (np.autoInfo) { np.autoInfo.obiegi = obiegi.length; np.autoInfo.kursy = obiegi.reduce((a, o) => a + o.rows.length, 0); np.autoInfo.dropped = []; np.autoInfo.droppedOb = []; }
  return true;
}
function clonePracaForMonth(src, m, extra, fmtStore) {
  const srcs = [src, ...(extra || []).filter(x => x !== src)];
  const did = 'm' + fbkId(src.id + '|' + m); // stały identyfikator: dwóch edytorów na żywo tworzy ten sam miesiąc, a nie dwa różne
  const from = `${m}-01`, to = monLast(m), d0 = calDates(src.cal, from, to)[0];
  const nm = `${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
  let name = /^\S+\s+\d{4}/.test(src.name) ? src.name.replace(/^\S+\s+\d{4}/, nm) : `${nm}${src.cal === 'H' ? '' : ` w (${src.cal})`}`;
  name = name.replace(/\s*\((?:od\s*)?\d{1,2}(?:\.\d{1,2})?\s*[-–]\s*\d{1,2}(?:\.\d{1,2})?\)\s*/g, ' ').replace(/\s+/g, ' ').trim(); // „(10-20)” z dodatku nie przechodzi
  const np = JSON.parse(JSON.stringify({ ...src, cells: {}, obiegi: [] }));
  for (const k of ['source', 'created', 'auto', 'autoInfo', 'dAdd', 'dDel']) delete np[k];
  Object.assign(np, { id: did, name, from, to, cells: {}, auto: m, created: new Date().toISOString(), source: 'Automatycznie z: ' + srcs.map(x => x.name).join(' + ') });
  const info = { obiegi: 0, kursy: 0, dropped: [], droppedOb: [], crew: 0, fmt: 0 };
  const seen = new Set(); const fmtNew = {};
  const F = fmtStore !== undefined ? fmtStore : ((typeof S !== 'undefined' && S && S.fmt) || null);
  for (const sp of srcs) for (const ob of sp.obiegi) {
    if (seen.has(ob.id)) continue; seen.add(ob.id);
    const o = JSON.parse(JSON.stringify({ ...ob, rows: [] })); delete o.prop;
    for (const r of ob.rows) {
      if (!rowStillRuns(r, from, to)) { info.dropped.push(`${ob.id} ${r.nr}${r.vt ? ' (do ' + plDate(r.vt) + ')' : ''}`); continue; }
      const x = JSON.parse(JSON.stringify(r)); x.uid = 'r' + fbkId(r.uid + '|' + m); delete x.fix;
      if (x.alt) { for (const d of Object.keys(x.alt)) if (d < from || d > to) delete x.alt[d]; if (!Object.keys(x.alt).length) delete x.alt; }
      if (x.vd) { const v = String(x.vd).split(';').filter(d => d >= from); if (v.length) x.vd = v.join(';'); else delete x.vd; }
      if (x.nx) { const v = String(x.nx).split(';').filter(p => (p.split('..')[1] || p) >= from); if (v.length) x.nx = v.join(';'); else delete x.nx; }
      if (x.sl || x.m1) info.crew++;
      // formatowanie kolumn planu (nie dni) przechodzi do nowego kursu
      if (F) for (const k of FIXED_COLS_KEYS()) { const f = F[`g|${sp.id}|${r.uid}|${k}`]; if (f) { fmtNew[`g|${did}|${x.uid}|${k}`] = JSON.parse(JSON.stringify(f)); info.fmt++; } }
      o.rows.push(x);
    }
    if (!o.rows.length) { info.droppedOb.push(ob.id); continue; }
    const lv = lastVehOf(sp, ob);
    if (lv && d0) o.prop = { v: lv.v, src: `${plDate(lv.d)} (${DOW[dow(lv.d)].toLowerCase()})`, date: d0 };
    info.obiegi++; info.kursy += o.rows.length;
    np.obiegi.push(o);
  }
  if (F) for (const k in fmtNew) if (!F[k]) F[k] = fmtNew[k];
  np.autoInfo = info;
  return np;
}
const FIXED_COLS_KEYS = () => (typeof FIXED_COLS !== 'undefined' ? FIXED_COLS.map(c => c.k) : ['sl', 'm1', 'm2', 'rodz', 'nr', 'kurs', 'km', 'seria', 'od', 'odj', 'do', 'prz', 'uw']);
/* naprawa danych po starym wczytaniu planu obiegów (raz, sama, przy otwarciu – także „Na żywo”):
   • kursy z arkusza, któremu program nie odczytał okresu (np. „PKM od 01.01.27”), weszły też do grudnia – zostają tylko kursy z okresem,
   • obiegi Chojnic (bez dojazdu do Gdyni / na Hel) – usunięte, tur Chojnice – Hel zostaje,
   • puste zakładki przyszłych miesięcy założone tym wczytaniem – usunięte, podpowiedzi pojazdów – usunięte. Wpisy pojazdów zostają. */
function repairImport1(s, today) {
  const now = (today || isoToday()).slice(0, 7), isImp = q => /Generator|dodatek:/.test(q.source || ''); let n = 0; const info = [];
  if (!(s.prace || []).some(isImp)) return null;
  const used = q => Object.values(q.cells || {}).some(c => c && Object.keys(c).length);
  const home = /gdyni|\bhel\b|w[łl]adys[łl]aw|wejherow|\breda\b|rumia|puck|jastarn/i;
  const gone = s.prace.filter(q => isImp(q) && q.from.slice(0, 7) > now && !used(q));
  if (gone.length && gone.length < s.prace.length) { s.prace = s.prace.filter(q => !gone.includes(q)); info.push('usunięte puste zakładki: ' + gone.map(q => q.name).join(', ')); }
  let dup = 0, ch = [];
  for (const p of s.prace) {
    if (!isImp(p)) continue;
    const bounded = p.obiegi.some(o => o.rows.some(r => r.vf || r.vt));
    for (const ob of p.obiegi) {
      const drop = r => { if (p.cells) delete p.cells[r.uid]; };
      if (bounded && (ob.rows.some(r => r.vf || r.vt) || /Generator/.test(p.source || ''))) { /* obieg tylko z arkusza bez okresu (np. PKM 8a w C) */ const keep = ob.rows.filter(r => r.vf || r.vt || r.vd || (p.cells && p.cells[r.uid] && Object.keys(p.cells[r.uid]).length)); ob.rows.filter(r => !keep.includes(r)).forEach(r => { drop(r); dup++; }); ob.rows = keep; }
      const st = ob.rows.map(r => (r.od || '') + ' ' + (r.do || '')).join(' ');
      if (/chojnic/i.test(st) && !home.test(st)) { ob.rows.forEach(drop); ob.rows = []; if (!ch.includes(ob.id)) ch.push(ob.id); }
      delete ob.prop;
    }
    p.obiegi = p.obiegi.filter(o => o.rows.length); delete p.auto; delete p.autoInfo;
  }
  if (dup) info.push(`usunięte zdublowane kursy: ${dup}`); if (ch.length) info.push('usunięte obiegi Chojnic: ' + ch.join(', '));
  if (!gone.length && !dup && !ch.length) return null;
  s.log = s.log || []; s.log.unshift({ t: new Date().toISOString(), who: 'auto', txt: 'Naprawa po wczytaniu planu obiegów – ' + info.join('; ') });
  return info.join('; ');
}
function ensureMonths(s, today, force, target) {
  if (!s || !s.prace || !s.prace.length || (!force && s.settings && s.settings.autoMonth === false)) return [];
  today = today || isoToday();
  const made = [];
  // miesiące, w których są już inne arkusze (PALIWO, PK+PH, SYTUACJA, LICZNIKI) – Praca dla nich zakłada się od razu
  const want = new Set(); try { for (const f of s.fuel || []) if (f && f.date) want.add(f.date.slice(0, 7)); for (const d of Object.keys(s.sytu || {})) if (/^\d{4}-\d\d-\d\d$/.test(d) && !(s.sytu[d] && s.sytu[d]._auto)) want.add(addDays(d, 1).slice(0, 7)); /* 10.44: sytuacja D/D+1 należy do miesiąca D+1 */ for (const d of Object.keys(s.lk || {})) if (/^\d{4}-\d\d-\d\d$/.test(d) && !(s.lk[d] && s.lk[d]._auto)) want.add(d.slice(0, 7)); for (const [m, o] of Object.entries(s.pkph || {})) if (/^\d{4}-\d\d$/.test(m) && o && Object.keys(o).length) want.add(m); } catch (e) { }
  { const lim = monNext(today.slice(0, 7)); for (const w of [...want]) if (w > lim) want.delete(w); } // literówka w dacie (np. 2028 zamiast 2026) nie może sama założyć dziesiątek miesięcy – dalej tylko ręcznie (Rok → Miesiąc → ＋ utwórz)
  if (target) want.add(target); // agR: wybrany w panelu Rok → Miesiąc – założyć po kolei aż do niego
  for (let guard = 0; guard < 24; guard++) {
    let any = false;
    const cals = [...new Set(s.prace.map(p => p.cal))];
    for (const cal of cals) {
      // ostatni miesiąc tego kalendarza, którego plan sięga końca miesiąca
      const ends = s.prace.filter(p => p.cal === cal && p.to === monLast(p.to.slice(0, 7))).map(p => p.to.slice(0, 7)).sort();
      if (!ends.length) continue;
      const m = ends[ends.length - 1];
      if (s.prace.some(p => p.cal === cal && p.to > monLast(m))) continue; // jest już coś dalej (np. dodatek na część miesiąca) – nie zakładaj obok
      if (!force && addDays(monLast(m), -5) > today && ![...want].some(w => w > m)) continue;            // jeszcze za wcześnie (5 dni przed końcem miesiąca)
      if (force && monNext(m) > monNext(today.slice(0, 7)) && ![...want].some(w => w > m)) continue;      // ręcznie: najwyżej miesiąc następny po bieżącym
      const nm = monNext(m);
      if (s.prace.some(p => p.from.slice(0, 7) <= nm && p.to.slice(0, 7) >= nm && (p.cal === cal || p.cal === 'H' || cal === 'H'))) continue;
      if ((s.noAuto || []).includes(nm + '|' + cal)) { if (!force) continue; s.noAuto = s.noAuto.filter(x => x !== nm + '|' + cal); } // zakładka H (codziennie) obejmuje D i C
      const srcs = monthSources(s, cal, m); if (!srcs.length) continue;
      const main = srcs.find(p => p.from === `${m}-01`) || srcs[0];
      const np = clonePracaForMonth(main, nm, srcs, s.fmt || null);
      planFillMonth(s, np, cal, nm);
      if (!np.obiegi.length) continue;
      s.prace.push(np); made.push(np.name); any = true;
      const I = np.autoInfo; s.log = s.log || [];
      s.log.unshift({ t: new Date().toISOString(), who: 'auto', txt: `Utworzono ${np.name} z „${srcs.map(x => x.name).join(' + ')}”: ${I.obiegi} obiegów, ${I.kursy} kursów, ${I.crew} z drużyną${I.fmt ? ', formatowanie ' + I.fmt + ' kom.' : ''}${I.dropped.length ? `; nie przeniesiono ${I.dropped.length} kursów (skończył się okres kursowania): ${I.dropped.slice(0, 12).join(', ')}${I.dropped.length > 12 ? '…' : ''}` : ''}${I.droppedOb.length ? `; bez obiegów: ${I.droppedOb.join(', ')}` : ''}` });
    }
    if (!any) break;
  }
  if (made.length) s.prace.sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0); // stabilnie: kolejność kalendarzy jak dotąd
  // propozycje pojazdów w automatycznych miesiącach, dopóki nic w nich nie wpisano – stan z końca poprzedniego miesiąca
  for (const p of s.prace) if (p.auto && (!target || made.includes(p.name)) && !Object.values(p.cells || {}).some(c => Object.keys(c).length)) {
    const prev = s.prace.filter(x => x.cal === p.cal && x.to < p.from).sort((a, b) => a.to < b.to ? 1 : -1)[0]; if (!prev) continue;
    const d0 = calDates(p.cal, p.from, p.to)[0];
    for (const ob of p.obiegi) { const po = prev.obiegi.find(o => o.id === ob.id); const lv = po && lastVehOf(prev, po); if (lv && d0) setProp(ob, lv.v, `${plDate(lv.d)} (${DOW[dow(lv.d)].toLowerCase()})`, d0); }
  }
  return made;
}
function logChange(txt) { S.log.unshift({ t: new Date().toISOString(), who: S.settings.dyspozytor, txt }); S.log.length = Math.min(S.log.length, 300); }

/* ====================== WARTOŚCI KOMÓREK + UNDO ====================== */
/* propozycja pojazdu na 1. dzień – odrzucenia (off) zostają, gdy dzień ten sam */
function setProp(ob, v, src, date) { if (ob.prop && ob.prop.date === date) { ob.prop.v = v; ob.prop.src = src; } else ob.prop = { v, src, date }; }
const undoStack = [], redoStack = [];
/* limit pamięci: maks. 300 kroków, w tym maks. 30 pełnych kopii (snapshotów) */
let undoTrimQ = false; function undoTrim() { undoTrimQ = false; const t = undoStack; if (t.length > 300) Array.prototype.splice.call(t, 0, t.length - 300); let s = 0; for (let i = t.length - 1; i >= 0; i--) if (t[i].snap || t[i].before) { if (++s > 30) { Array.prototype.splice.call(t, 0, i + 1); break; } } }
undoStack.push = function (...a) { Array.prototype.push.apply(this, a); if (!undoTrimQ) { undoTrimQ = true; queueMicrotask(undoTrim); } return this.length; }; /* 10.30: przycinanie po zakończeniu operacji – łączenie kroków (np. Ctrl+przeciągnięcie kopii zakładki) nie gubi indeksów */
function getCell(p, rowUid, date) { return (p.cells[rowUid] || {})[date] || ''; }
function setCellRaw(p, rowUid, date, v) {
  if (!p.cells[rowUid]) p.cells[rowUid] = {};
  try { const old = p.cells[rowUid][date]; if (old !== v) { const T = S.vehT = S.vehT || {}, now = Date.now(); for (const x of [old, v]) if (x) for (const t of vehTokens(x)) T[resolveVeh2(t) || t] = now; } } catch (e) { } /* 10.16: czas zmiany pojazdu w Pracy – „wygrywa to, co później” w Sytuacji */
  if (v === '' || v == null) delete p.cells[rowUid][date]; else p.cells[rowUid][date] = v;
}
function findRow(p, rowUid) { for (const ob of p.obiegi) for (const r of ob.rows) if (r.uid === rowUid) return { ob, r }; return null; }
/* ch: {u: rowUid, f: field | 'd:YYYY-MM-DD', v: nowa wartość} */
function applyChanges(changes, label) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return 0; } // podgląd na żywo – tylko odczyt
  const p = curPraca(); const batch = [];
  for (const c of changes) {
    if (c.f === 'sl' && typeof c.v === 'string') c.v = slFmt(c.v); /* 10.27 */
    let old, fl = null;
    if (c.f.startsWith('d:')) { const d = c.f.slice(2); old = getCell(p, c.u, d); if (old === c.v) continue; setCellRaw(p, c.u, d, c.v); }

    else { const fr = findRow(p, c.u); if (!fr) continue; old = fr.r[c.f] ?? ''; if (old === c.v) continue; fl = { c: fr.r.carry, e: fr.r.edited ? { ...fr.r.edited } : undefined }; fr.r[c.f] = c.v; if (['sl', 'm1', 'm2'].includes(c.f)) fr.r.carry = false; if (!['sl', 'm1', 'm2', 'uw', 'mx'].includes(c.f)) { fr.r.edited = fr.r.edited || {}; fr.r.edited[c.f] = true; } }
    batch.push({ p: p.id, u: c.u, f: c.f, old, v: c.v, ...(fl ? { fl, fl2: (r => ({ c: r.carry, e: r.edited ? { ...r.edited } : undefined }))(findRow(p, c.u).r) } : {}) });
  }
  if (!batch.length) return 0;
  undoStack.push({ label, batch }); undoTrimLater(); /* MECHANIZM 10.80 (28.12.2026, Nie usuwać): limit 300 kroków przycinany PO zakończeniu operacji (nie w jej trakcie) – wklejanie, scalanie kroków i odblokowane komórki poznają swój krok po długości stosu, a przy pełnym stosie długość stała w miejscu i Ctrl+Z gubił wpis */
  redoStack.length = 0;
  if (label) logChange(`${p.name}: ${label} (${batch.length} kom.)`);
  afterChange(batch);
  return batch.length;
}
function undoRedo(redo) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return; } /* podgląd – tylko do odczytu */
  const st = redo ? redoStack : undoStack, other = redo ? undoStack : redoStack;
  const op = st.pop(); if (!op) { toast(redo ? 'Nie ma czego ponowić' : 'Nie ma czego cofnąć'); return; }
  const p = op.custom ? null : S.prace.find(x => x.id === op.batch[0].p); if (!p && !op.custom) { toast('Ten arkusz już nie istnieje – pominięto cofnięcie', 'warn'); return; }
  if (op.custom) { const tk = op.tab; const go = tk && S.view === 'grid' && tk !== curTabKey() && typeof sheetTabsAll === 'function' && sheetTabsAll().some(t => t.key === tk); (redo ? op.redo : op.undo)(); other.push(op); if (go && curTabKey() !== tk) openTab(tk); toast((redo ? 'Ponowiono: ' : 'Cofnięto: ') + op.label + (go ? ' – zakładka przełączona' : '')); return; }
  const _onSheet = S.view === 'grid' && !curTabKey().startsWith('p:');
  if (p.id !== S.cur) { S.cur = p.id; S.tab = 'p:' + p.id; renderAll(); }
  const _live = typeof LIVE !== 'undefined' && LIVE.mode === 'edit'; let _skip = 0;
  for (const b of (redo ? op.batch : [...op.batch].reverse())) {
    const val = redo ? b.v : b.old;
    /* praca na żywo: komórkę zmienił w międzyczasie inny dyspozytor → nie nadpisujemy jego nowszego wpisu */
    if (_live) { const want = String((redo ? b.old : b.v) ?? ''); let now; if (b.f.startsWith('d:')) now = getCell(p, b.u, b.f.slice(2)); else { const fr0 = findRow(p, b.u); now = fr0 ? fr0.r[b.f] : undefined; } if (now !== undefined && String(now ?? '') !== want) { _skip++; continue; } }
    if (b.f.startsWith('d:')) setCellRaw(p, b.u, b.f.slice(2), val); else { const fr = findRow(p, b.u); if (fr) { fr.r[b.f] = val; const fl = redo ? b.fl2 : b.fl; if (fl) { if (fl.c === undefined) delete fr.r.carry; else fr.r.carry = fl.c; if (fl.e === undefined) delete fr.r.edited; else fr.r.edited = { ...fl.e }; } } }
  }
  other.push(op);
  if (op.fmt && typeof fmtPut === 'function') fmtPut(op.fmt.keys, redo ? op.fmt.news : op.fmt.olds);
  afterChange(op.batch);
  if (op.fmt && typeof renderGrid === 'function' && S.view === 'grid' && !_onSheet) renderGrid(true);
  if (_onSheet && typeof renderSheet === 'function') { try { MECH.invalidate(); } catch (e) { } renderSheet(); }
  toast((redo ? 'Ponowiono: ' : 'Cofnięto: ') + (op.label || 'zmiana') + (_skip ? ` · ${_skip} kom. zmienił w międzyczasie inny dyspozytor – zostawiono jego wpis` : ''), _skip ? 'warn' : undefined);
}
let afterChangeHooks = [];
function afterChange(batch) { save(); for (const f of afterChangeHooks) f(batch); }

/* ====================== ANALIZA / KONTROLA ====================== */
function obiegDayInfo(p, ob, date) {
  const rows = ob.rows.filter(r => runsOn(r, date) && !r.strike); // kurs wykreślony nie liczy się
  const toks = new Map(), kmBy = new Map(); let km = 0, kmRun = 0, first = null, last = null, tags = new Set();
  for (const r of rows) {
    const v = getCell(p, r.uid, date); const vt = vehTokens(v);
    for (const t of vt) { toks.set(t, (toks.get(t) || 0) + 1); kmBy.set(t, (kmBy.get(t) || 0) + (+r.km || 0)); }
    if (vt.length) kmRun += (+r.km || 0);
    for (const t of TAGS) if (hasTag(v, t.key)) tags.add(t.key);
    km += (+r.km || 0);
    const sp = rowSpan(r); if (sp) { if (!first || sp[0] < first.s) first = { s: sp[0], r }; if (!last || sp[1] > last.e) last = { e: sp[1], r }; }
  }
  let swaps = []; try { swaps = daySwaps(p, date).filter(x => x.ob === ob); } catch (e) { }
  for (const x of swaps) { kmBy.set(x.t, (kmBy.get(x.t) || 0) + x.km); kmRun += x.km; }
  const veh = [...toks.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const filled = rows.filter(r => getCell(p, r.uid, date)).length;
  return { swaps, rows, veh, km, kmRun, kmBy, first, last, tags, filled, p1: rows.some(r => /P1/i.test(r.prz_k)) };
}
/* ====================== PODMIANA JEDNOSTEK W CIĄGU DNIA ======================
   W obiegu do pewnego kursu jadą jedne jednostki, a od następnego – inne (np. usterka: do 9:45 „5745+5772”,
   od 11:36 „1250+1266”). Plan nie ma wtedy zjazdu ani wyjazdu, więc program sam dolicza:
   • jednostkom schodzącym – zjazd ze stacji ostatniego kursu do GP albo do Cisowej,
   • jednostkom wchodzącym – wyjazd z GP / Cisowej do stacji pierwszego kursu.
   Kierunek wskazuje dopisek w komórce: „5745+5772 GP” / „… CIS” (zjazd), „1250 GP” / „1250 CIS” (wyjazd);
   bez dopisku – zajezdnia domyślna z Ustawień (GP). Odległości – z kursów zjazdowych w planie
   (Gdynia Gł. ↔ GP ≈ 3 km, Gdynia Gł. ↔ Cisowa ≈ 7 km, Chylonia ↔ Cisowa ≈ 2 km). Gdy jednostka tego dnia
   jedzie dalej w innym obiegu z tej samej stacji (przejście między obiegami) – nic się nie dolicza. */
const SWAP_DEF = { gp: 3.3, cis: 6.7 };
const swapDepotOf = v => { const u = String(v || '').toUpperCase(); return /\bCIS/.test(u) ? 'cis' : /\bGP\b|\bPOST/.test(u) ? 'gp' : ''; };
const stWords = x => norm(x).replace(/[.\-]/g, ' ').split(/\s+/).filter(Boolean);
/* Łatka 10.4: jedna stacja – kilka nazw (GP = Gdynia Postojowa = Gdynia Post.; CIS = Gdynia Cisowa = Gdynia Cis. = Gdynia Cisowa Postojowa = Cisowa Postojowa; GO = Gdynia Główna = Gdynia Gł. = Gdynia Główna Osobowa). Tylko porównanie – wpisy bez zmian. */
const stAlias = x => { const n = stWords(x).join(' '); if (!n) return ''; if (/^(gdynia )?cis/.test(n)) return 'CIS'; if (/^gp$|^(gdynia )?post/.test(n)) return 'GP'; if (/^go$|^gdynia g(l|lowna)?( os(ob|obowa)?)?$/.test(n)) return 'GO'; return ''; };
const stDep = x => { const a = stAlias(x); return a === 'GO' ? '' : a; };
function sameSt(a, b) { const ca = stAlias(a), cb = stAlias(b); if (ca || cb) return ca === cb; const A = stWords(a), B = stWords(b); if (!A.length || A.length !== B.length) return false; return A.every((w, i) => w.startsWith(B[i]) || B[i].startsWith(w)); }
let _depKm = null;
function depotKm(st, dep) { // km ze stacji do zajezdni (z planu), albo null
  if (!_depKm) { _depKm = []; for (const q of S.prace) for (const ob of q.obiegi) for (const r of ob.rows) { const a = typeof depotOf === 'function' ? depotOf(r.od) : '', b = typeof depotOf === 'function' ? depotOf(r.do) : ''; if (!(+r.km > 0) || (!!a === !!b)) continue; _depKm.push({ st: a ? r.do : r.od, dep: a || b, km: +r.km }); } }
  if (typeof depotOf === 'function' && depotOf(st) === dep) return 0;
  // najczęstsza odległość w planie (pojedyncze nietypowe wpisy nie psują wyniku)
  const cnt = new Map(); for (const x of _depKm) if (x.dep === dep && sameSt(x.st, st)) { const k = Math.round(x.km * 10) / 10; cnt.set(k, (cnt.get(k) || 0) + 1); }
  if (!cnt.size) return depotKmPath(st, dep); return [...cnt.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}
// brak bezpośredniego zjazdu w planie (np. Gdańsk Wrzeszcz, Pruszcz Gd., Osowa → GP / Cisowa): najkrótsza trasa po km kursów z planu
let _depG = null;
function depotKmPath(st, dep) {
  const key = x => stWords(x).join(' ');
  if (!_depG) { _depG = new Map(); const add = (a, b, km) => { if (!a || !b || a === b) return; if (!_depG.has(a)) _depG.set(a, new Map()); const m = _depG.get(a); if (!m.has(b) || m.get(b) > km) m.set(b, km); };
    for (const q of S.prace || []) for (const ob of q.obiegi) for (const r of ob.rows) { const km = +r.km; if (!(km > 0) || km > 80) continue; const a = typeof depotOf === 'function' && depotOf(r.od) ? '@' + depotOf(r.od) : key(r.od), b = typeof depotOf === 'function' && depotOf(r.do) ? '@' + depotOf(r.do) : key(r.do); add(a, b, km); add(b, a, km); } }
  let src = key(st); if (!_depG.has(src)) { src = [..._depG.keys()].find(k => k[0] !== '@' && sameSt(k, st)); if (!src) return null; }
  const D = new Map([[src, 0]]), done = new Set();
  for (;;) { let u = null, best = Infinity; for (const [k, v] of D) if (!done.has(k) && v < best) { best = v; u = k; } if (u == null || best > 120) return null; if (u === '@' + dep) return Math.round(best * 10) / 10; done.add(u);
    for (const [v, w] of _depG.get(u) || []) { if (v[0] === '@' && v !== '@' + dep) continue; const nd = best + w; if (!D.has(v) || D.get(v) > nd) D.set(v, nd); } }
}
let _swapCache = new Map();
afterChangeHooks.push(() => { _swapCache = new Map(); _depKm = null; _depG = null; });
function daySwaps(p, d) {
  const key = p.id + '|' + d; if (_swapCache.has(key)) return _swapCache.get(key);
  const out = []; const def = (S.settings && S.settings.swapDepot) || 'gp';
  const isDep = x => typeof depotOf === 'function' && !!depotOf(x);
  // wszystkie kursy dnia z pojazdami (do wykrycia przejść między obiegami)
  const seg = []; const perOb = [];
  for (const ob of p.obiegi) {
    const rows = (typeof depotOrder === 'function' ? depotOrder(ob.rows).rows : ob.rows).filter(r => runsOn(r, d) && !r.strike);
    const L = rows.map(r => { const v = getCell(p, r.uid, d); return { r, v, t: [...new Set(vehTokens(v).map(x => (typeof resolveVeh2 === 'function' && resolveVeh2(x)) || x))], sp: rowSpan(r, d) }; });
    perOb.push([ob, L]); for (const x of L) if (x.t.length) seg.push({ ob, ...x });
  }
  const contAfter = (t, x) => seg.some(y => y.r !== x.r && y.t.includes(t) && y.sp && x.sp && y.sp[0] >= x.sp[1] && sameSt(y.r.od, x.r.do));
  const contBefore = (t, x) => seg.some(y => y.r !== x.r && y.t.includes(t) && y.sp && x.sp && y.sp[1] <= x.sp[0] && sameSt(y.r.do, x.r.od));
  for (const [ob, L] of perOb) {
    const F = L.filter(x => x.t.length); // kursy z wpisanymi pojazdami, kolejno
    for (let i = 0; i + 1 < F.length; i++) {
      const a = F[i], b = F[i + 1]; const A = new Set(a.t), B = new Set(b.t);
      const leave = a.t.filter(t => !B.has(t)), join = b.t.filter(t => !A.has(t));
      if (!leave.length && !join.length) continue;
      if (hasTag(a.v + ' ' + b.v, 'ŁĄCZ.')) continue; // łączenie / rozłączenie składu na stacji
      if ((!join.length || !leave.length) && ((a.r.ile || '') !== (b.r.ile || '') || String(a.r.seria || '').split('+').length !== String(b.r.seria || '').split('+').length)) continue; // zmiana składu wg planu (dołączenie / odczepienie)
      const dep = swapDepotOf(a.v) || swapDepotOf(b.v) || def;
      for (const t of leave) {
        if (isDep(a.r.do) || contAfter(t, a)) continue; // plan sam zjeżdża / jedzie dalej w innym obiegu
        let km = depotKm(a.r.do, swapDepotOf(a.v) || dep), est = false; if (km == null) { km = SWAP_DEF[swapDepotOf(a.v) || dep]; est = true; }
        out.push({ kind: 'zj', t, ob, r: a.r, st: a.r.do, dep: swapDepotOf(a.v) || dep, km, est });
      }
      for (const t of join) {
        if (isDep(b.r.od) || contBefore(t, b)) continue;
        const dj = swapDepotOf(b.v) || dep;
        let km = depotKm(b.r.od, dj), est = false; if (km == null) { km = SWAP_DEF[dj]; est = true; }
        out.push({ kind: 'wy', t, ob, r: b.r, st: b.r.od, dep: dj, km, est });
      }
    }
  }
  // koniec dnia: ostatni kurs z pojazdami kończy się np. w Gdańsku Wrzeszczu / Pruszczu / Osowie / Gdyni Gł., a w komórce dopisano GP albo CIS → dojazd do zajezdni
  for (const [ob, L] of perOb) {
    const F = L.filter(x => x.t.length); if (!F.length) continue;
    const a = F[F.length - 1], da = swapDepotOf(a.v);
    if (da && !isDep(a.r.do)) for (const t of a.t) {
      if (contAfter(t, a) || out.some(o => o.kind === 'zj' && o.t === t && o.r === a.r)) continue;
      let km = depotKm(a.r.do, da), est = false; if (km == null) { km = SWAP_DEF[da]; est = true; }
      out.push({ kind: 'zj', t, ob, r: a.r, st: a.r.do, dep: da, km, est, end: 1 });
    }
  }
  _swapCache.set(key, out); return out;
}
const swapTxt = s => `${s.kind === 'zj' ? 'zjazd' : 'wyjazd'} ${s.t}: ${s.kind === 'zj' ? s.st + ' → ' + (s.dep === 'cis' ? 'Gdynia Cisowa' : 'Gdynia Postojowa') : (s.dep === 'cis' ? 'Gdynia Cisowa' : 'Gdynia Postojowa') + ' → ' + s.st} +${(Math.round(s.km * 10) / 10).toLocaleString('pl-PL')} km${s.est ? ' (szacunkowo)' : ''}`;
function validate(p) {
  const issues = []; const dates = pracaDates(p); const st = S.settings;
  const cellFlags = {}; // uid|date -> 'err'|'warn'
  const flag = (u, d, lv) => { const k = u + '|' + d; if (cellFlags[k] !== 'err') cellFlags[k] = lv; };
  for (const ob of p.obiegi) for (const r of ob.rows) if (r.fix) issues.push({ lv: r.nr === '?' ? 'warn' : 'info', cat: 'Błąd w Szkicu', d: dates[0], u: r.uid, txt: `${ob.id} ${r.od} ${r.odj} → ${r.do}: ${r.nr === '?' ? 'brak numeru pociągu' : 'nr ' + r.nr} – ${r.fix}` });
  // 1. Konflikty pojazdów (ten sam pojazd w dwóch obiegach w nakładającym się czasie)
  const skDone = new Set();
  for (const d of dates) {
    const occ = new Map();
    for (const ob of p.obiegi) for (const r of ob.rows) {
      if (!runsOn(r, d) || r.strike) continue;
      const v = getCell(p, r.uid, d); if (!v) continue;
      const sp = rowSpan(r, d); if (!sp) continue;
      const tk = vehTokens(v); for (const t0 of tk) { const t = (typeof resolveVeh2 === 'function' && resolveVeh2(t0)) || t0; if (!occ.has(t)) occ.set(t, []); occ.get(t).push({ ob, r, sp }); }
      const sk = sklCheck(tk); if (sk) flag(r.uid, d, 'warn'); if (sk && !skDone.has(ob.id + '|' + v)) { skDone.add(ob.id + '|' + v); issues.push({ lv: 'warn', cat: 'Skład pociągu', d, u: r.uid, txt: `${ob.id} ${r.nr} (${v}): ${sk}` }); }
    }
    for (const [t, list] of occ) {
      const done = new Set();
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a.ob === b.ob) continue;
        if (a.sp[0] < b.sp[1] - 1 && b.sp[0] < a.sp[1] - 1) {
          const key = [a.ob.id, b.ob.id].sort().join('/');
          flag(a.r.uid, d, 'err'); flag(b.r.uid, d, 'err');
          if (done.has(key)) continue; done.add(key);
          issues.push({ lv: 'err', cat: 'Konflikt taboru', d, u: a.r.uid, txt: `Pojazd ${t} jednocześnie w ${a.ob.id} (${a.r.nr} ${a.r.odj}) i ${b.ob.id} (${b.r.nr} ${b.r.odj})` });
        }
      }
    }
  }
  // 1b. Pojazd niedostępny w Gdyni (Chojnice / wyłączony / UTK)
  for (const d of dates) for (const ob of p.obiegi) for (const r of ob.rows) {
    if (!runsOn(r, d) || r.strike) continue; const v = getCell(p, r.uid, d); if (!v) continue;
    for (const t of vehTokens(v)) { const vid = resolveVeh2(t); if (!vid) continue; const av = MECH.avail(vid, d); if (av !== 'GD' && (av === 'X' || av === 'UTK' || av === 'NAPR')) /* MECHANIZM 10.84 (dyspozytor 31.12.2026): pojazd z Chojnic / innej miejscowości w naszych obiegach (tura na wymianę) – bez czerwonej kratki i bez błędu w Kontroli; zostaje tylko dla wyłączonych (X, UTK, naprawa). Nie usuwać. */ { flag(r.uid, d, 'err'); if (r === ob.rows.find(x => runsOn(x, d) && !x.strike && vehTokens(getCell(p, x.uid, d)).includes(t))) issues.push({ lv: 'err', cat: 'Pojazd niedostępny', d, u: r.uid, txt: `${ob.id}: ${vid} jest ${av === 'CH' ? 'w Chojnicach' : MECH.availLabel[av]} – nie może jechać w Gdyni` }); } }
  }
  // 1d. Rodzaj pociągu a typ pojazdu: ROJ/PWJ = EZT, ROM/PWM = szynobus (hybryda pasuje do obu) – informacja, raz na obieg i pociąg
  try { const seenRT = new Set();
    for (const d of dates) for (const ob of p.obiegi) for (const r of ob.rows) {
      const rz = String(r.rodz || '').toUpperCase().trim(); if (!/^(RO|PW)[JM]$/.test(rz) || !runsOn(r, d) || r.strike) continue;
      const v = getCell(p, r.uid, d); if (!v) continue;
      for (const t of vehTokens(v)) { const vid = resolveVeh2(t); if (!vid) continue;
        const hyb = /^36WEhb/i.test(vid) || (typeof vehTypX === 'function' && vehTypX(vid) === 'HYB');
        if (hyb) continue;
        const sa = typeof isFuelVeh === 'function' && isFuelVeh(vid), ez = typeof isElecVeh === 'function' && isElecVeh(vid);
        const bad = (rz.endsWith('J') && sa && !ez) ? 'szynobus (SA), a rodzaj ' + rz + ' jest dla EZT' : (rz.endsWith('M') && ez && !sa) ? 'EZT, a rodzaj ' + rz + ' jest dla szynobusu' : '';
        const k = ob.id + '|' + r.nr + '|' + vid; if (!bad || seenRT.has(k)) continue; seenRT.add(k);
        issues.push({ lv: 'info', cat: 'Rodzaj pociągu', d, u: r.uid, txt: `${ob.id}: ${r.nr} – ${vid} to ${bad} (sprawdź)` });
      }
    }
  } catch (e) { }
  // 2. Brak obsady taborowej
  const today = todayIso();
  for (const d of dates) for (const ob of p.obiegi) {
    const inf = obiegDayInfo(p, ob, d);
    if (inf.rows.length && inf.filled === 0) issues.push({ lv: d < today ? 'info' : 'warn', cat: 'Brak taboru', d, u: inf.rows[0].uid, txt: `${ob.id}: brak przydzielonego pojazdu` });
    else if (inf.rows.length && inf.filled < inf.rows.length) {
      const miss = inf.rows.filter(r => !getCell(p, r.uid, d));
      issues.push({ lv: 'warn', cat: 'Niepełna obsada', d, u: miss[0].uid, txt: `${ob.id}: ${miss.length} z ${inf.rows.length} kursów bez pojazdu (od ${miss[0].nr} ${miss[0].odj})` });
    }
    if (inf.veh.length > 0 && inf.p1) {
      // informacja o P1
    }
  }
  // 3. Ciągłość obiegu i czas nawrotu
  if (st.kontrolaCiaglosci) for (const ob of p.obiegi) {
    const rows = ob.rows.filter(r => rowSpan(r)).map(r => ({ r, sp: rowSpan(r) })).sort((a, b) => a.sp[0] - b.sp[0]);
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      if (a.r.kurs !== b.r.kurs && !/H/.test(a.r.kurs + b.r.kurs)) continue;
      const gap = b.sp[0] - a.sp[1];
      const sa = norm(a.r.do).replace(/[^a-z]/g, '').slice(0, 7), sb = norm(b.r.od).replace(/[^a-z]/g, '').slice(0, 7);
      if (gap >= 0 && gap < st.minNawrot && /RO|MO/.test(b.r.rodz)) issues.push({ lv: 'warn', cat: 'Krótki nawrót', u: b.r.uid, txt: `${ob.id}: ${a.r.nr} przyj. ${a.r.prz} → ${b.r.nr} odj. ${b.r.odj} (${gap} min) – ${b.r.od}` });
      if (gap < 0 && sa === sb) issues.push({ lv: 'warn', cat: 'Nakładanie kursów', u: b.r.uid, txt: `${ob.id}: ${b.r.nr} (${b.r.odj}) odjeżdża przed przyjazdem ${a.r.nr} (${a.r.prz})` });
    }
  }
  // 1c. Prognoza przeglądów: pojazd jedzie w obiegu, a P1/P2/PH wypada dziś–jutro albo jest już po terminie
  try { const t0 = todayIso(), lim = addDays(t0, 1); const seen = new Set();
    for (const [vid, days] of fleetUsage()) { if (!MECH.veh(vid)) continue; const F = MECH.forecast(vid);
      for (const [d, L] of Object.entries(F.by)) { if (d > lim) continue; for (const x of L) { const key = vid + x.typ + d; if (seen.has(key)) continue; seen.add(key);
        const dRun = x.run || (x.k === 'late' ? d : addDays(d, 1)); const u0 = days[dRun] && days[dRun].rows.find(q => q.p === p); if (!u0) continue;
        if (x.k === 'late') flag(u0.r.uid, dRun, 'err');
        issues.push({ lv: x.k === 'late' ? 'err' : 'warn', cat: 'Przegląd ' + x.typ, d: dRun, u: u0.r.uid, txt: `${vid}: ${x.txt}` }); } } } } catch (e) { console.warn('prognoza', e); }
  // 1d. Paliwo (szacunek): pojazd spalinowy jedzie dziś–jutro, a stan zbiornika spadnie poniżej rezerwy
  try { const t0 = todayIso(), lim = addDays(t0, 1);
    for (const [vid, days] of fleetUsage()) { if (!isFuelVeh(vid) || !MECH.veh(vid)) continue; const s = fuelState(vid); if (!s.need || s.need > lim) continue;
      const u0 = days[s.need] && days[s.need].rows.find(q => q.p === p); if (!u0) continue;
      issues.push({ lv: s.late ? 'err' : 'warn', cat: 'Paliwo', d: s.need, u: u0.r.uid, txt: `${vid}: ${s.late ? 'poniżej rezerwy – zatankuj przed wyjazdem' : 'zatankuj najpóźniej przed wyjazdem'} ${plDate(s.need)} (ok. ${NF0.format(s.lvl)} L, ${s.pct}% – szacunek)` }); } } catch (e) { console.warn('paliwo', e); }
  // 3b. Każdy kurs musi mieć służbę i maszynistę
  for (const ob of p.obiegi) {
    const miss = ob.rows.filter(r => !r.strike && (!r.sl || !(r.m1 || r.m2)));
    for (const r of miss) for (const d of dates) if (runsOn(r, d)) { flag(r.uid, 'crew', 'warn'); break; }
    if (miss.length) issues.push({ lv: 'warn', cat: 'Brak drużyny', u: miss[0].uid, txt: `${ob.id}: ${miss.length} kurs(ów) bez służby lub maszynisty (pierwszy: ${miss[0].nr} ${miss[0].odj})` });
  }
  // 4. Czas pracy drużyn
  for (const sl of sluzby(p)) {
    if (sl.praca > st.maxPraca) issues.push({ lv: 'warn', cat: 'Czas pracy', u: sl.rows[0].r.uid, txt: `Służba ${sl.id} (${sl.m1 || '—'}): ${durFmt(sl.praca)} h > ${durFmt(st.maxPraca)} h` });
  }
  // 5. Uwagi z planu obiegów (gwiazdki, zmiany godzin)
  for (const ob of p.obiegi) for (const r of ob.rows) if (r.uwagi && /kursuje|\d{1,2}\.\d{2}/i.test(r.uwagi)) issues.push({ lv: 'info', cat: 'Uwaga RJ', u: r.uid, txt: `${ob.id} ${r.nr}: ${r.uwagi}` });
  { // brak pojazdu: jedna linia na obieg (z liczbą dni)
    const grp = new Map(), out = [];
    for (const it of issues) { if (it.cat !== 'Brak taboru') { out.push(it); continue; } const k = it.lv + '|' + it.txt; if (!grp.has(k)) { grp.set(k, Object.assign({}, it, { _n: 1, _last: it.d })); out.push(grp.get(k)); } else { const g = grp.get(k); g._n++; g._last = it.d; } }
    for (const g of grp.values()) { if (g._n > 1) g.txt += ` – ${g._n} dni (${plDate(g.d)}–${plDate(g._last)})`; delete g._n; delete g._last; }
    issues.length = 0; issues.push(...out);
  }
  return { issues, cellFlags };
}
/* ====================== SŁUŻBY (drużyny trakcyjne) ====================== */
function sluzby(p) {
  const map = new Map();
  for (const ob of p.obiegi) for (const r of ob.rows) {
    if (!r.sl) continue;
    const ids = String(r.sl).split('/').map(s => s.trim()).filter(Boolean);
    const names = [r.m1, r.m2].join('/').split('/').map(s => s.trim()).filter(x => x && x !== 'X');
    ids.forEach((id, i) => {
      if (!map.has(id)) map.set(id, { id, rows: [], names: new Set() });
      const s = map.get(id); s.rows.push({ ob, r });
      if (names[i]) s.names.add(names[i]); else names.forEach(n => s.names.add(n));
    });
  }
  const st = S.settings;
  const list = [...map.values()].map(s => {
    s.rows = s.rows.filter(x => rowSpan(x.r)).sort((a, b) => rowSpan(a.r)[0] - rowSpan(b.r)[0]);
    if (!s.rows.length) return null;
    const a = rowSpan(s.rows[0].r)[0], b = rowSpan(s.rows[s.rows.length - 1].r)[1];
    s.start = a - st.przyg; s.end = b + st.zdanie; s.praca = s.end - s.start;
    s.jazda = s.rows.reduce((t, x) => { const sp = rowSpan(x.r); return t + (sp[1] - sp[0]); }, 0);
    s.km = s.rows.reduce((t, x) => t + (+x.r.km || 0), 0);
    s.m1 = [...s.names].join(' / ');
    s.obiegi = [...new Set(s.rows.map(x => x.ob.id))];
    // najdłuższa przerwa
    let mx = 0; for (let i = 1; i < s.rows.length; i++) mx = Math.max(mx, rowSpan(s.rows[i].r)[0] - rowSpan(s.rows[i - 1].r)[1]);
    s.przerwa = mx;
    return s;
  }).filter(Boolean);
  return list.sort((x, y) => (parseInt(x.id) || 9999) - (parseInt(y.id) || 9999) || x.id.localeCompare(y.id));
}
/* ====================== TABOR ====================== */
function fleetAliasMap() {
  const m = new Map();
  for (const f of S.fleet) { if (f.alias) for (const a of f.alias.split(/[,\s]+/)) if (a) m.set(a.toUpperCase(), f.id); m.set(f.id.toUpperCase(), f.id); }
  return m;
}
function vehicleUsage(p) {
  const am = fleetAliasMap(); const dates = pracaDates(p); const use = new Map();
  const get = t => { const id = am.get(t) || t; if (!use.has(id)) use.set(id, { id, days: {}, km: 0, p1: {} }); return use.get(id); };
  for (const d of dates) for (const ob of p.obiegi) {
    for (const r of ob.rows) {
      if (!runsOn(r, d)) continue;
      const v = getCell(p, r.uid, d);
      for (const t of vehTokens(v)) {
        const u = get(t);
        (u.days[d] = u.days[d] || new Set()).add(ob.id);
        u.km += (+r.km || 0);
        if (/P1/i.test(r.prz_k)) u.p1[d] = true;
      }
    }
  }
  return use;
}

/* skład: dowolne połączenie pojazdów (EZT, SA, hybrydy 36WEhb – każdy z każdym); ostrzegamy tylko przy więcej niż 3 jednostkach */
function sklCheck(tokens) {
  const raw = [...new Set(tokens || [])];
  if (raw.length > 3) return `${raw.length} jednostki w składzie – dozwolone najwyżej 3`;
  return '';
}

/* odmiana: plN(1,'pole','pola','pól') → „1 pole”, 3 → „3 pola”, 5 → „5 pól” */
function plN(n, one, few, many) { const a = Math.abs(n), d = a % 10, t = a % 100; return n + ' ' + (a === 1 ? one : (d >= 2 && d <= 4 && !(t >= 12 && t <= 14)) ? few : many); }
function undoTrimLater() { clearTimeout(undoTrimLater._t); undoTrimLater._t = setTimeout(() => { try { if (undoStack.length > 300) undoStack.splice(0, undoStack.length - 300); } catch (e) { } }, 1500); }
