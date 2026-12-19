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
    const now = new Date(); const nowM = d === todayIso() ? now.getHours() * 60 + now.getMinutes() : null; const R = [];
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
