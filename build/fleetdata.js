'use strict';
/* ====================== TABOR POLREGIO – PRS GDYNIA (dane przeglądowe) ======================
   Źródło: arkusz „Obliczanie przebiegu do P2” (zakładki EZT, EN57mod, SA), stan na 03.12.2026.
   Tylko pojazdy POLREGIO (bez pojazdów Urzędu Marszałkowskiego).
   lic = stan licznika w dniu `licData`; p2Nast = licznik, przy którym wypada P2; swiad = termin ważności świadectwa.
   P1 = przegląd kontrolny (PK), P2 = przegląd okresowy, PH = przegląd hamulca. */
const CYKLE = {
  EN57:    { P1: { km: 1700, dni: 7, dniTxt: '8 dni z dniem przeglądu', opis: '1 700 km lub 8 dni licząc dzień przeglądu (P1 16-go → następny najpóźniej 23-go)' }, P2: { km: 10000, dni: 42, opis: '10 000 km / 42 dni' } },
  EN57AP:  { P1: { km: 2500, dni: 5, tolH: 12, opis: '2 500 km lub 120 h ±12 h' }, P2: { km: 25000, dni: 45, tolDni: 5, opis: '25 000 km / 45 ±5 dni' } },
  EN57ALd: { P1: { km: 2500, twardy: true, opis: '2 500 km – ani km więcej' }, P2: { dni: 45, opis: '45 dni' } },
  SA133:   { P1: { km: 15000, kmTol: 10, dni: 15, opis: '15 000 km ±10% / 15 dni' }, P2: { km: 30000, kmTol: 10, opis: '30 000 km ±10%' }, PH: { dni: 7, tolDni: 1, opis: 'hamulec co 7 dni – najpóźniej 8. dnia (SA133-025…028)' } },
  SA136:   { P1: { km: 15000, kmTol: 10, opis: '15 000 km ±10%' }, P2: { km: 30000, kmTol: 10, opis: '30 000 km ±10%' }, PH: { dni: 7, opis: 'hamulec co 7 dni (SA136-013…019)' } },
  'SA133-PKM': { P1: { km: 15000, kmTol: 10, opis: '15 000 km ±10% (PKM – tylko km)' }, P2: { km: 30000, kmTol: 10, opis: '30 000 km ±10%' }, PH: { dni: 7, opis: 'hamulec co 7 dni (SA133-029…031)' } },
  'SA136-old': { P1: { km: 3200, kmTol: 25, dni: 7, opis: '3 200 km ±25% / co 7 dni' }, P2: { km: 25000, kmTol: 10, dni: 61, mies: 2, opis: '25 000 km ±10% / 2 miesiące (P2 02.01 → do 02.03 włącznie)' } },
  SA137:   { P1: { km: 3600, kmTol: 10, dni: 6, tolH: 12, opis: '3 600 km ±10% / 6 dni ±12 h' }, P2: { km: 30000, kmTol: 10, dni: 60, mies: 2, tolDni: 6, opis: '30 000 km ±10% / 2 miesiące (P2 02.01 → do 02.03 włącznie) ±6 dni' } },
  SA138:   { P1: { km: 3600, kmTol: 10, dni: 6, tolH: 12, opis: '3 600 km ±10% / 6 dni ±12 h' }, P2: { km: 30000, kmTol: 10, dni: 60, mies: 2, tolDni: 6, opis: '30 000 km ±10% / 2 miesiące (P2 02.01 → do 02.03 włącznie) ±6 dni' } },
  '36WEhb': { P1: { km: 5000, opis: 'wyłącznie 5 000 km' }, P2: { km: 50000, opis: '50 000 km' } },
  /* wagony rowerowe 120A (bez napędu) – PM (przegląd kontrolny, w programie typ P1) co 5 dni; P2 co 6 miesięcy (P2/1 ↔ P2/2, wg arkusza przebiegów) */
  'SA133-CH': { P1: { dni: 10, opis: 'PK co 10 dni (SA133-004, 005 – Chojnice)' }, P2: { km: 30000, kmTol: 10, dni: 90, mies: 3, opis: '30 000 km ±10% lub co 3 miesiące – co pierwsze (P2 19.01 → do 19.04 włącznie)' } /* 10.44 (19.12.2026, dyspozytor): P1 tylko dni (co 10), P2 = 30 000 km ±10% LUB równe 3 miesiące */, PH: { dni: 5, opis: 'PH co 5 dni (SA133-004, 005)' } },
  '120A':  { P1: { dni: 5, opis: 'PM co 5 dni – tylko dni, bez km, od następnego dnia: PM 21 → ważny 22–26' }, P2: { dni: 182, mies: 6, opis: 'P2 co 6 miesięcy (P2/1 ↔ P2/2)' } },
};
const FLEET_SEED = [
  // ---- EZT EN57 (zakładka EZT) – licznik = ostatni P1
  ['EN57-1185', 'EN57', '2026-11-09', 'P2', 110061, '2026-12-01', 114256, '2030-09-22', [['2026-11-10', 107166], ['2026-11-26', 108616], ['2026-12-01', 110061]]],
  ['EN57-1247', 'EN57', '2026-11-12', 'P2', 33676, '2026-12-03', 38755, '2031-08-04', [['2026-11-14', 31502], ['2026-11-30', 32924], ['2026-12-03', 33676]]],
  ['EN57-1250', 'EN57', '2026-11-08', 'P2', 65648, '2026-11-30', 68066, '2031-03-16', [['2026-11-15', 59472], ['2026-11-19', 61117], ['2026-11-23', 62664], ['2026-11-25', 64102], ['2026-11-30', 65648]], 'Data nast. P2: 06.12.2026'],
  ['EN57-1266', 'EN57', '2026-09-03', 'P2', 76226, '2026-10-09', 84227, '2030-11-20', [['2026-10-09', 76226]]],
  ['EN57-1280', 'EN57', '2026-11-23', 'P2', 261455, '2026-12-02', 268254, '2029-04-11', [['2026-12-02', 261455]]],
  ['EN57-1367', 'EN57', '2026-11-12', 'P2', 380141, '2026-12-03', 382696, '2027-07-03', [['2026-11-20', 375855], ['2026-11-22', 377274], ['2026-11-29', 378826], ['2026-12-03', 380141]], 'P3: 20.04.2026 (198 256 km)'],
  ['EN57-1380', 'EN57', '2026-11-16', 'P2', 129628, '2026-12-03', 134782, '2030-07-14', [['2026-11-26', 127981], ['2026-12-03', 129628]], 'P3: 04.02.2025 (201 516 km)'],
  ['EN57-1392', 'EN57', '2026-10-28', 'P2', 285637, '2026-12-01', 291655, '2029-01-15', [['2026-11-09', 283977], ['2026-11-19', 283993], ['2026-11-26', 284118], ['2026-12-01', 285637]]],
  ['EN57-1450', 'EN57', '2026-10-29', 'P2', 34879, '2026-12-01', 37755, '2031-05-27', [['2026-11-02', 30691], ['2026-11-17', 32132], ['2026-11-24', 33578], ['2026-12-01', 34879]], 'P3: 21.01.2026 (198 605 km)'],
  ['EN57-1482', 'EN57', '2026-11-14', 'P2', 14010, '2026-12-03', 19873, '2031-10-15', [['2026-11-26', 12477], ['2026-12-03', 14010]]],
  // ---- EN57 zmodernizowane (zakładka EN57mod)
  // stan od 13.12.2026: EN57AP tylko 1603 i 1618, EN57AL brak, EN57ALd 4 szt. (2208, 2209, 2224, 2233); EN90 i 31WEbb przechodzą do SKM
  ['EN57AP-1603', 'EN57AP', '', '', null, '2026-12-03', null, '', []],
  ['EN57AP-1618', 'EN57AP', '', '', null, '2026-12-03', null, '', []],
  ['EN57ALd-2208', 'EN57ALd', '', '', null, '2026-12-03', null, '', []],
  ['EN57ALd-2209', 'EN57ALd', '', '', null, '2026-12-03', null, '', []],
  ['EN57ALd-2224', 'EN57ALd', '', '', null, '2026-12-03', null, '', []],
  ['EN57ALd-2233', 'EN57ALd', '', '', null, '2026-12-03', null, '', []],
  // ---- Autobusy szynowe (zakładka SA) – licznik = km nast. P2 − km do nast. P2
  ['SA133-004', 'SA133-CH', '', '', null, '', null, '', [], 'Chojnice – cykl: PK co 10 dni, PH co 5 dni, P2 co 30 000 km ±10% lub co 3 miesiące (wpisz ostatni przegląd w PK+PH)'],
  ['SA133-005', 'SA133-CH', '', '', null, '', null, '', [], 'Chojnice – cykl: PK co 10 dni, PH co 5 dni, P2 co 30 000 km ±10% lub co 3 miesiące (wpisz ostatni przegląd w PK+PH)'],
  ['SA133-025', 'SA133', '2026-10-23', 'P2/1+S', 245532, '2026-12-03', 270711, '2033-11-12', [], 'P3: 12.11.2026'],
  ['SA133-026', 'SA133', '2026-09-23', 'PU2/1+S', 314121, '2026-12-03', 326197, '2033-12-11', [], 'Data nast. P2: P3'],
  ['SA133-027', 'SA133', '2026-11-25', 'P2', 299417, '2026-12-03', 326329, '2033-01-12', [], 'Data nast.: 29.11.2026 P3'],
  ['SA133-028', 'SA133', '2026-10-17', 'P2/2+S', 234059, '2026-12-03', 247052, '2033-09-18', []],
  ['SA133-029', 'SA133', '2026-11-06', 'P2/1', 225903, '2026-12-03', 255903, '2033-11-30', []],
  ['SA133-030', 'SA133', '2026-08-07', 'P2/1', 224823, '2026-12-03', 240654, '2033-03-31', [], 'Data nast.: 12.12.2026 PU2/2'],
  ['SA133-031', 'SA133', '2026-11-29', 'P2/1', 216265, '2026-12-03', 246265, '2033-05-13', [], 'Data nast.: 28.11.2026 P2/1'],
  ['SA136-007', 'SA136-old', '2026-11-06', 'P2/1', 870891, '2026-12-03', 882315, '2028-09-28', []],
  ['SA136-008', 'SA136-old', '2026-09-15', 'P2/1', 860381, '2026-12-03', 874807, '2028-09-29', [], 'Data nast.: 17.10.2026'],
  ['SA136-009', 'SA136-old', '2026-07-11', 'P2/1', 887347, '2026-12-03', 901516, '2026-11-15', [], 'Data nast.: P3 · ŚWIADECTWO WYGASŁO 15.11.2026'],
  ['SA136-013', 'SA136', '2026-09-15', 'P3', 305193, '2026-12-03', 310150, '2033-08-05', [], 'Data nast.: 09.12.2026 P2/1'],
  ['SA136-014', 'SA136', '2026-11-03', 'P2', 364097, '2026-12-03', 394097, '2033-03-07', []],
  ['SA136-015', 'SA136', '2026-10-10', 'P2/2+S', 403987, '2026-12-03', 420782, '2032-12-07', []],
  ['SA136-016', 'SA136', '2026-11-27', 'P2/1', 360115, '2026-12-03', 390115, '2033-04-29', [], 'Data nast.: 29.11.2026 P2/1'],
  ['SA136-017', 'SA136', '2026-12-03', 'P2/2', 376134, '2026-12-03', 406134, '2033-04-01', []],
  ['SA136-018', 'SA136', '2026-09-28', 'P2/1+S', 324618, '2026-12-03', 339038, '2033-06-21', []],
  ['SA136-019', 'SA136', '2026-09-20', 'P2/1+S', 319065, '2026-12-03', 335145, '2033-06-17', []],
  ['SA137-001', 'SA137', '2026-10-11', 'P2+S', 862114, '2026-12-03', 876470, '2028-11-09', [], 'Data nast. P2: 10.12.2026'],
  ['SA137-002', 'SA137', '2026-10-18', 'P2+S', 764638, '2026-12-03', 778013, '2028-11-09', []],
  ['SA137-006', 'SA137', '2026-10-06', 'P3', 406479, '2026-12-03', 421035, '2032-07-05', [], 'Data nast. P2: 08.12.2026'],
  ['SA137-007', 'SA137', '2026-09-19', 'P2+S', 377173, '2026-12-03', 407173, '2032-01-16', [], '28.09.2026 P3'],
  ['SA137-009', 'SA137', '2026-10-17', 'P2+S', 426784, '2026-12-03', 444828, '2032-06-14', []],
  ['SA138-001', 'SA138', '2026-11-07', 'P2', 974770, '2026-12-03', 997800, '2028-11-21', []],
  ['SA138-002', 'SA138', '2026-10-23', 'P2+S', 1067397, '2026-12-03', 1079000, '2028-02-07', []],
  ['SA138-003', 'SA138', '2026-10-25', 'P2+S', 1033170, '2026-12-03', 1047229, '2028-07-04', []],
  ['SA138-004', 'SA138', '2026-08-20', 'P2', 845841, '2026-12-03', 866475, '2028-04-26', [], 'POJAZD WYŁĄCZONY DECYZJĄ UTK', 'UTK'],
  ['SA138-005', 'SA138', '2026-10-18', 'P2+S', 571676, '2026-12-03', 585667, '2032-02-12', []],
  // ---- Hybrydy
  ['36WEhb-005', '36WEhb', '2026-08-23', 'P2/5', 260740, '2026-12-03', 284620, '2030-06-19', []],
  ['36WEhb-006', '36WEhb', '2026-07-20', 'P2/6', 312486, '2026-12-03', 331124, '2030-06-19', []],
  ['36WEhb-007', '36WEhb', '2026-09-30', 'P2/2/S', 294100, '2026-12-03', 325478, '2030-08-07', []],
  ['36WEhb-008', '36WEhb', '2026-11-22', 'P2', 231109, '2026-12-03', 281109, '2030-08-07', []],
  // ---- Wagony rowerowe 120A (arkusz „Przebiegi wagonów”, stan 15.12.2026): ostatnie P2 i PM (P1) z licznikiem km
  ['120A-005', '120A', '2026-10-16', 'P2/1', 58782, '2026-10-21', null, '', [['2026-10-21', 58782]], 'Świadectwo wg arkusza przebiegów: 14.04.2026'],
  ['120A-045', '120A', '2026-09-17', 'P2/1', 66243, '2026-10-20', null, '', [['2026-09-26', 66243], ['2026-10-01', 66243], ['2026-10-06', 66243], ['2026-10-10', 66243], ['2026-10-15', 66243], ['2026-10-20', 66243]], 'Świadectwo wg arkusza przebiegów: 06.05.2025'],
  ['120A-115', '120A', '2026-10-07', 'P2/1', 42359, '2026-10-17', null, '', [['2026-10-12', 42359], ['2026-10-17', 42359]], 'Świadectwo wg arkusza przebiegów: 14.04.2026'],
  ['120A-136', '120A', '2026-10-09', 'P2/1', 40507, '2026-10-19', null, '', [['2026-10-14', 40507], ['2026-10-19', 40507]], 'Świadectwo wg arkusza przebiegów: 14.04.2026'],
  ['120A-244', '120A', '2026-09-07', 'P2/1', 466333, '2026-12-12', null, '', [['2026-11-17', 465767], ['2026-11-22', 466333], ['2026-11-27', 466333], ['2026-12-02', 466333], ['2026-12-07', 466333], ['2026-12-12', 466333]], 'Świadectwo wg arkusza przebiegów: 10.06.2027'],
  ['120A-367', '120A', '2026-09-15', 'P2/1', 515362, '2026-10-17', null, '', [['2026-09-24', 513660], ['2026-09-29', 513660], ['2026-10-03', 514226], ['2026-10-08', 515362], ['2026-10-13', 515362], ['2026-10-17', 515362]], 'Świadectwo wg arkusza przebiegów: 06.05.2025'],
  ['120A-372', '120A', '2026-10-16', 'P2/1', 46887, '2026-12-15', null, '', [['2026-11-20', 46887], ['2026-11-25', 46887], ['2026-11-30', 46887], ['2026-12-05', 46887], ['2026-12-10', 46887], ['2026-12-15', 46887]], 'Świadectwo wg arkusza przebiegów: 19.03.2028'],
  ['120A-385', '120A', '2026-10-03', 'P2/1', 545744, '2026-12-15', null, '', [['2026-11-20', 545744], ['2026-11-25', 545744], ['2026-11-30', 545744], ['2026-12-05', 545744], ['2026-12-10', 545744], ['2026-12-15', 545744]], 'Świadectwo wg arkusza przebiegów: 19.03.2028'],
];
/* wagony rowerowe 120A – dane z tabeli (stan 25.04.2025): kable wielokrotnego, miejsca, przedziały rowerowe, fotele */
const WAG120A_DATA = (() => { const K1 = 'tylko z SA Pesa 18 pinowe', K2 = '18 pinowe PESA i 22 pinowe NEWAG', P2r = '2 przedziały rowerowe po 14 wieszaków każdy', P1r = '1-przedział rowerowy';
  return {
    '005': { inw: '50 51 21-08 005-3', kable: K1, miejsca: 56, przedz: P2r, wieszaki: '28', fotele: 'Fotele 2osob. szt.12 = 24 miejsca; Fotele 4 osob. szt.8 = 32 miejsca' },
    '045': { inw: '50 51 21-18 045-7', kable: K1, miejsca: 56, przedz: P2r, wieszaki: '28', fotele: 'Fotele 2osob. szt.12 = 24 miejsca; Fotele 4 osob. szt.8 = 32 miejsca' },
    '115': { inw: '50 51 21-18 115-8', kable: K1, miejsca: 56, przedz: P2r, wieszaki: '28', fotele: 'Fotele 2osob. szt.12 = 24 miejsca; Fotele 4 osob. szt.8 = 32 miejsca' },
    '136': { inw: '50 51 21-18 136-4', kable: K2, miejsca: 72, przedz: P1r, wieszaki: '14', fotele: 'Fotele 2osob. szt.12 = 24 miejsca; Fotele 4 osob. szt.12 = 48 miejsca' },
    '244': { inw: '50 51 21-18 244-6', kable: K2, miejsca: 88, przedz: 'bez wieszaków', wieszaki: 'bez wieszaków', fotele: 'Fotele 2osob. szt.12 = 24 miejsca; Fotele 4 osob. szt.16 = 64 miejsca' },
    '367': { inw: '50 51 21-18 367-5', kable: K2, miejsca: 72, przedz: P1r, wieszaki: '14', fotele: 'Fotele 2osob. szt.12 = 24; Fotele 4 osob. szt.16 = 48 miejsca' },
    '372': { inw: '50 51 21-18 372-5', kable: K2, miejsca: 72, przedz: P1r, wieszaki: '14', fotele: 'Fotele 2osob. szt.12 = 24; Fotele 4 osob. szt.12 = 48 miejsca' },
    '385': { inw: '50 51 21-18 385-7', kable: K2, miejsca: 72, przedz: P1r, wieszaki: '14', fotele: 'Fotele 2osob. szt.12 = 24; Fotele 4 osob. szt.12 = 48 miejsca' },
  }; })();
const isCoachVeh = f => /^120A/i.test(String((f && typeof f === 'object' ? (f.cyk || f.id) : f) || ''));
/* oznaczenia pojazdów wpisywane w Pracy (skróty dyspozytorów) */
const DEFAULT_ALIAS = {
  '36WEhb-005': '85', '36WEhb-006': '86', '36WEhb-007': '87', '36WEhb-008': '88',
  'SA133-025': '30', 'SA133-026': '31', 'SA133-027': '32', 'SA133-028': '33', 'SA133-029': '50', 'SA133-030': '51', 'SA133-031': '52',
  'SA136-007': '60', 'SA136-008': '61', 'SA136-009': '62',
  'SA136-013': '63', 'SA136-014': '64', 'SA136-015': '65', 'SA136-016': '66', 'SA136-017': '67', 'SA136-018': '68', 'SA136-019': '69',
  'SA137-001': '18', 'SA137-002': '19', 'SA137-006': '20', 'SA137-007': '21', 'SA137-009': '22',
  'SA138-001': '24', 'SA138-002': '25', 'SA138-003': '26', 'SA138-004': '27', 'SA138-005': '23',
  '120A-005': '005B', '120A-045': '045B', '120A-115': '115B', '120A-136': '136B', '120A-244': '244B', '120A-367': '367B', '120A-372': '372B', '120A-385': '385B',
};
const DEFAULT_LOC = { 'SA137-001': 'CH', 'SA137-002': 'CH', 'SA136-007': 'CH', 'SA136-008': 'CH', 'SA136-009': 'CH' };
function seedFleet(old) {
  const prev = new Map((old || []).map(f => [f.id, f]));
  return FLEET_SEED.map(([id, cyk, p2Data, p2Typ, lic, licData, p2Nast, swiad, p1Hist, uw, stan]) => {
    const o = prev.get(id) || {};
    return {
      id, cyk, ser: vSeries(id) || cyk, owner: 'POLREGIO', p2Data, p2Typ, lic, licData, p2Nast, swiad,
      p1: p1Hist.map(([d, km]) => ({ d, km })), ph: [], uw: uw || '', alias: o.alias || DEFAULT_ALIAS[id] || '',
      baza: DEFAULT_LOC[id] || 'GD', stan: stan || 'OK',
      // zmiany wprowadzone przez użytkownika mają pierwszeństwo przed danymi startowymi
      ...(o.id ? fleetKeep(o, { lic, licData, p1: p1Hist }) : {}),
    };
  }).concat((old || []).filter(f => f && f.id && !FLEET_SEED.some(s => s[0] === f.id)));
}
function fleetKeep(o, sd) {
  const k = {};
  for (const f of ['uw', 'baza', 'bazaHist', 'stan', 'swiad', 'owner']) if (o[f] !== undefined && o[f] !== '') k[f] = o[f];
  if (Array.isArray(o.ph) && o.ph.length) k.ph = o.ph;
  if (o.licData && (!sd.licData || String(o.licData) >= String(sd.licData)) && o.lic != null && o.lic !== '') { k.lic = o.lic; k.licData = o.licData; }
  if (Array.isArray(o.p1) && o.p1.length > (sd.p1 || []).length) k.p1 = o.p1;
  return k;
}
