/* 10.60 MECHANIZM (22.12.2026, prośba dyspozytora): raport przekazania zmiany + „Przyjąłem” – za przełącznikiem S.settings.handRep. Nie usuwać. */
/* Wyłączony (domyślnie) = brak przycisku, wszystko jak dotąd. Włączony: w nagłówku Sytuacji / Liczników przycisk „📋 Przekazanie zmiany”.
   Raport tylko CZYTA dane (dziennik zmian, Praca, Sytuacja, PK+PH) – niczego w nich nie zmienia.
   Jedyny zapis: „Przyjąłem” dopisuje na końcu S.handover {id, kto, kiedy, data, zmiana} – nigdy nie usuwa.
   Notatki (wersja robocza) – tylko w tej przeglądarce (localStorage 'prs_hrNotes'), nie w danych. */
const HR_NKEY = 'prs_hrNotes', HR_MAXCH = 30, HR_MAXR = 40, HR_MAXN = 1200;
const hrOn = () => !!(S && S.settings && S.settings.handRep);
const hrDd = d => d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : '—';
const hrZLab = z => z === 'noc' ? 'noc (19:00–07:00)' : 'dzień (07:00–19:00)';
/* zmiana dla chwili (czas polski): 7:00–18:59 = dzień tego dnia; 19:00–23:59 = noc tego dnia; 0:00–6:59 = noc dnia poprzedniego */
function hrShiftOf(dt) { const p = plParts(dt instanceof Date ? dt : new Date(dt)); const d = `${p.y}-${pad(p.mo)}-${pad(p.d)}`; return p.h >= 7 && p.h < 19 ? { d, z: 'dzień' } : p.h >= 19 ? { d, z: 'noc' } : { d: addDays(d, -1), z: 'noc' }; }
const hrHm = t => { try { return plHM(new Date(t)); } catch (e) { return ''; } };
function hrList() { return Array.isArray(S.handover) ? S.handover : []; }
function hrLast() { const L = hrList(); return L.length ? L[L.length - 1] : null; }
function hrWhen(iso) { try { const p = plParts(new Date(iso)); return `${pad(p.d)}.${pad(p.mo)}.${p.y} ${pad(p.h)}:${pad(p.mi)}`; } catch (e) { return String(iso || ''); } }
const hrRow = id => ({ id, f: (S.fleet || []).find(f => f.id === id) });
const hrSy = (d, id, k) => { try { return S.sytu && S.sytu[d] ? String(sytuGet(d, hrRow(id), k) || '').trim() : ''; } catch (e) { return ''; } };

/* ---------- dane raportu (tylko odczyt) ---------- */
function hrChanges(d, z) {
  const out = [];
  for (const x of S.log || []) { if (!x || !x.t) continue; const s = hrShiftOf(x.t); if (s.d === d && s.z === z) out.push({ t: x.t, who: x.who || '', txt: String(x.txt || '') }); }
  try { if (typeof agjStore === 'function') for (const n of agjStore().list || []) { if (!n || !n.t) continue; const s = hrShiftOf(n.t); if (s.d !== d || s.z !== z) continue; for (const it of n.items || []) out.push({ t: new Date(n.t).toISOString(), who: n.by || '', txt: '🔔 ' + String(it.txt || ''), live: 1 }); } } catch (e) { }
  out.sort((a, b) => String(b.t).localeCompare(String(a.t))); return out;
}
function hrReserves(d) {
  let U = null; try { U = fleetUsage(); } catch (e) { U = new Map(); }
  const out = [];
  for (const f of S.fleet || []) {
    if (!f || !f.id || isCoachVeh(f)) continue; let av = 'GD'; try { av = MECH.avail(f.id, d); } catch (e) { }
    if (av !== 'GD') continue; if ((U.get(f.id) || {})[d]) continue;
    let pol = hrSy(d, f.id, 'pol') || hrSy(addDays(d, -1), f.id, 'pol') || '—';
    let km = ''; try { if (typeof lic54Id === 'function' && lic54Id(f.id)) { const st = MECH.status(f.id, 'P1', d); const cy = (st && st.cyc) || {}; if (st && cy.km && st.kmLeft != null) km = Math.max(0, Math.round(cy.km - st.kmLeft)) + '/' + cy.km; } } catch (e) { }
    out.push({ id: f.id, pol, pr: hrSy(d, f.id, 'pr'), km });
  }
  return out;
}
const HR_PRZ = /\b(P[1-5]|PK|PH|PUC\d?)\b/;
function hrInsp(d) {
  const d1 = addDays(d, 1), days = [d, d1], out = [], seen = new Set();
  const add = (id, typ, kiedy, src) => { const k = id + '|' + typ + '|' + kiedy; if (seen.has(k)) return; seen.add(k); out.push({ id, typ, kiedy, src }); };
  for (const f of S.fleet || []) {
    if (!f || !f.id) continue; let av = 'GD'; try { av = MECH.avail(f.id, d); } catch (e) { } if (av !== 'GD') continue;
    /* jak w kalendarzu PK+PH: wpis w dniu; prognoza z km i cyklu (SA, 120A, licznik od PK, „Prognoza EZT”); „P1?” wg dni cyklu tylko przy włączonym liczniku przeglądów */
    for (const day of days) { const m = day.slice(0, 7); const v = String((((S.pkph || {})[m] || {})[f.id] || {})[+day.slice(8)] || '').toUpperCase().trim();
      let clr = false; try { clr = !v && pkIsClr(m, f.id, day); } catch (e) { } if (clr) continue;
      if (v && HR_PRZ.test(v)) add(f.id, v, day, 'wpis w PK+PH');
      const vv = v.replace(/\bPK\b/, 'P1'); let auto = false; try { auto = pkAuto(f.id); } catch (e) { }
      if (auto) { let fc = []; try { fc = (MECH.forecast(f.id).by[day] || []).filter(x => !new RegExp('\\b' + x.typ + '\\b').test(vv)); } catch (e) { }
        for (const x of fc) add(f.id, x.typ === 'P1' && isCoachVeh(f) ? 'PM' : x.typ, day, 'prognoza (km / cykl)'); }
      else if (pkCyOn()) for (const typ of ['P1', 'P2', 'PH']) { if (new RegExp('\\b' + typ + '\\b').test(vv)) continue;
        let st = null; try { st = MECH.status(f.id, typ, d); } catch (e) { } if (!st || !st.due || !st.last) continue;
        try { const fut = MECH.events(f.id, typ).filter(e => e.d > d).map(e => e.d); if (fut.length && fut[0] <= addDays(st.due, 1 + ((st.cyc && st.cyc.tolDni) || 0)) && day < fut[0]) continue; } catch (e) { }
        if (st.due === day) add(f.id, typ, day, 'wg dni cyklu (prognoza)'); else if (st.due < d && day === d) add(f.id, typ, d, `po terminie (wg cyklu był ${hrDd(st.due)})`); }
    }
    const pd = hrSy(d, f.id, 'pd'), m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(pd);
    if (m) { const dd = `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`; if (dd >= d && dd <= d1 && !out.some(x => x.id === f.id && x.kiedy === dd && /\b(P1|PK)\b/.test(x.typ))) { const pg = hrSy(d, f.id, 'pg'); add(f.id, 'PK', dd, 'termin z Sytuacji' + (pg ? ' – godz. ' + pg : '')); } }
  }
  out.sort((a, b) => a.kiedy.localeCompare(b.kiedy) || a.id.localeCompare(b.id) || a.typ.localeCompare(b.typ)); return out;
}
function hrSyDay(d) { const L = Object.keys(S.sytu || {}).filter(x => /^\d{4}-\d\d-\d\d$/.test(x) && x <= d).sort(); return L.length ? L[L.length - 1] : null; }
function hrFaults(d) {
  const dd = hrSyDay(d); if (!dd) return { dd: null, list: [] }; const D = S.sytu[dd] || {}; const list = [];
  for (const id of Object.keys(D)) { if (id[0] === '_' || !D[id] || typeof D[id] !== 'object') continue;
    const uw = hrSy(dd, id, 'uw'), pr = hrSy(dd, id, 'pr'); const us = /USTER|AWARI|NAPRAW|USZKODZ|NIESPRAWN/i.test(pr) ? pr : '';
    if (uw || us) list.push({ id, txt: [us, uw].filter(Boolean).join(' · ') }); }
  list.sort((a, b) => a.id.localeCompare(b.id)); return { dd, list };
}
function hrData(d, z, notes) {
  return { d, z, notes: String(notes || '').slice(0, HR_MAXN), przek: (S.settings && S.settings.dyspozytor) || '', ch: hrChanges(d, z), rez: hrReserves(d), insp: hrInsp(d), fl: hrFaults(d),
    acc: hrList().filter(x => x && x.data === d && x.zmiana === z).pop() || null, lic: typeof lic54On === 'function' && lic54On() };
}

/* ---------- kartka A4 pionowo (HTML do druku i podglądu) ---------- */
function hrHtml(D) {
  const e = esc, more = (s, n, max) => `<div class="more" data-s="${s}" data-n="${n}">${n > max ? `…i jeszcze ${n - max}` : ''}</div>`;
  const cut = x => { x = String(x ?? ''); return x.length > 220 ? x.slice(0, 217) + '…' : x; };
  const tbl = (head, rows) => `<table><tr>${head.map(x => `<th>${e(x)}</th>`).join('')}</tr>${rows.join('')}</table>`;
  const td = (s, ...a) => `<tr data-s="${s}">${a.map(x => `<td>${e(cut(x))}</td>`).join('')}</tr>`;
  const none = t => `<div class="none">${e(t)}</div>`;
  const sec = (t, n, body) => `<h2>${e(t)}${n != null ? ` <span class="n">(${n})</span>` : ''}</h2>${body}`;
  const ch = D.ch.slice(0, HR_MAXCH), rz = D.rez.slice(0, HR_MAXR), ip = D.insp.slice(0, HR_MAXR), fl = D.fl.list.slice(0, HR_MAXR);
  const body = `<div id="pg">
<div class="hd"><div><b>RAPORT PRZEKAZANIA ZMIANY</b><br><span>Dyspozytor Trakcji PRS Gdynia</span></div>
<div class="r">Data: <b>${e(hrDd(D.d))}</b><br>Zmiana: <b>${e(hrZLab(D.z))}</b></div></div>
${sec('1. Zmiany w czasie tej zmiany', D.ch.length, ch.length ? tbl(['Godz.', 'Kto', 'Co zmieniono'], ch.map(x => td('ch', hrHm(x.t), x.who, x.txt))) + more('ch', D.ch.length, HR_MAXCH) : none('Brak zapisanych zmian.'))}
${sec('2. Rezerwy – pojazdy bez pociągu w Pracy', D.rez.length, rz.length ? tbl(D.lic ? ['Pojazd', 'Gdzie stoi', 'Sytuacja', 'Km od PK'] : ['Pojazd', 'Gdzie stoi', 'Sytuacja'], rz.map(x => D.lic ? td('rz', x.id, x.pol, x.pr, x.km || '—') : td('rz', x.id, x.pol, x.pr))) + more('rz', D.rez.length, HR_MAXR) : none('Wszystkie pojazdy w Gdyni jadą w Pracy.'))}
${sec('3. Przeglądy w ciągu 24 godzin (P1 / P2 / PH / PK)', D.insp.length, ip.length ? tbl(['Pojazd', 'Przegląd', 'Kiedy', 'Skąd'], ip.map(x => td('ip', x.id, x.typ, hrDd(x.kiedy), x.src))) + more('ip', D.insp.length, HR_MAXR) : none('Brak przeglądów w ciągu 24 godzin.'))}
${sec('4. Usterki i uwagi (Sytuacja' + (D.fl.dd ? ' ' + hrDd(D.fl.dd) : '') + ')', D.fl.list.length, fl.length ? tbl(['Pojazd', 'Uwaga'], fl.map(x => td('fl', x.id, x.txt))) + more('fl', D.fl.list.length, HR_MAXR) : none(D.fl.dd ? 'Brak uwag.' : 'Brak zakładki Sytuacji.'))}
${sec('5. Notatki', null, `<div class="notes">${D.notes.trim() ? e(D.notes) : '&nbsp;'}</div>`)}
<div class="sig"><div>Przekazał: <b>${e(D.przek || '')}</b><span class="ln"></span></div><div>Przyjął: <b>${e(D.acc ? D.acc.kto : '')}</b>${D.acc ? ` <span class="sm">(${e(hrWhen(D.acc.kiedy))})</span>` : ''}<span class="ln"></span></div></div>
</div>`;
  const css = `@page{size:A4 portrait;margin:8mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;background:#fff;color:#000}
body{font-family:Calibri,Carlito,Arial,sans-serif;font-size:12px}#pg{width:194mm;line-height:1.2}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0b3d91;padding-bottom:4px;margin-bottom:4px}.hd b{font-size:1.6em;color:#0b3d91}.hd .r{text-align:right;font-size:1.1em}
h2{font-size:1.15em;margin:.7em 0 .25em;color:#0b3d91;border-bottom:1px solid #9fb2d6}h2 .n{color:#555;font-weight:400}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:1px 4px;text-align:left;vertical-align:top}th{background:#e8eef8}
td{word-break:break-word}.none{color:#444;font-style:italic}.more{color:#444;font-size:.9em}.notes{border:1px solid #888;min-height:3.2em;padding:3px 5px;white-space:pre-wrap;word-break:break-word}
.hx{display:none}.sig{display:flex;gap:10mm;margin-top:1em}.sig>div{flex:1}.ln{display:block;border-bottom:1px solid #000;height:1.6em}.sm{font-size:.85em;color:#333}`;
  /* dopasowanie do 1 kartki: najpierw mniejsza czcionka (do 7 px), potem – tylko gdy dalej za dużo – ukrywa ostatnie wiersze najdłuższej listy („…i jeszcze N”) */
  const fit = `<script>(function(){var H=Math.floor(281*96/25.4)-6;function upd(){var M=document.querySelectorAll('.more[data-s]');for(var i=0;i<M.length;i++){var s=M[i].getAttribute('data-s'),n=+M[i].getAttribute('data-n'),v=document.querySelectorAll('tr[data-s="'+s+'"]:not(.hx)').length;M[i].textContent=n>v?'…i jeszcze '+(n-v):'';}}
function fit(){var p=document.getElementById('pg');if(!p)return;var X=document.querySelectorAll('tr.hx');for(var i=0;i<X.length;i++)X[i].classList.remove('hx');upd();var f=12;document.body.style.fontSize=f+'px';while(p.scrollHeight>H&&f>7){f-=0.25;document.body.style.fontSize=f+'px';}
var g=0;while(p.scrollHeight>H&&g++<2000){var best=null,bn=0,S=['ch','rz','ip','fl'];for(var j=0;j<S.length;j++){var R=document.querySelectorAll('tr[data-s="'+S[j]+'"]:not(.hx)');if(R.length>bn){bn=R.length;best=R;}}if(!best||bn<=3)break;best[best.length-1].classList.add('hx');upd();}}
fit();window.addEventListener('beforeprint',fit);})();<\/script>`;
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Raport przekazania zmiany ${e(hrDd(D.d))} ${e(D.z)}</title><style>${css}</style></head><body>${body}${fit}</body></html>`;
}

/* ---------- druk: tylko kartka raportu (osobna ramka) ---------- */
function hrPrint(html) {
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.className = 'hrprn';
  fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none'; document.body.append(fr);
  const doc = fr.contentDocument; doc.open(); doc.write(html); doc.close();
  let gone = 0; const done = () => { if (gone++) return; setTimeout(() => { try { fr.remove(); } catch (e) { } }, 2000); };
  setTimeout(() => { try { fr.contentWindow.addEventListener('afterprint', done); fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('Nie udało się otworzyć drukowania', 'err'); } setTimeout(done, 60000); }, 120);
  return fr;
}

/* ---------- okno ---------- */
function hrNotesGet() { try { return localStorage.getItem(HR_NKEY) || ''; } catch (e) { return ''; } }
function hrNotesSet(v) { try { if (v) localStorage.setItem(HR_NKEY, v); else localStorage.removeItem(HR_NKEY); } catch (e) { } }
function hrAccept(kto, d, z) {
  kto = String(kto || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (!kto) return null;
  const rec = { id: 'hr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kto, kiedy: new Date().toISOString(), data: d, zmiana: z };
  if (!Array.isArray(S.handover)) S.handover = []; S.handover.push(rec); save(true); return rec;
}
function hrDlg() {
  if (!hrOn()) { toast('Raport przekazania zmiany jest wyłączony (Ustawienia)', 'warn'); return; }
  const a = hrShiftOf(new Date()); let D = null;
  const dIn = h('input', { type: 'date', class: 'inp sm hrd', value: a.d, title: 'Dzień zmiany' });
  const zIn = h('select', { class: 'inp sm hrz', title: 'Zmiana' }, h('option', { value: 'dzień' }, 'dzień (07:00–19:00)'), h('option', { value: 'noc' }, 'noc (19:00–07:00)')); zIn.value = a.z;
  const nIn = h('textarea', { class: 'inp hrn', maxlength: String(HR_MAXN), rows: '3', placeholder: 'Notatki dla następnej zmiany (np. co trzeba dopilnować)', style: 'width:100%;font-size:15px;font-family:inherit' }); nIn.value = hrNotesGet();
  const kIn = h('input', { class: 'inp hrk', placeholder: 'nazwisko lub inicjały', maxlength: '40', style: 'width:220px;font-size:15px;font-weight:700' });
  const lastBox = h('div', { class: 'hrlast', style: 'padding:6px 10px;border-radius:8px;background:#eef7ee;border:1px solid #7cb87c;font-size:15px;margin-bottom:8px' });
  const pv = h('iframe', { class: 'hrpv', title: 'Podgląd raportu', style: 'width:100%;height:52vh;border:1px solid #c5cdd8;border-radius:6px;background:#fff' });
  const showLast = () => { const L = hrLast(); lastBox.textContent = L ? `Ostatnio przyjęte: ${hrWhen(L.kiedy)} – ${L.kto} (zmiana ${L.zmiana}, ${hrDd(L.data)})` : 'Jeszcze nikt nie przyjął zmiany w programie.'; };
  const build = () => { try { D = hrData(dIn.value || a.d, zIn.value === 'noc' ? 'noc' : 'dzień', nIn.value); pv.srcdoc = hrHtml(D); } catch (e) { console.warn('hr', e); pv.srcdoc = '<p>Nie udało się zbudować raportu: ' + esc(e && e.message || e) + '</p>'; } };
  let nt = null; nIn.addEventListener('input', () => { hrNotesSet(nIn.value); clearTimeout(nt); nt = setTimeout(build, 400); });
  dIn.addEventListener('change', build); zIn.addEventListener('change', build);
  const body = h('div', {}, lastBox,
    h('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px;font-size:15px' }, 'Dzień:', dIn, 'Zmiana:', zIn),
    h('div', { style: 'margin-bottom:6px' }, nIn), pv,
    h('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px;font-size:15px' }, h('b', {}, 'Kto przyjmuje zmianę:'), kIn));
  showLast(); build();
  const M = l54Modal('📋 Przekazanie zmiany', body, close => [
    h('button', { class: 'btn', onclick: close }, 'Zamknij'),
    h('button', { class: 'btn hrprint', onclick: () => { build(); hrPrint(hrHtml(D)); } }, '🖨 Drukuj'),
    h('button', { class: 'btn pri hracc', onclick: () => { const k = kIn.value.trim(); if (!k) { toast('Wpisz nazwisko lub inicjały dyspozytora, który przyjmuje zmianę', 'warn'); kIn.focus(); return; }
      const r = hrAccept(k, D.d, D.z); if (!r) return; kIn.value = ''; showLast(); build(); toast(`Zmianę przyjął: ${r.kto} ✓`, 'ok'); } }, '✅ Przyjąłem')]);
  M.bg.classList.add('hrdlg'); const box = M.bg.firstElementChild; if (box) box.style.maxWidth = '980px';
  return M;
}

/* ---------- przycisk w nagłówku Sytuacji / Liczników (tylko gdy włączone) ---------- */
(() => { if (typeof sytuTitleBtns !== 'function') return; const o = sytuTitleBtns;
  sytuTitleBtns = function () { const r = o.apply(this, arguments); try { if (hrOn()) return r + ' <button class="btn sm cykbtn hrbtn" data-act="hr-open" title="Raport przekazania zmiany: zmiany, rezerwy, przeglądy na 24 h, usterki, notatki – druk A4 i „Przyjąłem”">📋 Przekazanie zmiany</button>'; } catch (e) { } return r; }; })();
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act="hr-open"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); hrDlg(); }, true);

/* ---------- przełącznik w Ustawieniach (domyślnie WYŁĄCZONY) ---------- */
(() => {
  if (typeof VR === 'undefined' || !VR.ust) return; const oU = VR.ust;
  VR.ust = function () { const r = oU.apply(this, arguments); try {
    const host = document.getElementById('v-ust'); if (!host || host.querySelector('.hrsw')) return r;
    const on = hrOn();
    const box = h('div', { class: 'card hrsw', style: 'margin:10px 0;padding:12px 14px;border:2px solid #0b3d91;border-radius:10px;background:#f3f7ff' },
      h('label', { style: 'display:flex;gap:10px;align-items:center;font-weight:800;font-size:16px;cursor:pointer' },
        h('input', { type: 'checkbox', checked: on, style: 'width:20px;height:20px', onchange: e => { S.settings = S.settings || {}; S.settings.handRep = !!e.target.checked; save(); try { renderAll(); } catch (x) { } toast(S.settings.handRep ? 'Raport przekazania zmiany – WŁĄCZONY (przycisk w Sytuacji)' : 'Raport przekazania zmiany – wyłączony'); } }),
        'Raport przekazania zmiany (📋 w nagłówku Sytuacji)'),
      h('div', { class: 'small', style: 'margin-top:6px' }, 'Włączony: w Sytuacji przycisk „📋 Przekazanie zmiany” – kartka A4 ze zmianami, rezerwami, przeglądami na 24 h, usterkami i notatkami. „Przyjąłem” zapisuje, kto i kiedy przyjął zmianę. Wyłączony: wszystko jak dotąd.'));
    const l54 = host.querySelector('.l54sw'); if (l54) l54.after(box); else host.prepend(box);
  } catch (e) { console.warn('hr sw', e); } return r; };
})();

/* ---------- na żywo: dwa „Przyjąłem” w tym samym czasie – oba zostają (lista tylko dopisywana) ---------- */
(() => { if (typeof liveMergeObj !== 'function') return; const o = liveMergeObj;
  const isHr = a => Array.isArray(a) && a.length && a.every(x => x && typeof x === 'object' && /^hr/.test(String(x.id || '')) && 'kto' in x);
  liveMergeObj = function (base, mine, theirs) { try { const M = JSON.parse(mine), T = JSON.parse(theirs);
      if (Array.isArray(M) && Array.isArray(T) && (isHr(M) || isHr(T)) && (!M.length || isHr(M)) && (!T.length || isHr(T))) { const ids = new Set(T.map(x => x.id)); const out = T.concat(M.filter(x => !ids.has(x.id))); out.sort((a, b) => String(a.kiedy).localeCompare(String(b.kiedy))); return JSON.stringify(out); } } catch (e) { }
    return o.apply(this, arguments); }; })();
