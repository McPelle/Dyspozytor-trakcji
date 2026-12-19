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
  const used = new Set();
  const res = list.map(it => {
    if (it.n == null || !it.s) return null;
    let c = ours.filter(o => o.n === it.n && o.s === it.s);
    if (!c.length) c = ours.filter(o => o.n === it.n && (o.s.startsWith(it.s) || it.s.startsWith(o.s)));
    if (!c.length) c = ours.filter(o => o.n === it.n && o.s.slice(0, 4) === it.s.slice(0, 4));
    const o = c.find(x => !used.has(x.r)) || null; if (o) used.add(o.r); return o ? o.r : null;
  });
  return { res, notInTab: ours.filter(o => !used.has(o.r)).map(o => o.r.id) };
}
function syTabCell(v) { v = String(v == null ? '' : v); return /[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
async function syTabClip(txt) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(txt); return true; } } catch (e) { }
  try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
}
function syTabText(sh, list, colKeys) {
  const { res } = syTabMatch(list, sh.rows);
  const cols = colKeys.map(k => sh.cols.find(c => c.k === k)).filter(Boolean);
  return res.map(r => cols.map(c => syTabCell(r ? sh.val(r, c) : '')).join('\t')).join('\n');
}
function syTabDialog(day) {
  const sh = VR._sytuSheet; if (!sh) { toast('Otwórz zakładkę dnia Sytuacji taborowej', 'warn'); return; }
  const st = S.settings = S.settings || {};
  const plain = t => String(t || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
  const cols = sh.cols.filter(c => c.k && !['lp', 'ser', 'nr'].includes(c.k));
  const ta = h('textarea', { class: 'inp', rows: 8, style: 'width:100%;font:12px monospace', placeholder: 'W arkuszu TAB zaznacz kolumny Seria i Numer (od pierwszego do ostatniego pojazdu), Ctrl+C, a tu Ctrl+V' });
  ta.value = st.tabList || '';
  const info = h('div', { class: 'sub', style: 'margin:6px 0;white-space:pre-wrap' });
  const ownList = () => sh.rows.filter(r => r && !r.lbl && !r.hala && r.id && /-\d+$/.test(r.id)).map(r => { const m = /^(.*?)-0*(\d+)$/.exec(r.id); return { s: syTabSer(m[1]), n: +m[2], raw: r.id }; });
  const upd = () => { let L = syTabParse(ta.value); if (!L.length) { L = ownList(); info.textContent = `Brak listy z TAB – kopiuje w kolejności naszej Sytuacji (${L.length} pojazdów). Dla pewności 1:1 wklej raz listę Seria + Numer z TAB.`; return L; } const { res, notInTab } = syTabMatch(L, sh.rows); const miss = L.filter((x, i) => x.n != null && !res[i]).map(x => x.raw); info.textContent = `Wierszy w TAB: ${L.length} · znalezione u nas: ${res.filter(Boolean).length}` + (miss.length ? `\nW TAB, a nie ma u nas (zostanie pusta komórka): ${miss.slice(0, 12).join(', ')}${miss.length > 12 ? ' …' : ''}` : '') + (notInTab.length ? `\nU nas, a nie ma w TAB (nie kopiuje się): ${notInTab.slice(0, 12).join(', ')}${notInTab.length > 12 ? ' …' : ''}` : ''); return L; };
  ta.addEventListener('input', () => { st.tabList = ta.value; try { save(); } catch (e) { } upd(); });
  const btns = h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px' });
  for (const c of cols) btns.append(h('button', { class: 'btn sm' + (c.k === 'pol' ? ' pri' : ''), onclick: async () => {
    const L = upd(); if (!L.length) { toast('Brak pojazdów do skopiowania', 'warn'); return; }
    const txt = syTabText(sh, L, [c.k]); const ok = await syTabClip(txt);
    toast(ok ? `Skopiowano „${plain(c.t)}” – ${L.length} wierszy w kolejności TAB. W TAB kliknij tę kolumnę przy PIERWSZYM pojeździe i wklej Ctrl+Shift+V.` : 'Nie udało się skopiować – spróbuj jeszcze raz', ok ? 'ok' : 'warn');
  } }, '📋 ' + (plain(c.t) || c.k)));
  const body = h('div', {},
    h('p', {}, 'Kopiuje kolumnę Sytuacji ', h('b', {}, sytuLabel ? sytuLabel(day) : day), ' dokładnie w kolejności pojazdów arkusza TAB (1:1, także pojazdy, których u nas nie ma – pusta komórka).'),
    h('ol', { style: 'margin:4px 0 8px 18px;padding:0' },
      h('li', {}, 'Raz: w TAB zaznacz kolumny ', h('b', {}, 'Seria + Numer'), ' wszystkich pojazdów (od Lp 1 do ostatniego), Ctrl+C i wklej poniżej. Program pamięta listę.'),
      h('li', {}, 'Kliknij kolumnę do skopiowania (np. ', h('b', {}, 'Położenie'), ').'),
      h('li', {}, 'W TAB kliknij komórkę tej kolumny przy ', h('b', {}, 'pierwszym pojeździe (Lp 1)'), ' i wklej ', h('b', {}, 'Ctrl+Shift+V'), ' – wkleja sam tekst, formaty TAB zostają.')),
    ta, info, h('div', { class: 'sub' }, 'Kopiuj kolumnę:'), btns);
  modal('📋 Kopiuj do TAB (Warszawa)', body, h('button', { class: 'btn', onclick: closeModal }, 'Zamknij'), { w: 'min(760px,96vw)' });
  upd();
}
try {
  TUT.push({ g: 'Sytuacja', t: 'Kopiuj do TAB (Warszawa) – 1:1', ic: '📋', kw: 'tab warszawa kopiuj położenie arkusz google sytuacja kolejność 1:1 wklej ctrl+shift+v',
    s: ['Zakładka dnia Sytuacji → przycisk <b>📋 Kopiuj do TAB</b>.', 'Raz wklej listę pojazdów z TAB: zaznacz w TAB kolumny Seria + Numer (od Lp 1 do końca), Ctrl+C, Ctrl+V w okienku. Program pamięta.', 'Kliknij kolumnę, np. <b>Położenie</b> – skopiuje się w kolejności TAB (pojazd, którego u nas nie ma = pusta komórka).', 'W TAB kliknij Położenie przy pierwszym pojeździe i wklej <b>Ctrl+Shift+V</b> (sam tekst – kolory i listy TAB zostają).'], show: { view: 'grid', sel: '#sheettabs' } });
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
