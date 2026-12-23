'use strict';
/* formatery liczb tworzone raz (toLocaleString tworzył formater przy każdym wywołaniu – wolne przy pełnym arkuszu) */
const NF0 = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 }), NF1 = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), NFA = new Intl.NumberFormat('pl-PL');
/* ==========================================================================================
   SILNIK GRAFICZNY  (FX)  – przejścia 3D, głębia, animacje, wskaźniki, wykresy
   ========================================================================================== */
const FX = {
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  dur: 520,
  ease: 'cubic-bezier(.2,.8,.2,1)',
  /* Przejście między elementami w przestrzeni 3D.
     type: 'cube' (obrót sześcianu), 'flip' (odwrócenie karty), 'depth' (głębia/zoom), 'slide' (przesunięcie z perspektywą) */
  swap(fromEl, toEl, type = 'cube', dir = 1) {
    if (!fromEl || fromEl === toEl || FX.reduced) { if (fromEl && fromEl !== toEl) fromEl.classList.remove('on'); toEl.classList.add('on'); return Promise.resolve(); }
    const big = /^v-(grid|mapa)$/.test(fromEl.id) || /^v-(grid|mapa)$/.test(toEl.id); if (big) type = 'fade';
    const d = big ? 160 : FX.dur, e = FX.ease;
    const K = {
      cube: [[{ transform: 'translateZ(0) rotateY(0)', opacity: 1 }, { transform: `translateX(${-dir * 50}%) translateZ(-38vw) rotateY(${-dir * 90}deg)`, opacity: .25 }],
             [{ transform: `translateX(${dir * 50}%) translateZ(-38vw) rotateY(${dir * 90}deg)`, opacity: .25 }, { transform: 'translateZ(0) rotateY(0)', opacity: 1 }]],
      flip: [[{ transform: 'rotateX(0)', opacity: 1 }, { transform: `rotateX(${dir * 85}deg) translateZ(-120px)`, opacity: 0 }],
             [{ transform: `rotateX(${-dir * 85}deg) translateZ(-120px)`, opacity: 0 }, { transform: 'rotateX(0)', opacity: 1 }]],
      depth: [[{ transform: 'translateZ(0) scale(1)', opacity: 1, filter: 'blur(0)' }, { transform: 'translateZ(-300px) scale(.86)', opacity: 0, filter: 'blur(6px)' }],
              [{ transform: 'translateZ(260px) scale(1.08)', opacity: 0, filter: 'blur(6px)' }, { transform: 'translateZ(0) scale(1)', opacity: 1, filter: 'blur(0)' }]],
      fade: [[{ opacity: 1 }, { opacity: 0 }], [{ opacity: 0 }, { opacity: 1 }]],
      slide: [[{ transform: 'translateX(0) rotateY(0)', opacity: 1 }, { transform: `translateX(${-dir * 30}%) rotateY(${-dir * 25}deg) translateZ(-200px)`, opacity: 0 }],
              [{ transform: `translateX(${dir * 30}%) rotateY(${dir * 25}deg) translateZ(-200px)`, opacity: 0 }, { transform: 'translateX(0) rotateY(0)', opacity: 1 }]],
    }[type];
    fromEl.classList.add('fx-leaving'); toEl.classList.add('on', 'fx-entering');
    const a = fromEl.animate(K[0], { duration: d, easing: e, fill: 'forwards' });
    const b = FX.track(toEl.animate(K[1], { duration: d, easing: e }));
    const tok = (FX._tok = (FX._tok || 0) + 1);
    const done = () => { if (tok !== FX._tok) return; if (fromEl.id !== 'v-' + S.view) fromEl.classList.remove('on'); fromEl.classList.remove('fx-leaving'); a.cancel(); toEl.classList.remove('fx-entering'); };
    setTimeout(() => { if (tok === FX._tok) { a.finish && a.finish(); b.finish && b.finish(); done(); } }, d + 500); // zabezpieczenie: nigdy dwa widoki naraz
    return Promise.all([a.finished, b.finished]).then(done, done);
  },
  /* wejście pojedynczego elementu (zmiana zakładki w obrębie widoku) */
  enter(el, type = 'slide', dir = 1) {
    if (FX.reduced || !el) return;
    const K = { slide: [{ opacity: 0, transform: `translateX(${dir * 6}%) rotateY(${dir * 10}deg) translateZ(-80px)` }, { opacity: 1, transform: 'none' }],
      flip: [{ opacity: 0, transform: `rotateX(${-dir * 35}deg) translateZ(-60px)`, transformOrigin: 'bottom' }, { opacity: 1, transform: 'none', transformOrigin: 'bottom' }],
      depth: [{ opacity: 0, transform: 'translateZ(-160px) scale(.94)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }] }[type];
    FX.track(el.animate(K, { duration: 460, easing: FX.ease }));
  },
  track(an) { try { (FX._an = FX._an || new Set()).add(an); an.finished.then(() => FX._an.delete(an), () => FX._an.delete(an)); } catch (e) { } return an; },
  /* „Wjazd” elementów kaskadowo (karty, wiersze) */
  stagger(els, opts = {}) {
    if (FX.reduced) return;
    [...els].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(14px) rotateX(-12deg)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i * (opts.step || 28), 600), easing: FX.ease, fill: 'backwards' }));
  },
  /* Odliczanie liczb */
  countUp(el, to, opts = {}) {
    const from = +el.dataset.v || 0; el.dataset.v = to; const t0 = performance.now(), dur = opts.dur || 700;
    const fmt = opts.fmt || (x => NF0.format(Math.round(x)));
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  },
  /* Pochylanie kart za kursorem (efekt 3D) */
  tilt(root) {
    if (FX.reduced) return;
    root.addEventListener('mousemove', ev => {
      const el = ev.target.closest('[data-tilt]'); if (!el) return;
      const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(6px)`;
      el.style.setProperty('--gx', (x + .5) * 100 + '%'); el.style.setProperty('--gy', (y + .5) * 100 + '%');
    });
    root.addEventListener('mouseout', ev => { const el = ev.target.closest('[data-tilt]'); if (el && !el.contains(ev.relatedTarget)) el.style.transform = ''; });
  },
  /* Pierścieniowy wskaźnik postępu (SVG) */
  ring(pct, opts = {}) {
    const s = opts.size || 64, w = opts.w || 7, r = (s - w) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1.2, pct));
    const col = opts.color || (p >= 1 ? '#ff5a5f' : p >= .85 ? '#ffb020' : '#31d0aa');
    return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><defs><linearGradient id="rg${s}${Math.round(p * 1000)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".55"/></linearGradient></defs>
      <circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="rgba(255,255,255,.08)" stroke-width="${w}" fill="none"/>
      <circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="url(#rg${s}${Math.round(p * 1000)})" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-dasharray="${(Math.min(p, 1) * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${s / 2} ${s / 2})" style="filter:drop-shadow(0 0 4px ${col}88)"/>
      <text x="50%" y="${opts.sub ? '46%' : '53%'}" text-anchor="middle" dominant-baseline="middle" fill="#e8eef6" font-size="${s * .22}" font-weight="700">${opts.label ?? Math.round(p * 100) + '%'}</text>
      ${opts.sub ? `<text x="50%" y="68%" text-anchor="middle" fill="#8ea0b5" font-size="${s * .13}">${opts.sub}</text>` : ''}</svg>`;
  },
  /* Wykres słupkowy / liniowy (SVG) */
  bars(vals, opts = {}) {
    const W = opts.w || 300, H = opts.h || 70, n = vals.length || 1, mx = Math.max(1, ...vals.map(v => v.v)), bw = W / n;
    return `<svg class="bars" viewBox="0 0 ${W} ${H + 14}" width="100%" preserveAspectRatio="none">${vals.map((v, i) => {
      const hh = v.v / mx * H; return `<g><title>${esc(v.t)}: ${v.v.toLocaleString('pl-PL')}</title><rect x="${i * bw + 1.5}" y="${H - hh}" width="${bw - 3}" height="${hh}" rx="2" fill="${v.c || 'url(#bgr)'}"/>${n <= 31 ? `<text x="${i * bw + bw / 2}" y="${H + 11}" text-anchor="middle" fill="#7f91a6" font-size="8">${esc(v.l || '')}</text>` : ''}</g>`;
    }).join('')}<defs><linearGradient id="bgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fd1ff"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs></svg>`;
  },
};

/* ==========================================================================================
   SILNIK MECHANIKI  (MECH)  – zegar symulacji, stan pojazdów, przeglądy, dostępność
   ========================================================================================== */
/* spalinowe zespoły trakcyjne (szynobusy SA) i hybrydy 36WEhb – prognoza przeglądów i paliwo */
const isDieselVeh = f => /^(SA|36WE)/i.test(String((f && (f.ser || f.id)) || ''));
const MECH = {
  /* --- zegar: czas rzeczywisty lub symulowany (odtwarzanie dnia) --- */
  clock: { live: true, t: Date.now(), speed: 60, last: performance.now() },
  now() { return MECH.clock.live ? new Date() : new Date(MECH.clock.t); },
  setSim(dateIso, minutes, speed) { const [y, m, d] = dateIso.split('-').map(Number); MECH.clock = { live: false, t: new Date(y, m - 1, d, Math.floor(minutes / 60), minutes % 60).getTime(), speed: speed ?? MECH.clock.speed, last: performance.now(), play: true }; },
  goLive() { MECH.clock.live = true; },
  tick() {
    const c = MECH.clock, t = performance.now();
    if (!c.live && c.play) c.t += (t - c.last) * c.speed; c.last = t;
  },
  nowIso() { return plIso(MECH.now()); },
  nowMin() { const p = plParts(MECH.now()); return p.h * 60 + p.mi + p.s / 60; },

  /* --- pojazdy --- */
  veh(id) { return S.fleet.find(f => f.id === id); },
  cycle(f) {
    const ck = /^SA133-0*(29|30|31)$/i.test(f.id || '') && (f.cyk || f.ser) === 'SA133' ? 'SA133-PKM' : f.cyk; /* SA133-029…031 (PKM) – przeglądy tylko wg km */ const base = CYKLE[ck] || CYKLE[f.ser] || {}; const ov = S.settings && S.settings.cykle && S.settings.cykle[ck]; if (!ov) return base;
    const o = {}; for (const t of new Set([...Object.keys(base), ...Object.keys(ov)])) { const m = { ...(base[t] || {}), ...(ov[t] || {}) }; for (const k in m) { if (['km', 'dni', 'kmTol', 'tolDni', 'tolH'].includes(k) && m[k] != null && m[k] !== '') m[k] = isFinite(+m[k]) ? +m[k] : null; if (m[k] == null || m[k] === '' || m[k] === false) delete m[k]; }
      if (m.km || m.dni) { m.opis = [m.km ? NF0.format(m.km) + ' km' + (m.kmTol ? ' ±' + m.kmTol + '%' : '') : '', m.dni ? (m.dniTxt && +m.dni === 7 ? m.dniTxt : m.dni + ' dni') + (m.tolH ? ' ±' + m.tolH + ' h' : '') + (m.tolDni ? ' ±' + m.tolDni + ' dni' : '') : ''].filter(Boolean).join(' / ') + (m.twardy ? ' – ani km więcej' : '') + ' (ustawione ręcznie)'; o[t] = m; } }
    return o;
  },
  /* dostępność: GD (Gdynia), CH (Chojnice), X (wyłączony), UTK; nadpisania dzienne w S.avail */
  /* 10.28: ostatni wpis kalendarza przed `date`; gdy to ostatni dzień miesiąca i nie Gdynia – lokalizacja przechodzi na kolejne dni (miesiące, lata). Zakres kończący się w środku miesiąca – po nim Gdynia (jak dotąd). */
  availCarry(id, date) { const A = S.avail && S.avail[id]; if (!A) return null; const C = MECH._acC || (MECH._acC = new Map()); let e = C.get(id); const n = Object.keys(A).length;
    if (!e || e.A !== A || e.n !== n) { e = { A, n, ks: Object.keys(A).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort() }; C.set(id, e); }
    const ks = e.ks; if (!ks.length || date <= ks[0]) return null; let lo = 0, hi = ks.length - 1, L = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (ks[m] < date) { L = ks[m]; lo = m + 1; } else hi = m - 1; }
    if (!L) return null; const v = A[L]; if (!v || v === 'GD') return null; const nx = new Date(Date.parse(L + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); if (nx.slice(8) !== '01') return null; /* tylko gdy wpis sięga końca miesiąca */
    const f = MECH.veh(id); if (f) { for (const h of f.bazaHist || []) if (h.od > L && h.od <= date) return null; } /* późniejsza zmiana bazy („na stałe”) wygrywa */ return v; },
  avail(id, date) {
    const f = MECH.veh(id); if (!f) return 'GD';
    const ok = v => /^[A-Za-z0-9_-]{1,8}$/.test(String(v)) ? v : 'GD'; // wartość trafia do klas CSS / HTML
    const o = S.avail && S.avail[id] && S.avail[id][date]; if (o) return ok(o);
    { const cf = MECH.availCarry(id, date); if (cf) return ok(cf); } /* 10.28: lokalizacja wpisana do końca miesiąca (np. Chojnice 1–31.12) trwa dalej – także po Nowym Roku – aż ją zmienisz */
    // baza od daty (zmiana bazy z historią)
    let b = f.baza || 'GD';
    for (const h of f.bazaHist || []) if (h.od <= date) b = h.baza;
    if (f.stan !== 'UTK' && b === 'GD') { const sl = MECH.sytuLoc(id, date); if (sl) return ok(sl); } // każdy pojazd (EZT, hybryda, autobus): położenie „Bydgoszcz – naprawa” wpisane w Sytuacji przechodzi do PK+PH od następnego dnia
    if (f.stan === 'UTK' && b === 'GD') { const sp = MECH.sytuPol(id, date); return sp ? ok(sp) : 'UTK'; } // wyłączony decyzją UTK – ale stojący w Chojnicach / innej lokalizacji pokazuje tę lokalizację (bez przeglądów)
    return ok(b);
  },
  // pojazd poza Gdynią (Chojnice) w danym dniu: wpis „CH” w kalendarzu albo baza Chojnice (chyba że kalendarz mówi „GD”)
  /* położenie z Sytuacji taborowej (ostatnia sytuacja do dnia `date`, a gdy brak – najbliższa): CHOJNICE → CH, inna wpisana miejscowość → jej skrót */
  sytuPol(id, date) {
    const ck = '_syp' + id; let L = MECH._st && MECH._st[ck];
    if (!L) { L = []; for (const [d, o] of Object.entries(S.sytu || {})) { if (o && o._sample) continue; const p = o && o[id] && o[id].pol; if (!p) continue; const u = String(p).toUpperCase(); const c = /CHOJNIC/.test(u) ? 'CH' : /GDYNIA|GDY\b/.test(u) ? 'GD' : (typeof locFind === 'function' && locFind(p)) || null; if (c) L.push([d, c]); } L.sort((a, b) => a[0].localeCompare(b[0])); if (MECH._st) MECH._st[ck] = L; }
    if (!L.length) return null; let r = L[0][1], rd = ''; for (const [d, c] of L) if (d <= date) { r = c; rd = d; } if (r === 'GD') return null;
    const M = (S.locMan && S.locMan[id]) || []; for (const x of M) { if (x.b && x.a <= date && date <= x.b) return null; const e = x.b ? addDays(x.b, 1) : x.a; if (!x.b && x.a <= date && x.a > rd) return null; if (x.b && e <= date && e > rd) return null; } /* 10.28: wyłączony (UTK) – zmiana w oknie „Lokalizacja” (PK+PH) wygrywa ze starszym położeniem z Sytuacji */
    return r;
  },
  ezHyb(f) { return !!f && ((typeof isElecVeh === 'function' && isElecVeh(f.id)) || /^36WE/i.test(f.id) || (typeof vehTypX === 'function' && /^(EZT|HYB)$/.test(vehTypX(f.id) || ''))); },
  /* EZT / hybryda: miejscowość z Sytuacji (dzień D, noc D→D+1) obowiązuje od D+1, aż do innego położenia w Sytuacji; jazda w Pracy = Gdynia */
  polLoc(p, hyb) {
    const u = String(p || '').toUpperCase().replace(/\s+/g, ' ').trim(); if (!u) return null;
    if (/CHOJNIC/.test(u)) return /NAPRAW|PRZEK[ŁL]ADNI|SILNIK|AWARI|USTERK|ZESTAW|TOCZ/.test(u) && typeof locCode === 'function' ? locCode('Naprawa w PRS Chojnice') : 'GD'; /* samo „Chojnice” (oddanie) ustawia się tylko w PK+PH; „Chojnice – naprawa” = zostaje w Sytuacji */ if (/^GDYNIA|^GDY\b/.test(u)) return 'GD';
    const KW = /NAPRAW|TOCZ|ZESTAW|ZNTK|NEWAG|PESA|SERWIS|ZAK[ŁL]AD|PRZEGL[ĄA]D|\bP[345]\b|REWIZJ|EMILIAN|MODERNIZ|LAKIER|MALOWAN|SPAW|SILNIK|AWARI|USTERK|WYPO[ŻZ]YCZ|DELEGAC/;
    const seg = u.split(/\s+[–—-]\s+|[–—:,;(/]|\s-\s?/)[0].trim();
    const known = typeof locFind === 'function' ? locFind(seg) || locFind(u) : null;
    if (KW.test(u)) { if (known) return known; let t = seg.split(' ').filter(w => w && !KW.test(w) && !/^(W|NA|DO|ZE|Z|PO|ODE?|DLA)$/.test(w)).join(' ');
      if (!t) { const rest = u.split(' ').filter(w => !KW.test(w) && !/^(W|NA|DO|ZE|Z|PO|ODE?|DLA|[–—-])$/.test(w)).join(' ').trim(); t = rest; }
      if (!t || t.length < 3 || MECH.isStation(t)) return t && MECH.isStation(t) ? 'GD' : 'NAPR'; return typeof locCode === 'function' ? locCode(locNice(t)) : 'NAPR'; }
    if (MECH.isStation(seg)) return 'GD'; if (known) return known; /* nieznana miejscowość spoza naszych stacji (np. TORUŃ, NOWY SĄCZ) – też lokalizacja */ if (/^[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ .-]{2,30}$/.test(seg) && seg.split(' ').length <= 3 && typeof locCode === 'function') return locCode(locNice(seg)); return 'GD';
  },
  isStation(t) { const ck = '_stns'; let S0 = MECH._st && MECH._st[ck]; if (!S0) { S0 = new Set(); for (const p of S.prace || []) for (const o of p.obiegi || []) for (const r of o.rows || o.kursy || []) for (const x of [r.od, r.do]) if (x) S0.add(String(x).toUpperCase().split(/[\s.]/)[0]); for (const n of ['GDYNIA', 'GDAŃSK', 'SOPOT', 'SMĘTOWO', 'MALBORK', 'TCZEW', 'SŁUPSK', 'LĘBORK', 'KOŚCIERZYNA', 'KARTUZY', 'HEL', 'WEJHEROWO', 'CHOJNICE', 'CZERSK', 'ŁEBA', 'BYTÓW', 'REDA', 'RUMIA', 'PRUSZCZ', 'KWIDZYN', 'LASKOWICE', 'WŁADYSŁAWOWO', 'PUCK', 'STARGARD', 'BERENT', 'GRABÓWEK', 'CISOWA', 'POST.', 'CIS.', 'GP', 'CIS', 'ELBLĄG', 'GRUDZIĄDZ', 'IŁAWA', 'SOMONINO', 'ŻUKOWO', 'KOSAKOWO', 'LIPUSZ', 'BRUSY', 'SZYMANKOWO', 'PRABUTY', 'SZTUM']) S0.add(n); try { for (const w of (typeof WX !== 'undefined' && WX.pts) || []) S0.add(String(w.n).toUpperCase().split(/[\s.]/)[0]); } catch (e) { } if (MECH._st) MECH._st[ck] = S0; } return S0.has(String(t).toUpperCase().split(/[\s.]/)[0]); },
  sytuLoc(id, date) {
    const ck = '_syl' + id; let L = MECH._st && MECH._st[ck]; const f = MECH.veh(id); const hyb = !(typeof isElecVeh === 'function' && isElecVeh(id));
    if (!L) { L = []; for (const [d, o] of Object.entries(S.sytu || {})) { if (!/^\d{4}-\d\d-\d\d$/.test(d) || (o && o._sample)) continue; const p = o && o[id] && o[id].pol; if (!p) continue; L.push([addDays(d, 1), MECH.polLoc(p, hyb)]); } L.sort((a, b) => a[0].localeCompare(b[0])); if (MECH._st) MECH._st[ck] = L; }
    const M = (S.locMan && S.locMan[id]) || []; for (const x of M) if (x.b && x.a <= date && date <= x.b) return null; /* zakres ustawiony ręcznie w PK+PH – decyduje PK+PH */
    let r = null, rd = ''; for (const [d, c] of L) if (d <= date) { r = c; rd = d; } if (!r || r === 'GD') return null;
    for (const x of M) { const e = x.b ? addDays(x.b, 1) : x.a; if (e <= date && e >= rd) return null; } /* później zmienione ręcznie w PK+PH (na stałe albo po zakresie) */
    try { const U = typeof fleetUsage === 'function' && fleetUsage().get(id); if (U) for (const [d, u] of Object.entries(U)) if (d >= rd && d <= date && u && (u.rows || []).some(x => x.r && !x.r.strike)) return null; } catch (e) { } /* po wpisie jeździ już w Pracy – wrócił, jest w Gdyni */
    return r;
  },
  isCH(id, date) { const o = S.avail && S.avail[id] && S.avail[id][date]; if (o === 'CH') return true; if (o === 'GD') return false; if (!o) { const cf = MECH.availCarry(id, date); if (cf) return cf === 'CH'; } const f = MECH.veh(id); if (!f) return false; let b = f.baza || 'GD'; for (const h of f.bazaHist || []) if (h.od <= date) b = h.baza; return b === 'CH'; },
  availLabel: new Proxy({ GD: 'Gdynia', CH: 'Chojnice', X: 'wyłączony', UTK: 'wyłączony decyzją UTK', NAPR: 'naprawa' }, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' && S.locNames && S.locNames[k]) || undefined }), // + lokalizacje wpisane ręcznie (np. BYD = Bydgoszcz)
  setBase(id, baza, od) { try { (S.locT = S.locT || {})[id] = Date.now(); } catch (e) { } /* Łatka 10.11: czas zmiany lokalizacji – pojazd wraca do Sytuacji */
    const f = MECH.veh(id); if (!f.bazaHist || !f.bazaHist.length) f.bazaHist = [{ baza: f.baza || 'GD', od: '0000-01-01' }]; // wcześniejsze dni zostają przy starej bazie
    f.bazaHist = f.bazaHist.filter(h => h.od !== od); f.bazaHist.push({ baza, od }); f.bazaHist.sort((a, b) => a.od.localeCompare(b.od));
    f.bazaHist.sort((a, b) => a.od.localeCompare(b.od)); { const t = todayIso(); const cur = f.bazaHist.filter(h => h.od <= t).pop(); if (cur) f.baza = cur.baza; } MECH.invalidate(); save();
  },
  setAvailDay(id, date, v) { try { (S.locT = S.locT || {})[id] = Date.now(); } catch (e) { } S.avail = S.avail || {}; S.avail[id] = S.avail[id] || {}; if (v) S.avail[id][date] = v; else delete S.avail[id][date]; MECH.invalidate(); save(); },
  dayCheck() { const t = todayIso(); if (MECH._day !== t) { if (MECH._day) MECH.invalidate(); MECH._day = t; } },
  invalidate() { if (typeof DATA_REV !== 'undefined') DATA_REV++; _usageCache = null; _resCache = null; MECH._st = {}; MECH._rev = (MECH._rev || 0) + 1; },
  _st: {},
  /* cykl w miesiącach kalendarzowych (np. P2 = 2 miesiące: P2 02.01 → ważny do 02.03 włącznie) – liczba dni od danego przeglądu */
  addMon(d, n) { const [y, m, dd] = d.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); t.setUTCDate(Math.min(dd, last)); return t.toISOString().slice(0, 10); },
  dniFor(cyc, last) { return cyc && cyc.mies && last ? daysBetween(last, MECH.addMon(last, cyc.mies)) : cyc && cyc.dni; },
  /* km przejechane wg Pracy EZT + SA w dniach (od, do] */
  kmBetween(id, from, to) {
    const U = fleetUsage().get(id) || {}, M = MECH.kmMan(id); let s = 0;
    for (const [d, x] of Object.entries(U)) if ((!from || d > from) && d <= to && M[d] == null) s += x.km;
    for (const [d, k] of Object.entries(M)) if ((!from || d > from) && d <= to) s += k;
    return s;
  },
  /* km wpisane ręcznie w dniu kalendarza PK+PH (np. „412 KM”, „P1 412 KM”; samo „412” = km od PK) – mają pierwszeństwo przed km z Pracy */
  kmMan(id) {
    if (!MECH._km || MECH._kmR !== MECH._rev) { MECH._kmR = MECH._rev; MECH._km = {}; }
    if (MECH._km[id]) return MECH._km[id];
    const o = {};
    for (const [mon, rows] of Object.entries(S.pkph || {})) { const r = rows && rows[id]; if (!r || !/^\d{4}-\d{2}$/.test(mon)) continue; for (const [day, v] of Object.entries(r)) { const m = String(v).match(/(?:^|[\s+;,])(\d{1,4})\s*km(?=$|[\s+;,])/i); if (m) o[mon + '-' + String(day).padStart(2, '0')] = +m[1]; } }
    return (MECH._km[id] = o);
  },
  /* wydarzenia przeglądowe: z historii pojazdu i z zapisów w arkuszu PK+PH */
  events(id, typ) {
    const f = MECH.veh(id); const ev = [];
    if (typ === 'P1') for (const p of f.p1 || []) ev.push({ d: p.d, km: p.km });
    if (typ === 'P2' && f.p2Data) ev.push({ d: f.p2Data });
    if (typ === 'PH') for (const p of f.ph || []) ev.push({ d: p.d });
    for (const [mon, rows] of Object.entries(S.pkph || {})) { const r = rows[id]; if (!r) continue; for (const [day, v] of Object.entries(r)) { const u = String(v).toUpperCase(); const re = typ === 'P1' ? (isCoachVeh(f) ? /\bP1\b|\bPK\b|\bPM\b|\bP2|\bPU2/ /* wagon 120A: PM = przegląd co 5 dni */ : /\bP1\b|\bPK\b|\bP2|\bPU2/) : /* P2 obejmuje P1 – od P2 liczy się nowy cykl P1 */ typ === 'P2' ? /\bP2|PU2/ : /\bPH\b|\bP1\b|\bPK\b|\bP2|\bPU2/; /* P1 i P2 obejmują próbę hamulca – od nich liczy się nowy cykl PH */ if (re.test(u)) { const tm = /(?:^|[\s+])([01]?\d|2[0-3])[:.]([0-5]\d)(?=$|[\s+])/.exec(u); ev.push({ d: `${mon}-${pad(+day)}`, man: true, t: tm ? pad(+tm[1]) + ':' + tm[2] : null }); } } }
    try { if (typeof lic54Id === 'function' && lic54Id(id)) ev.push(...lic54Ew(id, typ)); } catch (x) { } /* 10.54: P1/PK i P2 z ewidencji napraw (tylko przy włączonym liczniku) */
    return ev.sort((a, b) => a.d.localeCompare(b.d));
  },
  /* „zerówka” – P1 wykonany przed wyjazdem w dniu `d` (zapis w PK+PH na dzień poprzedni) */
  zerowka(id, d, on = true) {
    const pd = addDays(d, -1), m = pd.slice(0, 7), day = +pd.slice(8);
    S.pkph = S.pkph || {}; const row = (S.pkph[m] = S.pkph[m] || {})[id] = S.pkph[m][id] || {};
    const old = row[day];
    if (on) row[day] = old && /P1|PK/i.test(old) ? old : (old ? old + '+P1' : 'P1'); else { const rest = String(old || '').split('+').map(t => t.trim()).filter(t => t && !/^(P1|PK)$/i.test(t)).join('+'); if (rest) row[day] = rest; else delete row[day]; }
    MECH.invalidate(); save(); return old;
  },
  /* licznik (km) w danym dniu */
  counter(id, at) {
    const f = MECH.veh(id); if (!f || f.lic == null) return null;
    if (!f.licData || at === f.licData) return f.lic;
    if (at < f.licData) return f.lic - MECH.kmBetween(id, at, f.licData);
    return f.lic + MECH.kmBetween(id, f.licData, at);
  },
  /* stan przeglądu typu P1/P2/PH na dzień `at` */
  status(id, typ, at) {
    const k = id + typ + at; if (MECH._st[k]) return MECH._st[k];
    const f = MECH.veh(id); let cyc = MECH.cycle(f)[typ]; if (!cyc) return null;
    const ev = MECH.events(id, typ).filter(e => e.d <= at); const last = ev[ev.length - 1] || null; if (cyc.mies && last) cyc = { ...cyc, dni: MECH.dniFor(cyc, last.d) };
    const res = { typ, cyc, last: last && last.d, lv: 'ok', parts: [], pct: 0, due: null, kmLeft: null, dniLeft: null };
    // kilometry
    let kmOff = false; try { kmOff = typeof pkAuto === 'function' && !pkAuto(id); } catch (x) { }
    if (cyc.km && kmOff) res.parts.push('km: nie liczone (włącz „Wyliczanie km” w PK+PH)');
    else if (cyc.km) {
      let used;
      if (typ === 'P2' && f.p2Nast != null && f.lic != null && !(last && last.d > (f.p2Data || ''))) { const cnow = MECH.counter(id, at); used = cyc.km - (f.p2Nast - cnow); }
      else if (last) { used = (last.km != null && f.lic != null ? (MECH.counter(id, at) - last.km) : MECH.kmBetween(id, last.d, at));
        /* zabezpieczenie km od P1: P1 z ewidencji (data X + licznik) = przegląd przed wyjazdem w dniu X – km dnia X się liczą;
           wynik z liczników ujemny / mniejszy niż km z kursów od P1 → km z kursów (para jadąca razem dostaje te same km) */
        if (typ === 'P1' && !last.man) { const kc = MECH.kmBetween(id, addDays(last.d, -1), at); if (!(used >= kc)) used = kc; } }
      if (typ === 'P1' && kmpkC(id)) { const C = kmpkC(id); const cd = Object.keys(C).filter(d => d <= at && (!last || d > last.d || (!last.man && d === last.d))).sort().pop(); if (cd != null && isFinite(+C[cd])) used = +C[cd] + MECH.kmBetween(id, cd, at); } // korekta ręczna „km od PK” (arkusz KM PO PK)
      if (used != null) {
        const lim = cyc.km * (1 + (cyc.twardy ? 0 : (cyc.kmTol || 0) / 100));
        res.kmLeft = Math.round(cyc.km - used); res.kmLim = Math.round(lim - used);
        res.pct = Math.max(res.pct, used / cyc.km);
        if (used > lim) { res.lv = 'err'; res.parts.push(`${NF0.format(Math.round(used))} km – przekroczono ${cyc.twardy ? 'limit twardy' : 'tolerancję'}`); }
        else if (used > cyc.km) { res.lv = 'warn'; res.parts.push(`w tolerancji: zostało ${NF0.format(Math.round(lim - used))} km`); }
        else { if (used > cyc.km * .85) res.lv = 'warn'; res.parts.push(`zostało ${NF0.format(Math.round(cyc.km - used))} km`); }
      } else res.parts.push('brak danych km');
    }
    // dni
    if (cyc.dni) {
      if (last) {
        const dd = daysBetween(last.d, at); let limD = cyc.dni + (cyc.tolDni || 0) + (cyc.tolH || 0) / 24;
        if (last.t) { /* godzina przeglądu wpisana (np. „PK 9:30”): ważny do dnia + cykl + tolerancja, co do godziny */ const [hh, mm] = last.t.split(':').map(Number); const mins = hh * 60 + mm + ((cyc.tolH || 0) + (cyc.tolDni || 0) * 24) * 60; const extraD = Math.floor(mins / 1440), rest = mins % 1440; const ud = addDays(last.d, cyc.dni + extraD); res.until = `${plDate(ud).slice(0, 5)} do ${pad(Math.floor(rest / 60))}:${pad(rest % 60)}${cyc.tolH || cyc.tolDni ? ` (z tolerancją +${cyc.tolH ? cyc.tolH + ' h' : cyc.tolDni + ' dni'})` : ''}`; res.base = `${addDays(last.d, cyc.dni)}T${last.t}`; res.untilD = ud; limD = cyc.dni + extraD; }
        res.dniLeft = cyc.dni - dd; res.pct = Math.max(res.pct, dd / cyc.dni); res.due = addDays(last.d, cyc.dni);
        if (dd > limD) { res.lv = 'err'; res.parts.push(`${dd} dni od ${typ} – po terminie`); }
        else if (dd > cyc.dni) { if (res.lv !== 'err') res.lv = 'warn'; res.parts.push(`${dd} dni – w tolerancji`); }
        else { if (dd >= cyc.dni - 1 && res.lv === 'ok') res.lv = 'warn'; res.parts.push(`${cyc.dni - dd} dni do ${typ}`); }
        if (res.until) res.parts.push(`ważny najpóźniej ${res.until}`);
      } else { if (res.lv === 'ok') res.lv = 'unk'; res.parts.push(`brak daty ostatniego ${typ}`); }
    }
    // prognoza wg planowanych kilometrów
    if (cyc.km && res.kmLeft != null) { let u = cyc.km - res.kmLeft; const U = fleetUsage().get(id) || {}; const Rf = new Set(MECH.events(id, typ).map(e => e.d)); const C = typ === 'P1' && kmpkC(id) || {}; for (let i = 1, d = at; i <= 60; i++) { d = addDays(d, 1); u += (U[d] && U[d].km) || 0; if (C[d] != null && isFinite(+C[d])) u = +C[d]; if (u >= cyc.km) { if (!res.due || d < res.due) res.due = d; break; } if (Rf.has(d)) break; } }
    return (MECH._st[k] = res);
  },
  /* PROGNOZA PRZEGLĄDÓW dzień po dniu (do 120 dni): wg km z obiegów w Pracy i wg dni cyklu.
     Wpis P1 w dniu d = przegląd po zjeździe w dniu d (przed wyjazdem d+1). Ręczne wpisy w PK+PH zerują licznik.
     Wynik: by[data] = [{typ, k:'due'|'late', txt}], next[typ] = data, left[typ] = {km, dni} na dziś. */
  forecast(id) {
    MECH.dayCheck(); const ck = '_fc' + id; if (MECH._st[ck]) return MECH._st[ck];
    const out = { by: {}, next: {}, left: {} }; const f = MECH.veh(id); if (!f || !(isDieselVeh(f) || isCoachVeh(f) || (typeof kmpkVeh === 'function' && kmpkVeh(f)))) return (MECH._st[ck] = out); // spalinowe + EZT/hybrydy rozliczane km od PK
    const t0 = todayIso(); const U = fleetUsage().get(id) || {};
    for (const typ of ['P1', 'P2', 'PH']) {
      const cyc0 = MECH.cycle(f)[typ]; if (!cyc0) continue;
      const st = MECH.status(id, typ, addDays(t0, -1));
      let used = cyc0.km && st && st.kmLeft != null ? cyc0.km - st.kmLeft : null; let last = st && st.last; const CY = () => cyc0.mies && last ? { ...cyc0, dni: MECH.dniFor(cyc0, last) } : cyc0; let cyc = CY();
      const R = new Set(MECH.events(id, typ).map(e => e.d)); const KC = typ === 'P1' ? kmpkC(id) : null;
      if (used == null && !(cyc.dni && last) && ![...R].some(d => d >= t0)) continue; /* przegląd wpisany dziś lub naprzód – prognoza liczy się od niego */
      out.left[typ] = { km: used != null ? Math.round(cyc.km - used) : null, dni: cyc.dni && last ? cyc.dni - daysBetween(last, t0) : null };
      const limKm = cyc.km ? cyc.km * (1 + (cyc.twardy ? 0 : (cyc.kmTol || 0) / 100)) : 0; const LD = () => cyc.dni ? cyc.dni + (cyc.tolDni || 0) + (cyc.tolH || 0) / 24 : 0;
      const add = (d, x) => { if (!['GD', 'CH'].includes(MECH.avail(id, d)) || R.has(d)) return; /* wyłączony / UTK / naprawa – bez przeglądów; Gdynia i Chojnice (przypisane do Gdyni) – z przeglądami */ (out.by[d] ||= []).push({ typ, ...x }); if (!out.next[typ]) out.next[typ] = d; };
      for (let i = 0; i < 120; i++) {
        cyc = CY(); const d = addDays(t0, i); const kmD = (U[d] && U[d].km) || 0;
        { const pq = addDays(d, -1); if (typ === 'PH' && last && pq > last && (out.by[pq] || []).some(x => x.typ !== 'PH' && x.k !== 'late')) last = pq; } /* prognozowane P1/P2 obejmuje próbę hamulca */
        const byKm = cyc.km && used != null && kmD > 0 && used + kmD > cyc.km;
        const byDni = cyc.dni && last && daysBetween(last, d) > cyc.dni && !/^(X|UTK)$/.test(MECH.avail(id, d)); // termin wg dni wypada zawsze (także gdy pojazd nie jeździ), ale nie dla pojazdu wyłączonego (X / decyzja UTK)
        if (byKm || byDni) {
          const pd = addDays(d, -1);
          const why = byKm ? `${NF0.format(Math.round(used))} km od ${typ} + ${NF0.format(Math.round(kmD))} km w dniu ${plDate(d)} > ${NF0.format(cyc.km)} km` : `termin ${typ}: ${typ} ${plDate(last)} → najpóźniej ${plDate(addDays(last, cyc.dni))}`;
          const mv = pd >= t0 && [...R].some(x => x > pd && x <= addDays(pd, 1 + (cyc.tolDni || 0))); /* przegląd przesunięty ręcznie na kolejny dzień (np. 8. doba) – liczy się od niego */
          if (mv) { /* nic – nowy cykl zacznie się w dniu wpisu */ }
          else if (pd >= t0) add(pd, { k: 'due', run: d, txt: `${typ} najpóźniej po zjeździe ${plDate(pd)} (przed wyjazdem ${plDate(d)}) – ${why}` });
          else { /* termin już minął: zaznacz go w DNIU TERMINU – wcześniejszy z: ostatni przegląd + cykl dni, albo dzień, po którym km z Pracy przekroczyły limit; dalej co cykl od tego dnia */
            let dd = null; if (last) { const c1 = cyc.dni ? addDays(last, cyc.dni) : null; let c2 = null; if (cyc.km) { let sum = 0; for (let x = addDays(last, 1); x <= d; x = addDays(x, 1)) { sum += (U[x] && U[x].km) || 0; if (sum > cyc.km) { c2 = addDays(x, -1); break; } } } dd = [c1, c2].filter(Boolean).sort()[0] || null; if (dd && dd >= t0) dd = null; }
            const isLate = (cyc.km && used != null && used + kmD > limKm) || (cyc.dni && last && daysBetween(last, d) > LD());
            if (dd) { add(dd, { k: 'late', txt: `${typ} – termin minął ${plDate(dd)} (${typ} ${plDate(last)}${cyc.dni ? ' → najpóźniej ' + plDate(addDays(last, cyc.dni)) : ''}${cyc.km ? ' / ' + NF0.format(cyc.km) + ' km' : ''})${isLate ? '' : ' – jeszcze w tolerancji'}: zrób przegląd jak najszybciej` }); used = cyc.km ? 0 : null; last = dd; if (used != null) for (let x = addDays(dd, 1); x < d; x = addDays(x, 1)) used += (U[x] && U[x].km) || 0; while (cyc.dni && addDays(last, cyc.dni) < t0) { last = addDays(last, cyc.dni); used = cyc.km ? 0 : null; add(last, { k: 'late', txt: `${typ} PO TERMINIE – termin minął ${plDate(last)} (cykl ${cyc.dni} dni)` }); } if (used != null) used += kmD; if (R.has(d)) { used = cyc.km ? 0 : null; last = d; } /* przegląd wpisany dziś – nowy cykl od dziś */ continue; }
            if (isLate) add(d, { k: 'late', txt: `${typ} PO TERMINIE – pojazd jedzie ${plDate(d)} bez ${typ}: ${why}` });
            else add(d, { k: 'due', run: d, txt: `${typ} w tolerancji – pojazd jedzie ${plDate(d)} bez ${typ}, zrób przegląd jak najszybciej: ${why}` });
          }
          used = cyc.km ? 0 : null; last = pd;
        }
        if (used != null) used += kmD;
        if (typ === 'P1' && cyc.km && KC && KC[d] != null && isFinite(+KC[d])) used = +KC[d]; // korekta km od PK
        if (R.has(d)) { used = cyc.km ? 0 : null; last = d; } // przegląd po zjeździe w dniu d
      }
    }
    return (MECH._st[ck] = out);
  },
  cert(id, at) {
    const f = MECH.veh(id); if (!f || !f.swiad) return null; const d = daysBetween(at, f.swiad);
    return { d: f.swiad, left: d, lv: d < 0 ? 'err' : d < 60 ? 'warn' : 'ok' };
  },
  worst(id, at) {
    const lv = ['P1', 'P2', 'PH'].map(t => MECH.status(id, t, at)).filter(Boolean).map(s => s.lv);
    const c = MECH.cert(id, at); if (c) lv.push(c.lv);
    return lv.includes('err') ? 'err' : lv.includes('warn') ? 'warn' : lv.includes('unk') ? 'unk' : 'ok';
  },
};
/* rozpoznawanie oznaczeń z komórek Pracy EZT + SA (np. „24”, „385B”, „136-018”, „1247”) */
/* pamięć podręczna rozpoznawania – żyje tylko w obrębie jednego zdarzenia (czyszczona po zakończeniu zadania i przy każdym save) */
let _rv2C = null;
function resolveVeh2(tok) {
  if (!_rv2C) { _rv2C = new Map(); setTimeout(() => { _rv2C = null; }, 0); }
  const k = String(tok); if (_rv2C.has(k)) return _rv2C.get(k);
  const v = resolveVeh2_(tok); _rv2C.set(k, v); return v;
}
function resolveVeh2_(tok) {
  const t = String(tok).toUpperCase();
  for (const f of S.fleet) { if (f.id.toUpperCase() === t) return f.id; if (String(f.alias || '').toUpperCase().split(/[,\s]+/).includes(t)) return f.id; }
  if (/^\d{3}-\d{3}$/.test(t)) { const m = S.fleet.filter(f => f.id.endsWith(t) || f.id.endsWith(t.slice(4)) && f.ser.endsWith(t.slice(0, 3))); if (m.length === 1) return m[0].id; }
  if (/^\d{3}B$/.test(t)) { const m = S.fleet.filter(f => isCoachVeh(f) && f.id.endsWith('-' + t.slice(0, 3))); if (m.length === 1) return m[0].id; } /* wagon rowerowy: „115B” (w Pracy „18+115b+19” / „18+115-+19”) */
  if (/^\d{4}$/.test(t)) { const m = S.fleet.filter(f => f.id.endsWith('-' + t)); if (m.length === 1) return m[0].id; }
  if (/^\d{1,3}$/.test(t)) { const on = f => !/^(X|UTK|NAPR)$/.test(MECH.avail(f.id, todayIso()) || ''); /* 10.13: krótki numer nigdy nie trafia w pojazd wyłączony */ const m = S.fleet.filter(f => /^(SA|36)/.test(f.ser) && +f.id.slice(-3) === +t && MECH.avail(f.id, todayIso()) !== 'CH' && on(f)); if (m.length === 1) return m[0].id; const m2 = S.fleet.filter(f => +f.id.slice(-3) === +t && /^(SA|36)/.test(f.ser) && on(f)); if (m2.length === 1) return m2[0].id; }
  return null;
}

/* ==========================================================================================
   TŁO 3D – żywa makieta sieci za panelami (GFX3D), z łagodnym zastępstwem 2D
   ========================================================================================== */
const BG3D = {
  ctl: null,
  start() {
    const host = $('#bg3d'); if (!host) return;
    if (false) {
      try { BG3D.ctl = GFX3D.mount(host, { background: true, onPick: t => t && t.uid && gotoRowUid(t.uid, t.date) }); BG3D.ctl.setView && BG3D.ctl.setView('map'); BG3D.loop(); return; }
      catch (e) { console.warn('3D niedostępne', e); }
    }
    // tło jest ukryte – nie rysujemy nic w pętli (oszczędność CPU); zegar symulacji tyka raz na sekundę
    if (!BG3D._iv) BG3D._iv = setInterval(() => { try { MECH.tick(); } catch (e) { } }, 1000);
  },
  trains() {
    const d = MECH.nowIso(), m = MECH.nowMin(); const { list } = liveTrains(d, Math.floor(m));
    return list.map(x => ({ id: x.r.uid, uid: x.r.uid, date: d, label: x.r.nr, from: x.r.od, to: x.r.do, frac: x.frac, kind: /^R|^M/.test(x.r.rodz) && !/^MAN/.test(x.r.rodz) ? 'pas' : /MAN/.test(x.r.rodz) ? 'man' : 'srv', veh: x.veh, series: x.r.seria, obieg: x.ob.id, info: `${x.r.nr} · ${x.ob.id} · ${crewLabel(x.r)}` }));
  },
  loop() {
    let lastUpd = 0;
    const f = t => {
      MECH.tick();
      if (BG3D.ctl && t - lastUpd > 1000) { lastUpd = t; try { BG3D.ctl.setClock && BG3D.ctl.setClock(MECH.nowMin()); BG3D.ctl.update && BG3D.ctl.update(BG3D.trains()); } catch (e) { } }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  },
  fallback(host) {
    const c = h('canvas'); host.append(c); const g = c.getContext('2d'); let W, H;
    const rs = () => { W = c.width = innerWidth * devicePixelRatio; H = c.height = innerHeight * devicePixelRatio; }; rs(); addEventListener('resize', rs);
    const pts = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), v: .0002 + Math.random() * .0006 }));
    const draw = () => {
      MECH.tick(); g.clearRect(0, 0, W, H);
      g.strokeStyle = 'rgba(80,140,200,.08)'; g.lineWidth = 1;
      const hz = H * .62;
      for (let i = -20; i <= 20; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * .02, hz); g.lineTo(W / 2 + i * W * .2, H); g.stroke(); }
      for (let j = 0; j < 14; j++) { const y = hz + Math.pow(j / 14, 2) * (H - hz); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (const p of pts) { p.x += p.v; if (p.x > 1) p.x = 0; g.fillStyle = `rgba(120,200,255,${.15 + p.z * .35})`; g.beginPath(); g.arc(p.x * W, p.y * hz, 1 + p.z * 2, 0, 7); g.fill(); }
      requestAnimationFrame(draw);
    };
    draw();
  },
};

/* 10.62 MECHANIZM KLIKNIĘCIA (22.12.2026, dyspozytor): po przełączeniu zakładki tabela przez ~0,5 s „wjeżdża” (animacja 3D) – kliknięcie trafiało wtedy
   w tło za tabelą i komórka nie dostawała ramki (trzeba było klikać 2 razy). Teraz każde naciśnięcie myszy / dotknięcie od razu KOŃCZY animację,
   a kliknięcie trafia w komórkę, która jest pod kursorem – jak w Excelu, za pierwszym razem, w każdej zakładce. Nie usuwać. */
(() => {
  let fix = 0;
  const ANIM_SEL = '#gridwrap,#sheethost,.view,.main,.twov';
  addEventListener('pointerdown', e => { let hit = false; try { for (const an of document.getAnimations()) { const t = an.effect && an.effect.target; if (t && t.nodeType === 1 && an.playState === 'running' && t.matches(ANIM_SEL)) { try { an.finish(); hit = true; } catch (x) { } } } } catch (x) { } fix = hit ? (e.timeStamp || 1) : 0; }, true);
  addEventListener('mousedown', e => {
    if (!fix || e._fxRe) return; fix = 0;
    const el = document.elementFromPoint(e.clientX, e.clientY); if (!el || el === e.target || (e.target && e.target.nodeType === 1 && e.target.contains(el) && !el.closest('td,th'))) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const n = new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true, view: window, detail: e.detail, screenX: e.screenX, screenY: e.screenY, clientX: e.clientX, clientY: e.clientY, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey, button: e.button, buttons: e.buttons });
    n._fxRe = 1; el.dispatchEvent(n);
  }, true);
})();
/* 10.62 STRAŻNIK RAMKI (22.12.2026, dyspozytor): po każdym kliknięciu / dotknięciu program sprawdza (zaraz i jeszcze 2× po chwili), czy ramka kursora
   stoi na zaznaczonej komórce – Praca i każda inna zakładka. Jeśli nie (np. komórka przerysowana w tym samym momencie), rysuje ją od nowa. Niczego nie zmienia
   w danych ani w zaznaczeniu – tylko pokazuje ramkę tam, gdzie jest kursor. Nie usuwać. */
(() => {
  const chk = () => { try {
    if (typeof S === 'undefined' || S.view !== 'grid') return;
    const gw = document.getElementById('gridwrap');
    if (gw && gw.offsetParent && typeof G !== 'undefined' && G.tds && G.sel) { const td = G.tds[G.sel.r] && G.tds[G.sel.r][G.sel.c]; if (td && (!td.isConnected || !td.classList.contains('cur')) && typeof paintSel === 'function') paintSel(); }
    else if (typeof SimpleSheet !== 'undefined' && SimpleSheet.active) { const sh = SimpleSheet.active; const td = sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c]; if (td && td.isConnected && !td.classList.contains('cur') && typeof sh.paint === 'function') sh.paint(); }
  } catch (e) { } };
  const run = () => { requestAnimationFrame(chk); setTimeout(chk, 150); setTimeout(chk, 450); };
  addEventListener('mouseup', run, true); addEventListener('touchend', run, { capture: true, passive: true });
})();
