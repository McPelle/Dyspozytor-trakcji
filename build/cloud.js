'use strict';
/* ======================================================================
   ZAPIS NA KONCIE (wersja online) + pobieranie plików + okienka w programie
   W pliku lokalnym (bez platformy) wszystko działa jak dotąd: localStorage + zwykłe pobieranie.
   Dane online: prywatny obszar użytkownika data/users/<id>/ – po jednym dokumencie na pracę + „core”.
   ====================================================================== */
const CLOUD = { db: null, base: '', busy: false, again: false, last: {}, ready: false, t: null };
const hasPlatform = () => typeof window.claude === 'object' && window.claude && typeof window.claude.use === 'function';

function setCloudInd(txt, cls) { const el = $('#cloudInd'); if (el) { el.textContent = txt; el.className = 'cloudind ' + (cls || ''); } }

function stateParts(s) {
  const core = {}; for (const k in s) if (k !== 'prace' && k !== 'rawPlans') core[k] = s[k];
  core.log = (s.log || []).slice(0, 120); core.praceIds = s.prace.map(p => p.id);
  const parts = { core };
  for (const p of s.prace) parts['praca-' + safeSeg(p.id)] = p;
  return parts;
}
const safeSeg = x => String(x).replace(/[^A-Za-z0-9_\-.~:@+]/g, '_');

function applyLoadedState(ns) {
  if (!ns || ns.v !== 1 || !Array.isArray(ns.prace) || !ns.prace.length || !ns.prace.every(p => p && Array.isArray(p.obiegi) && p.cells && typeof p.cells === 'object')) throw new Error('kopia jest uszkodzona lub niepełna – nic nie zmieniono');
  ns = JSON.parse(JSON.stringify(ns));
  // F4: starsza kopia (sprzed czyszczenia nazwisk) – usuń tylko nazwiska maszynistów, NIE kasuj paliwa ani dziennika
  if (!ns.noNames1) { for (const p of ns.prace) for (const ob of p.obiegi || []) for (const r of ob.rows || []) { r.m1 = ''; r.m2 = ''; delete r.mx; } ns.drivers = []; ns.fuel = (ns.fuel || []).map(f => ({ ...f, masz: '' })); ns.noNames1 = true; }
  const st = load(ns, true); const P = prepState(st); S = P; if (typeof DATA_REV !== 'undefined') DATA_REV++;
  try { undoStack.length = 0; redoStack.length = 0; MECH.invalidate(); } catch (e) {}
  try { renderAll(); } catch (e) { console.warn(e); }
  try { applyGfs(); showView(S.view || 'grid'); } catch (e) { console.warn(e); }
}

async function cloudInit() {
  if (!hasPlatform()) return;
  if (/#podglad=/i.test(location.hash || '') || (typeof LIVE !== 'undefined' && LIVE.mode === 'view')) return; // podgląd na żywo – nie zapisuj cudzej pracy na swoim koncie
  setCloudInd('łączenie z kontem…', 'wait');
  let db = null, user = null;
  try { [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); } catch (e) { }
  if (!db || !user) { setCloudInd('zapis tylko w tej przeglądarce', 'warn'); return; }
  let id = null; try { id = await user.id(); } catch (e) { }
  if (!id) { setCloudInd('zaloguj się, aby zapisywać na koncie', 'warn'); return; }
  CLOUD.db = db; CLOUD.base = 'data/users/' + id;
  const tm = setTimeout(() => setCloudInd('konto nieosiągalne – zapis lokalny, ponowię', 'warn'), 10000);
  try {
    const cs = await db.doc(CLOUD.base + '/core').get();
    if (cs.exists) {
      const body = cs.data(); const core = JSON.parse(body.json);
      if (!(typeof LIVE !== 'undefined' && LIVE.mode !== 'off') && (core._e || core._t || 0) > (S._fresh ? 0 : (S._e || 0))) {
        const prace = [];
        for (const pid of core.praceIds || []) {
          const sn = await db.doc(CLOUD.base + '/praca-' + safeSeg(pid)).get();
          if (sn.exists) prace.push(JSON.parse(sn.data().json));
        }
        if (prace.length && prace.length === (core.praceIds || []).length) {
          try { if (typeof snapPut === 'function') await snapPut('r', 'stan sprzed wczytania z konta'); } catch (e) { }
          const ns = { ...core, prace }; delete ns.praceIds;
          if (!(typeof LIVE !== 'undefined' && LIVE.mode !== 'off')) { applyLoadedState(ns);
          toast('Wczytano dane z Twojego konta', 'ok'); }
        }
      }
    }
    clearTimeout(tm);
    CLOUD.ready = true;
    await cloudFlush();
    setCloudInd('zapisane na koncie', 'ok');
  } catch (e) {
    clearTimeout(tm); console.warn('db', e);
    setCloudInd('błąd zapisu na koncie – dane w przeglądarce', 'warn');
  }
}

/* zapis tylko zmienionych części, jedna operacja naraz na dokument, zbiorczo po pauzie */
function cloudSave() {
  if (!CLOUD.db || !CLOUD.ready) return;
  clearTimeout(CLOUD.t); CLOUD.t = setTimeout(cloudFlush, 1500);
  setCloudInd('zapisywanie…', 'wait');
}
async function cloudFlush() {
  if (!CLOUD.db || (typeof LIVE !== 'undefined' && LIVE.mode === 'view')) return;
  if (CLOUD.busy) { CLOUD.again = true; return; }
  CLOUD.busy = true;
  try {
    const parts = stateParts(S);
    for (const [k, v] of Object.entries(parts)) {
      const json = JSON.stringify(v);
      if (CLOUD.last[k] === json) continue;
      if (json.length > 250000) { toast(`Część danych „${k}” jest za duża do zapisu na koncie (${Math.round(json.length / 1024)} KB)`, 'err'); continue; }
      let tries = 0;
      for (;;) {
        try { await CLOUD.db.doc(CLOUD.base + '/' + k).set({ json, t: Date.now() }); CLOUD.last[k] = json; break; }
        catch (e) {
          if (e && e.code === 'unavailable' && tries++ < 1) { await new Promise(r => setTimeout(r, 800 + Math.random() * 800)); continue; }
          throw e;
        }
      }
    }
    setCloudInd('zapisane na koncie ' + new Date().toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit' }), 'ok');
  } catch (e) {
    console.warn('db save', e);
    setCloudInd(e && e.code === 'quota_exceeded' ? 'brak miejsca na koncie' : 'nie zapisano na koncie – ponowię', 'warn');
    clearTimeout(CLOUD.t); CLOUD.t = setTimeout(cloudFlush, 8000);
  } finally {
    CLOUD.busy = false;
    if (CLOUD.again) { CLOUD.again = false; setTimeout(cloudFlush, 300); }
  }
}

/* pobieranie pliku: online przez platformę, lokalnie zwykłym linkiem */
/* „Zapisz jako…” – użytkownik sam wybiera miejsce na komputerze (pulpit, dowolny folder).
   Okno trzeba otworzyć zaraz po kliknięciu (przed długim przygotowaniem pliku) – stąd pickSaveTarget(). */
let SAVE_TARGET = null;
const SAVE_TYPES = { pdf: ['Dokument PDF', 'application/pdf'], xlsx: ['Skoroszyt Excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], json: ['Plik JSON', 'application/json'], html: ['Strona HTML', 'text/html'], csv: ['Plik CSV', 'text/csv'] };
async function pickSaveTarget(name) {
  if (hasPlatform() || typeof window.showSaveFilePicker !== 'function') return null; // brak okna → zwykłe pobieranie
  const ext = (String(name).match(/\.([a-z0-9]+)$/i) || [])[1] || ''; const t = SAVE_TYPES[ext.toLowerCase()];
  let fh; try { fh = await window.showSaveFilePicker({ suggestedName: name, startIn: 'desktop', id: 'dyspozytor-' + (ext || 'plik'), types: t ? [{ description: t[0], accept: { [t[1]]: ['.' + ext] } }] : undefined }); }
  catch (e) { if (e && e.name === 'AbortError') return 'cancel'; return null; }
  /* Łatka 10.10: od razu poprawny plik „w trakcie tworzenia” – nigdy pusty (pusty PDF/Excel = „plik uszkodzony”) */
  try { const b = await placeholderBlob(ext, false); if (b && fh && typeof fh.createWritable === 'function') { const w = await fh.createWritable(); await w.write(b); await w.close(); } } catch (e) { }
  return fh;
}
/* mały, poprawny plik z informacją (PDF albo Excel) – zanim gotowy plik zastąpi go w tym samym miejscu */
async function placeholderBlob(ext, failed) {
  ext = String(ext || '').toLowerCase();
  const L = failed ? ['Nie udalo sie utworzyc tego pliku.', 'Pobierz go jeszcze raz w programie Dyspozytor Trakcji PRS Gdynia', '(przycisk: Pobierz PDF / Excel).']
    : ['Ten plik jest jeszcze tworzony w programie Dyspozytor Trakcji PRS Gdynia.', 'Zamknij go i otworz ponownie, gdy w programie pojawi sie napis „Zapisano”.', 'Caly miesiac moze potrwac okolo minuty.'];
  if (ext === 'pdf') {
    const txt = L.map(x => x.replace(/[„”]/g, '"').replace(/[()\\]/g, '').replace(/[^\x20-\x7e]/g, '')); const cs = 'BT /F1 13 Tf 50 780 Td 18 TL ' + txt.map(x => `(${x}) Tj T*`).join(' ') + ' ET';
    const enc = new TextEncoder(); let out = '%PDF-1.4\n'; const off = []; const ob = (n, b) => { off[n] = enc.encode(out).length; out += `${n} 0 obj\n${b}\nendobj\n`; };
    ob(1, '<< /Type /Catalog /Pages 2 0 R >>'); ob(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    ob(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>');
    ob(4, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`); ob(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const xr = enc.encode(out).length; out += 'xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map(n => String(off[n]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
    return new Blob([out], { type: 'application/pdf' });
  }
  if (ext === 'xlsx' && window.ExcelJS) { const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet(failed ? 'BLAD' : 'TRWA'); L.forEach((x, i) => { const c = ws.getCell(i + 1, 1); c.value = x; c.font = { name: 'Calibri', size: 14, bold: i === 0 }; }); ws.getColumn(1).width = 90;
    return new Blob([await wb.xlsx.writeBuffer()], { type: SAVE_TYPES.xlsx[1] }); }
  return null;
}
/* plik wybrany w „Zapisz jako”, ale nie zapisany (błąd / anulowanie): usuń go, a gdy się nie da – zostaw jasną informację */
async function saveTargetLeft(fh, name) {
  if (!fh) return; try { if (typeof fh.remove === 'function') { await fh.remove(); return; } } catch (e) { }
  try { const ext = (String(name || fh.name || '').match(/\.([a-z0-9]+)$/i) || [])[1]; const b = await placeholderBlob(ext, true); if (b) { const w = await fh.createWritable(); await w.write(b); await w.close(); } } catch (e) { }
}
async function saveBlob(name, blob) {
  let tgt = null; if (SAVE_TARGET && (!SAVE_TARGET.__for || SAVE_TARGET.__for === name)) { tgt = SAVE_TARGET; SAVE_TARGET = null; } // cel z okna „Zapisz jako” – tylko dla tego pliku
  if (!tgt && !hasPlatform() && typeof window.showSaveFilePicker === 'function' && navigator.userActivation && navigator.userActivation.isActive) tgt = await pickSaveTarget(name);
  if (tgt === 'cancel') { toast('Anulowano zapis pliku', 'warn'); return false; }
  if (tgt && typeof tgt.createWritable === 'function') {
    try { const w = await tgt.createWritable(); await w.write(blob); await w.close(); return true; }
    catch (e) { toast('Nie udało się zapisać w wybranym miejscu (plik może być otwarty w innym programie, np. Acrobat albo Excel – zamknij go) – zapisuję do Pobranych', 'warn'); }
  }
  if (hasPlatform()) {
    let dl = null; try { dl = await claude.use('downloads'); } catch (e) { }
    if (dl) {
      try { await dl.save({ filename: name, data: blob }); return true; }
      catch (e) { toast(e && e.code === 'declined' ? 'Anulowano zapis pliku' : 'Nie udało się zapisać pliku' + (e && e.code ? ' (' + e.code + ')' : ''), 'warn'); return false; }
    }
  }
  const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 15000);
  if (typeof window.showSaveFilePicker !== 'function' && S.settings && !S.settings.dlAskHint) { S.settings.dlAskHint = 1; try { save(); } catch (e) { }
    const ff = /firefox/i.test(navigator.userAgent), sf = !ff && /safari/i.test(navigator.userAgent) && !/chrome|chromium|edg/i.test(navigator.userAgent);
    setTimeout(() => uiDialog('Plik „' + name + '” zapisał się w folderze Pobrane.\n\nŻeby przy każdym pobraniu wybierać miejsce (pulpit, dowolny folder):\n' +
      (ff ? '• Firefox: Ustawienia → Ogólne → Pobieranie → zaznacz „Zawsze pytaj, gdzie zapisać pliki”.' : sf ? '• Safari: Ustawienia → Ogólne → „Lokalizacja pobranych plików” → „Pytaj przy każdym pobieraniu”.' : '• W ustawieniach przeglądarki włącz „Pytaj, gdzie zapisać każdy plik”.') +
      '\n\nW Chrome i Edge okno „Zapisz jako” otwiera się samo. Ta wskazówka pokaże się tylko raz (jest też w Samouczku).', false), 600); }
  return true;
}

/* okienka w programie (zamiast prompt/confirm, które online są blokowane) */
function uiDialog(msg, withInput, def, opt) {
  return new Promise(res => {
    const prevFocus = document.activeElement;
    const inp = withInput ? h('input', { class: 'inp', value: def == null ? '' : String(def) }) : null;
    const close = v => { ov.remove(); res(v); try { prevFocus && prevFocus.focus({ preventScroll: true }); } catch (e) { } };
    const dg = !!(opt && opt.danger); // usuwanie: przyciski nazwane czynnością, domyślnie „Nie usuwaj” (samo Enter niczego nie kasuje)
    const ok = h('button', { class: 'btn ' + (dg ? 'danger' : 'pri'), onclick: () => close(withInput ? inp.value : true) }, (opt && opt.okText) || 'OK');
    const no = h('button', { class: 'btn' + (dg ? ' pri' : ''), onclick: () => close(withInput ? null : false) }, (opt && opt.noText) || 'Anuluj');
    const box = h('div', { class: 'uidlg', tabindex: '-1' }, h('div', { class: 'uimsg' }, msg), inp || '', h('div', { class: 'uibtn' }, no, ok));
    const ov = h('div', { class: 'uiov' }, box);
    ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(withInput ? null : false); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); (dg ? no : ok).click(); } });
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(withInput ? null : false); });
    document.body.append(ov);
    setTimeout(() => { (inp || (dg ? no : ok)).focus(); if (inp) { if (opt && opt.caret) { const L = inp.value.length; inp.setSelectionRange(L, L); } else inp.select(); } }, 0);
  });
}
var uiPrompt = (msg, def) => uiDialog(msg, true, def);
/* okno z kilkoma przyciskami – Esc / klik obok = null (nic nie rób) */
function uiChoice(msg, buttons) {
  return new Promise(res => {
    const close = v => { ov.remove(); res(v); };
    const box = h('div', { class: 'uidlg', tabindex: '-1' }, h('div', { class: 'uimsg' }, msg), h('div', { class: 'uibtn' }, ...buttons.map(b => h('button', { class: 'btn' + (b.pri ? ' pri' : '') + (b.danger ? ' danger' : ''), onclick: () => close(b.v) }, b.t))));
    const ov = h('div', { class: 'uiov' }, box);
    ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(null); } });
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(null); });
    document.body.append(ov); setTimeout(() => { const b = box.querySelector('.btn.pri'); if (b) b.focus(); }, 0);
  });
}
/* przyciski nazwane czynnością: „Usunąć…?” → [Nie, zostaw] [Usuń] (jeden mechanizm dla każdego pytania) */
const UI_ACT = [[/usunąć/i, 'Usuń'], [/przywrócić/i, 'Przywróć'], [/utworzyć/i, 'Utwórz'], [/połączyć/i, 'Połącz'], [/wyłączyć/i, 'Wyłącz'], [/zakończyć/i, 'Zakończ'], [/unieważnić/i, 'Unieważnij'], [/wygenerować/i, 'Wygeneruj'], [/ukryć/i, 'Ukryj'], [/zastąpić/i, 'Zastąp'], [/wczytać/i, 'Wczytaj'], [/nadpisać/i, 'Nadpisz'], [/zapisać/i, 'Zapisz'], [/dodać/i, 'Dodaj'], [/zmienić/i, 'Zmień'], [/wyczyścić/i, 'Wyczyść'], [/przenieść/i, 'Przenieś'], [/skopiować/i, 'Kopiuj'], [/kontynuować/i, 'Kontynuuj'], [/odtworzyć/i, 'Odtwórz'], [/wpisać/i, 'Wpisz'], [/nanieść/i, 'Nanieś']];
function uiActOpt(msg) { const t = String(msg || ''); const q = t.slice(0, Math.max(t.indexOf('?') + 1, 0) || 160); let best = null, bi = 1e9; for (const [re, w] of UI_ACT) { const m = re.exec(q); if (m && m.index < bi) { bi = m.index; best = w; } } return best ? { okText: best, noText: 'Nie, zostaw' } : undefined; }
const uiConfirm = msg => uiDialog(msg, false, null, uiActOpt(msg));
const uiConfirmDel = (msg, okText) => uiDialog(msg, false, null, { danger: true, okText: okText || '🗑 Usuń', noText: 'Nie usuwaj' });
