/* ===== NADRZĘDNA ZASADA DYSPOZYTORA (powtarzana wielokrotnie – NIE POMIJAĆ) =====
   Przed KAŻDYM wydaniem łatki: na OSTATECZNEJ wersji (po zamrożeniu zmian) przetestować na kopii danych
   (1) każdy nowy punkt 400–500+ razy – wynik musi być 100%; 99% = szukać przyczyny, poprawić, testować od nowa;
   (2) PEŁNĄ regresję wszystkich łatek i wszystkich próśb z rozmów od początku (10.0 … bieżąca) – każdy naprawiony błąd ma nigdy nie wrócić.
   Dopiero potem Nowości + Samouczek i wydanie. */
/* agZ (10.39): KOPIUJ DO TAB – Sytuacja taborowa 1:1 do arkusza „TAB” (Warszawa).
   Arkusz TAB ma własną listę i kolejność pojazdów (np. EN57 678, 682, których nie ma w naszej Sytuacji),
   więc zwykłe kopiowanie kolumny przesuwa położenia na złe pojazdy. Tu: raz wklejasz listę Seria + Numer z TAB,
   program ją pamięta i kopiuje wybraną kolumnę DOKŁADNIE w kolejności wierszy TAB (pojazd, którego u nas nie ma = pusta komórka).
   Czysty tekst (bez formatów) – w TAB wklej Ctrl+Shift+V, kolory, ramki i listy rozwijane TAB zostają. */
const syTabSer = s => String(s || '').toUpperCase().replace(/[\s.\-_]/g, '');
function syTabParse(txt) {
  const out = [];
  for (const line of String(txt || '').replace(/\r/g, '').split('\n')) {
    const t = line.split('\t').map(x => x.trim());
    let ni = -1; for (let i = t.length - 1; i >= 0; i--) if (/^\d{1,5}$/.test(t[i])) { ni = i; break; }
    if (ni < 0) { const m = /([A-Za-z0-9.]*[A-Za-z][A-Za-z0-9.]*)\s*[-\s]\s*(\d{1,5})\s*$/.exec(line); out.push(m ? { s: syTabSer(m[1]), n: +m[2], raw: line.trim() } : { s: '', n: null, raw: line.trim() }); continue; }
    let s = ''; for (let i = ni - 1; i >= 0; i--) if (/[A-Za-z]/.test(t[i]) && /\d/.test(t[i])) { s = syTabSer(t[i]); break; }
    out.push({ s, n: +t[ni], raw: t.filter(Boolean).join(' ') });
  }
  while (out.length && !out[out.length - 1].raw) out.pop();
  return out;
}
function syTabMatch(list, rows) {
  const ours = rows.filter(r => r && !r.lbl && !r.hala && r.id).map(r => { const m = /^(.*?)-0*(\d+)$/.exec(String(r.id)); return m ? { r, s: syTabSer(m[1]), n: +m[2] } : null; }).filter(Boolean);
  const used = new Set(), res = list.map(() => null);
  /* 10.71: dopasowanie w 3 przejściach (najpierw dokładna seria dla WSZYSTKICH) – wcześniej np. „SA135 19” zabierał SA136-019, a „SA 137 2” – SA138-002 */
  const pass = [(o, it) => o.s === it.s, (o, it) => o.s.startsWith(it.s) || it.s.startsWith(o.s), (o, it) => o.s.slice(0, 4) === it.s.slice(0, 4)];
  for (const eq of pass) list.forEach((it, i) => { if (res[i] || it.n == null || !it.s) return; const o = ours.find(o => !used.has(o.r) && o.n === it.n && eq(o, it)); if (o) { used.add(o.r); res[i] = o.r; } });
  return { res, notInTab: ours.filter(o => !used.has(o.r)).map(o => o.r.id) };
}
/* 10.71 MECHANIZM „TAB = PEŁNA LISTA Z UKRYTYMI WIERSZAMI” (dyspozytor 23.12.2026, plik TAB.XII.2026, arkusz gd):
   w TAB między pojazdami Gdyni są UKRYTE wiersze innych pojazdów (np. EN57 1112, 1128, 1184, 1324…, EN90, 31Webb).
   Google wkleja też do ukrytych wierszy – dlatego z 18 widocznych wchodziło 12. Tu wbudowana pełna lista bloku dnia
   (126 wierszy, z ukrytymi, w kolejności TAB); ukryty pojazd = pusta komórka (w TAB są puste). Lista zapisana wcześniej
   z samych widocznych wierszy (podzbiór tej listy) jest zastępowana pełną. Na końcu nie dokleja pustych wierszy
   (nie czyści wagonów/lokomotyw w TAB, których u nas nie ma). Nie usuwać. */
const SY_TAB_GD = "EN57\t678\nEN57\t682\nEN57\t1112\nEN57\t1128\nEN57\t1184\nEN57\t1185\nEN57\t1247\nEN57\t1250\nEN57\t1266\nEN57\t1280\nEN57AL\t1324\nEN57\t1367\nEN57\t1380\nEN57\t1392\nEN57AP\t1435\nEN57.\t1450\nEN57AL\t1464\nEN57.\t1482\nEN57AP\t1507\nEN57AL\t1531\nEN57AL\t1550\nEN57AP\t1603\nEN57AP\t1618\nEN57AL\t1786\nEN57Ald\t2208\nEN57Ald\t2209\nEN57Ald\t2224\nEN57Ald\t2233\nEN90\t1\nEN90\t2\nEN90\t3\nEN90\t4\nEN90\t5\nEN90\t6\nEN90\t7\nEN90\t8\nEN90\t9\nEN90\t10\n31Webb\t17\n31Webb\t18\n31Webb\t19\n31Webb\t28\n31Webb\t29\n31Webb\t30\n31Webb\t31\n31Webb\t32\n31Webb\t33\n31Webb\t34\n31Webb\t35\n31Webb\t36\n31Webb\t37\n36WEhb\t5\n36WEhb\t6\n36WEhb\t7\n36WEhb\t8\nSA 103\t6\nSA 103\t11\nSA 109\t1\nSA 109\t2\nSA 109\t6\nSA 109\t9\nSA 131\t1\nSA 132\t5\nSA 132\t6\nSA 132\t7\nSA 133\t4\nSA 133\t5\nSA 133\t25\nSA 133\t26\nSA 133\t27\nSA 133\t28\nSA 133\t29\nSA 133\t30\nSA 133\t31\nSA135\t19\nSA 136\t7\nSA 136\t8\nSA 136\t9\nSA 136\t13\nSA 136\t14\nSA 136\t15\nSA 136\t16\nSA 136\t17\nSA 136\t18\nSA 136\t19\nSA 137\t1\nSA 137\t2\nSA 137\t6\nSA 137\t7\nSA 137\t9\nSA 138\t1\nSA 138\t2\nSA 138\t3\nSA 138\t4\nSA 138\t5\nSA 139\t10\nSA 139\t25\nSN 83\t4\nSN 83\t5\nSN 83\t6\nSU 42\t521\nSM 42\t329\nSM 42\t523\nSU 42\t534\nSU 42\t518\nSU 42\t509\nBp\t21-08-005-3\nBp\t21-18-045-7\nBp\t21 18 115-8\nBp\t21-18-136-4\nBp\t21-18 244-6\nBp\t21-18-367-5\nBp\t21 18 372-5\nBp\t21-18-385-7\nBmnopux\t26 08 011-6\nBmnopux\t26 08 014-0\nBmnopux\t26-18-016-5\nBmnopux\t26 08 018-1\nBmnopux\t26 08 027-2\nBmnopux\t26 08 035-5\nBmnopux\t26 08 041-3\nBmnopux\t26 08 106-4\nBmnopux\t26 08 133-8\nBmnopux\t26 08 144-5\nBmnopux\t26 08 146-0\nBmnopux\t26-08 064-5";
function syTabListFor(saved) {
  const full = syTabParse(SY_TAB_GD), L = syTabParse(saved || '');
  if (!L.length) return { txt: SY_TAB_GD, L: full };
  const key = x => x.s + '|' + x.n, F = new Set(full.map(key));
  if (L.length < full.length && L.filter(x => x.n != null).every(x => F.has(key(x)))) return { txt: SY_TAB_GD, L: full };
  return { txt: saved, L };
}
function syTabCell(v) { v = String(v == null ? '' : v); return /[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
async function syTabClip(txt) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(txt); return true; } } catch (e) { }
  try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
}
function syTabText(sh, list, colKeys) {
  const { res } = syTabMatch(list, sh.rows);
  const cols = colKeys.map(k => sh.cols.find(c => c.k === k)).filter(Boolean);
  let end = res.length; while (end > 0 && !res[end - 1]) end--; /* 10.71: bez pustych wierszy na końcu */
  return res.slice(0, end).map(r => cols.map(c => syTabCell(r ? sh.val(r, c) : '')).join('\t')).join('\n');
}
function syTabDialog(day) {
  const sh = VR._sytuSheet; if (!sh) { toast('Otwórz zakładkę dnia Sytuacji taborowej', 'warn'); return; }
  const st = S.settings = S.settings || {};
  const plain = t => String(t || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
  const cols = sh.cols.filter(c => c.k && !['lp', 'ser', 'nr'].includes(c.k));
  const ta = h('textarea', { class: 'inp', rows: 8, style: 'width:100%;font:12px monospace', placeholder: 'W arkuszu TAB zaznacz kolumny Seria i Numer (od pierwszego do ostatniego pojazdu), Ctrl+C, a tu Ctrl+V' });
  { const f = syTabListFor(st.tabList); if (f.txt !== (st.tabList || '')) { st.tabList = f.txt; try { save(); } catch (e) { } } ta.value = f.txt; } /* 10.71: pełna lista TAB z ukrytymi wierszami */
  const info = h('div', { class: 'sub', style: 'margin:6px 0;white-space:pre-wrap' });
  const ownList = () => sh.rows.filter(r => r && !r.lbl && !r.hala && r.id && /-\d+$/.test(r.id)).map(r => { const m = /^(.*?)-0*(\d+)$/.exec(r.id); return { s: syTabSer(m[1]), n: +m[2], raw: r.id }; });
  const upd = () => { let L = syTabParse(ta.value); if (!L.length) { L = ownList(); info.textContent = `Brak listy z TAB – kopiuje w kolejności naszej Sytuacji (${L.length} pojazdów). Dla pewności 1:1 wklej raz listę Seria + Numer z TAB.`; return L; } const { res, notInTab } = syTabMatch(L, sh.rows); const miss = L.filter((x, i) => x.n != null && !res[i]).map(x => x.raw); info.textContent = `Wierszy w TAB: ${L.length} · znalezione u nas: ${res.filter(Boolean).length}` + (miss.length ? `\nW TAB, a nie ma u nas (zostanie pusta komórka): ${miss.slice(0, 12).join(', ')}${miss.length > 12 ? ' …' : ''}` : '') + (notInTab.length ? `\nU nas, a nie ma w TAB (nie kopiuje się): ${notInTab.slice(0, 12).join(', ')}${notInTab.length > 12 ? ' …' : ''}` : ''); return L; };
  ta.addEventListener('input', () => { st.tabList = ta.value; try { save(); } catch (e) { } upd(); });
  const btns = h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px' });
  for (const c of cols) btns.append(h('button', { class: 'btn sm' + (c.k === 'pol' ? ' pri' : ''), onclick: async () => {
    const L = upd(); if (!L.length) { toast('Brak pojazdów do skopiowania', 'warn'); return; }
    const txt = syTabText(sh, L, [c.k]); const ok = await syTabClip(txt);
    toast(ok ? `Skopiowano „${plain(c.t)}” – ${L.length} wierszy w kolejności TAB. W TAB kliknij tę kolumnę przy PIERWSZYM pojeździe (EN57 678) i wklej Ctrl+V.` : 'Nie udało się skopiować – spróbuj jeszcze raz', ok ? 'ok' : 'warn');
  } }, '📋 ' + (plain(c.t) || c.k)));
  const body = h('div', {},
    h('p', {}, 'Kopiuje kolumnę Sytuacji ', h('b', {}, sytuLabel ? sytuLabel(day) : day), ' dokładnie w kolejności pojazdów arkusza TAB (1:1, także pojazdy, których u nas nie ma – pusta komórka).'),
    h('ol', { style: 'margin:4px 0 8px 18px;padding:0' },
      h('li', {}, 'Lista pojazdów TAB (Gdynia, z ukrytymi wierszami) jest już wpisana poniżej. Gdy TAB się zmieni – wklej nową listę ', h('b', {}, 'Seria + Numer'), '.'),
      h('li', {}, 'Kliknij kolumnę do skopiowania (np. ', h('b', {}, 'Położenie'), ').'),
      h('li', {}, 'W TAB kliknij komórkę tej kolumny przy ', h('b', {}, 'pierwszym pojeździe (Lp 1)'), ' i wklej ', h('b', {}, 'Ctrl+V'), ' – trafia też w ukryte wiersze TAB, więc każdy pojazd dostaje swoje.')),
    ta, info, h('div', { class: 'sub' }, 'Kopiuj kolumnę:'), btns);
  modal('📋 Kopiuj do TAB (Warszawa)', body, h('button', { class: 'btn', onclick: closeModal }, 'Zamknij'), { w: 'min(760px,96vw)' });
  upd();
}
try {
  TUT.push({ g: 'Sytuacja', t: 'Kopiuj do TAB (Warszawa) – 1:1', ic: '📋', kw: 'tab warszawa kopiuj położenie arkusz google sytuacja kolejność 1:1 wklej ctrl+shift+v',
    s: ['Zakładka dnia Sytuacji → przycisk <b>📋 Kopiuj do TAB</b>.', 'Lista pojazdów TAB (Gdynia) jest już wpisana – razem z <b>ukrytymi wierszami</b> TAB (np. EN57 1112, 1324, EN90). Dlatego wkleja się wiersz w wiersz.', 'Kliknij kolumnę, np. <b>Położenie</b>.', 'W TAB kliknij Położenie przy <b>EN57 678</b> (Lp 1) i naciśnij <b>Ctrl+V</b>.', 'Zwykłe Ctrl+C z Sytuacji do TAB gubi wiersze, bo TAB ma schowane wiersze między pojazdami – do TAB używaj tego przycisku.'], show: { view: 'grid', sel: '#sheettabs' } });
} catch (e) { }
{
  const N39 = { g: 'Nowości', t: 'Łatka 10.39 – kopiowanie Sytuacji do TAB (Warszawa) 1:1', ic: '🆕', kw: 'tab warszawa kopiuj położenie sytuacja arkusz google 1:1 kolejność ctrl+c ctrl+v zaznaczanie kółko',
    s: ['<b>Zwykłe Ctrl+C / Ctrl+V do TAB.</b> W Sytuacji Ctrl+C kopiuje sam tekst – zwykłe Ctrl+V w arkuszu TAB (Google / Excel) wkleja położenia i nie nadpisuje kolorów, ramek ani list rozwijanych TAB. W samym programie kopiowanie dalej przenosi kolory i pogrubienie.', '<b>Zaznaczanie myszą z kółkiem.</b> Przeciągasz zaznaczenie i kręcisz kółkiem – zaznaczenie idzie za kursorem do samego końca (jak w Excelu), nic nie ginie po drodze. Shift+klik po przewinięciu zaznacza cały zakres.', '<b>📋 Kopiuj do TAB</b> (zakładka dnia Sytuacji) – kopiuje całą kolumnę, np. <b>Położenie</b>, wszystkich pojazdów naraz, dokładnie w kolejności arkusza TAB. Nie trzeba zaznaczać myszą – nic się nie gubi ani nie przesuwa.', 'Raz wklej listę Seria + Numer z TAB – program pamięta. Pojazd, którego u nas nie ma, dostaje pustą komórkę, więc kolejne wiersze się nie przesuwają.', 'Kopiowany jest sam tekst. W TAB wklej <b>Ctrl+Shift+V</b> – kolory, ramki i listy rozwijane TAB zostają.'], show: { view: 'grid', sel: '#sheettabs' } };
  const put39 = () => { const j = TUT.indexOf(N39); if (j >= 0) TUT.splice(j, 1); const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\.3/.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N39); };
  try { put39(); const oT = tutOpen; tutOpen = function (st) { const r = oT.apply(this, arguments); return r; }; tutOpen = (o => function (st) { try { if (typeof st !== 'number') { put39(); } } catch (e) { } return o.apply(this, arguments); })(oT); if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put39(); } catch (e) { } }; } } catch (e) { console.warn('agZ N39', e); }
}
/* 10.40 (propozycja 49): nowe reguły Kontroli (F8)
   a) pojazd z WYGASŁYM świadectwem wpisany do Pracy na ten dzień – błąd,
   b) pojazd wpisany do Pracy, a w Sytuacji taborowej (noc przed tym dniem, np. 17/18 dla 18.12) ma NAPRAWA / USTERKA / P3 / P4 /
      WYŁĄCZONY Z RUCHU / WYMIANA ZESTAWÓW – ostrzeżenie „sprawdź”. Tylko czyta dane – niczego nie zmienia. */
const AGZ_BROKEN = /NAPRAW|USTERK|WY[ŁL][AĄ]CZ|Z\s+RUCHU|WYMIANA\s+ZESTAW|(^|[^A-Z0-9])P[345]([^0-9]|$)/i;
function agzSyStat(vid, d) {
  try { const day = addDays(d, -1); const D = S.sytu && S.sytu[day]; if (!D) return null; const o = D[vid]; if (!o || typeof o !== 'object') return null; if (o._c && o._c.pr) return null; const v = String(o.pr || '').trim(); return v && AGZ_BROKEN.test(v) && !/\d{4,6}/.test(v) ? { day, v } : null; /* „90404 - NAPRAWA” = najpierw jedzie pociąg, potem naprawa – bez ostrzeżenia */ } catch (e) { return null; }
}
validate = (orig => function (p) {
  const res = orig.apply(this, arguments);
  try {
    const dates = pracaDates(p); const seenC = new Set(), seenS = new Set();
    const flag = (u, d, lv) => { const k = u + '|' + d; if (res.cellFlags[k] !== 'err') res.cellFlags[k] = lv; };
    for (const d of dates) for (const ob of p.obiegi) for (const r of ob.rows) {
      if (!runsOn(r, d) || r.strike) continue; const v = getCell(p, r.uid, d); if (!v) continue;
      for (const t of vehTokens(v)) {
        const vid = resolveVeh2(t); if (!vid) continue;
        const c = MECH.cert(vid, d);
        if (c && c.left < 0) { flag(r.uid, d, 'err'); const k = vid + '|' + d; if (!seenC.has(k)) { seenC.add(k); res.issues.push({ lv: 'err', cat: 'Świadectwo', d, u: r.uid, txt: `${vid}: świadectwo sprawności ważne do ${c.d} – wygasło, a pojazd jest w Pracy (${ob.id} ${r.nr || ''})` }); } }
        const s = agzSyStat(vid, d);
        if (s) { flag(r.uid, d, 'warn'); const k = vid + '|' + d; if (!seenS.has(k)) { seenS.add(k); res.issues.push({ lv: 'warn', cat: 'Pojazd w naprawie', d, u: r.uid, txt: `${vid}: w Sytuacji ${sytuLabel ? sytuLabel(s.day) : s.day} „${s.v.slice(0, 40)}”, a jest w Pracy (${ob.id} ${r.nr || ''}) – sprawdź` }); } }
      }
    }
  } catch (e) { console.warn('agZ kontrola', e); }
  return res;
})(validate);

/* ===== 10.40 – Nowości + Samouczek: nowe reguły Kontroli ===== */
(() => {
  const N40 = { g: 'Nowości', t: 'Łatka 10.40 – nowe reguły Kontroli (świadectwo, naprawa)', ic: '🆕', kw: 'kontrola świadectwo sprawności wygasło naprawa usterka p3 p4 p5 sytuacja liczniki',
    s: ['<b>Kontrola – „Świadectwo”</b> (czerwony błąd): pojazd ma w Pracy kurs w dniu, w którym jego świadectwo sprawności jest już nieważne (data z karty pojazdu we Flocie).',
      '<b>Kontrola – „Pojazd w naprawie”</b> (ostrzeżenie): w Sytuacji z poprzedniego wieczoru pojazd ma wpis NAPRAWA, USTERKA, P3/P4/P5, WYŁĄCZONY, Z RUCHU lub WYMIANA ZESTAWÓW, a jest w Pracy. PK, P1, P2, REZERWA i wpisy z numerem pociągu (np. „90404 - NAPRAWA”) nie są zgłaszane.',
      'Kontrola tylko <b>sprawdza</b> – niczego nie zmienia w Pracy ani w Sytuacji.',
      'Liczniki: sprawdzone na PC, laptopie, telefonie i w druku – opisy nie są ucięte.'] };
  const T40 = { g: 'Szukanie i sprawdzanie', t: 'Świadectwo i pojazd w naprawie', ic: '✅', kw: 'kontrola świadectwo naprawa usterka sytuacja',
    s: ['<b>Świadectwo</b> – Kontrola sprawdza, czy świadectwo sprawności pojazdu jest ważne w dniu kursu. Nieważne = czerwony błąd.',
      '<b>Pojazd w naprawie</b> – jeśli w Sytuacji z wieczoru przed dniem kursu pojazd ma wpis o naprawie/usterce/P3–P5, a jest w Pracy, Kontrola pokazuje żółte ostrzeżenie „sprawdź”.'] };
  const put40 = () => {
    let j = TUT.indexOf(N40); if (j >= 0) TUT.splice(j, 1);
    const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\./.test(t.t || ''));
    TUT.splice(i < 0 ? TUT.length : i, 0, N40);
    if (TUT.indexOf(T40) < 0) { const k = TUT.findIndex(t => t.g === 'Szukanie i sprawdzanie'); TUT.splice(k < 0 ? TUT.length : k + 1, 0, T40); }
  };
  try { put40(); tutOpen = (o => function (st) { const r0 = o.apply(this, arguments); return r0; })(tutOpen);
    tutOpen = (o => function (st) { try { if (typeof st !== 'number') put40(); } catch (e) { } return o.apply(this, arguments); })(tutOpen);
    if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put40(); } catch (e) { } }; }
  } catch (e) { console.warn('agZ N40', e); }
})();

/* ===== 10.41 – (A) Przegląd tygodnia w „✔ Jutro”, (B) widok „Dziś” na telefon (tylko odczyt – niczego nie zmienia) ===== */
function agzDayStat(d, vCache) {
  let nRun = 0, nVeh = 0, nCrew = 0, err = 0, warn = 0, prz = 0; const prace = S.prace.filter(p => pracaDates(p).includes(d));
  for (const p of prace) {
    for (const ob of p.obiegi) for (const r of ob.rows) { if (!runsOn(r, d) || r.strike) continue; nRun++; const v = getCell(p, r.uid, d); if (v && v !== 'X') nVeh++; if (r.sl && (r.m1 || r.m2)) nCrew++; }
    let v = vCache.get(p.id); if (v === undefined) { try { v = validate(p); } catch (e) { v = null; } vCache.set(p.id, v); }
    if (v) { const seen = new Set(); for (const i of v.issues) { if (i.d !== d || i.lv === 'info') continue; const k = i.cat + i.txt; if (seen.has(k)) continue; seen.add(k); if (i.lv === 'err') err++; else warn++; } }
  }
  for (const f of S.fleet) { try { const F = MECH.forecast(f.id); prz += (F.by[d] || []).length; } catch (e) { } }
  return { d, has: prace.length > 0, nRun, nVeh, nCrew, err, warn, prz };
}
function agzWeekDlg(d0) {
  for (const x of $$('.agzwk')) x.remove();
  let d = d0 || todayIso();
  const box = h('div', { class: 'uidlg readydlg', tabindex: '-1' }); const ov = h('div', { class: 'uiov agzwk' }, box); const close = () => ov.remove();
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  const pct = (a, b) => b ? Math.round(a / b * 100) : 100;
  const draw = () => {
    const vc = new Map(); const L = []; for (let i = 0; i < 7; i++) L.push(agzDayStat(addDays(d, i), vc));
    const td = (t, c) => h('td', { class: c || '' }, t);
    box.innerHTML = '';
    box.append(h('div', { class: 'rdh' }, h('button', { class: 'btn sm', onclick: () => { d = addDays(d, -7); draw(); } }, '◀'), h('b', {}, `Przegląd tygodnia ${plDate(d)} – ${plDate(addDays(d, 6))}`), h('button', { class: 'btn sm', onclick: () => { d = addDays(d, 7); draw(); } }, '▶')),
      h('div', { style: 'overflow:auto' }, h('table', { class: 'agzwkt' },
        h('tr', {}, ...['Dzień', 'Kursy', 'Tabor', 'Drużyny', 'Błędy', 'Uwagi', 'Przeglądy'].map(t => h('th', {}, t))),
        ...L.map(s => { const tr = h('tr', { class: 'go', title: 'Kliknij – szczegóły dnia', onclick: () => { close(); readyDlg(s.d); } },
          td(`${DOW[dow(s.d)].slice(0, 3).toLowerCase()} ${plDate(s.d)}${s.d === todayIso() ? ' (dziś)' : s.d === addDays(todayIso(), 1) ? ' (jutro)' : ''}`),
          ...(s.has ? [td(String(s.nRun)), td(pct(s.nVeh, s.nRun) + '%', pct(s.nVeh, s.nRun) < 100 ? 'warn' : 'ok'), td(pct(s.nCrew, s.nRun) + '%', pct(s.nCrew, s.nRun) < 100 ? 'warn' : 'ok'),
            td(s.err ? '✖ ' + s.err : '–', s.err ? 'err' : 'ok'), td(s.warn ? '⚠ ' + s.warn : '–', s.warn ? 'warn' : 'ok'), td(s.prz ? String(s.prz) : '–', s.prz ? 'warn' : '')]
            : [h('td', { colspan: 6, class: 'muted' }, 'brak Pracy na ten dzień')]));
          return tr; }))),
      h('p', { class: 'muted', style: 'margin:6px 0 0' }, 'Kliknij dzień, żeby zobaczyć szczegóły (jak „✔ Jutro”).'),
      h('div', { class: 'uibtn' }, h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  };
  document.body.append(ov); draw(); setTimeout(() => { const b = box.querySelector('.btn.pri'); if (b) b.focus(); }, 0);
}
/* przycisk „📅 Tydzień” w oknie gotowości (okno rysuje się od nowa przy zmianie dnia – dokładamy przycisk za każdym razem) */
readyDlg = (o => function (d0) { const r = o.apply(this, arguments);
  const ov = $$('.readyov').pop(); if (!ov) return r; const box = ov.querySelector('.readydlg');
  const add = () => { const u = box && box.querySelector('.uibtn'); if (!u || u.querySelector('.agzwkb')) return; const t = (box.querySelector('.rdh b') || {}).textContent || '';
    u.prepend(h('button', { class: 'btn agzwkb', title: 'Siedem dni naraz: kursy, tabor, drużyny, błędy, przeglądy', onclick: () => { const m = t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); const dd = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : (d0 || addDays(todayIso(), 1)); ov.remove(); agzWeekDlg(dd); } }, '📅 Tydzień')); };
  add(); new MutationObserver(add).observe(box, { childList: true }); return r; })(readyDlg);

/* (B) Dziś – lista kursów dnia na telefon: godzina, pociąg, relacja, pojazd, służba */
function agzToMin(t) { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function agzDzis(d0) {
  for (const x of $$('.agzdz')) x.remove();
  let d = d0 || todayIso(), q = '';
  const box = h('div', { class: 'uidlg readydlg agzdzb', tabindex: '-1' }); const ov = h('div', { class: 'uiov agzdz' }, box); const close = () => ov.remove();
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  const list = h('div', { class: 'agzdzl' });
  const inp = h('input', { type: 'search', placeholder: 'Szukaj: pociąg, pojazd, służba, stacja…', class: 'agzdzq', oninput: e => { q = e.target.value.trim().toUpperCase(); fill(); } });
  const head = h('div', { class: 'rdh' });
  const fill = () => {
    const now = plParts(new Date()); const nowM = d === todayIso() ? now.h * 60 + now.mi : null; /* 10.44: czas polski */ const R = [];
    for (const p of S.prace.filter(p => pracaDates(p).includes(d))) for (const ob of p.obiegi) for (const r of ob.rows) {
      if (!runsOn(r, d) || r.strike) continue; const v = getCell(p, r.uid, d) || '';
      const crew = [r.m1, r.m2].filter(x => x && x !== 'X').join(' / ');
      const txt = `${r.nr} ${r.od} ${r.do} ${v} ${r.sl} ${crew} ${ob.id}`.toUpperCase(); if (q && !txt.includes(q)) continue;
      R.push({ a: agzToMin(r.odj), b: agzToMin(r.prz), r, v, crew, ob });
    }
    R.sort((x, y) => (x.a ?? 1e4) - (y.a ?? 1e4));
    list.innerHTML = '';
    if (!R.length) { list.append(h('div', { class: 'uimsg' }, q ? 'Nic nie pasuje.' : 'Brak kursów na ten dzień.')); return; }
    for (const x of R) {
      const past = nowM != null && x.b != null && x.b < nowM && x.b >= (x.a ?? 0), live = nowM != null && x.a != null && x.a <= nowM && (x.b == null || x.b >= nowM || x.b < x.a);
      list.append(h('div', { class: 'agzdzi' + (past ? ' agzpast' : '') + (live ? ' agzlive' : '') },
        h('div', { class: 'agzdz1' }, h('b', {}, `${x.r.odj || ''}`), ' ', h('b', {}, x.r.nr || ''), h('span', { class: 'muted' }, ` ${x.r.prz ? '→ ' + x.r.prz : ''}`), live ? h('span', { class: 'chip warn' }, 'w drodze') : ''),
        h('div', {}, `${x.r.od || ''} → ${x.r.do || ''}`),
        h('div', { class: 'agzdz2' }, h('span', {}, '🚆 ', h('b', {}, x.v === 'X' ? 'X' : (x.v || '—'))), h('span', {}, ` · sł. ${x.r.sl || '—'}`), x.crew ? h('span', { style: x.r.sl ? `color:${slColor(slParts(x.r.sl)[0])}` : '' }, ` · ${x.crew}`) : '', h('span', { class: 'muted' }, ` · ${x.ob.id}`))));
    }
    const lv = list.querySelector('.agzlive') || list.querySelector('.agzdzi:not(.agzpast)'); if (lv && d === todayIso() && !q) setTimeout(() => lv.scrollIntoView({ block: 'center' }), 0);
  };
  const drawHead = () => { head.innerHTML = ''; head.append(h('button', { class: 'btn sm', onclick: () => { d = addDays(d, -1); drawHead(); fill(); } }, '◀'), h('b', {}, `${DOW[dow(d)]} ${plDate(d)}${d === todayIso() ? ' (dziś)' : d === addDays(todayIso(), 1) ? ' (jutro)' : ''}`), h('button', { class: 'btn sm', onclick: () => { d = addDays(d, 1); drawHead(); fill(); } }, '▶')); };
  drawHead(); box.append(head, inp, list, h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { close(); readyDlg(d); } }, '✔ Gotowość'), h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  document.body.append(ov); fill();
}
(() => {
  const st = document.createElement('style');
  st.textContent = `.agzwkt{border-collapse:collapse;width:100%;font-size:14px}.agzwkt th,.agzwkt td{border:1px solid #cbd5e1;padding:5px 8px;text-align:center;white-space:nowrap}.agzwkt td:first-child{text-align:left}.agzwkt tr.go{cursor:pointer}.agzwkt tr.go:hover td{background:#eef2ff}.agzwkt td.err{color:#b91c1c;font-weight:700}.agzwkt td.warn{color:#b45309;font-weight:700}.agzwkt td.ok{color:#15803d}
.agzdzb{width:min(560px,96vw);max-height:92vh;display:flex;flex-direction:column}.agzdzq{width:100%;box-sizing:border-box;font-size:16px;padding:8px;margin:6px 0}.agzdzl{overflow:auto;flex:1;min-height:0}.agzdzi{border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;margin:5px 0;font-size:15px;line-height:1.35}.agzdzi.agzpast{opacity:.5}.agzdzi.agzlive{border:2px solid #f59e0b;background:#fffbeb}.agzdz1 b{font-size:16px}.agzdz2{font-size:14px}
.agzDzis{display:none}@media (max-width:900px),(pointer:coarse){.agzDzis{display:inline-flex}}`;
  document.head.append(st);
  const addB = () => { const nav = $('#nav'); if (!nav || nav.querySelector('.agzDzis')) return; const j = [...nav.querySelectorAll('button')].find(b => /Jutro/.test(b.textContent));
    const b = h('button', { class: 'btn sm agzDzis', title: 'Dziś – kursy dnia (widok na telefon)', onclick: () => agzDzis() }, '📱 Dziś'); if (j) j.before(b); else nav.append(b); };
  try { addB(); } catch (e) { } document.addEventListener('DOMContentLoaded', () => { try { addB(); } catch (e) { } }); setTimeout(() => { try { addB(); } catch (e) { } }, 1500);
  const N41 = { g: 'Nowości', t: 'Łatka 10.41 – przegląd tygodnia i widok „Dziś” na telefon', ic: '🆕', kw: 'tydzień przegląd tygodnia jutro gotowość dziś telefon lista kursów szukaj',
    s: ['<b>📅 Tydzień</b> – w oknie „✔ Jutro” (F9) nowy przycisk. Pokazuje 7 dni naraz: ile kursów, ile % z taborem i z drużyną, błędy, uwagi i przeglądy. Kliknij dzień – otworzą się jego szczegóły. ◀ ▶ zmienia tydzień.',
      '<b>📱 Dziś</b> – na telefonie (i tablecie) u góry przycisk „Dziś”: lista kursów dnia po godzinach – pociąg, relacja, pojazd, służba i drużyna. Kurs w drodze ma żółtą ramkę, przejechane są wyszarzone. Pole „Szukaj” filtruje po pociągu, pojeździe, służbie albo stacji. ◀ ▶ zmienia dzień.',
      'Oba widoki tylko <b>pokazują</b> – niczego nie zmieniają.'] };
  const T41a = { g: 'Szukanie i sprawdzanie', t: 'Przegląd tygodnia (📅 Tydzień)', ic: '📅', kw: 'tydzień przegląd jutro gotowość',
    s: ['Kliknij <b>✔ Jutro</b> (albo F9).', 'Na dole kliknij <b>📅 Tydzień</b>.', 'Widzisz 7 dni: kursy, % taboru i drużyn, błędy, uwagi, przeglądy. Kliknij dzień – szczegóły.'] };
  const T41b = { g: 'Szukanie i sprawdzanie', t: 'Telefon: widok „Dziś”', ic: '📱', kw: 'telefon dziś lista kursów szukaj',
    s: ['Na telefonie kliknij u góry <b>📱 Dziś</b>.', 'Lista kursów po godzinach; kurs w drodze ma żółtą ramkę.', 'Wpisz w „Szukaj” numer pociągu, pojazd albo służbę.'] };
  const put41 = () => { const j = TUT.indexOf(N41); if (j >= 0) TUT.splice(j, 1); const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\./.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N41);
    for (const T of [T41b, T41a]) if (TUT.indexOf(T) < 0) { const k = TUT.findIndex(t => t.g === 'Szukanie i sprawdzanie'); TUT.splice(k < 0 ? TUT.length : k + 1, 0, T); } };
  try { put41(); tutOpen = (o => function (st) { try { if (typeof st !== 'number') put41(); } catch (e) { } return o.apply(this, arguments); })(tutOpen);
    if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put41(); } catch (e) { } }; } } catch (e) { console.warn('agZ N41', e); }
})();

/* ===== 10.42 – szybszy zapis do Excela: kartki 1:1 (kkBuildSheet) same pilnują, żeby scalenia się nie nakładały (zbiór „used”),
   więc ExcelJS nie musi przy każdym scaleniu sprawdzać wszystkich poprzednich (to było ~60% czasu zapisu). Wynik pliku – identyczny. ===== */
kkBuildSheet = (o => async function (ws) {
  if (ws && !Object.prototype.hasOwnProperty.call(ws, 'mergeCells')) {
    const om = ws.mergeCells;
    ws.mergeCells = function () { const all = this._merges; this._merges = {}; try { return om.apply(this, arguments); } finally { const nw = this._merges; this._merges = all; Object.assign(all, nw); } };
    try { return await o.apply(this, arguments); } finally { delete ws.mergeCells; }
  }
  return o.apply(this, arguments);
})(kkBuildSheet);

/* ===== 10.42 – PODWÓJNE OBIEGI: ten sam obieg 2× w jednej Pracy (np. stara kopia z grudnia bez dat ważności + nowa z importu).
   ZASADA: program NICZEGO nie usuwa sam. Kontrola pokazuje ostrzeżenie; okno pokazuje pary; usunąć można tylko kopię BEZ wpisów
   (bez pojazdów w dniach i bez nazwisk), tylko zaznaczoną przez dyspozytora, po potwierdzeniu, z Ctrl+Z. ===== */
function agzObUse(p, ob) {
  const ds = pracaDates(p); let veh = 0, crew = 0;
  for (const r of ob.rows) { if (r.m1 || r.m2) crew++; for (const d of ds) { const v = getCell(p, r.uid, d); if (v) veh++; } }
  return { veh, crew, n: veh + crew };
}
function agzDups(p) {
  const by = new Map(); p.obiegi.forEach((ob, i) => { const k = String(ob.id || '').trim().toUpperCase(); if (!k) return; if (!by.has(k)) by.set(k, []); by.get(k).push({ ob, i }); });
  return [...by.values()].filter(L => L.length > 1);
}
validate = (o => function (p) { const res = o.apply(this, arguments);
  try { if (p && p.obiegi) for (const L of agzDups(p)) res.issues.push({ lv: 'warn', cat: 'Podwójny obieg', u: 'agzdup:' + p.id,
    txt: `Obieg ${L[0].ob.id} jest w tej Pracy ${L.length}× (kursów: ${L.map(x => x.ob.rows.length).join(' i ')}) – kliknij, żeby uporządkować` }); } catch (e) { }
  return res; })(validate);
gotoRowUid = (o => function (u) { if (typeof u === 'string' && u.startsWith('agzdup:')) { agzDupDlg(u.slice(7)); return; } return o.apply(this, arguments); })(gotoRowUid);
function agzDupDlg(pid) {
  for (const x of $$('.agzdupov')) x.remove();
  const list = S.prace.filter(p => (!pid || p.id === pid) && agzDups(p).length);
  const box = h('div', { class: 'uidlg readydlg', tabindex: '-1', style: 'width:min(820px,96vw)' }); const ov = h('div', { class: 'uiov agzdupov' }, box); const close = () => ov.remove();
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  const fmtD = x => x ? plDate(x).slice(0, 5) : '';
  const picks = [];
  const body = h('div', { style: 'max-height:62vh;overflow:auto' });
  if (!list.length) body.append(h('div', { class: 'uimsg' }, 'Brak podwójnych obiegów. ✔'));
  for (const p of list) {
    body.append(h('h3', { style: 'margin:10px 0 4px' }, p.name));
    for (const L of agzDups(p)) {
      const info = L.map(x => { const u = agzObUse(p, x.ob); const vf = x.ob.rows.map(r => r.vf).filter(Boolean).sort()[0], vt = x.ob.rows.map(r => r.vt).filter(Boolean).sort().pop(); return { ...x, u, vf, vt }; });
      const tbl = h('table', { class: 'agzwkt', style: 'margin-bottom:6px' }, h('tr', {}, ...['Usuń?', 'Obieg', 'Kursów', 'Daty ważności', 'Wpisy (pojazdy / nazwiska)', 'Uwagi'].map(t => h('th', {}, t))));
      for (const x of info) {
        const can = x.u.n === 0; const sug = can && !x.vf && info.some(y => y !== x && y.vf);
        const cb = h('input', { type: 'checkbox' }); cb.disabled = !can; cb.checked = false; if (can) picks.push({ p, ob: x.ob, cb, sug, grp: L, dated: !!x.vf });
        tbl.append(h('tr', {}, h('td', {}, cb), h('td', {}, String(x.ob.id)), h('td', {}, String(x.ob.rows.length)), h('td', {}, x.vf ? `${fmtD(x.vf)} – ${fmtD(x.vt)}` : 'brak (stara kopia)'),
          h('td', {}, `${x.u.veh} / ${x.u.crew}`), h('td', { style: 'white-space:normal;text-align:left' }, !can ? 'ma wpisy – nie do usunięcia' : sug ? 'pusta stara kopia – można usunąć' : 'pusta')));
      }
      body.append(tbl);
    }
  }
  const doDel = async () => {
    const sel = picks.filter(x => x.cb.checked); if (!sel.length) { toast('Zaznacz kopie do usunięcia'); return; }
    if (!(await uiConfirm(`Usunąć ${sel.length} ${sel.length === 1 ? 'pustą kopię obiegu' : 'puste kopie obiegów'}? Inne obiegi i wszystkie wpisy zostają. Ctrl+Z cofa.`))) return;
    const before = JSON.stringify(S.prace), curB = S.cur; let n = 0;
    /* z każdej grupy ZAWSZE zostaje co najmniej jedna kopia (najlepiej z datami ważności) – obieg nigdy nie znika */
    let kept = 0; for (const L of new Set(sel.map(x => x.grp))) { const inG = sel.filter(x => x.grp === L); if (inG.length >= L.length) { const keep = inG.find(x => x.dated) || inG[0]; sel.splice(sel.indexOf(keep), 1); kept++; } }
    if (kept) toast(`Z ${kept} ${kept === 1 ? 'obiegu zostawiono jedną kopię' : 'obiegów zostawiono po jednej kopii'} – obieg nie może zniknąć`, 'warn');
    for (const x of sel) { if (agzObUse(x.p, x.ob).n) continue; const i = x.p.obiegi.indexOf(x.ob); if (i >= 0) { x.p.obiegi.splice(i, 1); n++; } }
    const after = JSON.stringify(S.prace), curA = S.cur; const label = `Usunięto podwójne obiegi (${n})`;
    const put = (js, cur) => { S.prace = JSON.parse(js); S.cur = cur; save(); MECH.invalidate(); renderAll(); };
    undoStack.push({ label, custom: true, snap: true, undo: () => put(before, curB), redo: () => put(after, curA) }); redoStack.length = 0;
    save(); MECH.invalidate(); logChange(label); renderAll(); close(); toast(label + ' – Ctrl+Z cofa', 'ok');
  };
  box.append(h('div', { class: 'rdh' }, h('b', {}, '🧹 Podwójne obiegi')),
    h('p', { class: 'muted', style: 'margin:4px 0 6px' }, 'Ten sam obieg jest w jednej Pracy kilka razy, więc pociągi liczą się podwójnie. Program sam nic nie usuwa. Usunąć można tylko kopię bez żadnych wpisów – zaznacz ją i kliknij „Usuń zaznaczone”.'),
    body, h('div', { class: 'uibtn' }, list.length ? h('button', { class: 'btn agzdupsug', onclick: () => { for (const x of picks) x.cb.checked = x.sug; } }, 'Zaznacz puste stare kopie') : '',
      list.length ? h('button', { class: 'btn agzdupdel', onclick: doDel }, 'Usuń zaznaczone') : '', h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  document.body.append(ov); setTimeout(() => box.focus(), 0);
}
(() => {
  const N42 = { g: 'Nowości', t: 'Łatka 10.42 – szybszy Excel, podwójne obiegi, wydruki sprawdzone', ic: '🆕', kw: 'excel szybciej zapis podwójne obiegi duplikaty kopia wydruk 1:1',
    s: ['<b>Zapis do Excela szybszy</b> – cały program zapisuje się ok. 40% szybciej (np. 41 s → 25 s). Plik jest dokładnie taki sam jak wcześniej.',
      '<b>Podwójne obiegi</b> – Kontrola pokazuje ostrzeżenie „Podwójny obieg”, gdy ten sam obieg jest w jednej Pracy kilka razy (np. stara kopia z grudnia i nowa z importu). Kliknij ostrzeżenie – otworzy się okno z parami. Usunąć można tylko kopię <b>bez żadnych wpisów</b>, tylko po zaznaczeniu i potwierdzeniu. Ctrl+Z cofa. Program sam niczego nie usuwa.',
      '<b>Wydruki</b> – sprawdzone wszystkie zakładki (PALIWO, PK+PH, Liczniki, Sytuacja, Oznaczenia, Parametry, Zmiany, Przekroczenia, Taśmy): cała treść z ekranu jest na kartce.',
      '<b>Położenie po Delete</b> – bez zmian: puste = GDYNIA CIS.'] };
  const T42 = { g: 'Szukanie i sprawdzanie', t: 'Podwójne obiegi – jak uporządkować', ic: '🧹', kw: 'podwójne obiegi duplikat kopia usuń kontrola',
    s: ['Otwórz <b>Kontrola</b> (F8). Ostrzeżenie „Podwójny obieg” = ten sam obieg jest w Pracy 2 razy.', 'Kliknij je – zobaczysz obie kopie: ile kursów, daty ważności, ile wpisów.', 'Zaznacz pustą starą kopię (albo „Zaznacz puste stare kopie”) i kliknij <b>Usuń zaznaczone</b>. Kopii z wpisami nie da się usunąć. Ctrl+Z cofa.'] };
  const put42 = () => { const j = TUT.indexOf(N42); if (j >= 0) TUT.splice(j, 1); const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\./.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N42);
    if (TUT.indexOf(T42) < 0) { const k = TUT.findIndex(t => t.g === 'Szukanie i sprawdzanie'); TUT.splice(k < 0 ? TUT.length : k + 1, 0, T42); } };
  try { put42(); tutOpen = (o => function (st) { try { if (typeof st !== 'number') put42(); } catch (e) { } return o.apply(this, arguments); })(tutOpen);
    if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put42(); } catch (e) { } }; } } catch (e) { console.warn('agZ N42', e); }
})();

/* ===== 10.43 – Nowości ===== */
(() => {
  const N43 = { g: 'Nowości', t: 'Łatka 10.43 – Excel: PALIWO i PK+PH drukują się 1:1', ic: '🆕', kw: 'excel druk 1:1 paliwo pk+ph kartka zapisz do excela hasło chrome klucz plk',
    s: ['<b>Zapisz do Excela</b> (cały program): arkusze PALIWO i PK+PH są teraz kartkami 1:1 – wydruk z Excela wygląda jak wydruk z programu (tak jak Praca). Dane do ponownego wczytania są w ukrytym arkuszu „_d …”.',
      'Sprawdzone: wszystkie arkusze w Excelu mają obszar wydruku i kartkę 1:1.',
      '<b>Chrome „Zapisać hasło?”</b> – w programie nie ma żadnego pola hasła (od łatki 10.10). Jeśli okienko się pojawi – kliknij „Nigdy” albo „Nie teraz”. Nic nie trzeba wpisywać.',
      '<b>Klucz PKP PLK</b> – sprawdzisz go tak: Ustawienia → karta „Opóźnienia PKP PLK” → <b>🔌 Sprawdź klucz</b>. Klucz zostaje tylko na Twoim komputerze.'] };
  const put43 = () => { const j = TUT.indexOf(N43); if (j >= 0) TUT.splice(j, 1); const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\./.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N43); };
  try { put43(); tutOpen = (o => function (st) { try { if (typeof st !== 'number') put43(); } catch (e) { } return o.apply(this, arguments); })(tutOpen);
    if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put43(); } catch (e) { } }; } } catch (e) { console.warn('agZ N43', e); }
})();

/* ===== 10.44 – BEZ KOMUNIKATÓW O EDYCJI (zasada stała użytkownika): żadnych dymków „Wyczyszczono / Dodano / Usunięto / Skopiowano /
   Wklejono / Wpisano / Wypełniono / Ukryto / Przeniesiono / … (Ctrl+Z cofa)” – w każdej zakładce, także w przyszłych (wszystko idzie przez toast()).
   Zostają: ostrzeżenia i błędy (warn/err), zapis i wczytanie plików, podpowiedzi „Zaznacz… / Najpierw… / Brak… / Nie…”. ===== */
const AGZ_EDIT_MSG = /^\s*(Wyczyszczono|Wyczyszczon|Dodano|Dodan[oay]|Usunięto|Usunięt[oay]|Skopiowano|Wklejono|Wycięto|Wypełniono|Wpisano|Wstawiono|Przeniesiono|Przesunięto|Ukryto|Odkryto|Pokazano|Zastosowano|Sformatowano|Scalono|Rozdzielono|Posortowano|Zmieniono|Zamieniono|Cofnięto|Ponowiono|Powielono|Zaznaczono|Szerokość|Wysokość|Filtr|Malarz|Wypełnianie|Przywrócono (wiersz|zakładkę|niezatwierdzony|stan|domyślny)|Utworzono kopię|Zapisano$|Zapisano (cykle|ustawienia|makro|scenariusz)|Arkusz:|Kolumna ukryta)/i;
toast = (o => function (msg, kind) {
  try { if (kind !== 'warn' && kind !== 'err') { const t = String(msg && msg.textContent != null ? msg.textContent : msg); if (AGZ_EDIT_MSG.test(t) || /Ctrl\+Z (cofa|przywraca)|– gotowe/.test(t)) return; } } catch (e) { }
  return o.apply(this, arguments);
})(toast);
(() => {
  /* 10.54 (21.12.2026) – Nowości + Samouczek. Nie usuwać. */
  const N54 = { g: 'Nowości', t: 'Łatka 10.54 – PK+PH: cykle przeglądów w Uwagach, pasek przewijania bez skoków, „Odśwież” z czerwonym ekranem pobierania', ic: '🆕', kw: 'wagony 120a pm wysokość wierszy kreska rozmiar czcionki lista uwagi cykle p1 p2 ph utk pk+ph pasek przewijanie skok odśwież łatka pobieranie szerokość kolumny uchwyt',
    s: ['<b>PK+PH – Uwagi:</b> przy każdej jednostce znowu widać jej <b>cykle przeglądów P1 / P2 / PH</b> (zniknęły w 10.50 razem z kolumnami P1/P2/PH). Stare dopiski typu „Data nast. P2: P3” nie są już pokazywane.', 'Uwagi można <b>edytować</b> – wpisz swoją uwagę; <b>Delete</b> przywraca cykle. Kolumna Uwagi jest szersza, tekst się zawija – nic nie jest ucięte.', '<b>Szerokość kolumn:</b> uchwyt do przeciągania na krawędzi nagłówka jest szerszy (łatwiej złapać myszą) i podświetla się na niebiesko.', '<b>Dolny pasek przewijania</b> (PK+PH, Sytuacja, Liczniki…): przy powolnym przeciąganiu nie „wciąga” już nagle do końca – pasek jedzie płynnie za myszą.', '<b>PK+PH – wygląd:</b> wszystkie wiersze (EZT, SA, hybrydy) mają tę samą wysokość i kreskę oddzielającą także w kolumnach Pojazd i Lokalizacja; obie kolumny są trochę węższe; napis „WAGONY ROWEROWE 120A” jest cały i wyśrodkowany.', '<b>Wagony 120A:</b> w Uwagach cykl „PM co 5 dni – tylko dni, bez km, od następnego dnia: PM 21 → ważny 22–26”.', '<b>Lista rozmiarów czcionki (▾)</b> jak w Excelu – każdy rozmiar w osobnym, wyraźnym wierszu, bieżący podświetlony.', '<b>„Odśwież teraz”</b> pokazuje czerwony ekran startowy z paskiem „Pobieranie nowej łatki… %”, potem „Instaluję… Wczytywanie…” i otwiera nową wersję (jak przy starcie programu). Twoje dane zostają.'] };
  const N55 = { g: 'Nowości', t: 'Łatka 10.86 / 10.85 / 10.84 / 10.83 / 10.82 / 10.81 / 10.80 / 10.79 / 10.78 / 10.77 / 10.76 / 10.75 / 10.74 / 10.73 / 10.72 / 10.71 / 10.70 / 10.69 / 10.68 / 10.67 / 10.66 / 10.65 / 10.64 / 10.63 / 10.62 / 10.61 / 10.60 / 10.59 / 10.58 / 10.57 / 10.56 / 10.55 – rozkład w Pracy 17, jednostki w dniach 16, Uwagi w Sytuacji 22; bez wyskakujących komunikatów; nowe (włączasz w Ustawieniach): Sprawdź plan, Awaria – podpowiedz zastępstwo, Przekazanie zmiany; czcionki: Sytuacja 22 (Uwagi 20), PALIWO 17; szybsze przechodzenie zakładek; prognoza przeglądów EZT w PK+PH; Liczniki startowe, Rezerwy i linijka licznika w Pracy; wydruk z Excela i PDF tej samej wielkości co z programu; wydruk z Excela w ramce, kropki usunięte, Sytuacja D→D+1; „Odśwież teraz” zawsze działa; Licznik km od PK (na razie WYŁĄCZONY – włączasz w Ustawieniach); kursor tam, gdzie klikniesz dwa razy', ic: '🆕', kw: 'licznik km od pk p1 p2 ewidencja napraw wyłącznik ustawienia en57 ap ald 36wehb sa133 sa136 1700 kratka dziś',
    s: ['<b>10.86 – Poprawka poprzedniej Sytuacji idzie dalej:</b> gdy po 7:00 poprawisz albo usuniesz coś w Uwagach zdanej Sytuacji (np. 31/1), ta sama poprawka robi się sama w następnej Sytuacji (1/2) – także gdy tam dopisano już coś innego. Kolor i inne formatowanie kratki też przechodzą dalej. Ctrl+Z cofa razem.', '<b>10.86 – Sytuacja zamarza o 7:00:</b> Sytuacja d/d+1 (np. 31/1) bierze plan z Pracy tylko do 7:00 dnia d+1. Defekt, rezerwa wysłana z Cisowej na pociąg czy zmiana położenia w ciągu dnia nie zmieniają już zdanej Sytuacji – to następna sytuacja. Wpis ręczny zawsze wygrywa.', '<b>10.86 – Menu jak w Excelu:</b> prawy klik na nagłówku kolumny w Pracy ma teraz też <b>Wstaw</b> i <b>Usuń</b> (kolumna z dniem). W menu kratki z hiperłączem jest <b>Otwórz hiperłącze</b>.', '<b>10.86 – Poprawka formuł:</b> PRAWDA lub FAŁSZ jako ostatni argument funkcji (np. =JEŻELI(A1>5;PRAWDA), =PODZIEL.TEKST(…;PRAWDA)) nie daje już błędu.', '<b>10.86 – Nowe funkcje formuł (jak w Excelu):</b> w kratce wpisz = i nazwę, np. =SUMA.WARUNKÓW, =LICZ.WARUNKI, =X.WYSZUKAJ, =INDEKS, =PODAJ.POZYCJĘ, =WARUNKI, =POŁĄCZ.TEKSTY, =TEKST.PRZED, =TEKST.PO, =DATA.RÓŻNICA, =NARZ.MIESIĄC, =DNI.ROBOCZE, =GODZINA, =MINUTA, =MAX.K, =MIN.K, =RZYMSKIE i wiele innych (ponad 100, też nazwy angielskie). Dotychczasowe formuły działają tak samo.', '<b>10.85 – PK+PH: zielone tylko minione dni:</b> gdy kolumny licznika (Licznik dziś, Do P1, Km od PK, Prognoza) są schowane, dni 1–4 nowego miesiąca nie są już zielone przed czasem. Zielony dzień = tylko miniony – od 00:01 następnego dnia, jak dotąd. Twoje kolory i dane bez zmian.', '<b>10.85 – Podgląd: zawsze najnowsza Sytuacja:</b> w podglądzie (też na telefonie) zakładka SYTUACJA TABOROWA otwiera od razu najnowszy dzień, nie ostatnio oglądany.', '<b>10.85 – Rozmiar czcionki wpisany ręcznie nie ginie:</b> gdy wpisujesz w polu rozmiaru np. 24 i naciskasz Enter, program już nigdy nie cofa go do poprzedniego (np. 22). Kratki z samymi kropkami „……” kopiują się dalej jako puste.', '<b>10.85 – Kopiuj / wklej szarej podpowiedzi:</b> w Licznikach i Sytuacji kratka z szarą podpowiedzią (np. GDYNIA POST.) kopiuje się Ctrl+C tak, jak ją widać – Ctrl+V wpisuje ten tekst w innej kratce, zamiast ją czyścić.', '<b>10.85 – Sytuacja sztywna: tylko pierwsza czynność:</b> Praca i Położenie w Sytuacji biorą z Pracy tylko to, od czego pojazd zaczyna dzień (początek obiegu). Gdy pojazd (np. autobus, rezerwa z Cisowej) wpiszesz później do innego kursu – przejazd, zjazd do GP, pociąg po południu – Sytuacja się nie zmienia, zostaje jak od pierwszego wpisu (np. REZERWA, GDYNIA CIS.).', '<b>10.84 – PK+PH: skrót miejscowości do edycji:</b> Lokalizacja → Inna – program sam podpowiada skrót (np. BYD), ale możesz go zmienić, także dla miejscowości już zapisanej. Nowy skrót obowiązuje w kalendarzu PK+PH. Zajęty albo zarezerwowany skrót (CH, X, PK, PH…) – program powie i nic nie zmieni.', '<b>10.84 – Sytuacja: Uwagi domyślnie Calibri 22</b> (było 20) – na ekranie i w pliku Excel, każdy dzień. Rozmiar wybrany ręcznie zostaje.', '<b>10.84 – PK+PH bez czerwonych ramek przy CH:</b> pojazd z Chojnic (albo innej miejscowości), który jeździ w naszych obiegach (tura na wymianę), nie ma już czerwonej ramki w kratkach PK+PH ani czerwonej kratki i błędu „Pojazd niedostępny” w Pracy / Kontroli. Czerwone zostaje tylko dla pojazdu wyłączonego (X, UTK, naprawa). CH i reszta bez zmian.', '<b>10.84 – Praca: żółta godzina tylko z PALIWEM:</b> godzina przyjazdu jest żółta tylko wtedy, gdy w UWAGACH PRZEJŚCIA jest PALIWO. Odznaczysz PALIWO – godzina od razu wraca do białej. <b>Te same kolumny w każdej Pracy:</b> wszystkie kolumny Pracy obiegowej (Obieg, Rodzaj, Nr, Kurs, km, Seria, Relacja od / do, Odj., Przyj., Służba, Maszynista, Uwagi, UWAGI PRZEJŚCIA i dni) mają w każdej Pracy (grudzień, styczeń, każda następna, D i C) tę samą szerokość – najszerszą z wszystkich Prac, jak w grudniu. Kolumna <b>Kursuje</b> (D / C) ma szerokość jak odj. / przyj.; gdy napis się nie mieści – „Kurs.”. Kolumny ustawione ręcznie – bez zmian.', '<b>10.84 – PALIWO bez przesuwania komórek:</b> w PALIWIE „Usuń – przesuń komórki do góry / w lewo” usuwa całe zaznaczone tankowania (program pyta TAK/NIE, Ctrl+Z cofa), a „Wstaw – przesuń komórki w dół / w prawo” dodaje nowe puste tankowanie. Dni, godziny i dyspozytorzy nie przeskakują już do innych tankowań. Wpisywanie, Delete, kopiowanie i wklejanie – jak dotąd.', '<b>10.84 – Pojazd poza Gdynią – zostaje w Sytuacji? TAK / NIE:</b> w PK+PH → kolumna Lokalizacja → „Lokalizacja od dnia do dnia…” → wybierz miejscowość (Chojnice albo Inna…) – pod spodem pytanie <b>„Czy pojazd ma zostać w Sytuacji taborowej?”</b>. <b>TAK</b> (domyślnie) – zostaje, Położenie = ta miejscowość (np. CHOJNICE), Pracę, usterkę, PO i Uwagi wpisujesz sam. <b>NIE</b> – w tych dniach znika z Sytuacji. Dotyczy każdego pojazdu: EZT, spalinowych i nowych.', '<b>10.83 – Sytuacja, Uwagi na kolejne dni:</b> to, co dopiszesz w Uwagach (np. „OKOŁO 15 m² GRAFFITI”), przechodzi też na kolejne dni, które mają już inny tekst – dopisuje się obok (np. „P2” → „P2 OKOŁO 15 m² GRAFFITI”). Nic nie jest kasowane. Kratka wyczyszczona Delete i dzień, który już ma ten dopisek – bez zmian. Zamiana całego tekstu na inny działa jak dotąd (tylko na dniach, które są kopią). Ctrl+Z cofa razem.',
      '<b>10.83 – Symbol jak w Excelu:</b> Wstawianie → <b>Ω Symbol</b> otwiera okno jak w Excelu: karta „Symbole” (czcionka, podzbiór, np. „Indeksy górne i dolne” z ² ³, Strzałki, Operatory matematyczne, Waluty, Greckie…, siatka wszystkich znaków, ostatnio używane, kod znaku np. 00B2) i karta „Znaki specjalne” (pauza, półpauza, spacja nierozdzielająca, ©, ®, ™, §, ¶, cudzysłowy…). Znak wchodzi tam, gdzie stoi kursor w kratce – także w środku tekstu (np. „15 m²”). Okno zostaje otwarte – można wstawić kilka znaków. Każda zakładka.',
      '<b>10.82 – służby:</b> nazwisko maszynisty wpisane przy służbie trafia do <b>wszystkich</b> kursów tej służby (Praca D i C, każda służba). Wcześniej kursy oznaczone kiedyś „tylko ten kurs” zostawały ze starym nazwiskiem. Wyjątek zostaje tylko dla wpisu „53-NAZWISKO” (tylko ten kurs). Wpisy z przeszłości nie są zmieniane.',
      '<b>10.82 – Sytuacja:</b> usterka w Uwagach (np. „wyłącza się ogrzewanie w członie C”) nie blokuje już planu z Pracy – pociąg i położenie na jutro wpisują się same. Za wyłączony pojazd program uznaje tylko „wyłączony z ruchu”, „wyłączony decyzją…”, „pojazd wyłączony” albo „wyłączony” w kolumnie Praca.',
      '<b>10.82 – PALIWO, służba:</b> przy nowym tankowaniu służba wpisuje się sama z pojazdu, który o tej godzinie jedzie kurs w Pracy (tak jak sam ją wpisujesz). Wpisanie pojazdu, nazwiska albo godziny w wierszu, gdzie Służbę lub Obieg wyczyszczono Delete, znów włącza automat w obu kratkach. Pusty wiersz z nowym dniem (np. 30) zostaje na swoim miejscu – nie skacze na dół. Twoja ręcznie wpisana służba zostaje. Stare wpisy bez zmian.',
      '<b>10.82 – PALIWO, obieg / pociąg:</b> kolumna pokazuje obieg i ostatni pociąg handlowy, po którym pojazd zjechał tankować – wg godziny (np. 23:20 → po 9422, nie pierwszy pociąg obiegu). Przed pierwszym kursem – najbliższy pociąg po godzinie.',
      '<b>10.82 – długie Uwagi:</b> po dwukliku (albo F2) pole edycji zawija tekst w kratce – widać cały wpis, nic nie chowa się za prawym brzegiem. Kursor staje tam, gdzie kliknąłeś (np. w „WZORCOWANIE”), strzałki ←→↑↓ chodzą po tekście. Poprawka w pasku fx (np. spacja w „WINDY-TDT”) trafia do kratki, a czerwony fragment zostaje czerwony.',
      '<b>10.82 – numer wyjazdowy:</b> w Sytuacji przed pociągiem handlowym znowu jest numer wyjazdu z Cisowej / GP (np. „556222 - 55724”), także gdy wcześniej wpisałeś ręcznie inne położenie, a potem zmieniłeś plan w Pracy. Numer wyjazdowy zawsze pasuje do położenia, które widać.',
      '<b>10.82 – bieżący kolor:</b> gdy klikniesz ▾ przy wiadrze 🪣 (wypełnienie) albo przy <b>A</b> (kolor czcionki), na górze palety widać <b>Bieżący</b> – kolor, który zaznaczona kratka ma teraz (też kolor programu: fiolet km, kolor służby, czarny tekst), a ten kolor w palecie ma czerwoną ramkę. W „Więcej kolorów…” pole <b>Bieżący</b> pokazuje ten sam kolor. W każdej zakładce.',
      '<b>10.81 – Excel do edycji:</b> pobrany Excel (Sytuacja, cały skoroszyt) można normalnie edytować – na komórkach nie leżą już obrazki. Herb (znak wodny) jest w nagłówku strony, ramka i wygląd zostają, wydruk z Excela i PDF bez zmian.',
      '<b>10.81 – rozmiar części tekstu:</b> zaznaczone samo „PK” w „PK - KILOMETRY” ustawione na 24 wygląda tak samo w edycji, w komórce, na wydruku, w PDF i w Excelu (wcześniej na wydruku wychodziło za duże, a w edycji inaczej niż po zatwierdzeniu).',
      '<b>10.81 – podgląd:</b> opisy w Samouczku zgodne z 10.80 (bez ramek i „było”); kółko myszy przewija tabelę (z Shift – w bok).',
      '<b>10.80 – wygląd:</b> PODGLĄD wygląda dokładnie jak edycja (bez pomarańczowych ramek i napisów „było: …”; zmiany dyspozytora pokazuje tylko powiadomienie), wszystkie paski przewijania w każdej zakładce są szare (też po najechaniu), w Paliwie wszystkie kratki mają białe tło (zostaje żółta Σ SŁUŻBA i Twoje kolory), kropka i nazwisko dyspozytora zawsze w jednym jego kolorze.',
      '<b>10.80 – poprawka przechodzi na kolejne dni:</b> gdy dzień 28/29 jest już zrobiony, a Ty poprawisz coś w 27/28 (wpis, rozmiar / rodzaj / kolor czcionki, wypełnienie, pogrubienie, wklejenie), ta sama poprawka <b>sama przechodzi 1:1 do 28/29</b> (i dalej, jeśli są kolejne dni). Komórka, którą w 28/29 zmieniłeś już osobno, zostaje nietknięta. Plan z Pracy na następny dzień też zostaje. Ctrl+Z cofa całość.', '<b>10.80 – cała komórka = cały tekst (jak w Excelu):</b> zaznaczasz komórki (np. całą kolumnę Uwag) i ustawiasz 22 – teraz <b>cały tekst każdej komórki</b> ma 22, także części wyróżnione wcześniej osobno (np. „ZDEMONTOWANY DŁAWIK” nie zostaje już na 20). Tak samo rodzaj i kolor czcionki, pogrubienie, kursywa, podkreślenie. Każda zakładka, każdy wiersz, każda kolumna.',
      '<b>10.80 – czcionka na wydruku = czcionka ustawiona:</b> w Sytuacji taborowej (każdy dzień, każdy wiersz, każda kolumna) długie wpisy, np. Uwagi „Zdemontowany dławik – jazda tylko w parze” albo „Wyłączony decyzją UTK…”, <b>nie są już zmniejszane</b> – ani w wydruku z programu, ani w PDF, ani w Excelu. Mają ten sam rozmiar i rodzaj czcionki co sąsiednie komórki (tak jak ustawiłeś). Długi tekst zawija się w kolejną linię, a wiersz robi się wyższy. Gdy trzeba zmieścić kartkę na A4, zmniejsza się cała kartka równo – nigdy pojedynczy wpis. Druk = PDF = Excel, komórka po komórce.', '<b>10.79 – dalej jak w Excelu:</b> <b>💬 Komentarz z odpowiedziami</b> (wątek jak w nowym Excelu: komentarz, odpowiedzi, ✔ Rozwiąż, Usuń – fioletowy róg w komórce, dymek po najechaniu; Recenzja → Komentarze albo prawy przycisk); <b>👁 Okno czujki</b> (Formuły – wartości wybranych komórek z różnych zakładek w małym oknie); <b>ƒx Szacuj formułę</b> (Formuły – wynik formuły krok po kroku); <b>〰 Mini wykresy</b> (Wstawianie – liniowy, kolumnowy, zysk/strata w jednej komórce; zmienia się razem z liczbami; tylko na ekranie); <b>🔒 Zablokuj komórkę</b> (Narzędzia główne → Format – odblokowane komórki można zmieniać także przy chronionym arkuszu, reszta zostaje zablokowana); <b>▦ Fragmentator</b> (Wstawianie – przyciski filtra dla kolumny); <b>Szybka analiza (Ctrl+Q)</b> – nowe karty: paski, skala kolorów, ikony, wykresy, mini wykresy; <b>🔎 Inteligentne wyszukiwanie</b> (Recenzja – tekst komórki w Wikipedii); <b>📄 Z tekstu/CSV</b> (Dane – wstawia plik od zaznaczonej komórki jak wklejenie); <b>Widoki niestandardowe</b> (Widok – zapamiętaj wygląd: zakładka, komórka, powiększenie, ukryte kolumny – i przywróć jednym kliknięciem). Notatki (Shift+F2), druk, PDF i Excel bez zmian.',
      '<b>10.78 – dalej jak w Excelu:</b> <b>podwójne podkreślenie</b>, <b>indeks górny x²</b> i <b>dolny x₂</b> (przyciski obok U); format liczb <b>Księgowe (zł)</b>; <b>Przejdź do – specjalnie…</b> (puste, z danymi, z formułą, z formatem, ostatnia komórka); <b>strzałka ▾ listy rozwijanej</b> przy komórce z listą z Dane → Poprawność danych (klik albo Alt+↓ = wybór); <b>Autouzupełnianie</b> w arkuszach (Dane → Autouzupełnianie, domyślnie wyłączone); <b>Formatuj jako tabelę ▾</b> (Narzędzia główne – nagłówek, pasy, obramowanie, 5 stylów). <b>▬ Paski / skale / ikony ▾</b> (formatowanie warunkowe: paski danych, skale kolorów, strzałki i kropki – tylko na ekranie, druk bez zmian); <b>Rysuj obramowanie</b>, <b>Rysuj siatkę</b> i <b>Wymaż obramowanie</b> (Obramowanie ▾ – zaznaczaj myszą, Esc kończy). <b>Kopiuj jako obraz</b> (Schowek → ▾ obok ⧉ – zaznaczenie jako obrazek do wklejenia w mailu albo Wordzie). <b>Nowe funkcje w formułach</b>: matematyczne (PIERWIASTEK, POTĘGA, MOD, ILOCZYN…), statystyczne (MEDIANA, ODCH.STANDARDOWE), tekstowe (LEWY, PRAWY, FRAGMENT.TEKSTU, DŁ, PODSTAW, ZNAJDŹ…), daty (TERAZ, ROK, MIESIĄC, DZIEŃ, DNI, DATA), finansowe (PMT, FV, PV, NPV, NPER, RATE) i WYSZUKAJ.PIONOWO – Formuły → Finansowe ▾ / Więcej funkcji ▾. Każda zmiana cofa się Ctrl+Z, wpisy zostają bez zmian.',
      '<b>10.77 – dalej jak w Excelu:</b> w Pracy można teraz <b>ukryć kolumny z dniami</b> (zaznacz nagłówki dni → prawy przycisk → Ukryj; Odkryj – zaznacz dni po obu stronach). W miejscu ukrytych kolumn w nagłówku widać <b>podwójną zieloną kreskę</b> (Praca i każdy arkusz). <b>Numery wierszy 1, 2, 3</b> (szare, jak w Excelu): Widok → Numery wierszy – włącz / wyłącz; tylko na ekranie, wydruk bez zmian. Dane nietknięte – to tylko widok, Ctrl+Z cofa.', '<b>10.76 – Wiersze i kolumny jak w Excelu:</b> prawy przycisk na <b>nagłówku kolumny</b> (Praca i każdy arkusz) daje menu z Excela: Wytnij, Kopiuj, Wklej, Wklej specjalnie, Wyczyść zawartość, Formatuj komórki, <b>Szerokość kolumny…</b>, Autodopasowanie, <b>Ukryj</b>, <b>Odkryj</b>. W menu komórki doszły <b>Wysokość wiersza…</b> (w punktach, jak w Excelu), Autodopasowanie wysokości, Szerokość kolumny…, Ukryj / Odkryj kolumny. Działa na wszystkie zaznaczone wiersze i kolumny naraz – też przeciąganie krawędzi. Na wstążce Narzędzia główne → <b>Format</b> są te same pozycje co w Excelu (Rozmiar komórki, Ukryj i odkryj). Ctrl+Z cofa każdą zmianę.', '<b>10.76 – PK+PH:</b> miniony dzień (od 00:01) jest <b>zawsze jasnozielony</b> dla pojazdów w Gdyni – bez względu na kolor wpisany ręcznie (biały, niebieski, każdy). W Uwagach są już tylko cykle <b>P1 / P2 / PH</b> – co się dzieje z pojazdem (UTK, naprawa, odstawienie) wpisujesz w Sytuacji taborowej.', '<b>10.76 – Nowy miesiąc sam:</b> w Sytuacji 31.12 (ostatni dzień miesiąca) kliknij <b>＋ Nowy dzień</b> – program zrobi Sytuację <b>01.01</b> w styczniu (kopia 1:1) i od razu nową zakładkę <b>LICZNIKI 31.12-01.01</b>. Nic nie przenosisz ręcznie. Tak na każdym przełomie miesiąca.', '<b>10.75 – Wklejanie w Pracy trafia do właściwych pociągów:</b> gdy skopiujesz kratki (Ctrl+C) przy włączonym filtrze albo w innym widoku, a wkleisz (Ctrl+V) już bez filtra, każdy numer wraca do <b>swojego pociągu</b> – nie rozsypuje się po obcych wierszach w obiegach. Działa też, gdy kopiujesz w jednym oknie, a wklejasz w drugim albo po odświeżeniu. Skopiowanie obiegu na inny obieg albo z przesunięciem – po kolei, jak w Excelu.', '<b>10.75 – Położenie z Pracy = skąd rusza pierwszy kurs:</b> w Sytuacji „Położenie” to stacja, z której jednostka rusza w <b>pierwszym kursie następnego dnia</b> (np. autobus na 9400 z Władysławowa → WŁADYSŁAWOWO), nie koniec ostatniego kursu dnia. Późny wpis tej jednostki w innym obiegu nie zmienia już położenia. Bez planu na jutro – jak dawniej. Twój wpis ręczny ma pierwszeństwo.', '<b>10.75 – Rozmiar kawałka napisu zostaje po kliknięciu obok:</b> np. w Uwagach „P2   ZDEMONTOWANO…” (kilka spacji po P2) – „P2” na 22 jest większe także po wyjściu z edycji, nie tylko w trakcie. Tak samo <b>kolor</b> i pogrubienie kawałka (np. czerwone „DN. 27.12.2026r JAZDA PRÓBNA”) – w każdej zakładce i kolumnie, także przy spacji na początku lub końcu napisu. Reszta napisu bez zmian.', '<b>10.74 – PK+PH: pojazdy poza Gdynią zablokowane:</b> kratki dni pojazdu, który jest w Chojnicach, Bydgoszczy albo innej lokalizacji, są zablokowane – nie da się ich wpisać, skasować, wkleić, wypełnić, wyciąć ani pokolorować. Odblokujesz tylko przez <b>Lokalizacja → „Lokalizacja od dnia do dnia…” → Gdynia</b>. Pojazdy w Gdyni (także w naprawie, wyłączone X i UTK) działają jak dotąd.', '<b>10.74 – Komunikaty z krzyżykiem ✕:</b> żółty pasek „W tej zakładce jest … zdublowanych kursów” zamykasz ✕ – nie wraca po odświeżeniu, pokaże się znowu tylko, gdy dojdzie nowy dubel. ✕ mają też paski „Kopia do pliku” i „Jest nowa wersja”.', '<b>10.74 – „Sprawdź plan” i wiersze łączone:</b> w wierszu „605 / 606” maszynista wpisany po ukośniku liczy się do drugiej służby (606). Dawniej trafiał do pierwszej i „Sprawdź plan” mógł pokazać dniówkę jako 3. nockę z rzędu. Sprawdzone na planach sezonu 2025 (Hel, Łeba) i 2026 (Hel): każda służba.', '<b>10.74 – Rozmiar fragmentu tekstu:</b> zaznaczony kawałek napisu w kratce (np. samo „PK” w Uwagach) dostaje wybrany rozmiar (np. 24), a reszta napisu zostaje taka, jaka była (np. 20) – z listy ▾ i po wpisaniu liczby. Wcześniej rozmiar zmieniał się w całej kratce.', '<b>10.74 – Most Google:</b> gdy POLREGIO nie pozwala udostępnić arkusza ewidencji „każdemu z linkiem”, robisz raz mały most w arkuszu (Samouczek → „Most Google”) i wklejasz jego link w <b>🔗 Z Google</b> – ewidencja mistrzów wczytuje się sama co minutę, tak jak plik. Błąd albo brak logowania niczego nie zmienia.', '<b>10.74 – Kolory jak w Excelu:</b> wypełnienie i kolor czcionki mają paletę 1:1 jak w Excelu – Kolory motywu (10 kolorów × 6 odcieni), Kolory standardowe, Ostatnie kolory, Brak wypełnienia i <b>Więcej kolorów…</b> z oknem „Kolory” (karta Standardowy – plaster miodu i szarości, karta Niestandardowy – widmo, suwak jasności, Czerwony / Zielony / Niebieski). Każda zakładka, wstążka i menu prawego przycisku.', '<b>10.73 – Nocki w każdej Pracy (D, C, H):</b> wpis maszynisty w wieczornej części służby (np. 52 od 22:25, ostatni Hel z GP) nie zmienia już porannej części tej samej służby (05:46 w wierszu „52 / 53”) – to dwie różne zmiany. Ogólnie: przerwa co najmniej 5 h, razem ponad 12 h i druga część kończy się późno (po 22:59) = dwie zmiany; zwykła dniówka z długą przerwą zostaje jedną służbą (sprawdzone na planach sezonu 2025 i 2026 z Helem i Łebą). Tak samo w każdym miesiącu i roku.', '<b>10.72 – Przycisk „🔗 Z Google” działa:</b> w zakładce EWIDENCJA NAPRAW kliknięcie „🔗 Z Google” otwiera okienko do wklejenia linku arkusza mistrzów (wcześniej nic się nie działo).', '<b>10.72 – Wyjazd z GP/Cisowej w Sytuacji z numerem PWJ:</b> gdy w Pracy jednostka (np. 1247 na 26.12) wyjeżdża z Gdyni Postojowej pociągiem PWJ (np. 556122) na pierwszy handlowy (50510), Sytuacja pokazuje <b>„556122 - 50510”</b> – także gdy w kratce był wpisany sam „50510”. Inny wpis ręczny zostaje jak dotąd.', '<b>10.72 – Kratka „km” w Sytuacji zawsze fioletowa:</b> przy pojazdach rozliczanych na km (EN57ALd, 36WEhb, SA133-029…031, SA136-013…019) kratka „Termin PK” jest fioletowa i puste „km”, i po wpisaniu, np. „4”, „245” albo „245 km”. Tak samo na wydruku, w PDF i w Excelu.', '<b>10.72 – Oznaczenia SA działają w Pracy same:</b> w zakładce <b>OZNACZENIA SA</b> dodaj wiersz (np. <b>70</b> i <b>SA136-020</b>) – od razu w Pracy wpisujesz „70” i program wie, że to SA136-020. Nowy pojazd sam trafia do taboru (Sytuacja, PK+PH, Liczniki, Paliwo). Zmiana numeru też działa od razu; Ctrl+Z cofa. Jeden numer = jeden pojazd.', '<b>10.71 – „＋ Nowy dzień” = kopia 1:1:</b> nowa zakładka Sytuacji jest dokładnie taka jak dzień otwarty – Praca/pociąg i Położenie też (np. SA136-005 zostaje SOMONINO). Gdy potem zaplanujesz albo zmienisz jednostkę w Pracy na ten dzień – pociąg i położenie z Pracy wchodzą same, jak dotąd.', '<b>10.71 – Kopiowanie do innego arkusza:</b> program kopiuje wszystkie zaznaczone wiersze (Notatnik = 18 z 18). Gdy w arkuszu docelowym brakuje wierszy po wklejeniu – tam są schowane wiersze; „📋 Kopiuj do TAB” wkleja wiersz w wiersz.', '<b>10.71 – Spacje w Uwagach (Sytuacja):</b> spacja działa wiele razy pod rząd (np. „PK␣␣␣␣ZDEMONTOWANY…”) – widać to na ekranie, w wydruku, PDF i Excelu. Backspace i Delete jak dawniej. Zapisane wpisy bez zmian.', '<b>10.71 – Numer i godzina WYDANIA na górze:</b> zamiast godziny zbudowania pliku („wersja … 13:26”) widać np. <b>łatka 10.71 · wydana 23.12.2026 21:05</b> – od razu wiadomo, czy jest najnowsza.', '<b>10.71 – Aplikacja z ikonki (pulpit / telefon):</b> te same linki co zawsze – podgląd i edycja działają też jako aplikacja z ikonki. Wcześniej podgląd z ikonki nie łączył się na urządzeniu, które miało już jakieś dane programu. Po łatce podgląd zostaje podglądem.', '<b>10.71 – Nowa łatka od razu:</b> program sprawdza nową wersję <b>co minutę</b> i zaraz po powrocie do okna / włączeniu telefonu / powrocie internetu. Pasek „🔄 Jest nowa wersja” wraca, dopóki nie odświeżysz („Później” = za 15 minut). Podgląd odświeża się sam.', '<b>10.71 – Ewidencja z Google sama się odświeża:</b> w zakładce EWIDENCJA NAPRAW przycisk <b>🔗 Z Google</b> – wklejasz raz link arkusza mistrzów, potem program co minutę wczytuje zmiany. Bez internetu albo gdy arkusz wymaga logowania – nic nie jest kasowane.', '<b>10.71 – Powiększanie w Pracy:</b> reaguje od razu (wcześniej ok. 0,4 s przycięcia), wygląd po powiększeniu 1:1 taki sam.', '<b>10.70 – Nazwa pliku:</b> pobrana Sytuacja (Excel i PDF) i karta w Excelu nazywają się jak zakładka w programie – <b>22/23</b>, łamane kreską (wcześniej „22-23”).', '<b>10.70 – Sytuacja, dużo pojazdów:</b> gdy pojazdy (cała Gdynia z wagonami) nie mieszczą się na 1 kartce, wydruk, PDF i Excel wychodzą na <b>2 kartkach A4</b> – te same wiersze i czcionki co na zwykłym wydruku; <b>1. kartka zapełniona do końca</b>, reszta na 2. kartce; każda kartka z tytułem i nagłówkiem.', '<b>10.70 – Zwinięta grupa:</b> grupa zwinięta w Sytuacji (np. WAGONY ROWEROWE poza sezonem) <b>nie drukuje się</b>; rozwinięta – drukuje się. Dane w pliku Excel zostają pełne.', '<b>10.69 – Podgląd:</b> link podglądu znowu działa na urządzeniu, które kiedyś edytowało pracę na żywo (jak w 10.61). Blokada zostaje tylko na komputerze, który edytuje na żywo.', '<b>10.69 – Sytuacja:</b> na wydruku, w PDF i w Excelu tytuł jest znowu w <b>zielonej ramce</b> (jak w Licznikach), data czerwona.', '<b>10.68 – Sytuacja:</b> data w tytule (np. 22/23.12.2026r.) znowu zawsze <b>czerwona</b> z białym napisem – w programie, PDF i Excelu. Kolory dni są na zakładkach: sobota zielona, niedziela i święto czerwone, robocze białe – teraz także na kartach w pobranym pliku Excel.', '<b>10.68 – Praca, kalendarz:</b> czcionka <b>17</b> także w pustych kratkach, w kratkach „X”, w okienku wpisu i w wierszu „stan na koniec dnia” (wpis w kratce „X” nie jest już malutki).', '<b>10.67 – Praca, kalendarz:</b> numery jednostek wpisywane w dni (każda Praca D i C, każdy miesiąc) mają teraz czcionkę <b>17</b> (było 16). Pole rozmiaru na wstążce pokazuje 17. Ręcznie wybrany rozmiar działa jak dotąd.', '<b>10.66 – pole rozmiaru czcionki w Sytuacji:</b> pokazuje zawsze rozmiar, który naprawdę widać – PRACA / USTERKA / REZERWA / PO i reszta od Lp do Położenia <b>22</b>, UWAGI <b>20</b> (wcześniej przy PRACY mylnie pokazywało 20). Ręcznie wybrany rozmiar działa jak dotąd.', '<b>10.65 – podpowiedzi z pliku od mistrzów w PK+PH:</b> po wczytaniu ewidencji napraw w kalendarzu PK+PH widać na szaro dni przeglądów z pliku (<b>P1</b>, <b>P2</b>, <b>PH</b>) – tylko tam, gdzie nic nie wpisałeś. To podpowiedź, nie wpis: Twoje dane się nie zmieniają; Twój wpis albo Delete w kratce ją zastępuje.', '<b>10.64</b> (cofnięte w 10.68): data w tytule była w kolorze dnia – teraz znowu zawsze czerwona.', '<b>10.63 – szybciej:</b> powrót do Pracy (D/C) z innej zakładki jest ok. 4 razy szybszy (ok. 0,25 s zamiast ok. 1 s) – tabela nie jest rysowana od nowa, gdy nic się w niej nie zmieniło. Wygląd i dane 1:1 jak dotąd.', '<b>10.63 – plik od mistrzów (ewidencja napraw):</b> po wczytaniu pliku licznik km od PK każdej jednostki liczy od jej OSTATNIEGO P1/PK/P2 z ewidencji (także noc „4/5” i przełom miesiąca), a następny przegląd liczy się od tej daty. Sprawdzone na całym roku 2026.', '<b>10.63 – kalendarz i godzina:</b> święta (też Wielkanoc, Boże Ciało, Zielone Świątki, Wigilia od 2025), soboty i niedziele oraz polska godzina 0:00–23:59 z czasem letnim/zimowym – sprawdzone na setki lat do przodu.', '<b>10.62 – kopiowanie do arkusza Google z ukrytymi wierszami:</b> prawy przycisk → <b>„Kopiuj do arkusza Google wg numerów…”</b> – każda wartość trafia do wiersza SWOJEGO pojazdu (po numerze), ukryte wiersze zostają bez zmian, nic się nie przesuwa.', '<b>10.62 – zmiana zakładki:</b> arkusz nie wjeżdża z boku, tylko pojawia się w miejscu – pierwsze kliknięcie zawsze trafia w komórkę.',
      '<b>10.62 – szybciej:</b> wpis w Pracy przelicza tylko zmienione wiersze (kilka razy szybciej przy obiegach), kilka kroków powiększania (zoom) pod rząd = jedno przerysowanie, szerokości kolumn zapamiętane osobno dla każdego powiększenia.', '<b>10.62 – kliknięcie myszą:</b> zaraz po przejściu na inną zakładkę pierwsze kliknięcie zawsze zaznacza komórkę (ramka od razu, nie trzeba klikać drugi raz) – każda zakładka.', '<b>10.62 – nigdy więcej „PODGLĄD – tylko do odczytu” u dyspozytora:</b> komputer z włączoną edycją na żywo zawsze otwiera się w edycji (ze wstążką i formatowaniem), także z ikonki na pulpicie. Link podglądu dla innych działa jak dotąd.', '<b>10.62 – Sytuacja, czcionki domyślne:</b> od Lp do Położenia <b>22</b>, UWAGI <b>20</b>. Każdy rozmiar wybrany ręcznie działa (także w wierszach hali).', '<b>10.62 – pobieranie Sytuacji (Excel / PDF):</b> nazwa pliku i karty = nazwa zakładki, np. <b>22-23</b>. Kolory dni jak w programie: <b>sobota zielona</b>, <b>niedziela i każde święto czerwone</b>, dni robocze białe.', '<b>10.61 – czcionki w Pracy (każda Praca D/C, każdy miesiąc i rok – jeden wspólny mechanizm):</b> rozkład od Rodzaju poc. do Przyj. – wszystkie kolumny ta sama czcionka <b>17</b> (także w Excelu). Numery jednostek w dniach (kalendarz) – z powrotem <b>16</b>. Sytuacja – UWAGI też <b>22</b> (jak Lp…Położenie).', '<b>10.61 – bez komunikatów:</b> przy wpisywaniu (i w ogóle w każdej zakładce, także nowej) nie wyskakują już żadne paski z komunikatami (np. „wpisano automatycznie w 15 innych kursach”). Zostają tylko paski BŁĘDÓW (np. „nie udało się zapisać”) i pytania (np. o drugą nockę).', '<b>10.61 – ✔ Sprawdź plan</b> (włączasz w Ustawieniach): przycisk w Pracy pokazuje listę błędów – ten sam pojazd w 2 obiegach naraz, pojazd niedostępny a jedzie, po terminie P1, kurs bez pojazdu, maszynista na 2 służbach naraz, trzecia nocka z rzędu. Kliknij błąd – program przejdzie do komórki. Niczego nie zmienia.', '<b>10.61 – 🛠 Awaria – podpowiedz zastępstwo</b> (włączasz w Ustawieniach): prawy przycisk na pojeździe w Pracy → lista wolnych pojazdów tej samej serii (gdzie stoją, ile km do P1). „Podmień” zmienia pojazd tylko w tym obiegu, od tego kursu do końca dnia; Ctrl+Z cofa całość.', '<b>10.61 – 📋 Przekazanie zmiany</b> (włączasz w Ustawieniach): przycisk w Sytuacji – jedna kartka A4 dla następnej zmiany: zmiany z tej zmiany, rezerwy, przeglądy na 24 h, usterki, notatki. „Przyjąłem” zapisuje, kto i kiedy przyjął zmianę (wpisy się nie kasują).', '<b>10.60 – czcionki (stałe, same się ustawiają):</b> Sytuacja taborowa – od Lp do Położenia (także PRACA / USTERKA / REZERWA / PO) zawsze <b>22</b>, Uwagi zawsze <b>20</b> (stare ręczne rozmiary, np. 18, już nie przeszkadzają); hala (I, II, III rzut) domyślnie 22 – można zmienić ręcznie. Praca: numery pojazdów w dniach <b>18</b>, rozkład od Rodzaju do Przyjazdu najmniej <b>16</b> (Seria, Relacja od/do). PALIWO <b>17</b>.', '<b>10.60 – szybciej:</b> powrót do tej samej Pracy (np. z Sytuacji) pokazuje gotową tabelę od razu, bez rysowania od nowa – gdy coś się zmieniło (wpis, Ctrl+Z, kolega na żywo), rysuje się jak zawsze. Samo przejście między zakładkami nie liczy się już jako zmiana danych.', '<b>10.60 – prognoza przeglądów w PK+PH:</b> w nagłówku kalendarza przycisk <b>„🔢 Prognoza EZT”</b> – WŁ. pokazuje przewidywane P1/P2/PH także dla EZT (autobusy SA i wagony 120A – zawsze). Domyślnie WYŁ.; wpisy przeglądów zostają zawsze.', '<b>10.59 – kursor tam, gdzie klikniesz:</b> dwa kliknięcia w komórkę (np. Uwagi w Sytuacji) stawiają kursor dokładnie w tym miejscu – możesz dopisać PRZED istniejącym tekstem albo w środku, jak w Excelu. F2 dalej stawia kursor na końcu.', '<b>10.58 – wydruk:</b> kartka z Excela i z PDF drukuje się tej samej wielkości co z programu (ramka 7 mm od brzegu kartki). Excel: Plik → Drukuj (zostaw „Dopasuj arkusz do jednej strony”). PDF: Drukuj – rozmiar „Rzeczywisty” albo „Dopasuj”, oba dają to samo.', '<b>10.58 – żółty wiersz Pracy (przy włączonym Liczniku km od PK):</b> jedna linijka na jednostkę, np. „1450: 340 → 820/1700 · do 28/12/2026” (km dnia → km od PK / limit · termin); czerwone przy ≤200 km do limitu lub po terminie.', '<b>10.58 (przy włączonym Liczniku km od PK):</b> w PK+PH przycisk <b>📝 Liczniki startowe</b> – wpisujesz km od PK na dziś rano, licznik liczy dalej od tej liczby; przycisk <b>🅡 Rezerwy</b> – jednostki bez pociągu w Pracy dziś: gdzie stoją, km od PK, do kiedy przegląd. Wyłączony licznik = przycisków nie ma.', '<b>10.57: pobieranie PDF / Excel</b> – na czas przygotowania pliku ekran zakrywa spokojna plansza „Przygotowuję plik…”, więc zakładki i ikonki nie skaczą. Plik jest taki sam jak dotąd.', '<b>10.57: wydruk z Excela</b> – w pobranym pliku Excel ramka kartki i plakietka z datą są przypięte do komórek, więc cała Sytuacja (też kolumna UWAGI z prawej) mieści się w ramce na każdym komputerze.', '<b>10.57:</b> w PK+PH nie ma już kropek przed numerami pojazdów. W Sytuacji wpis Położenia w dniu D przechodzi na D+1 także wtedy, gdy wcześniej Położenie było puste.', '<b>10.56: „Odśwież teraz”</b> działa także w trakcie wpisu – program sam zatwierdza wpis (jak Enter) i pobiera nową łatkę. Gdy otwarte jest okienko, na pasku pojawia się wyraźny napis: zamknij okienko (✕ albo Esc) i kliknij jeszcze raz.', '<b>Licznik km od PK</b> dla EN57, EN57AP, EN57ALd, 36WEhb-005…008, SA133-029…031 i SA136-013…019. Domyślnie <b>wyłączony</b> – wszystko wygląda jak dotąd.', 'Włączasz w <b>Ustawieniach</b> (niebieska ramka „Licznik km od PK”).', 'W PK+PH w kratce <b>dzisiejszego dnia</b> jeden licznik: góra <b>km / limit</b> (np. 340/1700), dół <b>do DD/MM/RRRR</b> (serie z dniami). Po północy przechodzi do następnej kratki.', 'Kolory: km <b>czerwone</b>, gdy do limitu zostało 200 km lub mniej; data <b>czerwona</b> od ostatniego dnia ważności.', 'Km z Pracy – pociąg po pociągu, z dojazdami do GP / Cisowej; każda jednostka w składzie (max 3) ma swój licznik.', '<b>Ewidencja napraw</b> wczytana raz (📥 w zakładce EWIDENCJA NAPRAW) – program sam bierze z każdego miesiąca ostatnie P1/PK i P2 każdej jednostki. Wpis P1 w PK+PH też zeruje licznik.'] };
  const T62 = { g: 'Sytuacja', t: 'Pobrać Sytuację jednego dnia (nazwa i kolory)', ic: '📥', kw: 'pobierz excel pdf nazwa pliku 22/23 22-23 kolor sobota niedziela święto zielony czerwony sytuacja dzień',
    s: ['Otwórz Sytuację i wybierz dzień na zakładkach u góry (np. <b>22/23</b>).', 'Kliknij pobieranie (Excel albo PDF) i wybierz <b>ten dzień</b>.', 'Plik i karta w Excelu nazywają się jak zakładka: <b>22/23</b> (od 10.70).', 'W Excelu karta arkusza ma kolor dnia: <b>sobota – zielona</b>, <b>niedziela i każde święto – czerwone</b>, dzień roboczy – biała. Tak samo zakładki dni w programie.', 'Data w tytule (np. <b>22/23.12.2026r.</b>) jest zawsze <b>czerwona</b> z białym napisem – w programie, w PDF i w Excelu.', 'Na wydruku, w PDF i w Excelu cały tytuł stoi w <b>zielonej ramce</b> (od 10.69). Pobrany plik nazywa się jak zakładka, np. <b>22/23</b>.'],
    show: { view: 'grid', tab: 'y' } };
  const T62b = { g: 'Sytuacja', t: 'Czcionki w Sytuacji (22 i 20)', ic: '🔤', kw: 'czcionka rozmiar 22 20 uwagi lp położenie sytuacja domyślny ręczny',
    s: ['Domyślnie od <b>Lp</b> do <b>Położenia</b> – <b>22</b>, <b>UWAGI</b> – <b>20</b>. Nic nie trzeba ustawiać.', 'Chcesz inny rozmiar? Zaznacz komórki i wybierz rozmiar na wstążce (albo wpisz liczbę i Enter) – działa w każdej kolumnie i w wierszach hali.', 'Pomyłka? <b>Ctrl+Z</b>.'],
    show: { view: 'grid', tab: 'y' } };
  const T63 = { g: 'PK+PH', t: 'Wczytać plik od mistrzów (ewidencja napraw) – licznik km od PK', ic: '📥', kw: 'plik mistrzów ewidencja napraw wczytaj p1 pk p2 licznik km od pk następny przegląd xlsx',
    s: ['Otwórz zakładkę <b>EWIDENCJA NAPRAW</b> i kliknij <b>„📥 Wczytaj plik ewidencji”</b> – wybierz plik od mistrzów (cały rok, każdy miesiąc na osobnej karcie).', 'Program sam bierze z niego <b>P1 / PK / P2</b> każdej jednostki z dniem (noc „4/5” = drugi dzień). NB, PH, PZ, PM – pomija.', 'Licznik km od PK (jeśli włączony w Ustawieniach) liczy od <b>ostatniego</b> przeglądu z pliku, a następny przegląd – od tej daty. Twój późniejszy wpis P1 w PK+PH wygrywa.', 'W kalendarzu <b>PK+PH</b> dni przeglądów z pliku widać <b>na szaro</b> (P1, P2, PH) – to podpowiedź, nie wpis. Wpiszesz coś w kratkę albo naciśniesz Delete – podpowiedź znika.', 'Nowy plik od mistrzów? Wczytaj go tak samo – miesiące z pliku zostaną odświeżone.'],
    show: { view: 'grid', tab: 'n' } };
  const T62d = { g: 'Sytuacja', t: 'Skopiować Położenie do arkusza Google (ukryte wiersze)', ic: '⧉', kw: 'kopiuj wklej google arkusz excel ukryte wiersze przesuwa położenie numer pojazdu tabela tab',
    s: ['W arkuszu Google zaznacz od <b>numeru</b> pierwszego pojazdu do ostatniego – kolumny od <b>„Numer”</b> do docelowej (np. do <b>„Położenie”</b>) – i <b>Ctrl+C</b>.', 'W programie zaznacz kolumnę <b>Położenie</b> (albo inną), kliknij <b>prawym przyciskiem</b> → <b>„Kopiuj do arkusza Google wg numerów…”</b>.', 'W okienku naciśnij <b>Ctrl+V</b> – zobaczysz, ile pojazdów dopasowano.', 'Kliknij <b>„Kopiuj gotowe”</b>, w Google kliknij pierwszą komórkę docelową (wiersz pierwszego pojazdu) i <b>Ctrl+V</b>.', 'Ukryte wiersze i pojazdy, których nie ma w programie, dostają to, co już miały – nic się nie przesunie, nic nie zniknie.'],
    show: { view: 'grid', tab: 'y' } };
  const T71 = { g: 'EWIDENCJA NAPRAW', t: 'Ewidencja mistrzów z Google – sama się odświeża', ic: '🔗', kw: 'google arkusz link ewidencja mistrzów odśwież sam online udostępnij logowanie',
    s: ['Arkusz mistrzów ma „Dostęp ograniczony”? Poproś właściciela o „Każdy, kto ma link → Przeglądający” – inaczej przycisk pokaże „wymaga logowania” (nic nie zostanie zmienione).', 'W Google arkusz mistrzów: <b>Udostępnij</b> → „<b>Każdy, kto ma link</b>” → Przeglądający. Skopiuj link.', 'W programie otwórz zakładkę <b>EWIDENCJA NAPRAW</b> i kliknij <b>🔗 Z Google</b>.', 'Wklej link i kliknij OK. Link zostaje <b>tylko na tym komputerze</b>.', 'Od teraz program <b>co minutę</b> sam wczytuje zmiany z arkusza. Na przycisku widać godzinę ostatniego odświeżenia (np. „🔗 Google ✓ 14:05”).', 'Napis „wymaga logowania” = arkusz nie jest udostępniony linkiem – popraw udostępnianie w Google. Nic nie jest kasowane.', 'Odłączenie: kliknij przycisk, usuń link, OK. Wczytana ewidencja zostaje.'],
    show: { view: 'grid', tab: 'n' } };
  const T71c = { g: 'Start', t: 'Podgląd albo edycja jako aplikacja (ikonka na pulpicie / telefonie)', ic: '📲', kw: 'ikonka pulpit aplikacja zainstaluj chrome podgląd edycja link telefon ekran początkowy zawiesza',
    s: ['Otwórz <b>ten sam link</b>, który dostałeś (podgląd albo edycja) – nowych linków nie trzeba.', 'Chrome: menu ⋮ → <b>Zainstaluj aplikację</b> (albo „Utwórz skrót” → „Otwórz jako okno”). Telefon: „Dodaj do ekranu początkowego”.', 'Od teraz ikonka otwiera program <b>tak samo jak link</b>: podgląd – podgląd na żywo, edycja – edycja na żywo.', 'Przy edycji „Dołącz” klikasz tylko raz – potem ikonka otwiera od razu edycję.', 'Po nowej łatce podgląd zostaje podglądem (od 10.71).'],
    show: { view: 'grid' } };
  const T72a = { g: 'Oznaczenia SA', t: 'Nowy pojazd z numerem (np. 70 = SA136-020) – działa w Pracy sam', ic: '🔢', kw: 'oznaczenia sa nowy pojazd numer 70 sa136-020 hybryda spalinowy praca alias dodaj wiersz',
    s: ['Na dole kliknij zakładkę <b>OZNACZENIA SA</b>.', 'Kliknij <b>＋ Dodaj wiersz</b> (albo wiersz z „+” na końcu listy).', 'W kolumnie <b>NR</b> wpisz numer, np. <b>70</b>, naciśnij <b>Tab</b>, w kolumnie <b>POJAZD</b> wpisz np. <b>SA136-020</b> i <b>Enter</b>.', 'Gotowe – w Pracy wpisujesz <b>70</b> i to jest SA136-020 (tak jak 60 = SA136-007). Pojazd sam pojawi się w taborze.', 'Zmiana numeru przy pojeździe działa od razu. Jeden numer = jeden pojazd (numer przechodzi na nowy pojazd). Ctrl+Z cofa.'] };
  const T72c = { g: 'Sytuacja', t: 'Wyjazd z GP/Cisowej: PWJ + pierwszy pociąg handlowy', ic: '🚆', kw: 'pwj wyjazd gp postojowa cisowa 556122 50510 handlowy praca sytuacja numer pociągu',
    s: ['W Pracy wpisz jednostkę (np. <b>1247</b>) od wiersza PWJ wyjazdu z GP (np. 556122) na kolejne pociągi.', 'W Sytuacji na ten dzień w kolumnie PRACA pojawi się sama <b>„556122 - 50510”</b> (PWJ - pierwszy handlowy), położenie GDYNIA POST.', 'Gdy w kratce był wpisany tylko „50510” – program i tak pokaże pełne „556122 - 50510”. Własny inny wpis (np. REZERWA) zostaje.'] };
  const T73a = { g: 'Praca', t: 'Nocka: wieczór i poranek tej samej służby to dwie zmiany', ic: '🌙', kw: 'nocka noc wieczór poranek służba 52 53 łączona maszynista druga część praca c d h',
    s: ['Służba, która ma kursy <b>rano</b> (np. 52 o 05:46 w wierszu „52 / 53”) i <b>wieczorem po przerwie</b> (np. 52 od 22:25 do 00:16), to dwie różne zmiany.', 'Wpisz maszynistę w <b>wieczornej</b> części – trafi do wszystkich wieczornych kursów tej służby, a <b>poranek zostaje bez zmian</b>.', 'Wpisz maszynistę w <b>porannej</b> części – program zapyta, czy robi też drugą część.', 'Działa tak samo w Pracy D, C i H, w każdym miesiącu i roku.'] };
  const T74a = { g: 'PK+PH', t: 'Pojazd poza Gdynią – kratki zablokowane', ic: '🔒', kw: 'blokada zablokowane chojnice bydgoszcz lokalizacja pk ph gdynia odblokuj edycja pojazd',
    s: ['Gdy pojazd jest w <b>Chojnicach</b>, <b>Bydgoszczy</b> albo innej lokalizacji, jego kratki dni w PK+PH są zablokowane – wpis, Delete, wklejanie, wypełnianie, kolory nic nie zmienią. Pokaże się szara podpowiedź.', 'Żeby odblokować: kliknij kratkę w kolumnie <b>Lokalizacja</b> pojazdu, Enter → <b>„Lokalizacja od dnia do dnia…”</b> → wybierz <b>Gdynia</b> i datę, od kiedy.', 'Od tego dnia kratki znowu są do wpisu. Pojazdy w Gdyni – także w naprawie, wyłączone (X) i UTK – zawsze można edytować.'] };
  const T74b = { g: 'Excel, kopie, udostępnianie', t: 'Kolory jak w Excelu (paleta i okno „Kolory”)', ic: '🎨', kw: 'kolor wypełnienie czcionka paleta motyw standardowe więcej kolorów rgb plaster miodu excel brak wypełnienia',
    s: ['Zaznacz kratki i kliknij <b>▾</b> obok wiadra 🪣 (wypełnienie) albo obok <b>A</b> (kolor czcionki) – albo prawy przycisk → Kolor wypełnienia / Kolor czcionki.', 'Wybierz kolor z <b>Kolorów motywu</b> (6 odcieni) albo <b>Kolorów standardowych</b>. <b>Brak wypełnienia</b> zdejmuje tło.', '<b>Więcej kolorów…</b> otwiera okno „Kolory”: karta <b>Standardowy</b> – kliknij sześciokąt; karta <b>Niestandardowy</b> – kliknij w widmo, ustaw jasność suwakiem albo wpisz Czerwony / Zielony / Niebieski (0–255). Podgląd: Nowy / Bieżący. OK zapisuje, Anuluj albo Esc – bez zmian.', 'Użyte kolory pojawią się w <b>Ostatnich kolorach</b>. Ctrl+Z cofa.'] };
  const T74c = { g: 'EWIDENCJA NAPRAW', t: 'Most Google – ewidencja mistrzów sama się wczytuje (POLREGIO)', ic: '🌉', kw: 'most google apps script ewidencja mistrzowie arkusz polregio udostępnianie blokada link exec automatycznie odświeża',
    s: ['Otwórz arkusz ewidencji mistrzów w Google (zalogowany kontem POLREGIO).', 'Na górze: <b>Rozszerzenia → Apps Script</b>. Usuń to, co tam jest, wklej kod mostu i zapisz (💾): <button class="btn sm" onclick="ewgCopyCode()">📋 Kopiuj kod mostu</button>', '<b>Wdróż → Nowe wdrożenie</b> → ⚙ → <b>Aplikacja internetowa</b>. „Wykonaj jako”: <b>Ja</b>. „Kto ma dostęp”: <b>Każda osoba w domenie POLREGIO S.A.</b> → <b>Wdróż</b> → <b>Autoryzuj dostęp</b> → wybierz swoje konto → Zezwól.', 'Skopiuj <b>URL aplikacji internetowej</b> (kończy się na <b>/exec</b>). Nie wklejaj go nigdzie poza programem.', 'W programie: zakładka <b>EWIDENCJA NAPRAW → 🔗 Z Google</b> → wklej ten link → OK. Od teraz ewidencja odświeża się sama co minutę (przycisk pokaże „Google ✓ godzina”).', 'Gdy pokaże „wymaga logowania” – kliknij przycisk, potem <b>Otwórz Google</b> i zaloguj się. Nowy plik ewidencji (np. na nowy rok) = powtórz kroki 1–5 w nowym pliku.'] };
  const T74d = { g: 'Excel, kopie, udostępnianie', t: 'Inny rozmiar tylko dla kawałka napisu (np. „PK” większe)', ic: '🔠', kw: 'rozmiar czcionki fragment część tekstu pk większe mniejsze uwagi kratka f2 zaznacz',
    s: ['Kliknij kratkę (np. Uwagi) i naciśnij <b>F2</b> albo kliknij dwa razy – kursor wejdzie w tekst.', 'Zaznacz myszką tylko ten kawałek, np. <b>PK</b>.', 'Na wstążce wybierz rozmiar z listy <b>▾</b> (np. 24) albo wpisz liczbę w pole rozmiaru i <b>Enter</b>.', 'Kliknij obok – „PK” jest większe, reszta napisu zostaje taka, jaka była. Ctrl+Z cofa.', 'Tak samo kolor i pogrubienie kawałka – w każdej zakładce i każdej kolumnie, także gdy po kawałku jest kilka spacji (np. „JAZDA PRÓBNA  ZDEMONTOWANO…”) – od 10.75 zostaje po kliknięciu obok.'] };
  const T74e = { g: 'Excel, kopie, udostępnianie', t: 'Zamknij komunikat krzyżykiem ✕', ic: '✕', kw: 'komunikat pasek zamknij krzyżyk x zdublowanych kursów ukryj żółty',
    s: ['Na żółtym pasku nad tabelą (np. „W tej zakładce jest 1 zdublowanych kursów”) kliknij <b>✕</b> po prawej.', 'Pasek znika i nie wraca po odświeżeniu.', 'Pokaże się znowu tylko wtedy, gdy w tej zakładce dojdzie nowy zdublowany kurs.', 'Tak samo ✕ zamyka paski „Kopia do pliku” (wróci jutro) i „Jest nowa wersja” (przypomni za 15 minut).'] };
  const T74f = { g: 'Praca', t: 'Wiersz łączony „605 / 606” – kto jest w której służbie', ic: '🔀', kw: 'łączona wiersz ukośnik 605 606 maszynista druga służba sprawdź plan nocka z rzędu',
    s: ['W wierszu łączonym (np. <b>605 / 606</b>) maszyniści są w tej samej kolejności co służby: przed ukośnikiem – służba 605, po ukośniku – 606.', 'Wpis „ / KOWALSKI” = Kowalski jest tylko w 606.', '„Sprawdź plan” liczy nocki z rzędu i przejścia osobno dla każdej służby.'] };
  const T82s = { g: 'Praca', t: 'Maszynista na całą służbę (każdy kurs)', ic: '👷', kw: 'maszynista nazwisko służba wszystkie kursy 51 53 61 tylko ten kurs stary',
    s: ['<b>Poprawione w 10.82.</b> Kliknij kratkę Maszynista przy dowolnym kursie służby, wpisz nazwisko i Enter.', 'Nazwisko pojawia się we <b>wszystkich</b> kursach tej służby – także w tych, które kiedyś były oznaczone „tylko ten kurs”.', 'Chcesz inne nazwisko tylko w jednym kursie? Wpisz „53-NAZWISKO” (numer służby, kreska, nazwisko) – zmieni się tylko ten kurs.', 'Nocki: rano i wieczorem to osobne części – jak dotąd.'] };
  const T82y = { g: 'Sytuacja', t: 'Usterka w Uwagach nie blokuje planu z Pracy', ic: '🚆', kw: 'uwagi usterka wyłącza się ogrzewanie wyłączony plan praca pociąg położenie jutro',
    s: ['<b>Poprawione w 10.82.</b> Zaplanuj pojazd w Pracy na jutro jak zwykle.', 'Gdy pierwszy kurs to wyjazd z Cisowej albo GP (np. 556222 o 5:10), w Sytuacji jest „556222 - 55724” – numer wyjazdowy i pociąg handlowy.', 'W Sytuacji pociąg i położenie wpisują się same – nawet gdy w Uwagach jest usterka, np. „wyłącza się ogrzewanie”.', 'Pojazd bez planu z Pracy zostaje tylko, gdy jest naprawdę wyłączony: „wyłączony z ruchu”, „wyłączony decyzją UTK”, „pojazd wyłączony” albo wyłączenie w PK+PH.'] };
  const T82f = { g: 'PALIWO', t: 'Służba przy tankowaniu – skąd się bierze', ic: '⛽', kw: 'paliwo tankowanie służba automat pojazd nazwisko godzina delete wyczyszczone',
    s: ['<b>Nowe w 10.82.</b> W nowym wierszu wpisz godzinę, pojazd (np. SA136-019) i nazwisko.', 'Służba wpisze się sama: ta, na której ten pojazd jedzie kurs o tej godzinie w Pracy (do 4 h od kursu).', 'Gdy pojazd o tej porze nie ma kursu – służba z nazwiska (jak dotąd).', 'Inna służba? Wpisz ją ręcznie w kratkę Służba – zostaje.', 'Kratka wyczyszczona Delete: wpisz pojazd, nazwisko albo godzinę jeszcze raz – automat wraca.', 'Kolumna „Obieg / pociąg”: obieg i ostatni pociąg handlowy przed godziną tankowania (np. 23:20 → po 9422).', 'Nowy dzień (np. 30) wpisuj w pierwszy pusty wiersz – zostaje na miejscu, nie skacze na dół.'] };
  const T84z = { g: 'Praca', t: 'Żółta godzina PALIWO i te same kolumny w każdej Pracy', ic: '🟨', kw: 'paliwo żółta godzina przyjazd biała odznacz uwagi przejścia kolumny szerokość grudzień styczeń praca d c takie same',
    s: ['<b>Nowe w 10.84.</b> Ustaw kursor na godzinie przyjazdu (PRZYJ.) albo w UWAGACH PRZEJŚCIA i kliknij <b>PALIWO</b> – godzina robi się żółta.', 'Kliknij <b>PALIWO</b> jeszcze raz (albo usuń PALIWO z UWAG PRZEJŚCIA) – godzina wraca do białej.', 'PK+PH → Lokalizacja → <b>Inna</b>: wpisz miejscowość, skrót podpowie się sam – możesz go zmienić (np. BYD → BG). OK – nowy skrót widać w kalendarzu.', 'W Sytuacji kolumna Uwagi ma domyślnie Calibri 22 – nic nie trzeba ustawiać.', 'W PK+PH pojazd z Chojnic jeżdżący w naszych obiegach (tura na wymianę) nie ma czerwonej ramki – CH zostaje.', 'Kolumna Kursuje ma tę samą szerokość co odj. / przyj. (gdy napis się nie mieści – „Kurs.”).', 'Wszystkie kolumny Pracy obiegowej mają w każdej Pracy (D i C, każdy miesiąc) tę samą szerokość i te same kolumny są przypięte – nie trzeba nic ustawiać.'] };
  const T84p = { g: 'Paliwo', t: 'Usuwanie tankowań – bez przesuwania komórek', ic: '⛽', kw: 'paliwo usuń przesuń komórki do góry w lewo wstaw w dół tankowanie wiersz usunięcie dzień dyspozytor pomieszane',
    s: ['<b>Nowe w 10.84.</b> Zaznacz tankowanie (albo kilka) w PALIWIE.', 'Prawy przycisk → <b>Usuń…</b> → dowolna opcja „przesuń komórki do góry / w lewo” albo „cały wiersz”.', 'Program pyta: „Usunąć … tankowania?” – <b>TAK</b> usuwa całe wiersze, <b>NIE</b> nic nie zmienia. Ctrl+Z cofa.', '<b>Wstaw…</b> → „przesuń komórki w dół” dodaje nowe puste tankowanie tego samego dnia. Inne tankowania się nie ruszają.'] };
  const T85g = { g: 'PK+PH', t: 'PK+PH – zielony dzień tylko po północy', ic: '🟩', kw: 'pk+ph zielony dzień miniony styczeń 1 2 3 4 ukryte kolumny licznik brak wypełnienia',
    s: ['Zielony dzień w PK+PH oznacza dzień miniony – robi się zielony o 00:01 następnego dnia, tylko dla pojazdów w Gdyni.', 'Schowane kolumny licznika (Licznik dziś, Do P1, Km od PK, Prognoza) nic nie zmieniają – nowe dni nie są zielone przed czasem.', 'Własny kolor kratki ustawiasz jak w Excelu (Wypełnienie / Brak wypełnienia).'] },
  T86p = { g: 'Sytuacja', t: 'Poprawka w poprzedniej Sytuacji przechodzi na następną', ic: '🔁', kw: 'poprawka poprzednia sytuacja usuń naprawa kolega nie usunął uwagi następny dzień przenosi przepisuje delete',
    s: ['Otwórz zdaną Sytuację, np. 31/1 (także po 7:00).', 'W Uwagach pojazdu popraw tekst albo usuń to, czego kolega nie usunął (np. naprawę z poprzedniego dnia) – Delete albo nowy wpis, Enter.', 'W następnej Sytuacji (1/2) ta sama poprawka robi się sama: usunięte znika, poprawione się przepisuje, a to, co tam dopisano nowego, zostaje.', 'Tak samo kolor: zmień kolor kratki w 31/1 – w 1/2 zmieni się sam (jeśli tam nikt nie dał innego koloru).', 'Ctrl+Z cofa poprawkę w obu dniach.'] },
  T86z = { g: 'Sytuacja', t: 'Sytuacja zamarza o 7:00 (zdana sytuacja się nie zmienia)', ic: '🧊', kw: 'sytuacja zamrożona zamarza 7:00 zdana defekt rezerwa wymiana cisowa pociąg w ciągu dnia położenie nie zmienia',
    s: ['Sytuację d/d+1 (np. 31/1) zdajesz do 7:00 dnia d+1.', 'Do 7:00 numer pociągu i Położenie biorą się z Pracy jak zwykle.', 'Od 7:00 Sytuacja 31/1 jest zamrożona: gdy jednostka się zdefektuje, a rezerwa pojedzie z Cisowej na jej pociąg, w Sytuacji 31/1 nic się nie zmienia.', 'To, co dzieje się po 7:00, widać w następnej Sytuacji (1/2).', 'Wpis ręczny w Sytuacji zawsze wygrywa.'] },
  T85s = { g: 'Sytuacja', t: 'Sytuacja sztywna – tylko pierwsza czynność pojazdu z Pracy', ic: '🔒', kw: 'sytuacja sztywna pierwsza czynność pierwszy pociąg rezerwa przejazd zjazd gp późniejszy numer autobus zmienia położenie praca usterka',
    s: ['<b>Nowe w 10.85.</b> Sytuacja d/d+1 bierze z Pracy tylko to, od czego pojazd <b>zaczyna dzień</b> – pierwszy kurs obiegu (np. 50214 z Gdyni Gł. 03:41).', 'Gdy później wpiszesz ten pojazd do innego kursu (przejazd, zjazd do GP, pociąg po południu, wymiana), w Sytuacji <b>nic się nie zmienia</b> – Praca/usterka i Położenie zostają jak od pierwszego wpisu (np. REZERWA, GDYNIA CIS.).', 'Wpis ręczny w Sytuacji zawsze wygrywa.', 'W PODGLĄDZIE zakładka SYTUACJA TABOROWA otwiera zawsze najnowszy dzień.', 'Szarą podpowiedź (np. GDYNIA POST. w Licznikach) możesz skopiować Ctrl+C i wkleić Ctrl+V do innej kratki – wklei się ten tekst.', 'Kolumna z dniem w Pracy: kliknij prawym na nagłówek kolumny → Wstaw albo Usuń – jak w Excelu.', 'Nowe formuły 10.86: wpisz w kratce np. =LICZ.WARUNKI(B2:B20;"EN57";C2:C20;">100") i Enter – policzy wiersze spełniające oba warunki. Tak samo =SUMA.WARUNKÓW, =X.WYSZUKAJ, =DATA.RÓŻNICA i inne.', 'Rozmiar czcionki: kliknij pole rozmiaru na wstążce, wpisz liczbę (np. 24) i Enter – wpis zostaje, nawet gdy zaznaczony jest tylko fragment tekstu (F2).'] };
  const T84k = { g: 'Sytuacja', t: 'Pojazd w Chojnicach / innej miejscowości – zostaje w Sytuacji (TAK/NIE)', ic: '🚌', kw: 'chojnice inna lokalizacja zostaje znika usuń sytuacja taborowa autobus praca kilka dni położenie pk+ph tak nie',
    s: ['<b>Nowe w 10.84.</b> Wejdź w PK+PH i kliknij kratkę w kolumnie <b>Lokalizacja</b> przy pojeździe → „Lokalizacja od dnia do dnia…”.', 'Wybierz <b>Chojnice</b> albo <b>Inna…</b> (wpisz miejscowość) i dni od–do.', 'Pod spodem: <b>„Czy pojazd ma zostać w Sytuacji taborowej?”</b> – <b>TAK</b> (domyślnie) albo <b>NIE</b>.', 'OK. TAK: w Sytuacji w tych dniach Położenie = ta miejscowość (np. CHOJNICE), Pracę, usterkę, PO i Uwagi wpisujesz sam. NIE: pojazdu w tych dniach nie ma w Sytuacji.'] };
  const T83p = { g: 'Sytuacja', t: 'Dopisek w Uwagach przechodzi na kolejne dni', ic: '➕', kw: 'uwagi dopisek kolejny dzień przenosi następny dzień graffiti p2 sytuacja dopisanie 29/30 30/31',
    s: ['<b>Nowe w 10.83.</b> Otwórz dzień sytuacji, np. 29/30, i dopisz coś w Uwagach pojazdu (np. „OKOŁO 15 m² GRAFFITI”), Enter.', 'Na kolejnych dniach (30/31…) ten dopisek pojawia się sam – gdy tam był już inny tekst, np. „P2”, będzie „P2 OKOŁO 15 m² GRAFFITI”.', 'Twój tekst z kolejnych dni nie znika. Kratka wyczyszczona Delete zostaje pusta.', 'Ctrl+Z cofa dopisek na wszystkich dniach naraz.'] };
  const T83s = { g: 'Excel', t: 'Wstaw symbol (², ³, °, strzałki, znaki specjalne)', ic: 'Ω', kw: 'symbol znak specjalny indeks górny metry kwadratowe m2 m² stopień strzałka wstawianie omega pauza spacja nierozdzielająca kod znaku',
    s: ['<b>Nowe w 10.83.</b> Kliknij dwa razy kratkę i postaw kursor tam, gdzie ma być znak (np. po „15 m”).', 'Na wstążce: <b>Wstawianie → Ω Symbol</b>.', 'Wybierz podzbiór (np. „Indeksy górne i dolne”) albo wpisz kod znaku (00B2 = ²).', 'Kliknij znak i <b>Wstaw</b> (albo kliknij dwa razy znak) – wchodzi w miejscu kursora. Okno zostaje otwarte, możesz wstawić następny.', 'Karta „Znaki specjalne” – pauza, spacja nierozdzielająca, ©, ®, ™, §, ¶. Na dole „Ostatnio używane symbole”.', '<b>Zamknij</b> albo Esc – kratka dalej jest w edycji, Enter zatwierdza.'] };
  const T82u = { g: 'Sytuacja', t: 'Poprawianie długich Uwag (dwuklik, strzałki, pasek fx)', ic: '✏️', kw: 'uwagi długi tekst edycja dwuklik kursor strzałki zawijanie fx pasek formuły spacja wzorcowanie czerwony fragment',
    s: ['<b>Nowe w 10.82.</b> Kliknij dwa razy w słowo, które chcesz poprawić (np. „WZORCOWANIE”) – albo zaznacz kratkę i F2.', 'Pole edycji zawija tekst w kratce – widać cały wpis, także drugą linię.', 'Kursor stoi tam, gdzie kliknąłeś. Strzałki ← → przesuwają o znak, ↑ ↓ o linię.', 'Popraw i Enter (Esc – bez zmian).', 'Możesz też poprawić w pasku <b>fx</b> nad tabelą: kliknij w pasek, popraw (np. dodaj spację), Enter – trafia do kratki, kolory fragmentów zostają.'] };
  const T82c = { g: 'Formatowanie', t: 'Jaki kolor ma kratka? (Bieżący)', ic: '🎨', kw: 'kolor bieżący aktualny wypełnienie czcionka paleta więcej kolorów jaki kolor odcień niebieski fiolet',
    s: ['<b>Nowe w 10.82.</b> Zaznacz kratkę.', 'Kliknij ▾ przy wiadrze 🪣 (wypełnienie) albo przy <b>A</b> (kolor czcionki) – na wstążce albo prawym przyciskiem.', 'Na górze palety: <b>Bieżący: #XXXXXX</b> – kolor, który kratka ma teraz. Jeśli jest w palecie, ma czerwoną ramkę.', 'Kliknij „Więcej kolorów…” – w polu <b>Bieżący</b> (na dole po prawej) ten sam kolor, a w „Niestandardowy” jego wartości RGB.', 'Działa też dla kolorów ustawionych przez program (fiolet km, kolor służby, czarny tekst).'] };
  const T81x = { g: 'Excel, kopie, udostępnianie', t: 'Pobrany Excel – można edytować, herb zostaje', ic: '📗', kw: 'excel edycja edytować obrazek herb znak wodny nagłówek ramka pobierz xlsx',
    s: ['<b>Nowe w 10.81.</b> Pobierz Excel jak zwykle (Sytuacja – dzień, albo cały skoroszyt).', 'Otwórz plik w Excelu: każdą komórkę można kliknąć i zmienić – nic jej nie zasłania.', 'Herb (znak wodny) jest w <b>nagłówku strony</b> – widać go w Widoku układu strony i na wydruku.', 'Ramka, kolory, czcionki i wydruk na A4 – tak jak dotąd. PDF bez zmian.'] };
  const T81r = { g: 'Excel, kopie, udostępnianie', t: 'Rozmiar części tekstu (np. samo „PK” na 24)', ic: '🔡', kw: 'rozmiar część tekstu pk 24 kilometry uwagi zaznacz fragment f2 dwuklik',
    s: ['<b>Nowe w 10.81.</b> Wejdź w komórkę (dwuklik albo F2).', 'Zaznacz myszą albo Shift+strzałki tylko część tekstu, np. „PK”.', 'Wybierz rozmiar z listy (np. 24), wpisz go w pole i Enter, albo kliknij A+.', 'W polu rozmiaru widać aktualny rozmiar. Kliknij obok – „PK” zostaje większe, reszta bez zmian.', 'Tak samo na wydruku, w PDF i w Excelu.'] };
  const T80w = { g: 'Excel, kopie, udostępnianie', t: 'Podgląd = edycja, szare suwaki, białe Paliwo, kolor dyspozytora', ic: '🎨', kw: 'podgląd edycja ramki było suwak pasek przewijania szary czerwony paliwo białe tło dzień miesiąca dyspozytor kropka kolor nazwisko', s: ['Podgląd (link do podglądu) wygląda tak samo jak edycja – bez pomarańczowych ramek i napisów „było: …”. O zmianach dyspozytora informuje tylko powiadomienie (dzwonek).', 'Paski przewijania (pion i poziom) w każdej zakładce są szare; po najechaniu myszą tylko trochę ciemniejsze – nigdy czerwone.', 'Paliwo: każda kratka ma białe tło (także DZIEŃ MIESIĄCA w soboty, niedziele i święta). Żółta zostaje tylko Σ SŁUŻBA i kolory, które nadasz sam.', 'Kropka i nazwisko dyspozytora mają zawsze ten sam, jego kolor – kolor czcionki kratki tego nie zmienia.'] };
  const T80d = { g: 'Sytuacja taborowa', t: 'Poprawka w dniu przechodzi na kolejne dni (27/28 → 28/29)', ic: '📅', kw: 'nowy dzień kopia poprawka przenieś następny dzień czcionka 27 28 29',
    s: ['<b>Nowe w 10.80.</b> Masz już zrobiony dzień 28/29 („＋ Nowy dzień”). Otwórz 27/28 i popraw, co trzeba: wpis, rozmiar czcionki, kolor, pogrubienie.', 'Ta sama poprawka <b>sama pojawia się w 28/29</b> (i w 29/30, jeśli już jest). Nic nie musisz robić drugi raz.', 'Jeśli w 28/29 zmieniłeś już tę komórkę osobno – zostaje Twój wpis z 28/29. Ctrl+Z w 27/28 cofa poprawkę w obu dniach.'] };
  const T80c = { g: 'Excel, kopie, udostępnianie', t: 'Rozmiar / rodzaj czcionki na zaznaczonych komórkach = cały tekst', ic: '🔠', kw: 'rozmiar czcionki 22 kolumna uwagi część tekstu wyróżnione pk dławik',
    s: ['<b>Nowe w 10.80.</b> Zaznacz komórki – np. całą kolumnę Uwag (klik w nagłówek kolumny albo przeciągnij myszą).', 'Ustaw rozmiar (np. 22) albo rodzaj / kolor czcionki na wstążce.', '<b>Cały tekst w każdej komórce</b> dostaje to ustawienie – także części wyróżnione wcześniej osobno (np. samo „PK”). Inny kolor samego „PK” przy zmianie rozmiaru zostaje. Jak w Excelu.'] };
  const T80x = { g: 'Excel, kopie, udostępnianie', t: 'Wydruk, PDF i Excel – ta sama czcionka co ustawiona (długie wpisy nie maleją)', ic: '🖨', kw: 'excel wydruk czcionka mniejsza uwagi dwie linie zawijanie 1:1 pdf kartka sytuacja',
    s: ['<b>Nowe w 10.80.</b> Ustaw czcionkę w komórce Sytuacji jak zwykle (Narzędzia główne → rozmiar / rodzaj czcionki). Długi wpis, np. w Uwagach, zostaje w tym samym rozmiarze co inne komórki.', 'Kliknij <b>🖨 Drukuj A4</b>, <b>PDF</b> albo <b>📊 Excel</b>. W każdym z trzech wydruków długi wpis ma <b>ten sam rozmiar i rodzaj czcionki</b>, tylko zawija się w drugą linię (wiersz jest trochę wyższy).', 'Gdy pojazdów jest dużo, kartka zmniejsza się cała, równo – wszystkie komórki tak samo, najwyżej 2 kartki. Jeśli coś wygląda inaczej – zrób zdjęcie wydruku i daj znać.'] };
  const T79x = { g: 'Excel', t: 'Komentarz z odpowiedziami, Okno czujki, Szacuj formułę, Mini wykresy, Zablokuj komórkę, Fragmentator, Widoki niestandardowe', ic: '💬', kw: 'fragmentator slicer filtr przyciski szybka analiza ctrl+q inteligentne wyszukiwanie wikipedia csv tekst pobierz dane z pliku zablokuj odblokuj komórkę ochrona chroń arkusz mini wykres przebiegu w czasie sparkline liniowy kolumnowy zysk strata widok widoki niestandardowe zapamiętaj wygląd komentarz odpowiedź wątek rozwiąż dyskusja oznacz okno czujki obserwuj wartość szacuj formułę krok po kroku wynik formuły',
    s: ['<b>Nowe w 10.79.</b> Kliknij komórkę → prawy przycisk → <b>💬 Komentarz z odpowiedziami…</b> (albo Recenzja → Komentarze). Napisz i kliknij <b>Opublikuj</b>. Za pierwszym razem program zapyta o Twój podpis.', 'W komórce pojawi się <b>fioletowy róg</b>. Najedź myszą – zobaczysz cały wątek. Otwórz go ponownie i kliknij <b>Odpowiedz</b>, żeby dopisać odpowiedź (Ctrl+Enter też wysyła).', '<b>✔ Rozwiąż wątek</b> – róg robi się jasny (sprawa załatwiona). <b>Usuń wątek</b> – znika całość. Każdy krok cofa <b>Ctrl+Z</b>. ◀💬 / 💬▶ przechodzi po wątkach.', 'Formuły → <b>👁 Okno czujki</b> → zaznacz komórki → <b>+ Dodaj czujkę</b>. Okno w prawym dolnym rogu pokazuje ich wartości, też z innych zakładek. Klik w wiersz – przejście do komórki, ✕ – usunięcie.', 'Kliknij komórkę z formułą → Formuły → <b>ƒx Szacuj formułę</b> → <b>Szacuj ▶</b>. Program liczy krok po kroku, np. =SUMA(1;2)*2 → =3*2 → =6.', 'Zaznacz liczby w wierszu (np. 7 dni) → Wstawianie → <b>〰 Mini: liniowy</b> / <b>▮▯ Mini: kolumnowy</b> / <b>± Mini: zysk/strata</b> → potwierdź komórkę (domyślnie ta obok) → w komórce pojawi się mały wykres. Kilka wierszy naraz = wykres w każdym. <b>✕ Wyczyść mini</b> usuwa. Ctrl+Z cofa. Wykres jest tylko na ekranie – druk bez zmian.', 'Chcesz chronić arkusz, ale zostawić kilka komórek do wpisywania? Zaznacz je → Narzędzia główne → <b>Format ▾</b> → <b>🔒 Zablokuj komórkę</b> (zmieni się na 🔓). Potem Format → <b>Chroń arkusz…</b>. Do odblokowanych komórek można pisać, wklejać i cofać Ctrl+Z, reszta jest zablokowana. Zmiana blokady tylko przy wyłączonej ochronie.', 'Kliknij komórkę w kolumnie → Wstawianie → <b>▦ Fragmentator</b>. W okienku są wszystkie wartości kolumny: klik = pokaż tylko tę, Ctrl+klik (albo ☑ Wiele) = kilka naraz, <b>⨯ Filtr</b> = wszystko, ✕ = zamknij (filtr znika). Wpisy się nie zmieniają.', '<b>Ctrl+Q</b> (Szybka analiza) ma teraz więcej: paski danych, skala kolorów, ikony, wykres, mini wykres i fragmentator – jednym kliknięciem dla zaznaczenia.', 'Recenzja → <b>🔎 Inteligentne wyszukiwanie</b> – otwiera w nowej karcie Wikipedię z tekstem zaznaczonej komórki. Dane → <b>📄 Z tekstu/CSV</b> – wybierz plik .csv/.txt, zobacz podgląd i kliknij <b>Wstaw od zaznaczonej komórki</b> (Ctrl+Z cofa).', 'Widok → <b>Widoki niestandardowe…</b> → <b>Dodaj…</b> → wpisz nazwę. Program zapamięta zakładkę, komórkę, powiększenie i ukryte kolumny. Później wybierz widok i kliknij <b>Pokaż</b> (albo dwuklik). Wpisy w komórkach się nie zmieniają.', 'Komentarze nie trafiają do druku, PDF ani Excela – wydruk jest taki jak dotąd. Notatki (Shift+F2) działają po staremu.'] };
  const T78x = { g: 'Excel', t: 'Podwójne podkreślenie, x², x₂, Księgowe, lista ▾, autouzupełnianie, tabela', ic: '▦', kw: 'funkcje formuły pmt fv pv npv rata kredyt pierwiastek potęga mediana lewy prawy fragment tekstu wyszukaj pionowo vlookup rok miesiąc dzień kopiuj jako obraz obrazek zrzut png schowek paski danych skala kolorów ikony strzałki formatowanie warunkowe rysuj obramowanie wymaż siatka podwójne podkreślenie indeks górny dolny x2 potęga księgowe zł waluta przejdź do specjalnie puste formuły lista rozwijana strzałka poprawność danych autouzupełnianie podpowiedź formatuj jako tabelę styl tabeli pasy nagłówek',
    s: ['<b>Nowe w 10.78.</b> Zaznacz komórki. Na wstążce obok <b>U</b> są: <b>U̳</b> (podwójne podkreślenie), <b>x²</b> (indeks górny) i <b>x₂</b> (indeks dolny). Drugi klik wyłącza.', 'Format liczb: prawy przycisk → Format liczb → <b>Księgowe (zł)</b> – np. „1 234,50 zł”, zero jako „– zł”, ujemne w nawiasie.', 'Prawy przycisk → <b>Przejdź do – specjalnie…</b> – wybierz 1–5 (puste, z danymi, z formułą, z formatem, ostatnia komórka). Program zaznaczy te komórki.', 'Lista rozwijana: Dane → <b>Poprawność danych</b> → Lista. Przy komórce tej kolumny pojawi się <b>▾</b> – kliknij (albo Alt+↓) i wybierz wpis.', 'Dane → <b>Autouzupełnianie</b> (włącz). Pisząc w arkuszu, program dopisze wpis z tej samej kolumny, gdy pasuje tylko jeden. Enter przyjmuje, pisz dalej – zastępujesz.', 'Narzędzia główne → <b>Formatuj jako tabelę ▾</b> → wybierz kolor. 1. wiersz zaznaczenia = nagłówek, dalej pasy co drugi wiersz i obramowanie.', 'Zaznacz komórki z liczbami → Narzędzia główne → <b>▬ Paski / skale / ikony ▾</b> → paski danych, skala kolorów albo strzałki ▲►▼ / kropki. Widać to tylko na ekranie (druk, PDF i Excel bez zmian). Usuwasz: to samo menu → <b>Wyczyść reguły</b>.', 'Obramowanie ▾ → <b>Rysuj obramowanie</b> (albo Rysuj siatkę / Wymaż obramowanie) – teraz każde zaznaczenie myszą dostaje obramowanie. <b>Esc</b> kończy rysowanie.', 'Zaznacz komórki → Narzędzia główne → Schowek → <b>▾</b> obok ⧉ → <b>Kopiuj jako obraz</b>. Wklej (Ctrl+V) w mailu, Wordzie albo Paincie. Gdy przeglądarka nie pozwala – obrazek pobierze się jako „zaznaczenie.png”.', 'Formuły → <b>Więcej funkcji ▾</b> (albo Finansowe ▾, Statystyczne ▾, Wyszukiwania ▾) → kliknij funkcję. W komórce pojawi się np. <b>=PMT(</b> – dopisz liczby albo zaznacz komórki, rozdzielaj średnikiem, Enter. Przykład: =PMT(5%/12;60;10000) = rata miesięczna.', 'Każdą zmianę cofa <b>Ctrl+Z</b>. Wpisy w komórkach się nie zmieniają.'] };
  const T76x = { g: 'Excel', t: 'Wysokość wiersza, szerokość kolumny, ukryj i odkryj – jak w Excelu', ic: '↕', kw: 'wysokość wiersza szerokość kolumny ukryj odkryj dni dzień podwójna kreska numery wierszy nagłówki nagłówek kolumny prawy przycisk autodopasowanie format punkty znaki zwiększ zmniejsz',
    s: ['<b>Nowe w 10.77:</b> w Pracy ukryjesz też <b>kolumny z dniami</b> (np. minione dni) – zaznacz ich nagłówki, prawy przycisk → <b>Ukryj</b>. Ukryte kolumny pokazuje <b>podwójna zielona kreska</b> w nagłówku – zaznacz kolumny po obu stronach i wybierz <b>Odkryj</b>. Numery wierszy 1, 2, 3: <b>Widok → Numery wierszy</b>.', '<b>Cały wiersz:</b> kliknij kratkę w wierszu i naciśnij <b>Shift+Spacja</b> (kilka wierszy: przeciągnij myszką w dół albo Shift+↓). <b>Cała kolumna:</b> kliknij jej nagłówek (kilka: przeciągnij po nagłówkach albo Shift+klik).', 'Prawy przycisk na zaznaczeniu → <b>↕ Wysokość wiersza…</b> → wpisz liczbę w punktach (jak w Excelu: 15 = zwykła, 30 = dwa razy wyższy) → OK. Wszystkie zaznaczone wiersze dostają tę wysokość.', 'Prawy przycisk na <b>nagłówku kolumny</b> → <b>↔ Szerokość kolumny…</b> → liczba w znakach (jak w Excelu, np. 8,43) → OK. W Pracy kolumny z dniami mają jedną wspólną szerokość.', '<b>Ukryj</b> / <b>Odkryj</b> – w tym samym menu. Odkryj: zaznacz kolumny po obu stronach ukrytych (albo Ctrl+A) i wybierz Odkryj. Ukryte wiersze pokazuje podwójna linia.', 'Możesz też przeciągnąć krawędź nagłówka kolumny albo dolną krawędź kratki w pierwszej kolumnie – przy kilku zaznaczonych zmienią się wszystkie. Dwuklik na krawędzi = autodopasowanie.', 'Te same polecenia: wstążka <b>Narzędzia główne → Format</b>. Pomyłka? <b>Ctrl+Z</b>.'] };
  const T76m = { g: 'Sytuacja', t: 'Nowy miesiąc – Sytuacja i Liczniki same (31 → 1)', ic: '📅', kw: 'nowy miesiąc styczeń 31 1 przełom liczniki sytuacja nowy dzień nocka przenieś',
    s: ['Otwórz Sytuację ostatniego dnia miesiąca (np. <b>31.12</b>) i uzupełnij ją jak zwykle.', 'Kliknij <b>＋ Nowy dzień</b>.', 'Program sam zrobi Sytuację <b>01.01</b> (w styczniu, kopia 1:1) i zakładkę <b>LICZNIKI 31.12-01.01</b> – wpisz w niej stany na 6:00.', 'Liczniki, które już są, zostają nietknięte. <b>Ctrl+Z</b> cofa.'] };
  const T75w = { g: 'Praca', t: 'Kopiuj i wklej w Pracy – numery zostają przy swoich pociągach', ic: '📋', kw: 'kopiuj wklej ctrl+c ctrl+v filtr autofiltr pojazdy numery rozsypane obieg kolumna dzień wklejanie',
    s: ['Zaznacz kratki dnia (np. pojazdy na 25.12) i naciśnij <b>Ctrl+C</b> – może być włączony filtr (⏷ w nagłówku).', 'Wyłącz filtr albo zmień widok, kliknij pierwszą kratkę w kolumnie innego dnia (np. 26.12) i naciśnij <b>Ctrl+V</b>.', 'Każdy numer trafi do <b>tego samego pociągu</b>, z którego go skopiowałeś – nic nie przeskoczy do innego obiegu.', 'Chcesz przenieść obieg na inny obieg albo przesunąć o kilka wierszy? Skopiuj bez zmiany widoku i wklej – wkleja się po kolei, jak w Excelu.', 'Gdyby coś poszło nie tak: <b>Ctrl+Z</b> cofa całe wklejenie.'] };
  const T75p = { g: 'Sytuacja', t: 'Położenie z Pracy – skąd rusza pierwszy kurs', ic: '📍', kw: 'położenie lokalizacja nocuje nocleg pierwszy pociąg obieg praca sytuacja władysławowo hel wrzeszcz numer wyjazdowy',
    s: ['W Pracy wpisz jednostkę w obiegu na jutro (np. pierwszy kurs <b>9400</b> z Władysławowa).', 'W Sytuacji na „dziś/jutro” w kolumnie <b>Położenie</b> pojawi się stacja, z której rusza ten pierwszy kurs – tu WŁADYSŁAWOWO (tam jednostka nocuje). W kolumnie Praca – numer pociągu (z numerem wyjazdowym, gdy rusza z GP / Cisowej).', 'Gdy jutro nie ma planu – Położenie to koniec ostatniego kursu dziś.', 'Możesz wpisać Położenie ręcznie – Twój wpis zawsze wygrywa.'] };
  const T72b = { g: 'Sytuacja', t: 'Kratka „km” (pojazdy na km) – zawsze fioletowa', ic: '🟪', kw: 'km fioletowa kratka termin pk dzień kilometry ald 36wehb sa133 sa136 kolor',
    s: ['Pojazdy rozliczane na km (np. EN57ALd, 36WEhb) mają w kolumnie <b>Termin „PK” Dzień</b> fioletową kratkę z napisem „km”.', 'Wpisz liczbę km, np. <b>245</b> (albo „245 km”) i Enter – pokaże się „245 km”, kratka <b>zostaje fioletowa</b>.', 'Delete na pustej kratce „km” wyłącza „km” dla tego pojazdu od tego dnia (jak dotąd); wpis „km” włącza z powrotem.'] };
  const T71e = { g: 'Sytuacja', t: 'Nowy dzień – kopia 1:1, Praca dopiero po zmianie', ic: '📋', kw: 'nowy dzień kopia 1:1 identyczna sytuacja praca położenie pociąg somonino kopiuj do tab schowane wiersze',
    s: ['Otwórz dzień (np. 23/24) i kliknij <b>＋ Nowy dzień</b> – powstaje 24/25 <b>identyczny</b> jak 23/24 (wszystkie kolumny, też Praca i Położenie).', 'Gdy w Pracy zaplanujesz albo zmienisz jednostkę na ten dzień – jej pociąg i położenie z Pracy wejdą same, jak dotąd.', 'Wpis ręczny zawsze zostaje. Ctrl+Z cofa nowy dzień.', 'Gdy po wklejeniu do innego arkusza brakuje wierszy – tam są schowane wiersze; użyj <b>📋 Kopiuj do TAB</b>.'] };
  const T71d = { g: 'Sytuacja', t: 'Kilka spacji w Uwagach (odsunięcie tekstu)', ic: '␣', kw: 'spacja spacje kilka odstęp przesunąć backspace delete uwagi sytuacja pk zdemontowany',
    s: ['Kliknij komórkę w kolumnie <b>UWAGI</b> i naciśnij <b>F2</b> (albo kliknij dwa razy).', 'Ustaw kursor między słowami, np. między „PK” a „ZDEMONTOWANY”.', 'Naciśnij <b>spację</b> tyle razy, ile chcesz – każda spacja zostaje (od 10.71).', '<b>Backspace</b> usuwa znak przed kursorem, <b>Delete</b> – za kursorem.', 'Enter zatwierdza. Tak samo wychodzi na wydruku, w PDF i w Excelu.'],
    show: { view: 'grid', tab: 'y' } };
  const T71b = { g: 'Start', t: 'Nowa łatka – kiedy ją zobaczę', ic: '🔄', kw: 'nowa wersja łatka aktualizacja odśwież pasek powiadomienie kolega stara wersja',
    s: ['Program sprawdza nową łatkę <b>co minutę</b> (od 10.71) i zaraz po powrocie do okna.', 'Na dole pojawia się pasek <b>„🔄 Jest nowa wersja programu”</b> – kliknij <b>Odśwież teraz</b>. Dane zostają.', '„Później” – pasek wróci za 15 minut.', 'Podgląd (tylko oglądanie) odświeża się sam.', 'Kolega na starej wersji (przed 10.71) zobaczy pasek najpóźniej po 10 minutach – po odświeżeniu ma już szybkie sprawdzanie.'],
    show: { view: 'grid' } };
  const T62c = { g: 'Start', t: 'Program otworzył się jako „PODGLĄD – tylko do odczytu”', ic: '👁️', kw: 'podgląd tylko do odczytu brak wstążki formatowanie nie mogę pisać ikonka pulpit edycja',
    s: ['Od 10.62 komputer dyspozytora (edycja na żywo włączona) <b>zawsze</b> otwiera się w edycji – także z ikonki na pulpicie.', 'Jeśli na starej wersji widzisz „PODGLĄD – tylko do odczytu”: zamknij okno i wpisz w przeglądarce sam adres programu (bez „#podglad…” na końcu).', 'Twoje dane są bezpieczne – podgląd niczego nie zapisuje i niczego nie kasuje.'] };
  const T55 = { g: 'PK+PH', t: 'Licznik km od PK – jak włączyć i czytać', ic: '🔢', kw: 'licznik km od pk włącz ustawienia ewidencja kratka dziś 1700 czerwony',
    s: ['Otwórz <b>Ustawienia</b> i zaznacz <b>„Licznik km od PK”</b>.', 'Raz wczytaj plik ewidencji napraw: zakładka <b>EWIDENCJA NAPRAW</b> → <b>📥 Wczytaj plik ewidencji</b>.', 'W <b>PK+PH</b> w dzisiejszej kratce zobaczysz np. <b>340/1700</b> i <b>do 28/12/2026</b>.', 'Czerwone km = zostało ≤ 200 km. Czerwona data = ostatni dzień ważności lub po terminie.', 'Start (raz): PK+PH → <b>📝 Liczniki startowe</b> → wpisz km od PK na dziś rano przy jednostkach, które trzeba poprawić → <b>Zapisz</b>. Puste pole = bez zmian.', 'Wolne jednostki: PK+PH → <b>🅡 Rezerwy</b> – lista jednostek bez pociągu w Pracy dziś (gdzie stoją, km od PK, przegląd do). Esc zamyka.', 'W Pracy, w żółtym wierszu <b>„stan na koniec dnia”</b>, każda jednostka ma jedną linijkę, np. <b>1450: 340 → 820/1700 · do 28/12/2026</b> = km tego dnia → km od PK / limit · termin przeglądu. Czerwone = zostało ≤200 km albo termin minął.', 'Po P1 wpisz w kratce <b>P1</b> – licznik liczy od nowa. Wyłączenie w Ustawieniach = wszystko po staremu.'] };
  const T54 = { g: 'PK+PH', t: 'Uwagi w PK+PH – cykle przeglądów i własny wpis', ic: '📝', kw: 'uwagi cykle p1 p2 ph utk wpis delete pk+ph szerokość',
    s: ['Otwórz zakładkę <b>PK+PH</b> i przewiń w prawo do kolumny <b>Uwagi</b>.', 'Przy każdej jednostce widać jej cykle: <b>P1</b>, <b>P2</b>, <b>PH</b> (np. km / dni).', 'Chcesz własną uwagę? Kliknij komórkę i pisz – Enter zapisuje.', '<b>Delete</b> na tej komórce przywraca cykle. Pomyłka? <b>Ctrl+Z</b>.', 'Za wąsko? Złap myszą prawą krawędź nagłówka „Uwagi” (zrobi się niebieska) i przeciągnij.'] };
  const N50 = { g: 'Nowości', t: 'Łatka 10.53 / 10.52 / 10.50 – „Odśwież” za 1. kliknięciem, Sytuacja: wpis w dniu nie zmienia dni wcześniejszych, klawisze po kliknięciu przycisku, rozmiar fragmentu, kopiowanie i klawiatura wszędzie, Sytuacja 1:1, PH zostaje, czcionki, seria 15, MAN, PK+PH bez liczników', ic: '🆕', kw: 'kopiuj wklej ctrl+c ctrl+v klawiatura strzałki schowek tab arkusz pasek nocka dniówka czcionka rozmiar wpisz seria 15 man jazda manewr pk+ph licznik prognoza sytuacja ph pk p2 puc mycie praca hel 90402 zmiana planu położenie uwagi ukryte wiersze podwójna linia kreska ctrl 9',
    s: ['<b>10.53:</b> po nowej łatce przycisk <b>„Odśwież teraz”</b> działa za pierwszym kliknięciem – program najpierw pobiera nową wersję (pasek %), sprawdza ją i dopiero wtedy przeładowuje stronę.', '<b>10.53:</b> Sytuacja – wpis w danym dniu (np. „km” / kropki przy terminie PK, uwagi, położenie) działa od tego dnia <b>do przodu</b>. Dni wcześniejsze nigdy się nie zmieniają (np. zmiana w 21/22 nie rusza 20/21).', '<b>10.52:</b> po kliknięciu przycisku (np. zakładki na dole, paska, wstążki) od razu działają klawisze w tabeli: pisanie, Enter, Ctrl+Z, Ctrl+C/V, strzałki – jak w Excelu.', '<b>10.52:</b> wpisany rozmiar czcionki dla fragmentu tekstu (np. samo „PK” = 15) zostaje dokładnie taki, jak wpisany, a kursor wraca do komórki – można pisać dalej.', 'Gdy w Sytuacji jest <b>PH</b> (albo PK, P1–P5, PUC, MYCIE), a potem zmienisz plan w Pracy – np. pojazd zamiast zjazdu na Cisową jedzie na Hel i wraca 90402 – w kolumnie PRACA będzie <b>„90402 - PH”</b>, położenie <b>HEL</b>, a Uwagi zostają bez zmian.', 'Działa także, gdy PH było przepisane z poprzedniego dnia (wcześniej wtedy znikało).', '<b>Kopiowanie i klawiatura w każdej zakładce:</b> Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+Insert, Shift+Insert, strzałki, Delete, F2, Home/End działają także wtedy, gdy wcześniej kliknąłeś przycisk, zakładkę dnia albo tabela odświeżyła się „na żywo” – program sam wraca do tabeli.', '<b>Sytuacja → arkusz TAB:</b> kopiuje się dokładnie to, co widać w komórce (np. GDYNIA CIS., daty) – bez pustych miejsc.', '<b>Sytuacja na następny dzień 1:1:</b> NAPRAWA, położenie i Uwagi (z kolorami fragmentów, np. czarne „ROZŁADOWANE BATERIE”) przechodzą dokładnie tak samo.', '<b>Pasek u góry:</b> kafelki od roku do zegara w równych odstępach; Nocka/Dniówka zawsze z godzinami (19:00–7:00 / 7:00–19:00) i czasem do końca – PC, Android, iPhone.', '<b>Czcionki:</b> pełna lista czcionek jak w Excelu; rozmiar można <b>wpisać</b> (np. 15 + Enter). A+ / A− działają od pierwszego kliknięcia.', '<b>Seria taboru</b> w każdej Pracy (D, C, każdy miesiąc) – zawsze rozmiar 15 i identyczny wygląd.', '<b>„jazda manewr.”</b> – rodzaj pociągu zawsze <b>MAN</b> (przy wczytaniu i w istniejących danych).', '<b>PK+PH:</b> usunięte szare/niebieskie podpowiedzi i liczniki (Licznik dziś, Do P1, Km od PK, Prognoza) – widać tylko to, co wpiszecie. Wasze wpisy bez zmian.', '<b>10.51: bez zielonej podwójnej kreski</b> w miejscu ukrytych wierszy. Ukryte wiersze pokażesz: zaznacz wiersz nad i pod → <b>Ctrl+Shift+9</b> albo prawy przycisk → <b>Odkryj wszystkie wiersze</b>.'] };
  const N49 = { g: 'Nowości', t: 'Łatka 10.49 – rozmiar fragmentu tekstu i linia pod ostatnim wierszem grupy', ic: '🆕', kw: 'rozmiar czcionki pole a+ a- fragment pk zoom linia 2233 grupa hybrydowe sytuacja',
    s: ['<b>Rozmiar czcionki:</b> gdy w edycji (F2) zaznaczysz część tekstu, np. „PK”, i dasz A+ / A−, pole rozmiaru na wstążce od razu pokazuje nowy rozmiar tego fragmentu. Przy zoomie innym niż 100% (np. 85%) A+ zawsze powiększa.', '<b>Sytuacja i Liczniki:</b> ostatni wiersz grupy (np. EN57ALd 2233 przed „HYBRYDOWE ZESPOŁY TRAKCYJNE”) ma zawsze dolną linię na całej szerokości.'] };
  const N48 = { g: 'Nowości', t: 'Łatka 10.48 – Sytuacja: PUC4 zawsze jasnoniebieski, P2 zawsze bordo', ic: '🆕', kw: 'puc4 mycie p2 kolor niebieski bordo sytuacja kolumna',
    s: ['Kolumna <b>„Mycie PUC4”</b> w Sytuacji taborowej – każda data <b>zawsze jasnoniebieska</b>, w każdym dniu.', 'Kolumna <b>„P2”</b> – jak dotąd <b>zawsze bordowa</b>.', 'Działa na ekranie, w wydruku, PDF i Excelu – także po wklejeniu, skopiowaniu dnia, wczytaniu z Excela czy zmianie koloru czcionki. Wpisane dane się nie zmieniają.'] };
  const N47 = { g: 'Nowości', t: 'Łatka 10.47 – szybsze wejście do Pracy i szybszy Excel', ic: '🆕', kw: 'excel szybciej zapis praca przełączanie zakładek szerokość kolumn',
    s: ['<b>Praca D/C otwiera się szybciej</b> – program pamięta dopasowane szerokości kolumn, więc tabela rysuje się raz, a nie dwa razy.', '<b>„Zapisz do Excela” szybszy</b> o kolejne ok. 1,5–3 s (gdy Prace były już otwarte). Plik i wygląd dokładnie takie same jak wcześniej.'] };
  const N46 = { g: 'Nowości', t: 'Łatka 10.46 – telefon i tablet wyglądają 1:1 jak laptop', ic: '🆕', kw: 'telefon iphone android tablet ipad wygląd 1:1 laptop przybliżanie palcami pomniejszone',
    s: ['<b>Telefon i tablet = laptop 1:1</b> – ten sam układ, to samo menu i wszystkie kolumny, tylko pomniejszone do ekranu.', 'Przybliżasz i oddalasz <b>dwoma palcami</b> (jak zdjęcie). Na laptopie i PC nic się nie zmienia.'] };
  const N45 = { g: 'Nowości', t: 'Łatka 10.45 – szybszy zapis do Excela', ic: '🆕', kw: 'excel szybciej zapis zapisz do excela czas kartki',
    s: ['<b>Szybszy „Zapisz do Excela”</b> – o ok. 1,5–2 sekundy krócej. Plik jest dokładnie taki sam jak wcześniej (sprawdzone znak po znaku).'] };
  const N44 = { g: 'Nowości', t: 'Łatka 10.44 – wszystkie zmiany', ic: '🆕', kw: 'hala rzut od lewej wyrównanie ramka nocka dniówka do końca ekran tytułowy wyśrodkowany ewidencja napraw mistrzowie wagony 120A rowerowe grupy linie pasek obieg miesiąc utwórz rozkład obiegi koniec 13 14 dyżur zmiana dniówka nocka 7:01 19:01 czas letni zimowy zegar komunikat dymek czcionka delete backspace sytuacja położenie kropki szare excel szybciej chojnice bydgoszcz poza gdynią kreski czerwony przenoszenie dni linie obramowanie uwagi paliwo kolory nagłówki taśmy odbarwianie przyjazd opóźnienie kwadracik uchwyt',
    s: ['<b>Bez dymków o edycji</b> – nie ma już komunikatów „Wyczyszczono…”, „Wklejono…”, „(Ctrl+Z cofa)” itp. Zostają ostrzeżenia, błędy i zapis plików. Ctrl+Z działa jak zawsze.',
      '<b>Równe czcionki</b> – ręczny rozmiar (np. 16) jest w tej samej skali co reszta komórek; wpis nie powiększa czcionki.',
      '<b>Delete / Backspace</b> czyści każdą komórkę w każdej zakładce (też w Sytuacji). Ctrl+Z przywraca ją 1:1.',
      '<b>Sytuacja – położenie</b> przy częściowo wypełnionej Pracy jest liczone poprawnie (np. Cisowa zostaje Cisową).',
      '<b>Szare kropki „……”</b> w Sytuacji przyjmują formatowanie (kolor, pogrubienie) jak zwykły tekst.',
      '<b>Excel</b> zapisuje się szybciej (bez zbędnego przerysowania), wynik ten sam.',
      '<b>PK+PH – pojazd poza Gdynią</b> (Chojnice, Bydgoszcz, każda wpisana miejscowość, np. TORUŃ – dopisze się sama): cały wiersz czerwony i zawsze <b>4 kreski „—”</b>: Licznik, Do P1, Km od PK, Prognoza. Każdy tabor: spalinowy, hybrydowy, elektryczny.',
      '<b>Sytuacja – zmiana przechodzi dalej</b>: poprawka w dniu D (np. dopisany tor) sama trafia do skopiowanych dni D+1, D+2… – w każdej zakładce, wierszu i komórce. Także gdy Położenie było puste (domyślnie „GDYNIA CIS.”) – wpis w D przechodzi dalej. Ctrl+Z cofa wszystko naraz.',
      '<b>Bez czarnych linii</b> przy Uwagach przejścia (PALIWO, „W (6) 1xSA”) i linia rozdzielająca części obiegu nie przechodzi przez Uwagi – w każdej Pracy. Własne obramowanie dalej możesz dodać.',
      '<b>Kolory</b>: PALIWO – wiersze białe; nagłówki PALIWO, PK+PH, Oznaczenia SA, Parametry taboru – ciemnoszare jak w Pracy; Taśmy – Lp na czarno.',
      '<b>Odbarwianie po przyjeździe</b>: kolorowa komórka dnia w Pracy (np. żółte „1367”) sama robi się biała, gdy pociąg dojedzie do stacji końcowej (czas polski + opóźnienie, jak na mapie 3D). Kolor nie jest kasowany; kolor nadany po przyjeździe zostaje.',
      '<b>SA133-004 i SA133-005</b>: P1 co 10 dni (tylko dni), P2 co 30 000 km ±10% albo co równe 3 miesiące – co pierwsze (P2 19.01 → do 19.04). Widać w PK+PH → LEGENDA i CYKLE.',
      '<b>Bez niebieskiego kwadracika</b> w rogu zaznaczenia – usunięty w całym programie. Wypełnianie: Ctrl+D (w dół), Ctrl+R (w prawo) albo menu prawego przycisku.',
      '<b>PK+PH – powrót do Gdyni</b>: gdy zmienisz lokalizację pojazdu z powrotem na Gdynię, wiersz od razu robi się zielony, a 4 kreski znikają (wracają licznik, Do P1, Km od PK, prognoza).',
      '<b>PK+PH – czarne linie między grupami</b> przez cały wiersz (z kalendarzem): autobusy SA | wagony rowerowe 120A | hybrydy 36WEhb | EZT. Odkreślone (minione) dni – jasnozielone jak Twoje formatowanie (#e2efda).',
      '<b>Wagony rowerowe 120A</b>: w Gdyni (PK+PH) – są w Sytuacji taborowej; w Chojnicach / innej miejscowości – znikają z Sytuacji. Nigdy nie ma ich w Licznikach (wagony nie mają liczników).',
      '<b>EWIDENCJA NAPRAW</b> (nowa zakładka na dole): przycisk <b>📥 Wczytaj plik mistrzów</b> – plik roczny (karty STYCZEŃ…GRUDZIEŃ) wczytuje się 1:1, każdy miesiąc osobno; miesiąc wybierasz z listy obok przycisku. Ctrl+Z cofa wczytanie.',
      '<b>Praca – pasek między obiegami</b> idzie równo od kolumny OBIEG do końca kalendarza (bez czarnej kreski nad paskiem) i jest też za ostatnim obiegiem. Wiersze kalendarza zawsze równo z lewą stroną – w każdej Pracy D/C, każdym miesiącu i roku.',
      '<b>Sytuacja na przełomie miesiąca</b>: sytuacja z ostatniego dnia na 1. dzień (np. 31/01, 30/01, 28/01 lub 29/01 w lutym) jest w <b>nowym miesiącu</b> – tak jak Liczniki. „＋ Nowy dzień” z 30/31 robi 31/01 i od razu otwiera nowy miesiąc.',
      '<b>Nowy miesiąc</b>: automatycznie 5 dni przed końcem miesiąca albo ręcznie: rok u góry → miesiąc z napisem <b>＋ utwórz</b> – wynik ten sam (wszystkie zakładki: Praca D i C, PALIWO, PK+PH, Sytuacja, Liczniki…). Ctrl+Z cofa.',
      '<b>Koniec rozkładu obiegów w środku miesiąca</b> (np. plik do 13.03): Praca ma kursy do 13.03, a nad tabelą czerwony pasek „Obiegi tylko do 13.03 – od 14.03 brak nowych obiegów” z przyciskiem <b>📥 Wczytaj nowe obiegi</b>. Po wczytaniu nowego pliku (np. od 14.03) program sam uzupełnia Pracę od 14.03 i dalsze miesiące; Twoje wpisy zostają.',
      '<b>Zmiana dyżuru</b> (czas polski, także przy zmianie czasu letni/zimowy): dniówka 7–19, nocka 19–7. O <b>7:01</b> i <b>19:01</b> program sam pyta „kto teraz dyżuruje na trakcji?” – kliknij swoje nazwisko (albo wpisz) i OK. W jednej zmianie pyta tylko raz; nie przerywa wpisywania.',
      '<b>Zegary i godziny</b> w całym programie – zawsze czas polski (24 h, z letnim/zimowym), niezależnie od ustawień komputera.',
      '<b>Ramka zmiany na czerwonym pasku</b> (w wolnym miejscu między miesiącem a „na żywo”): <b>🌙 Nocka 18/19.12 · 19:00–7:00 · do końca 1:05:48</b> albo <b>☀ Dniówka 19.12 · 7:00–19:00 · do końca …</b> – odlicza co do sekundy, czas polski z letnim/zimowym. Kliknięcie = zmiana dyżurnego. Reszta paska bez zmian; na wąskim ekranie krótszy napis albo ramka schowana.',
      '<b>Sytuacja – I, II i III RZUT – HALA</b>: wpisy (np. „SA136-016 - PH”) stoją <b>od lewej</b>, zaraz za numerem 1, 2, 3 – tak samo w programie, na wydruku, w PDF i w Excelu. Tytuł „RZUT – HALA” zostaje na środku.',
      '<b>Ctrl+Z w Sytuacji cofa dokładnie</b>: po Delete na polu „km” / „……” wraca „km” / „……”; zmiana przeniesiona na kolejne dni (D+1…) cofa się na wszystkich dniach razem z położeniem w PK+PH; samo cofanie niczego już nie przenosi dalej.',
      '<b>Ekran tytułowy</b> – cały środek (herb … „Co nowego w łatce”) wyśrodkowany także w pionie, na każdym ekranie (PC, laptop, telefon, tablet).'] };
  const T44 = [
    { g: 'Szukanie i sprawdzanie', t: 'Zmiana dyżuru (7:01 i 19:01) i ramka Nocka/Dniówka', ic: '🔄', kw: 'zmiana dyżuru nocka dniówka 7:01 19:01 kto dyżuruje ramka do końca czas polski',
      s: ['Dniówka trwa 7:00–19:00, nocka 19:00–7:00 (czas polski, także w noc zmiany czasu).', 'Na czerwonym pasku ramka pokazuje bieżącą zmianę i ile zostało do jej końca (co do sekundy).', 'O <b>7:01</b> i <b>19:01</b> pojawia się okienko „kto teraz dyżuruje na trakcji?” – kliknij swoje nazwisko (albo wpisz) i <b>OK</b>.', 'Zmienić dyżurnego możesz zawsze: kliknij ramkę albo nazwisko na pasku.'] },
    { g: 'Szukanie i sprawdzanie', t: 'Nowy miesiąc i koniec rozkładu obiegów', ic: '🗓️', kw: 'nowy miesiąc utwórz rok automatycznie 5 dni rozkład koniec obiegi brak wczytaj',
      s: ['Nowy miesiąc tworzy się sam 5 dni przed końcem bieżącego.', 'Ręcznie: kliknij rok u góry → miesiąc z napisem <b>＋ utwórz</b> (wynik ten sam). Ctrl+Z cofa.', 'Gdy rozkład obiegów kończy się w środku miesiąca, nad Pracą jest czerwony pasek „brak nowych obiegów od …”.', 'Kliknij <b>📥 Wczytaj nowe obiegi</b> i wybierz nowy plik – Praca uzupełni się sama od tego dnia.'] },
    { g: 'Szukanie i sprawdzanie', t: 'EWIDENCJA NAPRAW – plik mistrzów', ic: '🛠️', kw: 'ewidencja napraw mistrzowie plik wczytaj roczny miesiąc',
      s: ['Na dole kliknij zakładkę <b>EWIDENCJA NAPRAW</b>.', 'Kliknij <b>📥 Wczytaj plik mistrzów</b> i wybierz plik roczny.', 'Miesiąc wybierasz z listy obok przycisku – wszystko 1:1 jak w pliku.', 'Ctrl+Z cofa wczytanie.'] },
    { g: 'Szukanie i sprawdzanie', t: 'Sytuacja – RZUT HALA, wydruk, PDF i Excel', ic: '🖨️', kw: 'sytuacja rzut hala od lewej wydruk pdf excel drukuj',
      s: ['W Sytuacji w wierszach <b>I / II / III RZUT – HALA</b> wpisz np. „SA136-016 - PH”.', 'Wpis stoi <b>od lewej</b>, zaraz za numerem 1, 2, 3; tytuł „RZUT – HALA” zostaje na środku.', 'Tak samo wychodzi na wydruku z programu, w <b>PDF</b> i w <b>Excelu</b>.', 'Zmiana w Sytuacji przechodzi też do skopiowanych dalszych dni (D+1…).', 'Dużo pojazdów (cała Gdynia z wagonami)? Wydruk sam przechodzi na <b>2 kartki A4</b> – wiersze i czcionki jak zwykle; 1. kartka zapełniona do końca, reszta na 2. (od 10.70).', 'Grupa <b>zwinięta</b> (▸, np. WAGONY ROWEROWE poza sezonem) nie wychodzi na wydruku, w PDF ani na kartce Excela. Rozwiń ją (▾), gdy wagony są w Gdyni – wtedy się drukuje.'] },
    { g: 'Szukanie i sprawdzanie', t: 'PK+PH – pojazd poza Gdynią', ic: '🚆', kw: 'pk+ph poza gdynią czerwony kreski licznik prognoza zielony powrót',
      s: ['Gdy pojazd stoi poza Gdynią (np. Bydgoszcz, Toruń), wiersz w PK+PH jest <b>czerwony</b>, a Licznik, Do P1, Km od PK i Prognoza mają kreski „—”.', 'Po powrocie do Gdyni wiersz robi się <b>zielony</b>, kreski znikają.', 'Wagony 120A są jasnozielone; czarne linie dzielą grupy.'] },
    { g: 'Szukanie i sprawdzanie', t: 'Czyszczenie komórek (Delete / Backspace)', ic: '⌫', kw: 'delete backspace czyść komórka usuń wpis ctrl+z',
      s: ['Zaznacz komórkę (albo kilka) w dowolnej zakładce.', 'Naciśnij <b>Delete</b> albo <b>Backspace</b> – wpis znika.', 'Pomyłka? <b>Ctrl+Z</b> przywraca.'] }];
  const put44 = () => { const j = TUT.indexOf(N44); if (j >= 0) TUT.splice(j, 1); const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\./.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N44); { const j5 = TUT.indexOf(N45); if (j5 >= 0) TUT.splice(j5, 1); TUT.splice(TUT.indexOf(N44), 0, N45); } { const j6 = TUT.indexOf(N46); if (j6 >= 0) TUT.splice(j6, 1); TUT.splice(TUT.indexOf(N45), 0, N46); } { const j7 = TUT.indexOf(N47); if (j7 >= 0) TUT.splice(j7, 1); TUT.splice(TUT.indexOf(N46), 0, N47); } { const j8 = TUT.indexOf(N48); if (j8 >= 0) TUT.splice(j8, 1); TUT.splice(TUT.indexOf(N47), 0, N48); } { const j9 = TUT.indexOf(N49); if (j9 >= 0) TUT.splice(j9, 1); TUT.splice(TUT.indexOf(N48), 0, N49); } { const j0 = TUT.indexOf(N50); if (j0 >= 0) TUT.splice(j0, 1); TUT.splice(TUT.indexOf(N49), 0, N50); { const j54 = TUT.indexOf(N54); if (j54 >= 0) TUT.splice(j54, 1); TUT.splice(TUT.indexOf(N50), 0, N54); } { const j55 = TUT.indexOf(N55); if (j55 >= 0) TUT.splice(j55, 1); TUT.splice(TUT.indexOf(N54), 0, N55); } if (TUT.indexOf(T55) < 0) TUT.splice(TUT.indexOf(T54) + 1, 0, T55); for (const t62 of [T62d, T71, T71b, T71c, T72a, T72b, T72c, T73a, T74a, T74b, T74c, T86p, T86z, T85s, T85g, T84z, T84p, T84k, T83p, T83s, T82f, T82u, T82c, T82s, T82y, T81x, T81r, T80w, T80d, T80c, T80x, T79x, T78x, T76x, T76m, T75w, T75p, T74d, T74e, T74f, T71e, T71d, T62c, T62b, T62, T63]) if (TUT.indexOf(t62) < 0) TUT.splice(TUT.indexOf(T54) + 1, 0, t62); /* 10.62 */ if (TUT.indexOf(T54) < 0) { const k = TUT.findIndex(t => t.g === 'PK+PH'); TUT.splice(k < 0 ? TUT.length : k, 0, T54); } { const K = { g: 'Praca', t: 'Kopiuj i wklej klawiaturą (każda zakładka)', ic: '⌨️', kw: 'kopiuj wklej ctrl+c ctrl+v ctrl+x insert schowek klawiatura strzałki arkusz tab google', s: ['Zaznacz komórki myszą (przeciągnij) albo Shift+strzałki.', 'Naciśnij <b>Ctrl+C</b> (kopiuj) lub <b>Ctrl+X</b> (wytnij).', 'Kliknij komórkę docelową – także w innym programie, np. arkusz TAB – i naciśnij <b>Ctrl+V</b>.', 'Działa w każdej zakładce: Praca, Sytuacja, PK+PH, PALIWO, Liczniki, Parametry, Oznaczenia. Z Sytuacji kopiuje się to, co widać w komórkach.', 'Po kliknięciu dowolnego przycisku klawisze dalej działają w tabeli – nie trzeba klikać komórki drugi raz.', 'Nowa łatka: na dole pojawi się pasek – kliknij raz <b>„Odśwież teraz”</b>; program sam pobierze i wczyta nową wersję.', 'Sytuacja: to, co wpiszesz w dniu jutrzejszym, przechodzi na kolejne dni, ale nigdy nie zmienia dni wcześniejszych.'] }; if (!TUT.some(t => t.t === K.t)) TUT.push(K); } }
    for (const T of T44.slice().reverse()) if (TUT.indexOf(T) < 0) { const k = TUT.findIndex(t => t.g === 'Szukanie i sprawdzanie'); TUT.splice(k < 0 ? TUT.length : k + 1, 0, T); } };
  try { put44(); tutOpen = (o => function (st) { try { if (typeof st !== 'number') put44(); } catch (e) { } return o.apply(this, arguments); })(tutOpen);
    if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put44(); } catch (e) { } }; } } catch (e) { console.warn('agZ N44', e); }
})();

/* ===== 10.44 – Sytuacja: Delete / Backspace w Położeniu NAPRAWDĘ czyści (zasada użytkownika 19.12.2026 – zastępuje 10.38 „puste po Delete = GDYNIA CIS.”).
   Pole wyczyszczone przez dyspozytora zostaje puste; „GDYNIA CIS.” pojawia się tylko w polu, którego nikt nie czyścił. Nowy plan z Pracy nadal wygrywa (sytuGet0). ===== */
const AGZ_SYA0 = sytuAuto; /* plan z Pracy bez poprawki 10.44 – do porównania z planem z chwili czyszczenia */
sytuGet = (o => function (day, r, k) {
  try { if (k === 'pol' && r && !r.lbl && !r.hala && syIsClr(day, r, 'pol')) { const ob = syObj(day, r) || {};
      if (ob._ca && 'pol' in ob._ca && !(ob._cw && 'pol' in ob._cw && ob._cw.pol !== syWorkSig(r.id, day))) { const a0 = AGZ_SYA0(day, r.id); if (String((a0 && a0.pol) || '') === String(ob._ca.pol || '')) return ''; }
      return sytuGet0(day, r, k); } } catch (e) { }
  return o.apply(this, arguments);
})(sytuGet);

/* ===== 10.44 – szara podpowiedź przyjmuje formatowanie komórki (kolor, pogrubienie, rozmiar, kursywa) – np. „……” na czarno. Każda zakładka. ===== */
(() => { const st = document.createElement('style');
  st.textContent = `.grid.ss tr.pkr.syr td.fmtc .syhint,.grid td.fmtc .syhint{color:inherit!important;opacity:1!important}.grid.ss tr.pkr.syr td.fmtb .syhint,.grid td.fmtb .syhint{font-weight:inherit!important}.grid.ss tr.pkr.syr td.fmti .syhint{font-style:inherit!important}.grid.ss tr.pkr.syr td.fmtfs .syhint{font-size:inherit!important}.grid.ss tr.pkr.syr td.fmtff .syhint{font-family:inherit!important}td.fmtc .hint{color:inherit!important;opacity:1!important}td.fmtb .hint{font-weight:inherit!important}td.fmtfs .hint{font-size:inherit!important}td.fmti .hint{font-style:inherit!important}td.fmtff .hint{font-family:inherit!important}`;
  document.head.appendChild(st); })();

/* ZASADA GŁÓWNA UŻYTKOWNIKA (19.12.2026, priorytet nr 1): każda poprawka – test na kopii danych, multum powtórzeń; wynik musi być 100%.
   Błąd → poprawka → cały test od nowa, aż 100%. Dopiero wtedy dalej / wydanie. */
/* ===== 10.44 – BEZBŁĘDNY MECHANIZM: Sytuacja d/d+1 – położenie na noc, gdy Praca dnia d jest wpisana tylko do połowy dnia.
   Przykład (19.12.2026): 1380 wpisany w PKM 2 do 16:15 (Osowa), dalsze kursy obiegu jeszcze puste → nie wiadomo, gdzie nocuje.
   Zasada: ostatni wpisany kurs pojazdu NIE jest noclegiem, gdy w tym samym obiegu tego dnia są później kursy z PUSTĄ komórką, a pojazd:
     – skończył na zwykłej stacji (Osowa, Wrzeszcz…), albo
     – zjechał do GP/Cisowej bez dopisku postoju (np. „85+87-ROZŁĄCZ.”), a obieg dalej wyjeżdża z GP/Cisowej.
   Wtedy położenie = koniec obiegu tego dnia (np. Kartuzy); gdy koniec niejednoznaczny (zjazd do GP albo Cisowej) → położenie z poprzedniej sytuacji („dalej” tam, gdzie był).
   Zjazd z dopiskiem postoju (PK, P1–P5, PH, NAPRAWA, MYCIE, PUC, ODSTAW…) – pojazd stoi tam (np. „23-PK” → Cisowa). Wpis ręczny położenia zawsze wygrywa. ===== */
let _agzSyC = new Map(), _agzSyU = null, _agzSyDepth = 0;
const AGZ_STAY = /\b(PK|P[1-5]|PH|NAPR|NAPRAWA|MYCIE|MYJNIA|PUC\d?|ODSTAW|POSTÓJ|POSTOJ|WYŁ|WYL|USTERK|AWARIA|REZERWA)/i;
function agzObEnd(p, ob, d) {
  const R = ob.rows.filter(r => !r.strike && runsOn(r, d)).slice().sort((a, b) => syMin(a.odj) - syMin(b.odj)); if (!R.length) return '';
  let i = R.length; while (i > 0 && /^P/i.test(R[i - 1].rodz || '')) i--;
  const tail = R.slice(i).filter(r => !/^X$/i.test(String(getCell(p, r.uid, d) || '').trim()));
  if (!tail.length) return R[i - 1] ? R[i - 1].do : '';
  const ds = new Set(tail.map(r => stDep(r.do) || norm(r.do))); return ds.size === 1 ? tail[tail.length - 1].do : '';
}
function agzSyOpen(day, id) { /* {open:true, end:'…'} gdy ostatni wpisany kurs nie mówi, gdzie pojazd nocuje */
  const U = fleetUsage(); const o = (U.get(id) || {})[day]; const L = ((o || {}).rows || []).filter(x => x.r && !x.r.strike); if (!L.length) return null;
  const last = L.slice().sort((a, b) => syMin(a.r.odj) - syMin(b.r.odj)).pop(); const { p, ob, r, v } = last; const t0 = syMin(r.odj);
  const cv = x => String(getCell(p, x.uid, day) || '').trim();
  const later = ob.rows.filter(x => x !== r && !x.strike && runsOn(x, day) && syMin(x.odj) > t0 && !/^X$/i.test(cv(x))).sort((a, b) => syMin(a.odj) - syMin(b.odj)); if (!later.length) return null; /* „X” = tym kursem nie jedzie – pomijamy */
  if (cv(later[0])) return null; /* następny kurs obiegu już wpisany (inny pojazd / X) – ostatni kurs = nocleg */
  const res = { open: true, end: '', ob: ob.id, at: r.do, t: r.odj };
  if (/NA\s*POC/i.test(String(v || ''))) return res; /* „NA POC. 96710” – jedzie dalej innym pociągiem, którego jeszcze nie ma w Pracy: nie wiadomo, gdzie nocuje */
  if (stDep(r.do)) { /* zjazd do GP / Cisowej: zostaje tam (podmiana, PK…), chyba że rozłączenie / łączenie składu – wtedy jedzie dalej obiegiem */
    if (!/[-–]\s*(ROZ)?[ŁL][AĄ]CZ/i.test(String(v || ''))) return null; res.end = agzObEnd(p, ob, day); return res; }
  /* stoi na zwykłej stacji: najpierw zjazd z tej stacji do bazy (podmiana) → baza; inaczej jedzie dalej obiegiem → koniec obiegu */
  const here = norm(r.do); const zj = []; for (const x of later) { if (/^P/i.test(x.rodz || '') && norm(x.od) === here && stDep(x.do)) { zj.push(x); continue; } break; }
  if (zj.length) { const ds = new Set(zj.map(x => stDep(x.do))); res.end = ds.size === 1 ? zj[0].do : ''; res.zj = 1; return res; }
  res.end = agzObEnd(p, ob, day); return res;
}
sytuAuto = (o => function (day, id) {
  const res = o.apply(this, arguments); if (!res || !res.pol) return res;
  try {
    const U = fleetUsage(); if (U !== _agzSyU) { _agzSyU = U; _agzSyC = new Map(); }
    const k = day + '|' + id; let x; if (_agzSyC.has(k)) x = _agzSyC.get(k); else { x = agzSyOpen(day, id); _agzSyC.set(k, x); }
    if (!x || res.pol !== sytuSt(x.at)) return res; /* położenie nie z ostatniego kursu dnia d (np. wyjazd z GP na d+1) – bez zmian */
    let pol = x.end ? sytuSt(x.end) : '', why;
    if (pol) why = `${plDate(day)}: Praca wpisana do ${x.t} (${sytuSt(x.at)}), dalsze kursy obiegu ${x.ob} puste – położenie = ${x.zj ? 'zjazd do' : 'koniec obiegu'} ${pol}`;
    else { if (_agzSyDepth < 3) { _agzSyDepth++; try { const pd = addDays(day, -1); const f = (S.fleet || []).find(q => q.id === id); pol = String(sytuGet(pd, { id, f }, 'pol') || ''); if (!stDep(pol)) pol = ''; } catch (e) { pol = ''; } finally { _agzSyDepth--; } }
      why = `${plDate(day)}: Praca wpisana do ${x.t} (${sytuSt(x.at)}), dalsze kursy obiegu ${x.ob} puste, nocleg GP albo Cisowa – ${pol ? 'położenie z poprzedniej sytuacji (' + pol + ')' : 'wpisz położenie'}`; }
    return { ...res, pol, src: [...(res.src || []), why] };
  } catch (e) { return res; }
})(sytuAuto);
sytuSet = (o => function () { _agzSyC = new Map(); return o.apply(this, arguments); })(sytuSet);
syClr = (o => function () { _agzSyC = new Map(); return o.apply(this, arguments); })(syClr);

/* ===== 10.44 – „85-PK+88”: dopisek przy pierwszym pojeździe nie ucina kolejnych pojazdów składu (88 też jedzie, np. zjazd na PK obu).
   Tylko dopisek ze słów (PK, NA PK, ROZŁĄCZ., ŁĄCZENIE…) przed „+liczba”; „69-NA POC. 90305” bez zmian (to numer pociągu, nie pojazd). ===== */
vehTokens_ = (o => function (v) {
  try { if (v && /-/.test(String(v)) && /\+/.test(String(v))) { const s = String(v).toUpperCase().replace(/\s*-\s*[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ.\s]*?(?=\s*\+\s*(?:(?:SA|SN|EN)\d{2,3}[A-Z]{0,3}-)?\d{1,4}[A-Z]?\b)/g, ''); if (s !== String(v).toUpperCase()) return o.call(this, s); } } catch (e) { }
  return o.apply(this, arguments);
})(vehTokens_);
try { _vtC.clear(); } catch (e) { }

/* ==== 10.44 NIEZAWODNY MECHANIZM „ODBARWIANIE PO PRZYJEŹDZIE” (19.12.2026, na życzenie dyspozytora) ====
   Komórka dnia w Pracy (np. „1367” na żółto – dowolny kolor tła) robi się biała SAMA, gdy pociąg z tego wiersza dojedzie do stacji końcowej:
   godzina przyjazdu (PRZYJ.) wg czasu polskiego + opóźnienie (to samo co na mapie 3D: wpisane opóźnienia, przeniesione na kolejne pociągi obiegu).
   Każdy pociąg (ROJ, PWJ, PWM, MAN…), EZT i SA, Praca D i C, każdy miesiąc i rok – także przyszłe Prace.
   Zapisany kolor NIE jest kasowany (dane dyspozytora zostają) – tylko wyświetlany na biało; kolor nadany PO przyjeździe zostaje (dyspozytor zdecydował).
   Pociąg, który w tym dniu nie kursuje (X), zostaje z kolorem.
   SŁOWNIK (od dyspozytora): ROJ – pociąg elektryczny (trakcja elektryczna, pantograf); ROM – spalinowy; PWJ / PWM – próżny (jazda bez pasażerów)
   elektryczny / spalinowy (np. zjazd do Cisowej / GP); MAN – jazda manewrowa; „ROM/ROJ” (albo ROJ/ROM) – pociąg na pół: hybryda 36WEhb
   jedzie część trasy na pantografie (sieć jest), część na dwóch silnikach spalinowych (bez sieci), np. Gdynia Gł.–Reda na pantografie,
   Reda–Hel na dieslu; PKM: Wrzeszcz–Kiełpinek na pantografie, Kiełpinek–Kartuzy / Somonino (bajpas kartuski albo linia 201) na dieslu i z powrotem.
   Odbarwianie dotyczy KAŻDEGO z nich – liczy się tylko wiersz obiegu i jego przyjazd. */
const ODB = { off: new Map(), sch: new Map(), schK: '' };
function odbWawMs(d, min) { /* data + minuty od północy (czas polski) → ms UTC */
  const [y, m, dd] = d.split('-').map(Number); const g = Date.UTC(y, m - 1, dd) + min * 60000;
  const off = ms => { const k = Math.floor(ms / 36e5); if (ODB.off.has(k)) return ODB.off.get(k); const P = {}; for (const x of new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Warsaw', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ms))) P[x.type] = x.value;
    const v = (Date.UTC(+P.year, +P.month - 1, +P.day, +P.hour, +P.minute) - Math.floor(ms / 60000) * 60000) / 60000; ODB.off.set(k, v); return v; };
  let t = g - off(g) * 60000; t = g - off(t) * 60000; return t; }
function odbSched(pid, d) { const p = (S.prace || []).find(x => x.id === pid); if (!p) return null;
  const gk = JSON.stringify(S.delays || {}) + '|' + (S.settings && S.settings.minTurn) + '|' + (S._t || 0) + '|' + (MECH._rev || 0); if (gk !== ODB.schK) { ODB.schK = gk; ODB.sch.clear(); }
  const k = pid + '|' + d; if (ODB.sch.has(k)) return ODB.sch.get(k); let E = null; try { E = effSchedule(p, d); E = new Map(E); } catch (e) { E = null; } ODB.sch.set(k, E); return E; }
function odbArrMs(pid, uid, d) { const E = odbSched(pid, d); const e = E && E.get(uid); if (!e || !isFinite(e.arr)) return null; return odbWawMs(d, e.arr); }
function odbNow() { return typeof window !== 'undefined' && typeof window.ODB_NOW === 'number' ? window.ODB_NOW : Date.now(); }
function odbF(key, f) { try { if (!f || !f.bg) return f; const m = /^g\|([^|]+)\|([^|]+)\|d:(\d{4}-\d\d-\d\d)$/.exec(String(key || '')); if (!m) return f;
    const a = odbArrMs(m[1], m[2], m[3]); if (a == null || odbNow() < a || (f.bgT && f.bgT >= a)) return f; const g = { ...f }; delete g.bg; delete g.bgT; return g; } catch (e) { return f; } }
fmtEff = (o => function (key, f) { return o.call(this, key, odbF(key, f)); })(fmtEff);
fmtPut = (o => function (keys, arr) { try { const st = fmtStore(); (arr || []).forEach((n, i) => { if (n && n.bg && !(st[keys[i]] && st[keys[i]].bg === n.bg && st[keys[i]].bgT)) { if (!(st[keys[i]] && st[keys[i]].bg === n.bg)) arr[i] = { ...n, bgT: Date.now() }; } }); } catch (e) { } return o.apply(this, arguments); })(fmtPut);
/* co 30 s: gdy jakiś pociąg właśnie dojechał – odśwież widok Pracy (nie w trakcie wpisywania) */
ODB.sig = ''; setInterval(() => { try { if (document.hidden || S.view !== 'grid' || !/^p:/.test(curTabKey()) || G.ed) return; const pid = curTabKey().slice(2); let n = 0, h = 0;
    for (const [k, f] of Object.entries(S.fmt || {})) { if (!f || !f.bg || !k.startsWith('g|' + pid + '|')) continue; const g = odbF(k, f); if (g !== f) { n++; h = (h * 31 + k.length + k.charCodeAt(k.length - 1)) | 0; } }
    const sig = pid + ':' + n + ':' + h; if (ODB.sig && sig !== ODB.sig && ODB.sig.startsWith(pid + ':')) renderGrid(true); ODB.sig = sig; } catch (e) { } }, 30000);

/* 10.44 MECHANIZM (19.12.2026, dyspozytor): KONIEC ROZKŁADU OBIEGÓW W ŚRODKU MIESIĄCA.
   Każdy kurs z pliku obiegów ma datę „kursuje do” (np. cykl „od 13.12.2026 do 13.03.2027” → do 13.03). Praca na miesiąc (automatem 5 dni przed końcem albo ręcznie „＋ utwórz”)
   zawiera kursy tylko do tej daty; od dnia następnego (14.03) nic nie kursuje, dopóki nie wczytasz NOWEGO pliku obiegów (Rozkład / import) – wtedy program sam uzupełnia
   ten miesiąc od 14.03 i dalsze miesiące (genApplyAuto). Tu: wyraźny komunikat w Pracy (pasek nad tabelą) i po założeniu miesiąca. Działa dla każdej daty, miesiąca i roku. Nie usuwać. */
function planEndOf(p) { if (!p || !p.obiegi || !p.obiegi.length) return null; let mx = ''; for (const ob of p.obiegi) for (const r of ob.rows) { if (!r.vt) return null; if (r.vt > mx) mx = r.vt; } return mx || null; }
function planGapOf(p) { const e = planEndOf(p); if (!e || e >= p.to) return null; const from = addDays(e, 1); const ds = pracaDates(p).filter(d => d >= from); if (!ds.length) return null; return { end: e, from, to: p.to, days: ds.length }; }
function planGapTxt(g) { return `⚠ Obiegi (rozkład) są tylko do ${plDate(g.end)}. Od ${plDate(g.from)} brak nowych obiegów – wczytaj nowy plik obiegów (Rozkład / import). Program sam uzupełni Pracę od ${plDate(g.from)} i dalsze miesiące.`; }
function planGapBar(p) {
  const wrap = $('#gridwrap'); if (!wrap) return; let bar = document.getElementById('planGapBar'); const g = p && S.view === 'grid' && /^p:/.test(curTabKey() || 'p:') ? planGapOf(p) : null;
  if (!g) { if (bar) bar.remove(); return; }
  if (!bar) { bar = h('div', { id: 'planGapBar', style: 'background:#fdecea;border:2px solid #c00000;color:#7a0000;font-weight:800;padding:6px 12px;margin:4px 0;border-radius:6px;display:flex;gap:12px;align-items:center' }); wrap.parentNode.insertBefore(bar, wrap); }
  const t = planGapTxt(g); if (bar.dataset.t === t) return; bar.dataset.t = t; bar.innerHTML = '';
  bar.append(h('span', {}, t), h('button', { class: 'btn pri', onclick: () => { showView('rozklad'); setTimeout(() => { const i = $('.gen input[type=file]'); if (i) i.click(); }, 80); } }, '📥 Wczytaj nowe obiegi'));
}
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); try { planGapBar(curPraca()); } catch (e) { } return r; }; })();
(function () { const o = ensureMonths; ensureMonths = function (s) { const made = o.apply(this, arguments); try { if (s === S && made && made.length) { const gs = []; for (const n of made) { const q = S.prace.find(x => x.name === n); const g = q && planGapOf(q); if (g) gs.push(`${n}: obiegi tylko do ${plDate(g.end)}, od ${plDate(g.from)} brak nowych obiegów`); } if (gs.length) setTimeout(() => toast('⚠ ' + gs.join(' · ') + ' – wczytaj nowy plik obiegów (Rozkład / import)', 'warn'), 2600); } } catch (e) { } return made; }; })();

/* 10.44 MECHANIZM (19.12.2026, dyspozytor): ZMIANA DYŻURU DYSPOZYTORA TRAKCJI – zawsze CZAS POLSKI (Europe/Warsaw, także zmiana czasu letni/zimowy).
   Dniówka 7:00–19:00, nocka 19:00–7:00. O 7:01 i o 19:01 (i przy pierwszym otwarciu programu w nowej zmianie) program sam pyta „Kto teraz dyżuruje?” –
   nowy dyspozytor klika swoje nazwisko (albo wpisuje) → OK. W jednej zmianie pyta tylko raz (S.settings.dyspShift = klucz zmiany, osobisty na każdym komputerze).
   Nie pyta w trakcie wpisywania w komórce ani gdy otwarte jest inne okienko (czeka, aż się zamknie). Podgląd na żywo (tylko oglądanie) – bez pytania. */
function dyspShiftKey(dt) { const p = plParts(dt || new Date()), m = p.h * 60 + p.mi, d = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
  if (m >= 7 * 60 + 1 && m < 19 * 60 + 1) return d + '|D'; return (m >= 19 * 60 + 1 ? d : addDays(d, -1)) + '|N'; }
function dyspShiftTxt(k) { const [d, z] = String(k).split('|'); return z === 'D' ? `dniówka ${plDate(d)} 7:00–19:00` : `nocka ${plDate(d)}/${plDate(addDays(d, 1)).slice(0, 5)} 19:00–7:00`; }
function dyspShiftCheck(dt) {
  try { if (typeof LIVE !== 'undefined' && LIVE && LIVE.mode === 'view') return false; } catch (e) { }
  const k = dyspShiftKey(dt); const st = S.settings;
  if (!st.dyspShift) { st.dyspShift = k; save(); return false; } /* pierwsze uruchomienie po łatce – bez pytania, od następnej zmiany */
  if (st.dyspShift === k) return false;
  if (document.querySelector('.modal-bg,.uiov,.twov,.twload') || (typeof G !== 'undefined' && G.ed) || (typeof SimpleSheet !== 'undefined' && SimpleSheet.active && SimpleSheet.active.ed)) return false;
  st.dyspShift = k; save(); dyspPick(false, k); return true;
}
(function () {
  const oP = dyspPick; dyspPick = function (first, k) { const r = oP.apply(this, arguments); if (k) try { const t = $('.modal-bg .modal h3, .modal-bg .mhd, .modal-bg h2'); if (t) t.textContent = `🔄 Zmiana dyżuru – ${dyspShiftTxt(k)}: kto teraz dyżuruje na trakcji?`; } catch (e) { } return r; };
  if (!LIVE_KEEP_SET.includes('dyspShift')) LIVE_KEEP_SET.push('dyspShift');
  setInterval(() => { try { if (!window.__dyspTest) dyspShiftCheck(); } catch (e) { } }, 10000); /* __dyspTest: tylko testy z fikcyjnym czasem */
})();

/* 10.44 MECHANIZM (19.12.2026) – RAMKA ZMIANY na czerwonym pasku (prośba użytkownika: puste miejsce między miesiącem a „NA ŻYWO”):
   „☀ Dniówka DD.MM · 7:00–19:00 · do końca h:mm” albo „🌙 Nocka DD/DD.MM · 19:00–7:00 · do końca h:mm”.
   Czas ZAWSZE polski (Europe/Warsaw, 24 h, z przejściem letni↔zimowy – liczy prawdziwe minuty, więc w noc zmiany czasu nocka trwa 11 h albo 13 h).
   Zmienia się o 7:01 i 19:01 – ten sam klucz co okienko „kto teraz dyżuruje” (dyspShiftKey).
   UŻYTKOWNIK: „nic nie dotykać tego, co jest w menu” – logo, rok, miesiąc, na żywo, dyspozytor, wersja i zegar zostają 1:1 na swoich miejscach;
   ramka wchodzi TYLKO w pustą szparę (position:absolute na środku szpary między miesiącem a następnym widocznym elementem – nic w pasku się nie przesuwa). Gdy szpara za mała – krótszy napis, potem ikona z czasem, na końcu ramka schowana. */
function plInstant(y, mo, d, h, mi) { /* chwila (ms) odpowiadająca polskiej godzinie lokalnej */
  for (const off of [1, 2]) { const t = Date.UTC(y, mo - 1, d, h - off, mi || 0); const p = plParts(new Date(t)); if (p.h === h && (p.mi | 0) === (mi | 0) && p.d === d) return t; }
  return Date.UTC(y, mo - 1, d, h - 1, mi || 0);
}
function shiftInfo(dt) { /* ramka liczy się od 7:00:00 i 19:00:00 co do sekundy (okienko „kto dyżuruje” – o 7:01 / 19:01) */
  const now = dt || new Date(), p = plParts(now), m = p.h * 60 + p.mi, d = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
  const kind = (m >= 420 && m < 1140) ? 'D' : 'N', sd = kind === 'D' ? d : (m >= 1140 ? d : addDays(d, -1));
  const [y, mo, dd] = sd.split('-').map(Number);
  let endMs, txt, short, ic;
  if (kind === 'D') { endMs = plInstant(y, mo, dd, 19, 0); ic = '☀'; txt = `Dniówka ${pad(dd)}.${pad(mo)} · 7:00–19:00`; short = 'Dniówka'; }
  else { const n = addDays(sd, 1).split('-').map(Number); endMs = plInstant(n[0], n[1], n[2], 7, 0); ic = '🌙'; txt = `Nocka ${pad(dd)}${n[1] === mo ? '' : '.' + pad(mo)}/${pad(n[2])}.${pad(n[1])} · 19:00–7:00`; short = 'Nocka'; }
  const left = Math.max(0, Math.ceil((endMs - now.getTime()) / 1000) - 0), lt = `${Math.floor(left / 3600)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
  const hrs = kind === 'D' ? '7:00–19:00' : '19:00–7:00'; /* 10.50: godziny zmiany zawsze widoczne (prośba dyspozytora) */
  return { k: sd + '|' + kind, kind, ic, hrs: `${ic} ${short} · ${hrs} · do końca ${lt}`, hrs2: `${ic} ${hrs} · do końca ${lt}`, hrs3: `${ic} ${hrs} · ${lt}`, hrs4: `${ic} ${kind === 'D' ? '7–19' : '19–7'} · ${lt}`, /* 10.50: wąskie okno – godziny zmiany zawsze widoczne */ full: `${ic} ${txt} · do końca ${lt}`, mid: `${ic} ${short} · do końca ${lt}`, min: `${ic} ${lt}`, left, endMs };
}
const SHIFT_BOX = { lvl: 0, k: '' };
/* Ramka leży NAD szparą (position:absolute) – nie zajmuje miejsca w pasku, więc logo, rok, miesiąc, na żywo, dyspozytor, wersja i zegar
   są co do piksela tam, gdzie były. Szpara = od prawej krawędzi wyboru miesiąca do lewej krawędzi następnego elementu w tej samej linii.
   Ramka na środku szpary (poziomo) i na środku wysokości przycisków roku/miesiąca (pionowo). Za mało miejsca → krótszy napis → sama ikona z czasem → schowana. */
/* 10.50 MECHANIZM (20.12.2026, dyspozytor): na komputerze wszystkie kafelki paska (rok, miesiąc, zmiana, na żywo, dyspozytor, wersja, zegar)
   stoją w JEDNYM rzędzie z IDENTYCZNYMI odstępami – wolne miejsce dzielone po równo (margin-left:auto na każdym kafelku, rok/miesiąc jako
   osobne kafelki przez display:contents). Działa przy każdej szerokości okna i każdym zoomie. Za mało miejsca → krótszy napis zmiany → sama ikona
   z czasem → schowana. Telefon (MQ jak w agH) – bez zmian: ramka zmiany nad szparą (position:absolute). */
const SHIFT_MQ = '(max-width: 820px), (pointer: coarse) and (max-height: 520px)';
/* najmniejsza szerokość logo: znak + pełny tytuł; dłuższy podpis (small) może się skrócić „…”, żeby zmiana z godzinami się zmieściła */
function shiftLogoMin(lg) { try { const d = lg.querySelector(':scope>div'), sm = d && d.querySelector('small'); if (!d || !sm) return lg.scrollWidth;
  const rg = document.createRange(); rg.selectNodeContents(d.firstChild); const tw = rg.getBoundingClientRect().width;
  return lg.getBoundingClientRect().width - d.getBoundingClientRect().width + Math.max(tw, 0) + 2; } catch (e) { return lg.getBoundingClientRect().width; } }
function shiftBoxUpd(force) {
  try {
    const top = document.querySelector('header.top'), mon = document.getElementById('monSel'); if (!top || !mon) return;
    let b = document.getElementById('shiftBox');
    if (!b) { b = document.createElement('span'); b.id = 'shiftBox'; b.className = 'shiftbox'; b.onclick = () => { try { dyspPick(false); } catch (e) { } }; }
    if (b.previousElementSibling !== mon) mon.after(b); /* zaraz po miesiącu – kolejność jak na ekranie */
    const si = shiftInfo(); b.classList.toggle('night', si.kind === 'N');
    b.title = si.full + ' – bieżąca zmiana dyspozytora (czas polski). Dniówka 7:00–19:00, nocka 19:00–7:00. Kliknij, aby zmienić dyżurnego.';
    const mob = matchMedia(SHIFT_MQ).matches; top.classList.toggle('topeq', !mob); if (mob) top.classList.remove('tc1', 'tc2', 'tc3', 'tc4', 'tc5');
    const kids = () => [...top.children, ...mon.children].filter(e => e !== mon && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none');
    if (!mob) { b.style.left = b.style.top = '';
      const cs = getComputedStyle(top), avail = top.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), G = parseFloat(cs.columnGap) || 0;
      const fits = () => { const L = kids(); return L.reduce((s, e) => s + (e.classList.contains('logo') ? shiftLogoMin(e) : e.getBoundingClientRect().width), 0) + Math.max(G, 8) * (L.length - 1) <= avail; };
      /* kolejność: najpierw godziny zmiany zostają (19:00–7:00), w razie ciasnoty chowa się napis „Dyspozytor trakcji” (imię zostaje), potem mniejszy tytuł */
      for (const c of [0, 1, 2, 3, 4, 5]) { for (let j = 1; j <= 5; j++) top.classList.toggle('tc' + j, c >= j);
        for (const t of c === 5 ? [si.hrs4, si.min] : [si.full, si.hrs, si.hrs2, si.hrs3, si.hrs4]) { b.style.display = ''; if (b.textContent !== t) b.textContent = t; if (fits()) return; } }
      b.style.display = 'none'; return; }
    const T = top.getBoundingClientRect(), M = mon.getBoundingClientRect();
    if (mon.offsetParent === null || M.width === 0) { b.style.display = 'none'; return; }
    const cy = (M.top + M.bottom) / 2; let right = T.right - parseFloat(getComputedStyle(top).paddingRight);
    for (const e of top.children) { if (e === b || e === mon || e.classList.contains('sp')) continue; const r = e.getBoundingClientRect();
      if (!r.width || getComputedStyle(e).display === 'none') continue; if (r.left >= M.right - 1 && r.top < cy && r.bottom > cy && r.left < right) right = r.left; }
    const gapW = right - M.right, MARG = 12;
    for (const t of [si.full, si.hrs, si.hrs2, si.hrs3, si.hrs4, si.min]) { b.style.display = ''; if (b.textContent !== t) b.textContent = t; const w = b.offsetWidth, h = b.offsetHeight;
      if (w + 2 * MARG <= gapW) { b.style.left = Math.round(M.right - T.left + (gapW - w) / 2) + 'px'; b.style.top = Math.round(cy - T.top - h / 2) + 'px'; return; } }
    b.style.display = 'none';
  } catch (e) { }
}
(function () {
  const st = document.createElement('style'); st.textContent = `
.top{position:relative}
.top .shiftbox{position:absolute;z-index:2;white-space:nowrap;cursor:pointer;font:800 12.5px "Segoe UI",Arial;letter-spacing:.2px;font-variant-numeric:tabular-nums;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.35);border-radius:16px;padding:4px 12px}
.top .shiftbox.night{background:rgba(20,28,60,.35)}
.top .shiftbox:hover{background:rgba(255,255,255,.22)}
@media print{.top .shiftbox{display:none}}
.top.topeq{flex-wrap:nowrap!important;column-gap:10px!important}
.top.topeq>.sp{display:none!important}
.top.topeq>#monSel{display:contents!important}
.top.topeq>*,.top.topeq>#monSel>*{margin-left:auto!important;margin-right:0!important;flex:none!important}
.top.topeq>:first-child{margin-left:0!important}
.top.topeq>.logo{flex:0 1 auto!important;min-width:0!important;overflow:hidden}
.top.topeq>.logo>div{min-width:0;overflow:hidden}
.top.topeq>.logo small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.top.topeq .shiftbox{position:static!important}
.top.topeq.tc1 .dysp:not(#pracaInfo){font-size:0!important}
.top.topeq.tc1 .dysp:not(#pracaInfo) b{font-size:12px!important;margin-left:0!important}
.top.topeq.tc2 .logo>div{font-size:13px!important}
.top.topeq.tc3 .liveind,.top.topeq.tc3 .appver,.top.topeq.tc3 .shiftbox,.top.topeq.tc3 .dysp:not(#pracaInfo) b{font-size:11px!important}
.top.topeq.tc3 .mbtn{padding-left:9px!important;padding-right:9px!important}
.top.topeq.tc4 .logo>div{display:none!important}
.top.topeq.tc5 .dysp:not(#pracaInfo) b{display:inline-block;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom} /* 10.50: wąskie okno – długie nazwisko dyspozytora skrócone (…), godziny zmiany zostają */`;
  document.head.appendChild(st);
  shiftBoxUpd(true); (function tick() { shiftBoxUpd(false); setTimeout(tick, 1000 - (Date.now() % 1000) + 5); })(); /* równo z pełną sekundą, jak zegar */
  addEventListener('resize', () => { clearTimeout(SHIFT_BOX.rt); SHIFT_BOX.rt = setTimeout(() => shiftBoxUpd(true), 120); });
})();

/* ===== 10.50 MECHANIZM (20.12.2026, dyspozytor): „jazda manewr.” ZAWSZE ma rodzaj pociągu MAN – w każdej Pracy D/C, każdy miesiąc i rok,
   także gdy w pliku od przewoźnika rodzaj jest pusty albo inny (np. styczeń 2027: pusty). Sprawdzane przy wczytaniu danych, imporcie planu,
   każdej zmianie, rysowaniu Pracy, liczeniu Sytuacji i zapisie do Excela. Zmienia tylko pole „Rodzaj poc.” tego wiersza. ===== */
const AGZ_MAN_RE = /manewr/i;
function agzManFix() { let n = 0; try { for (const p of (S && S.prace) || []) for (const ob of p.obiegi || []) for (const r of ob.rows || []) { if (!r || !AGZ_MAN_RE.test(String(r.nr || '').replace(/\s+/g, ' '))) continue; if (String(r.rodz || '') !== 'MAN') { r.rodz = 'MAN'; n++; } /* 10.50: zawsze dokładnie „MAN” (też z „man”, „ MAN ”) */ } } catch (e) { } return n; }
/* ===== 10.50 MECHANIZM (20.12.2026, dyspozytor): Seria taboru = czcionka 15 w każdej Pracy D/C (obecnej i przyszłej). Jednorazowo zdejmuje stare rozmiary
   z kolumny Seria (też we fragmentach), potem rozmiar zmieniony ręcznie (A+ / A− / wpisany) działa normalnie. ===== */
function agzSer15() { let n = 0; try { S.settings = S.settings || {}; if (S.settings.ser15 || !S.fmt) return 0; for (const [k, f] of Object.entries(S.fmt)) { if (!/^g\|[^|]+\|[^|]+\|seria$/.test(k) || !f || typeof f !== 'object') continue; if (f.fs != null) { delete f.fs; delete f.fsM; n++; } if (f.rt && typeof f.rt === 'object') for (const T of Object.keys(f.rt)) { const L = (f.rt[T] || []).map(([a, z, q]) => { const p = { ...(q || {}) }; if (p.fs != null) { delete p.fs; n++; } return [a, z, p]; }).filter(x => Object.keys(x[2]).length); if (L.length) f.rt[T] = L; else delete f.rt[T]; } if (f.rt && !Object.keys(f.rt).length) delete f.rt; if (!Object.keys(f).length) delete S.fmt[k]; } S.settings.ser15 = 1; } catch (e) { } return n; }
function agz50Fix(saveIt) { const ro = typeof LIVE !== 'undefined' && LIVE.mode === 'view'; const a = agzManFix(), b = ro ? 0 : agzSer15(); if ((a || b) && !ro && saveIt) { try { _usageCache = null; MECH.invalidate(); } catch (e) { } try { save(); } catch (e) { } } return a + b; }
(function () {
  const oL = applyLoadedState; applyLoadedState = function () { const r = oL.apply(this, arguments); try { agz50Fix(true); } catch (e) { } return r; };
  const oR = renderGrid; renderGrid = function () { try { agz50Fix(true); } catch (e) { } return oR.apply(this, arguments); };
  if (typeof exportExcel === 'function') { const oX = exportExcel; exportExcel = async function () { try { agz50Fix(true); } catch (e) { } return oX.apply(this, arguments); }; }
  if (typeof importPlan_ === 'function') { const oI = importPlan_; importPlan_ = async function () { const r = await oI.apply(this, arguments); try { if (agz50Fix(true)) { try { renderGrid(true); } catch (e) { } } } catch (e) { } return r; }; }
  const oU = fleetUsage; fleetUsage = function () { if (!_usageCache) try { agzManFix(); } catch (e) { } return oU.apply(this, arguments); };
  afterChangeHooks.unshift(() => { try { if (agzManFix()) { _usageCache = null; try { save(); } catch (e) { } } } catch (e) { } });
  setTimeout(() => { try { if (agz50Fix(true) && S.view === 'grid') renderGrid(true); } catch (e) { } }, 0);
})();

/* ===== 10.50 MECHANIZM (20.12.2026, dyspozytor – zdjęcie 20/21 → 21/22, EN57AP 1603): UWAGI przeniesione na kolejny dzień mają być 1:1 – także kolory
   części tekstu (np. „ROZŁADOWANE BATERIE” czarne, „ZDEMONTOWANY DŁAWIK…” czerwone). Gdy w dniu D+1 jest ten sam tekst co w D, a format D+1 jest kopią
   formatu D bez kolorów fragmentów tego tekstu – kolory fragmentów przechodzą z D. Treść nigdy nie jest zmieniana; inny format wpisany w D+1 zostaje. ===== */
function agzSyRtHeal() { let n = 0; try { const st = fmtStore(); const days = Object.keys(S.sytu || {}).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
  const strip = f => { const x = { ...(f || {}) }; delete x.rt; return JSON.stringify(x); };
  for (let i = 1; i < days.length; i++) { const d = days[i], p = days[i - 1]; if (addDays(p, 1) !== d) continue; const D = S.sytu[d] || {}, P = S.sytu[p] || {};
    for (const [id, o] of Object.entries(D)) { if (id[0] === '_' || !o || typeof o !== 'object') continue; const T = String(o.uw || ''); if (!T || T !== String((P[id] || {}).uw || '')) continue;
      const kd = `s|SYTU ${d}|${id}|uw`, kp = `s|SYTU ${p}|${id}|uw`; const fp = st[kp], fd = st[kd]; if (!fp || !fp.rt || !fp.rt[T]) continue; if (fd && fd.rt && fd.rt[T]) continue;
      if (fd && strip(fd) !== strip(fp)) continue; const nf = JSON.parse(JSON.stringify(fd || fp)); nf.rt = { ...((fd && fd.rt) || {}), [T]: JSON.parse(JSON.stringify(fp.rt[T])) }; st[kd] = nf; n++; } } } catch (e) { console.warn('agzSyRtHeal', e); } return n; }
function agzSyHealRun(saveIt) { const ro = typeof LIVE !== 'undefined' && LIVE.mode === 'view'; if (ro) return 0; const n = agzSyRtHeal(); if (n && saveIt) { try { save(); } catch (e) { } } return n; }
if (typeof renderSheet === 'function') renderSheet = (o => function () { try { if (/^y:/.test(curTabKey())) agzSyHealRun(true); } catch (e) { } return o.apply(this, arguments); })(renderSheet);
try { afterChangeHooks.push(() => { try { agzSyHealRun(false); } catch (e) { } }); } catch (e) { }

/* 10.50 MECHANIZM (20.12.2026) – KLAWIATURA I SCHOWEK W KAŻDEJ ZAKŁADCE (zgłoszenie: Ctrl+C/Ctrl+V nie działały, klawisze „nie reagowały”,
   a skopiowana kolumna Położenie z Sytuacji była niepełna w arkuszu TAB).
   1) Jeśli fokus został na przycisku/zakładce/pasku (nie w polu do pisania), klawisze arkusza (strzałki, Delete, F2, Home/End, PgUp/PgDn,
      Ctrl+C/X/V, Ctrl+Insert, Shift+Insert) przenoszą fokus do aktywnej tabeli – tak, jakby kliknąć komórkę.
   2) Ctrl+C / Ctrl+X: gdy przeglądarka nie wywoła zdarzenia kopiowania, program kopiuje tak samo jak „Kopiuj” z menu.
   3) Sytuacja: kopiowanie = to, co WIDAĆ w komórce: gdy komórka nie ma wpisu, a pokazuje wartość (np. data, GDYNIA CIS. z Pracy), kopiuje się widoczny tekst.
   Dane użytkownika nie są zmieniane. */
(function () {
  const isEd = a => a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
  const gridEl = () => { try { const sh = typeof XA !== 'undefined' && XA.sh ? XA.sh() : null; return sh ? sh.wrap : document.getElementById('gridwrap'); } catch (e) { return null; } };
  const editing = () => { try { const sh = XA.sh(); return sh ? !!sh.ed : !!(typeof G !== 'undefined' && G.ed); } catch (e) { return false; } };
  const NAV = /^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Delete|F2|Home|End|PageUp|PageDown)$/;
  let pend = 0;
  const oTsv = SimpleSheet.prototype.tsv;
  SimpleSheet.prototype.tsv = function () { pend = 0; let t; try { const { r0, r1, c0, c1 } = this.rect(); const L = []; for (let r = r0; r <= r1; r++) { const a = []; for (let c = c0; c <= c1; c++) { /* 10.85 MECHANIZM „KOPIUJ SZARĄ PODPOWIEDŹ”: cval = wartość albo widoczna podpowiedź (też gdy kratka poza ekranem). Nie usuwać. */ let v = this.cval ? this.cval(this.rows[r], this.cols[c]) : this.val(this.rows[r], this.cols[c]); v = v == null ? '' : String(v); if (!v.trim() && this.wrap && /^y:/.test(curTabKey() || '')) { const td = this.wrap.querySelector(`td[data-r="${r}"][data-c="${c}"]`); if (td) { const d = td.innerText.replace(/▾/g, '').replace(/\s*\n\s*/g, ' ').trim(); if (d && !/^[.\s…·–-]+$/.test(d)) v = d; } } a.push(/[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v); } L.push(a.join('\t')); } t = L.join('\n'); } catch (e) { t = oTsv.call(this); } return t; };
  if (typeof agfCopy === 'function') { const oC = agfCopy; agfCopy = function (cut) { pend = 0; return oC.apply(this, arguments); }; }
  document.addEventListener('keydown', e => {
    try {
      if (!S || S.view !== 'grid' || uiModalOpen() || e.altKey) return; const a = document.activeElement; if (isEd(a) || editing()) return;
      const k = String(e.key || ''), lk = k.toLowerCase(), ctl = e.ctrlKey || e.metaKey;
      const clip = (ctl && !e.shiftKey && (lk === 'c' || lk === 'x' || lk === 'v' || k === 'Insert')) || (e.shiftKey && !ctl && k === 'Insert');
      const nav = !ctl && NAV.test(k) && !(a && a.closest && a.closest('.ctx,.xr,.ribbon,.tabs,.ymp'));
      if (!clip && !nav) return; const w = gridEl(); if (!w) return;
      if (a !== w && !(a && w.contains(a)) && (clip || a === document.body || (a && /^(BUTTON|A|LABEL|DIV|SPAN)$/.test(a.tagName)))) { w.focus({ preventScroll: true }); if (nav) { e.preventDefault(); e.stopImmediatePropagation(); w.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: e.code, shiftKey: e.shiftKey, bubbles: true, cancelable: true })); return; } }
      if (ctl && (lk === 'c' || lk === 'x' || k === 'Insert')) { const s = getSelection && getSelection(); if (s && String(s).length && s.anchorNode && !w.contains(s.anchorNode)) return; pend = 1; const cut = lk === 'x'; setTimeout(() => { if (pend) { pend = 0; try { xaCopy(cut); } catch (er) { } } }, 0); }
    } catch (er) { }
  }, true);
})();

/* 10.52 MECHANIZM (20.12.2026) – WSZYSTKIE KLAWISZE PO KLIKNIĘCIU PRZYCISKU (jak w Excelu): po kliknięciu przycisku na pasku / wstążce / zakładki
   (gdy nie otworzyło się okno ani menu) kursor wraca do tabeli – Ctrl+Z, Ctrl+B, pisanie, Enter, Tab, F-klawisze działają od razu.
   Po odświeżeniu tabeli (np. „na żywo”) fokus też wraca do tabeli, jeśli był w tabeli. Nic nie zmienia danych. */
(function () {
  const gw = () => { try { const sh = XA.sh && XA.sh(); return sh ? sh.wrap : document.getElementById('gridwrap'); } catch (e) { return document.getElementById('gridwrap'); } };
  const inGrid = a => !!(a && a.closest && a.closest('#gridwrap, .gridwrap.ss'));
  const isEd = a => a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
  const busy = () => { try { return uiModalOpen() || !!document.querySelector('.ctx, .ymp, .uiov, .modal-bg, .xpov, .fszlist:not([hidden]), .fmtpal, .ddmenu'); } catch (e) { return true; } };
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('button, .tab, [data-act], .mbtn'); if (!b || inGrid(b) || b.closest('.uiov, .modal, .modal-bg, .ctx, .ymp, .xpov, #fxName')) return;
    setTimeout(() => { try { if (!S || S.view !== 'grid' || busy()) return; const a = document.activeElement; if (isEd(a)) return; if (a && a !== document.body && a !== b && !b.contains(a)) return; const w = gw(); if (w && w.isConnected) w.focus({ preventScroll: true }); } catch (er) { } }, 0);
  });
  const keep = name => { if (typeof window[name] !== 'function') return; const o = window[name]; window[name] = function () { const a = document.activeElement; const had = inGrid(a) && !isEd(a); const r = o.apply(this, arguments); if (had) { const n = document.activeElement; if (!n || n === document.body || !n.isConnected) { const w = gw(); if (w && w.isConnected && !busy()) w.focus({ preventScroll: true }); } } return r; }; };
  try { keep('renderSheet'); keep('renderGrid'); } catch (e) { }
})();
/* 10.54 – WYŁĄCZNIK „Licznik km od PK” w Ustawieniach (domyślnie WYŁĄCZONY; włącza dyspozytor – we wtorek). Nie w górnym menu, żeby koledzy przypadkiem nie przełączyli.
   Wyłączony = wszystko 1:1 jak dotąd. Nie usuwać. */
(() => {
  if (typeof VR === 'undefined' || !VR.ust) return; const oU = VR.ust;
  VR.ust = function () { const r = oU.apply(this, arguments); try {
    const host = document.getElementById('v-ust'); if (!host || host.querySelector('.l54sw')) return r;
    const on = !!(S.settings && S.settings.lic54);
    const box = h('div', { class: 'card l54sw', style: 'margin:10px 0;padding:12px 14px;border:2px solid #0b3d91;border-radius:10px;background:#f3f7ff' },
      h('label', { style: 'display:flex;gap:10px;align-items:center;font-weight:800;font-size:16px;cursor:pointer' },
        h('input', { type: 'checkbox', checked: on, style: 'width:20px;height:20px', onchange: e => { S.settings = S.settings || {}; S.settings.lic54 = !!e.target.checked; try { MECH.invalidate(); } catch (x) { } save(); try { renderAll(); } catch (x) { } toast(S.settings.lic54 ? 'Licznik km od PK – WŁĄCZONY' : 'Licznik km od PK – wyłączony (wszystko po staremu)'); } }),
        'Licznik km od PK (EN57, EN57AP, EN57ALd, 36WEhb-005…008, SA133-029…031, SA136-013…019)'),
      h('div', { class: 'small', style: 'margin-top:6px' }, 'Włączony: w kalendarzu PK+PH w każdym dniu „km / limit” i „do DD/MM/RRRR”. Km z Pracy (pociąg po pociągu, z dojazdami do GP / Cisowej). Wpis P1 (PK) w PK+PH zeruje licznik. Wyłączony: wszystko jak dotąd.'));
    host.prepend(box);
  } catch (e) { console.warn('lic54 sw', e); } return r; };
})();
/* 10.54: po wczytaniu ewidencji napraw licznik km od PK przelicza się od razu (P1/PK i P2 z pliku). Nie usuwać. */
(() => { if (typeof ewImport !== 'function') return; const o = ewImport;
  ewImport = async function () { const r = await o.apply(this, arguments); try { L54EW = null; MECH.invalidate(); if (S.settings && S.settings.lic54) renderAll(); } catch (e) { } return r; }; })();
/* 10.57 MECHANIZM (21.12.2026, dyspozytor): przy pobieraniu PDF / Excel program w tle otwiera po kolei zakładki dni (od pierwszego), żeby zrobić kartki 1:1 –
   na ekranie „skakały” zakładki i ikonki. Teraz na czas przygotowania pliku ekran jest zakryty spokojną planszą „Przygotowuję plik…”; dane i kartki bez zmian.
   Plansza nie blokuje zapisu (okno „Zapisz jako” otwiera się normalnie) i znika zawsze, także po błędzie. Nie usuwać. */
(() => { let n = 0, ov = null;
  const on = () => { if (n++ || !document.body) return; ov = document.createElement('div'); ov.className = 'exov57'; ov.setAttribute('aria-live', 'polite');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#f4f6f9;display:flex;align-items:center;justify-content:center;font:700 18px/1.4 Calibri,Carlito,Arial,sans-serif;color:#1d2b3e;cursor:wait';
    ov.textContent = '⏳ Przygotowuję plik…'; document.body.append(ov); };
  const off = () => { if (--n > 0) return; n = 0; try { ov && ov.remove(); } catch (e) { } ov = null; };
  const wrap = nm => { try { const o = window[nm]; if (typeof o !== 'function' || o.__ex57) return; const f = async function () { on(); try { return await o.apply(this, arguments); } finally { off(); } }; f.__ex57 = 1; window[nm] = f; } catch (e) { console.warn('ex57', nm, e); } };
  ['sytuExport', 'sytuPdf', 'exportExcel'].forEach(wrap); })();
/* 10.58 (21.12.2026, dyspozytor) – tylko gdy włączony „Licznik km od PK” (Ustawienia); wyłączony = wszystko po staremu, przyciski niewidoczne.
   A) „📝 Liczniki startowe”: dla każdej jednostki z licznikiem wpisujesz, ile km ma OD PK na dziś rano – program liczy dalej od tej liczby
      (ten sam zapis co ręczna korekta „km od PK” w danym dniu: S.kmpk[id][dzień]; następne P1/PK z ewidencji lub z kalendarza zeruje jak zawsze).
      Zmienia się tylko to, co zmienisz w okienku; puste pole = bez zmian. Nic innego nie jest ruszane.
   B) „🅡 Rezerwy”: jednostki z licznikiem, które DZIŚ nie jadą żadnym pociągiem w Pracy – gdzie stoją (Położenie z Sytuacji), km od PK / limit, do kiedy przegląd.
      Tylko podgląd – niczego nie zapisuje. */
function l54Rows() { const t = todayIso(); const out = []; for (const f of S.fleet || []) { if (!lic54Id(f.id)) continue; let st = null; try { st = MECH.status(f.id, 'P1', t); } catch (e) { }
    const cy = (st && st.cyc) || {}; const used = st && cy.km && st.kmLeft != null ? Math.max(0, Math.round(cy.km - st.kmLeft)) : null; out.push({ f, id: f.id, st, cy, used, due: st && st.due }); } return out; }
const l54pd = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—';
function l54Modal(title, body, foot) { const bg = h('div', { class: 'modal-bg l54m', style: 'position:fixed;inset:0;z-index:9000;background:rgba(10,20,40,.45);display:flex;align-items:center;justify-content:center' });
  const close = () => { bg.remove(); document.removeEventListener('keydown', esc, true); }; const esc = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  const box = h('div', { style: 'background:#fff;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.35);max-width:760px;width:94vw;max-height:88vh;display:flex;flex-direction:column;font-family:Calibri,Carlito,Arial,sans-serif' },
    h('div', { style: 'display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:2px solid #0b3d91;font-weight:800;font-size:18px;color:#0b3d91' }, title, h('button', { class: 'btn sm', onclick: close, title: 'Zamknij (Esc)' }, '✕')),
    h('div', { style: 'overflow:auto;padding:10px 16px' }, body), foot ? h('div', { style: 'padding:10px 16px;border-top:1px solid #d5dbe3;display:flex;gap:8px;justify-content:flex-end' }, ...foot(close)) : '');
  bg.append(box); bg.addEventListener('mousedown', e => { if (e.target === bg) close(); }); document.addEventListener('keydown', esc, true); document.body.append(bg); return { bg, close }; }
const L54TD = 'padding:6px 8px;border-bottom:1px solid #e2e6ec;font-size:15px';
function l54StartDlg() { if (!lic54On()) { toast('Najpierw włącz „Licznik km od PK” w Ustawieniach', 'warn'); return; }
  const t = todayIso(); const rows = l54Rows(); const ins = [];
  const tb = h('table', { style: 'border-collapse:collapse;width:100%' }, h('tr', {}, ...['Jednostka', 'Teraz (km od PK / limit)', `Km od PK na ${l54pd(t)} rano`].map(x => h('th', { style: L54TD + ';text-align:left;background:#eef3fb;font-weight:800' }, x))),
    ...rows.filter(x => x.cy.km).map(x => { const inp = h('input', { class: 'inp', inputmode: 'numeric', placeholder: x.used != null ? String(x.used) : '', style: 'width:120px;font-size:15px;font-weight:700' }); ins.push({ x, inp });
      return h('tr', {}, h('td', { style: L54TD + ';font-weight:800' }, x.id), h('td', { style: L54TD }, x.used != null ? `${x.used}/${x.cy.km}` : '— (brak P1 w ewidencji)'), h('td', { style: L54TD }, inp)); }));
  const body = h('div', {}, h('div', { class: 'small', style: 'margin:0 0 8px' }, 'Wpisz tylko tam, gdzie chcesz poprawić stan. Puste pole = bez zmian. Program liczy dalej od wpisanej liczby; następne P1/PK zeruje licznik jak zawsze.'), tb);
  l54Modal('📝 Liczniki startowe – km od PK', body, close => [h('button', { class: 'btn', onclick: close }, 'Anuluj'), h('button', { class: 'btn pri', onclick: () => {
    const bad = [], set = []; for (const { x, inp } of ins) { const s = String(inp.value || '').replace(/\s+/g, ''); if (!s) continue; if (!/^\d{1,6}$/.test(s)) { bad.push(x.id); continue; } set.push([x.id, +s]); }
    if (bad.length) { toast('Wpisz same cyfry (km): ' + bad.join(', '), 'warn'); return; } if (!set.length) { close(); return; }
    try { if (typeof undoPush === 'function') undoPush('Liczniki startowe'); } catch (e) { }
    for (const [id, n] of set) kmpkSetCorr(id, t, n); try { MECH.invalidate(); } catch (e) { } save(); try { renderAll(); } catch (e) { } close();
    toast(`Zapisano liczniki startowe: ${set.length} ${set.length === 1 ? 'jednostka' : 'jedn.'}`, 'ok'); try { logChange('Liczniki startowe km od PK: ' + set.map(a => a[0] + '=' + a[1]).join(', ')); } catch (e) { } } }, 'Zapisz')]); }
function l54RezDlg() { if (!lic54On()) { toast('Najpierw włącz „Licznik km od PK” w Ustawieniach', 'warn'); return; }
  const t = todayIso(); let U = null; try { U = fleetUsage(); } catch (e) { U = new Map(); }
  const pol = id => { const r = { id, f: (S.fleet || []).find(f => f.id === id) }; for (const d of [t, addDays(t, -1)]) { try { if (S.sytu && S.sytu[d]) { const v = sytuGet(d, r, 'pol'); if (v) return v; } } catch (e) { } } return '—'; };
  const rows = l54Rows().filter(x => !((U.get(x.id) || {})[t]));
  const tb = h('table', { style: 'border-collapse:collapse;width:100%' }, h('tr', {}, ...['Jednostka', 'Gdzie stoi', 'Km od PK', 'Przegląd do'].map(x => h('th', { style: L54TD + ';text-align:left;background:#eef3fb;font-weight:800' }, x))),
    ...rows.map(x => h('tr', {}, h('td', { style: L54TD + ';font-weight:800' }, x.id), h('td', { style: L54TD }, pol(x.id)),
      h('td', { style: L54TD + ';font-weight:800;color:' + (x.used != null && x.cy.km - x.used <= 200 ? '#d4001a' : '#0b3d91') }, x.used != null ? `${x.used}/${x.cy.km}` : '—'),
      h('td', { style: L54TD + ';font-weight:700;color:' + (x.due && t >= x.due ? '#d4001a' : '#1f2937') }, l54pd(x.due)))));
  l54Modal(`🅡 Rezerwy – ${l54pd(t)} (bez pociągu w Pracy)`, rows.length ? tb : h('div', { style: 'padding:12px;font-size:16px' }, 'Wszystkie jednostki z licznikiem jadą dziś w Pracy.'), null); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act="l54start"],[data-act="l54rez"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); if (b.dataset.act === 'l54start') l54StartDlg(); else l54RezDlg(); }, true);

/* ===== 10.62 MECHANIZM „KOPIUJ DO ARKUSZA GOOGLE / EXCELA WG NUMERÓW” (23.12.2026, dyspozytor) =====
   Problem: w arkuszu Google są ukryte wiersze (pojazdy wyłączone itp.). Google wkleja TAKŻE do ukrytych wierszy,
   więc zwykłe Ctrl+V przesuwa dane (np. 18 lokalizacji → widać 12). Program nie widzi arkusza Google, dlatego:
   1) w Google zaznacz od Numeru pierwszego pojazdu do ostatniego, kolumny od „Numer” do docelowej (np. Położenie) → Ctrl+C,
   2) w programie zaznacz kolumnę do przeniesienia (np. Położenie) → prawy przycisk → „Kopiuj do arkusza Google wg numerów” → Ctrl+V w okienku,
   3) w Google kliknij pierwszą komórkę docelową → Ctrl+V.
   Każdy wiersz Google dostaje wartość SWOJEGO pojazdu (po numerze); wiersz bez pojazdu z programu (ukryty, inny) dostaje
   z powrotem DOKŁADNIE to, co już miał – nic nie znika. Liczba wierszy zawsze = liczba wierszy z Google. Nie usuwać. */
const GG = {};
GG.norm = s => String(s == null ? '' : s).replace(/[\s.\-–_/]/g, '').toUpperCase();
GG.num = s => { const v = GG.norm(s); return /^\d{2,7}$/.test(v) ? v.replace(/^0+(?=\d)/, '') : ''; }; /* tylko same cyfry (np. 1185, 134012) – „EN57” to seria, nie numer */
GG.disp = (sh, r, c) => { /* tekst komórki tak jak przy kopiowaniu (wpis albo widoczna podpowiedź) */
  try { const t = (() => { const s0 = sh.sel; const keep = { ...s0 }; sh.sel = { r, c, ar: r, ac: c }; try { return SimpleSheet.prototype.tsv.call(sh); } finally { sh.sel = keep; } })(); const M = ssParseTsv(t); return M[0] && M[0][0] != null ? M[0][0] : ''; }
  catch (e) { const v = sh.val(sh.rows[r], sh.cols[c]); return v == null ? '' : String(v); } };
GG.build = (sh, rect, text) => {
  const nrC = sh.cols.findIndex(c => c.k === 'nr' || /^numer/i.test(String(c.t || '').replace(/<[^>]+>/g, '')));
  const serC = sh.cols.findIndex(c => c.k === 'ser' || /^seria/i.test(String(c.t || '').replace(/<[^>]+>/g, '')));
  if (nrC < 0) return { err: 'Ta zakładka nie ma kolumny „Numer” – użyj zwykłego Kopiuj.' };
  const byNum = new Map();
  sh.rows.forEach((row, r) => { if (!row || row._new) return; const n = GG.num(sh.val(row, sh.cols[nrC])); if (!n) return; const L = byNum.get(n) || []; L.push({ r, ser: serC >= 0 ? GG.norm(sh.val(row, sh.cols[serC])) : '' }); byNum.set(n, L); });
  const G0 = ssParseTsv(String(text || '').replace(/\r/g, '')); const k = rect.c1 - rect.c0 + 1; const out = []; let hit = 0, keep = 0; const used = new Set();
  for (const gr of G0) {
    let ni = -1, n = '', cand = null;
    for (let j = 0; j < gr.length; j++) { const x = GG.num(gr[j]); if (x && byNum.has(x)) { ni = j; n = x; cand = byNum.get(x); break; } }
    if (cand && cand.length > 1) { const rowN = gr.map(GG.norm); const c2 = cand.filter(o => o.ser && rowN.some(v => v && (v === o.ser || v.startsWith(o.ser) || o.ser.startsWith(v)))); if (c2.length) cand = c2; }
    if (cand && cand.length) { const o = cand.find(x => !used.has(x.r)) || cand[0]; used.add(o.r); hit++; const a = []; for (let c = rect.c0; c <= rect.c1; c++) a.push(GG.disp(sh, o.r, c)); out.push(a); continue; }
    /* wiersz Google bez pojazdu z programu: oddaj to, co tam było (ostatnie k kolumn skopiowanego bloku, jeśli stoją za kolumną numeru) */
    let nj = -1; for (let j = 0; j < gr.length; j++) if (GG.num(gr[j])) { nj = j; break; }
    const a = []; for (let q = 0; q < k; q++) { const j = gr.length - k + q; a.push(j > nj && j >= 0 && gr.length > 1 ? (gr[j] == null ? '' : gr[j]) : ''); } keep++; out.push(a);
  }
  const q = v => /[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  const L = out.map(a => a.map(v => q(String(v))).join('\t')); if (L.length && !L[L.length - 1].replace(/\t/g, '')) L[L.length - 1] = '""' + L[L.length - 1]; /* pusty ostatni wiersz też musi dojść (czyści komórkę) */
  return { M: out, t: L.join('\n'), hit, keep, n: G0.length, ours: [...byNum.values()].reduce((s, L) => s + L.length, 0) };
};
function ggCopyDlg() {
  const sh = typeof XA !== 'undefined' && XA.sh ? XA.sh() : null;
  if (!sh) { toast('Ta funkcja działa w Sytuacji taborowej i innych zakładkach z kolumną „Numer”', 'warn'); return; }
  const rect = sh.rect(); const colsT = sh.cols.slice(rect.c0, rect.c1 + 1).map(c => String(c.t || c.k).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).join(', ');
  const ta = h('textarea', { rows: 6, style: 'width:100%;font-family:monospace;font-size:13px', placeholder: 'Tu naciśnij Ctrl+V (wklej to, co skopiowałeś z arkusza Google / Excela)' });
  const info = h('div', { style: 'margin:6px 0;font-weight:600' }, '');
  let res = null;
  const upd = () => { res = ta.value.trim() ? GG.build(sh, rect, ta.value) : null; info.textContent = !res ? '' : res.err ? res.err : `Wierszy z arkusza: ${res.n} · dopasowane pojazdy: ${res.hit} · bez zmian (ukryte/inne): ${res.keep}`; go.disabled = !res || !!res.err || !res.n; };
  ta.addEventListener('input', upd); ta.addEventListener('paste', () => setTimeout(upd, 0));
  const close = () => ov.remove();
  const go = h('button', { class: 'btn pri', disabled: true, onclick: async () => { if (!res || res.err) return; await agfClipWrite({ t: res.t, html: agfHtml(res.M, null) }); close(); toast(`Skopiowano ${res.n} wierszy dopasowanych do arkusza. Teraz w arkuszu kliknij pierwszą komórkę kolumny docelowej i Ctrl+V.`, 'ok'); } }, '⧉ Kopiuj gotowe');
  const box = h('div', { class: 'uidlg', tabindex: '-1', style: 'max-width:640px' },
    h('div', { class: 'uimsg' }, h('b', {}, 'Kopiuj do arkusza Google / Excela wg numerów pojazdów'), h('br'), `Kolumna z programu: ${colsT}`, h('br'), h('br'),
      '1. W arkuszu Google zaznacz od numeru pierwszego pojazdu do ostatniego – kolumny od „Numer” do docelowej (np. do „Położenie”) – i Ctrl+C.', h('br'),
      '2. Wklej tutaj (Ctrl+V):', ta, info,
      '3. Kliknij „Kopiuj gotowe”, potem w arkuszu kliknij pierwszą komórkę docelową (wiersz pierwszego pojazdu) i Ctrl+V.', h('br'),
      h('span', { style: 'color:#555' }, 'Ukryte wiersze i pojazdy, których nie ma w programie, dostają z powrotem to, co już miały – nic się nie przesunie.')),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj'), go));
  const ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  document.body.append(ov); setTimeout(() => ta.focus(), 0);
}
(() => { try { const oX = xaCellItems; xaCellItems = function () { const L = oX.apply(this, arguments); try { const sh = XA.sh && XA.sh(); if (sh && sh.cols.some(c => c.k === 'nr' || /^numer/i.test(String(c.t || '')))) { const i = L.findIndex(x => x && x.t === '⧉ Kopiuj'); L.splice(i < 0 ? 0 : i + 1, 0, { t: '⧉ Kopiuj do arkusza Google wg numerów…', k: '', f: () => setTimeout(ggCopyDlg, 0) }); } } catch (e) { } return L; }; } catch (e) { } })();
