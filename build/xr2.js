/* ====================== EXCEL – punkty 9–23: Recenzja, Widok, Dane, Wstawianie, Wypełnij ====================== */
/* 9. Pisownia – sprawdzenie całego arkusza (słownik = słowa z całego programu + stacje; podejrzane: rzadkie słowo podobne do częstego) */
function x2Words() { const cnt = new Map(); const add = t => { for (const w of String(t || '').split(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+/)) if (w.length >= 4) cnt.set(w, (cnt.get(w) || 0) + 1); };
  for (const p of S.prace || []) for (const ob of p.obiegi || []) for (const r of ob.rows || []) { add(r.od); add(r.do); add(r.uw); add(r.rodzaj); }
  try { for (const v of Object.values(S.sytu || {})) add(JSON.stringify(v)); add(JSON.stringify(S.ozn || [])); } catch (e) { }
  return cnt; }
function x2Lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1].toLowerCase() === b[j - 2].toLowerCase() && a[i - 2].toLowerCase() === b[j - 1].toLowerCase()) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[a.length][b.length]; }
async function x2Spell() {
  const cnt0 = x2Words(), cnt = new Map(); for (const [w, n] of cnt0) { const k = w.toUpperCase(); cnt.set(k, (cnt.get(k) || 0) + n); } const freq = [...cnt.entries()].filter(([, n]) => n >= 3).map(([w]) => w); const ign = new Set(S.settings.spellIgn || []); const hits = [];
  for (let r = 0; r < XA.nR(); r++) for (let c = 0; c < XA.nC(); c++) { const t = XA.txt(r, c); if (!t || !XA.fkey(r, c)) continue;
    for (const w of t.split(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+/)) { if (w.length < 4 || ign.has(w.toUpperCase()) || (cnt.get(w.toUpperCase()) || 0) >= 3) continue; let best = null, bd = 9; for (const f of freq) { if (f === w.toUpperCase()) continue; const d = x2Lev(w, f); if (d < bd) { bd = d; best = f; } } if (best && bd <= Math.max(1, Math.floor(w.length / 6))) hits.push({ r, c, w, best: w === w.toUpperCase() ? best : w[0] === w[0].toUpperCase() ? best[0] + best.slice(1).toLowerCase() : best.toLowerCase() }); } }
  if (!hits.length) { toast('Sprawdzanie pisowni zakończone – nie znaleziono błędów', 'ok'); return; }
  let all = false;
  for (const x of hits) { if (ign.has(x.w.toUpperCase())) continue; XA.select(x.r, x.c); const cur = XA.txt(x.r, x.c); if (!cur.includes(x.w)) continue;
    const v = all ? 'all' : await uiChoice(`Pisownia (${xaAddr(x.r, x.c)}): „${x.w}” – nie ma w słowniku.\nSugestia: „${x.best}”`, [{ t: 'Zakończ', v: null }, { t: 'Pomiń', v: 'skip' }, { t: 'Pomiń wszystkie / dodaj do słownika', v: 'ign' }, { t: 'Zmień wszystkie', v: 'all' }, { t: 'Zmień', v: 'one', pri: true }]);
    if (v == null) break; if (v === 'skip') continue; if (v === 'ign') { ign.add(x.w.toUpperCase()); S.settings.spellIgn = [...ign]; save(); continue; }
    if (v === 'all') all = true; XA.write([[cur.replace(new RegExp('(^|[^\\p{L}])' + x.w + '(?=$|[^\\p{L}])', 'gu'), (m, a) => a + x.best)]]); }
  toast('Sprawdzanie pisowni zakończone', 'ok');
}
/* 10. Słownik synonimów – inne zapisy tego samego (skróty stacji, warianty) z całego programu */
async function x2Thes() { const { r, c } = XA.cur(); const t = XA.txt(r, c).trim(); if (!t) { toast('Zaznacz komórkę z tekstem', 'warn'); return; }
  const base = t.toLowerCase().replace(/[.\s]+/g, ' ').trim(); const pre = base.split(' '); const all = new Set();
  for (const p of S.prace || []) for (const ob of p.obiegi || []) for (const rr of ob.rows || []) for (const v of [rr.od, rr.do]) if (v) all.add(v);
  const cand = [...all].filter(v => { if (v === t) return false; const w = v.toLowerCase().replace(/[.\s]+/g, ' ').trim().split(' '); return w.length === pre.length && w.every((x, i) => x.startsWith(pre[i]) || pre[i].startsWith(x)); }).slice(0, 12);
  if (!cand.length) { toast(`Brak synonimów (innych zapisów) dla „${t}”`, 'ok'); return; }
  const v = await uiChoice(`Słownik synonimów – „${t}”. Wstaw:`, [{ t: 'Anuluj', v: null }, ...cand.map(x => ({ t: x, v: x }))]); if (v) { XA.select(r, c); XA.write([[v]]); } }
/* 11. Tłumacz – słownik kolejowy PL ↔ EN ↔ DE (bez wysyłania danych do internetu) */
const X2_TR = [['pociąg', 'train', 'Zug'], ['obieg', 'rolling-stock diagram', 'Umlauf'], ['służba', 'duty', 'Dienst'], ['maszynista', 'train driver', 'Triebfahrzeugführer'], ['przegląd', 'inspection', 'Untersuchung'], ['naprawa', 'repair', 'Reparatur'], ['paliwo', 'fuel', 'Kraftstoff'], ['tankowanie', 'refuelling', 'Betankung'], ['odjazd', 'departure', 'Abfahrt'], ['przyjazd', 'arrival', 'Ankunft'], ['stacja', 'station', 'Bahnhof'], ['przystanek', 'stop', 'Haltepunkt'], ['peron', 'platform', 'Bahnsteig'], ['tor', 'track', 'Gleis'], ['jazda manewrowa', 'shunting move', 'Rangierfahrt'], ['zespół trakcyjny', 'multiple unit', 'Triebzug'], ['spalinowy', 'diesel', 'Diesel-'], ['elektryczny', 'electric', 'elektrisch'], ['opóźnienie', 'delay', 'Verspätung'], ['rozkład jazdy', 'timetable', 'Fahrplan'], ['dni robocze', 'working days', 'Werktage'], ['soboty, niedziele i święta', 'Saturdays, Sundays and holidays', 'Samstage, Sonn- und Feiertage'], ['codziennie', 'daily', 'täglich'], ['uwagi', 'remarks', 'Bemerkungen'], ['kurs', 'run', 'Fahrt'], ['pojazd', 'vehicle', 'Fahrzeug'], ['wagon', 'coach', 'Wagen'], ['postój', 'stabling', 'Abstellung'], ['sprawny', 'serviceable', 'betriebsfähig'], ['niesprawny', 'out of service', 'nicht betriebsfähig'], ['km', 'km', 'km'], ['motogodziny', 'engine hours', 'Motorstunden'], ['licznik', 'counter', 'Zähler'], ['sytuacja taborowa', 'fleet status', 'Fahrzeuglage'], ['dyspozytor', 'dispatcher', 'Disponent']];
async function x2Translate() { const { r, c } = XA.cur(); const t = XA.txt(r, c).trim(); const lang = await uiChoice('Tłumacz – język docelowy (słownik kolejowy, bez internetu):', [{ t: 'Anuluj', v: null }, { t: 'Angielski', v: 1 }, { t: 'Niemiecki', v: 2 }, { t: 'Polski (z EN/DE)', v: 0 }]); if (lang == null) return;
  let out = t, n = 0; const L = [...X2_TR].sort((a, b) => b[0].length - a[0].length);
  for (const row of L) for (let i = 0; i < 3; i++) { if (i === lang) continue; const re = new RegExp('(^|[^\\p{L}])(' + row[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=$|[^\\p{L}])', 'giu'); out = out.replace(re, (m, a) => { n++; return a + row[lang]; }); }
  if (!t) { uiChoice('Słownik PL – EN – DE:\n' + X2_TR.map(x => x.join(' – ')).join('\n'), [{ t: 'Zamknij', v: 1, pri: true }]); return; }
  const v = await uiChoice(`Tłumaczenie (${n} słów ze słownika):\n\n${out}`, [{ t: 'Anuluj', v: null }, { t: '⧉ Kopiuj', v: 'c' }, { t: 'Wstaw do komórki', v: 'w', pri: true }]);
  if (v === 'c') { try { await navigator.clipboard.writeText(out); } catch (e) { } toast('Skopiowano', 'ok'); } if (v === 'w') { XA.select(r, c); XA.write([[out]]); } }
/* 12. Śledź zmiany – wyróżnianie zmian + akceptuj / odrzuć */
function x2TrackOn() { return !!S.settings.track; }
function x2Track(on) { S.settings.track = on == null ? !S.settings.track : !!on; if (!S.settings.track) { /* zostaw listę do akceptacji */ } save(); XA.refresh(); toast(S.settings.track ? 'Śledzenie zmian WŁĄCZONE – zmienione komórki są oznaczone, Recenzja → Akceptuj/odrzuć' : 'Śledzenie zmian wyłączone', 'ok'); }
(function () { // zapis zmian do S.track (Praca + arkusze)
  const oA = applyChanges; applyChanges = function (changes, label) { const p = curPraca(); const pre = x2TrackOn() && p && Array.isArray(changes) && !X2.rej ? changes.map(c => ({ c, old: (() => { try { const rr = p.obiegi.flatMap(o => o.rows).find(x => x.uid === c.u); if (!rr) return null; return c.f.startsWith('d:') ? (getCell(p, c.u, c.f.slice(2)) ?? '') : (rr[c.f] ?? ''); } catch (e) { return null; } })() })) : null;
    const n = oA.apply(this, arguments); if (n && pre) { const T = S.track || (S.track = []); for (const { c, old } of pre) if (old != null && String(old) !== String(c.v ?? '')) T.push({ k: 'p:' + p.id, u: c.u, f: c.f, old: typeof old === 'object' ? JSON.stringify(old) : old, ob: typeof old === 'object' ? 1 : 0, v: c.v, t: Date.now(), by: S.settings.dyspozytor || '' }); if (T.length > 400) T.splice(0, T.length - 400); save(); setTimeout(() => { try { x2Post($('#gridwrap')); } catch (e) { } }, 30); } return n; };
  const P = SimpleSheet.prototype, oS = P.set; P.set = function (changes, label) { const sh = this; const pre = x2TrackOn() && Array.isArray(changes) && !X2.rej ? changes.filter(x => x && x.row && x.col && !x.row._new && !x.row._sum).map(x => ({ x, key: sh.fmtKey(x.row, x.col), disp: sh.val(x.row, x.col), old: (sh.cfg.oldVal ? sh.cfg.oldVal(x.row, x.col) : null) ?? sh.val(x.row, x.col) })) : null;
    const n = oS.apply(this, arguments); if (n && pre) { const T = S.track || (S.track = []); for (const { x, key, old, disp } of pre) if (String(disp ?? '') !== String(x.v ?? '')) T.push({ k: curTabKey(), fk: key, old: old ?? '', shown: disp ?? '', v: x.v, t: Date.now(), by: S.settings.dyspozytor || '' }); if (T.length > 400) T.splice(0, T.length - 400); save(); setTimeout(() => { try { x2Post(sh.wrap); } catch (e) { } }, 30); } return n; };
})();
const X2 = { rej: false, rec: null, macro: null };
function x2TrackKeys() { const k = curTabKey(), p = curPraca(); const set = new Set(); for (const x of S.track || []) if (x.k === k) set.add(x.fk || (p ? `g|${p.id}|${x.u}|${x.f}` : '')); return set; }
async function x2TrackReview() { const k = curTabKey(); const L = (S.track || []).filter(x => x.k === k); if (!L.length) { toast('Brak zmian do przejrzenia w tej zakładce', 'ok'); return; }
  const v = await uiChoice(`Śledź zmiany – „${tabTitle(k)}”: ${L.length} zmian.\nOstatnie:\n` + L.slice(-8).reverse().map(x => `• ${new Date(x.t).toTimeString().slice(0, 5)} ${x.by ? x.by + ': ' : ''}„${String(x.shown ?? x.old).replace(/^\u0001\w\w/, '').slice(0, 20)}” → „${String(x.v).slice(0, 20)}”`).join('\n'), [{ t: 'Anuluj', v: null }, { t: 'Odrzuć wszystkie', v: 'rej' }, { t: 'Akceptuj wszystkie', v: 'acc', pri: true }]);
  if (v === 'acc') { S.track = (S.track || []).filter(x => x.k !== k); save(); XA.refresh(); toast(`Zaakceptowano ${L.length} zmian`, 'ok'); }
  if (v === 'rej') { if (xaRo()) return; X2.rej = true; let n = 0; try { const sh = XA.sh(); const back = L.slice().reverse();
      if (!sh) { const m = new Map(); for (const x of back) { let ov = x.old; if (x.ob) try { ov = JSON.parse(ov); } catch (e) { } m.set(x.u + '|' + x.f, { u: x.u, f: x.f, v: ov }); } n = applyChanges([...m.values()], 'Odrzucenie zmian') || 0; renderGrid(true); }
      else { const idx = new Map(); const off = SSV.off; SSV.off = true; try { for (const row of sh.cfg.rows()) for (const col of sh.cfg.cols()) idx.set(sh.fmtKey(row, col), { row, col }); } finally { SSV.off = off; } const m = new Map(); for (const x of back) { const t = idx.get(x.fk); if (t) m.set(x.fk, { ...t, v: x.old }); } n = m.size ? (sh.set([...m.values()], sh.cfg.name + ': odrzucenie zmian') || 0) : 0; }
    } finally { X2.rej = false; }
    if (!n) { toast('Nie udało się odrzucić zmian (arkusz chroniony / komórki tylko do odczytu) – lista zmian zachowana', 'warn'); return; }
    S.track = (S.track || []).filter(x => x.k !== k); save(); XA.refresh(); toast(`Odrzucono zmiany (${L.length}) – Ctrl+Z cofa`, 'ok'); } }
/* 13. Linijka i Nagłówki */
function x2Headers() { S.settings.nohead = !S.settings.nohead; document.body.classList.toggle('xnohead', !!S.settings.nohead); save(); toast(S.settings.nohead ? 'Nagłówki kolumn ukryte' : 'Nagłówki kolumn widoczne', 'ok'); }
function x2Ruler() { S.settings.ruler = !S.settings.ruler; save(); x2RulerApply(); toast(S.settings.ruler ? 'Linijka włączona (cm)' : 'Linijka wyłączona', 'ok'); }
function x2RulerApply() { let r = $('#xruler'); if (!S.settings.ruler || S.view !== 'grid') { if (r) r.remove(); return; } if (!r) { r = h('div', { id: 'xruler' }); const host = $('#fxBar') || $('#fmtBar'); host && host.after(r); } const g = XA.sh() ? XA.sh().wrap : $('#gridwrap'); const x0 = g ? Math.max(0, g.getBoundingClientRect().left - r.getBoundingClientRect().left) : 0; const w = innerWidth, px = 96 / 2.54; let html = ''; for (let i = 0; x0 + i * px < w; i++) html += `<span style="left:${x0 + i * px}px">${i % 5 === 0 ? i : ''}</span>`; r.innerHTML = html; }
/* 14. Podziel – drugi, niezależnie przewijany podgląd tej samej zakładki (górny panel) */
function x2Split() { let sp = $('#xsplit'); if (sp || S.settings.split) { if (sp) sp.remove(); S.settings.split = false; save(); toast('Podział okna usunięty', 'ok'); return; } S.settings.split = true; save(); x2SplitDo(); toast('Okno podzielone – górny panel przewija się osobno (kliknij komórkę, by przejść do niej na dole)', 'ok'); }
let x2SplitT = 0; function x2SplitDraw() { clearTimeout(x2SplitT); x2SplitT = setTimeout(x2SplitDo, 120); }
function x2SplitDo() { if (!S.settings.split || S.view !== 'grid') { const sp = $('#xsplit'); if (sp) sp.remove(); return; } const src = XA.sh() ? XA.sh().wrap : $('#gridwrap'); if (!src || !src.offsetParent) return; let sp = $('#xsplit');
  if (!sp) { sp = h('div', { id: 'xsplit', class: 'xsplit', title: 'Górny panel podziału – kliknij komórkę, by przejść do niej' }); sp.addEventListener('click', e => { const td = e.target.closest && e.target.closest('td[data-r]'); if (td) XA.select(+td.dataset.r, +td.dataset.c); }); }
  let anchor = src; try { if (/^row/.test(getComputedStyle(src.parentElement).flexDirection) && getComputedStyle(src.parentElement).display.includes('flex')) anchor = src.parentElement; } catch (e) { } if (sp.nextElementSibling !== anchor) anchor.before(sp);
  const top = sp.scrollTop, left = sp.scrollLeft; sp.innerHTML = ''; const t = src.querySelector('.gpane') || src.querySelector('table.ss') || src.querySelector('table'); if (t) { const cl = t.cloneNode(true); cl.querySelectorAll('.xobj,.xobjg').forEach(x => x.remove()); cl.querySelectorAll('.sel,.cur,.insel').forEach(x => x.classList.remove('sel', 'cur', 'insel')); sp.append(cl); } sp.scrollTop = top; sp.scrollLeft = left; }
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); try { if (S.settings.split) x2SplitDraw(); x2RulerApply(); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); try { if (S.settings.split) x2SplitDraw(); } catch (e) { } return r; }; })();
(function () { const o = refreshCells; refreshCells = function () { const r = o.apply(this, arguments); try { if (S.settings.split) x2SplitDraw(); } catch (e) { } return r; }; })();
addEventListener('resize', () => { try { x2RulerApply(); } catch (e) { } });
/* 15. Rozmieść wszystko – drugie okno programu obok (lewa / prawa połowa ekranu) */
function x2Arrange() { const W = screen.availWidth, H = screen.availHeight; const u = new URL(location.href); u.searchParams.set('ro', '1'); const w2 = window.open(u.href, 'prs2', `left=${Math.round(W / 2)},top=0,width=${Math.round(W / 2)},height=${H}`); if (!w2) toast('Przeglądarka zablokowała drugie okno – zezwól na wyskakujące okna dla tej strony', 'warn'); else uiChoice('Otworzono drugie okno programu po prawej stronie ekranu.\nTo okno przesuń na lewą połowę: klawisze Windows + ← (strzałka w lewo).\n\nDrugie okno to PODGLĄD (tylko do odczytu) – nic w nim nie zapisuje się, więc nie nadpisze Twoich zmian. Aby zobaczyć najnowsze zmiany, odśwież je klawiszem F5.', [{ t: 'OK', v: 1, pri: true }]); }
/* 16. Zablokuj górny wiersz / pierwszą kolumnę */
function x2FreezeTop() { S.settings.nofztop = !S.settings.nofztop; document.body.classList.toggle('xnofztop', !!S.settings.nofztop); save(); toast(S.settings.nofztop ? 'Odblokowano górny wiersz (nagłówki przewijają się z tabelą)' : 'Zablokowano górny wiersz (nagłówki zostają przy przewijaniu)', 'ok'); }
function x2FreezeFirst() { const sh = XA.sh(); if (!sh) { toast('W Pracy pierwsza kolumna (OBIEG) jest zawsze zablokowana', 'ok'); return; } const k = ssKind(sh); const F = { ...(S.settings.ssFz || {}) }; if (F[k] === 1) delete F[k]; else F[k] = 1; S.settings.ssFz = F; save(); ssRefresh(sh); toast(F[k] ? 'Zablokowano pierwszą kolumnę' : 'Odblokowano pierwszą kolumnę', 'ok'); }
/* 17. Nagrywanie makr – zapis poleceń wstążki i menu, odtwarzanie na bieżącym zaznaczeniu */
function x2RecToggle() { if (X2.rec) { const steps = X2.rec; X2.rec = null; document.body.classList.remove('xrec'); if (!steps.length) { toast('Nagrywanie zatrzymane – brak kroków', 'warn'); return; } uiPrompt(`Nagrano ${steps.length} kroków:\n${steps.map(s => '• ' + s.t).join('\n')}\n\nNazwa makra:`, 'Makro' + ((Object.keys(S.settings.macros || {}).length) + 1)).then(n => { if (!n) return; S.settings.macros = { ...(S.settings.macros || {}), [n.trim()]: steps }; save(); toast(`Zapisano makro „${n.trim()}” – Widok → Makra → Uruchom`, 'ok'); }); return; }
  X2.rec = []; document.body.classList.add('xrec'); toast('⏺ Nagrywanie makra – klikaj polecenia na wstążce / w menu. Zatrzymaj: Widok → Zatrzymaj nagrywanie', 'ok'); }
function x2BtnId(b) { const pane = b.closest('.xrpane'); return { p: pane ? pane.dataset.p : '', i: pane ? [...pane.querySelectorAll('button')].indexOf(b) : -1 }; }
document.addEventListener('click', e => { if (!X2.rec) return; const b = e.target.closest && e.target.closest('#fmtBar .xrpane button, .ctx .it'); if (!b || /Nagraj|Zatrzymaj|Makra/.test(b.title || b.textContent)) return;
  if (b.classList.contains('it')) { const last = X2.rec[X2.rec.length - 1]; if (!last || !last.dd || last.item) { toast('Makro: polecenia z menu prawego przycisku nie są nagrywane – użyj wstążki', 'warn'); return; } last.item = (b.querySelector('span') || b).textContent.trim().replace(/^[✓✔]\s*/, ''); last.t += ' → ' + last.item; }
  else X2.rec.push({ ...x2BtnId(b), b: b.title, t: (b.textContent.trim() || b.title).replace(/\s*▾$/, ''), dd: /▾/.test(b.textContent) }); }, true);
async function x2RunMacro(steps) { const wait = ms => new Promise(r => setTimeout(r, ms)); let done = 0;
  for (const s of steps) { const bar = $('#fmtBar'); if (!bar) break; const pane = bar.querySelector(`.xrpane[data-p="${s.p}"]`); let btn = pane ? pane.querySelectorAll('button')[s.i] : null;
    if (!btn || (s.b && btn.title !== s.b)) btn = [...bar.querySelectorAll('.xrpane button')].find(x => x.title === s.b && x.textContent.replace(/\s*▾$/, '').trim() === s.t.split(' → ')[0]); if (!btn) { toast('Makro: nie znaleziono polecenia „' + s.t + '” – przerwano', 'warn'); break; }
    btn.click(); await wait(80); if (s.item) { const it = [...document.querySelectorAll('.ctx .it')].find(x => (x.querySelector('span') || x).textContent.trim().replace(/^[✓✔]\s*/, '') === s.item); if (!it) { closeContext(); toast('Makro: brak pozycji „' + s.item + '” – przerwano', 'warn'); break; } it.click(); await wait(80); }
    for (let k = 0; k < 1200 && document.querySelector('.uiov,.xpov'); k++) await wait(100); done++; }
  return done; }
async function x2Macros() { const M = S.settings.macros || {}; const names = Object.keys(M);
  const v = await uiChoice('Makra' + (names.length ? ' – zapisane: ' + names.join(', ') : ' – brak zapisanych'), [{ t: 'Anuluj', v: null }, { t: X2.rec ? '⏹ Zatrzymaj nagrywanie' : '⏺ Nagraj makro', v: 'rec' }, ...names.map(n => ({ t: '▶ ' + n, v: 'r:' + n })), ...names.map(n => ({ t: '🗑 Usuń ' + n, v: 'd:' + n }))]);
  if (v === 'rec') x2RecToggle(); else if (typeof v === 'string' && v.startsWith('r:')) { const n = await x2RunMacro(M[v.slice(2)] || []); toast(`Makro ${v.slice(2)}: wykonano ${n} z ${(M[v.slice(2)] || []).length} kroków`, n ? 'ok' : 'warn'); } else if (typeof v === 'string' && v.startsWith('d:')) { const N = { ...M }; delete N[v.slice(2)]; S.settings.macros = N; save(); toast('Usunięto makro', 'ok'); } }
/* 18. Analiza warunkowa: Menedżer scenariuszy (zapis / przywrócenie wartości zaznaczenia) + Szukaj wyniku (dla sumy zaznaczenia) */
async function x2Scen() { const k = curTabKey(); const SC = (S.settings.scen || {})[k] || {}; const names = Object.keys(SC);
  const v = await uiChoice(`Menedżer scenariuszy – „${tabTitle(k)}”` + (names.length ? '\nZapisane: ' + names.join(', ') : '\nBrak scenariuszy'), [{ t: 'Anuluj', v: null }, { t: '＋ Dodaj (z zaznaczenia)', v: 'add', pri: true }, ...names.map(n => ({ t: '▶ Pokaż ' + n, v: 's:' + n })), ...names.map(n => ({ t: '🗑 Usuń ' + n, v: 'd:' + n }))]);
  const put = o => { S.settings.scen = { ...(S.settings.scen || {}), [k]: o }; save(); };
  if (v === 'add') { const R = XA.rect(); const n = await uiPrompt('Nazwa scenariusza:', 'Scenariusz ' + (names.length + 1)); if (!n) return; const K = []; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const fk = XA.fkey(r, c); if (fk) K.push([fk, XA.txt(r, c)]); } if (!K.length) { toast('Zaznacz komórki z danymi', 'warn'); return; } put({ ...SC, [n.trim()]: { K } }); toast(`Zapisano scenariusz „${n.trim()}” (${(R.r1 - R.r0 + 1) * (R.c1 - R.c0 + 1)} kom.)`, 'ok'); }
  else if (typeof v === 'string' && v.startsWith('s:')) { const s = SC[v.slice(2)]; if (!s || !s.K) return; if (xaRo()) return; const want = new Map(s.K); const pos = new Map(); for (let r = 0; r < XA.nR(); r++) for (let c = 0; c < XA.nC(); c++) { const fk = XA.fkey(r, c); if (fk && want.has(fk) && !pos.has(fk)) pos.set(fk, [r, c]); }
    let n = 0, miss = 0; const sh = XA.sh(); if (sh) { const ch = []; for (const [fk, val] of want) { const q = pos.get(fk); if (!q) { miss++; continue; } ch.push({ row: XA.row(q[0]), col: XA.col(q[1]), v: val }); } n = ch.length ? sh.set(ch, sh.cfg.name + ': scenariusz') || 0 : 0; }
    else { const ch = []; for (const [fk, val] of want) { const [, , u, f] = fk.split('|'); if (!pos.has(fk)) miss++; ch.push({ u, f, v: val }); } n = ch.length ? applyChanges(ch, 'Scenariusz') || 0 : 0; renderGrid(true); }
    toast(`Pokazano scenariusz „${v.slice(2)}”` + (miss ? ` – ${miss} kom. niewidocznych (filtr / ukryte)` : '') + ' (Ctrl+Z cofa)', n ? 'ok' : 'warn'); }
  else if (typeof v === 'string' && v.startsWith('d:')) { const o = { ...SC }; delete o[v.slice(2)]; put(o); } }
async function x2Goal() { const R = XA.rect(); const num = s => { const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return isFinite(v) ? v : null; };
  let sum = 0, n = 0; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const v = num(XA.txt(r, c)); if (v != null) { sum += v; n++; } }
  const cur = XA.cur(); const cv = num(XA.txt(cur.r, cur.c)); if (cv == null) { toast('Szukaj wyniku: aktywna komórka (zmieniana) musi zawierać liczbę, a zaznaczenie – liczby do zsumowania', 'warn'); return; }
  const t = await uiPrompt(`Szukaj wyniku\nSuma zaznaczenia = ${sum}. Komórka zmieniana: ${xaAddr(cur.r, cur.c)} (= ${cv}).\nJaką sumę chcesz osiągnąć?`, String(sum)); if (t == null) return; const tv = num(t); if (tv == null) return;
  const nv = Math.round((cv + (tv - sum)) * 1e6) / 1e6; if (xaRo()) return; XA.select(cur.r, cur.c); XA.write([[String(nv).replace('.', ',')]]); XA.select(R.r0, R.c0, R.r1, R.c1); toast(`Szukanie wyniku: ${xaAddr(cur.r, cur.c)} = ${nv} → suma = ${tv} (Ctrl+Z cofa)`, 'ok'); }
/* 19. Zaawansowany filtr – kilka warunków (I / LUB), operatory =, ≠, zawiera, zaczyna się, >, <, puste */
async function x2AdvFilter() { const cols = []; for (let c = 0; c < XA.nC(); c++) { const col = XA.col(c); if (col) cols.push({ c, t: String(col.t || col.k || ('Kolumna ' + (c + 1))).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), col }); }
  const conds = []; let mode = 'and';
  while (true) { const ci = await uiChoice('Filtr zaawansowany – kolumna warunku ' + (conds.length + 1) + (conds.length ? '\nWarunki: ' + conds.map(x => x.ct + ' ' + x.op + ' „' + x.v + '”').join(mode === 'and' ? ' I ' : ' LUB ') : ''), [{ t: 'Anuluj', v: null }, ...(conds.length ? [{ t: '✔ Zastosuj', v: 'go', pri: true }, { t: mode === 'and' ? 'Łącz warunki: LUB' : 'Łącz warunki: I', v: 'mode' }] : []), ...cols.slice(0, 40).map(x => ({ t: x.t || ('Kol. ' + (x.c + 1)), v: 'c' + x.c }))]);
    if (ci == null) return; if (ci === 'go') break; if (ci === 'mode') { mode = mode === 'and' ? 'or' : 'and'; continue; }
    const c = +ci.slice(1); const op = await uiChoice('Warunek:', [{ t: 'Anuluj', v: null }, ...['=', '≠', 'zawiera', 'nie zawiera', 'zaczyna się od', '>', '<', 'puste', 'niepuste'].map(o => ({ t: o, v: o }))]); if (!op) continue;
    let v = ''; if (!/puste/.test(op)) { v = await uiPrompt('Wartość:', ''); if (v == null) continue; } conds.push({ c, ct: cols.find(x => x.c === c).t, k: !XA.sh() && XA.col(c).date ? 'd:' + XA.col(c).date : XA.col(c).k, op, v }); }
  const sh = XA.sh(); XAF.adv = { tab: curTabKey(), conds, mode }; if (sh) ssRefresh(sh); else { XF.on = true; renderGrid(true); fmtSync && fmtSync(); } toast('Filtr zaawansowany: ' + conds.length + ' warunk(i) – Dane → Wyczyść zdejmuje', 'ok'); }
function x2AdvOk(txt, c) { const a = String(txt || '').trim(), b = String(c.v || '').trim(), A = a.toUpperCase(), B = b.toUpperCase(), n = s => parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
  switch (c.op) { case '=': return A === B; case '≠': return A !== B; case 'zawiera': return A.includes(B); case 'nie zawiera': return !A.includes(B); case 'zaczyna się od': return A.startsWith(B); case '>': return isFinite(n(a)) && isFinite(n(b)) ? n(a) > n(b) : A > B; case '<': return isFinite(n(a)) && isFinite(n(b)) ? n(a) < n(b) : A < B; case 'puste': return !a; case 'niepuste': return !!a; } return true; }
(function () { const og = xfFilterRows; xfFilterRows = function (out, p) { let res = og.apply(this, arguments); const F = XAF.adv; if (!F || !F.conds.length || F.tab !== 'p:' + p.id || !XF.on) return res;
    const cols = G.cols && G.cols.length ? G.cols : gridCols(p); const test = row => { const rs = F.conds.map(c => { const col = cols.find(x => (x.date ? 'd:' + x.date : x.k) === c.k); return col ? x2AdvOk(col.k === 'ob' && row.ob ? row.ob.id : cellText(row, col, p), c) : true; }); return F.mode === 'and' ? rs.every(Boolean) : rs.some(Boolean); };
    const keep = res.filter(row => row.sum ? true : row.zw ? row.ob.rows.some(r => test({ ob: row.ob, r })) : test(row)); const vis = new Set(keep.filter(r => !r.sum || r.zw).map(r => r.ob)); res = keep.filter(r => !r.sum || r.zw || vis.has(r.ob));
    let prev = null; for (const r of res) { r.first = r.ob !== prev; prev = r.ob; } res.forEach((r, i) => { r.last = !res[i + 1] || res[i + 1].ob !== r.ob; }); G.xfInfo = `Filtr zaawansowany: ${res.filter(r => !r.sum).length} z ${out.filter(r => !r.sum).length} kursów`; return res; };
  const oa = xfActive; xfActive = () => oa() || !!(XAF.adv && XF.on && XAF.adv.tab === curTabKey());
  const os = ssViewRows; ssViewRows = function (sh, all) { let rows = os.apply(this, arguments); const F = XAF.adv; if (!F || !F.conds.length || F.tab !== curTabKey() || SSV.off) return rows; const cols = sh.cfg.cols();
    return rows.filter(r => { if (r._new || r.lbl || r._sum) return true; const rs = F.conds.map(c => { const col = cols.find(x => x.k === c.k); return col ? x2AdvOk(ssCellTxt(sh, r, col), c) : true; }); return F.mode === 'and' ? rs.every(Boolean) : rs.some(Boolean); }); };
  const oc = xaFilterClear; xaFilterClear = function () { XAF.adv = null; return oc.apply(this, arguments); };
  const of = ssFilterOff; ssFilterOff = function () { XAF.adv = null; return of.apply(this, arguments); };
  const ot = xfToggle; xfToggle = function (on) { if (on === false && !fmtSheetOn()) XAF.adv = null; const r = ot.apply(this, arguments); if (!XF.on && !fmtSheetOn()) XAF.adv = null; return r; };
})();
/* 20. Obraz, Kształty, SmartArt – obiekty pływające nad arkuszem (przesuwanie myszą, Delete usuwa) */
function x2Objs() { return ((S.settings.objs || {})[curTabKey()]) || []; }
function x2ObjsPut(L, label) { const k = curTabKey(); const old = JSON.stringify(x2Objs()); const put = arr => { const O = { ...(S.settings.objs || {}) }; if (arr.length) O[k] = arr; else delete O[k]; S.settings.objs = O; try { save(); } catch (e) { } x2ObjsDraw(); };
  put(L); const prev = JSON.parse(old); undoStack.push({ label, custom: true, tab: k, undo: () => put(prev), redo: () => put(L) }); redoStack.length = 0; }
function x2ObjsDraw() { document.querySelectorAll('.xobj').forEach(x => x.remove()); if (S.view !== 'grid') return; const host = XA.sh() ? XA.sh().wrap : $('#gridwrap'); if (!host) return; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  x2Objs().forEach((o, i) => { const el = h('div', { class: 'xobj xobj-' + o.t, tabindex: '0', title: 'Przeciągnij, aby przesunąć · Delete usuwa · dwuklik – zmień tekst', style: `left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;${o.c ? '--oc:' + o.c : ''}` });
    if (o.t === 'img') el.append(h('img', { src: o.src, draggable: 'false' })); else el.append(h('div', { class: 'xobjt' }, o.txt || ''));
    const grip = h('div', { class: 'xobjg' }); el.append(grip);
    el._x2key = (e => { if (e.key === 'Escape') { el.blur(); gridFocus && gridFocus(); return; } if (/^(Delete|Backspace)$/.test(e.key)) { e.preventDefault(); if (xaRo()) return; const L = x2Objs().slice(); L.splice(i, 1); x2ObjsPut(L, 'Usuń obiekt'); return; }
      const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (mv) { e.preventDefault(); if (xaRo()) return; const st = e.shiftKey ? 10 : 2; const L = x2Objs().map((x, j) => j === i ? { ...x, x: Math.max(0, x.x + mv[0] * st), y: Math.max(0, x.y + mv[1] * st) } : x); x2ObjsPut(L, 'Przesuń obiekt'); setTimeout(() => { const n = document.querySelectorAll('.xobj')[i]; n && n.focus(); }, 0); } else if (!e.ctrlKey && !e.metaKey) e.preventDefault(); });
    el.addEventListener('keydown', e => e.stopPropagation());
    el.addEventListener('dblclick', async e => { e.stopPropagation(); if (o.t === 'img') return; const t = await uiPrompt('Tekst w kształcie:', o.txt || ''); if (t == null) return; const L = x2Objs().map((x, j) => j === i ? { ...x, txt: t } : x); if (xaRo()) return; x2ObjsPut(L, 'Tekst kształtu'); });
    el.addEventListener('mousedown', e => { if (e.button !== 0) return; if (xaRo()) { el.focus(); return; } e.preventDefault(); e.stopPropagation(); el.focus(); const rs = e.target === grip; const sx = e.clientX, sy = e.clientY, o0 = { ...o }; let moved = false;
      const mv = ev => { moved = true; const dx = ev.clientX - sx, dy = ev.clientY - sy; if (rs) { el.style.width = Math.max(30, o0.w + dx) + 'px'; el.style.height = Math.max(20, o0.h + dy) + 'px'; } else { el.style.left = Math.max(0, o0.x + dx) + 'px'; el.style.top = Math.max(0, o0.y + dy) + 'px'; } };
      const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); if (!moved) return; const L = x2Objs().map((x, j) => j === i ? { ...x, x: parseInt(el.style.left), y: parseInt(el.style.top), w: parseInt(el.style.width), h: parseInt(el.style.height) } : x); x2ObjsPut(L, rs ? 'Zmień rozmiar obiektu' : 'Przesuń obiekt'); };
      addEventListener('mousemove', mv); addEventListener('mouseup', up); });
    host.append(el); }); }
function x2FzW() { const f = !XA.sh() && document.querySelector('#gridwrap .fzpane'); return f ? f.offsetWidth : 0; }
function x2AddObj(o) { if (xaRo()) return; const host = XA.sh() ? XA.sh().wrap : $('#gridwrap'); const x = (host ? host.scrollLeft : 0) + x2FzW() + 40, y = (host ? host.scrollTop : 0) + 80; x2ObjsPut([...x2Objs(), { x, y, w: 180, h: 90, ...o }], 'Wstaw obiekt'); toast('Wstawiono – przeciągnij, aby przesunąć; róg zmienia rozmiar; Delete usuwa', 'ok'); }
function x2Image() { const inp = h('input', { type: 'file', accept: 'image/*', style: 'display:none' }); document.body.append(inp); inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, 480 / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); let src = cv.toDataURL('image/jpeg', .6); if (src.length > 60000) src = cv.toDataURL('image/jpeg', .4); if (src.length > 60000) { toast('Obraz za duży – wybierz mniejszy plik', 'warn'); return; } const tot = JSON.stringify(S.settings.objs || {}).length; if (tot + src.length > 150000) { toast('Za dużo obrazów w programie – usuń któryś (limit kopii w chmurze)', 'warn'); return; } x2AddObj({ t: 'img', src, w: Math.min(320, cv.width), h: Math.round(Math.min(320, cv.width) * cv.height / cv.width) }); }; im.src = rd.result; }; rd.readAsDataURL(f); }; inp.click(); }
function x2ShapeMenu(x, y) { const C = ['#4472c4', '#ed7d31', '#70ad47', '#ffc000', '#c00000', '#7030a0'];
  showContext(x, y, [{ hd: 'Kształty' }, { t: '▭ Prostokąt', f: () => x2AddObj({ t: 'rect', c: C[0], txt: '' }) }, { t: '▢ Zaokrąglony prostokąt', f: () => x2AddObj({ t: 'rrect', c: C[2], txt: '' }) }, { t: '◯ Elipsa', f: () => x2AddObj({ t: 'ell', c: C[1], txt: '' }) }, { t: '➜ Strzałka', f: () => x2AddObj({ t: 'arrow', c: C[4], txt: '', h: 50 }) }, { t: '💬 Objaśnienie', f: () => x2AddObj({ t: 'call', c: C[3], txt: 'Uwaga' }) }, { t: '🅰 Pole tekstowe', f: () => x2AddObj({ t: 'text', txt: 'Tekst' }) }, { sep: 1 }, { hd: 'SmartArt' }, { t: 'Proces (3 kroki)', f: () => x2SmartArt('proc') }, { t: 'Lista (3 punkty)', f: () => x2SmartArt('list') }]); }
async function x2SmartArt(kind) { const t = await uiPrompt(kind === 'proc' ? 'SmartArt – Proces: wpisz kroki oddzielone średnikiem' : 'SmartArt – Lista: wpisz punkty oddzielone średnikiem', kind === 'proc' ? 'Wyjazd z P1; Obsługa kursów; Zjazd na postój' : 'Paliwo; Przegląd; Mycie'); if (!t) return;
  const items = t.split(';').map(s => s.trim()).filter(Boolean).slice(0, 8); const host = XA.sh() ? XA.sh().wrap : $('#gridwrap'); if (xaRo()) return; const x0 = (host ? host.scrollLeft : 0) + x2FzW() + 40, y0 = (host ? host.scrollTop : 0) + 80; const C = ['#4472c4', '#5b9bd5', '#70ad47', '#ed7d31', '#ffc000', '#7030a0', '#c00000', '#264478'];
  const L = [...x2Objs()]; items.forEach((s, i) => { if (kind === 'proc') { L.push({ t: 'rrect', c: C[i % 8], txt: s, x: x0 + i * 200, y: y0, w: 160, h: 70 }); if (i < items.length - 1) L.push({ t: 'arrow', c: '#7f7f7f', txt: '', x: x0 + i * 200 + 162, y: y0 + 20, w: 36, h: 30 }); } else L.push({ t: 'rect', c: C[i % 8], txt: s, x: x0, y: y0 + i * 56, w: 260, h: 48 }); });
  x2ObjsPut(L, 'Wstaw SmartArt'); }
/* 21. Wykresy: warstwowy i punktowy (rysowane na płótnie, jak pozostałe) */
function x2Chart(type) { const R = XA.rect(), M = XA.matrix(R); const num = s => { const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return isFinite(v) ? v : null; };
  let pts = []; if (type === 'scatter') { for (const row of M) { const a = num(row[0]), b = num(row[1]); if (a != null && b != null) pts.push([a, b]); } if (!pts.length) { toast('Wykres punktowy: zaznacz 2 kolumny liczb (X i Y)', 'warn'); return; } }
  else { M.forEach((row, i) => { const lb = row.length > 1 ? row[0] : String(i + 1); const v = num(row[row.length - 1]); if (v != null) pts.push([lb, v]); }); if (!pts.length) { toast('Zaznacz liczby (opcjonalnie z etykietami w pierwszej kolumnie)', 'warn'); return; } }
  const W = 760, H = 420, cv = h('canvas', { width: W, height: H, style: 'background:#fff;border:1px solid #ccc;border-radius:6px;max-width:100%' }); const g = cv.getContext('2d'); g.font = '12px Segoe UI'; const P = 50;
  const xs = type === 'scatter' ? pts.map(p => p[0]) : pts.map((p, i) => i), ys = pts.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(0, ...ys), y1 = Math.max(...ys) || 1; const X = v => P + (W - 2 * P) * ((v - x0) / ((x1 - x0) || 1)), Y = v => H - P - (H - 2 * P) * ((v - y0) / ((y1 - y0) || 1));
  g.strokeStyle = '#999'; g.beginPath(); g.moveTo(P, P); g.lineTo(P, H - P); g.lineTo(W - P, H - P); g.stroke(); g.fillStyle = '#555'; for (let k = 0; k <= 5; k++) { const v = y0 + (y1 - y0) * k / 5; g.fillText(String(Math.round(v * 100) / 100), 4, Y(v) + 4); g.strokeStyle = '#eee'; g.beginPath(); g.moveTo(P, Y(v)); g.lineTo(W - P, Y(v)); g.stroke(); }
  if (type === 'area') { g.fillStyle = 'rgba(68,114,196,.45)'; g.strokeStyle = '#4472c4'; g.beginPath(); g.moveTo(X(xs[0]), Y(y0)); pts.forEach((p, i) => g.lineTo(X(xs[i]), Y(p[1]))); g.lineTo(X(xs[xs.length - 1]), Y(y0)); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#333'; pts.forEach((p, i) => { if (pts.length <= 31) g.fillText(String(p[0]).slice(0, 8), X(xs[i]) - 10, H - P + 16); }); }
  else { g.fillStyle = '#ed7d31'; pts.forEach(p => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 5, 0, 7); g.fill(); }); g.fillStyle = '#333'; for (let k = 0; k <= 5; k++) { const v = x0 + (x1 - x0) * k / 5; g.fillText(String(Math.round(v * 100) / 100), X(v) - 10, H - P + 16); } }
  const close = () => ov.remove(); const box = h('div', { class: 'uidlg', style: 'max-width:none' }, h('div', { class: 'uimsg' }, type === 'area' ? 'Wykres warstwowy' : 'Wykres punktowy (X, Y)'), cv, h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { cv.toBlob(b => saveBlob('wykres.png', b)); } }, '💾 Zapisz PNG'), h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov); }
/* 22. Filtr / sortowanie wg ikony komórki (ikony: 📝 komentarz, 🔗 hiperłącze) */
function x2IconOf(r, c) { const f = XA.fmt(r, c); return f.nt ? 'nt' : f.ln ? 'ln' : ''; }
function x2FilterIcon() { const { r, c } = XA.cur(); const ic = x2IconOf(r, c); if (!ic) { toast('Aktywna komórka nie ma ikony (komentarz 📝 / hiperłącze 🔗)', 'warn'); return; } const col = XA.col(c), k = !XA.sh() && col.date ? 'd:' + col.date : col.k;
  XAF.adv = { tab: curTabKey(), conds: [], mode: 'and', icon: { k, ic } }; const sh = XA.sh(); if (sh) ssRefresh(sh); else { XF.on = true; renderGrid(true); } toast('Filtr wg ikony: ' + (ic === 'nt' ? 'komentarz 📝' : 'hiperłącze 🔗'), 'ok'); }
(function () { const ok = x2AdvOk; x2AdvOk = ok; const og = xfFilterRows; xfFilterRows = function (out, p) { let res = og.apply(this, arguments); const F = XAF.adv; if (!F || !F.icon || F.tab !== 'p:' + p.id || !XF.on) return res; const cols = G.cols && G.cols.length ? G.cols : gridCols(p); const col = cols.find(x => (x.date ? 'd:' + x.date : x.k) === F.icon.k); if (!col) return res; const has = row => { if (!row.r) return false; const f = (S.fmt || {})[gridFmtKey(p, row, col)] || {}; return F.icon.ic === 'nt' ? !!f.nt : !!f.ln; }; const keep = res.filter(r => r.sum ? (r.zw ? r.ob.rows.some(x => has({ ob: r.ob, r: x })) : true) : has(r)); const vis = new Set(keep.filter(r => !r.sum).map(r => r.ob)); res = keep.filter(r => !r.sum || vis.has(r.ob)); let prev = null; for (const r of res) { r.first = r.ob !== prev; prev = r.ob; } res.forEach((r, i) => { r.last = !res[i + 1] || res[i + 1].ob !== r.ob; }); return res; };
  const os = ssViewRows; ssViewRows = function (sh, all) { let rows = os.apply(this, arguments); const F = XAF.adv; if (!F || !F.icon || F.tab !== curTabKey() || SSV.off) return rows; const col = sh.cfg.cols().find(x => x.k === F.icon.k); if (!col) return rows; return rows.filter(r => r._new || r.lbl || r._sum || (() => { const f = (S.fmt || {})[sh.fmtKey(r, col)] || {}; return F.icon.ic === 'nt' ? !!f.nt : !!f.ln; })()); }; })();
function x2SortIcon() { const sh = XA.sh(); const { c } = XA.cur(); const col = XA.col(c); if (!sh) { toast('W Pracy kolejność kursów wynika z rozkładu – użyj Filtruj wg ikony', 'ok'); return x2FilterIcon(); } const ic = x2IconOf(XA.cur().r, c) || 'nt';
  const kind = ssKind(sh); XAF.s[kind] = { k: col.k, how: 'icon', val: ic, top: true }; ssRefresh(sh); toast('Komórki z ikoną na górze', 'ok'); }
/* 23. Wypełnij: seria, w górę, w lewo, w prawo (arkusze i Praca) */
function x2Fill(dir) { if (xaRo()) return; const R = XA.rect(), M = XA.matrix(R); const hh = M.length, ww = M[0].length;
  if (dir === 'up') { for (let i = 0; i < hh; i++) M[i] = M[hh - 1].slice(); } else if (dir === 'left') { for (const row of M) row.fill(row[ww - 1]); } else if (dir === 'right') { for (const row of M) row.fill(row[0]); } else if (dir === 'down') { for (let i = 0; i < hh; i++) M[i] = M[0].slice(); }
  XA.write(M); toast('Wypełniono ' + { up: 'w górę', left: 'w lewo', right: 'w prawo', down: 'w dół' }[dir], 'ok'); }
async function x2Series() { if (xaRo()) return; const R = XA.rect(), M = XA.matrix(R); const vert = R.r1 > R.r0 || R.c1 === R.c0; const n = vert ? M.length : M[0].length; if (n < 2) { toast('Zaznacz komórkę startową i komórki do wypełnienia (min. 2)', 'warn'); return; }
  const first = vert ? M[0][0] : M[0][0]; const st = await uiPrompt('Seria – wartość kroku (liczba; dla godzin minuty, np. 30; dla dat dni):', '1'); if (st == null) return; const step = parseFloat(String(st).replace(',', '.')); if (!isFinite(step)) return;
  const t = String(first).trim(); let gen; const tm = /^(\d{1,2}):(\d{2})$/.exec(t), dt = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(t), nm = /^(.*?)(-?\d+(?:[.,]\d+)?)$/.exec(t);
  if (tm) { const m0 = +tm[1] * 60 + +tm[2]; gen = i => { const m = ((Math.round(m0 + step * i) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }; }
  else if (dt) { const d0 = new Date(+dt[3], +dt[2] - 1, +dt[1]); gen = i => { const d = new Date(d0); d.setDate(d.getDate() + step * i); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); }; }
  else if (nm) { const pre = nm[1], v0 = parseFloat(nm[2].replace(',', '.')), dec = (nm[2].split(/[.,]/)[1] || '').length; gen = i => pre + (Math.round((v0 + step * i) * 1e6) / 1e6).toFixed(dec).replace('.', ','); }
  else { toast('Seria: komórka startowa musi zawierać liczbę, godzinę (HH:MM) lub datę (DD.MM.RRRR)', 'warn'); return; }
  const out = vert ? M.map((row, i) => [gen(i)]) : [M[0].map((x, j) => gen(j))]; XA.select(R.r0, R.c0, vert ? R.r1 : R.r0, vert ? R.c0 : R.c1); XA.write(out); XA.select(R.r0, R.c0, R.r1, R.c1); toast('Wypełniono serią (Ctrl+Z cofa)', 'ok'); }
/* ---- rysowanie po renderze: wyróżnienie śledzonych zmian, obiekty, nagłówki ---- */
function x2Post(root) { if (!root) return; root.querySelectorAll('td.xtrk').forEach(td => td.classList.remove('xtrk')); if ((S.track || []).length) { const K = x2TrackKeys(); if (K.size) { const sh = XA.sh();
      if (!sh && root.id === 'gridwrap') { const p = curPraca(); if (p && G.rows && G.cols) { const ci = new Map(); G.cols.forEach((c, j) => { if (c) ci.set(c.date ? 'd:' + c.date : c.k, j); }); const ri = new Map(); G.rows.forEach((x, i) => { if (x && !x.sum && x.r && !ri.has(x.r.uid)) ri.set(x.r.uid, i); });
          for (const k of K) { const [, , u, f] = k.split('|'); const i = ri.get(u), j = ci.get(f); if (i == null || j == null) continue; root.querySelectorAll(`td[data-r="${i}"][data-c="${j}"]`).forEach(td => td.classList.add('xtrk')); } } }
      else if (sh) { const rows = sh.rows, cols = sh.cols; root.querySelectorAll('td[data-r]').forEach(td => { const row = rows[+td.dataset.r], col = cols[+td.dataset.c]; if (!row || !col || row._new || row._sum) return; const k = sh.fmtKey(row, col); if (k && K.has(k)) td.classList.add('xtrk'); }); } } } setTimeout(() => { try { x2ObjsDraw(); } catch (e) { } }, 0); }
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); try { x2Post($('#gridwrap')); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); try { x2Post(this.wrap); } catch (e) { } return r; }; })();
(function () { const o = refreshCells; refreshCells = function () { const r = o.apply(this, arguments); if ((S.track || []).length) setTimeout(() => { try { x2Post($('#gridwrap')); } catch (e) { } }, 30); return r; }; })();
setTimeout(() => { try { document.body.classList.toggle('xnohead', !!S.settings.nohead); document.body.classList.toggle('xnofztop', !!S.settings.nofztop); } catch (e) { } }, 0);
/* ---- przyciski na wstążce ---- */
(function () { const o = xrBuild; xrBuild = function (bar, B) { const fresh = !bar.querySelector('.xrtabs'); const r = o.apply(this, arguments); if (!fresh) return r; try {
  const dd = (label, title, items) => h('button', { class: 'btn sm fb', title, onmousedown: e => e.preventDefault(), onclick: e => { const b = e.currentTarget.getBoundingClientRect(); showContext(b.left, b.bottom + 2, items()); } }, label + ' ▾');
  const grp = (t, ...k) => h('span', { class: 'xrgrp', title: t }, ...k), sep = () => h('span', { class: 'sep' }); const pane = k => bar.querySelector(`.xrpane[data-p="${k}"]`);
  pane('ins').append(sep(), grp('Ilustracje', B('🖼 Obraz', 'Wstaw obraz z pliku', x2Image), h('button', { class: 'btn sm fb', title: 'Kształty i SmartArt', onmousedown: e => e.preventDefault(), onclick: e => { const b = e.currentTarget.getBoundingClientRect(); x2ShapeMenu(b.left, b.bottom + 2); } }, '⬠ Kształty / SmartArt ▾')), sep(), grp('Wykresy', B('Warstwowy', 'Wykres warstwowy', () => x2Chart('area')), B('Punktowy', 'Wykres punktowy (X,Y)', () => x2Chart('scatter'))));
  pane('rev').append(sep(), grp('Sprawdzanie', B('ABC Sprawdź arkusz', 'Sprawdź pisownię całego arkusza', x2Spell), B('Synonimy', 'Słownik synonimów (inne zapisy)', x2Thes), B('Tłumacz', 'Przetłumacz (słownik kolejowy PL–EN–DE)', x2Translate)), sep(), grp('Śledzenie', B('Wyróżniaj zmiany', 'Śledź zmiany: włącz / wyłącz wyróżnianie zmian', () => x2Track()), B('Akceptuj / odrzuć', 'Przejrzyj zmiany', x2TrackReview)));
  pane('view').append(sep(), grp('Pokazywanie', B('Linijka', 'Linijka (cm)', x2Ruler), B('Nagłówki', 'Pokaż / ukryj nagłówki kolumn', x2Headers)), sep(), grp('Okno', B('Podziel', 'Podziel okno na dwa panele', x2Split), B('Rozmieść wszystko', 'Dwa okna obok siebie', x2Arrange), dd('Zablokuj', 'Zablokuj okienka', () => [{ t: 'Zablokuj okienka (do bieżącej kolumny)', f: xrFreeze }, { t: 'Zablokuj górny wiersz', f: x2FreezeTop }, { t: 'Zablokuj pierwszą kolumnę', f: x2FreezeFirst }])), sep(), grp('Makra', B('⏺ Nagraj / ▶ Makra', 'Nagraj, uruchom, usuń makra', x2Macros)));
  pane('dat').append(sep(), grp('Narzędzia danych', dd('Analiza warunkowa', 'Scenariusze, szukaj wyniku', () => [{ t: 'Menedżer scenariuszy…', f: x2Scen }, { t: 'Szukaj wyniku…', f: x2Goal }]), B('Filtr zaawansowany', 'Kilka warunków I / LUB', x2AdvFilter)));
  pane('home').append(sep(), grp('Wypełnij', dd('Wypełnij więcej', 'Wypełnij', () => [{ t: 'W dół', k: 'Ctrl+D', f: () => x2Fill('down') }, { t: 'W prawo', k: 'Ctrl+R', f: () => x2Fill('right') }, { t: 'W górę', f: () => x2Fill('up') }, { t: 'W lewo', f: () => x2Fill('left') }, { t: 'Seria…', f: x2Series }])));
} catch (e) { console.warn('x2', e); } return r; }; })();
/* menu komórki: filtr / sortowanie wg ikony */
(function () { let extra = null; const sc = showContext; showContext = function (x, y, items) { if (extra && Array.isArray(items)) { const ex = extra; extra = null; const i = items.findIndex(it => it && /Przywróć|Wyczyść filtr z kolumny/.test(it.t || '')); items = items.slice(); items.splice(i >= 0 ? i : items.length, 0, ...ex); } return sc.call(this, x, y, items); };
  const of = xaFilterMenu; xaFilterMenu = function () { extra = [{ t: 'Filtruj według ikony zaznaczonej komórki', f: x2FilterIcon }]; try { return of.apply(this, arguments); } finally { extra = null; } };
  const os = xaSortMenu; xaSortMenu = function () { extra = [XA.sh() ? { t: 'Umieść zaznaczoną ikonę komórki na górze', f: x2SortIcon } : { t: 'Pokaż tylko kursy z ikoną zaznaczonej komórki', f: x2FilterIcon }]; try { return os.apply(this, arguments); } finally { extra = null; } }; })();

/* okno podglądu (Rozmieść wszystko): tylko odczyt, bez zapisu */
const X2RO = /[?&]ro=1(&|$)/.test(location.search);
if (X2RO) { const roMsg = () => toast('To okno podglądu (Rozmieść wszystko) – edytuj w głównym oknie', 'warn');
  save = function () { }; xaRo = function () { roMsg(); return true; }; cloudInit = cloudFlush = cloudSave = function () { }; liveInit = function () { };
  (function () { const oA = applyChanges; applyChanges = function () { roMsg(); return 0; }; const P = SimpleSheet.prototype; P.set = function () { roMsg(); return 0; }; })();
  setTimeout(() => { try { document.title = 'PODGLĄD – ' + document.title; document.body.append(h('div', { style: 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:99999;background:#c00000;color:#fff;font:700 12px Segoe UI;padding:3px 14px;border-radius:0 0 8px 8px' }, 'OKNO PODGLĄDU – tylko do odczytu (F5 odświeża)')); } catch (e) { } }, 500); }

window.addEventListener('keydown', e => { const o = e.target && e.target.closest && e.target.closest('.xobj'); if (!o) return; if (e.key === 'Tab') return; e.stopImmediatePropagation(); if ((e.ctrlKey || e.metaKey) && /^[cvxapzy]$/i.test(e.key) && !/^[zy]$/i.test(e.key)) e.preventDefault(); if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); undoRedo(/y/i.test(e.key)); return; } o._x2key && o._x2key(e); }, true);
/* ====================== Pasek narzędzi Szybki dostęp (jak w Excelu 2010) ====================== */
const QAT_CMDS = [
  { id: 'new', t: 'Nowy', i: '🗋', f: () => xpOpen('new') },
  { id: 'open', t: 'Otwórz', i: '📂', f: () => xpOpen('open') },
  { id: 'save', t: 'Zapisz', i: '💾', f: () => { if (typeof X2RO !== 'undefined' && X2RO) { toast('Okno podglądu – zapis tylko w głównym oknie', 'warn'); return; } if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; } save(true); toast('Zapisano', 'ok'); } },
  { id: 'mail', t: 'Wiad. e-mail', i: '✉', f: () => xpOpen('send') },
  { id: 'qprint', t: 'Szybkie drukowanie', i: '🖨', f: () => printView() },
  { id: 'prev', t: 'Wyświetl podgląd wydruku i drukuj', i: '🔍', f: () => xrPreview() },
  { id: 'spell', t: 'Pisownia', i: 'ABC', f: () => x2Spell() },
  { id: 'undo', t: 'Cofnij', i: '↶', f: () => undoRedo(false) },
  { id: 'redo', t: 'Wykonaj ponownie', i: '↷', f: () => undoRedo(true) },
  { id: 'sortA', t: 'Sortuj rosnąco', i: 'A↓Z', f: () => xaSort(1) },
  { id: 'sortZ', t: 'Sortuj malejąco', i: 'Z↓A', f: () => xaSort(-1) },
  { id: 'recent', t: 'Otwórz ostatnio używany plik', i: '🕘', f: () => xpOpen('recent') }];
const QAT_DEF = ['open', 'save', 'qprint', 'undo', 'redo'];
function qatOn() { return Array.isArray(S.settings.qat) ? S.settings.qat : QAT_DEF; }
function qatSet(L, extra) { const old = { q: qatOn().slice(), x: (S.settings.qatX || []).slice() }; const nu = { q: L, x: extra ?? (S.settings.qatX || []) }; const put = o => { S.settings.qat = o.q; S.settings.qatX = o.x; save(); qatDraw(); };
  put(nu); }
function qatUndoMenu(redo, x, y) { const st = redo ? redoStack : undoStack; if (!st.length) { toast(redo ? 'Nie ma czego ponowić' : 'Nie ma czego cofnąć', 'ok'); return; }
  const pl = n => n === 1 ? 'krok' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'kroki' : 'kroków';
  const L = st.slice(-15).reverse(); showContext(x, y, [{ hd: redo ? 'Wykonaj ponownie' : 'Cofnij' }, ...L.map((op, i) => ({ t: (op.label || 'Zmiana') + (i ? `  (${i + 1} ${pl(i + 1)})` : ''), f: () => { let n = 0; for (let k = 0; k <= i; k++) { const before = st.length; undoRedo(redo); if (st.length === before) break; n++; } if (n > 1) { document.querySelectorAll('#toasts > *').forEach(t => t.remove()); toast((redo ? 'Wykonano ponownie: ' : 'Cofnięto: ') + n + ' ' + pl(n), 'ok'); } } }))]); }
function qatRun(id) { const c = QAT_CMDS.find(x => x.id === id); if (c) { try { c.f(); } catch (e) { toast('Nie udało się: ' + c.t, 'warn'); } } }
function qatRunX(s) { const bar = $('#fmtBar'); if (s.p && typeof xrShow === 'function') xrShow(s.p); const pane = bar && bar.querySelector(`.xrpane[data-p="${s.p}"]`); let b = pane ? pane.querySelectorAll('button')[s.i] : null; if (!b || b.title !== s.b) b = bar && [...bar.querySelectorAll('.xrpane button')].find(x => x.title === s.b && x.textContent.trim() === s.t); if (!b) { toast('Polecenie „' + s.t + '” jest niedostępne', 'warn'); return; } b.click(); }
function qatMenu(x, y) { const on = qatOn(); const tog = id => { const L = on.includes(id) ? on.filter(v => v !== id) : QAT_CMDS.map(c => c.id).filter(v => v === id || on.includes(v)); qatSet(L); };
  showContext(x, y, [{ hd: 'Dostosuj pasek narzędzi Szybki dostęp' }, ...QAT_CMDS.map(c => ({ t: (on.includes(c.id) ? '✓ ' : '  ') + c.t, f: () => tog(c.id) })), { sep: 1 },
    { t: 'Więcej poleceń…', f: qatMore }, { t: S.settings.qatBelow ? 'Pokaż powyżej Wstążki' : 'Pokaż poniżej Wstążki', f: () => { S.settings.qatBelow = !S.settings.qatBelow; save(); qatDraw(); } }]); }
function qatMore() { const bar = $('#fmtBar'); if (!bar) return; const all = []; const seen = new Set();
  bar.querySelectorAll('.xrpane').forEach(p => { const tab = ((bar.querySelector(`.xrtab[data-t="${p.dataset.p}"]`) || {}).textContent || p.dataset.p).trim(); p.querySelectorAll('button').forEach((b, i) => { if (!b.title) return; const lbl = (b.textContent.replace(/\s*▾$/, '').trim().length > 2 ? b.textContent.replace(/\s*▾$/, '').trim() : b.title); const key = tab + '|' + lbl; if (seen.has(key)) return; seen.add(key); all.push({ p: p.dataset.p, i, b: b.title, t: b.textContent.trim(), lbl, tab }); }); });
  const close = () => { ov.remove(); gridFocus && gridFocus(); }; const list = h('div', { class: 'xqlist' }); const cur = h('div', { class: 'xqlist xqcur' });
  const draw = () => { const X = S.settings.qatX || []; cur.innerHTML = ''; if (!X.length) cur.append(h('div', { class: 'muted', style: 'padding:6px' }, '(brak dodanych poleceń)')); X.forEach((x, j) => cur.append(h('div', { class: 'xqrow' }, h('span', {}, x.lbl || x.t || x.b), h('button', { class: 'btn sm', onclick: () => { const L = X.slice(); L.splice(j, 1); qatSet(qatOn(), L); draw(); } }, 'Usuń')))); };
  let last = ''; all.forEach(a => { if (a.tab !== last) { list.append(h('div', { class: 'xqhd' }, a.tab)); last = a.tab; } list.append(h('div', { class: 'xqrow' }, h('span', { title: a.b }, a.lbl), h('button', { class: 'btn sm', onclick: () => { const X = S.settings.qatX || []; if (X.some(x => x.b === a.b && x.p === a.p && x.i === a.i)) { toast('To polecenie już jest na pasku', 'ok'); return; } qatSet(qatOn(), [...X, { p: a.p, i: a.i, b: a.b, t: a.t, lbl: a.lbl }]); draw(); toast('Dodano „' + a.lbl + '”', 'ok'); } }, 'Dodaj >>'))); });
  draw(); const box = h('div', { class: 'uidlg', style: 'max-width:min(900px,95vw);width:900px' }, h('div', { class: 'uimsg' }, 'Dostosuj pasek narzędzi Szybki dostęp – więcej poleceń'),
    h('div', { style: 'display:flex;gap:12px' }, h('div', { style: 'flex:1' }, h('b', {}, 'Wybierz polecenia ze wstążki:'), list), h('div', { style: 'flex:1' }, h('b', {}, 'Dodane do paska:'), cur)),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { qatSet(QAT_DEF.slice(), []); draw(); toast('Przywrócono domyślny pasek', 'ok'); } }, 'Resetuj'), h('button', { class: 'btn pri', onclick: close }, 'OK')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov); }
function qatDraw() { const bar = $('#fmtBar'); if (!bar) return; bar.querySelectorAll('.xqat').forEach(x => x.remove()); const tabs = bar.querySelector('.xrtabs'); if (!tabs) return; const on = qatOn();
  const btn = (c, extra) => h('button', { class: 'xqb', title: c.t + (c.id === 'undo' ? ' (Ctrl+Z)' : c.id === 'redo' ? ' (Ctrl+Y)' : ''), onmousedown: e => e.preventDefault(), onclick: () => qatRun(c.id) }, c.i, ...(extra || []));
  const q = h('div', { class: 'xqat' + (S.settings.qatBelow ? ' below' : '') });
  const ORD = ['undo', 'redo', 'qprint', 'save', 'open', 'new', 'mail', 'prev', 'spell', 'sortA', 'sortZ', 'recent']; for (const c of ORD.map(id => QAT_CMDS.find(x => x.id === id))) { if (!on.includes(c.id)) continue; q.append(btn(c)); if (c.id === 'undo' || c.id === 'redo') q.append(h('button', { class: 'xqb xqdd', title: c.id === 'undo' ? 'Cofnij – lista zmian' : 'Wykonaj ponownie – lista', onmousedown: e => e.preventDefault(), onclick: e => { const b = e.currentTarget.getBoundingClientRect(); qatUndoMenu(c.id === 'redo', b.left - 20, b.bottom + 2); } }, '▾')); }
  for (const s of S.settings.qatX || []) q.append(h('button', { class: 'xqb xqx', title: s.b, onmousedown: e => e.preventDefault(), onclick: () => qatRunX(s) }, (s.lbl || s.t || s.b).replace(/\s*▾$/, '').slice(0, 16)));
  q.append(h('button', { class: 'xqb xqcfg', title: 'Dostosuj pasek narzędzi Szybki dostęp', onmousedown: e => e.preventDefault(), onclick: e => { const b = e.currentTarget.getBoundingClientRect(); qatMenu(b.left, b.bottom + 2); } }, '▾'));
  if (S.settings.qatBelow) bar.append(q); else tabs.prepend(q);
  qatState(); }
function qatState() { document.querySelectorAll('.xqat .xqb').forEach(b => { if (/^Cofnij/.test(b.title) && !b.classList.contains('xqdd')) b.disabled = !undoStack.length; if (/^Wykonaj ponownie/.test(b.title) && !b.classList.contains('xqdd')) b.disabled = !redoStack.length; }); }
(function () { const o = xrBuild; xrBuild = function (bar, B) { const fresh = !bar.querySelector('.xrtabs'); const r = o.apply(this, arguments); if (fresh) try { qatDraw(); } catch (e) { console.warn('qat', e); } return r; }; })();
(function () { const o = undoRedo; undoRedo = function () { const r = o.apply(this, arguments); try { qatState(); } catch (e) { } return r; }; })();
setInterval(() => { try { qatState(); } catch (e) { } }, 700);
(function () { const o = save; save = function () { const r = o.apply(this, arguments); try { qatState(); } catch (e) { } return r; }; })();
(function () { if (typeof liveApply !== 'function') return; const o = liveApply; liveApply = function () { const r = o.apply(this, arguments); try { qatDraw(); } catch (e) { } return r; }; })();
/* Aplikacja na pulpit (ikonka z herbem POLREGIO) – instalacja jak program */
let X2_INST = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); X2_INST = e; }); addEventListener('appinstalled', () => { X2_INST = null; toast('Zainstalowano aplikację „Dyspozytor Trakcji PRS Gdynia” – ikonka jest na pulpicie i w menu Start', 'ok'); });
async function x2Install() { if (matchMedia('(display-mode: standalone)').matches) { toast('Program już działa jako aplikacja', 'ok'); return; }
  if (X2_INST) { X2_INST.prompt(); try { await X2_INST.userChoice; } catch (e) { } X2_INST = null; return; }
  uiChoice('Instalacja aplikacji z ikonką na pulpicie:\n\n1. Otwórz program w Chrome lub Edge pod adresem:\n   mcpelle.github.io/Dyspozytor-trakcji\n2. Kliknij ikonkę ⊕ „Zainstaluj” po prawej stronie paska adresu\n   (albo menu ⋮ → „Przesyłaj, zapisz i udostępnij” → „Zainstaluj stronę jako aplikację”).\n3. Potwierdź „Zainstaluj” – na pulpicie pojawi się ikonka z herbem POLREGIO.\n\nProgram działa tak samo i na tych samych danych.', [{ t: 'OK', v: 1, pri: true }]); }
(function () { const o = xrBuild; xrBuild = function (bar, B) { const fresh = !bar.querySelector('.xrtabs'); const r = o.apply(this, arguments); if (fresh) try { const v = bar.querySelector('.xrpane[data-p="view"]'); if (v) v.append(h('span', { class: 'sep' }), h('span', { class: 'xrgrp', title: 'Aplikacja' }, B('📲 Zainstaluj aplikację', 'Ikonka z herbem POLREGIO na pulpicie – program w osobnym oknie', x2Install))); } catch (e) { } return r; }; })();

/* ---------- Niezatwierdzony wpis w arkuszach (Sytuacja, Liczniki, PK+PH, PALIWO…) – ochrona przy zaniku prądu ---------- */
const X2_DRAFT = 'pracaSA.draft2';
function x2DraftWrite(sh) {
  const e = sh && sh.ed; if (!e || !e.inp || (typeof X2RO !== 'undefined' && X2RO)) return;
  try {
    const v = e.inp.value, orig = String(sh.val(e.row, e.col) ?? '');
    if (v.trim() === orig.trim()) { x2DraftClear(); return; }
    let fk = null; try { fk = sh.fmtKey(e.row, e.col); } catch (er) { }
    const dj = JSON.stringify({ t: Date.now(), tab: curTabKey(), fk, r: sh.rows.indexOf(e.row), c: sh.cols.indexOf(e.col), v, orig, nm: sh.cfg.name || '' }); durKV(X2_DRAFT, dj); localStorage.setItem(X2_DRAFT, dj);
  } catch (er) { }
}
function x2DraftClear() { try { localStorage.removeItem(X2_DRAFT); } catch (e) { } durKV(X2_DRAFT, null); }
(() => {
  const P = SimpleSheet.prototype, oE = P.edit, oC = P.commit, oX = P.cancel;
  P.edit = function (initial) { const r = oE.apply(this, arguments); const e = this.ed; if (e && e.inp && !e.inp._x2d) { e.inp._x2d = 1; e.inp.addEventListener('input', () => x2DraftWrite(this)); if (initial != null) x2DraftWrite(this); } return r; };
  P.commit = function () { const had = !!this.ed; const r = oC.apply(this, arguments); if (had && !(typeof X2RO !== 'undefined' && X2RO)) durClearSoon(X2_DRAFT, () => x2DraftClear()); return r; };
  P.cancel = function () { if (this.ed && !(typeof X2RO !== 'undefined' && X2RO)) durClearSoon(X2_DRAFT, () => x2DraftClear()); return oX.apply(this, arguments); };
})();
async function x2DraftBoot() {
  let d = null; try { d = JSON.parse(localStorage.getItem(X2_DRAFT) || 'null'); } catch (e) { }
  if (!d || !d.tab) return; if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; if (typeof X2RO !== 'undefined' && X2RO) return;
  const ok0 = sheetTabsAll().map(x => x.k || x.key || x).includes(d.tab); if (!ok0) { x2DraftClear(); return; }
  if (curTabKey() !== d.tab) { openTab(d.tab); await new Promise(r => setTimeout(r, 400)); }
  let sh = SimpleSheet.active; if (!sh || !sh.rows) return;
  let row = null, col = null;
  if (d.fk) for (const rw of sh.rows) { for (const cl of sh.cols) { let k = null; try { k = sh.fmtKey(rw, cl); } catch (e) { } if (k === d.fk) { row = rw; col = cl; break; } } if (row) break; }
  if (!row) { row = sh.rows[d.r]; col = sh.cols[d.c]; }
  if (!row || !col || !sh.canEdit(row, col)) { x2DraftClear(); return; }
  const now = String(sh.val(row, col) ?? '').trim(), v = String(d.v || '').trim();
  if (now === v || now !== String(d.orig || '').trim()) { x2DraftClear(); return; } // już wpisane albo komórka zmieniona w międzyczasie – nie nadpisuj
  const ok = await uiConfirm(`Przy ostatnim zamknięciu programu (${fmtWhen(d.t)}) wpisywałeś i nie zatwierdziłeś:\n„${d.v}”\n(${d.nm || 'arkusz'})\n\nWpisać to teraz?`);
  x2DraftClear(); if (!ok) return;
  if (curTabKey() !== d.tab) { openTab(d.tab); await new Promise(r => setTimeout(r, 300)); }
  sh = SimpleSheet.active; if (!sh || !sh.wrap || !sh.wrap.isConnected) return; row = null; col = null;
  if (d.fk) for (const rw of sh.rows) { for (const cl of sh.cols) { let k = null; try { k = sh.fmtKey(rw, cl); } catch (e) { } if (k === d.fk) { row = rw; col = cl; break; } } if (row) break; }
  if (!row) { row = sh.rows[d.r]; col = sh.cols[d.c]; } if (!row || !col || !sh.canEdit(row, col)) { toast('Nie udało się wpisać – komórka zmieniła się', 'warn'); return; }
  sh.set([{ row, col, v }], (d.nm || 'Arkusz') + ': przywrócony niezatwierdzony wpis');
  const ri = sh.rows.indexOf(row), ci = sh.cols.indexOf(col); if (ri >= 0 && ci >= 0) try { sh.setSel(ri, ci); } catch (e) { }
  toast('Wpisano: ' + v, 'ok');
}
(() => { const o = draftBootCheck; draftBootCheck = async function () { try { await DUR_READY; } catch (e) { } await o.apply(this, arguments); await x2DraftBoot().catch(e => console.warn(e)); }; })();

/* ---------- Zapis odporny na zanik prądu: kopia w IndexedDB z wymuszonym zapisem na dysk (localStorage w Chrome trafia na dysk dopiero po kilku sekundach) ---------- */
let DUR_DB = null, DUR_LBASE = null, DUR_SYNC = null, DUR_REC = null;
function durClearSoon(key, fn) { const was = localStorage.getItem(key); setTimeout(() => { if (localStorage.getItem(key) === was) { if (saveT) setTimeout(() => durClearSoon(key, fn), 200); else fn(); } }, 400); }
function durOpen() { if (DUR_DB) return DUR_DB; DUR_DB = new Promise((res, rej) => { try { const q = indexedDB.open('pracaSA.dur', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); } catch (e) { rej(e); } }); DUR_DB.catch(() => { DUR_DB = null; }); return DUR_DB; }
function durPut(k, v) { if (typeof X2RO !== 'undefined' && X2RO) return Promise.resolve(); return durOpen().then(db => new Promise(res => { let tx; try { tx = db.transaction('kv', 'readwrite', { durability: 'strict' }); } catch (e) { tx = db.transaction('kv', 'readwrite'); } const st = tx.objectStore('kv'); v == null ? st.delete(k) : st.put(v, k); tx.oncomplete = tx.onerror = tx.onabort = () => res(); })).catch(() => { }); }
let DUR_Q = Promise.resolve(), DUR_PEND = null, DUR_RUN = false, DUR_BOOTED = false;
function durFlush() { if (DUR_RUN || !DUR_BOOTED) return; DUR_RUN = true; (async () => { while (DUR_PEND) { const r = DUR_PEND; DUR_PEND = null; await DUR_Q; await durPut('S', r); } DUR_RUN = false; })(); }
function durSave(t, js) { if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; DUR_PEND = { t, j: js, sync: DUR_SYNC }; durFlush(); }
function durKV(k, v) { DUR_Q = DUR_Q.then(() => durPut(k, v)); }
function durGet(k) { return durOpen().then(db => new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); })).catch(() => null); }
async function durBoot() {
  if (typeof X2RO !== 'undefined' && X2RO) return; if (/#podglad=/.test(location.hash)) return;
  if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r, { once: true }));
  await new Promise(r => setTimeout(r, 0));
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  const rec = await durGet('S');
  if (rec) for (const k of [DRAFT_KEY, X2_DRAFT]) { const v = await durGet(k); try { if (v) { if (localStorage.getItem(k) !== v) localStorage.setItem(k, v); } else if (localStorage.getItem(k)) localStorage.removeItem(k); } catch (e) { } }
  try { DUR_LBASE = await durGet('LBASE'); } catch (e) { }
  DUR_REC = rec;
  if (!rec || !rec.j) return;
  const lt = (typeof BOOT_LS_T !== 'undefined' && BOOT_LS_T) || 0;
  if (rec.t > lt) {
    try { if (rec.sync && rec.sync.k) localStorage.setItem(rec.sync.k, rec.sync.v); } catch (e) { }
    const g = 'pracaSA.durReload'; if (sessionStorage.getItem(g) === String(rec.t)) return; sessionStorage.setItem(g, String(rec.t));
    try { clearTimeout(saveT); saveT = null; localStorage.setItem(LS_KEY, rec.j); } catch (e) { try { const x = JSON.parse(rec.j); if (x && x.v === 1) { BOOT_LS_T = rec.t; applyLoadedState(x); DUR_PEND = rec; toast('Pamięć przeglądarki pełna – dane wczytane z zapasowej bazy na dysku. Zrób kopię do pliku.', 'warn'); } } catch (e2) { } return; }
    save = function () { }; clearTimeout(saveT); saveT = null; // do przeładowania nic nie może nadpisać właśnie przywróconego (nowszego) zapisu starszym stanem
    location.reload();
    await new Promise(() => { });
  }
}
const DUR_READY = durBoot().catch(e => console.warn(e)).finally(() => { DUR_BOOTED = true; if (!DUR_PEND) try { const raw = localStorage.getItem(LS_KEY); const lt = raw ? (JSON.parse(raw)._t || 0) : 0; if (raw && (!DUR_REC || lt >= DUR_REC.t)) DUR_PEND = { t: lt, j: raw, sync: DUR_SYNC }; } catch (e) { } durFlush(); });

/* praca na żywo startuje dopiero po odtworzeniu danych z dysku (inaczej starszy stan mógłby pójść na serwer) */
(() => { if (typeof liveInit !== 'function') return; const o = liveInit; liveInit = function () { const a = arguments, t = this; return Promise.resolve(DUR_READY).catch(() => { }).then(() => o.apply(t, a)); }; })();

/* ---------- Ten sam pasek (Cofnij, Ponów, Szukaj, Zapisz do Excela, Więcej, Aa Formatowanie) + wstążka na KAŻDEJ zakładce, w każdym miesiącu ---------- */
function x2TbInit() {
  const tb = $('#gridTools'); if (!tb || tb.dataset.x2) return; tb.dataset.x2 = 1;
  const P = ['fillObieg', 'copyPrevDay', 'acceptProposals', 'toggleTag', 'togglePlanEdit'];
  tb.querySelectorAll('button').forEach(b => { const oc = b.getAttribute('onclick') || ''; if (P.some(p => oc.startsWith(p))) b.classList.add('ponly'); });
  tb.querySelectorAll('button').forEach(b => { if ((b.getAttribute('onclick') || '').startsWith('exportExcel')) b.setAttribute('onclick', 'x2TbExport()'); });
  tb.querySelectorAll('.fsz,.legend').forEach(x => x.classList.add('ponly'));
  // separatory między ukrytymi przyciskami
  [...tb.children].forEach(x => { if (x.classList.contains('sep')) x.classList.add('psep'); });
}
function x2TbExport() { return (S.view === 'grid' && !curTabKey().startsWith('p:') && !(typeof XA !== 'undefined' && XA.allTabs)) ? x2ExportSheet() : exportExcel(); }
async function x2ExportSheet() {
  const k = curTabKey(); if (/^[yl]:/.test(k)) return sytuExport(monthOfKey(k) || k.slice(2, 9), [k[0], k.slice(2)]);
  if (!window.ExcelJS) { toast('Brak biblioteki ExcelJS', 'err'); return; }
  const sh = SimpleSheet.active; if (!sh || !sh.wrap || !sh.wrap.isConnected) { toast('Brak arkusza do zapisania', 'warn'); return; }
  const t = (sheetTabsAll().find(x => (x.key || x.k) === k) || {}).title || sh.cfg.name || 'Arkusz';
  const nm = String(t).replace(/<[^>]+>/g, ' ').replace(/[\\/*?:\[\]]/g, '.').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Arkusz';
  let PRE = null; if (typeof pgPages === 'function' && (pgKind(k) === 'gen' || pgKind(k) === 'xt')) { /* 10.36: także Zmiany, Przekroczenia, Taśmy */ try { PRE = await pgPages(k, true); } catch (e) { PRE = null; } } /* kartki z widoku PRZED budową arkusza Excela */
  const wb = new ExcelJS.Workbook(); wb.creator = 'Dyspozytor Trakcji PRS Gdynia'; wb.created = new Date();
  XL_HINTS = []; let ws = null; try { ws = xlSheetFromView(wb, sh, nm, [{ t: xlTitleOf(sh) || String(sh.cfg.name || nm) }]); } finally { XL_HINTS = null; }
  if (!ws) { toast('Nie udało się utworzyć arkusza', 'err'); return; }
  let xrOk = false; if (PRE && PRE.pages.length && typeof kkSwap === 'function') try { xrOk = !!(await kkSwap(wb, ws, PRE.pages.map(p => p.html), PRE.land)); } catch (e) { } /* 10.36: kopia kartki 1:1 */
  if (!xrOk && PRE && PRE.pages.length) xlPrintPages(wb, ws, PRE.pages, PRE.land); /* 10.22: druk z Excela = te same kartki co PDF i wydruk */
  if (typeof xlWmAll === "function") await xlWmAll(wb); const buf = await wb.xlsx.writeBuffer();
  const mk = (typeof monthOfKey === 'function' && monthOfKey(k)) || todayIso().slice(0, 7); const tb = sheetTabsAll().find(x => (x.key || x.k) === k) || {};
  const MR = /(?<!\p{L})(STYCZE[ŃN]|LUTY|MARZEC|KWIECIE[ŃN]|MAJ|CZERWIEC|LIPIEC|SIERPIE[ŃN]|WRZESIE[ŃN]|PA[ŹZ]DZIERNIK|LISTOPAD|GRUDZIE[ŃN])(?!\p{L})|\b20\d\d\b/giu; const lb = String(tb.t || nm).replace(/<[^>]+>/g, ' ').replace(/\([^)]*\)?/g, ' ').replace(MR, ' ').replace(/\s+/g, ' ').trim() || 'Arkusz';
  const ok = await saveBlob(dlName(`${lb.charAt(0) + (/^PK/.test(lb) ? lb.slice(1) : lb.slice(1).toLowerCase())} ${monTxt(mk)}`, 'xlsx'), new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  if (ok) { toast('Zapisano do Excela: ' + nm, 'ok'); logChange('Eksport do Excela: ' + nm); }
}
function x2SheetMore(ev) {
  const r = (ev.currentTarget || ev.target).getBoundingClientRect();
  const own = document.querySelector('#sheethost [data-act$="-more"]');
  if (own) { const st = own.getAttribute('style') || ''; own.setAttribute('style', `display:inline-block!important;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;opacity:0;z-index:-1`);
    try { own.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: r.left + 2, clientY: r.top + 2 })); if (!document.querySelector('.ctx')) own.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: r.left + 2, clientY: r.top + 2 })); } finally { own.setAttribute('style', st); }
    if (document.querySelector('.ctx')) return; }
  showContext(r.left, r.bottom + 4, [
    { hd: 'Arkusz' },
    { t: 'Znajdź…', k: 'Ctrl+F', f: () => xrFind('find') }, { t: 'Zamień…', k: 'Ctrl+H', f: () => xrFind('rep') }, { t: 'Przejdź do…', k: 'Ctrl+G', f: () => xrFind('goto') },
    { t: 'Zapisz do Excela', k: '', f: () => x2ExportSheet() }, { t: 'Pobierz PDF (te same kartki co wydruk)', k: '', f: () => (xtIs(curTabKey()) ? xtPdf(curTabKey()[0]) : pgPdf()) }, { t: 'Drukuj / podgląd wydruku', k: 'Ctrl+P', f: () => xrPreview() },
    { t: 'Kopie zapasowe…', k: '', f: () => showBackups() }]);
}
(() => {
  const oR = renderSheet; renderSheet = function () { const r = oR.apply(this, arguments); try { x2TbInit(); const isP = curTabKey().startsWith('p:'); document.body.classList.toggle('ssmode', !isP); $('#gridTools').style.display = ''; } catch (e) { } return r; };
  const oS = openSearch; openSearch = function () { if (S.view === 'grid' && !curTabKey().startsWith('p:') && XA.sh()) return xrFind('find'); return oS.apply(this, arguments); };
  const oM = simpleMore; simpleMore = function (ev) { if (S.view === 'grid' && !curTabKey().startsWith('p:')) return x2SheetMore(ev); return oM.apply(this, arguments); };
})();

(() => { if (typeof cloudInit === 'function') { const o = cloudInit; cloudInit = function () { const a = arguments; return Promise.resolve(DUR_READY).catch(() => { }).then(() => o.apply(this, a)); }; }
  if (typeof safeBootCheck === 'function') { const o2 = safeBootCheck; safeBootCheck = function () { const a = arguments; return Promise.resolve(DUR_READY).catch(() => { }).then(() => o2.apply(this, a)); }; } })();
/* Łatka 10: „⋯ Więcej” – wspólna część na KAŻDEJ zakładce (jeden mechanizm): Znajdź, Drukuj, Excel, Kopie zapasowe, Szukaj poleceń, Skróty, Tryb prosty/pełny.
   Pozycje, które zakładka już ma, nie powtarzają się. */
function moreCommon(items) {
  const isP = curTabKey().startsWith('p:');
  const have = new Set((items || []).filter(x => x && typeof x.t === 'string').map(x => x.t.replace(/[^\p{L} ]/gu, '').trim().split(' ')[0].toLowerCase()));
  const C = [
    { t: 'Znajdź…', k: 'Ctrl+F', f: () => isP ? openSearch() : xrFind('find') },
    { t: 'Drukuj / podgląd wydruku', k: 'Ctrl+P', f: () => xrPreview() },
    { t: 'Zapisz do Excela', k: '', f: () => isP ? exportExcel() : x2ExportSheet() },
    { t: 'Kopie zapasowe…', k: '', f: () => showBackups() },
    { t: 'Szukaj poleceń', k: 'Ctrl+K', f: () => openPalette() },
    { t: 'Wszystkie skróty klawiszowe', k: 'F1', f: () => showHelp() },
    { t: simpleOn() ? 'Tryb pełny (wszystkie przyciski na wierzchu)' : 'Tryb prosty (mniej przycisków)', k: '', f: () => simpleSet(!simpleOn()) }]
    .filter(x => !have.has(x.t.replace(/[^\p{L} ]/gu, '').trim().split(' ')[0].toLowerCase()));
  return C.length ? [...items, { sep: 1 }, { hd: 'Na każdej zakładce' }, ...C] : items;
}
(() => {
  const oM = simpleMore;
  simpleMore = function (ev) {
    const sc0 = showContext; let done = false;
    const w = function (x, y, items) { if (!done && Array.isArray(items)) { done = true; try { items = moreCommon(items); } catch (e) { } } return sc0.call(this, x, y, items); };
    showContext = w;
    try { return oM.apply(this, arguments); } finally { if (showContext === w) showContext = sc0; }
  };
})();
