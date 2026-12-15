/* =====================================================================
   GFX – warstwa graficzna 2D „Praca SA – PRS Gdynia”
   Samodzielny moduł (bez zależności). Definiuje window.GFX:
   SERIES, parse, trainSVG, icon, emblem, NET (+alias/path/pointAt), netSVG
   ===================================================================== */
(function () {
  'use strict';
  const GFX = (window.GFX = window.GFX || {});
  let UID = 0;
  const uid = p => (p || 'g') + (++UID).toString(36) + Math.random().toString(36).slice(2, 5);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r2 = n => Math.round(n * 100) / 100;

  /* ------------------------------------------------------------------
     1. SERIE POJAZDÓW
     ------------------------------------------------------------------ */
  const T = { elec: 'elektryczny', diesel: 'spalinowy', hybrid: 'hybrydowy' };
  const S = {
    EN57: { nose: 'old', model: 'EN57 (Pafawag 5B/6B)', len: 64, vmax: 110, traction: 'elec', seats: 212, type: 'EZT', maker: 'Pafawag' },
    EN57AL: { nose: 'flat', model: 'EN57AL – modernizacja', len: 65, vmax: 120, traction: 'elec', seats: 184, type: 'EZT', maker: 'ZNTK Mińsk Maz.' },
    EN57ALd: { nose: 'flat', model: 'EN57ALd – modernizacja', len: 65, vmax: 120, traction: 'elec', seats: 184, type: 'EZT', maker: 'ZNTK Mińsk Maz.' },
    EN57AP: { nose: 'flat', model: 'EN57AP – Pesa', len: 65, vmax: 120, traction: 'elec', seats: 186, type: 'EZT', maker: 'Pesa' },
    EN71: { nose: 'old', model: 'EN71', len: 86, vmax: 110, traction: 'elec', seats: 288, type: 'EZT', maker: 'Pafawag' },
    EN90: { nose: 'impuls', model: 'Newag 36WEa Impuls', len: 90.4, vmax: 160, traction: 'elec', seats: 264, type: 'EZT', maker: 'Newag', alias: 'Impuls', art: 1 },
    '31WEbb': { nose: 'impuls', model: 'Newag 31WE Impuls', len: 75.6, vmax: 160, traction: 'elec', seats: 220, type: 'EZT', maker: 'Newag', alias: 'Impuls', art: 1 },
    '36WEhb': { nose: 'impuls', model: 'Newag Impuls 2 hybryda', len: 59, vmax: 160, traction: 'hybrid', seats: 168, type: 'hybryda', maker: 'Newag', alias: 'Impuls 2 hybryda', art: 1 },
    SA103: { nose: 'pesa', model: 'Pesa 214M', len: 24.5, vmax: 120, traction: 'diesel', seats: 60, type: 'SZT', maker: 'Pesa' },
    SA109: { nose: 'flat', model: 'ZNTK 213M', len: 28, vmax: 100, traction: 'diesel', seats: 72, type: 'SZT', maker: 'ZNTK Poznań' },
    SA131: { nose: 'pesa', model: 'Pesa 218Ma', len: 42, vmax: 120, traction: 'diesel', seats: 110, type: 'SZT', maker: 'Pesa', art: 1 },
    SA132: { nose: 'pesa', model: 'Pesa 218Mb', len: 42, vmax: 120, traction: 'diesel', seats: 110, type: 'SZT', maker: 'Pesa', art: 1 },
    SA133: { nose: 'pesa', model: 'Pesa 218M', len: 42, vmax: 120, traction: 'diesel', seats: 110, type: 'SZT', maker: 'Pesa', art: 1 },
    SA135: { nose: 'pesa', model: 'Pesa 214Mb', len: 24, vmax: 120, traction: 'diesel', seats: 64, type: 'SZT', maker: 'Pesa' },
    SA136: { nose: 'pesa', model: 'Pesa 218Mb', len: 54.73, vmax: 120, traction: 'diesel', seats: 150, type: 'SZT', maker: 'Pesa', art: 1 },
    SA137: { nose: 'newag', model: 'Newag 221M', len: 43, vmax: 120, traction: 'diesel', seats: 118, type: 'SZT', maker: 'Newag', art: 1 },
    SA138: { nose: 'pesa', model: 'Pesa 219M', len: 59, vmax: 120, traction: 'diesel', seats: 160, type: 'SZT', maker: 'Pesa', art: 1 },
    SA139: { nose: 'link', model: 'Pesa Link 222M', len: 44, vmax: 120, traction: 'diesel', seats: 118, type: 'SZT', maker: 'Pesa', alias: 'Link' },
    '120A': { nose: 'coach', model: 'Wagon rowerowy 120A (bez napędu)', len: 24.5, vmax: 120, traction: 'none', type: 'wagon', maker: 'HCP Poznań', coach: 1 },
    SN83: { nose: 'old', model: 'Fiat/Alstom 2-cz.', len: 43.5, vmax: 100, traction: 'diesel', seats: 120, type: 'SZT', maker: 'Fiat/Alstom' },
    GEN: { nose: 'pesa', model: '—', len: 43, vmax: 120, traction: 'diesel', seats: 120, type: 'SZT', maker: '—', generic: 1 }
  };
  { const LVM = { EN57: 'pr', EN71: 'pr', EN57ALd: 'pr2', SA137: 'pr2', EN57AL: 'pom', EN57AP: 'pom', EN90: 'pom', '31WEbb': 'pom', '36WEhb': 'pom', SA133: 'pom', SA136: 'pom', SA138: 'pom', '120A': 'w120' }; for (const k in LVM) if (S[k]) S[k].livery = LVM[k]; }
  for (const k in S) {
    const s = S[k];
    s.key = k;
    s.name = k === 'GEN' ? 'Pojazd' : k + (s.alias ? ' ' + s.alias : '');
    s.bodies = Math.max(1, Math.round(s.len / 22));
    s.tractionName = T[s.traction] || 'bez napędu';
    s.pantograph = s.traction === 'elec' || s.traction === 'hybrid';
    s.diesel = s.traction === 'diesel' || s.traction === 'hybrid';
  }
  GFX.SERIES = S;
  const KEYS = Object.keys(S).filter(k => k !== 'GEN').sort((a, b) => b.length - a.length);
  const ALIASES = { IMPULS: 'EN90', LINK: 'SA139' };

  /** "SA136-018+SA133" -> [{key,number,s}] */
  GFX.parse = function (str) {
    const out = [];
    let last = null;
    String(str == null ? '' : str).split('+').forEach(p => {
      p = p.trim();
      if (!p) return;
      const up = p.toUpperCase().replace(/\s+/g, '');
      let key = KEYS.find(k => up.startsWith(k.toUpperCase())) || null;
      if (!key) for (const a in ALIASES) if (up.startsWith(a)) key = ALIASES[a];
      let num = '';
      if (key) {
        const rest = p.replace(/\s+/g, '').slice(key.length).replace(/^[-–_.\s]+/, '');
        if (/^\d/.test(rest)) num = rest;
      } else if (last && /^\d+[a-z]?$/i.test(p)) {
        key = last;
        num = p;
      }
      if (!key && /^\d{4}$/.test(p.trim())) { key = 'EN57'; num = p.trim(); }
      if (!key) key = 'GEN';
      last = key;
      out.push({ key, number: num ? (key === 'GEN' ? num : key + '-' + num) : '', s: S[key] });
    });
    if (!out.length) out.push({ key: 'GEN', number: '', s: S.GEN });
    return out;
  };

  /* ------------------------------------------------------------------
     2. RYSUNEK BOCZNY POJAZDU (SVG 2.5D)
     ------------------------------------------------------------------ */
  /* ---- profile czoła: [d – odległość od czoła w głąb pudła (m), h – wysokość nad szyną (m)] ---- */
  const NOSE = {
    old: { p: [[0.25, 0.95], [0.02, 1.25], [0, 2.2], [0.06, 3.3], [0.32, 3.85], [0.8, 4.0]], ws: [2.4, 3.3], smooth: 1, hl: 1.75 },
    flat: { p: [[0.3, 0.95], [0.02, 1.25], [0, 2.25], [0.45, 3.5], [0.95, 3.92], [1.45, 4.0]], ws: [2.3, 3.5], smooth: 1, hl: 1.7 },
    pesa: { p: [[0.55, 0.95], [0.06, 1.3], [0, 1.95], [0.3, 2.55], [1.45, 3.6], [2.4, 4.0]], ws: [2.5, 3.62], smooth: 1, hl: 1.75 },
    newag: { p: [[0.45, 0.95], [0, 1.25], [0, 2.05], [0.55, 2.5], [1.75, 3.72], [2.3, 4.0]], ws: [2.5, 3.72], smooth: 0, hl: 1.7 },
    link: { p: [[0.6, 0.95], [0.05, 1.35], [0, 2.0], [0.4, 2.6], [1.3, 3.55], [2.2, 4.0]], ws: [2.6, 3.55], smooth: 1, hl: 1.8 },
    impuls: { p: [[0.8, 0.95], [0.12, 1.2], [0, 1.65], [0.6, 2.35], [2.5, 3.68], [3.4, 4.0]], ws: [2.4, 3.7], smooth: 1, hl: 1.6 }
  };
  GFX.NOSE = NOSE;
  const dAt = (N, h) => {
    const p = N.p;
    for (let i = 1; i < p.length; i++) if (h <= p[i][1]) { const t = (h - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1); return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t; }
    return p[p.length - 1][0];
  };
  GFX._dAt = dAt;
  /** obrys boczny pudła (x wzdłuż, czoło przy +L/2; h w górę) -> komendy M/L/Q */
  function outline(L, nf, nr, nose) {
    const a = -L / 2, b = L / 2, B = 0.95, R = 4.0, N = NOSE[nose] || NOSE.pesa, out = [];
    const seq = pts => {
      out.push(['L', pts[0][0], pts[0][1]]);
      if (!N.smooth) { for (let i = 1; i < pts.length; i++) out.push(['L', pts[i][0], pts[i][1]]); return; }
      for (let i = 1; i < pts.length - 1; i++) out.push(['Q', pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]);
      out.push(['L', pts[pts.length - 1][0], pts[pts.length - 1][1]]);
    };
    out.push(['M', a + (nr ? N.p[0][0] : 0.3), B]);
    if (nf) seq(N.p.map(([d, h]) => [b - d, h]));
    else out.push(['L', b - 0.3, B], ['Q', b, B, b, B + 0.3], ['L', b, R - 0.35], ['Q', b, R, b - 0.35, R]);
    if (nr) seq(N.p.slice().reverse().map(([d, h]) => [a + d, h]));
    else out.push(['L', a + 0.35, R], ['Q', a, R, a, R - 0.35], ['L', a, B + 0.3], ['Q', a, B, a + 0.3, B]);
    return out;
  }
  GFX._outline = outline;
  /** malowanie POLREGIO – lista prymitywów w układzie (x,h) pudła; wspólna dla SVG i tekstur 3D */
  GFX.LIVERY = { body: '#f2f4f6', roof: '#a3aab2', band: '#30363d', red: '#d2141e', skirt: '#2a2f35', glass: '#1b232c', win: '#24303c', door: '#d3d8de', lamp: '#fff6d8', yellow: '#f2c200' };
  function livery(L, nf, nr, nose) {
    const a = -L / 2, b = L / 2, N = NOSE[nose] || NOSE.pesa, P = [];
    const R = (x0, h0, x1, h1, f, o) => P.push(Object.assign({ t: 'r', x0: Math.min(x0, x1), h0, x1: Math.max(x0, x1), h1, f }, o));
    const Pg = (pts, f, o) => P.push(Object.assign({ t: 'p', pts, f }, o));
    R(a - 1, 0.8, b + 1, 4.3, 'body');
    R(a - 1, 3.9, b + 1, 4.3, 'roof');
    R(a - 1, 2.2, b + 1, 3.22, 'band');
    R(a - 1, 1.32, b + 1, 1.72, 'stripe');
    R(a - 1, 0.8, b + 1, 1.3, 'skirt');
    const ends = [];
    if (nf) ends.push([b, -1]);
    if (nr) ends.push([a, 1]);
    ends.forEach(([E, s]) => {
      const X = d => E + s * d, w0 = N.ws[0], w1 = N.ws[1], d0 = dAt(N, w0), d1 = dAt(N, w1);
      Pg([[X(-0.6), 1.3], [X(d0 + 3.6), 1.3], [X(d0 + 2.0), w0 - 0.05], [X(-0.6), w0 - 0.05]], 'mask');
      Pg([[X(-0.6), w0], [X(d0 + 0.75), w0], [X(d1 + 0.55), w1], [X(-0.6), w1]], 'glass');
      R(X(d0 + 1.25), 2.42, X(d0 + 2.0), 3.08, 'glass');
      P.push({ t: 'c', x: X(dAt(N, N.hl) + 0.14), h: N.hl, r: 0.13, f: 'lamp', s });
    });
    const cab = dAt(N, 2.5) + 2.7;
    const s0 = a + (nr ? cab : 0.6), s1 = b - (nf ? cab : 0.6), span = s1 - s0;
    const doors = span > 13 ? [s0 + span * 0.17, s1 - span * 0.17] : span > 4 ? [(s0 + s1) / 2] : [];
    const DW = 1.4;
    let x = s0 + 0.15, wi = 0;
    while (x + 1.2 <= s1) {
      const ww = 1.5;
      if (doors.some(d => x + ww > d - DW / 2 - 0.3 && x < d + DW / 2 + 0.3)) { x += 0.3; continue; }
      R(x, 2.32, x + ww, 3.1, 'win', { lit: 1, rr: 0.12, i: wi++ });
      x += ww + 0.28;
    }
    doors.forEach(d => {
      R(d - DW / 2, 0.98, d + DW / 2, 3.32, 'door', { stroke: 1 });
      R(d - DW / 2 + 0.13, 2.05, d - 0.06, 3.15, 'glass', { lit: 1 });
      R(d + 0.06, 2.05, d + DW / 2 - 0.13, 3.15, 'glass', { lit: 1 });
      R(d - DW / 2, 1.5, d + DW / 2, 1.62, 'yellow');
    });
    return { P, doors };
  }
  GFX._livery = livery;
  /* malowanie każdej jednostki wg zdjęć (stan 2026):
     pom – „Pomorskie”: białe pudło, czarny pas okien i maska czoła, czerwone drzwi, napis !Pomorskie + gryf
     pr2 – POLREGIO czerwono-pomarańczowe (SZT), prR – POLREGIO czerwone EN57 z pomarańczowym pasem, prO – stare pomarańczowo-szare EN57 */
  const UNIT_LIV = {
    'SA136-007': 'pr2', 'SA136-008': 'pr2', 'SA136-009': 'pr2',
    'SA137-006': 'pr2', 'SA137-007': 'pr2', 'SA137-009': 'pr2',
    'SA138-005': 'pr2',
    'SA133-004': 'pr2', 'SA133-005': 'pr2',
    'EN57-1185': 'prO', 'EN57-1280': 'prO', 'EN57-1482': 'prO'
  };
  const SER_LIV = { EN57: 'prR', EN71: 'prR', EN57AL: 'pom', EN57ALd: 'pom', EN57AP: 'pom', EN90: 'imp', '36WEhb': 'imp', SA133: 'pom', SA136: 'pom', SA137: 'pom', SA138: 'pom', '31WEbb': 'imp', '120A': 'w120' };
  GFX.liveryOf = (key, number) => UNIT_LIV[number] || SER_LIV[key] || (S[key] && S[key].livery) || '';

  const Y = { roof: 1.33, bot: 4.38, wheel: 4.98, rail: 5.42, H: 5.75, base: 5.33 };

  GFX.trainSVG = function (series, opts) {
    opts = opts || {};
    const units = GFX.parse(series);
    const id = uid('t');
    const comp = L => (opts.pxPerM ? L : L <= 30 ? L : 30 + (L - 30) * 0.42);
    const M = 0.9, GAP = 0.9;
    let total = M;
    const plan = units.map((u, i) => {
      const L = comp(u.s.len);
      const p = { u, x: total, L };
      total += L + (i < units.length - 1 ? GAP : 0);
      return p;
    });
    total += M;
    const W = opts.pxPerM ? total * opts.pxPerM : opts.width || 260;
    const Hpx = (W * Y.H) / total;
    const g = [];
    const defs = `<defs>
<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f1f3f6"/><stop offset="1" stop-color="#d9dee4"/></linearGradient>
<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8323b"/><stop offset=".5" stop-color="#d2141e"/><stop offset="1" stop-color="#a50f17"/></linearGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a525c"/><stop offset="1" stop-color="#262b31"/></linearGradient>
<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8096"/><stop offset=".45" stop-color="#26313d"/><stop offset="1" stop-color="#151b22"/></linearGradient>
<linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b424a"/><stop offset="1" stop-color="#262b31"/></linearGradient>
<linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#c3cad2"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
<linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".08" stop-color="#000" stop-opacity="0"/><stop offset=".92" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
<radialGradient id="${id}k" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6b737c"/><stop offset=".55" stop-color="#2d3238"/><stop offset="1" stop-color="#16191d"/></radialGradient>
<radialGradient id="${id}sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>`;
    const FILL = { body: `url(#${id}b)`, red: `url(#${id}r)`, skirt: `url(#${id}s)`, glass: `url(#${id}w)`, win: `url(#${id}w)`, band: `url(#${id}n)`, door: `url(#${id}d)`, roof: '#b9c0c8', lamp: '#fff6d8', yellow: '#f2c200' };
    g.push(`<ellipse cx="${total / 2}" cy="${Y.rail + 0.06}" rx="${total / 2}" ry=".26" fill="url(#${id}sh)"/>`);
    g.push(`<rect x="${M * 0.3}" y="${Y.rail - 0.04}" width="${total - M * 0.6}" height=".1" rx=".05" fill="#9aa4ae"/>`);

    plan.forEach((p, ui) => {
      const s = p.u.s, nb = s.bodies, J = 0.55;
      const bl = (p.L - J * (nb - 1)) / nb;
      const bodies = [];
      for (let i = 0; i < nb; i++) {
        const x0 = p.x + i * (bl + J);
        bodies.push({ x0, x1: x0 + bl, nf: !s.coach && i === 0, nr: !s.coach && i === nb - 1 }); /* wagon 120A – bez kabin */
      }
      const bog = [];
      bodies.forEach((b, i) => {
        if (s.art) {
          if (i === 0) bog.push(b.x0 + 2.6);
          if (i < nb - 1) bog.push(b.x1 + J / 2);
          if (i === nb - 1) bog.push(b.x1 - 2.6);
        } else bog.push(b.x0 + Math.max(2.4, bl * 0.14), b.x1 - Math.max(2.4, bl * 0.14));
      });
      bog.forEach(x => {
        g.push(`<rect x="${r2(x - 1.45)}" y="4.36" width="2.9" height=".5" rx=".16" fill="#2b3138"/>`);
        [-0.82, 0.82].forEach(o => g.push(`<circle cx="${r2(x + o)}" cy="${Y.wheel}" r=".43" fill="url(#${id}k)"/><circle cx="${r2(x + o)}" cy="${Y.wheel}" r=".13" fill="#9aa3ad"/>`));
        g.push(`<rect x="${r2(x - 0.4)}" y="4.52" width=".8" height=".3" rx=".08" fill="#59626c"/>`);
      });
      bodies.forEach((b, i) => {
        if (i < nb - 1) {
          const gx = b.x1 - 0.1;
          g.push(`<rect x="${r2(gx)}" y="1.6" width="${J + 0.2}" height="2.55" rx=".1" fill="#3a4048"/>`);
        }
      });
      if (ui < plan.length - 1) g.push(`<rect x="${r2(p.x + p.L - 0.2)}" y="3.92" width="${GAP + 0.4}" height=".24" rx=".08" fill="#2b3138"/>`);
      bodies.forEach((b, i) => {
        const cx = (b.x0 + b.x1) / 2, bw = Math.min(4.2, bl * 0.32);
        const pant = s.pantograph && i === (nb > 1 ? 1 : 0);
        if (!pant) g.push(`<rect x="${r2(cx - bw / 2)}" y="${Y.roof - 0.3}" width="${r2(bw)}" height=".36" rx=".12" fill="#c3cad2" stroke="#9aa4ae" stroke-width=".04"/>`);
        if (s.diesel && (i === 0 || i === nb - 1) && !(nb === 1 && s.pantograph)) {
          const ex = i === 0 ? b.x0 + 3.6 : b.x1 - 3.6;
          g.push(`<rect x="${r2(ex - 0.7)}" y="${Y.roof - 0.22}" width="1.4" height=".28" rx=".08" fill="#8d959e"/><rect x="${r2(ex - 0.16)}" y="${Y.roof - 0.62}" width=".32" height=".46" rx=".06" fill="#4a525c"/>`);
        }
        if (pant) {
          const px = cx;
          g.push(`<rect x="${r2(px - 1.4)}" y="${Y.roof - 0.2}" width="2.8" height=".26" rx=".08" fill="#9aa4ae"/>`);
          g.push(`<path d="M${r2(px - 1.0)},${Y.roof - 0.18}L${r2(px + 0.35)},${Y.roof - 0.72}L${r2(px - 0.45)},${Y.roof - 1.02}M${r2(px - 1.15)},${Y.roof - 1.02}H${r2(px + 0.3)}" fill="none" stroke="#3b4450" stroke-width=".09" stroke-linecap="round" stroke-linejoin="round"/>`);
        }
      });
      bodies.forEach((b, bi) => {
        const cid = `${id}c${ui}_${bi}`;
        const X = x => r2(b.x0 + (bl / 2 - x)), H = h => r2(Y.base - h);
        const d = outline(bl, b.nf, b.nr, s.nose).map(c => c[0] + (c[0] === 'Q' ? `${X(c[1])},${H(c[2])} ${X(c[3])},${H(c[4])}` : `${X(c[1])},${H(c[2])}`)).join('') + 'Z';
        g.push(`<clipPath id="${cid}"><path d="${d}"/></clipPath>`);
        const inner = [];
        livery(bl, b.nf, b.nr, s.nose).P.forEach(q => {
          const f = FILL[q.f];
          if (q.t === 'r') inner.push(`<rect x="${Math.min(X(q.x0), X(q.x1))}" y="${H(q.h1)}" width="${r2(q.x1 - q.x0)}" height="${r2(q.h1 - q.h0)}"${q.rr ? ` rx="${q.rr}"` : ''} fill="${f}"${q.stroke ? ' stroke="#8a949e" stroke-width=".05"' : ''}/>`);
          else if (q.t === 'p') inner.push(`<path d="M${q.pts.map(([x, h]) => X(x) + ',' + H(h)).join('L')}Z" fill="${f}"/>`);
          else inner.push(`<circle cx="${X(q.x)}" cy="${H(q.h)}" r="${q.r}" fill="${f}" stroke="#9aa4ae" stroke-width=".03"/>`);
        });
        inner.push(`<rect x="${b.x0 - 1}" y="0" width="${bl + 2}" height="${Y.bot}" fill="url(#${id}h)"/>`);
        inner.push(`<rect x="${b.x0}" y="0" width="${bl}" height="${Y.bot}" fill="url(#${id}e)"/>`);
        g.push(`<g clip-path="url(#${cid})">${inner.join('')}</g>`);
        g.push(`<path d="${d}" fill="none" stroke="#7f8a95" stroke-width=".05"/>`);
      });
      const num = p.u.number || (ui === 0 && opts.number) || '';
      if (num && s.len >= 20) {
        const b = bodies[0], N = NOSE[s.nose] || NOSE.pesa;
        g.push(`<text x="${r2(b.x0 + dAt(N, 2.5) + 3.0)}" y="${r2(Y.base - 1.4)}" font-family="Segoe UI,Roboto,Arial,sans-serif" font-size=".32" font-weight="700" fill="#fff" letter-spacing=".02">${esc(num)}</text>`);
      }
    });
    let hl = '';
    if (opts.highlight) hl = `<rect x=".12" y=".12" width="${r2(total - 0.24)}" height="${Y.H - 0.24}" rx=".5" fill="${esc(opts.highlight)}" fill-opacity=".08" stroke="${esc(opts.highlight)}" stroke-width=".16"/>`;
    const st = opts.dim ? ' style="filter:grayscale(1);opacity:.45"' : '';
    const title = units.map(u => u.number || u.s.name).join(' + ');
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gfx-train" viewBox="0 0 ${r2(total)} ${Y.H}" width="${Math.round(W)}" height="${Math.round(Hpx)}"${st} role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${defs}${hl}${g.join('')}</svg>`;
  };

  /* ------------------------------------------------------------------
     3. IKONY (24×24, obrys 1.6, currentColor)
     ------------------------------------------------------------------ */
  function gearPath() {
    const n = 8, R = 9.6, r = 7.4, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, w = Math.PI / n;
      [[a - w * 0.95, r], [a - w * 0.45, R], [a + w * 0.45, R], [a + w * 0.95, r]].forEach(([ang, rr]) => pts.push(r2(12 + rr * Math.cos(ang)) + ',' + r2(12 + rr * Math.sin(ang))));
    }
    return 'M' + pts.join('L') + 'Z';
  }
  function rays(cx, cy, r0, r1, n) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      d += `M${r2(cx + r0 * Math.cos(a))},${r2(cy + r0 * Math.sin(a))}L${r2(cx + r1 * Math.cos(a))},${r2(cy + r1 * Math.sin(a))}`;
    }
    return d;
  }
  const I = {
    grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>',
    gantt: '<path d="M4 3.5v17h16.5"/><rect x="7" y="6" width="7" height="3" rx="1"/><rect x="10" y="11" width="8" height="3" rx="1"/><rect x="8" y="16" width="5" height="1.6" rx=".8"/>',
    map: '<path d="M3 6.2l6-2.7 6 2.7 6-2.7v14.3l-6 2.7-6-2.7-6 2.7z"/><path d="M9 3.5v14.3M15 6.2v14.3"/>',
    cube: '<path d="M12 2.8l8.2 4.6v9.2L12 21.2l-8.2-4.6V7.4z"/><path d="M3.8 7.4L12 12l8.2-4.6M12 12v9.2"/>',
    train: '<rect x="5.5" y="3" width="13" height="14" rx="3.5"/><path d="M5.5 10.5h13M9 6h6"/><circle cx="8.8" cy="13.7" r=".9"/><circle cx="15.2" cy="13.7" r=".9"/><path d="M8.5 17l-2.5 4M15.5 17l2.5 4M7.2 19.5h9.6"/>',
    fleet: '<path d="M2.5 7.5h13.2a4.3 4.3 0 0 1 4.3 4.3v3.2a1 1 0 0 1-1 1H2.5"/><path d="M5.5 10.5h2.5M10 10.5h2.5M16 10.5h1.3"/><circle cx="6.5" cy="18.3" r="1.4"/><circle cx="15.5" cy="18.3" r="1.4"/><path d="M2 21h20"/>',
    users: '<circle cx="9" cy="8" r="3.3"/><path d="M2.8 19.5c0-3.4 2.8-5.8 6.2-5.8s6.2 2.4 6.2 5.8"/><path d="M15.5 4.9a3.1 3.1 0 0 1 0 6"/><path d="M17.4 14.1c2.3.6 3.8 2.6 3.8 5.4"/>',
    fuel: '<path d="M4.5 20.5V5.2a1.9 1.9 0 0 1 1.9-1.9h6.4a1.9 1.9 0 0 1 1.9 1.9v15.3"/><path d="M3 20.5h13M4.5 10h10.2"/><path d="M14.7 7.5l3 2.6v7.1a1.5 1.5 0 0 0 3 0V9.3L17.6 6"/>',
    wrench: '<path d="M14.6 6.4a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.4-3.4a5.6 5.6 0 0 1-7.4 7.4l-6.6 6.6a2 2 0 0 1-2.9-2.9l6.6-6.6a5.6 5.6 0 0 1 7.4-7.4z"/>',
    alert: '<path d="M10.3 4.3L2.6 17.6a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.2M12 17.2h.01"/>',
    check: '<path d="M4.8 12.6l4.5 4.5 9.9-10"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.3M12 7.8h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.4 2.1"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 14h.01M12 14h.01M16.5 14h.01M7.5 17h.01M12 17h.01"/>',
    print: '<path d="M7 8.5V3.5h10v5"/><rect x="3" y="8.5" width="18" height="8.5" rx="2"/><rect x="7" y="13.5" width="10" height="7" rx="1"/><path d="M17.5 11.5h.01"/>',
    excel: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9.2 11.6l5.6 5.8M14.8 11.6l-5.6 5.8"/>',
    upload: '<path d="M12 15.5V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    download: '<path d="M12 4v11.5M7.5 11L12 15.5l4.5-4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="M20 20l-4.4-4.4"/>',
    settings: '<path d="' + gearPath() + '"/><circle cx="12" cy="12" r="3"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/>',
    command: '<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
    paste: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><rect x="9" y="2.8" width="6" height="3.4" rx="1"/><path d="M9 11.5h6M9 15.5h4"/>',
    filter: '<path d="M3.5 5h17l-6.5 8v5.6l-4 2V13z"/>',
    eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    star: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 17l-5.5 2.9 1.2-6.1-4.5-4.2 6.1-.8z"/>',
    moon: '<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.4 6.4 0 0 0 10.6 10.6z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="' + rays(12, 12, 6.6, 9.2, 8) + '"/>',
    play: '<path d="M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11-7.2a.8.8 0 0 0 0-1.4l-11-7.2a.8.8 0 0 0-1.2.7z"/>',
    pause: '<rect x="6.5" y="5" width="3.6" height="14" rx="1"/><rect x="13.9" y="5" width="3.6" height="14" rx="1"/>',
    'chevron-left': '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    'chevron-right': '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    history: '<path d="M3.6 12a8.4 8.4 0 1 0 2.5-6"/><path d="M3.5 3.8v4.6h4.6"/><path d="M12 7.6V12l3 2"/>',
    route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18h7.3a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6h7.3"/>',
    depot: '<path d="M3 20.5V9l9-5 9 5v11.5"/><path d="M7 20.5v-7h10v7M7 17h10M3 20.5h18"/>',
    sigma: '<path d="M17.5 5H6.5l6 7-6 7h11"/>'
  };
  GFX.ICONS = Object.keys(I);
  GFX.icon = function (name, size) {
    size = size || 16;
    const body = I[name] || I.info;
    return `<svg class="gfx-ic gfx-ic-${esc(name)}" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  };

  /* ------------------------------------------------------------------
     4. EMBLEMAT (neutralny, autorski)
     ------------------------------------------------------------------ */
  GFX.emblem = function (size) {
    size = size || 32;
    const id = uid('e');
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gfx-emblem" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="PRS Gdynia"><defs>
<linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16a06a"/><stop offset="1" stop-color="#0a4d31"/></linearGradient>
<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="${id}c"><rect x="2" y="2" width="60" height="60" rx="15"/></clipPath></defs>
<rect x="2" y="2" width="60" height="60" rx="15" fill="url(#${id}a)"/>
<g clip-path="url(#${id}c)">
<path d="M2 40c8-5 14-5 20 0s12 5 20 0 14-5 20 0v24H2z" fill="#0b3f6b" opacity=".55"/>
<path d="M2 45c8-5 14-5 20 0s12 5 20 0 14-5 20 0" fill="none" stroke="#7fd3ff" stroke-width="2.4" stroke-linecap="round" opacity=".95"/>
<path d="M2 51c8-5 14-5 20 0s12 5 20 0 14-5 20 0" fill="none" stroke="#7fd3ff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>
<path d="M27 9L17 41M37 9l10 32" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
<path d="M27.6 15h8.8M26.2 21h11.6M24.6 27h14.8M22.8 33.5h18.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>
<circle cx="32" cy="9.5" r="2.6" fill="#d2141e" stroke="#fff" stroke-width="1.4"/>
<rect x="2" y="2" width="60" height="30" fill="url(#${id}b)"/></g>
<rect x="2.5" y="2.5" width="59" height="59" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".25"/></svg>`;
  };

  /* ------------------------------------------------------------------
     5. SIEĆ – schemat Trójmiasta, Kaszub i Helu
     ------------------------------------------------------------------ */
  // rzut + lupa (powiększenie aglomeracji trójmiejskiej w schemacie)
  // skala rzeczywista: bez powiększeń fragmentów mapy – odległości między stacjami zgodne z terenem
  const WARPS = [];
  const warp = (x, y) => {
    for (const [cx, cy, R, m] of WARPS) {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) / R, f = 1 + m * Math.exp(-r * r);
      x = cx + dx * f;
      y = cy + dy * f;
    }
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  };
  const KX = 1260 * Math.cos(54.5 * Math.PI / 180); // ≈ 731,6 j./° długości – ta sama skala co szerokość (≈ 11,33 j./km)
  const proj = (lon, lat) => warp(60 + (lon - 18.1) * KX, 20 + (54.84 - lat) * 1260);
  // wygenerowane: tools/map_build.py (współrzędne stacji i przystanków z Wikipedii, brakujące interpolowane po km)
  // id, nazwa, lon, lat, rodzaj, strona etykiety, przystanek, przelot (SKM – pociągi PR bez postoju)
  const ST = [
    ["red", "Reda", 18.35333, 54.59444, "major", "l", 0, 0],
    ["rek", "Reda Rekowo", 18.36389, 54.63194, "minor", "l", 1, 0],
    ["mrz", "Mrzezino", 18.41306, 54.65306, "minor", "l", 0, 0],
    ["gni", "Żelistrzewo", 18.41611, 54.67417, "minor", "l", 1, 0],
    ["puc", "Puck", 18.40833, 54.71556, "major", "l", 0, 0],
    ["swa", "Swarzewo", 18.38239, 54.75257, "minor", "l", 1, 0],
    ["wla", "Władysławowo", 18.40167, 54.79361, "major", "l", 0, 0],
    ["wlp", "Władysławowo Port", 18.41472, 54.79472, "minor", "b", 1, 0],
    ["cha", "Chałupy", 18.50028, 54.76222, "minor", "t", 1, 0],
    ["kuz", "Kuźnica", 18.57722, 54.73639, "minor", "t", 0, 0],
    ["jaw", "Jastarnia Wczasy", 18.65458, 54.70826, "minor", "b", 1, 0],
    ["jas", "Jastarnia", 18.67747, 54.70122, "major", "t", 0, 0],
    ["jur", "Jurata", 18.71222, 54.68528, "minor", "t", 1, 0],
    ["hel", "Hel", 18.8012, 54.61101, "major", "r", 0, 0],
    ["wrz", "Gdańsk Wrzeszcz", 18.60528, 54.38194, "major", "r", 0, 0],
    ["str", "Gdańsk Strzyża", 18.57778, 54.39111, "minor", "b", 1, 0],
    ["nie", "Gdańsk Niedźwiednik", 18.57181, 54.37722, "minor", "b", 1, 0],
    ["bre", "Gdańsk Brętowo", 18.57556, 54.36611, "minor", "b", 1, 0],
    ["jsn", "Gdańsk Jasień", 18.55, 54.35361, "minor", "b", 1, 0],
    ["kie", "Gdańsk Kiełpinek", 18.52806, 54.35556, "minor", "b", 1, 0],
    ["mat", "Gdańsk Matarnia", 18.505, 54.37458, "minor", "b", 1, 0],
    ["x01", "Gdańsk Firoga", 18.48678, 54.37828, "minor", "b", 1, 0],
    ["por", "Gdańsk Port Lotniczy", 18.46722, 54.3825, "major", "b", 0, 0],
    ["reb", "Gdańsk Rębiechowo", 18.44361, 54.38833, "minor", "l", 1, 0],
    ["gos", "Gdańsk Osowa", 18.45194, 54.42083, "minor", "l", 0, 0],
    ["x02", "Kościerzyna", 17.99528, 54.12056, "major", "l", 0, 0],
    ["x03", "Skorzewo", 17.98139, 54.16528, "minor", "l", 1, 0],
    ["x04", "Gołubie Kaszubskie", 18.03583, 54.21194, "minor", "l", 0, 0],
    ["x05", "Krzeszna", 18.09139, 54.23583, "minor", "l", 1, 0],
    ["x06", "Wieżyca", 18.12861, 54.23444, "minor", "l", 1, 0],
    ["x07", "Sławki", 18.175, 54.25667, "minor", "l", 1, 0],
    ["som", "Somonino", 18.1925, 54.26972, "major", "b", 0, 0],
    ["x08", "Kiełpino Kartuskie", 18.23111, 54.28694, "minor", "l", 1, 0],
    ["x09", "Babi Dół", 18.28861, 54.30167, "minor", "l", 1, 0],
    ["gli", "Glincz", 18.32426, 54.32669, "node", "b", 0, 1],
    ["bor", "Borkowo", 18.33333, 54.33306, "minor", "l", 1, 0],
    ["x10", "Żukowo", 18.36333, 54.34472, "minor", "l", 1, 0],
    ["zuk", "Żukowo Wschodnie", 18.37361, 54.34861, "minor", "l", 0, 0],
    ["x11", "Pępowo Kartuskie", 18.40092, 54.36653, "minor", "l", 1, 0],
    ["x12", "Rębiechowo", 18.42139, 54.38861, "minor", "l", 1, 0],
    ["gka", "Gdynia Karwiny", 18.50867, 54.46933, "minor", "l", 1, 0],
    ["gst", "Gdynia Stadion", 18.53342, 54.49647, "minor", "l", 1, 0],
    ["x13", "Gdynia Wzgórze Św. Maksymiliana", 18.5355, 54.50778, "minor", "l", 1, 0],
    ["gdy", "Gdynia Główna", 18.52944, 54.52111, "major", "r", 0, 0],
    ["x14", "Somonino Bernardyno", 18.19606, 54.28731, "minor", "l", 1, 0],
    ["kar", "Kartuzy", 18.20556, 54.33417, "major", "l", 0, 0],
    ["gdg", "Gdańsk Główny", 18.64444, 54.35722, "major", "r", 0, 0],
    ["x15", "Gdańsk Śródmieście", 18.64363, 54.34726, "minor", "r", 0, 0],
    ["x16", "Gdańsk Orunia", 18.63417, 54.32417, "minor", "r", 1, 0],
    ["x17", "Gdańsk Lipce", 18.63556, 54.30167, "minor", "r", 1, 0],
    ["pru", "Pruszcz Gdański", 18.64694, 54.25806, "major", "r", 0, 0],
    ["rum", "Rumia", 18.38667, 54.56889, "minor", "b", 0, 0],
    ["x27", "Gdańsk Politechnika", 18.62722, 54.37417, "minor", "r", 1, 1],
    ["x28", "Gdańsk Zaspa", 18.59167, 54.38944, "minor", "r", 1, 1],
    ["x29", "Gdańsk Przymorze-Uniwersytet", 18.57694, 54.40028, "minor", "r", 1, 1],
    ["oli", "Gdańsk Oliwa", 18.57167, 54.41028, "minor", "r", 1, 0],
    ["x30", "Gdańsk Żabianka-AWFiS", 18.56861, 54.42056, "minor", "r", 1, 1],
    ["x31", "Sopot Wyścigi", 18.56542, 54.43125, "minor", "r", 1, 1],
    ["sop", "Sopot", 18.56222, 54.44083, "major", "r", 0, 0],
    ["x32", "Sopot Kamienny Potok", 18.55353, 54.45778, "minor", "r", 1, 1],
    ["ore", "Gdynia Orłowo", 18.549, 54.47667, "minor", "r", 0, 0],
    ["x33", "Gdynia Redłowo", 18.53842, 54.49139, "minor", "r", 1, 1],
    ["x34", "Gdynia Wzgórze Św. Maksymiliana", 18.5355, 54.50778, "node", "r", 1, 1],
    ["x35", "Gdynia Stocznia – Uniwersytet Morski", 18.51944, 54.52542, "minor", "r", 1, 1],
    ["x36", "Gdynia Grabówek", 18.49519, 54.53464, "minor", "r", 1, 1],
    ["x37", "Gdynia Leszczynki", 18.47833, 54.54139, "minor", "r", 1, 1],
    ["chy", "Gdynia Chylonia", 18.46389, 54.54556, "major", "b", 0, 0],
    ["cis", "Gdynia Cisowa", 18.44639, 54.54994, "depot", "t", 1, 0],
    ["x38", "Rumia Janowo", 18.40556, 54.55861, "minor", "r", 1, 1],
    ["x39", "Garczyn", 17.91139, 54.12361, "minor", "b", 1, 0],
    ["x40", "Łubiana", 17.86667, 54.1, "minor", "b", 1, 0],
    ["x41", "Lipusz", 17.78, 54.09694, "minor", "b", 0, 0],
    ["x42", "Lipuska Huta", 17.76694, 54.07, "minor", "b", 1, 0],
    ["x43", "Kalisz Kaszubski", 17.78583, 54.04472, "minor", "b", 1, 0],
    ["x44", "Dziemiany Kaszubskie", 17.775, 54.01111, "minor", "b", 1, 0],
    ["x45", "Raduń", 17.77861, 53.96917, "minor", "b", 1, 0],
    ["x46", "Lubnia", 17.74194, 53.93528, "minor", "b", 1, 0],
    ["x47", "Brusy", 17.72778, 53.88244, "minor", "b", 0, 0],
    ["x48", "Żabno koło Chojnic", 17.70778, 53.85556, "minor", "b", 1, 0],
    ["x49", "Męcikał", 17.67083, 53.83222, "minor", "b", 1, 0],
    ["x50", "Powałki", 17.6, 53.74306, "minor", "b", 1, 0],
    ["x51", "Chojnice", 17.57777, 53.68907, "major", "b", 0, 0],
    ["x52", "Brzeźno Człuchowskie", 17.48222, 53.67083, "minor", "b", 1, 0],
    ["x53", "Człuchów", 17.37111, 53.6575, "minor", "b", 0, 0],
    ["x54", "Biskupnica", 17.21192, 53.655, "minor", "b", 1, 0],
    ["x55", "Bińcze", 17.12846, 53.66004, "minor", "b", 0, 0],
    ["x56", "Domisław", 17.03306, 53.66778, "minor", "b", 1, 0],
    ["x57", "Czarne", 16.93778, 53.68, "minor", "b", 0, 0],
    ["x58", "Żółtnica", 16.81194, 53.695, "minor", "b", 1, 0],
    ["x59", "Czarnobór", 16.76694, 53.69972, "minor", "b", 1, 0],
    ["x60", "Szczecinek", 16.70528, 53.69333, "major", "b", 0, 0],
    ["dzi", "Dzierżążno", 18.26667, 54.31472, "minor", "b", 1, 0],
    ["kok", "Gdańsk Kokoszki", 18.48778, 54.36194, "minor", "b", 1, 0],
    ["lez", "Leźno", 18.455, 54.34222, "minor", "b", 1, 0],
    ["spi", "Stara Piła", 18.41472, 54.32639, "minor", "t", 0, 0],
    ["oto", "Otomino", 18.3755, 54.33119, "minor", "b", 1, 0],
    ["zuz", "Żukowo Zachodnie", 18.35139, 54.33417, "minor", "t", 0, 0],
    ["gpo", "Gdynia Postojowa", 18.508, 54.534, "depot", "t", 0, 0],
    ["gpd", "Gdańsk Południowy", 18.652, 54.338, "depot", "r", 0, 0],
    ["rpi", "Reda Pieleszewo", 18.31722, 54.6025, "minor", "t", 1, 0],
    ["x24", "Wejherowo Śmiechowo", 18.27389, 54.60194, "minor", "t", 1, 0],
    ["x25", "Wejherowo Nanice", 18.24778, 54.60361, "minor", "t", 1, 0],
    ["x26", "Wejherowo", 18.22861, 54.60556, "major", "t", 0, 0],
    ["x61", "Gościcino Wejherowskie", 18.16083, 54.605, "minor", "t", 0, 0],
    ["x62", "Luzino", 18.10333, 54.56694, "minor", "t", 0, 0],
    ["x63", "Strzebielino Morskie", 18.02778, 54.56278, "minor", "t", 0, 0],
    ["x64", "Bożepole Wielkie", 17.97031, 54.56826, "minor", "t", 0, 0],
    ["x65", "Godętowo", 17.8625, 54.58194, "minor", "t", 0, 0],
    ["x66", "Lębork Mosty", 17.79306, 54.55, "minor", "t", 1, 0],
    ["leb", "Lębork", 17.75056, 54.53389, "major", "t", 0, 0],
    ["x74", "Lębork Nowy Świat", 17.73169, 54.54829, "minor", "r", 1, 0],
    ["x75", "Wrzeście", 17.6675, 54.67778, "minor", "r", 0, 0],
    ["lba", "Łeba", 17.55281, 54.75691, "minor", "r", 0, 0],
    ["x18", "Cieplewo", 18.6475, 54.23472, "minor", "r", 1, 0],
    ["x19", "Różyny", 18.66083, 54.21278, "minor", "r", 1, 0],
    ["x20", "Skowarcz", 18.68209, 54.1855, "minor", "r", 1, 0],
    ["x21", "Pszczółki", 18.70172, 54.17468, "minor", "r", 0, 0],
    ["x22", "Miłobądz", 18.73861, 54.14889, "minor", "r", 1, 0],
    ["x23", "Tczew", 18.78833, 54.09778, "major", "r", 0, 0],
    ["x67", "Leśnice", 17.66917, 54.51417, "minor", "t", 1, 0],
    ["x68", "Pogorzelice", 17.64086, 54.50362, "minor", "t", 0, 0],
    ["x69", "Potęgowo", 17.48611, 54.485, "minor", "t", 0, 0],
    ["x70", "Głuszyno Pomorskie", 17.42583, 54.48972, "minor", "t", 1, 0],
    ["x71", "Strzyżyno Słupskie", 17.37361, 54.49083, "minor", "t", 1, 0],
    ["x72", "Damnica", 17.27, 54.49778, "minor", "t", 0, 0],
    ["x73", "Jezierzyce Słupskie", 17.12222, 54.50417, "minor", "t", 0, 0],
    ["slp", "Słupsk", 17.01583, 54.46722, "major", "t", 0, 0]
  ];
  const EDGES = [["red", "rek", "R12"], ["rek", "mrz", "R12"], ["mrz", "gni", "R12"], ["gni", "puc", "R12"], ["puc", "swa", "R12"], ["swa", "wla", "R12"], ["wla", "wlp", "R12"], ["wlp", "cha", "R12"], ["cha", "kuz", "R12"], ["kuz", "jaw", "R12"], ["jaw", "jas", "R12"], ["jas", "jur", "R12"], ["jur", "hel", "R12"], ["wrz", "str", "PKM"], ["str", "nie", "PKM"], ["nie", "bre", "PKM"], ["bre", "jsn", "PKM"], ["jsn", "kie", "PKM"], ["kie", "mat", "PKM"], ["mat", "x01", "PKM"], ["x01", "por", "PKM"], ["por", "reb", "PKM"], ["reb", "gos", "PKM"], ["x02", "x03", "R3"], ["x03", "x04", "R3"], ["x04", "x05", "R3"], ["x05", "x06", "R3"], ["x06", "x07", "R3"], ["x07", "som", "R3"], ["som", "x08", "R3"], ["x08", "x09", "R3"], ["x09", "gli", "R3"], ["gli", "bor", "R3"], ["bor", "x10", "R3"], ["x10", "zuk", "R3"], ["zuk", "x11", "R3"], ["x11", "x12", "R3"], ["x12", "gos", "R3"], ["gka", "gst", "PKM"], ["gst", "x13", "PKM"], ["x13", "gdy", "PKM"], ["som", "x14", "R11"], ["x14", "kar", "R11"], ["gdg", "x15", "R9"], ["x15", "x16", "R9"], ["x16", "x17", "R9"], ["x17", "pru", "R9"], ["rum", "red", "SKM"], ["gdg", "x27", "SKM"], ["x27", "wrz", "SKM"], ["wrz", "x28", "SKM"], ["x28", "x29", "SKM"], ["x29", "oli", "SKM"], ["oli", "x30", "SKM"], ["x30", "x31", "SKM"], ["x31", "sop", "SKM"], ["sop", "x32", "SKM"], ["x32", "ore", "SKM"], ["ore", "x33", "SKM"], ["x33", "x34", "SKM"], ["x34", "gdy", "SKM"], ["gdy", "x35", "SKM"], ["x35", "x36", "SKM"], ["x36", "x37", "SKM"], ["x37", "chy", "SKM"], ["chy", "cis", "SKM"], ["cis", "x38", "SKM"], ["x38", "rum", "SKM"], ["x02", "x39", "RE7"], ["x39", "x40", "RE7"], ["x40", "x41", "RE7"], ["x41", "x42", "RE7"], ["x42", "x43", "RE7"], ["x43", "x44", "RE7"], ["x44", "x45", "RE7"], ["x45", "x46", "RE7"], ["x46", "x47", "RE7"], ["x47", "x48", "RE7"], ["x48", "x49", "RE7"], ["x49", "x50", "RE7"], ["x50", "x51", "RE7"], ["x51", "x52", "RE7"], ["x52", "x53", "RE7"], ["x53", "x54", "RE7"], ["x54", "x55", "RE7"], ["x55", "x56", "RE7"], ["x56", "x57", "RE7"], ["x57", "x58", "RE7"], ["x58", "x59", "RE7"], ["x59", "x60", "RE7"], ["kie", "kok", "BK"], ["kok", "lez", "BK"], ["lez", "spi", "BK"], ["spi", "oto", "BK"], ["oto", "zuz", "BK"], ["zuz", "gli", "BK"], ["gli", "dzi", "BK"], ["dzi", "kar", "BK"], ["reb", "x12", "R3"], ["gdy", "gpo", "BOCZ"], ["gdg", "gpd", "BOCZ"], ["gos", "gka", "PKM"], ["red", "rpi", "SKM"], ["rpi", "x24", "SKM"], ["x24", "x25", "SKM"], ["x25", "x26", "SKM"], ["x26", "x61", "R202"], ["x61", "x62", "R202"], ["x62", "x63", "R202"], ["x63", "x64", "R202"], ["x64", "x65", "R202"], ["x65", "x66", "R202"], ["x66", "leb", "R202"], ["leb", "x74", "R229"], ["x74", "x75", "R229"], ["x75", "lba", "R229"], ["pru", "x18", "R9"], ["x18", "x19", "R9"], ["x19", "x20", "R9"], ["x20", "x21", "R9"], ["x21", "x22", "R9"], ["x22", "x23", "R9"], ["leb", "x67", "R202"], ["x67", "x68", "R202"], ["x68", "x69", "R202"], ["x69", "x70", "R202"], ["x70", "x71", "R202"], ["x71", "x72", "R202"], ["x72", "x73", "R202"], ["x73", "slp", "R202"]];
  const NET = (GFX.NET = { W: 1000, H: 800, stations: [], edges: [], byId: {}, proj });
  ST.forEach(([id, name, lon, lat, kind, side, halt, pass]) => {
    const [x, y] = proj(lon, lat);
    const s = { id, name, x, y, kind, side, lon, lat };
    if (halt) s.halt = true;
    if (pass) s.pass = true;
    NET.stations.push(s);
    NET.byId[id] = s;
  });
  NET.lines = {
    SKM: { name: 'Korytarz SKM / linia 202', color: '#8a96a3', w: 4.5, electrified: true },
    R12: { name: 'R12 Gdynia – Hel', color: '#2563eb', w: 3.2 },
    PKM: { name: 'S2 / PKM', color: '#5aa30d', w: 3.2, electrified: true },
    R3: { name: 'R3 / R11 Kaszuby', color: '#0e9f9a', w: 3.2 },
    R11: { name: 'R11 Kartuzy', color: '#0e9f9a', w: 3.2 },
    RE3: { name: 'RE3 Port Lotniczy', color: '#db2777', w: 2.6 },
    RE7: { name: 'RE7 Kościerzyna – Chojnice – Szczecinek', color: '#ea580c', w: 3.2 },
    BK: { name: 'Bajpas kartuski: Gdańsk Kiełpinek – Kokoszki – Żukowo Zach. – Dzierżążno – Kartuzy (lk 248/234/229)', short: 'Bajpas kartuski (Gdańsk – Żukowo – Kartuzy)', color: '#d97706', w: 3.4 },
    R9: { name: 'Linia 9 Pruszcz – Tczew', color: '#7c3aed', w: 3.2, electrified: true },
    R202: { name: 'Linia 202 Wejherowo – Lębork – Słupsk', color: '#0284c7', w: 3.2, electrified: true },
    R229: { name: 'Linia 229 Lębork – Łeba (sezonowo)', color: '#a16207', w: 3.0 },
    BOCZ: { name: 'Tory odstawcze', color: '#8a96a3', w: 2, dash: '3 3', electrified: true }
  };
  EDGES.forEach(e => NET.edges.push(e));
  // rozbudowa mapy z generatora (nowe linie / stacje z wczytanych planów) – zapisana w przeglądarce
  NET.ext = null;
  try {
    const X = JSON.parse(localStorage.getItem('prs_mapext') || 'null');
    if (X && X.st) {
      NET.ext = X;
      for (const [k, l] of Object.entries(X.lines || {})) if (!NET.lines[k]) NET.lines[k] = l;
      // stacja z rozszerzenia o nazwie stacji wbudowanej → używamy wbudowanej (bez duplikatu i nadpisania nazwy)
      const nn = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, ' ').trim();
      const same = {}; for (const s of X.st) { const b = NET.stations.find(q => nn(q.name) === nn(s.name)); if (b && b.id !== s.id) same[s.id] = b.id; }
      // stacja o absurdalnych współrzędnych (spoza Pomorza) jest pomijana
      const okLL = s => s.lon > 14 && s.lon < 24.5 && s.lat > 49 && s.lat < 55.2;
      X.edges = (X.edges || []).map(e => [same[e[0]] || e[0], same[e[1]] || e[1], e[2]]);
      for (const s of X.st) if (!NET.byId[s.id] && !same[s.id] && okLL(s)) { const [x, y] = proj(s.lon, s.lat); const o = { id: s.id, name: s.name, lon: s.lon, lat: s.lat, kind: s.kind || 'minor', side: s.side || 'r', x, y }; if (s.halt) o.halt = true; NET.stations.push(o); NET.byId[s.id] = o; }
      for (const e of X.edges || []) if (NET.byId[e[0]] && NET.byId[e[1]] && NET.lines[e[2]]) NET.edges.push([e[0], e[1], e[2]]);
    }
  } catch (e) {}
  // zasięg mapy (teren 3D) wg wszystkich stacji
  NET.bbox = NET.stations.reduce((b, s) => [Math.min(b[0], s.x), Math.min(b[1], s.y), Math.max(b[2], s.x), Math.max(b[3], s.y)], [1e9, 1e9, -1e9, -1e9]);
  // linia brzegowa (ląd stały + Mierzeja Helska) – jeden wielokąt lądu
  const COAST_LL = [
    [16.2, 54.36], [16.38, 54.44], [16.53, 54.54], [16.85, 54.59], [17.05, 54.67], [17.25, 54.72], [17.56, 54.772], [17.75, 54.8], [17.9, 54.822], [18.1, 54.832], [18.25, 54.833], [18.34, 54.835], [18.385, 54.818], [18.418, 54.799],
    [18.5, 54.773], [18.59, 54.742], [18.68, 54.708], [18.74, 54.684], [18.785, 54.655], [18.815, 54.628], [18.83, 54.607], [18.82, 54.594], [18.8, 54.592], [18.78, 54.6],
    [18.765, 54.628], [18.73, 54.663], [18.675, 54.689], [18.59, 54.723], [18.505, 54.754], [18.45, 54.77],
    [18.43, 54.762], [18.42, 54.742], [18.412, 54.722], [18.43, 54.705], [18.46, 54.678], [18.49, 54.648], [18.508, 54.628], [18.495, 54.616],
    [18.512, 54.598], [18.54, 54.585], [18.556, 54.56], [18.566, 54.535], [18.567, 54.508], [18.575, 54.482], [18.583, 54.458], [18.585, 54.44],
    [18.6, 54.423], [18.63, 54.412], [18.665, 54.406], [18.7, 54.395], [18.78, 54.374], [18.88, 54.36], [19.0, 54.352], [19.25, 54.345], [19.5, 54.34],
    [19.5, 52.6], [16.2, 52.6]
  ];
  NET.land = [COAST_LL.map(([a, b]) => proj(a, b))];
  NET.coast = NET.land; // alias
  NET.waterLabels = [
    { text: 'Morze Bałtyckie', at: [18.3, 54.9], size: 15 },
    { text: 'Zatoka Pucka', at: [18.53, 54.69], size: 12 },
    { text: 'Zatoka Gdańska', at: [18.85, 54.47], size: 15 }
  ].map(l => { const [x, y] = proj(l.at[0], l.at[1]); return { text: l.text, x, y, size: l.size }; });
  NET.landLabels = [{ text: 'KASZUBY', at: [18.05, 54.27], size: 13 }, { text: 'TRÓJMIASTO', at: [18.52, 54.45], size: 0 }].map(l => { const [x, y] = proj(l.at[0], l.at[1]); return { text: l.text, x, y, size: l.size }; });

  // długości krawędzi, graf
  const adj = {};
  NET.stations.forEach(s => (adj[s.id] = []));
  NET.edges.forEach(e => {
    const a = NET.byId[e[0]], b = NET.byId[e[1]];
    const L = Math.hypot(a.x - b.x, a.y - b.y);
    e.len = L;
    adj[e[0]].push([e[1], L, e]);
    adj[e[1]].push([e[0], L, e]);
  });
  NET.adj = adj;

  const nrm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[.,_\-–—()\/]+/g, ' ').replace(/\s+/g, ' ').trim();
  const AL = {};
  NET.stations.forEach(s => {
    const k0 = nrm(s.name), o = AL[k0] && NET.stations.find(x => x.id === AL[k0]);
    if (!o || (o.pass && !s.pass) || o.kind === 'node') AL[k0] = s.id;
    AL[s.id] = s.id;
  });
  [
    ['Gdynia Gł', 'gdy'], ['Gdynia Gl', 'gdy'], ['Gdynia', 'gdy'], ['Gdynia Cis', 'cis'], ['Gdynia Cis Pos', 'cis'], ['Gdynia Cisowa Postojowa', 'cis'], ['Gdynia Post', 'gpo'],
    ['Gdynia Chyl', 'chy'], ['Gd Wrzeszcz', 'wrz'], ['Wrzeszcz', 'wrz'], ['Gdańsk Gł', 'gdg'], ['Gdańsk', 'gdg'], ['Gd Gł', 'gdg'], ['Gdańsk Połudn', 'gpd'], ['Gdańsk Płd', 'gpd'],
    ['Gdańsk Port Lot', 'por'], ['Port Lotniczy', 'por'], ['Gdańsk Rębiech', 'reb'], ['Gd Rębiech STTH', 'reb'], ['Gdańsk Rębiech STTH', 'reb'], ['Gd Rębiech', 'reb'],
    ['Pruszcz Gd', 'pru'], ['Pruszcz', 'pru'], ['Żukowo Wsch', 'zuk'], ['Gd Osowa', 'gos'], ['Gd Oliwa', 'oli'], ['Oliwa', 'oli'], ['Orłowo', 'ore'], ['Gdynia Orł', 'ore'],
    ['Gd Brętowo', 'bre'], ['Gd Kiełpinek', 'kie'], ['Gd Matarnia', 'mat'], ['Gdynia Stad', 'gst'], ['Gdynia Karw', 'gka'], ['Wł-wo', 'wla'], ['Władysł', 'wla'], ['Wł Port', 'wlp'], ['Władysławowo Pt', 'wlp'], ['Jastarnia Wcz', 'jaw'], ['Reda Piel', 'rpi']
  ].forEach(([k, v]) => (AL[nrm(k)] = v));
  const aliasCache = {};
  NET.alias = function (name) {
    if (name == null) return null;
    const k = nrm(name);
    if (k in aliasCache) return aliasCache[k];
    let r = AL[k] || AL[k.replace(/\s+(stth|pos|post|odst)$/, '')] || null;
    if (!r) {
      let t = k.replace(/\s+(stth|pos|post|odst)$/, '').split(' ');
      if (t[0] === 'gd') t[0] = 'gdansk';
      r = AL[t.join(' ')] || null;
    }
    if (!r) {
      let t = k.replace(/\s+(stth|pos|post|odst)$/, '').split(' ');
      if (t[0] === 'gd') t[0] = 'gdansk';
      const cand = NET.stations.filter(s => {
        const st = nrm(s.name).split(' ');
        return t.length <= st.length && t.every((w, i) => st[i] && st[i].startsWith(w));
      });
      if (cand.length >= 1) r = cand.sort((a, b) => a.name.length - b.name.length)[0].id;
    }
    return (aliasCache[k] = r);
  };
  NET.station = name => NET.byId[NET.alias(name)] || null;

  const pathCache = {};
  NET.path = function (from, to) {
    const a = NET.alias(from), b = NET.alias(to);
    if (!a || !b) return a ? [a] : b ? [b] : [];
    if (a === b) return [a];
    const key = a + '|' + b;
    if (pathCache[key]) return pathCache[key].slice();
    const dist = {}, prev = {}, done = {};
    NET.stations.forEach(s => (dist[s.id] = Infinity));
    dist[a] = 0;
    for (;;) {
      let u = null, best = Infinity;
      for (const id in dist) if (!done[id] && dist[id] < best) (best = dist[id]), (u = id);
      if (u == null || u === b) break;
      done[u] = 1;
      for (const [v, L] of adj[u]) if (dist[u] + L < dist[v]) (dist[v] = dist[u] + L), (prev[v] = u);
    }
    if (dist[b] === Infinity) return [a];
    const p = [b];
    while (p[0] !== a) p.unshift(prev[p[0]]);
    pathCache[key] = p;
    return p.slice();
  };
  // linie nakładane równolegle na wspólne odcinki (schemat „metro”) – po rzeczywistych przystankach
  NET.overlays = [
    { line: 'R12', ids: NET.path('gdy', 'red'), side: -1 },
    { line: 'R3', ids: NET.path('gdy', 'gos'), side: 1 },
    { line: 'RE3', ids: NET.path('gdg', 'por'), side: 1 }
  ];
  NET.pathLength = function (ids) {
    let L = 0;
    for (let i = 1; i < ids.length; i++) {
      const a = NET.byId[ids[i - 1]], b = NET.byId[ids[i]];
      L += Math.hypot(b.x - a.x, b.y - a.y);
    }
    return L;
  };
  NET.pointAt = function (ids, frac) {
    ids = (ids || []).filter(id => NET.byId[id]);
    if (!ids.length) return null;
    if (ids.length === 1) {
      const s = NET.byId[ids[0]];
      return { x: s.x, y: s.y, angle: 0 };
    }
    frac = Math.max(0, Math.min(1, +frac || 0));
    const tot = NET.pathLength(ids);
    let want = frac * tot;
    for (let i = 1; i < ids.length; i++) {
      const a = NET.byId[ids[i - 1]], b = NET.byId[ids[i]];
      const L = Math.hypot(b.x - a.x, b.y - a.y);
      if (want <= L || i === ids.length - 1) {
        const t = L ? Math.min(1, want / L) : 0;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, seg: i - 1 };
      }
      want -= L;
    }
    return null;
  };

  /* ------------------------------------------------------------------
     6. MAPA SCHEMATYCZNA 2D (SVG, pan/zoom, pociągi)
     ------------------------------------------------------------------ */
  const KIND = { pas: { c: '#d2141e', n: 'Pasażerski' }, srv: { c: '#7030a0', n: 'Próżny / służbowy' }, man: { c: '#e08a00', n: 'Manewry' } };
  GFX.KIND_COLORS = { pas: KIND.pas.c, srv: KIND.srv.c, man: KIND.man.c };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  let cssDone = false;
  function injectCSS() {
    if (cssDone) return;
    cssDone = true;
    const st = document.createElement('style');
    st.textContent = `
.gfxn{position:relative;width:100%;height:100%;overflow:hidden;background:#b9d7ea;outline:none;user-select:none;-webkit-user-select:none;font-family:"Segoe UI",Roboto,Arial,sans-serif;touch-action:none}
.gfxn:focus-visible{box-shadow:inset 0 0 0 2px #1f6fd1}
.gfxn svg.gfxn-svg{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}
.gfxn.drag svg.gfxn-svg{cursor:grabbing}
.gfxn .tr{cursor:pointer}
.gfxn .tr .cap{transition:filter .15s}
.gfxn .tr:hover .cap{filter:brightness(1.15) drop-shadow(0 0 3px rgba(0,0,0,.35))}
.gfxn .hlring{animation:gfxnPulse 1.4s ease-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes gfxnPulse{0%{transform:scale(.6);opacity:.9}100%{transform:scale(1.7);opacity:0}}
.gfxn-ctl{position:absolute;top:10px;right:10px;display:flex;flex-direction:column;gap:1px;background:rgba(255,255,255,.92);border:1px solid rgba(29,39,51,.14);border-radius:8px;box-shadow:0 4px 14px rgba(16,30,48,.14);overflow:hidden}
.gfxn-ctl button{all:unset;width:30px;height:30px;display:grid;place-items:center;color:#334155;cursor:pointer}
.gfxn-ctl button:hover{background:#eef3f8;color:#0b5e3b}
.gfxn-leg{position:absolute;left:10px;top:10px;background:rgba(255,255,255,.9);backdrop-filter:blur(6px);border:1px solid rgba(29,39,51,.12);border-radius:10px;padding:8px 10px;font-size:11px;color:#334155;box-shadow:0 4px 14px rgba(16,30,48,.12);display:grid;grid-template-columns:auto auto;gap:3px 14px;line-height:15px}
.gfxn-leg b{grid-column:1/-1;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#64707d;font-weight:600;margin-top:2px}
.gfxn-leg i{display:inline-block;vertical-align:middle;margin-right:6px;border-radius:3px}
.gfxn-tip{position:absolute;pointer-events:none;background:rgba(17,24,39,.94);color:#fff;font-size:12px;padding:7px 10px;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.25);white-space:nowrap;transform:translate(12px,12px);display:none;z-index:3;line-height:1.45}
.gfxn-tip .k{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.gfxn-tip small{color:#aab4c0}
.gfxn-n{position:absolute;right:12px;bottom:12px;width:34px;height:34px;pointer-events:none;opacity:.8}`;
    document.head.appendChild(st);
  }

  GFX.netSVG = function (container, state) {
    injectCSS();
    state = state || {};
    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'gfxn';
    wrap.tabIndex = 0;
    wrap.setAttribute('aria-label', 'Schemat sieci kolejowej – przeciągnij aby przesunąć, kółko myszy aby powiększyć');
    container.appendChild(wrap);
    const svg = el('svg', { class: 'gfxn-svg' }, wrap);
    const id = uid('n');
    const defs = el('defs', null, svg);
    defs.innerHTML = `<linearGradient id="${id}sea" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#a9cde6"/><stop offset="1" stop-color="#cde3f1"/></linearGradient>
<linearGradient id="${id}land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f6f1"/><stop offset="1" stop-color="#eeece4"/></linearGradient>
<filter id="${id}sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-color="#0b1a2a" flood-opacity=".35"/></filter>
<pattern id="${id}grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1" vector-effect="non-scaling-stroke"/></pattern>`;
    const world = el('g', null, svg);
    el('rect', { x: -3000, y: -3000, width: 7000, height: 7000, fill: `url(#${id}sea)` }, world);
    el('rect', { x: -3000, y: -3000, width: 7000, height: 7000, fill: `url(#${id}grid)` }, world);
    const landD = NET.land.map(poly => 'M' + poly.map(p => p.join(',')).join('L') + 'Z').join('');
    el('path', { d: landD, fill: 'none', stroke: '#e3f0f8', 'stroke-width': 9, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke', opacity: 0.9 }, world);
    el('path', { d: landD, fill: `url(#${id}land)`, stroke: '#8fb6d0', 'stroke-width': 1.2, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, world);
    // tło miejskie Trójmiasta
    const urb = [[18.44, 54.56], [18.5, 54.56], [18.555, 54.53], [18.565, 54.47], [18.585, 54.43], [18.66, 54.4], [18.7, 54.36], [18.67, 54.3], [18.6, 54.33], [18.55, 54.37], [18.53, 54.43], [18.5, 54.5], [18.43, 54.54]].map(([a, b]) => proj(a, b));
    el('path', { d: 'M' + urb.map(p => p.join(',')).join('L') + 'Z', fill: '#ebe5d5', opacity: 0.75, stroke: '#e2dac6', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }, world);
    const wl = el('g', { 'font-family': 'Georgia,"Times New Roman",serif', 'font-style': 'italic', fill: '#5f8fb3', 'text-anchor': 'middle', 'letter-spacing': '1.5' }, world);
    NET.waterLabels.forEach(w => (el('text', { x: w.x, y: w.y, 'font-size': w.size }, wl).textContent = w.text));
    const ll = el('g', { 'font-family': 'Segoe UI,Roboto,Arial,sans-serif', fill: '#b8b2a2', 'text-anchor': 'middle', 'letter-spacing': '4', 'font-weight': 600 }, world);
    NET.landLabels.forEach(w => w.size && (el('text', { x: w.x, y: w.y, 'font-size': w.size }, ll).textContent = w.text));
    // linie
    const lineG = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, world);
    const casing = el('g', null, lineG), linesTop = el('g', null, lineG);
    NET.edges.forEach(([a, b, ln]) => {
      const A = NET.byId[a], B = NET.byId[b], L = NET.lines[ln];
      if (!A || !B || !L) return;
      const d = `M${A.x},${A.y}L${B.x},${B.y}`;
      el('path', { d, stroke: '#fff', 'stroke-width': L.w + 3, 'vector-effect': 'non-scaling-stroke', opacity: ln === 'BOCZ' ? 0 : 0.95 }, casing);
      const p = el('path', { d, stroke: L.color, 'stroke-width': L.w, 'vector-effect': 'non-scaling-stroke' }, linesTop);
      if (L.dash) p.setAttribute('stroke-dasharray', L.dash);
    });
    // nakładki równoległe – rysowane w przestrzeni ekranu (offset w px)
    const ovG = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    const ovPaths = NET.overlays.map(o => ({ o, el: el('path', { stroke: NET.lines[o.line].color, 'stroke-width': NET.lines[o.line].w }, ovG) }));
    // stacje (ekran)
    const stG = el('g', null, svg);
    const lblG = el('g', { 'font-family': 'Segoe UI,Roboto,Arial,sans-serif' }, svg);
    const trG = el('g', null, svg);
    const trLblG = el('g', { 'font-family': 'Segoe UI,Roboto,Arial,sans-serif', 'pointer-events': 'none' }, svg);
    const stEls = NET.stations.map(s => {
      const g = el('g', null, stG);
      if (s.kind === 'node') { const t = el('g', { style: 'display:none' }, lblG); const txt = el('text', null, t); return { s, g, t, txt, tw: 0, fs: 0 }; }
      if (s.kind === 'depot') {
        el('rect', { x: -8, y: -8, width: 16, height: 16, rx: 4, fill: '#334155', stroke: '#fff', 'stroke-width': 1.5, filter: `url(#${id}sh)` }, g);
        const ic = el('g', { transform: 'translate(-6,-6) scale(.5)', fill: 'none', stroke: '#fff', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
        ic.innerHTML = I.depot;
      } else if (s.kind === 'major') {
        el('circle', { r: 5.6, fill: '#fff', stroke: '#1d2733', 'stroke-width': 2.2, filter: `url(#${id}sh)` }, g);
      } else {
        el('circle', { r: 3.6, fill: '#fff', stroke: '#4b5563', 'stroke-width': 1.6 }, g);
      }
      const t = el('g', null, lblG);
      const fs = s.kind === 'major' ? 12 : 11;
      const txt = el('text', { 'font-size': fs, 'font-weight': s.halt ? 400 : 700, fill: s.halt ? '#374151' : '#111827', stroke: 'rgba(255,255,255,.92)', 'stroke-width': 3.2, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, t);
      txt.textContent = s.name;
      const tw = s.name.length * fs * (s.kind === 'major' ? 0.6 : 0.55);
      return { s, g, t, txt, tw, fs };
    });
    // kontrolki
    const ctl = document.createElement('div');
    ctl.className = 'gfxn-ctl';
    ctl.innerHTML = `<button data-a="in" title="Powiększ (+)">${GFX.icon('plus', 16)}</button><button data-a="out" title="Pomniejsz (−)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 12h14"/></svg></button><button data-a="fit" title="Dopasuj (0)">${GFX.icon('map', 16)}</button>`;
    wrap.appendChild(ctl);
    const leg = document.createElement('div');
    leg.className = 'gfxn-leg';
    const lg = ['R12', 'SKM', 'PKM', 'R3', 'RE3', 'R9', 'RE7', 'BK', 'R202', 'R229'].filter(k => NET.lines[k]).map(k => `<span><i style="width:16px;height:4px;background:${NET.lines[k].color}"></i>${NET.lines[k].name}</span>`);
    leg.innerHTML = `<b>Linie</b>${lg.join('')}<span><i style="width:16px;height:0;border-top:2px dashed #8a96a3;border-radius:0"></i>Tory odstawcze</span><b>Pociągi</b>${Object.keys(KIND).map(k => `<span><i style="width:16px;height:8px;border-radius:4px;background:${KIND[k].c}"></i>${KIND[k].n}</span>`).join('')}`;
    wrap.appendChild(leg);
    const tip = document.createElement('div');
    tip.className = 'gfxn-tip';
    wrap.appendChild(tip);
    const north = document.createElement('div');
    north.className = 'gfxn-n';
    north.innerHTML = `<svg viewBox="0 0 34 34" width="34" height="34"><circle cx="17" cy="17" r="15" fill="rgba(255,255,255,.85)" stroke="rgba(29,39,51,.18)"/><path d="M17 5l5 14h-10z" fill="#d2141e"/><path d="M17 29l5-10h-10z" fill="#94a3b8"/><text x="17" y="15.5" font-size="7" font-weight="700" text-anchor="middle" fill="#fff" font-family="Arial">N</text></svg>`;
    wrap.appendChild(north);

    // widok
    let view = { k: 1, tx: 0, ty: 0 }, userMoved = false, raf = 0;
    const size = () => ({ w: wrap.clientWidth || 800, h: wrap.clientHeight || 600 });
    function fit() {
      const { w, h } = size();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      NET.stations.forEach(s => ((x0 = Math.min(x0, s.x)), (y0 = Math.min(y0, s.y)), (x1 = Math.max(x1, s.x)), (y1 = Math.max(y1, s.y))));
      x0 -= 30; x1 += 110; y0 -= 40; y1 += 30;
      const k = Math.min(w / (x1 - x0), h / (y1 - y0));
      view = { k, tx: (w - (x1 - x0) * k) / 2 - x0 * k, ty: (h - (y1 - y0) * k) / 2 - y0 * k };
      schedule();
    }
    const toS = (x, y) => [x * view.k + view.tx, y * view.k + view.ty];
    function zoomAt(f, cx, cy) {
      const k = Math.max(0.3, Math.min(12, view.k * f));
      f = k / view.k;
      view.tx = cx - (cx - view.tx) * f;
      view.ty = cy - (cy - view.ty) * f;
      view.k = k;
      userMoved = true;
      schedule();
    }
    function schedule() {
      if (!raf) raf = requestAnimationFrame(() => ((raf = 0), render()));
    }

    let trains = [], trEls = new Map(), hoverT = null;
    const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

    function overlayD(ids, side) {
      const off = side * 5;
      const P = ids.map(i => toS(NET.byId[i].x, NET.byId[i].y));
      const out = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        let nx = -(b[1] - a[1]), ny = b[0] - a[0];
        const L = Math.hypot(nx, ny) || 1;
        out.push([P[i][0] + (nx / L) * off, P[i][1] + (ny / L) * off]);
      }
      return 'M' + out.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
    }

    function trainPos(t) {
      const ids = NET.path(t.from, t.to || t.from);
      if (!ids.length) return null;
      const p = NET.pointAt(ids, t.frac);
      return p;
    }

    function stLabels(kinds) {
      const pri = { major: 0, depot: 1, minor: 2 };
      stEls.filter(o => kinds.includes(o.s.kind)).sort((a, b) => pri[a.s.kind] - pri[b.s.kind]).forEach(o => {
        const tw = o.tw, th = o.fs + 4, x = o.sx, y = o.sy, g = 9;
        const C = { r: [g, -th / 2], l: [-g - tw, -th / 2], t: [-tw / 2, -g - th], b: [-tw / 2, g - 1] };
        const order = [o.s.side, ...'rltb'.split('').filter(c => c !== o.s.side)];
        let ok = null, side = null;
        for (const c of order) {
          const b = { x: x + C[c][0], y: y + C[c][1], w: tw, h: th };
          if (!placed.some(q => overlap(q, b)) && !boxesG.some(q => overlap(q, b) && Math.hypot(q.x + 7 - x, q.y + 7 - y) > 1)) {
            ok = b;
            side = c;
            break;
          }
          if (o.s.kind === 'major' && c === o.s.side && view.k > 99) break;
        }
        if (!ok && o.s.kind === 'major') {
          // wybór strony o najmniejszej kolizji
          const ov = (q, b) => Math.max(0, Math.min(q.x + q.w, b.x + b.w) - Math.max(q.x, b.x)) * Math.max(0, Math.min(q.y + q.h, b.y + b.h) - Math.max(q.y, b.y));
          let best = 1e9;
          for (const c of order) {
            const b = { x: x + C[c][0], y: y + C[c][1], w: tw, h: th };
            const sc = placed.concat(boxesG).reduce((acc, q) => acc + ov(q, b), 0);
            if (sc < best) (best = sc), (ok = b);
          }
        }
        if (ok) {
          placed.push(ok);
          o.t.style.display = '';
          o.txt.setAttribute('x', (ok.x + 1).toFixed(1));
          o.txt.setAttribute('y', (ok.y + th - 4.5).toFixed(1));
        } else o.t.style.display = 'none';
      });
    }

    let placed = [], boxesG = [];
    function render() {
      const { k, tx, ty } = view;
      world.setAttribute('transform', `translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${k.toFixed(4)})`);
      ovPaths.forEach(o => o.el.setAttribute('d', overlayD(o.o.ids, o.o.side)));
      const boxes = [];
      // stacje
      stEls.forEach(o => {
        const [x, y] = toS(o.s.x, o.s.y);
        o.g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
        o.sx = x;
        o.sy = y;
        boxes.push({ x: x - 7, y: y - 7, w: 14, h: 14 });
      });
      // pociągi – pozycje
      const W = size();
      placed = [];
      boxesG = boxes;
      const pos = new Map();
      const stack = {};
      trains.forEach(t => {
        const p = trainPos(t);
        if (!p) return;
        let [x, y] = toS(p.x, p.y);
        let a = p.angle;
        const still = NET.alias(t.from) === NET.alias(t.to || t.from);
        if (still) {
          // postój: obok stacji (tor odstawczy), by nie zasłaniać znacznika
          const s = NET.byId[NET.alias(t.from)], nb = s && NET.adj[s.id][0];
          if (nb) {
            const o = NET.byId[nb[0]];
            a = (Math.atan2(o.y - s.y, o.x - s.x) * 180) / Math.PI;
            const r = ((a - 90) * Math.PI) / 180;
            x += Math.cos(r) * 13;
            y += Math.sin(r) * 13;
          }
        }
        const key = Math.round(x / 6) + ':' + Math.round(y / 6);
        const n = (stack[key] = (stack[key] || 0) + 1) - 1;
        if (n) {
          const r = ((a + 90) * Math.PI) / 180;
          x += Math.cos(r) * 10 * Math.ceil(n / 2) * (n % 2 ? 1 : -1);
          y += Math.sin(r) * 10 * Math.ceil(n / 2) * (n % 2 ? 1 : -1);
        }
        pos.set(t.id, { x, y, a });
        boxes.push({ x: x - 11, y: y - 7, w: 22, h: 14, tr: 1 });
      });
      stLabels(['major']);
      const hl = state.highlight;
      const order = trains.slice().sort((a, b) => (b.id === hl) - (a.id === hl));
      order.forEach(t => {
        const o = trEls.get(t.id), p = pos.get(t.id);
        if (!o) return;
        if (!p) {
          o.g.style.display = o.lb.style.display = 'none';
          return;
        }
        o.g.style.display = '';
        let a = p.a;
        o.g.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
        o.rot.setAttribute('transform', `rotate(${a.toFixed(1)})`);
        o.ring.style.display = t.id === hl ? '' : 'none';
        // etykieta
        const lw = o.lw, lh = 16;
        const cands = [[12, -lh / 2], [-12 - lw, -lh / 2], [-lw / 2, -lh - 9], [-lw / 2, 9], [12, -lh - 4], [12, 4]];
        let ok = null;
        for (const [dx, dy] of cands) {
          const b = { x: p.x + dx, y: p.y + dy, w: lw, h: lh };
          if (b.x < 0 || b.y < 0 || b.x + b.w > W.w || b.y + b.h > W.h) continue;
          if (!placed.some(q => overlap(q, b)) && !boxes.some(q => overlap(q, b) && !(q.tr && Math.abs(q.x + 11 - p.x) < 0.5 && Math.abs(q.y + 7 - p.y) < 0.5))) {
            ok = b;
            break;
          }
        }
        if (!ok && t.id === hl) ok = { x: p.x + 12, y: p.y - lh / 2, w: lw, h: lh };
        if (ok) {
          placed.push(ok);
          o.lb.style.display = '';
          o.lb.setAttribute('transform', `translate(${ok.x.toFixed(1)},${ok.y.toFixed(1)})`);
        } else o.lb.style.display = 'none';
      });
      stLabels(['depot', 'minor']);
    }

    function ensureTrain(t) {
      let o = trEls.get(t.id);
      const col = (KIND[t.kind] || KIND.pas).c;
      if (!o) {
        const g = el('g', { class: 'tr' }, trG);
        const ring = el('circle', { r: 12, fill: 'none', stroke: col, 'stroke-width': 3, class: 'hlring' }, g);
        const rot = el('g', null, g);
        const cap = el('rect', { class: 'cap', x: -11, y: -5, width: 22, height: 10, rx: 5, fill: col, stroke: '#fff', 'stroke-width': 1.6, filter: `url(#${id}sh)` }, rot);
        const arr = el('path', { d: 'M4,-3L9,0L4,3Z', fill: '#fff' }, rot);
        el('rect', { x: -7, y: -1.2, width: 9, height: 2.4, rx: 1.2, fill: '#fff', opacity: 0.55 }, rot);
        const lb = el('g', null, trLblG);
        const bg = el('rect', { height: 16, rx: 4, fill: 'rgba(255,255,255,.95)', 'stroke-width': 1.2, filter: `url(#${id}sh)` }, lb);
        const bar = el('rect', { width: 3, height: 16, rx: 1.5 }, lb);
        const txt = el('text', { x: 7, y: 11.6, 'font-size': 10.5, 'font-weight': 700, fill: '#111827' }, lb);
        g.addEventListener('pointerenter', e => hover(t.id, e));
        g.addEventListener('pointermove', e => hover(t.id, e));
        g.addEventListener('pointerleave', e => hover(null, e));
        g.addEventListener('click', e => {
          e.stopPropagation();
          if (moved) return;
          const tt = trains.find(x => x.id === o.id);
          if (state.onClick && tt) state.onClick(tt, e);
        });
        o = { id: t.id, g, ring, rot, cap, arr, lb, bg, bar, txt, label: null, col: null };
        trEls.set(t.id, o);
      }
      const label = String(t.label != null ? t.label : t.id);
      const dl = Math.round(+t.delay || 0);
      if (o.label !== label || o.dl !== dl) {
        o.label = label;
        o.dl = dl;
        o.txt.textContent = label;
        if (dl > 0) {
          const ts = el('tspan', { fill: dl >= 5 ? '#d2141e' : '#e08a00', dx: 4 }, o.txt);
          ts.textContent = `+${dl}'`;
        }
        o.lw = Math.round((label.length + (dl > 0 ? String(dl).length + 2.6 : 0)) * 6.3 + 12);
        o.bg.setAttribute('width', o.lw);
      }
      if (o.col !== col) {
        o.col = col;
        o.cap.setAttribute('fill', col);
        o.ring.setAttribute('stroke', col);
        o.bg.setAttribute('stroke', col);
        o.bar.setAttribute('fill', col);
      }
    }

    function hover(tid, e) {
      const t = tid == null ? null : trains.find(x => x.id === tid) || null;
      if (state.onHover) state.onHover(t, e);
      else if (t) {
        const r = wrap.getBoundingClientRect();
        const k = KIND[t.kind] || KIND.pas;
        const fr = NET.station(t.from), to = NET.station(t.to);
        tip.innerHTML = `<div><span class="k" style="background:${k.c}"></span><b>${esc(t.label || t.id)}</b> <small>${esc(k.n)}</small></div>` + (fr ? `<div>${esc(fr.name)} → ${esc(to ? to.name : '')}</div>` : '') + (t.delay ? `<div><small>Opóźnienie:</small> <b style="color:${t.delay >= 5 ? '#ff6b6b' : '#ffb347'}">+${Math.round(t.delay)}'</b></div>` : '') + (t.stopped ? `<div><small>Postój:</small> ${esc((NET.station(t.atStation) || {}).name || t.atStation || '')}</div>` : t.next ? `<div><small>Następna:</small> ${esc((NET.station(t.next) || {}).name || t.next)}</div>` : '') + (t.driver ? `<div><small>Maszynista:</small> ${esc(t.driver)}</div>` : '') + (t.veh ? `<div><small>Pojazd:</small> ${esc(t.veh)}</div>` : '') + (t.obieg ? `<div><small>Obieg:</small> ${esc(t.obieg)}</div>` : '') + (t.info ? `<div><small>${esc(t.info)}</small></div>` : '');
        tip.style.left = e.clientX - r.left + 'px';
        tip.style.top = e.clientY - r.top + 'px';
        tip.style.display = 'block';
      } else tip.style.display = 'none';
      hoverT = t;
    }

    function update(ns) {
      if (ns) state = Object.assign(state, ns);
      trains = (state.trains || []).filter(t => t && t.id != null);
      const ids = new Set(trains.map(t => t.id));
      trEls.forEach((o, k) => {
        if (!ids.has(k)) {
          o.g.remove();
          o.lb.remove();
          trEls.delete(k);
        }
      });
      trains.forEach(ensureTrain);
      schedule();
    }

    // interakcja
    let drag = null, moved = false;
    svg.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty };
      moved = false;
      wrap.focus({ preventScroll: true });
    });
    const onMove = e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        wrap.classList.add('drag');
        try { svg.setPointerCapture(e.pointerId); } catch (_) { /* */ }
      }
      view.tx = drag.tx + dx;
      view.ty = drag.ty + dy;
      userMoved = true;
      schedule();
    };
    const onUp = () => {
      drag = null;
      wrap.classList.remove('drag');
      setTimeout(() => (moved = false), 0);
    };
    svg.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    svg.addEventListener('wheel', e => {
      e.preventDefault();
      const r = wrap.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    svg.addEventListener('dblclick', e => {
      const r = wrap.getBoundingClientRect();
      zoomAt(1.6, e.clientX - r.left, e.clientY - r.top);
    });
    wrap.addEventListener('keydown', e => {
      const { w, h } = size();
      const k = e.key;
      if (k === '+' || k === '=') zoomAt(1.25, w / 2, h / 2);
      else if (k === '-' || k === '_') zoomAt(0.8, w / 2, h / 2);
      else if (k === '0') (userMoved = false), fit();
      else if (k === 'ArrowLeft') (view.tx += 60), schedule();
      else if (k === 'ArrowRight') (view.tx -= 60), schedule();
      else if (k === 'ArrowUp') (view.ty += 60), schedule();
      else if (k === 'ArrowDown') (view.ty -= 60), schedule();
      else return;
      e.preventDefault();
    });
    ctl.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const { w, h } = size();
      if (b.dataset.a === 'in') zoomAt(1.35, w / 2, h / 2);
      else if (b.dataset.a === 'out') zoomAt(1 / 1.35, w / 2, h / 2);
      else (userMoved = false), fit();
    });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => (userMoved ? schedule() : fit())) : null;
    if (ro) ro.observe(wrap);
    fit();
    update(state);
    render();

    return {
      update,
      fit: () => ((userMoved = false), fit()),
      focus(name) {
        const s = NET.station(name);
        if (!s) return;
        const { w, h } = size();
        view.k = Math.max(view.k, 2.2);
        view.tx = w / 2 - s.x * view.k;
        view.ty = h / 2 - s.y * view.k;
        userMoved = true;
        schedule();
      },
      destroy() {
        if (ro) ro.disconnect();
        window.removeEventListener('pointerup', onUp);
        cancelAnimationFrame(raf);
        container.innerHTML = '';
      }
    };
  };
})();
