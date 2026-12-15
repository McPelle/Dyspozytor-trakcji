/* =====================================================================
   GFX3D – diorama 3D sieci i zaplecza (wymaga globalnego THREE r158 i GFX)
   window.GFX3D.mount(container, opts) -> kontroler
   ===================================================================== */
(function () {
  'use strict';
  const GFX3D = (window.GFX3D = window.GFX3D || {});
  const T = window.THREE, G = window.GFX;
  if (!T || !G) {
    GFX3D.mount = () => { throw new Error('GFX3D: wymagane THREE i GFX'); };
    return;
  }
  const TS = 0.22; // skala modeli (m -> jednostki mapy)
  const NET = G.NET;
  const KIND = { pas: '#d2141e', srv: '#7030a0', man: '#e08a00' };
  const STATUS = { ok: ['#2e7d32', 'Sprawny'], p1: ['#1f6fd1', 'Przegląd P1'], fuel: ['#e08a00', 'Tankowanie'], repair: ['#c62828', 'Naprawa'] };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- szum / losowość ---------------- */
  function hash(x, y) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
  }
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3) * 0.28 + vnoise(x * 4.3 + 9.1, y * 4.3 + 3.7) * 0.17;
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- geometria sieci (współrzędne mapy) ---------------- */
  const POLY = NET.land[0];
  const COAST = [];
  for (let i = 0; i < POLY.length; i++) {
    const a = POLY[i], b = POLY[(i + 1) % POLY.length];
    if (a[0] > -400 && b[0] > -400 && a[0] < 1150 && b[0] < 1150 && a[1] < 1100 && b[1] < 1100) COAST.push([a[0], a[1], b[0], b[1]]);
  }
  const DOUBLE = { SKM: 1 };
  const TRK = NET.edges.map(([a, b, l]) => { const A = NET.byId[a], B = NET.byId[b]; return [A.x, A.y, B.x, B.y, l]; });
  function segD(px, py, s) {
    const dx = s[2] - s[0], dy = s[3] - s[1], L = dx * dx + dy * dy;
    let t = L ? ((px - s[0]) * dx + (py - s[1]) * dy) / L : 0;
    t = clamp(t, 0, 1);
    return Math.hypot(px - s[0] - dx * t, py - s[1] - dy * t);
  }
  /* ---- szybkie odległości: siatka przestrzenna (wynik dokładnie taki sam jak przy przeglądaniu wszystkiego) ---- */
  function segGrid(segs, cs) {
    let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9;
    for (const s of segs) { i0 = Math.min(i0, Math.floor(Math.min(s[0], s[2]) / cs)); i1 = Math.max(i1, Math.floor(Math.max(s[0], s[2]) / cs)); j0 = Math.min(j0, Math.floor(Math.min(s[1], s[3]) / cs)); j1 = Math.max(j1, Math.floor(Math.max(s[1], s[3]) / cs)); }
    if (!segs.length) { i0 = j0 = 0; i1 = j1 = 0; }
    const ni = i1 - i0 + 1, nj = j1 - j0 + 1, cells = new Array(ni * nj).fill(null);
    segs.forEach((s, n) => { const a0 = Math.floor(Math.min(s[0], s[2]) / cs), a1 = Math.floor(Math.max(s[0], s[2]) / cs), b0 = Math.floor(Math.min(s[1], s[3]) / cs), b1 = Math.floor(Math.max(s[1], s[3]) / cs);
      for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) { const k = (i - i0) * nj + (j - j0); (cells[k] || (cells[k] = [])).push(n); } });
    return { cells, cs, i0, j0, ni, nj, segs, seen: new Int32Array(segs.length) };
  }
  /* najmniejsza odległość; powyżej „cap” zwraca wartość > cap (wszystkie użycia i tak nasycają się poniżej 45 jednostek) */
  let _qid = 0;
  function gridMin(g, x, y, dist, cap) {
    const ci = Math.floor(x / g.cs), cj = Math.floor(y / g.cs), q = ++_qid; let best = 1e9;
    const rmax = Math.ceil(cap / g.cs) + 1;
    for (let r = 0; r <= rmax; r++) {
      const ia = Math.max(ci - r, g.i0), ib = Math.min(ci + r, g.i0 + g.ni - 1);
      for (let i = ia; i <= ib; i++) {
        const edge = i === ci - r || i === ci + r, row = (i - g.i0) * g.nj;
        for (let j = cj - r; j <= cj + r; j += edge ? 1 : 2 * r || 1) {
          const jj = j - g.j0; if (jj < 0 || jj >= g.nj) continue;
          const a = g.cells[row + jj]; if (!a) continue;
          for (let t = 0; t < a.length; t++) { const n = a[t]; if (g.seen[n] === q) continue; g.seen[n] = q; const d = dist(x, y, g.segs[n]); if (d < best) best = d; }
        }
      }
      if (best <= r * g.cs) return best; // dalsze pierścienie nie dadzą bliższego
    }
    return best <= cap ? best : cap + 1;
  }
  const ptD = (x, y, p) => Math.hypot(x - p[0], y - p[1]);
  const ptSeg = L => L.map(p => [p.x, p.y, p.x, p.y]);
  let _gC, _gT, _gS, _gTri;
  function inside(x, y) {
    // przecięcia brzegu dla danego y liczone raz na wiersz (teren liczony jest wierszami)
    if (inside._y !== y) { const X = []; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, yi] = POLY[i], [xj, yj] = POLY[j]; if (yi > y !== yj > y) X.push(((xj - xi) * (y - yi)) / (yj - yi) + xi); } inside._y = y; inside._x = X; }
    let c = false; for (const v of inside._x) if (x < v) c = !c; return c;
  }
  const DCAP = 60; // odległości ponad 60 nie zmieniają terenu (wszystkie progi < 45)
  function landD(x, y, exact) {
    let d; if (exact) { d = 1e9; for (const s of COAST) { const v = segD(x, y, s); if (v < d) d = v; } } else d = gridMin(_gC || (_gC = segGrid(COAST, 20)), x, y, segD, DCAP);
    return inside(x, y) ? d : -d;
  }
  function trackD(x, y) { return gridMin(_gT || (_gT = segGrid(TRK, 20)), x, y, segD, DCAP); }
  function stationD(x, y) { return gridMin(_gS || (_gS = segGrid(ptSeg(NET.stations), 20)), x, y, (a, b, s) => Math.hypot(a - s[0], b - s[1]), DCAP); }
  // do testów: porównanie z przeglądaniem wszystkiego
  GFX3D._distTest = n => { let bad = 0; const R0 = rng(7); for (let k = 0; k < n; k++) { const x = -420 + R0() * 1900, y = -320 + R0() * 1500;
    const bc = COAST.reduce((m, s) => Math.min(m, segD(x, y, s)), 1e9), bi = (() => { let c = false; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, yi] = POLY[i], [xj, yj] = POLY[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; })();
    const bt = TRK.reduce((m, s) => Math.min(m, segD(x, y, s)), 1e9), bs = NET.stations.reduce((m, s) => Math.min(m, Math.hypot(x - s.x, y - s.y)), 1e9);
    const ne = (got, ex) => ex <= DCAP ? Math.abs(got - ex) > 1e-9 : !(got > DCAP), cp = v => v; const e = [ne(Math.abs(landD(x, y)), bc) || (landD(x, y) > 0) !== bi, Math.abs(landD(x, y, true) - (bi ? bc : -bc)) > 1e-9, ne(trackD(x, y), bt), ne(stationD(x, y), bs)]; if (e.some(Boolean)) { bad++; if (!GFX3D._ex) GFX3D._ex = { x, y, e, land: [landD(x, y), landD(x, y, true), bi, bc], tr: [trackD(x, y), bt], st: [stationD(x, y), bs] }; } } return bad; };
  const TRI = ['gdy', 'chy', 'cis', 'rum', 'gpo', 'ore', 'sop', 'oli', 'wrz', 'gdg', 'gpd', 'gst', 'bre', 'red', 'pru', 'kie'].map(i => NET.byId[i]);
  function cityD(x, y) {
    let d = 1e9;
    for (const s of TRI) d = Math.min(d, Math.hypot(x - s.x, y - s.y));
    return d;
  }
  function hillAmp(x, y, d) {
    const kash = sstep(378.2, 174.6, x) * sstep(380, 660, y);
    const mor = Math.exp(-(((x - 321.0) / 44.6) ** 2 + ((y - 520) / 110) ** 2));
    return sstep(2, 45, d) * (0.8 + 9 * kash + 6 * mor);
  }
  function baseH(d) {
    return d < 0 ? Math.max(-6, 0.22 + d * 0.32) : Math.min(0.9, 0.22 + d * 0.06);
  }
  function H(x, y, d, td, sd) {
    if (d == null) d = landD(x, y);
    if (d < 0) return baseH(d);
    if (td == null) td = trackD(x, y);
    if (sd == null) sd = stationD(x, y);
    const flat = sstep(3, 30, td) * sstep(8, 30, sd);
    return baseH(d) + (fbm(x * 0.011, y * 0.011) * 0.5 + 0.5) * hillAmp(x, y, d) * flat;
  }
  const BAL = 0.2, RAILTOP = BAL + 0.06;
  const MAPTRK = { balTop: 2.9, balBot: 4.6, balH: 0.6, trackSep: 4.6, sleeper: 1.0, step: 4 };
  const trackY = (x, y) => baseH(Math.max(0, landD(x, y))) + RAILTOP;

  /* ---------------- narzędzia geometrii ---------------- */
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
  const M = (x, y, z, rx, ry, rz, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.set(sx || 1, sy || sx || 1, sz || sx || 1));
  function merge(parts, withUV) {
    let n = 0;
    const gs = parts.map(([g, c, m]) => {
      let q = g.index ? g.toNonIndexed() : g.clone();
      if (m) q.applyMatrix4(m);
      n += q.attributes.position.count;
      return [q, c];
    });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = withUV ? new Float32Array(n * 2) : null;
    let o = 0;
    const col = new T.Color();
    for (const [q, c] of gs) {
      const cnt = q.attributes.position.count;
      P.set(q.attributes.position.array, o * 3);
      N.set(q.attributes.normal.array, o * 3);
      if (U && q.attributes.uv) U.set(q.attributes.uv.array, o * 2);
      col.set(c);
      for (let i = 0; i < cnt; i++) (C[(o + i) * 3] = col.r), (C[(o + i) * 3 + 1] = col.g), (C[(o + i) * 3 + 2] = col.b);
      o += cnt;
      q.dispose();
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('color', new T.BufferAttribute(C, 3));
    if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2));
    return g;
  }
  const BOX = new T.BoxGeometry(1, 1, 1);
  const CYL = new T.CylinderGeometry(1, 1, 1, 12);
  const CYL6 = new T.CylinderGeometry(1, 1, 1, 6);
  const PRISM = new T.CylinderGeometry(1, 1, 1, 3, 1, false, Math.PI / 2);
  const HALO_GEO = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  /* ---------------- tekstury canvas ---------------- */
  const DPR = 2; // etykiety zawsze w 2× dla ostrości
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }
  function texOf(c, srgb) {
    const t = new T.CanvasTexture(c);
    if (srgb !== false) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  const FONT = '"Segoe UI",Roboto,Arial,sans-serif';
  /** etykieta: {text, sub, bg, fg, bar, size, bold} -> {tex,w,h} (px CSS) */
  function labelTex(o) {
    const fs = o.size || 12, pad = 7, sub = o.sub || '';
    const [, m] = canvas(4, 4);
    m.font = `${o.w || (o.bold ? 700 : o.light ? 400 : 600)} ${fs}px ${FONT}`;
    let w = m.measureText(o.text).width;
    let ws = 0;
    if (sub) {
      m.font = `500 ${fs - 1}px ${FONT}`;
      ws = m.measureText(sub).width + 8;
    }
    const bar = o.bar ? 5 : 0;
    const W = Math.ceil(w + ws + pad * 2 + bar), Hh = Math.ceil(fs + 9), tail = o.tail ? 5 : 0;
    const [c, x] = canvas(W * DPR, (Hh + tail) * DPR);
    x.scale(DPR, DPR);
    x.shadowColor = 'rgba(0,0,0,.25)';
    x.shadowBlur = 0;
    rr(x, 0.5, 0.5, W - 1, Hh - 1, 5);
    x.fillStyle = o.bg || 'rgba(255,255,255,.92)';
    x.fill();
    if (o.border) {
      x.strokeStyle = o.border;
      x.lineWidth = 1;
      x.stroke();
    }
    if (tail) {
      x.beginPath();
      x.moveTo(W / 2 - 4, Hh - 0.5);
      x.lineTo(W / 2, Hh + tail);
      x.lineTo(W / 2 + 4, Hh - 0.5);
      x.fillStyle = o.bg;
      x.fill();
    }
    if (bar) {
      x.save();
      rr(x, 0.5, 0.5, W - 1, Hh - 1, 5);
      x.clip();
      x.fillStyle = o.bar;
      x.fillRect(0, 0, bar, Hh);
      x.restore();
    }
    x.textBaseline = 'middle';
    x.fillStyle = o.fg || '#1d2733';
    x.font = `${o.w || (o.bold ? 700 : o.light ? 400 : 600)} ${fs}px ${FONT}`;
    x.fillText(o.text, pad + bar, Hh / 2 + 0.5);
    if (sub) {
      x.font = `500 ${fs - 1}px ${FONT}`;
      x.fillStyle = o.subfg || 'rgba(255,255,255,.8)';
      x.fillText(sub, pad + bar + w + 8, Hh / 2 + 0.5);
    }
    const t = texOf(c);
    t.minFilter = T.LinearFilter;
    t.generateMipmaps = false;
    return { tex: t, w: W, h: Hh + tail };
  }
  let GLOW = null;
  function glowTex() {
    if (GLOW) return GLOW;
    const [c, x] = canvas(64, 64);
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,.75)');
    g.addColorStop(0.45, 'rgba(255,255,255,.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (GLOW = texOf(c));
  }
  function glowSprite(color, size) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.scale.set(size, size, 1);
    s.renderOrder = 5;
    return s;
  }

  /* ---------------- modele pojazdów ---------------- */
  const BOT = 0.95, ROOF = 4.0, WID = 2.8, BEV = 0.12;
  function bodyShape(L, nf, nr, nose) {
    const s = new T.Shape();
    G._outline(L, nf, nr, nose).forEach(c => {
      if (c[0] === 'M') s.moveTo(c[1], c[2]);
      else if (c[0] === 'L') s.lineTo(c[1], c[2]);
      else s.quadraticCurveTo(c[1], c[2], c[3], c[4]);
    });
    return s;
  }
  const bodyGeoCache = {};
  const TEX_PAD = 8;
  function bodyGeo(L, nf, nr, nose) {
    const k = L.toFixed(2) + nf + nr + nose;
    if (bodyGeoCache[k]) return bodyGeoCache[k];
    const g = new T.ExtrudeGeometry(bodyShape(L, nf, nr, nose), { depth: WID - 2 * BEV, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -(WID - 2 * BEV) / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    const x0 = -L / 2 - BEV, y0 = BOT - BEV, w = L + 2 * BEV, h = ROOF - BOT + 2 * BEV;
    // ściana boczna z (z < 0) bierze dolną połowę tekstury (strona lewa), reszta – górną
    const cap = g.groups[0] || { start: 0, count: 0 };
    const Hh = Math.ceil(h * 40), Ht = Hh * 2 + TEX_PAD, kh = Hh / Ht; // jak w bodyMat (ppm 40)
    for (let i = 0; i < p.count; i++) {
      const v = (p.getY(i) - y0) / h, left = i >= cap.start && i < cap.start + cap.count && p.getZ(i) < 0;
      uv.setXY(i, (p.getX(i) - x0) / w, left ? v * kh : 1 - (1 - v) * kh);
    }
    g.computeVertexNormals();
    return (bodyGeoCache[k] = g);
  }
  const bodyMatCache = {};
  const litMats = new Set();
  const LV = G.LIVERY;
  /* barwy serii: polregio (biało-czerwone), pom (Pomorskie: srebrno-białe, czerwone drzwi, ciemne czoło), pr (stare EN57: pomarańczowe), pr2 (POLREGIO czerwono-pomarańczowe) */
  const LIVS = {
    // Pomorskie: białe pudło, czarny pas okien, czarna maska czoła, czerwone drzwi
    pom: { body: [[0, '#ffffff'], [0.55, '#f1f3f5'], [1, '#cfd5db']], roof: '#d7dce1', band: [[0, '#1d2227'], [1, '#101317']], stripe: [[0, '#f1f3f5'], [1, '#e6e9ec']], mask: [[0, '#1d2227'], [1, '#0e1114']], door: [[0, '#e3262f'], [1, '#b3121a']], skirt: [[0, '#5a616a'], [1, '#2c3137']] },
    // Impuls (36WEhb, EN90): srebrno-białe, ciemne szyby, czerwone drzwi, czarna maska
    imp: { body: [[0, '#fbfcfd'], [0.55, '#e6eaee'], [1, '#bfc6cd']], roof: '#cfd4d9', band: [[0, '#2a3138'], [1, '#161a1f']], stripe: [[0, '#e6eaee'], [1, '#dde2e6']], mask: [[0, '#22282e'], [1, '#101317']], door: [[0, '#e3262f'], [1, '#b3121a']], skirt: [[0, '#9aa2aa'], [1, '#6b737b']] },
    // POLREGIO SZT: czerwona góra, szeroki pomarańczowy pas, szary dół
    pr2: { body: [[0, '#f0453a'], [0.55, '#e3262f'], [1, '#b8151d']], roof: '#aeb5bc', band: [[0, '#e8302f'], [1, '#d01f24']], stripe: [[0, '#f8a040'], [1, '#ea8620']], mask: [[0, '#e3262f'], [1, '#c41a21']], door: [[0, '#c9ced4'], [1, '#9aa1a9']], skirt: [[0, '#8d949b'], [1, '#5f666d']] },
    // POLREGIO EN57: czerwone, pomarańczowy pas pod oknami, szary dół
    prR: { body: [[0, '#f0453a'], [0.55, '#e0262c'], [1, '#b8151d']], roof: '#8f969d', band: [[0, '#e3292d'], [1, '#d01f24']], stripe: [[0, '#f59a3c'], [1, '#e07a1c']], mask: [[0, '#e3262f'], [1, '#c41a21']], door: [[0, '#b6bcc2'], [1, '#8f969d']], skirt: [[0, '#7d848b'], [1, '#4f565d']] },
    // wagon rowerowy 120A POLREGIO (wg zdjęć): czerwone pudło, pomarańczowy pas pod oknami, szary dół, srebrny dach, szare drzwi skrzydłowe
    w120: { body: [[0, '#f0453a'], [0.55, '#e0262c'], [1, '#b8151d']], roof: '#a7aeb5', band: [[0, '#e3292d'], [1, '#d01f24']], stripe: [[0, '#f8a040'], [1, '#e8841e']], mask: [[0, '#e3262f'], [1, '#c41a21']], door: [[0, '#d5dadf'], [1, '#9ea5ad']], skirt: [[0, '#8d949b'], [1, '#5f666d']], frame: '#c9ced3', wc: '#dfe5ea' },
    // stare EN57: pomarańczowe, szary pas, szary dół
    prO: { body: [[0, '#f6a23a'], [0.55, '#ee8f22'], [1, '#c96f12']], roof: '#8f969d', band: [[0, '#f29a30'], [1, '#e8891c']], stripe: [[0, '#a4abb1'], [1, '#868d93']], mask: [[0, '#f29a30'], [1, '#d97a14']], door: [[0, '#ee8f22'], [1, '#c96f12']], skirt: [[0, '#7d848b'], [1, '#4f565d']] }
  };
  /* wagon 120A: bez kabin; drzwi skrzydłowo-łamane ok. 6 m od końców, przy końcach okno toalety, między drzwiami rząd dużych okien w srebrnych ramkach */
  function coachLivery(L) {
    const a = -L / 2, b = L / 2, P = [], R = (x0, h0, x1, h1, f, o) => P.push(Object.assign({ t: 'r', x0: Math.min(x0, x1), h0, x1: Math.max(x0, x1), h1, f }, o));
    R(a - 1, 0.8, b + 1, 4.3, 'body');
    R(a - 1, 3.74, b + 1, 4.3, 'roof');
    R(a - 1, 3.64, b + 1, 3.74, 'frame');
    R(a - 1, 1.28, b + 1, 2.14, 'stripe');
    R(a - 1, 0.8, b + 1, 1.24, 'skirt');
    const DW = 1.3, doors = [a + 6.2, b - 6.2], win = (x0, x1, i, h0 = 2.26, h1 = 3.36) => { R(x0 - 0.06, h0 - 0.06, x1 + 0.06, h1 + 0.06, 'frame', { rr: 0.1 }); R(x0, h0, x1, h1, 'win', { lit: 1, rr: 0.08, i }); };
    let wi = 0;
    [[a, 1], [b, -1]].forEach(([E, sg]) => {
      const X = d => E + sg * d;
      R(X(0.75), 2.62, X(1.35), 3.3, 'wc', { lit: 1 }); // okno toalety (matowe)
      [2.35, 4.0].forEach(d => win(X(d), X(d + 1.25), wi++));
    });
    const s0 = doors[0] + DW / 2 + 0.55, s1 = doors[1] - DW / 2 - 0.55, n = Math.max(1, Math.round((s1 - s0 + 0.5) / 1.78)), pitch = (s1 - s0) / n;
    for (let k = 0; k < n; k++) win(s0 + k * pitch + 0.25, s0 + (k + 1) * pitch - 0.25, wi++);
    doors.forEach(d => {
      R(d - DW / 2, 0.98, d + DW / 2, 3.42, 'door', { stroke: 1 });
      R(d - DW / 2 + 0.12, 2.15, d - 0.07, 3.22, 'glass', { lit: 1 });
      R(d + 0.07, 2.15, d + DW / 2 - 0.12, 3.22, 'glass', { lit: 1 });
    });
    return { P, doors };
  }
  /* napisy i znaki na pudle (wg zdjęć): numer, !Pomorskie + gryf, logo POLREGIO, „2” klasa, tabliczka zakładu.
     side 1 = strona lewa: tekstura oglądana w lustrze, więc każdy znak rysowany odbity wokół własnego środka */
  function paintDeco(x, X, Y, sx, sy, L, nf, nr, nose, livery, deco, side) {
    const N = G.NOSE[nose] || G.NOSE.pesa, a = -L / 2, b = L / 2;
    const decal = (xc, yc, wm, hm, draw) => {
      const pw = Math.max(2, Math.round(wm * sx)), ph = Math.max(2, Math.round(hm * sy));
      x.save();
      x.translate(X(xc), Y(yc));
      if (side) x.scale(-1, 1);
      x.translate(-pw / 2, -ph / 2);
      draw(x, pw, ph);
      x.restore();
    };
    const text = (s, px, wgt, col, it) => (m, pw, ph) => { m.fillStyle = col; m.font = `${it ? 'italic ' : ''}${wgt} ${Math.round(ph * px)}px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText(s, pw / 2, ph / 2, pw); };
    const prLogo = (col, txtCol) => (m, pw, ph) => {
      // znak POLREGIO: dwa łuki „R” + napis
      const r = ph * 0.32, cx = pw / 2, cy = ph * 0.36;
      m.strokeStyle = col; m.lineWidth = Math.max(1.5, ph * 0.09); m.lineCap = 'round';
      m.beginPath(); m.moveTo(cx - r * 0.7, cy + r); m.lineTo(cx - r * 0.7, cy - r * 0.6); m.quadraticCurveTo(cx - r * 0.7, cy - r, cx, cy - r); m.quadraticCurveTo(cx + r * 0.8, cy - r, cx + r * 0.8, cy - r * 0.2); m.stroke();
      m.beginPath(); m.moveTo(cx - r * 0.1, cy + r); m.lineTo(cx - r * 0.1, cy); m.quadraticCurveTo(cx - r * 0.1, cy - r * 0.35, cx + r * 0.4, cy - r * 0.35); m.lineTo(cx + r, cy - r * 0.35); m.stroke();
      m.fillStyle = txtCol || col; m.font = `700 ${Math.round(ph * 0.2)}px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText('POLREGIO', cx, ph * 0.86, pw);
    };
    const gryf = (m, pw, ph) => {
      // gryf pomorski (sylwetka)
      m.fillStyle = '#ffffff';
      const P = [[0.30, 0.95], [0.34, 0.62], [0.22, 0.52], [0.26, 0.36], [0.18, 0.22], [0.34, 0.10], [0.48, 0.16], [0.50, 0.30], [0.62, 0.22], [0.80, 0.06], [0.74, 0.30], [0.86, 0.34], [0.70, 0.46], [0.62, 0.60], [0.70, 0.74], [0.60, 0.95], [0.52, 0.78], [0.42, 0.80]];
      m.beginPath(); P.forEach(([u, v], i) => (i ? m.lineTo(u * pw, v * ph) : m.moveTo(u * pw, v * ph))); m.closePath(); m.fill();
      m.fillStyle = '#1d2227'; m.beginPath(); m.arc(0.31 * pw, 0.2 * ph, Math.max(0.8, 0.035 * pw), 0, 7); m.fill();
    };
    const pomLogo = (m, pw, ph) => {
      const g = m.createLinearGradient(0, 0, 0, ph); g.addColorStop(0, '#f7a21b'); g.addColorStop(0.6, '#e8402a'); g.addColorStop(1, '#d4202a');
      m.fillStyle = g; const bw = ph * 0.13;
      m.beginPath(); m.moveTo(bw * 0.3, ph * 0.02); m.lineTo(bw * 1.3, ph * 0.02); m.lineTo(bw, ph * 0.72); m.lineTo(bw * 0.6, ph * 0.72); m.closePath(); m.fill();
      m.beginPath(); m.arc(bw * 0.8, ph * 0.88, bw * 0.45, 0, 7); m.fill();
      m.fillStyle = '#1b2f6e'; m.font = `italic 600 ${Math.round(ph * 0.62)}px "Brush Script MT","Segoe Script","Segoe UI",cursive`; m.textAlign = 'left'; m.textBaseline = 'alphabetic'; m.fillText('Pomorskie', bw * 1.9, ph * 0.78, pw - bw * 2);
    };
    const plate = (m, pw, ph) => { m.fillStyle = '#ffffff'; m.fillRect(0, 0, pw, ph); m.strokeStyle = '#9aa1a8'; m.lineWidth = 1; m.strokeRect(0.5, 0.5, pw - 1, ph - 1); m.fillStyle = '#3a4048'; m.font = `500 ${Math.round(ph * 0.5)}px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText('Pomorski Zakład w Gdyni', pw / 2, ph / 2, pw * 0.94); };
    if (livery === 'w120') {
      // wagon rowerowy: logo POLREGIO, piktogram roweru i „2” przy drzwiach, numer wagonu na pasie
      const bike = (m, pw, ph) => {
        m.fillStyle = '#1f5fbf'; m.fillRect(0, 0, pw, ph); m.strokeStyle = '#ffffff'; m.lineWidth = Math.max(1, pw * 0.07); m.lineCap = 'round'; m.lineJoin = 'round';
        const r = pw * 0.17, y = ph * 0.64; m.beginPath(); m.arc(pw * 0.27, y, r, 0, 7); m.stroke(); m.beginPath(); m.arc(pw * 0.73, y, r, 0, 7); m.stroke();
        m.beginPath(); m.moveTo(pw * 0.27, y); m.lineTo(pw * 0.45, ph * 0.38); m.lineTo(pw * 0.66, ph * 0.38); m.lineTo(pw * 0.73, y); m.moveTo(pw * 0.45, ph * 0.38); m.lineTo(pw * 0.52, y); m.lineTo(pw * 0.66, ph * 0.38); m.moveTo(pw * 0.4, ph * 0.28); m.lineTo(pw * 0.52, ph * 0.28); m.stroke();
      };
      (deco.doors || []).forEach((dx, i) => {
        const o = dx < 0 ? 1 : -1; // w stronę środka wagonu
        decal(dx + o * 1.25, 1.72, 0.5, 0.5, bike);
        decal(dx - o * 1.05, 1.72, 0.3, 0.42, text('2', 0.95, 800, '#ffffff'));
        decal(dx + o * 2.6, 1.7, 1.0, 0.64, prLogo('#ffffff', '#ffffff'));
      });
      if (deco.number) decal(0, 1.05, 2.4, 0.18, text(deco.number + ' · rowerowy', 0.9, 700, '#ffffff'));
      return;
    }
    const ends = [];
    if (nf) ends.push([b, -1]);
    if (nr) ends.push([a, 1]);
    const d0 = G._dAt(N, N.ws[0]);
    // pasy na całej długości
    const band = (y0, y1, col) => { x.fillStyle = col; x.fillRect(0, Y(y1), X(b + 1) + 2, (y1 - y0) * sy); };
    if (livery === 'pr2') { band(3.3, 3.52, '#a9b0b6'); }
    if (livery === 'prR' || livery === 'prO') { band(3.42, 3.9, '#8f969d'); }
    if (livery === 'prR') { const g = x.createLinearGradient(0, Y(2.2), 0, Y(1.3)); g.addColorStop(0, '#f59a3c'); g.addColorStop(1, '#e07a1c'); x.fillStyle = g; x.fillRect(0, Y(2.2), X(b + 1) + 2, 0.9 * sy); }
    if (livery === 'pr2') { const g = x.createLinearGradient(0, Y(2.12), 0, Y(1.3)); g.addColorStop(0, '#f8a040'); g.addColorStop(1, '#ea8620'); x.fillStyle = g; x.fillRect(0, Y(2.12), X(b + 1) + 2, 0.82 * sy); }
    ends.forEach(([E, s]) => {
      const XE = dd => E + s * dd;
      if (livery === 'pr2') {
        // szary klin przy czole (jak SA136-007)
        x.fillStyle = '#b3b9bf'; x.beginPath(); [[XE(-0.6), 0.85], [XE(d0 + 3.9), 0.85], [XE(d0 + 2.3), 2.14], [XE(-0.6), 2.14]].forEach(([u, v], i) => (i ? x.lineTo(X(u), Y(v)) : x.moveTo(X(u), Y(v)))); x.closePath(); x.fill();
        decal(XE(d0 + 1.25), 1.62, 1.1, 0.7, prLogo('#e3262f', '#e3262f'));
      }
      if (livery === 'prR' || livery === 'prO') {
        // „uśmiech” czoła EN57: jasny pas na wysokości reflektorów, niżej pomarańcz
        x.fillStyle = '#e8eaec'; x.fillRect(Math.min(X(XE(-0.6)), X(XE(0.9))), Y(1.95), Math.abs(X(XE(0.9)) - X(XE(-0.6))), 0.16 * sy);
        decal(XE(d0 + 1.6), 2.75, 0.75, 0.55, prLogo('#ffffff', '#ffffff'));
      }
      if (livery === 'pom' || livery === 'imp') {
        decal(XE(d0 + 2.55), 2.72, 0.55, 0.6, gryf);
        decal(XE(d0 + 2.0), 1.86, 1.5, 0.16, plate);
        if (livery === 'pom') {
          // między kabiną a pierwszymi drzwiami
          const c0 = XE(d0 + 2.9), dn = (deco.doors || []).map(dx => dx - s * 0.85).filter(e => (e - c0) * s > 0.8).sort((p, q) => Math.abs(p - c0) - Math.abs(q - c0))[0];
          const c1 = dn != null ? dn : XE(d0 + 6.5), gap = Math.abs(c1 - c0), lw = Math.min(3.0, gap - 0.2);
          if (lw > 1.2) decal((c0 + c1) / 2, 1.7, lw, lw * 0.22, pomLogo);
        }
      }
      // numer jednostki na boku (pod oknem kabiny)
      if (deco.number) decal(XE(d0 + 1.9), 1.08, 2.2, 0.2, text(deco.number.replace(/^(SA|EN)(\d)/, '$1 $2'), 0.9, 700, livery === 'pom' || livery === 'imp' ? '#2b3138' : '#ffffff'));
    });
    // „2” – klasa przy pierwszych drzwiach
    if (deco.doors && deco.doors.length) decal(deco.doors[0] - 1.15, 2.7, 0.32, 0.42, text('2', 0.95, 800, livery === 'pr2' || livery === 'prR' ? '#ffffff' : '#ffffff'));
  }
  function bodyMat(L, nf, nr, nose, livery, deco) {
    const k = L.toFixed(2) + nf + nr + nose + (livery || '') + (deco ? '|' + deco.key : '');
    if (bodyMatCache[k]) return bodyMatCache[k];
    const ppm = 40, x0 = -L / 2 - BEV, y1 = ROOF + BEV, w = L + 2 * BEV, h = ROOF - BOT + 2 * BEV;
    const W = Math.min(2048, Math.ceil(w * ppm)), Hh = Math.ceil(h * ppm);
    const [c, x] = canvas(W, Hh), [ce, xe] = canvas(W, Hh);
    const sx = W / w, sy = Hh / h;
    const X = v => (v - x0) * sx, Y = v => (y1 - v) * sy;
    const grad = (a, b, stops) => { const g = x.createLinearGradient(0, Y(b), 0, Y(a)); stops.forEach(([o, cc]) => g.addColorStop(o, cc)); return g; };
    const FILL = {
      body: grad(0.8, 4.3, [[0, '#ffffff'], [0.55, '#f0f2f5'], [1, '#d3d9df']]),
      red: grad(0.8, 3.8, [[0, '#e3262f'], [0.5, '#d2141e'], [1, '#a90f17']]),
      band: grad(2.2, 3.22, [[0, '#3c434b'], [1, '#262b31']]),
      glass: grad(2.0, 3.75, [[0, '#5a7088'], [0.45, '#222c37'], [1, '#121820']]),
      win: grad(2.32, 3.1, [[0, '#6a8299'], [0.4, '#2a3642'], [1, '#161c24']]),
      skirt: grad(0.8, 1.3, [[0, '#454c55'], [1, '#22272d']]),
      door: grad(0.98, 3.32, [[0, '#eef1f4'], [1, '#c3cad2']]),
      roof: LV.roof, lamp: LV.lamp, yellow: LV.yellow
    };
    FILL.stripe = FILL.red; FILL.mask = FILL.red;
    const LVX = LIVS[livery];
    if (LVX) {
      const span = { body: [0.8, 4.3], red: [0.8, 3.8], band: [2.2, 3.22], door: [0.98, 3.32], skirt: [0.8, 1.3], stripe: livery === 'w120' ? [1.28, 2.14] : [1.32, 1.72], mask: [1.3, 2.6] };
      for (const f in LVX) FILL[f] = typeof LVX[f] === 'string' ? LVX[f] : grad(span[f][0], span[f][1], LVX[f]);
    }
    xe.fillStyle = '#000';
    xe.fillRect(0, 0, W, Hh);
    const lv = nose === 'coach' ? coachLivery(L) : G._livery(L, nf, nr, nose);
    lv.P.forEach(q => {
      x.fillStyle = FILL[q.f] || '#f00';
      if (q.t === 'r') {
        if (q.rr) { rr(x, X(q.x0), Y(q.h1), (q.x1 - q.x0) * sx, (q.h1 - q.h0) * sy, q.rr * sx); x.fill(); }
        else x.fillRect(X(q.x0), Y(q.h1), (q.x1 - q.x0) * sx, (q.h1 - q.h0) * sy);
        if (q.stroke) { x.strokeStyle = '#88929c'; x.lineWidth = 1.2; x.strokeRect(X(q.x0), Y(q.h1), (q.x1 - q.x0) * sx, (q.h1 - q.h0) * sy); x.beginPath(); x.moveTo(X((q.x0 + q.x1) / 2), Y(q.h1)); x.lineTo(X((q.x0 + q.x1) / 2), Y(q.h0)); x.stroke(); }
        if (q.lit) {
          xe.fillStyle = q.f === 'win' ? (hash(q.i || 0, Math.round(L * 10)) > 0.12 ? '#ffd58a' : '#3a2e1a') : q.f === 'wc' ? '#8a7a5a' : '#ffd58a';
          xe.fillRect(X(q.x0), Y(q.h1), (q.x1 - q.x0) * sx, (q.h1 - q.h0) * sy);
        }
      } else if (q.t === 'p') {
        x.beginPath();
        q.pts.forEach(([a, b], i) => (i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))));
        x.closePath();
        x.fill();
        if (q.f === 'glass') { xe.fillStyle = '#1d2430'; xe.beginPath(); q.pts.forEach(([a, b], i) => (i ? xe.lineTo(X(a), Y(b)) : xe.moveTo(X(a), Y(b)))); xe.closePath(); xe.fill(); }
      }
    });
    // połysk dachu i cieniowanie krawędzi
    x.fillStyle = 'rgba(255,255,255,.55)';
    x.fillRect(0, Y(3.88), W, 2);
    const eg = x.createLinearGradient(0, 0, W, 0);
    eg.addColorStop(0, 'rgba(0,0,0,.10)'); eg.addColorStop(0.04, 'rgba(0,0,0,0)'); eg.addColorStop(0.96, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,.10)');
    x.fillStyle = eg;
    x.fillRect(0, 0, W, Y(1.3));
    /* tekstura dwustronna: górna połowa – strona prawa (i czoło/dach), dolna – strona lewa; napisy na obu czytelne (bez lustra) */
    const PAD = TEX_PAD, [c2, x2] = canvas(W, Hh * 2 + PAD), [ce2, xe2] = canvas(W, Hh * 2 + PAD);
    x2.drawImage(c, 0, 0); x2.drawImage(c, 0, Hh + PAD);
    x2.drawImage(c, 0, Hh - 1, W, 1, 0, Hh, W, PAD / 2); x2.drawImage(c, 0, 0, W, 1, 0, Hh + PAD / 2, W, PAD / 2); // pas zapasowy – bez szwu przy mipmapach
    xe2.drawImage(ce, 0, 0); xe2.drawImage(ce, 0, Hh + PAD);
    if (LVX) [0, 1].forEach(side => { x2.save(); x2.translate(0, side * (Hh + PAD)); paintDeco(x2, X, Y, sx, sy, L, nf, nr, nose, livery, Object.assign({ doors: lv.doors }, deco || {}), side); x2.restore(); });
    const mat = new T.MeshStandardMaterial({ map: texOf(c2), emissiveMap: texOf(ce2), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.32, metalness: 0.18, envMapIntensity: 0.9 });
    litMats.add(mat);
    mat.userData.doors = lv.doors;
    return (bodyMatCache[k] = mat);
  }
  const UNDER_MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.3 });
  const LIGHT_MAT = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const DOOR_MAT = new T.MeshBasicMaterial({ color: 0xffc94a, toneMapped: false, transparent: true, opacity: 0.95 });
  const HEADL_GEO = new T.BoxGeometry(0.1, 0.2, 0.34), HEADL_MAT = new T.MeshBasicMaterial({ color: 0xfffbe8, toneMapped: false }), TAILL_MAT = new T.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false });
  const unitCache = {};
  /* wagon rowerowy 120A (bez napędu, 24,5 m): łukowy dach, harmonijki przejść, zderzaki, dwa wózki; bez kabin i świateł czołowych */
  function coachModel(key, s, livery, number) {
    const L = s.len, a = -L / 2, b = L / 2, parts = [], doorP = [];
    [b - 3.45, a + 3.45].forEach(bx => {
      parts.push([BOX, '#2b3138', M(bx, 0.62, 0, 0, 0, 0, 2.9, 0.42, 2.1)]);
      parts.push([BOX, '#4a525c', M(bx, 0.84, 0, 0, 0, 0, 1.0, 0.26, 2.3)]);
      [-1.25, 1.25].forEach(o => [-0.72, 0.72].forEach(z => parts.push([CYL, '#30353b', M(bx + o, 0.46, z, Math.PI / 2, 0, 0, 0.46, 0.12, 0.46)])));
      [-1, 1].forEach(z => parts.push([CYL6, '#7a3b1e', M(bx, 0.95, z * 0.98, 0, 0, 0, 0.14, 0.35, 0.14)])); // sprężyny usprężynowania
    });
    parts.push([BOX, '#2a2f35', M(0, 1.0, 0, 0, 0, 0, L * 0.5, 0.45, 2.2)]); // zbiorniki i skrzynie pod pudłem
    parts.push([BOX, '#3a4048', M(0, 0.86, 0, 0, 0, 0, L - 1.2, 0.16, 2.5)]); // ostojnica
    parts.push([CYL, '#9ba2a9', M(0, ROOF - 0.02, 0, 0, 0, Math.PI / 2, 0.24, L - 0.5, WID / 2 - 0.04)]); // łukowy dach
    for (let k = -3; k <= 3; k++) parts.push([BOX, '#7d858d', M(k * 3.2, ROOF + 0.22, 0, 0, 0, 0, 0.7, 0.12, 0.5)]); // wywietrzniki
    [[b, 1], [a, -1]].forEach(([E, sg]) => {
      parts.push([BOX, '#1c2024', M(E + sg * 0.14, 2.45, 0, 0, 0, 0, 0.3, 2.7, 1.55)]); // harmonijka przejścia
      parts.push([BOX, '#30363d', M(E + sg * 0.04, 1.22, 0, 0, 0, 0, 0.12, 0.5, 2.6)]); // czołownica
      [-0.88, 0.88].forEach(z => { parts.push([CYL, '#2b3138', M(E + sg * 0.28, 1.15, z, 0, 0, Math.PI / 2, 0.11, 0.5, 0.11)]); parts.push([CYL, '#3a4048', M(E + sg * 0.55, 1.15, z, 0, 0, Math.PI / 2, 0.2, 0.06, 0.2)]); }); // zderzaki
      parts.push([BOX, '#2b3138', M(E + sg * 0.3, 1.15, 0, 0, 0, 0, 0.45, 0.22, 0.32)]); // sprzęg śrubowy
    });
    const mat = bodyMat(L, false, false, 'coach', livery || 'w120', { key: number || '', number: number || '' });
    mat.userData.doors.forEach(dx => [-1, 1].forEach(sd => {
      doorP.push([BOX, '#ffffff', M(dx, 2.15, sd * (WID / 2 + 0.03), 0, 0, 0, 1.35, 2.4, 0.04)]);
      doorP.push([BOX, '#ffffff', M(dx, 0.62, sd * (WID / 2 + 0.25), 0, 0, 0, 1.3, 0.05, 0.5)]);
    }));
    const car = { nums: [], number, cabF: null, cabR: null, L, geo: bodyGeo(L, false, false, 'coach'), mat, under: merge(parts), lights: merge([]), doors: merge(doorP) };
    return { key, s, cars: [car], J: 0.6, len: L };
  }
  function unitModel(key, livery, number) {
    const ck = key + '|' + (livery || '') + '|' + (number || '');
    if (unitCache[ck]) return unitCache[ck];
    const s = G.SERIES[key] || G.SERIES.GEN;
    if (s.coach) return (unitCache[ck] = coachModel(key, s, livery, number));
    const N = G.NOSE[s.nose] || G.NOSE.pesa;
    const nb = s.bodies, J = 0.6, L = (s.len - J * (nb - 1)) / nb;
    const cars = [];
    for (let i = 0; i < nb; i++) {
      const nf = i === 0, nr = i === nb - 1, a = -L / 2, b = L / 2;
      const parts = [], lights = [], doorP = [];
      const bog = [];
      if (s.art) {
        if (nf) bog.push(b - 2.6);
        if (nr) bog.push(a + 2.6); else bog.push(a - J / 2);
      } else bog.push(b - Math.max(2.4, L * 0.14), a + Math.max(2.4, L * 0.14));
      bog.forEach(bx => {
        parts.push([BOX, '#2b3138', M(bx, 0.62, 0, 0, 0, 0, 2.7, 0.42, 2.1)]);
        parts.push([BOX, '#4a525c', M(bx, 0.82, 0, 0, 0, 0, 1.2, 0.3, 2.3)]);
        [-0.85, 0.85].forEach(o => [-0.72, 0.72].forEach(z => parts.push([CYL, '#30353b', M(bx + o, 0.44, z, Math.PI / 2, 0, 0, 0.44, 0.12, 0.44)])));
      });
      // podwozie / skrzynie pod pudłem
      parts.push([BOX, '#2a2f35', M(0, 1.02, 0, 0, 0, 0, L * 0.42, 0.5, 2.2)]);
      if (!nr) parts.push([BOX, '#30363d', M(a - J / 2, 2.45, 0, 0, 0, 0, J + 0.3, 2.75, 2.35)]);
      const pant = s.pantograph && i === (nb > 1 ? 1 : 0);
      if (!pant) parts.push([BOX, '#c3c9d0', M(0, ROOF + 0.12, 0, 0, 0, 0, Math.min(4.2, L * 0.3), 0.36, 1.8)]);
      if (s.diesel && (nf || nr)) {
        const ex = nf ? b - dAtN(N, 3.9) - 2.6 : a + dAtN(N, 3.9) + 2.6;
        parts.push([BOX, '#8d959e', M(ex, ROOF + 0.1, 0, 0, 0, 0, 1.6, 0.3, 1.4)]);
        parts.push([CYL, '#3d444c', M(ex, ROOF + 0.45, 0.35, 0, 0, 0, 0.16, 0.6, 0.16)]);
      }
      if (pant) {
        parts.push([BOX, '#9aa4ae', M(0, ROOF + 0.1, 0, 0, 0, 0, 2.8, 0.22, 1.6)]);
        [-0.5, 0.5].forEach(z => {
          parts.push([BOX, '#3b4450', M(-0.35, ROOF + 0.55, z, 0, 0, 0.62, 1.6, 0.07, 0.07)]);
          parts.push([BOX, '#3b4450', M(-0.2, ROOF + 1.12, z, 0, 0, -0.75, 1.3, 0.07, 0.07)]);
        });
        parts.push([BOX, '#262b31', M(-0.62, ROOF + 1.42, 0, 0, 0, 0, 0.12, 0.08, 1.9)]);
        [-0.9, 0.9].forEach(z => parts.push([CYL6, '#c9cfd6', M(0.9, ROOF + 0.3, z, 0, 0, 0, 0.09, 0.35, 0.09)]));
      }
      // sprzęg czołowy
      if (nf) parts.push([BOX, '#2b3138', M(b + 0.15, 1.15, 0, 0, 0, 0, 0.5, 0.3, 0.5)]);
      if (nr) parts.push([BOX, '#2b3138', M(a - 0.15, 1.15, 0, 0, 0, 0, 0.5, 0.3, 0.5)]);
      // światła czołowe / końcowe
      const dl = dAtN(N, N.hl), dt = dAtN(N, Math.min(3.85, N.ws[1] + 0.12));
      if (nf) { [-0.85, 0.85].forEach(z => lights.push([BOX, '#fffbe8', M(b - dl + 0.04, N.hl, z, 0, 0, 0, 0.12, 0.18, 0.34)])); lights.push([BOX, '#fffbe8', M(b - dt + 0.04, Math.min(3.85, N.ws[1] + 0.12), 0, 0, 0, 0, 0.1, 0.12, 0.42)]); }
      if (nr) [-0.85, 0.85].forEach(z => lights.push([BOX, '#ff2a2a', M(a + dl - 0.04, N.hl, z, 0, 0, 0, 0.12, 0.16, 0.28)]));
      // „otwarte drzwi” – podświetlone krawędzie przy postoju
      const lvy = livery || s.livery, paint = !!LIVS[lvy], mat = bodyMat(L, nf, nr, s.nose, lvy, { key: paint && (nf || nr) && number ? number : '', number: paint && (nf || nr) ? number : '' });
      mat.userData.doors.forEach(dx => [-1, 1].forEach(sd => {
        doorP.push([BOX, '#ffffff', M(dx, 2.1, sd * (WID / 2 + 0.03), 0, 0, 0, 1.45, 2.3, 0.04)]);
        doorP.push([BOX, '#ffffff', M(dx, 0.62, sd * (WID / 2 + 0.25), 0, 0, 0, 1.4, 0.05, 0.5)]);
      }));
      const ht = Math.min(3.85, N.ws[1] + 0.12);
      const cabF = nf ? { xl: b - dl + 0.05, xt: b - dt + 0.05, hl: N.hl, ht, dir: 1 } : null, cabR = nr ? { xl: a + dl - 0.05, xt: a + dt - 0.05, hl: N.hl, ht, dir: -1 } : null;
      // numer jednostki na czole – pod szybą
      const ny = N.ws[0] - 0.28, nd = dAtN(N, ny) - 0.03, nums = [];
      if (number && nf) nums.push({ x: b - nd, y: ny, dir: 1 });
      if (number && nr) nums.push({ x: a + nd, y: ny, dir: -1 });
      cars.push({ nums, number, cabF, cabR, L, geo: bodyGeo(L, nf, nr, s.nose), mat, under: merge(parts), lights: merge(lights), doors: doorP.length ? merge(doorP) : null });
    }
    return (unitCache[ck] = { key, s, cars, J, len: s.len });
  }
  function dAtN(N, h) { return G._dAt(N, h); }
  /** wiele jednostek (zestawienie) -> lista wagonów z przesunięciem od czoła (m) */
  /* ---------- prawdziwe pojazdy: wycięte zdjęcia (bez tła) jako „wycinanki” stojące na torze ---------- */
  const PHC = {};
  function photoTex(url) {
    if (PHC[url]) return PHC[url];
    const o = (PHC[url] = { tex: null, aspect: 2.6, noseRight: false, ready: false, cbs: [] });
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight;
      o.aspect = w / Math.max(1, h);
      try {
        const [, m] = canvas(w, h);
        m.drawImage(img, 0, 0);
        const a = m.getImageData(0, 0, w, h).data;
        // nos pojazdu = wyższy koniec sylwetki (ujęcie 3/4 – czoło bliżej obiektywu)
        const colH = x0 => { let top = h, bot = -1; const x1 = Math.min(w, x0 + Math.max(2, Math.round(w * 0.06))); for (let x = x0; x < x1; x++) for (let y = 0; y < h; y++) if (a[(y * w + x) * 4 + 3] > 128) { if (y < top) top = y; if (y > bot) bot = y; } return bot - top; };
        let xl = 0, xr = w - 1;
        const opaque = x => { for (let y = 0; y < h; y++) if (a[(y * w + x) * 4 + 3] > 128) return true; return false; };
        while (xl < w - 1 && !opaque(xl)) xl++;
        while (xr > 0 && !opaque(xr)) xr--;
        o.noseRight = colH(Math.max(0, xr - Math.round(w * 0.06))) > colH(xl);
        /* linia kół (dół sylwetki) i dachu przy obu końcach – do „wyprostowania” ujęcia 3/4 w widok z boku stojący na szynach */
        const band = (x0, x1) => { let top = h, bot = -1; for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) { let t = -1, b = -1; for (let y = 0; y < h; y++) if (a[(y * w + x) * 4 + 3] > 128) { if (t < 0) t = y; b = y; } if (t >= 0) { top = Math.min(top, t); bot = Math.max(bot, b); } } return { top: 1 - top / h, bot: 1 - (bot + 1) / h }; };
        const sw = xr - xl, d0 = Math.round(sw * 0.02), d1 = Math.round(sw * 0.09);
        o.ul = xl / w; o.ur = (xr + 1) / w;
        o.L = band(xl + d0, xl + d1); o.R = band(xr - d1, xr - d0);
      } catch (e) { }
      const t = new T.Texture(img);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      o.tex = t;
      o.ready = true;
      o.cbs.splice(0).forEach(fn => fn(o));
    };
    img.src = url;
    return o;
  }
  /* płaszczyzna wzdłuż toru: x –0.5…0.5 (koniec→czoło), y 0…1 (główka szyny → dach); mapowanie UV prostuje perspektywę zdjęcia */
  function photoGeo(o, mirror) {
    const key = mirror ? 'gm' : 'g';
    if (o[key]) return o[key];
    const geo = new T.PlaneGeometry(1, 1, 12, 1).translate(0, 0.5, 0);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const L = o.L || { top: 1, bot: 0 }, Rr = o.R || { top: 1, bot: 0 }, ul = o.ul || 0, ur = o.ur == null ? 1 : o.ur;
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getX(i) + 0.5; // 0 = lewy brzeg płaszczyzny (patrząc od kamery), 1 = prawy
      const pf = mirror ? 1 - t : t; // pozycja na zdjęciu (0 = lewy brzeg sylwetki)
      const top = pos.getY(i) > 0.5;
      const v = top ? L.top + (Rr.top - L.top) * pf : L.bot + (Rr.bot - L.bot) * pf;
      uv.setXY(i, ul + (ur - ul) * pf, v);
    }
    uv.needsUpdate = true;
    return (o[key] = geo);
  }
  function consist(series) {
    const units = G.parse(series);
    const cars = [];
    let off = 0;
    units.forEach((u, ui) => {
      const m = unitModel(u.key, G.liveryOf ? G.liveryOf(u.key, u.number) : '', u.number);
      m.cars.forEach((c, i) => {
        cars.push({ c, off: off + c.L / 2 + BEV, unit: ui, number: u.number, first: i === 0, last: i === m.cars.length - 1 });
        off += c.L + 2 * BEV + (i < m.cars.length - 1 ? m.J - 2 * BEV : 0);
      });
      off += 0.8; // jednostki połączone sprzęg w sprzęg
    });
    return { cars, len: off - 0.8, units };
  }
  const NUM_GEO = new T.PlaneGeometry(1.5, 0.28), numMats = {};
  function numMat(num) {
    if (numMats[num]) return numMats[num];
    const [c, m] = canvas(384, 72);
    m.font = `700 50px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'middle';
    m.lineWidth = 6; m.strokeStyle = 'rgba(20,24,28,.55)'; m.strokeText(num.replace(/^(SA|EN)(\d)/, '$1 $2'), 192, 38, 370);
    m.fillStyle = '#ffffff'; m.fillText(num.replace(/^(SA|EN)(\d)/, '$1 $2'), 192, 38, 370);
    return (numMats[num] = new T.MeshBasicMaterial({ map: texOf(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  function buildCar(car, tag) {
    const g = new T.Group();
    const body = new T.Mesh(car.c.geo, car.c.mat);
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData = tag;
    const under = new T.Mesh(car.c.under, UNDER_MAT);
    under.castShadow = true;
    under.userData = tag;
    g.add(body, under, new T.Mesh(car.c.lights, LIGHT_MAT));
    (car.c.nums || []).forEach(n => {
      const m = new T.Mesh(NUM_GEO, numMat(car.c.number));
      m.position.set(n.x, n.y, 0);
      m.rotation.y = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(m);
    });
    if (car.c.doors) {
      const d = new T.Mesh(car.c.doors, DOOR_MAT);
      d.visible = false;
      g.add(d);
      g.userData.doors = d;
    }
    g.userData.pick = body;
    return g;
  }

  /* ---------------- tory ---------------- */
  /** pas wstęgowy wzdłuż polilinii: profile = [[dx,dy],...] (przekrój), zamknięty dół nie */
  function ribbon(pts, prof) {
    const P = [], n = pts.length;
    const nx = [], nz = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[2] - a[2];
      const L = Math.hypot(dx, dz) || 1;
      nx.push(-dz / L); nz.push(dx / L);
    }
    for (let i = 0; i < n - 1; i++) {
      for (let k = 0; k < prof.length - 1; k++) {
        const q = (j, pk) => { const p = pts[j], o = prof[pk]; return [p[0] + nx[j] * o[0], p[1] + o[1], p[2] + nz[j] * o[0]]; };
        const A = q(i, k), B = q(i, k + 1), C = q(i + 1, k + 1), D = q(i + 1, k);
        P.push(...A, ...B, ...C, ...A, ...C, ...D);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    return g;
  }
  function polyline(x0, z0, x1, z1, step, yfn) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / step)), out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t);
      out.push([x, yfn(x, z), z]);
    }
    return out;
  }
  function offsetLine(x0, z0, x1, z1, o) {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
    return [x0 - (dz / L) * o, z0 + (dx / L) * o, x1 - (dz / L) * o, z1 + (dx / L) * o];
  }
  /** buduje tory: lines=[{x0,z0,x1,z1,double}] w jednostkach sceny; s = skala (1 = mapa, m->j) */
  function buildTracks(lines, yfn, sc, opts) {
    const balParts = [], railParts = [], sleepers = [];
    const g2 = (1.435 / 2) * sc, rw = 0.075 * sc, rh = 0.16 * sc * (opts.railH || 1);
    const bt = opts.balTop * sc, bb = opts.balBot * sc, bh = opts.balH * sc;
    lines.forEach(l => {
      const ctr = polyline(l.x0, l.z0, l.x1, l.z1, opts.step, (x, z) => yfn(x, z) - rh - 0.06 * sc - bh);
      const w = l.double ? opts.trackSep * sc / 2 : 0;
      balParts.push(ribbon(ctr, [[-(bb + w), -bh * 1.5], [-(bt + w), bh], [bt + w, bh], [bb + w, -bh * 1.5]]));
      (l.double ? [-w, w] : [0]).forEach(o => {
        const [a0, b0, a1, b1] = offsetLine(l.x0, l.z0, l.x1, l.z1, o);
        const pl = polyline(a0, b0, a1, b1, opts.step, yfn);
        [-g2, g2].forEach(r => railParts.push(ribbon(pl, [[r - rw, -rh], [r - rw, 0], [r + rw, 0], [r + rw, -rh]])));
        const L = Math.hypot(a1 - a0, b1 - b0), n = Math.floor(L / (opts.sleeper * sc));
        const ang = Math.atan2(-(b1 - b0), a1 - a0);
        for (let i = 0; i <= n; i++) {
          const t = n ? i / n : 0, x = lerp(a0, a1, t), z = lerp(b0, b1, t);
          sleepers.push([x, yfn(x, z) - rh - 0.06 * sc, z, ang]);
        }
      });
    });
    const grp = new T.Group();
    const bal = new T.Mesh(mergeSimple(balParts), new T.MeshStandardMaterial({ color: opts.balColor || 0x8a8174, roughness: 1, flatShading: true }));
    bal.receiveShadow = true;
    const rails = new T.Mesh(mergeSimple(railParts), new T.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.35, metalness: 0.85 }));
    const sl = new T.InstancedMesh(BOX, new T.MeshStandardMaterial({ color: 0x5b4c3e, roughness: 0.95 }), sleepers.length);
    sleepers.forEach(([x, y, z, a], i) => sl.setMatrixAt(i, M(x, y, z, 0, a, 0, 0.26 * sc, 0.12 * sc, 2.5 * sc)));
    sl.receiveShadow = true;
    grp.add(bal, rails, sl);
    return grp;
  }
  function mergeSimple(list) {
    let n = 0;
    list.forEach(g => (n += g.attributes.position.count));
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
    let o = 0;
    list.forEach(g => {
      P.set(g.attributes.position.array, o * 3);
      N.set(g.attributes.normal.array, o * 3);
      o += g.attributes.position.count;
      g.dispose();
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    return g;
  }

  /* ---------------- niebo i oświetlenie ---------------- */
  const SKY_VS = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w * 0.99999; }';
  const SKY_FS = `uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; uniform vec3 sunDir; uniform vec3 sunCol; uniform float night; uniform float cloud; varying vec3 vDir;
    float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
    void main(){ vec3 d = normalize(vDir); float h = d.y;
      vec3 c = mix(hor, top, pow(clamp(h,0.0,1.0), 0.55));
      c = mix(c, gnd, smoothstep(0.0, -0.12, h));
      float s = max(dot(d, normalize(sunDir)), 0.0);
      c += sunCol * (pow(s, 900.0) * 6.0 + pow(s, 10.0) * 0.22 + pow(s,3.0)*0.08) * (1.0 - 0.9*cloud);
      if (cloud > 0.01) { float lum = dot(c, vec3(0.3,0.55,0.15)); vec3 q = d / max(h, 0.06); float n = h3(floor(q*2.2)) * 0.5 + h3(floor(q*5.3)) * 0.3 + h3(floor(q*11.0)) * 0.2;
        float cov = smoothstep(1.0 - cloud, 1.15 - cloud * 0.6, n) * smoothstep(-0.02, 0.12, h); vec3 cc = mix(vec3(lum * 1.05), vec3(lum * 0.72), cloud);
        c = mix(c, cc, clamp(cloud * 0.55 + cov * 0.6, 0.0, 0.97)); }
      if (night > 0.01) { vec3 q = floor(d * 380.0); float r = h3(q); c += vec3(0.85,0.9,1.0) * step(0.9972, r) * night * smoothstep(0.03, 0.35, h) * (0.4 + 0.6*h3(q+1.7)); }
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  function makeSky() {
    const u = { top: { value: new T.Color() }, hor: { value: new T.Color() }, gnd: { value: new T.Color() }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color() }, night: { value: 0 }, cloud: { value: 0 } };
    const mat = new T.ShaderMaterial({ uniforms: u, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false, fog: false });
    const m = new T.Mesh(new T.SphereGeometry(1000, 32, 16), mat);
    m.renderOrder = -10;
    m.frustumCulled = false;
    return m;
  }
  const C = (h) => new T.Color(h);
  const SKYS = {
    day: { top: C('#3c7dc4'), hor: C('#d7e8f4'), gnd: C('#9fb3c3'), sun: C('#fff1dc'), hemiS: C('#d6e8ff'), hemiG: C('#7d8a5c') },
    dusk: { top: C('#334f86'), hor: C('#f2a15e'), gnd: C('#6f6372'), sun: C('#ffad6a'), hemiS: C('#8fa0c8'), hemiG: C('#5a4a40') },
    night: { top: C('#040811'), hor: C('#1a2944'), gnd: C('#0a0f18'), sun: C('#8fa6e8'), hemiS: C('#3a4f86'), hemiG: C('#141a26') }
  };
  /* agO: wschód/zachód i wysokość słońca wg daty (Gdynia, 54,5°N 18,5°E; czas polski z DST) – w grudniu ciemno już ok. 15:30, latem jasno do ok. 21 */
  function sunDay() {
    let t = Date.now();
    try { if (typeof MECH !== 'undefined' && MECH.clock && !MECH.clock.live && MECH.clock.t) t = MECH.clock.t; } catch (e) { }
    const d = new Date(t), y = d.getFullYear(), key = y * 1000 + d.getMonth() * 40 + d.getDate();
    if (sunDay.k === key) return sunDay.v;
    const N = Math.round((new Date(y, d.getMonth(), d.getDate()) - new Date(y, 0, 1)) / 864e5) + 1;
    const rd = Math.PI / 180, fi = 54.52 * rd, dec = -23.44 * rd * Math.cos(2 * Math.PI * (N + 10) / 365);
    const H0 = Math.acos(clamp((Math.sin(-0.833 * rd) - Math.sin(fi) * Math.sin(dec)) / (Math.cos(fi) * Math.cos(dec)), -1, 1)) / rd; // z refrakcją (górny brzeg tarczy)
    const B = 2 * Math.PI * (N - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const lastSun = m => { const e = new Date(y, m + 1, 0); return e.getDate() - e.getDay(); }, mo = d.getMonth(), dd = d.getDate();
    const dst = (mo > 2 && mo < 9) || (mo === 2 && dd >= lastSun(2)) || (mo === 9 && dd < lastSun(9)) ? 60 : 0; // czas letni wg reguły UE (niezależnie od strefy przeglądarki)
    const noon = 720 - (18.55 - 15) * 4 - eot + dst, half = H0 * 4;
    const azR = Math.acos(clamp(Math.sin(dec) / Math.cos(fi), -1, 1)) / rd; // azymut wschodu od północy
    sunDay.k = key; sunDay.v = { rise: noon - half, set: noon + half, peak: 90 - 54.52 + dec / rd, azR };
    return sunDay.v;
  }
  function skyState(min) {
    const SD = sunDay(), rise = SD.rise, set = SD.set;
    let elev, az;
    const df = (min - rise) / (set - rise);
    if (df >= 0 && df <= 1) {
      elev = SD.peak * Math.sin(Math.PI * df);
      az = SD.azR + df * (360 - 2 * SD.azR);
    } else {
      const dm = df > 1 ? min - set : min < rise ? rise - min : 1e9;
      const dd = Math.min(dm < 0 ? dm + 1440 : dm, (min - set + 1440) % 1440, (rise - min + 1440) % 1440);
      elev = -Math.min(35, dd / 4);
      az = df > 1 ? 250 + dd / 20 : 110 - dd / 20;
    }
    const night = sstep(3, -9, elev), dusk = clamp(1 - Math.abs(elev - 1) / 9, 0, 1);
    const mix = k => { const c = SKYS.day[k].clone().lerp(SKYS.dusk[k], dusk * (1 - night)); return c.lerp(SKYS.night[k], night); };
    const r = (a) => (a * Math.PI) / 180;
    const e = Math.max(elev, 0) ;
    let dir = new T.Vector3(Math.sin(r(az)) * Math.cos(r(e)), Math.sin(r(e)) + 0.02, -Math.cos(r(az)) * Math.cos(r(e)));
    const moon = new T.Vector3(Math.sin(r(200)) * 0.75, 0.6, -Math.cos(r(200)) * 0.75).normalize();
    return { elev, night, dusk, sunDir: dir.normalize(), lightDir: night > 0.6 ? moon : dir, top: mix('top'), hor: mix('hor'), gnd: mix('gnd'), sun: mix('sun'), hemiS: mix('hemiS'), hemiG: mix('hemiG') };
  }

  /* ---------------- morze ---------------- */
  function seaMaterial(uTime) {
    const m = new T.MeshStandardMaterial({ color: 0x2c6d92, roughness: 0.16, metalness: 0.0, transparent: true, opacity: 0.8, envMapIntensity: 1.0 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix*vec4(transformed,1.0)).xyz;');
      sh.fragmentShader = 'uniform float uTime; varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 p = vWP.xz; float t = uTime; vec2 g = vec2(0.0);
          vec2 d1 = normalize(vec2(1.0,0.35)), d2 = normalize(vec2(-0.4,1.0)), d3 = normalize(vec2(0.8,-0.7)), d4 = normalize(vec2(-1.0,-0.2));
          g += d1 * cos(dot(d1,p)*0.55 + t*1.3) * 0.55*0.06;
          g += d2 * cos(dot(d2,p)*0.9 + t*1.7) * 0.9*0.035;
          g += d3 * cos(dot(d3,p)*1.7 + t*2.3) * 1.7*0.015;
          g += d4 * cos(dot(d4,p)*3.1 + t*3.1) * 3.1*0.006;
          float fade = 1.0 / (1.0 + length(cameraPosition - vWP) * 0.006);
          g *= fade;
          vec3 nw = normalize(vec3(-g.x, 1.0, -g.y));
          normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }`);
    };
    return m;
  }

  /* ======================================================================
     MOUNT
     ====================================================================== */
  GFX3D.mount = function (container, opts) {
    opts = opts || {};
    const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = T.SRGBColorSpace;
    const cv = renderer.domElement;
    cv.tabIndex = 0;
    cv.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:none;cursor:grab';
    cv.setAttribute('aria-label', 'Widok 3D – lewy przycisk: obrót, prawy: przesuwanie, kółko: przybliżenie');
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.appendChild(cv);
    const camera = new T.PerspectiveCamera(42, 1, 0.5, 6000);
    const uTime = { value: 0 };
    const pmrem = new T.PMREMGenerator(renderer);

    // ------ środowiska (mapa / zaplecze) ------
    function makeEnv(scene) {
      const sky = makeSky();
      scene.add(sky);
      const sun = new T.DirectionalLight(0xffffff, 2.5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.04;
      scene.add(sun, sun.target);
      const hemi = new T.HemisphereLight(0xffffff, 0x445533, 0.9);
      scene.add(hemi);
      scene.fog = new T.Fog(0xcfe3f2, 300, 1600);
      return { scene, sky, sun, hemi, glows: [], lamps: [], night: [] };
    }
    const envScene = new T.Scene();
    const envSky = makeSky();
    envScene.add(envSky);

    /* ====================== SCENA MAPY ====================== */
    const map = makeEnv(new T.Scene());
    const SZ = window.SEASON3D || null, szP = (m, k) => (SZ ? SZ.patch(m, k) : m); // agQ: pory roku (agQ.js)
    const W2 = (x, y) => [x - 500, y - 400]; // mapa -> świat (x,z)
    const M2 = (x, z) => [x + 500, z + 400];
    const tyW = (x, z) => trackY(x + 500, z + 400);
    (function buildTerrain() {
      const BB = NET.bbox || [0, 0, 1000, 800];
      const X0 = Math.min(-420, Math.floor(BB[0] - 260)), X1 = Math.max(1420, Math.ceil(BB[2] + 260)), Y0 = -320, Y1 = Math.max(1160, Math.ceil(BB[3] + 260));
      const st = Math.max(6, Math.ceil(Math.sqrt(((X1 - X0) * (Y1 - Y0)) / 200000)));
      const nx = Math.round((X1 - X0) / st) + 1, ny = Math.round((Y1 - Y0) / st) + 1;
      const P = new Float32Array(nx * ny * 3), Cc = new Float32Array(nx * ny * 3);
      const col = new T.Color(), c2 = new T.Color();
      const cSand = C('#e0cc95'), cSandW = C('#b9a777'), cDeep = C('#173f58'), cGrass = C('#79a84a'), cGrass2 = C('#5f9140'), cField = C('#cdbb62'), cField2 = C('#9fbd55'), cForest = C('#3d6b35'), cCity = C('#b9b09c'), cHill = C('#6f8f45');
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = X0 + i * st, y = Y0 + j * st, k = (j * nx + i) * 3;
        const d = landD(x, y), td = d > 0 ? trackD(x, y) : 99, sd = d > 0 ? stationD(x, y) : 99;
        const h = H(x, y, d, td, sd);
        P[k] = x - 500; P[k + 1] = h; P[k + 2] = y - 400;
        if (d < 0) col.copy(cSandW).lerp(cDeep, sstep(0, 22, -d));
        else if (d < 2.5) col.copy(cSand);
        else {
          const f = fbm(x * 0.035 + 11, y * 0.035 + 7), fo = fbm(x * 0.018 - 3, y * 0.018 + 9);
          col.copy(cGrass).lerp(cGrass2, 0.5 + 0.5 * vnoise(x * 0.09, y * 0.09));
          if (f > 0.22) col.lerp(f > 0.4 ? cField : cField2, 0.85);
          const forest = fo + 0.35 * sstep(378.2, 180.9, x) * sstep(420, 640, y) + 0.3 * Math.exp(-(((x - 321.0) / 38.2) ** 2 + ((y - 520) / 110) ** 2));
          if (forest > 0.28) col.lerp(cForest, sstep(0.28, 0.4, forest));
          if (h > 4) col.lerp(cHill, 0.2);
          const cd = cityD(x, y);
          if (cd < 34) col.lerp(cCity, (1 - sstep(14, 34, cd)) * (1 - sstep(8, 22, td)) * 0.8);
          if (d < 5) col.lerp(cSand, 1 - sstep(2.5, 5, d));
        }
        c2.copy(col).multiplyScalar(0.96 + 0.08 * hash(i, j));
        Cc[k] = c2.r; Cc[k + 1] = c2.g; Cc[k + 2] = c2.b;
      }
      const idx = new (nx * ny > 65535 ? Uint32Array : Uint16Array)((nx - 1) * (ny - 1) * 6);
      let o = 0;
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        if ((i + j) % 2) { idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d; }
        else { idx[o++] = a; idx[o++] = c; idx[o++] = d; idx[o++] = a; idx[o++] = d; idx[o++] = b; }
      }
      // wersja „low-poly”: każdy trójkąt ma własny, uśredniony kolor
      // dwie siatki: ląd (przyjmuje cienie) i dno morza (bez cieni)
      const bufs = [[[], []], [[], []]];
      for (let t = 0; t < idx.length; t += 3) {
        let r = 0, gg = 0, bb = 0, top = -99;
        for (let q = 0; q < 3; q++) { const v = idx[t + q] * 3; r += Cc[v]; gg += Cc[v + 1]; bb += Cc[v + 2]; top = Math.max(top, P[v + 1]); }
        const [bp, bc] = bufs[top > -0.6 ? 0 : 1];
        for (let q = 0; q < 3; q++) {
          const v = idx[t + q] * 3;
          bp.push(P[v], P[v + 1], P[v + 2]);
          bc.push(r / 3, gg / 3, bb / 3);
        }
      }
      const tmat = szP(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 }), 'ground');
      bufs.forEach(([bp, bc], i) => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(bp, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(bc, 3));
        g.computeVertexNormals();
        const m = new T.Mesh(g, tmat);
        m.receiveShadow = i === 0;
        map.scene.add(m);
      });
      const sea = new T.Mesh(new T.PlaneGeometry(40000, 40000), SZ ? SZ.seaMat(seaMaterial(uTime)) : seaMaterial(uTime));
      sea.rotation.x = -Math.PI / 2;
      sea.position.y = 0.02;
      map.scene.add(sea);
      const floor = new T.Mesh(new T.PlaneGeometry(40000, 40000), new T.MeshStandardMaterial({ color: cDeep, roughness: 0.95 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -6.02;
      map.scene.add(floor);
    })();

    const lineLblQ = [];
    // tory mapy
    (function () {
      const lines = NET.edges.map(([a, b, l]) => {
        const A = NET.byId[a], B = NET.byId[b];
        const [x0, z0] = W2(A.x, A.y), [x1, z1] = W2(B.x, B.y);
        return { x0, z0, x1, z1, double: !!DOUBLE[l] };
      });
      map.scene.add(buildTracks(lines, tyW, TS, MAPTRK));
      // kolorowe pasy tras (jak trasa w nawigacji) – widoczne z daleka, pod torami z bliska
      const byLine = {};
      NET.edges.forEach(([a, b, l]) => { const ln = NET.lines[l]; if (!ln || l === 'BOCZ') return; const A = NET.byId[a], B = NET.byId[b]; const [x0, z0] = W2(A.x, A.y), [x1, z1] = W2(B.x, B.y);
        const w = (DOUBLE[l] ? 2.5 : 1.75) * (l === 'BK' ? 1.2 : 1), pl = polyline(x0, z0, x1, z1, 4, (x, z) => tyW(x, z) - 0.42); // pod podsypką: z bliska tory na wierzchu, z daleka kolorowa trasa
        (byLine[l] = byLine[l] || { parts: [], segs: [] }).parts.push(ribbon(pl, [[-w, 0], [w, 0]])); byLine[l].segs.push([x0, z0, x1, z1]); });
      for (const [l, o] of Object.entries(byLine)) {
        const m = new T.Mesh(mergeSimple(o.parts), new T.MeshBasicMaterial({ color: NET.lines[l].color, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, fog: true }));
        m.renderOrder = 2; map.scene.add(m);
        // podpis linii w środku najdłuższego odcinka trasy
        const sg = o.segs.slice().sort((p, q) => Math.hypot(q[2] - q[0], q[3] - q[1]) - Math.hypot(p[2] - p[0], p[3] - p[1]))[Math.min(1, o.segs.length - 1)] || o.segs[0];
        const cx = (sg[0] + sg[2]) / 2, cz = (sg[1] + sg[3]) / 2; const nm = NET.lines[l].short || NET.lines[l].name;
        lineLblQ.push([map.scene, nm, new T.Vector3(cx, tyW(cx, cz) + 2, cz), l === 'BK' ? 2.6 : 1.5, { size: l === 'BK' ? 13 : 11, bold: true, bg: NET.lines[l].color, fg: '#fff' }, { line: l }]);
      }
      // sieć trakcyjna na liniach zelektryfikowanych (SKM, PKM, odstawcze)
      const poles = [], arms = [], wires = [];
      NET.edges.forEach(([a, b, l]) => {
        if (!(NET.lines[l] || {}).electrified) return;
        const A = NET.byId[a], B = NET.byId[b];
        const [x0, z0] = W2(A.x, A.y), [x1, z1] = W2(B.x, B.y);
        const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux;
        const dbl = !!DOUBLE[l], half = dbl ? (4.6 * TS) / 2 : 0, po = half + 0.8;
        const n = Math.max(1, Math.round(L / 9)), tracks = dbl ? [-half, half] : [0];
        const armLen = po - half + 0.25, aAng = Math.atan2(-nz, nx);
        let prev = null;
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = tyW(x, z);
          (dbl ? [-1, 1] : [1]).forEach(sd => {
            poles.push(M(x + nx * po * sd, y + 0.7, z + nz * po * sd, 0, 0, 0, 0.04, 1.7, 0.04));
            const ao = (po - armLen / 2) * sd;
            arms.push(M(x + nx * ao, y + 1.42, z + nz * ao, 0, aAng, 0, armLen, 0.035, 0.035));
          });
          const cur = tracks.map(o => [x + nx * o, y + 1.3, z + nz * o]);
          if (prev) cur.forEach((p, j) => wires.push(...prev[j], ...p));
          prev = cur;
        }
      });
      const pm = new T.InstancedMesh(CYL6, new T.MeshStandardMaterial({ color: 0x7d858e, roughness: 0.6, metalness: 0.4 }), poles.length);
      poles.forEach((m, i) => pm.setMatrixAt(i, m));
      pm.castShadow = true;
      const am = new T.InstancedMesh(BOX, new T.MeshStandardMaterial({ color: 0x6b737c, roughness: 0.6, metalness: 0.4 }), arms.length);
      arms.forEach((m, i) => am.setMatrixAt(i, m));
      const wg = new T.BufferGeometry();
      wg.setAttribute('position', new T.Float32BufferAttribute(wires, 3));
      const wl = new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x2b2f33, transparent: true, opacity: 0.55 }));
      map.scene.add(pm, am, wl);
    })();

    // stacje, zabudowa, drzewa
    const stationInfo = {};
    const staticParts = [], winParts = [];
    const labels = []; // {sprite, w, h, pri, kind, obj}
    lineLblQ.forEach(q => addLabel(...q));
    const lampsMap = [], boards = [];
    function stationDir(s) {
      let dx = 0, dz = 0;
      NET.adj[s.id].forEach(([v]) => {
        const o = NET.byId[v];
        let ex = o.x - s.x, ez = o.y - s.y;
        const L = Math.hypot(ex, ez) || 1;
        ex /= L; ez /= L;
        if (ex * dx + ez * dz < 0) (ex = -ex), (ez = -ez);
        dx += ex; dz += ez;
      });
      const L = Math.hypot(dx, dz) || 1;
      return [dx / L, dz / L];
    }
    function addLabel(scene, text, pos, pri, style, obj) {
      const lt = labelTex(Object.assign({ text }, style));
      const sp = new T.Sprite(new T.SpriteMaterial({ map: lt.tex, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
      sp.center.set(0.5, 0);
      sp.position.copy(pos);
      sp.renderOrder = 20 + pri;
      scene.add(sp);
      const L = { sprite: sp, w: lt.w, h: lt.h, pri, obj, scene, text };
      labels.push(L);
      return L;
    }
    NET.stations.forEach(s => {
      if (s.kind === 'node') { const [x, z] = W2(s.x, s.y); stationInfo[s.id] = { x, y: tyW(x, z), z, ang: 0, nX: 0, nZ: 1 }; return; }
      const [x, z] = W2(s.x, s.y), y = tyW(x, z);
      const [dx, dz] = stationDir(s);
      const ang = Math.atan2(-dz, dx);
      const dbl = NET.adj[s.id].some(([, , e]) => DOUBLE[e[2]]);
      const side = (landD(s.x - dz * 8, s.y + dx * 8, true) > landD(s.x + dz * 8, s.y - dx * 8, true)) ? 1 : -1; // strona lądu
      const nX = -dz * side, nZ = dx * side; // normalna w stronę lądu
      const off = (dbl ? 0.506 : 0) + 0.38 + 0.5 + 0.1; // krawędź peronu z zapasem – pudło pociągu nie wchodzi w peron
      const major = s.kind === 'major', depot = s.kind === 'depot';
      const pl = major ? 22 : 15;
      const px = x + nX * off, pz = z + nZ * off;
      stationInfo[s.id] = { x, y, z, ang, nX, nZ };
      if (!depot || s.id === 'cis') {
        /* peron w dwóch połówkach – każda równoległa do swojego odcinka toru (stacja na łuku: tor się załamuje przy stacji) */
        const dirs = NET.adj[s.id].map(([nid]) => NET.byId[nid]).filter(Boolean).map(B => { const [bx, bz] = W2(B.x, B.y); const L = Math.hypot(bx - x, bz - z) || 1; return [(bx - x) / L, (bz - z) / L]; });
        let nbs;
        if (dirs.length >= 2) { // tor przelotowy: para odcinków najbardziej przeciwnych (węzły mają więcej sąsiadów)
          let bp = null, bd = 2;
          for (let a = 0; a < dirs.length; a++) for (let c = a + 1; c < dirs.length; c++) { const dd = dirs[a][0] * dirs[c][0] + dirs[a][1] * dirs[c][1]; if (dd < bd) { bd = dd; bp = [dirs[a], dirs[c]]; } }
          nbs = bd < -0.3 ? bp : [[dx, dz], [-dx, -dz]];
        } else nbs = dirs.length ? [dirs[0]] : [[dx, dz], [-dx, -dz]]; // stacja końcowa: peron tylko wzdłuż toru
        const halfL = nbs.length === 1 ? pl : pl / 2;
        nbs.forEach(([ux, uz]) => {
          const a2 = Math.atan2(-uz, ux);
          [1, dbl ? -1 : 0].forEach(sd => {
            if (!sd) return;
            let qx = -uz, qz = ux; if (qx * nX + qz * nZ < 0) { qx = -qx; qz = -qz; } // normalna odcinka w stronę peronu
            const h = halfL, cxp = x + ux * h / 2 + qx * off * sd, czp = z + uz * h / 2 + qz * off * sd;
            staticParts.push([BOX, '#b9b4aa', M(cxp, y - 0.08, czp, 0, a2, 0, h, 0.42, 1.0)]);
            const ex = x + ux * h / 2 + qx * (off - 0.44) * sd, ez = z + uz * h / 2 + qz * (off - 0.44) * sd;
            staticParts.push([BOX, '#f2f2ee', M(ex, y + 0.135, ez, 0, a2, 0, h, 0.012, 0.08)]);
          });
        });
        // wiata
        const cl = major ? 12 : s.halt ? 3 : 5;
        staticParts.push([BOX, '#5b6673', M(px, y + 1.05, pz, 0, ang, 0, cl, 0.08, 1.1)]);
        // tylna ściana wiaty (szkło) + ławka
        staticParts.push([BOX, '#8fb3c9', M(px + nX * 0.42, y + 0.6, pz + nZ * 0.42, 0, ang, 0, cl * 0.8, 0.8, 0.04)]);
        staticParts.push([BOX, '#7a5a40', M(px + nX * 0.28, y + 0.3, pz + nZ * 0.28, 0, ang, 0, cl * 0.5, 0.05, 0.18)]);
        // tablica z nazwą stacji
        boards.push({ s, x: px - dx * pl * 0.3 + nX * 0.1, y: y + 0.13, z: pz - dz * pl * 0.3 + nZ * 0.1, nX, nZ, dx, dz, ang });
        if (dbl) boards.push({ s, x: x - nX * off + dx * pl * 0.3, y: y + 0.13, z: z - nZ * off + dz * pl * 0.3, nX: -nX, nZ: -nZ, dx, dz, ang });
        for (let k = -1; k <= 1; k += 2) staticParts.push([BOX, '#7b8794', M(px + dx * k * cl * 0.4, y + 0.5, pz + dz * k * cl * 0.4, 0, ang, 0, 0.08, 1.0, 0.08)]);
        // latarnie
        for (let k = -1; k <= 1; k += 2) {
          const lx = px + dx * k * pl * 0.45, lz = pz + dz * k * pl * 0.45;
          staticParts.push([CYL6, '#4b5563', M(lx, y + 0.6, lz, 0, 0, 0, 0.05, 1.5, 0.05)]);
          staticParts.push([BOX, '#e5e7eb', M(lx, y + 1.36, lz, 0, ang, 0, 0.22, 0.06, 0.12)]);
          lampsMap.push(new T.Vector3(lx, y + 1.3, lz));
        }
      }
      // budynek
      const bo = off + (major ? 3.2 : 2.1);
      const bx = x + nX * bo, bz = z + nZ * bo;
      const bw = major ? 7 : 3.2, bd = major ? 3.2 : 2, bh = major ? 2.4 : 1.4;
      const wall = major ? '#e9dcc4' : '#efe7d6';
      if (!depot && !s.halt) {
        staticParts.push([BOX, wall, M(bx, y + bh / 2 - 0.2, bz, 0, ang, 0, bw, bh, bd)]);
        // dach dwuspadowy (pryzmat)
        staticParts.push([PRISM, major ? '#8c3b2e' : '#6b4f43', M(bx, y + bh - 0.2 + bd * 0.31, bz, 0, ang, Math.PI / 2, bd * 0.62, bw + 0.2, bd * 0.62)]);
        // okna (świecące nocą)
        const nW = Math.max(2, Math.round(bw / 1.1));
        for (let k = 0; k < nW; k++) {
          const t = (k + 0.5) / nW - 0.5;
          [-1, 1].forEach(sd => {
            const wx = bx + dx * t * bw * 0.9 + nX * sd * (bd / 2 + 0.02), wz = bz + dz * t * bw * 0.9 + nZ * sd * (bd / 2 + 0.02);
            winParts.push([BOX, '#ffd9a0', M(wx, y + bh * 0.55 - 0.2, wz, 0, ang, 0, 0.42, 0.55, 0.04)]);
            if (major) winParts.push([BOX, '#ffd9a0', M(wx, y + bh * 0.55 + 0.7, wz, 0, ang, 0, 0.42, 0.4, 0.04)]);
          });
        }
        if (major) staticParts.push([BOX, '#d8cbb0', M(bx + dx * (bw / 2 + 0.8), y + 1.6, bz + dz * (bw / 2 + 0.8), 0, ang, 0, 1.4, 4.0, 1.4)]);
      } else if (depot) {
        // hala zaplecza + tory odstawcze
        const hx = x + nX * (off + 7.3), hz = z + nZ * (off + 7.3);
        staticParts.push([BOX, '#c7ced6', M(hx, y + 1.4, hz, 0, ang, 0, 26, 3.0, 7.5)]);
        staticParts.push([BOX, '#7a8490', M(hx, y + 3.0, hz, 0, ang, 0, 26.4, 0.25, 8)]);
        for (let k = 0; k < 5; k++) staticParts.push([BOX, '#a9c3d6', M(hx + dx * (k - 2) * 5, y + 3.15, hz + dz * (k - 2) * 5, 0, ang, 0, 1.2, 0.08, 6.5)]);
        for (let k = 0; k < 6; k++) winParts.push([BOX, '#ffe2b0', M(hx + dx * (k - 2.5) * 4 - nX * 3.77, y + 2.0, hz + dz * (k - 2.5) * 4 - nZ * 3.77, 0, ang, 0, 2.2, 0.5, 0.04)]);
        const sid = [];
        for (let k = 1; k <= 2; k++) {
          const o2 = off + 0.6 + k * 1.15 - (k === 2 ? 0 : 0);
          const ax = x + nX * o2 - dx * 30, az = z + nZ * o2 - dz * 30;
          sid.push({ x0: ax, z0: az, x1: ax + dx * 44, z1: az + dz * 44 });
        }
        stationInfo[s.id].siding = off + 1.75;
        map.scene.add(buildTracks(sid.map(l => Object.assign(l, { double: false })), tyW, TS, MAPTRK));
        for (let k = -1; k <= 1; k += 2) {
          const lx = hx + dx * k * 16 - nX * 4.6, lz = hz + dz * k * 16 - nZ * 4.6;
          staticParts.push([CYL6, '#4b5563', M(lx, y + 1.5, lz, 0, 0, 0, 0.07, 3.2, 0.07)]);
          lampsMap.push(new T.Vector3(lx, y + 3.1, lz));
        }
      }
      const lp = new T.Vector3(x, y + (major ? 3.0 : 2.2), z);
      addLabel(map.scene, s.name, lp, major ? 3 : depot ? 2 : 1, major ? { size: 16, w: 900, bg: 'rgba(255,255,255,.97)', fg: '#0b1220', border: 'rgba(17,24,39,.35)', tail: true } : depot ? { size: 14, w: 800, bg: 'rgba(51,65,85,.94)', fg: '#fff', tail: true } : s.halt ? { size: 13, w: 600, bg: 'rgba(255,255,255,.95)', fg: '#111827', border: 'rgba(17,24,39,.18)', tail: true } : { size: 14, w: 800, bg: 'rgba(255,255,255,.97)', fg: '#0b1220', border: 'rgba(17,24,39,.3)', tail: true }, { station: s });
    });
    boards.forEach(b => {
      const nm = b.s.name, [c, x] = canvas(Math.min(1024, 40 + nm.length * 22), 64);
      x.fillStyle = '#0d3b73'; x.fillRect(0, 0, c.width, 64);
      x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.strokeRect(4, 4, c.width - 8, 56);
      x.fillStyle = '#fff'; x.font = `600 36px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(nm, c.width / 2, 34, c.width - 20);
      const bw = (c.width / 64) * 0.32;
      const bt = texOf(c);
      const bm = new T.MeshStandardMaterial({ map: bt, roughness: 0.6, side: T.FrontSide, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0 });
      bm.userData.lit = 0.45;
      litMats.add(bm);
      // tablica dwustronna – nazwa czytelna z obu stron (bez lustrzanego odbicia)
      const bg = new T.PlaneGeometry(bw, 0.32);
      [0, Math.PI].forEach(r => {
        const m = new T.Mesh(bg, bm);
        m.position.set(b.x, b.y + 1.05, b.z);
        m.rotation.y = Math.atan2(-b.nX, -b.nZ) + r;
        map.scene.add(m);
      });
      [-1, 1].forEach(k => staticParts.push([CYL6, '#4b5563', M(b.x + b.dx * k * bw * 0.45 + b.nX * 0.02, b.y + 0.55, b.z + b.dz * k * bw * 0.45 + b.nZ * 0.02, 0, 0, 0, 0.025, 1.1, 0.025)]));
    });
    const stMesh = new T.Mesh(merge(staticParts), szP(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true }), 'roof'));
    stMesh.castShadow = stMesh.receiveShadow = true;
    map.scene.add(stMesh);
    const winMat = new T.MeshStandardMaterial({ color: 0x3b4450, emissive: 0xffc977, emissiveIntensity: 0, roughness: 0.4 });
    litMats.add(winMat);
    map.scene.add(new T.Mesh(merge(winParts), winMat));
    lampsMap.forEach(p => {
      const g = glowSprite(0xffd28a, 3.4);
      g.position.copy(p);
      g.visible = false;
      map.scene.add(g);
      map.lamps.push(g);
    });

    // zabudowa miejska (instancje)
    let cityTex = null;
    (function () {
      const R = rng(7), list = [];
      const centers = TRI.concat(['por', 'gka', 'gos', 'pru', 'kar', 'puc', 'wla', 'hel', 'jas', 'zuk', 'som', 'reb', 'mat'].map(i => NET.byId[i]));
      centers.forEach(s => {
        const big = TRI.includes(s), n = big ? 55 : 16, rad = big ? 30 : 13;
        for (let k = 0; k < n * 3 && list.length < 2600; k++) {
          const a = R() * Math.PI * 2, r = Math.sqrt(R()) * rad, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
          const d = landD(x, y);
          const tdd = trackD(x, y);
          if (d < 3 || tdd < 3.2 || stationD(x, y) < 6.5 || (big && tdd > 9 + R() * 14)) continue;
          if (list.some(b => Math.abs(b[0] - x) < 2.6 && Math.abs(b[1] - y) < 2.6)) continue;
          const hgt = big ? 1.1 + R() * R() * (s.id === 'gdg' || s.id === 'gdy' || s.id === 'wrz' ? 6 : 3.5) : 0.9 + R() * 1.1;
          list.push([x, y, 1.4 + R() * 1.6, hgt, 1.4 + R() * 1.6, R() * Math.PI, H(x, y, d)]);
        }
      });
      const [c, x] = canvas(64, 64), [ce, xe] = canvas(64, 64);
      x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64);
      xe.fillStyle = '#000'; xe.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        x.fillStyle = '#7d8b99'; x.fillRect(4 + i * 15, 5 + j * 15, 8, 7);
        xe.fillStyle = hash(i, j * 3) > 0.62 ? '#c99a52' : '#000'; xe.fillRect(4 + i * 15, 5 + j * 15, 8, 7);
      }
      x.fillStyle = '#8a8178'; x.fillRect(0, 60, 4, 4);
      xe.fillStyle = '#000'; xe.fillRect(0, 60, 4, 4);
      const geo = new T.BoxGeometry(1, 1, 1);
      geo.translate(0, 0.5, 0);
      const uv = geo.attributes.uv;
      for (let i = 8; i < 16; i++) uv.setXY(i, 0.02, 0.02);
      const mat = new T.MeshStandardMaterial({ map: texOf(c), emissiveMap: texOf(ce), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85 });
      cityTex = szP(mat, 'roof');
      mat.userData.lit = 1.0;
      litMats.add(mat);
      const im = new T.InstancedMesh(geo, mat, list.length);
      const pal = ['#d8cfc0', '#c4b8a6', '#b5b9bf', '#d4bfa4', '#a9b2ba', '#e3dacb', '#c9a98e'].map(C);
      list.forEach((b, i) => {
        const [wx, wz] = W2(b[0], b[1]);
        im.setMatrixAt(i, M(wx, b[6] - 0.3, wz, 0, b[5], 0, b[2], b[3] + 0.3, b[4]));
        im.setColorAt(i, pal[i % pal.length]);
      });
      im.castShadow = im.receiveShadow = true;
      map.scene.add(im);
    })();

    // drzewa
    (function () {
      const R = rng(11), pines = [], leafs = [];
      for (let k = 0; k < 40000 && pines.length + leafs.length < 9000; k++) {
        const x = -80 + R() * 1160, y = -40 + R() * 860;
        const d = landD(x, y);
        if (d < 4) continue;
        if (trackD(x, y) < 3.5 || stationD(x, y) < 9 || cityD(x, y) < 22) continue;
        const fo = fbm(x * 0.018 - 3, y * 0.018 + 9) + 0.35 * sstep(378.2, 180.9, x) * sstep(420, 640, y) + 0.3 * Math.exp(-(((x - 321.0) / 38.2) ** 2 + ((y - 520) / 110) ** 2));
        const isHel = y < 330 && x > 440;
        if (fo < 0.26 && !(isHel && R() < 0.5) && R() > 0.04) continue;
        const h = H(x, y, d);
        (R() < 0.68 || isHel ? pines : leafs).push([x, y, h, 0.7 + R() * 0.7, R()]);
      }
      const pg = merge([[new T.ConeGeometry(1, 1, 6), '#ffffff', M(0, 1.7, 0, 0, 0, 0, 0.9, 2.2, 0.9)], [new T.ConeGeometry(1, 1, 6), '#ffffff', M(0, 2.6, 0, 0, 0, 0, 0.65, 1.6, 0.65)], [CYL6, '#6b4f3a', M(0, 0.4, 0, 0, 0, 0, 0.14, 0.9, 0.14)]]);
      const lg = merge([[new T.IcosahedronGeometry(1, 0), '#ffffff', M(0, 1.9, 0, 0, 0, 0, 1.15, 1.05, 1.15)], [CYL6, '#6b4f3a', M(0, 0.5, 0, 0, 0, 0, 0.16, 1.2, 0.16)]]);
      const mat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), matL = szP(mat.clone(), 'leaf'); szP(mat, 'pine');
      [[pines, pg, ['#2f5a34', '#3a6b3c', '#2c4f30', '#46703f']], [leafs, lg, ['#5f8f3e', '#6e9c45', '#4f7d38', '#7ba14c']]].forEach(([arr, geo, cols], ti) => {
        const im = new T.InstancedMesh(geo, ti ? matL : mat, arr.length);
        const cc = cols.map(C);
        arr.forEach((t, i) => {
          const [wx, wz] = W2(t[0], t[1]);
          im.setMatrixAt(i, M(wx, t[2] - 0.1, wz, 0, t[4] * 6, 0, t[3], t[3] * (0.85 + t[4] * 0.4), t[3]));
          im.setColorAt(i, cc[i % cc.length]);
        });
        im.castShadow = true;
        im.receiveShadow = true;
        map.scene.add(im);
      });
    })();

    /* ====================== SCENA ZAPLECZA ====================== */
    const dep = makeEnv(new T.Scene());
    const depRoot = new T.Group();
    depRoot.scale.setScalar(TS);
    dep.scene.add(depRoot);
    const TRZ = i => (i - 4.5) * 5.2; // z toru i (m)
    const TRX0 = i => -62 - (i - 1) * 8.6; // początek toru (rozjazd)
    const depotVeh = new T.Group();
    depRoot.add(depotVeh);
    const depotLabels = [];
    (function buildDepot() {
      // grunt
      const [c, x] = canvas(1024, 512);
      x.fillStyle = '#7f8a5f'; x.fillRect(0, 0, 1024, 512);
      const R = rng(3);
      for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '40,50,20' : '200,210,160'},${0.06 + R() * 0.08})`; x.fillRect(R() * 1024, R() * 512, 2 + R() * 4, 2 + R() * 4); }
      // ballast/żwir yardu
      const toPx = (mx, mz) => [((mx + 210) / 420) * 1024, ((mz + 130) / 260) * 512];
      x.fillStyle = '#8f877b';
      x.beginPath();
      [[-200, -28], [130, -28], [130, 27], [-150, 30], [-200, 0]].forEach((p, i) => { const q = toPx(p[0], p[1]); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); });
      x.fill();
      for (let i = 0; i < 14000; i++) { const q = toPx(-200 + R() * 330, -28 + R() * 58); x.fillStyle = `rgba(${R() < 0.5 ? '60,55,50' : '170,165,155'},.25)`; x.fillRect(q[0], q[1], 1.5, 1.5); }
      // drogi asfaltowe
      x.fillStyle = '#5d6166';
      let q = toPx(-140, 30); x.fillRect(q[0], q[1], (260 / 420) * 1024, (9 / 260) * 512);
      q = toPx(-40, 30); x.fillRect(q[0], q[1], (34 / 420) * 1024, (16 / 260) * 512);
      q = toPx(110, -40); x.fillRect(q[0], q[1], (8 / 420) * 1024, (80 / 260) * 512);
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.setLineDash([10, 10]); x.lineWidth = 1.5;
      q = toPx(-140, 34.5); x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[0] + (260 / 420) * 1024, q[1]); x.stroke();
      const ground = new T.Mesh(new T.PlaneGeometry(420, 260), szP(new T.MeshStandardMaterial({ map: texOf(c), roughness: 0.95 }), 'flat'));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      depRoot.add(ground);
      const outer = new T.Mesh(new T.PlaneGeometry(4000, 4000), szP(new T.MeshStandardMaterial({ color: 0x6f8a4f, roughness: 1 }), 'flat'));
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = -0.05;
      outer.receiveShadow = true;
      depRoot.add(outer);
      // tory 1..8 + drabinka rozjazdowa
      const lines = [];
      for (let i = 1; i <= 8; i++) lines.push({ x0: TRX0(i), z0: TRZ(i), x1: 112, z1: TRZ(i) });
      lines.push({ x0: -190, z0: TRZ(1), x1: TRX0(1), z1: TRZ(1) });
      lines.push({ x0: TRX0(1), z0: TRZ(1), x1: TRX0(8), z1: TRZ(8) });
      depRoot.add(buildTracks(lines, () => 0.62, 1, { balTop: 1.7, balBot: 2.6, balH: 0.32, trackSep: 4.6, sleeper: 0.65, step: 20, balColor: 0x857d72 }));
      // kozły oporowe
      const parts = [], wins = [];
      for (let i = 1; i <= 8; i++) {
        parts.push([BOX, '#c62828', M(113, 1.1, TRZ(i), 0, 0, 0, 0.6, 0.9, 2.2)]);
        parts.push([BOX, '#f5f5f5', M(112.9, 1.2, TRZ(i), 0, 0, 0, 0.62, 0.25, 2.25)]);
      }
      // hala obsługowa (tory 1–3), otwarta od strony zachodniej
      const z0 = TRZ(1) - 4, z1 = TRZ(3) + 4, hx0 = 22, hx1 = 104, hH = 9, zc = (z0 + z1) / 2, zw = z1 - z0;
      const wallC = '#c9d1d9';
      parts.push([BOX, wallC, M((hx0 + hx1) / 2, hH / 2, z0, 0, 0, 0, hx1 - hx0, hH, 0.4)]);
      parts.push([BOX, wallC, M((hx0 + hx1) / 2, 1.4, z1, 0, 0, 0, hx1 - hx0, 2.8, 0.4)]);
      for (let k = 0; k <= 8; k++) parts.push([BOX, '#56616d', M(hx0 + (k * (hx1 - hx0)) / 8, hH / 2, z1, 0, 0, 0, 0.35, hH, 0.45)]);
      parts.push([BOX, '#56616d', M((hx0 + hx1) / 2, hH - 0.2, z1, 0, 0, 0, hx1 - hx0, 0.4, 0.45)]);
      const glassM = new T.Mesh(new T.BoxGeometry(hx1 - hx0, hH - 3.2, 0.08), new T.MeshStandardMaterial({ color: 0x9fc4dc, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false }));
      glassM.position.set((hx0 + hx1) / 2, 2.8 + (hH - 3.2) / 2, z1);
      glassM.renderOrder = 2;
      depRoot.add(glassM);
      parts.push([BOX, '#b8c1ca', M(hx1, hH / 2, zc, 0, 0, 0, 0.4, hH, zw)]);
      parts.push([BOX, '#8a5a44', M((hx0 + hx1) / 2, 0.6, z0, 0, 0, 0, hx1 - hx0 + 0.2, 1.2, 0.5)]);
      parts.push([BOX, '#8a5a44', M((hx0 + hx1) / 2, 0.6, z1, 0, 0, 0, hx1 - hx0 + 0.2, 1.2, 0.5)]);
      // dach łukowy (segmenty)
      for (let k = 0; k < 8; k++) {
        const a0 = Math.PI * (k / 8), a1 = Math.PI * ((k + 1) / 8), am = (a0 + a1) / 2;
        const rz = zw / 2, rh = 2.6;
        const zz = zc - Math.cos(am) * rz, yy = hH + Math.sin(am) * rh;
        const seg = Math.hypot((Math.cos(a1) - Math.cos(a0)) * rz, (Math.sin(a1) - Math.sin(a0)) * rh);
        const tilt = Math.atan2((Math.sin(a1) - Math.sin(a0)) * rh, (Math.cos(a0) - Math.cos(a1)) * rz);
        parts.push([BOX, k === 3 || k === 4 ? '#a9c6da' : '#7b8794', M((hx0 + hx1) / 2, yy, zz, -tilt, 0, 0, hx1 - hx0 + 1, 0.3, seg + 0.05)]);
      }
      // portal frontowy
      parts.push([BOX, '#56616d', M(hx0, hH - 0.5, zc, 0, 0, 0, 0.8, 1.0, zw + 0.4)]);
      for (let k = 0; k <= 3; k++) parts.push([BOX, '#56616d', M(hx0, hH / 2, z0 + (k * zw) / 3, 0, 0, 0, 0.8, hH, 0.6)]);
      for (let k = 0; k < 9; k++) wins.push([BOX, '#ffe3b5', M(hx0 + 5 + k * 9, 6.2, z0 - 0.25, 0, 0, 0, 5, 1.4, 0.06)]);
      for (let k = 0; k < 6; k++) wins.push([BOX, '#fff4dc', M(hx0 + 8 + k * 13, hH - 0.4, zc, 0, 0, 0, 6, 0.12, 0.5)]);
      // budynek socjalny
      parts.push([BOX, '#e3d8c4', M(70, 3.5, z1 + 10, 0, 0, 0, 28, 7, 10)]);
      parts.push([BOX, '#5b6673', M(70, 7.1, z1 + 10, 0, 0, 0, 28.6, 0.3, 10.6)]);
      for (let k = 0; k < 8; k++) for (let r = 0; r < 2; r++) wins.push([BOX, '#ffd9a0', M(58 + k * 3.4, 2.3 + r * 3, z1 + 4.96, 0, 0, 0, 1.8, 1.4, 0.06)]);
      // stacja paliw (tor 8)
      const fz = TRZ(8) + 6.2, fx = -18;
      parts.push([BOX, '#e9edf1', M(fx, 5.8, fz - 1.5, 0, 0, 0, 18, 0.6, 9)]);
      parts.push([BOX, '#d2141e', M(fx, 5.4, fz - 1.5, 0, 0, 0, 18.1, 0.25, 9.1)]);
      [[-8, 2.5], [8, 2.5], [-8, -5.5], [8, -5.5]].forEach(([a, b]) => parts.push([BOX, '#9aa4ae', M(fx + a, 2.75, fz + b, 0, 0, 0, 0.35, 5.5, 0.35)]));
      [-4, 4].forEach(a => {
        parts.push([BOX, '#cfd5db', M(fx + a, 0.2, fz, 0, 0, 0, 2.2, 0.4, 1.4)]);
        parts.push([BOX, '#f4f6f8', M(fx + a, 1.3, fz, 0, 0, 0, 1.0, 2.0, 0.7)]);
        parts.push([BOX, '#d2141e', M(fx + a, 1.95, fz, 0, 0, 0, 1.02, 0.5, 0.72)]);
        parts.push([BOX, '#1d2733', M(fx + a, 1.4, fz - 0.36, 0, 0, 0, 0.6, 0.4, 0.02)]);
        parts.push([BOX, '#222', M(fx + a - 0.6, 1.0, fz - 1.0, 0.7, 0, 0, 0.08, 0.08, 1.6)]);
      });
      // zbiornik paliwa
      parts.push([CYL, '#e7ebef', M(fx, 2.4, fz + 9, 0, 0, Math.PI / 2, 2.0, 12, 2.0)]);
      [-4, 4].forEach(a => parts.push([BOX, '#6b7480', M(fx + a, 0.9, fz + 9, 0, 0, 0, 0.6, 1.8, 3)]));
      parts.push([BOX, '#e08a00', M(fx, 2.4, fz + 9, 0, 0, Math.PI / 2, 0.3, 12.05, 0.3)]);
      // ogrodzenie
      for (let k = -190; k <= 125; k += 5) parts.push([CYL6, '#7d858d', M(k, 1, -31, 0, 0, 0, 0.06, 2, 0.06)]);
      parts.push([BOX, '#9aa3ab', M(-32, 1.9, -31, 0, 0, 0, 315, 0.06, 0.06)], [BOX, '#9aa3ab', M(-32, 1.0, -31, 0, 0, 0, 315, 0.04, 0.04)]);
      // sygnalizatory manewrowe + latarnie
      for (let i = 1; i <= 8; i++) {
        const sx = TRX0(i) + 6, sz = TRZ(i) - 2.4;
        parts.push([CYL6, '#2b3138', M(sx, 0.8, sz, 0, 0, 0, 0.08, 1.6, 0.08)]);
        parts.push([BOX, '#1d2229', M(sx, 1.85, sz, 0, 0, 0, 0.3, 0.75, 0.5)]);
        const lens = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), new T.MeshBasicMaterial({ color: i % 3 ? 0x3d7bff : 0xf4f4ff, toneMapped: false }));
        lens.position.set(sx - 0.18, 2.0, sz);
        depRoot.add(lens);
        const gl = glowSprite(i % 3 ? 0x3d7bff : 0xf4f4ff, 1.6);
        gl.position.set(sx - 0.3, 2.0, sz);
        depRoot.add(gl);
        dep.glows.push(gl);
      }
      // semafor wjazdowy
      parts.push([CYL6, '#d9dde1', M(-176, 3.5, TRZ(1) - 3, 0, 0, 0, 0.12, 7, 0.12)]);
      parts.push([BOX, '#1d2229', M(-176, 6.6, TRZ(1) - 3, 0, 0, 0, 0.4, 1.8, 0.7)]);
      const sem = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), new T.MeshBasicMaterial({ color: 0xff2b2b, toneMapped: false }));
      sem.position.set(-176.3, 7.0, TRZ(1) - 3);
      depRoot.add(sem);
      const gs = glowSprite(0xff3030, 2.2);
      gs.position.copy(sem.position);
      depRoot.add(gs);
      dep.glows.push(gs);
      [[-100, 0], [-30, 0], [40, -12.5], [40, 12.5], [-30, 20], [-100, 22], [-150, 8]].forEach(([lx, lz]) => {
        parts.push([CYL6, '#58616b', M(lx, 7, lz, 0, 0, 0, 0.16, 14, 0.16)]);
        parts.push([BOX, '#3b434c', M(lx, 14, lz, 0, 0, 0, 2.4, 0.3, 0.6)]);
        const g = glowSprite(0xffd9a0, 6);
        g.position.set(lx, 13.6, lz);
        depRoot.add(g);
        dep.lamps.push(g);
        const pool = new T.Mesh(new T.CircleGeometry(14, 24), new T.MeshBasicMaterial({ map: glowTex(), color: 0xffc070, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(lx, 0.7, lz);
        pool.renderOrder = 3;
        depRoot.add(pool);
        dep.night.push(pool);
      });
      const pm = new T.Mesh(merge(parts), szP(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }), 'roof'));
      pm.castShadow = pm.receiveShadow = true;
      depRoot.add(pm);
      const wm = new T.MeshStandardMaterial({ color: 0x46505c, emissive: 0xffd49a, emissiveIntensity: 0, roughness: 0.4 });
      litMats.add(wm);
      depRoot.add(new T.Mesh(merge(wins), wm));
      // drzewa wokół
      const R2 = rng(5), tr = [];
      for (let k = 0; k < 700; k++) {
        const x2 = -220 + R2() * 440, z2 = R2() < 0.5 ? -40 - R2() * 70 : 48 + R2() * 70;
        if (z2 > 30 && z2 < 70 && x2 > 50 && x2 < 90) continue;
        tr.push([x2, z2, 2.2 + R2() * 1.6, R2()]);
      }
      const tg = merge([[new T.IcosahedronGeometry(1, 0), '#ffffff', M(0, 1.9, 0, 0, 0, 0, 1.15, 1.05, 1.15)], [CYL6, '#6b4f3a', M(0, 0.5, 0, 0, 0, 0, 0.16, 1.2, 0.16)]]);
      const tim = new T.InstancedMesh(tg, szP(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), 'leaf'), tr.length);
      const tc = ['#4f7d38', '#5f8f3e', '#3a6b3c', '#6e9c45'].map(C);
      tr.forEach((t, i) => { tim.setMatrixAt(i, M(t[0], 0, t[1], 0, t[3] * 6, 0, t[2], t[2], t[2])); tim.setColorAt(i, tc[i % 4]); });
      tim.castShadow = true;
      depRoot.add(tim);
      // numery torów
      for (let i = 1; i <= 8; i++) {
        const L = labelTex({ text: String(i), size: 12, bold: true, bg: '#1d2733', fg: '#fff' });
        const sp = new T.Sprite(new T.SpriteMaterial({ map: L.tex, sizeAttenuation: false, depthTest: true, transparent: true, fog: false, toneMapped: false }));
        sp.center.set(0.5, 0);
        sp.position.set((TRX0(i) + 14) * TS, 0.9 * TS, TRZ(i) * TS);
        dep.scene.add(sp);
        labels.push({ sprite: sp, w: L.w, h: L.h, pri: 0, scene: dep.scene, fixed: true });
      }
      const hl = addLabel(dep.scene, 'Hala obsługowa', new T.Vector3(63 * TS, (hH + 3.4) * TS, zc * TS), 2, { size: 12, bold: true, bg: 'rgba(29,39,51,.88)', fg: '#fff', tail: true });
      hl.fixed = true;
      const fl = addLabel(dep.scene, 'Stacja paliw', new T.Vector3(fx * TS, 6.9 * TS, (fz - 1.5) * TS), 2, { size: 12, bold: true, bg: 'rgba(224,138,0,.95)', fg: '#fff', tail: true });
      fl.fixed = true;
    })();

    /* ====================== STAN / POCIĄGI ====================== */
    const trainsRoot = new T.Group();
    map.scene.add(trainsRoot);
    const trains = new Map();
    const pickables = [];
    const selG = new T.Group();
    const selRing = new T.Mesh(new T.RingGeometry(0.86, 1, 64), new T.MeshBasicMaterial({ color: 0x1f6fd1, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: T.DoubleSide }));
    selRing.rotation.x = -Math.PI / 2;
    selRing.renderOrder = 4;
    selG.add(selRing);
    selG.visible = false;
    map.scene.add(selG);
    const pathCache = {};
    function path3D(from, to) {
      let ids = NET.path(from, to || from);
      if (!ids.length) return null;
      let stationary = false;
      if (ids.length === 1) {
        const nb = NET.adj[ids[0]][0];
        if (!nb) return null;
        ids = [nb[0], ids[0]];
        stationary = true;
      }
      const key = ids.join('>') + (stationary ? 's' : '');
      if (pathCache[key]) return pathCache[key];
      const pts = [];
      for (let i = 1; i < ids.length; i++) {
        const A = NET.byId[ids[i - 1]], B = NET.byId[ids[i]];
        const e = NET.adj[A.id].find(q => q[0] === B.id)[2];
        let [x0, z0] = W2(A.x, A.y), [x1, z1] = W2(B.x, B.y);
        let o = DOUBLE[e[2]] ? (4.6 * TS) / 2 : 0;
        if (stationary) o = stationInfo[B.id] && stationInfo[B.id].siding ? 0 : 1.8;
        const [a0, b0, a1, b1] = offsetLine(x0, z0, x1, z1, o);
        const seg = polyline(a0, b0, a1, b1, 3, tyW);
        if (stationary && stationInfo[B.id] && stationInfo[B.id].siding) {
          const si = stationInfo[B.id];
          seg.forEach(p => { p[0] += si.nX * (si.siding - 0.0); p[2] += si.nZ * (si.siding - 0.0); p[1] = tyW(p[0], p[2]); });
          const d = Math.hypot(x1 - x0, z1 - z0);
          seg.forEach(p => { p[0] += ((x1 - x0) / d) * 6; p[2] += ((z1 - z0) / d) * 6; });
        }
        if (pts.length) seg.shift();
        pts.push(...seg);
      }
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
      return (pathCache[key] = { pts, cum, len: cum[cum.length - 1], stationary, key });
    }
    function at(P, s, out) {
      const { pts, cum, len } = P;
      let i = 1;
      if (s <= 0) i = 1;
      else if (s >= len) i = pts.length - 1;
      else { let lo = 1, hi = pts.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m + 1; else hi = m; } i = lo; }
      const a = pts[i - 1], b = pts[i], L = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / L;
      out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], clamp(t, 0, 1)), lerp(a[2], b[2], t));
      return out;
    }
    const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
    function placeTrain(tr) {
      const P = tr.path;
      if (!P) return;
      const ts = TS * trainK;
      const tz = TS * Math.min(trainK, 1.25); // szerokość pudła prawie bez powiększenia – skład mieści się między peronami
      tr.cars.forEach(k => {
        k.node.scale.set(ts, ts, tz);
        const sc = tr.s - k.off * ts, hl = (k.c.L / 2) * ts;
        at(P, sc + hl, _a);
        at(P, sc - hl, _b);
        at(P, sc, _c);
        k.node.position.copy(_c);
        k.node.rotation.y = Math.atan2(-(_a.z - _b.z), _a.x - _b.x) + (k.node.userData.flip ? Math.PI : 0);
      });
      const mc = tr.cars[Math.floor((tr.cars.length - 1) / 2)].node, mid = mc.position;
      const f = tr.cars[0].node;
      const ang = f.rotation.y - (f.userData.flip ? Math.PI : 0);
      const fl = (tr.cars[0].c.L / 2 + 0.3) * ts;
      tr.glow.position.set(f.position.x + Math.cos(ang) * fl, f.position.y + 0.38 * trainK, f.position.z - Math.sin(ang) * fl);
      tr.glow.scale.setScalar(2.2 * trainK);
      if (tr.tglow) { const lk = tr.cars[tr.cars.length - 1]; at(P, tr.s - lk.off * ts - (lk.c.L / 2 + 0.3) * ts, _b); tr.tglow.position.set(_b.x, _b.y + 0.38 * trainK, _b.z); tr.tglow.scale.setScalar(1.3 * trainK); } // agL
      tr.label.sprite.position.set(mid.x, mid.y + 1.6 * trainK, mid.z);
      tr.heading = ang;
      if (tr.halo.visible) {
        // środek zestawu
        at(P, tr.s - (tr.len / 2) * ts, _c);
        tr.halo.position.set(_c.x, _c.y + 0.03, _c.z);
        tr.halo.rotation.y = mc.rotation.y - (mc.userData.flip ? Math.PI : 0);
        tr.halo.scale.set(tr.len * ts * 1.25 + 2, 1, 4.2 * trainK);
      }
      tr.pos = mid;
      (tr.photos || []).forEach(p => {
        const sm = tr.s - p.mid * ts;
        at(P, sm, _c);
        at(P, sm + 1, _a);
        at(P, sm - 1, _b);
        p.grp.position.copy(_c);
        p.dir = [_a.x - _b.x, _a.z - _b.z];
        p.w = p.len * ts * 1.04;
      });
    }
    function orientPhotos() {
      trains.forEach(tr => (tr.photos || []).forEach(p => {
        if (!p.dir || !tr.g.visible || !p.ok) return;
        const gp = p.grp.position;
        const head = Math.atan2(-p.dir[1], p.dir[0]); // lokalne +x = kierunek jazdy
        // strona toru, z której patrzy kamera: zdjęcie zawsze zwrócone do kamery, czoło zawsze z przodu
        const cx = camera.position.x - gp.x, cz = camera.position.z - gp.z;
        const side = p.dir[0] * cz - p.dir[1] * cx; // >0: kamera po lewej stronie kierunku jazdy (lokalne +z)
        p.grp.rotation.y = head + (side >= 0 ? 0 : Math.PI);
        const frontPlus = side >= 0; // czoło po stronie lokalnego +x
        // zdjęcie: czoło po prawej (noseRight) → bez lustra czoło trafia na t=0 (lewy brzeg płaszczyzny)
        const geo = photoGeo(p.P, p.P.noseRight !== frontPlus); // czoło na zdjęciu zawsze z przodu pociągu
        if (p.mesh.geometry !== geo) p.mesh.geometry = geo;
        const w = p.w || 1, hgt = 4.25 * TS * trainK;
        p.mesh.scale.set(w, hgt, 1);
        p.lamps.forEach(s => {
          const sx = (s.userData.front ? 1 : -1) * (frontPlus ? 1 : -1);
          s.position.set(sx * w * 0.5, hgt * 0.32, 0.04);
          const k = Math.max(0.3, hgt * 0.5);
          s.scale.set(k, k, 1);
          s.material.opacity = 0.35 + 0.65 * nightF;
        });
      }));
    }
    function trainLabel(d) {
      const fs = 12, pad = 7, bar = 5;
      const lbl = String(d.label != null ? d.label : d.id);
      const dl = Math.round(+d.delay || 0);
      const dtx = dl > 0 ? `+${dl}'` : '';
      const l2 = (d.stopped ? 'postój' + (d.driver ? ' · ' : '') : '') + (d.driver ? String(d.driver) : '');
      const [, m] = canvas(4, 4);
      m.font = `700 ${fs}px ${FONT}`;
      const w1 = m.measureText(lbl).width;
      const wd = dtx ? m.measureText(dtx).width + 10 : 0;
      m.font = `500 ${fs - 1.5}px ${FONT}`;
      const w2 = l2 ? m.measureText(l2).width : 0;
      const W = Math.ceil(Math.max(w1 + wd + (dtx ? 6 : 0), w2) + pad * 2 + bar), Hh = l2 ? 34 : 21, tail = 5;
      const [c, x] = canvas(W * DPR, (Hh + tail) * DPR);
      x.scale(DPR, DPR);
      rr(x, 0.5, 0.5, W - 1, Hh - 1, 5);
      x.fillStyle = 'rgba(15,23,32,.9)';
      x.fill();
      x.beginPath(); x.moveTo(W / 2 - 4, Hh - 0.5); x.lineTo(W / 2, Hh + tail); x.lineTo(W / 2 + 4, Hh - 0.5); x.fill();
      x.save(); rr(x, 0.5, 0.5, W - 1, Hh - 1, 5); x.clip(); x.fillStyle = KIND[d.kind] || KIND.pas; x.fillRect(0, 0, bar, Hh); x.restore();
      x.textBaseline = 'middle';
      x.font = `700 ${fs}px ${FONT}`;
      x.fillStyle = '#fff';
      x.fillText(lbl, pad + bar, 11);
      if (dtx) {
        const dx = pad + bar + w1 + 6;
        rr(x, dx, 3.5, wd, 15, 4);
        x.fillStyle = dl >= 5 ? '#e5202b' : '#f08c00';
        x.fill();
        x.fillStyle = '#fff';
        x.fillText(dtx, dx + 5, 11.5);
      }
      if (l2) {
        x.font = `500 ${fs - 1.5}px ${FONT}`;
        x.fillStyle = d.stopped ? '#ffd166' : '#b8c2cc';
        x.fillText(l2, pad + bar, 25);
        if (d.stopped && d.driver) { x.fillStyle = '#b8c2cc'; x.fillText(String(d.driver), pad + bar + m.measureText('postój · ').width, 25); }
      }
      const t = texOf(c);
      t.minFilter = T.LinearFilter;
      t.generateMipmaps = false;
      return { tex: t, w: W, h: Hh + tail, key: [lbl, dl, l2, d.kind].join('|') };
    }
    function setTrainLabel(tr, d) {
      const key = [String(d.label != null ? d.label : d.id), Math.round(+d.delay || 0), (d.stopped ? 'postój' : '') + (d.driver || ''), d.kind].join('|');
      if (tr.labelKey === key) return;
      const lt = trainLabel(d);
      tr.labelKey = key;
      const L = tr.label;
      if (L.sprite.material.map) L.sprite.material.map.dispose();
      L.sprite.material.map = lt.tex;
      L.sprite.material.needsUpdate = true;
      L.w = lt.w;
      L.h = lt.h;
      L.text = String(d.label != null ? d.label : d.id);
    }
    function makeTrain(d) {
      const series = d.series || d.veh || '';
      const cs = consist(series);
      const g = new T.Group();
      const tag = { train: d.id };
      const rev = !!d.rev;
      /* jednostka się nie obraca: po zawróceniu jedzie drugą kabiną – wagony w odwrotnej kolejności, każdy obrócony o 180° */
      const list = rev ? cs.cars.slice().reverse().map(c => Object.assign({}, c, { off: cs.len - c.off, flip: true })) : cs.cars;
      const cars = list.map((c, ci) => {
        const node = buildCar(c, tag);
        node.children.forEach(o => { if (o.material === LIGHT_MAT) o.visible = false; });
        node.userData.flip = !!c.flip;
        /* sygnały na pojeździe wg Ie-1: jazda pociągowa (handlowa, próżna, zjazd/wyjazd) – czoło Pc1 (3 białe: 2 dolne + górne),
           koniec Pc5 (2 czerwone); jazda manewrowa (Tb 1) – po jednym białym świetle z przodu i z tyłu od strony czynnego stanowiska.
           Kabina czołowa zależy od kierunku jazdy (po zmianie kabiny światła zamieniają się stronami). */
        const lamp = (cab, y, x, z, mat) => { const m = new T.Mesh(HEADL_GEO, mat); m.position.set(x, y, z); node.add(m); };
        const fallback = (front) => { const x = (c.flip ? -1 : 1) * (front ? 1 : -1) * (c.c.L / 2 + 0.02); return { xl: x, xt: x, hl: 1.35, ht: 3.2, dir: x > 0 ? 1 : -1 }; };
        const man = d.kind === 'man';
        if (ci === 0) {
          const cab = (c.flip ? c.c.cabR : c.c.cabF) || fallback(true);
          if (man) lamp(cab, cab.hl, cab.xl, 0.85 * cab.dir, HEADL_MAT);
          else { [-0.85, 0.85].forEach(z => lamp(cab, cab.hl, cab.xl, z, HEADL_MAT)); lamp(cab, cab.ht, cab.xt, 0, HEADL_MAT); }
        }
        if (ci === list.length - 1) {
          const cab = (c.flip ? c.c.cabF : c.c.cabR) || fallback(false);
          // Tb 1: tylne białe światło po tej samej stronie co czynne stanowisko (prawa w kierunku jazdy; pulpit centralny = jak prawy)
          if (man) lamp(cab, cab.hl, cab.xl, -0.85 * cab.dir, HEADL_MAT);
          else [-0.85, 0.85].forEach(z => lamp(cab, cab.hl, cab.xl, z, TAILL_MAT));
        }
        node.scale.setScalar(TS);
        g.add(node);
        pickables.push(node.userData.pick);
        return { c: c.c, off: c.off, node };
      });
      /* jednostki ze zdjęciem: model 3D niewidoczny (zostaje tylko do klikania), na torze stoi wycięte zdjęcie tego pojazdu */
      const photos = [];
      if (GFX3D.photoMode === true && typeof GFX3D.photo === 'function') {
        const byU = {};
        list.forEach((c, ci) => { const u = byU[c.unit] || (byU[c.unit] = { unit: c.unit, a: Infinity, b: -Infinity, idx: [] }); u.a = Math.min(u.a, c.off - c.c.L / 2); u.b = Math.max(u.b, c.off + c.c.L / 2); u.idx.push(ci); });
        const us = Object.values(byU).sort((x, y) => x.a - y.a);
        us.forEach((u, k) => {
          const un = cs.units[u.unit];
          const url = GFX3D.photo(un.number, un.key);
          if (!url) return;
          const P = photoTex(url);
          const grp = new T.Group();
          const mat = new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.35, side: T.DoubleSide, toneMapped: false, fog: true });
          const mesh = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat);
          mesh.userData = tag;
          mesh.renderOrder = 2;
          grp.add(mesh);
          const lamps = [];
          const man = d.kind === 'man';
          const addLamp = (front, col) => { const s = glowSprite(col, 1); s.userData.front = front; grp.add(s); lamps.push(s); };
          if (k === 0) addLamp(true, 0xfffbe8);
          if (k === us.length - 1) addLamp(false, man ? 0xfffbe8 : 0xff2a2a);
          const ph = { mid: (u.a + u.b) / 2, len: u.b - u.a, grp, mesh, mat, P, lamps };
          const apply = () => { mat.map = P.tex; mat.needsUpdate = true; u.idx.forEach(i => cars[i].node.children.forEach(o => { o.visible = false; })); ph.ok = true; dirty = true; };
          if (P.ready) apply(); else P.cbs.push(apply);
          g.add(grp);
          pickables.push(mesh);
          photos.push(ph);
        });
      }
      const glow = glowSprite(0xfff2d0, 2.2);
      glow.material.opacity = 0.15 + 0.85 * nightF;
      g.add(glow);
      const tglow = glowSprite(0xff2a1a, 1.3); tglow.material.opacity = 0.9 * nightF; g.add(tglow); // agL: poświata świateł końcowych (noc)
      const halo = new T.Mesh(HALO_GEO, new T.MeshBasicMaterial({ map: glowTex(), color: 0xffd27a, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }));
      halo.visible = false;
      halo.renderOrder = 3;
      g.add(halo);
      trainsRoot.add(g);
      const tr = { id: d.id, d, g, cars, len: cs.len, series, rev, kind: d.kind || '', photos, glow, tglow, halo, s: 0, s0: 0, tU: 0, dU: 1000, target: 0, path: null };
      const sp = new T.Sprite(new T.SpriteMaterial({ sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
      sp.center.set(0.5, 0);
      sp.renderOrder = 25;
      map.scene.add(sp);
      tr.label = { sprite: sp, w: 10, h: 10, pri: 5, obj: { train: d.id }, scene: map.scene, text: '' };
      labels.push(tr.label);
      setTrainLabel(tr, d);
      return tr;
    }
    function removeTrain(tr) {
      trainsRoot.remove(tr.g);
      tr.halo.material.dispose(); tr.glow.material.dispose(); if (tr.tglow) tr.tglow.material.dispose(); // agL: wyciek materiałów
      tr.cars.forEach(k => { const i = pickables.indexOf(k.node.userData.pick); if (i >= 0) pickables.splice(i, 1); });
      (tr.photos || []).forEach(p => { const i = pickables.indexOf(p.mesh); if (i >= 0) pickables.splice(i, 1); p.mat.dispose(); p.lamps.forEach(s => s.material.dispose()); });
      map.scene.remove(tr.label.sprite);
      if (tr.label.sprite.material.map) tr.label.sprite.material.map.dispose();
      tr.label.sprite.material.dispose();
      labels.splice(labels.indexOf(tr.label), 1);
    }
    let moving = false, dirty = true, trainK = 1;
    /* kierunek jazdy na początku / końcu trasy (wektor jednostkowy w płaszczyźnie mapy) */
    function pathDir(from, to, end) {
      const P = path3D(from, to); if (!P || P.stationary || P.len < 2) return null;
      const s0 = end ? Math.max(0, P.len - 3) : 0, s1 = end ? P.len : Math.min(P.len, 3);
      const A = new T.Vector3(), B = new T.Vector3(); at(P, s0, A); at(P, s1, B);
      const dx = B.x - A.x, dz = B.z - A.z, n = Math.hypot(dx, dz) || 1; return [dx / n, dz / n];
    }
    let updLast = 0, updNow = 0, updDt = 1000;
    function update(list) {
      const seen = new Set();
      { const n = performance.now(); updDt = updLast ? clamp(n - updLast, 200, 2500) : 1000; updLast = updNow = n; } // agL: odstęp między odczytami
      (list || []).forEach(d => {
        if (!d || d.id == null) return;
        seen.add(d.id);
        let tr = trains.get(d.id);
        const series = d.series || d.veh || '';
        if (tr && (tr.series !== series || tr.rev !== !!d.rev || tr.kind !== (d.kind || ''))) { removeTrain(tr); trains.delete(d.id); tr = null; }
        if (!tr) { tr = makeTrain(d); trains.set(d.id, tr); }
        tr.d = d;
        setTrainLabel(tr, d);
        const stop = !!d.stopped;
        tr.halo.visible = stop;
        tr.cars.forEach(k => { if (k.node.userData.doors) k.node.userData.doors.visible = stop; });
        const P = path3D(d.from, d.to);
        if (!P) { tr.g.visible = false; tr.label.hidden = true; return; }
        tr.g.visible = true;
        tr.label.hidden = false;
        let s = P.stationary ? P.len - 1.0 : clamp(+d.frac || 0, 0, 1) * P.len;
        // postój: czoło wysunięte tak, by skład stał przy peronie (środek składu ≈ stacja)
        // agL: przesunięcie stosowane zawsze (nie tylko na postoju) – inaczej po postoju pośrednim skład cofał się o pół długości i dopiero ruszał
        if (!P.stationary) s = Math.min(P.len + 2, s + (tr.len * TS * trainK) / 2);
        if (tr.path !== P || Math.abs(s - tr.s) > 40) { tr.path = P; tr.s = tr.s0 = tr.target = s; tr.tU = 0; placeTrain(tr); }
        else { tr.s0 = tr.s; tr.tU = updNow; tr.dU = updDt; tr.target = s; if (stop) placeTrain(tr); } // agL: płynny ruch
      });
      trains.forEach((tr, id) => { if (!seen.has(id)) { removeTrain(tr); trains.delete(id); if (follow === id) follow = null; } });
      queueStops();
      dirty = true;
    }

    /* kilka składów stojących przy tym samym peronie (ta sama stacja, ten sam kierunek = ten sam tor):
       jeden za drugim, nigdy jeden w drugim. Stacja = miejsce faktycznego postoju (odjazd albo postój pośredni). */
    function queueStops() {
      const grp = {};
      trains.forEach(tr => {
        if (!tr.g.visible || !tr.path || !tr.d || !tr.d.stopped || tr.path.stationary) return;
        const st = (+tr.d.frac || 0) <= 1e-4 ? tr.d.from : (tr.d.atStation || '');
        if (!st) return;
        at(tr.path, tr.target, _c); at(tr.path, tr.target - 1, _b);
        let ux = _c.x - _b.x, uz = _c.z - _b.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
        const key = st + '|' + (Math.abs(ux) > Math.abs(uz) ? (ux > 0 ? 'E' : 'W') : (uz > 0 ? 'S' : 'N'));
        (grp[key] = grp[key] || []).push({ tr, hx: _c.x, hz: _c.z, ux, uz });
      });
      Object.values(grp).forEach(g => {
        if (g.length < 2) return;
        g.sort((p, q) => (p.tr.d.arr || 0) - (q.tr.d.arr || 0) || String(p.tr.id).localeCompare(String(q.tr.id)));
        const L0 = g[0];
        let back = L0.tr.len * TS * trainK + 0.6 * trainK;
        for (let i = 1; i < g.length; i++) {
          const tr = g[i].tr, L = tr.len * TS * trainK;
          const px = L0.hx - L0.ux * back, pz = L0.hz - L0.uz * back;
          // punkt na własnej trasie składu najbliżej miejsca za poprzednikiem
          let best = tr.target, bd = Infinity;
          for (let s = Math.max(0, tr.target - back - 4 * L); s <= Math.min(tr.path.len + 2, tr.target + back + L); s += 0.25) {
            at(tr.path, s, _a); const dd = (_a.x - px) ** 2 + (_a.z - pz) ** 2;
            if (dd < bd) { bd = dd; best = s; }
          }
          if (bd < 4) { tr.target = tr.s = tr.s0 = best; tr.tU = 0; placeTrain(tr); }
          back += L + 0.6 * trainK;
        }
      });
    }
    // zaplecze – pojazdy
    function setDepot(list) {
      while (depotVeh.children.length) {
        const c = depotVeh.children.pop();
        c.traverse(o => { if (o.userData && o.userData.pick) { const i = pickables.indexOf(o.userData.pick); if (i >= 0) pickables.splice(i, 1); } });
      }
      depotLabels.splice(0).forEach(L => { dep.scene.remove(L.sprite); L.sprite.material.map.dispose(); labels.splice(labels.indexOf(L), 1); });
      const fill = {};
      (list || []).forEach(v => {
        const tr = clamp(Math.round(+v.track || 1), 1, 8);
        const cs = consist(v.series || v.number || '');
        const fk = v.status === 'fuel' && tr >= 7 ? 'f' + tr : tr;
        const start = fk === tr ? 108 : -18 + 12;
        const head = start - (fill[fk] || 0);
        fill[fk] = (fill[fk] || 0) + cs.len + 6;
        const st = STATUS[v.status] || STATUS.ok;
        const tag = { depot: v };
        cs.cars.forEach(c => {
          const node = buildCar(c, tag);
          node.position.set(head - c.off, 0.62, TRZ(tr));
          depotVeh.add(node);
          pickables.push(node.userData.pick);
        });
        const mk = new T.Mesh(new T.PlaneGeometry(cs.len + 1, 1.0), new T.MeshBasicMaterial({ color: st[0], transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false }));
        mk.rotation.x = -Math.PI / 2;
        mk.position.set(head - cs.len / 2, 0.06, TRZ(tr) + 2.55);
        depotVeh.add(mk);
        const L = addLabel(dep.scene, v.number || cs.units[0].s.name, new T.Vector3((head - cs.len / 2) * TS, 6.2 * TS, TRZ(tr) * TS), 4 + ({ repair: 0.4, p1: 0.3, fuel: 0.2 }[v.status] || 0), { size: 12, bold: true, bg: 'rgba(17,24,39,.9)', fg: '#fff', bar: st[0], sub: st[1], tail: true }, { depot: v });
        depotLabels.push(L);
      });
      dirty = true;
    }

    /* ====================== KAMERA ====================== */
    const views = {
      map: { target: (() => { const g = NET.byId.gdy, s = NET.byId.sop || g; return new T.Vector3((g.x + s.x) / 2 - 500 + 10, 0, (g.y + s.y) / 2 - 400); })(), theta: -0.22, phi: 1.12, radius: 230, min: 2.2, max: 3200 },
      depot: { target: new T.Vector3(5, 0, 1), theta: 0.6, phi: 0.98, radius: 36, min: 4, max: 160 }
    };
    const home = { map: JSON.parse(JSON.stringify(views.map)), depot: JSON.parse(JSON.stringify(views.depot)) };
    let viewName = 'map', V = views.map;
    const cur = { target: V.target.clone(), theta: V.theta, phi: V.phi, radius: V.radius };
    let follow = null, followMode = 'orbit', selected = null;
    function applyCam() {
      const sp = Math.sin(cur.phi);
      camera.position.set(cur.target.x + cur.radius * sp * Math.sin(cur.theta), cur.target.y + cur.radius * Math.cos(cur.phi), cur.target.z + cur.radius * sp * Math.cos(cur.theta));
      camera.lookAt(cur.target);
      if (viewName === 'map') {
        const [mx, mz] = M2(camera.position.x, camera.position.z);
        const gy = mx > -2000 && mx < 3000 && mz > -300 && mz < 3000 ? H(mx, mz) : 0;
        const lift = Math.min(2, 0.35 + cur.radius * 0.12); if (camera.position.y < gy + lift) { camera.position.y = gy + lift; camera.lookAt(cur.target); }
      }
    }
    function camStep(dt) {
      const k = 1 - Math.exp(-dt * 9);
      const ft = follow != null && viewName === 'map' ? trains.get(follow) : null;
      if (ft && ft.pos) {
        V.target.set(ft.pos.x, ft.pos.y + (followMode === 'chase' ? 0.8 * trainK : 0), ft.pos.z);
        if (followMode === 'chase' && ft.heading != null) {
          // kamera za pociągiem, patrząca w kierunku jazdy (θ odwijane do najbliższego)
          let th = Math.atan2(-Math.cos(ft.heading), Math.sin(ft.heading));
          while (th - V.theta > Math.PI) th -= Math.PI * 2;
          while (th - V.theta < -Math.PI) th += Math.PI * 2;
          V.theta += (th - V.theta) * (1 - Math.exp(-dt * 2.5));
        }
      }
      let d = 0;
      d += cur.target.distanceTo(V.target) / Math.max(1, cur.radius) + Math.abs(cur.theta - V.theta) + Math.abs(cur.phi - V.phi) + Math.abs(cur.radius - V.radius) / cur.radius;
      if (d < 1e-4) { camStep.v = null; camStep.fly = false; return false; }
      // agO: płynny „sprężynowy” dojazd kamery (łagodny start i hamowanie, bez szarpnięcia); daleki skok = spokojny przelot
      const cv0 = camStep.v || (camStep.v = { x: 0, y: 0, z: 0, th: 0, ph: 0, r: 0 });
      const still = Math.abs(cv0.x) + Math.abs(cv0.z) + Math.abs(cv0.r) < 1e-3;
      if (still) camStep.fly = cur.target.distanceTo(V.target) / Math.max(1, cur.radius) > 1.2 || Math.abs(cur.radius - V.radius) / cur.radius > 1;
      const st = ft ? 0.14 : camStep.fly ? 0.38 : 0.11;
      const sd = (c, t, key) => { const om = 2 / st, x = om * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch = c - t, tmp = (cv0[key] + om * ch) * dt; cv0[key] = (cv0[key] - om * tmp) * e; return t + (ch + tmp) * e; };
      if (!(dt > 0)) { cur.target.lerp(V.target, k); return true; }
      cur.target.set(sd(cur.target.x, V.target.x, 'x'), sd(cur.target.y, V.target.y, 'y'), sd(cur.target.z, V.target.z, 'z'));
      cur.theta = sd(cur.theta, V.theta, 'th');
      cur.phi = sd(cur.phi, V.phi, 'ph');
      cur.radius = Math.max(1, sd(cur.radius, V.radius, 'r'));
      return true;
    }
    function groundAt(v) {
      if (viewName !== 'map') return 0;
      const [mx, mz] = M2(v.x, v.z);
      return Math.max(0, mx > -2000 && mx < 3000 && mz > -300 && mz < 3000 ? H(mx, mz) : 0);
    }
    function pan(dx, dy) {
      // 1 px ekranu = tyle jednostek terenu → mapa „trzyma się” kursora
      const s = (2 * V.radius * Math.tan((camera.fov || 45) * Math.PI / 360)) / Math.max(200, cv.clientHeight || 600);
      dy *= 1 + V.phi * 0.9;
      const c = Math.cos(V.theta), n = Math.sin(V.theta);
      // prawo = (cos, -sin), przód = (-sin, -cos)
      V.target.x += (-dx * c - dy * n) * s;
      V.target.z += (dx * n - dy * c) * s;
      // granice przesuwania wg zasięgu wszystkich stacji (Słupsk, Łeba, Chojnice…)
      { const BB = NET.bbox || [0, 0, 1000, 800]; V.target.x = clamp(V.target.x, Math.min(-560, BB[0] - 500 - 120), Math.max(620, BB[2] - 500 + 120)); V.target.z = clamp(V.target.z, Math.min(-460, BB[1] - 400 - 120), Math.max(520, BB[3] - 400 + 120)); }
      V.target.y = groundAt(V.target);
      follow = null;
    }
    function zoom(f) { V.radius = clamp(V.radius * f, V.min, V.max); }

    // ------ interakcja ------
    let drag = null, lastMove = null;
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function pick(e) {
      const r = cv.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const list = pickables.filter(o => (viewName === 'map' ? !o.userData.depot : !!o.userData.depot));
      const hit = ray.intersectObjects(list, false)[0];
      if (!hit) return null;
      const u = hit.object.userData;
      if (u.depot) return u.depot;
      const tr = trains.get(u.train);
      return tr ? tr.d : null;
    }
    const onDown = e => {
      cv.focus({ preventScroll: true });
      drag = { b: e.button, x: e.clientX, y: e.clientY };
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
    };
    const onMove = e => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY;
        // lewy przycisk = przesuwanie mapy (chwyć i przeciągnij), prawy / środkowy lub Shift = obrót i pochylenie
        if (drag.b === 0 && !e.shiftKey && !e.ctrlKey) pan(dx, dy);
        else { V.theta -= dx * 0.006; V.phi = clamp(V.phi - dy * 0.005, 0.12, 1.45); }
        return;
      }
      lastMove = e;
    };
    let hoverObj = null;
    function doHover() {
      if (!lastMove) return;
      const e = lastMove;
      lastMove = null;
      const p = pick(e);
      if (p !== hoverObj) { hoverObj = p; cv.style.cursor = p ? 'pointer' : 'grab'; if (opts.onHover) opts.onHover(p, e); }
      else if (p && opts.onHover) opts.onHover(p, e);
    }
    const onUp = e => { drag = null; cv.style.cursor = hoverObj ? 'pointer' : 'grab'; try { cv.releasePointerCapture(e.pointerId); } catch (_) { /* */ } };
    const onWheel = e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); };
    const onDbl = e => {
      const p = pick(e);
      if (!p) return;
      if (p.id != null && trains.has(p.id)) focusTrain(p.id);
      if (opts.onPick) opts.onPick(p, e);
    };
    const onLeave = e => { if (hoverObj && opts.onHover) opts.onHover(null, e); hoverObj = null; };
    const onKey = e => {
      const tg = e.target, tn = tg && tg.tagName;
      if (e.ctrlKey || e.metaKey || e.altKey || tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT' || (tg && tg.isContentEditable)) return;
      const k = e.key.toLowerCase(), s = V.radius * 0.08;
      const fx = Math.sin(V.theta), fz = Math.cos(V.theta);
      if (k === 'arrowup' || k === 'w') { V.target.x -= fx * s; V.target.z -= fz * s; follow = null; }
      else if (k === 'arrowdown' || k === 's') { V.target.x += fx * s; V.target.z += fz * s; follow = null; }
      else if (k === 'arrowleft' || k === 'a') { V.target.x -= fz * s; V.target.z += fx * s; follow = null; }
      else if (k === 'arrowright' || k === 'd') { V.target.x += fz * s; V.target.z -= fx * s; follow = null; }
      else if (k === 'pageup') V.phi = clamp(V.phi - 0.08, 0.12, 1.45);
      else if (k === 'pagedown') V.phi = clamp(V.phi + 0.08, 0.12, 1.45);
      else if (k === 'escape') { follow = null; }
      else if (k === 'c') { if (selected != null) setFollow(selected, followMode === 'chase' ? 'orbit' : 'chase'); }
      else if (k === 'q') V.theta += 0.12;
      else if (k === 'e') V.theta -= 0.12;
      else if (k === '+' || k === '=') zoom(0.8);
      else if (k === '-' || k === '_') zoom(1.25);
      else if (k === 'r') { const h = home[viewName]; V.target.set(h.target.x, h.target.y, h.target.z); V.theta = h.theta; V.phi = h.phi; V.radius = h.radius; follow = null; }
      else if (k === 'f') { if (selected != null && viewName === 'map') { if (follow != null) follow = null; else setFollow(selected, followMode); } }
      else return;
      V.target.y = groundAt(V.target);
      e.preventDefault();
    };
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('wheel', onWheel, { passive: false });
    cv.addEventListener('dblclick', onDbl);
    cv.addEventListener('keydown', onKey);
    cv.addEventListener('contextmenu', e => e.preventDefault());

    function focusStation(name) {
      const s = NET.station(name);
      if (!s) return false;
      if (viewName !== 'map') setView('map');
      const [x, z] = W2(s.x, s.y);
      V.target.set(x, tyW(x, z), z);
      V.radius = 55;
      V.phi = Math.min(V.phi, 1.0);
      follow = null;
      return true;
    }
    function setFollow(id, mode, radius) {
      const tr = trains.get(id);
      if (!tr) return false;
      if (viewName !== 'map') setView('map');
      selected = id;
      follow = id;
      followMode = mode === 'chase' ? 'chase' : 'orbit';
      if (followMode === 'chase') { V.radius = radius || 11; V.phi = 1.22; }
      else V.radius = radius || Math.min(V.radius, 45);
      dirty = true;
      return true;
    }
    function focusTrain(id, radius) { return setFollow(id, 'orbit', radius); }
    function highlight() {
      trains.forEach(tr => tr.cars.forEach(k => { k.node.userData.pick.material = k.c.mat; }));
      dirty = true;
    }
    function setView(v) {
      if (!views[v] || v === viewName) return;
      viewName = v;
      V = views[v];
      cur.target.copy(V.target); cur.theta = V.theta; cur.phi = V.phi; cur.radius = V.radius;
      follow = null;
      dirty = true;
    }

    /* ====================== POGODA (dane online z WX – weather.js) ====================== */
    const WXS = { cloud: 0, rain: 0, snow: 0, vis: 30000, wind: 0, dir: 270, thunder: false, on: false };
    const PN = 9000; const pPos = new Float32Array(PN * 2 * 3); const pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3));
    const rainMat = new T.LineBasicMaterial({ color: 0xaec4d8, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
    const flakeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(16, 16, 15, 0, 7); x.fill(); const t = new T.CanvasTexture(c); return t; })();
    const snowMat = new T.PointsMaterial({ color: 0xffffff, size: 1, map: flakeTex, alphaTest: 0.02, transparent: true, opacity: 0.95, depthWrite: false, fog: false, sizeAttenuation: true });
    const rainObj = new T.LineSegments(pGeo, rainMat), snowGeo = new T.BufferGeometry(); const sPos = new Float32Array(PN * 3); snowGeo.setAttribute('position', new T.BufferAttribute(sPos, 3));
    const snowObj = new T.Points(snowGeo, snowMat); rainObj.frustumCulled = snowObj.frustumCulled = false; rainObj.visible = snowObj.visible = false; rainObj.renderOrder = snowObj.renderOrder = 30;
    map.scene.add(rainObj, snowObj);
    const seed = new Float32Array(PN * 3); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    let flash = 0, nextFlash = 0, wxT = 0;
    function setWeather(w) {
      Object.assign(WXS, w || {}, { on: !!w });
      if (!w) { WXS.cloud = 0; WXS.rain = 0; WXS.snow = 0; WXS.vis = 30000; WXS.wind = 0; WXS.thunder = false; }
      setClock(clockMin);
    }
    function wxStep(dt, now) {
      const prec = WXS.on && (WXS.rain > 0.02 || WXS.snow > 0.01); const snowy = WXS.snow > 0.01 && WXS.snow * 7 >= WXS.rain;
      rainObj.visible = prec && !snowy && viewName === 'map'; snowObj.visible = prec && snowy && viewName === 'map';
      if (WXS.thunder && viewName === 'map') { if (now > nextFlash) { flash = 1; nextFlash = now + 4000 + Math.random() * 11000; } }
      if (flash > 0) { flash = Math.max(0, flash - dt * 2.8); map.hemi.intensity = lerp(1.0, 1.5, nightF) + flash * 6 * (Math.random() > 0.3 ? 1 : 0.3); if (!flash) setClock(clockMin); }
      if (!prec || viewName !== 'map') return prec || flash > 0;
      wxT += dt;
      const R = clamp(cur.radius, 12, 1400), Bx = clamp(R * 1.7, 40, 1600), H = clamp(R * 0.85, 25, 700);
      const tx = cur.target.x, tz = cur.target.z, ty = cur.target.y;
      const ang = ((WXS.dir + 180) * Math.PI) / 180, ws = clamp(WXS.wind / 50, 0, 1.6); const wx = Math.sin(ang) * ws, wz = -Math.cos(ang) * ws;
      if (!snowy) {
        const n = Math.round(clamp(800 + WXS.rain * 1400, 800, PN)); const len = H * 0.05; const sp = H * 1.4;
        for (let i = 0; i < n; i++) { const fx = seed[i * 3], fz = seed[i * 3 + 1], fy = seed[i * 3 + 2];
          const y = ((fy * H - wxT * sp) % H + H) % H; const off = (H - y) / H;
          const x = tx + ((fx + wx * off * 0.25 + 10) % 1 - 0.5) * Bx, z = tz + ((fz + wz * off * 0.25 + 10) % 1 - 0.5) * Bx, yy = ty + y;
          const k = i * 6; pPos[k] = x; pPos[k + 1] = yy; pPos[k + 2] = z; pPos[k + 3] = x - wx * len * 0.6; pPos[k + 4] = yy + len; pPos[k + 5] = z - wz * len * 0.6; }
        pGeo.setDrawRange(0, n * 2); pGeo.attributes.position.needsUpdate = true; rainMat.opacity = clamp(0.3 + WXS.rain * 0.08, 0.3, 0.7) * (0.6 + 0.4 * (1 - nightF));
      } else {
        const n = Math.round(clamp(1500 + WXS.snow * 2500, 1500, PN)); const sp = H * 0.16;
        for (let i = 0; i < n; i++) { const fx = seed[i * 3], fz = seed[i * 3 + 1], fy = seed[i * 3 + 2];
          const y = ((fy * H - wxT * sp * (0.7 + fx * 0.6)) % H + H) % H; const off = (H - y) / H; const wob = Math.sin(wxT * 1.3 + i) * 0.004;
          sPos[i * 3] = tx + ((fx + wx * off * 0.5 + wob + 10) % 1 - 0.5) * Bx; sPos[i * 3 + 1] = ty + y; sPos[i * 3 + 2] = tz + ((fz + wz * off * 0.5 + 10) % 1 - 0.5) * Bx; }
        snowGeo.setDrawRange(0, n); snowGeo.attributes.position.needsUpdate = true; snowMat.size = clamp(R * 0.0045, 0.1, 4.5);
      }
      return true;
    }

    /* ====================== ZEGAR / OŚWIETLENIE ====================== */
    let clockMin = 12 * 60, sky = null, envTex = null, lastEnvMin = -999, nightF = 0;
    function setClock(min) {
      clockMin = ((+min % 1440) + 1440) % 1440;
      sky = skyState(clockMin);
      nightF = sky.night;
      // pogoda: zachmurzenie przyciemnia i szarzeje niebo, słabsze słońce, mgła/opady szarzą horyzont
      const cl = WXS.on ? clamp(WXS.cloud + (WXS.rain > 0.1 || WXS.snow > 0.05 ? 0.15 : 0), 0, 1) : 0; const gloom = cl * (1 - sky.night * 0.6);
      if (gloom > 0) { const grey = new T.Color('#8a949e').multiplyScalar(1 - sky.night * 0.85); ['top', 'hor', 'gnd', 'hemiS'].forEach(k => sky[k].lerp(grey.clone().multiplyScalar(k === 'top' ? 0.85 : 1), gloom * (k === 'top' ? 0.8 : 0.65))); sky.sun.lerp(new T.Color('#c9cfd6'), gloom * 0.7); }
      sky.cloud = cl;
      if (SZ) try { SZ.update(WXS); } catch (e) { } // agQ: pora roku wg daty mapy + śnieg z pogody
      [map, dep].forEach(E => {
        const u = E.sky.material.uniforms;
        u.top.value.copy(sky.top); u.hor.value.copy(sky.hor); u.gnd.value.copy(E === map ? sky.hor : sky.gnd); u.sunDir.value.copy(sky.sunDir); u.sunCol.value.copy(sky.sun).multiplyScalar(1 - sky.night); u.night.value = sky.night; u.cloud.value = sky.cloud || 0;
        E.sun.color.copy(sky.sun);
        E.sun.intensity = lerp(2.7 * (0.35 + 0.65 * sstep(-2, 25, sky.elev)), 0.7, sky.night) * (1 - 0.72 * (sky.cloud || 0));
        E.hemi.color.copy(sky.hemiS);
        E.hemi.groundColor.copy(sky.hemiG);
        E.hemi.intensity = lerp(1.0, 1.5, sky.night) + 0.3 * (1 - sstep(4, 30, sky.elev)) * (1 - sky.night); // agO: niskie (zimowe) słońce – miększe, jaśniejsze tło
        E.scene.fog.color.copy(sky.hor);
        E.lamps.forEach(g => (g.visible = sky.night > 0.15, g.material.opacity = sky.night));
        E.night.forEach(m => (m.material.opacity = 0.55 * sky.night));
        E.glows.forEach(g => (g.material.opacity = 0.35 + 0.65 * sky.night));
      });
      litMats.forEach(m => (m.emissiveIntensity = (m.userData.lit || 1.6) * sstep(0.2, 0.9, sky.night)));
      renderer.toneMappingExposure = lerp(0.82, 1.35, sky.night);
      trains.forEach(tr => { tr.glow.material.opacity = 0.15 + 0.85 * sky.night; if (tr.tglow) tr.tglow.material.opacity = 0.9 * sky.night; });
      if (Math.abs(clockMin - lastEnvMin) >= 5 || !envTex) {
        lastEnvMin = clockMin;
        const u = envSky.material.uniforms, s0 = map.sky.material.uniforms;
        for (const k in u) u[k].value = s0[k].value.clone ? s0[k].value.clone() : s0[k].value;
        const rt = pmrem.fromScene(envScene, 0, 0.1, 2000);
        if (envTex) envTex.dispose();
        envTex = rt;
        map.scene.environment = dep.scene.environment = rt.texture;
      }
      dirty = true;
    }

    /* ====================== RENDER ====================== */
    const vp = { w: 1, h: 1 };
    /* ---- jakość adaptacyjna: gdy klatki się tną – mniejsza rozdzielczość, potem bez cieni; gdy jest zapas – z powrotem ---- */
    const QA = { n: 0, pn: -9, max: Math.min(2, window.devicePixelRatio || 1), pr: Math.min(2, window.devicePixelRatio || 1), ema: 16, prev: 0, t: 0, shadows: true, lvl: 0 };
    QA.min = Math.min(QA.max, 0.75); // niżej podpisy stacji robią się nieczytelne
    function qaApply() { renderer.setPixelRatio(QA.pr); [map, dep].forEach(E => { if (E && E.sun) E.sun.castShadow = QA.shadows; }); resize(); }
    function qaStep(now) {
      // mierzymy tylko ciągłe renderowanie (klatka po klatce), przerwy bez ruchu nie liczą się
      if (QA.prev && QA.n === QA.pn + 1) { const ft = Math.min(500, now - QA.prev); QA.ema += (ft - QA.ema) * 0.15; }
      QA.prev = now; QA.pn = QA.n;
      if (now - QA.t < 2000) return;
      if (QA.ema > 42 && (QA.pr > QA.min + 0.01 || QA.shadows)) { // < ~24 kl./s
        if (QA.upT && now - QA.upT < 12000) QA.noUp = true; // podniesienie jakości od razu znów cięło – zostań na niższej (bez migania)
        QA.t = now;
        if (QA.pr > QA.min + 0.01) QA.pr = Math.max(QA.min, Math.round((QA.pr - 0.25) * 100) / 100); else QA.shadows = false;
        QA.lvl++; QA.ema = 30; qaApply();
      } else if (QA.ema < 20 && (QA.pr < QA.max - 0.01 || !QA.shadows) && now - QA.t > 6000 && !QA.noUp) { // zapas – podnieś jakość
        QA.t = now; QA.upT = now;
        if (!QA.shadows) QA.shadows = true; else QA.pr = Math.min(QA.max, Math.round((QA.pr + 0.25) * 100) / 100);
        QA.lvl = Math.max(0, QA.lvl - 1); QA.ema = 25; qaApply();
      }
    }
    function resize() {
      const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
      vp.w = w; vp.h = h; layoutLabels._ov = null;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      dirty = true;
    }
    const _p = new T.Vector3();
    function layoutLabels(E) {
      const k = (2 * Math.tan((camera.fov * Math.PI) / 360)) / vp.h;
      const act = labels.filter(L => L.scene === E.scene && !L.hidden);
      const boxes = [];
      act.forEach(L => {
        _p.copy(L.sprite.position).project(camera);
        L.sx = (_p.x * 0.5 + 0.5) * vp.w; L.sy = (-_p.y * 0.5 + 0.5) * vp.h; L.z = _p.z;
        const sel = L.obj && L.obj.train != null && L.obj.train === selected;
        L.p = (sel || L.fixed ? 100 : 0) + L.pri - (L.z > 0.9999 ? 0 : L.z * 0.5);
      });
      act.sort((a, b) => b.p - a.p);
      const dist = camera.position.distanceTo(cur.target);
      // agO: nakładki HTML na mapie (np. karta pogody) – podpisy pod nimi chowane, jak w nawigacji
      const nowT = performance.now();
      if (!layoutLabels._ov || nowT - layoutLabels._ovT > 500) {
        layoutLabels._ovT = nowT; const cr = container.getBoundingClientRect();
        // widoczny fragment płótna (przodkowie z overflow≠visible i okno mogą je przycinać)
        let x0 = 0, y0 = 0, x1 = vp.w, y1 = vp.h;
        for (let e = container.parentElement; e && e !== document.body; e = e.parentElement) {
          if (getComputedStyle(e).overflow === 'visible') continue;
          const r = e.getBoundingClientRect(); x0 = Math.max(x0, r.left - cr.left); y0 = Math.max(y0, r.top - cr.top); x1 = Math.min(x1, r.right - cr.left); y1 = Math.min(y1, r.bottom - cr.top);
        }
        x1 = Math.min(x1, innerWidth - cr.left); y1 = Math.min(y1, innerHeight - cr.top);
        layoutLabels._clip = x1 - x0 > 50 && y1 - y0 > 50 ? [x0, y0, x1, y1] : [0, 0, vp.w, vp.h];
        layoutLabels._ov = [...container.children].filter(e => e !== cv && e.offsetParent !== null).map(e => { const r = e.getBoundingClientRect(); return { x: r.left - cr.left, y: r.top - cr.top, w: r.width, h: r.height }; }).filter(b => b.w > 0 && b.h > 0);
      }
      boxes.push(...layoutLabels._ov);
      const M = 3; // margines od krawędzi widoku
      act.forEach(L => {
        L.sprite.scale.set(L.w * k, L.h * k, 1);
        // agO: podpis nigdy nie jest ucięty krawędzią – podpis stacji dosuwany do krawędzi (gdy jej punkt jest w kadrze), pozostałe chowane
        const [X0, Y0, X1, Y1] = layoutLabels._clip;
        let vis = L.z < 1 && L.sx >= X0 && L.sx <= X1 && L.sy - L.h >= Y0 + M && L.sy <= Y1 - M;
        let cx = L.sx;
        if (vis && !L.fixed) {
          const lo = X0 + M + L.w / 2, hi = X1 - M - L.w / 2;
          if (L.obj && L.obj.train != null) { if (cx < lo || cx > hi) vis = false; }
          else cx = hi < lo ? (X0 + X1) / 2 : clamp(cx, lo, hi);
        }
        L.sprite.center.x = 0.5 - (cx - L.sx) / L.w; L.cx = cx;
        if (vis && L.pri === 1 && dist > 420) vis = false;
        if (vis) {
          const b = { x: cx - L.w / 2 - 2, y: L.sy - L.h - 2, w: L.w + 4, h: L.h + 4 };
          if (!L.fixed && boxes.some(q => b.x < q.x + q.w && q.x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h)) vis = false;
          else boxes.push(b);
        }
        L.tv = vis ? 1 : 0;
      });
    }
    function fadeLabels(E, dt) {
      let any = false;
      const k = 1 - Math.exp(-dt * 12);
      labels.forEach(L => {
        if (L.scene !== E.scene) return;
        if (L.hidden) L.tv = 0;
        if (L.a == null) L.a = 0;
        const d = (L.tv || 0) - L.a;
        if (Math.abs(d) > 0.02) { L.a += d * k; any = true; } else L.a = L.tv || 0;
        L.sprite.material.opacity = L.a;
        L.sprite.visible = L.a > 0.02;
      });
      return any;
    }
    let fading = true, lastDt = 0.016;
    let raf = 0, last = performance.now(), lastRender = 0, alive = true;
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame); QA.n++;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (document.hidden || !container.isConnected) { QA.prev = 0; return; } if (frame._hid && now - frame._chk < 400) { QA.prev = 0; return; } frame._chk = now; frame._hid = container.offsetParent === null; if (frame._hid) { QA.prev = 0; return; } // widok ukryty – bez renderowania (oszczędność GPU/CPU)
      let anim = camStep(dt);
      moving = false;
      const nk = viewName === 'map' ? clamp(cur.radius / 260, 1, 3.2) : 1; // z bliska skala 1:1 (perony, tory), powiększenie dopiero z daleka
      if (Math.abs(nk - trainK) > 0.01) { trainK = nk; trains.forEach(placeTrain); queueStops(); }
      if (viewName === 'map') trains.forEach(tr => {
        if (!tr.path) return;
        const df = tr.target - tr.s;
        if (Math.abs(df) > 0.002) { if (tr.tU) { const k = clamp((now - tr.tU) / tr.dU, 0, 1); tr.s = tr.s0 + (tr.target - tr.s0) * k; } else tr.s += df * (1 - Math.exp(-dt * 3)); placeTrain(tr); moving = true; } // agL: stała prędkość między odczytami
      });
      doHover();
      const wxAnim = wxStep(dt, now);
      const idle = now - lastRender > 100;
      lastDt = dt;
      if (!(anim || moving || dirty || fading || wxAnim || (idle && viewName === 'map'))) return;
      const st = selected != null && trains.get(selected);
      selG.visible = !!(st && st.pos && st.g.visible && !(follow === selected && followMode === 'chase'));
      if (selG.visible) {
        const c0 = st.cars[Math.floor((st.cars.length - 1) / 2)].node;
        selG.position.set(st.pos.x, st.pos.y + 0.04, st.pos.z);
        selG.rotation.y = c0.rotation.y;
        const ts = TS * trainK;
        selRing.scale.set((st.len * ts) / 2 + 1.2 * trainK, 1.6 * trainK, 1);
        selRing.material.opacity = 0.55 + 0.4 * Math.sin(now / 260);
      }
      qaStep(now);
      lastRender = now;
      dirty = false;
      uTime.value += Math.min(0.1, dt || 0.016) * (WXS.on ? 0.7 + clamp(WXS.wind / 30, 0, 2.2) : 1);
      // bliska / daleka płaszczyzna kamery zależna od przybliżenia (ostro z bliska, cała sieć z daleka)
      { const nr = clamp(cur.radius * 0.03, 0.05, 2), fr = Math.max(1200, cur.radius * 6 + 800); if (camera.near !== nr || camera.far !== fr) { camera.near = nr; camera.far = fr; camera.updateProjectionMatrix(); } }
      applyCam();
      orientPhotos();
      const E = viewName === 'map' ? map : dep;
      E.sky.position.copy(camera.position);
      E.sky.scale.setScalar(camera.far * 0.9 / 1000);
      // cień podąża za celem kamery
      const r = clamp(cur.radius * 0.95, 16, 400);
      const sd = sky ? sky.lightDir : new T.Vector3(0.4, 0.8, 0.3);
      E.sun.target.position.copy(cur.target);
      E.sun.position.copy(cur.target).addScaledVector(sd, r * 2);
      const sc = E.sun.shadow.camera;
      sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = 0.5; sc.far = r * 4.5;
      sc.updateProjectionMatrix();
      E.sun.shadow.bias = -0.0002 - r * 0.000004;
      const visK = WXS.on && E === map ? clamp(WXS.vis / 20000, 0.04, 1) : 1; // widoczność z pomiaru (m) – mgła, opady
      E.scene.fog.near = cur.radius * (visK < 1 ? 0.3 + 1.3 * visK : 1.6);
      E.scene.fog.far = (cur.radius * 5 + 500) * visK + cur.radius * 1.2 * (1 - visK);
      layoutLabels(E);
      fading = fadeLabels(E, Math.min(0.1, (now - (frame.lr || now - 16)) / 1000));
      frame.lr = now;
      renderer.render(E.scene, camera);
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(container);
    window.addEventListener('resize', resize);
    resize();
    setClock(opts.clock != null ? opts.clock : 12 * 60);
    applyCam();
    raf = requestAnimationFrame(frame);

    return {
      update,
      setClock,
      quality: () => ({ pr: QA.pr, max: QA.max, shadows: QA.shadows, fps: Math.round(1000 / QA.ema) }),
      /* przygotowanie w tle: kompilacja shaderów sceny bez pokazywania (pierwsze wejście bez przycięcia) */
      warm() { try { renderer.compile(map.scene, camera); if (dep && dep.scene) renderer.compile(dep.scene, camera); } catch (e) { } },
      setDepot,
      pathDir,
      zoomBy(f) { zoom(f); dirty = true; },
      focusStation,
      focusTrain,
      follow: (id, mode, radius) => setFollow(id, mode || 'orbit', radius),
      unfollow() { follow = null; dirty = true; },
      /** ustawienie kamery: {target:[x,y,z]|stacja, theta, phi, radius}; wartości pominięte bez zmian */
      setCamera(o) {
        o = o || {};
        if (Array.isArray(o.target)) V.target.set(o.target[0], o.target[1], o.target[2]);
        if (o.theta != null) V.theta = o.theta;
        if (o.phi != null) V.phi = clamp(o.phi, 0.12, 1.45);
        if (o.radius != null) V.radius = clamp(o.radius, V.min, V.max);
        if (o.instant) { cur.target.copy(V.target); cur.theta = V.theta; cur.phi = V.phi; cur.radius = V.radius; }
        follow = null;
        dirty = true;
      },
      get following() { return follow != null ? { id: follow, mode: followMode } : null; },
      setView,
      setWeather,
      season: () => SZ && SZ.state,
      get weather() { return Object.assign({}, WXS); },
      /** cel kamery w układzie mapy (x,y jak NET) – do wyboru najbliższej stacji pogodowej */
      targetXY() { const [x, y] = M2(cur.target.x, cur.target.z); return { x, y, radius: cur.radius }; },
      get view() { return viewName; },
      resize,
      select(id) { selected = id; dirty = true; },
      _debug: () => ({ lbl: labels.filter(L => L.scene === map.scene && L.tv).map(L => ({ t: L.text, x: L.cx, y: L.sy, w: L.w, h: L.h })), clip: layoutLabels._clip, ov: layoutLabels._ov, cur: { x: cur.target.x, z: cur.target.z, r: cur.radius }, sun: sunDay, trains: [...trains.values()].map(t => [t.id, !!t.path, t.g.visible, t.pos && t.pos.toArray().map(v => +v.toFixed(1)), t.heading]), labels: labels.slice(0, 50).map(L => [L.text, L.sprite.visible, +(L.sx || 0).toFixed(0), +(L.sy || 0).toFixed(0), L.z && +L.z.toFixed(4), L.sprite.scale.x.toExponential(2)]), cam: camera.position.toArray(), scene: map.scene, dirty: () => (dirty = true) }),
      dispose() {
        alive = false;
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        window.removeEventListener('resize', resize);
        [map.scene, dep.scene].forEach(s => s.traverse(o => {
          if (o.geometry && !bodyGeoCacheHas(o.geometry) && o.geometry !== NUM_GEO) o.geometry.dispose();
          if (o.material && !litMats.has(o.material) && !Object.values(numMats).includes(o.material) && o.material !== UNDER_MAT && o.material !== LIGHT_MAT && o.material !== DOOR_MAT) { if (o.material.map && o.material.map !== GLOW) o.material.map.dispose(); o.material.dispose(); }
        }));
        if (envTex) envTex.dispose();
        pmrem.dispose();
        renderer.dispose();
        cv.remove();
      }
    };
  };
  function bodyGeoCacheHas(g) {
    for (const k in bodyGeoCache) if (bodyGeoCache[k] === g) return true;
    for (const k in unitCache) if (unitCache[k].cars.some(c => c.under === g || c.lights === g || c.doors === g)) return true;
    return g === BOX || g === CYL || g === CYL6;
  }
  /* ---------------- pojazd w 3D (karta pojazdu): obracany model jednostki w barwach serii ---------------- */
  GFX3D.showcase = function (el, series, opts) {
    opts = opts || {};
    const W = () => Math.max(200, el.clientWidth || 600), H = () => Math.max(160, el.clientHeight || 280);
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false }); } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W(), H());
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;cursor:grab;touch-action:none';
    el.appendChild(renderer.domElement);
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(28, W() / H(), 0.5, 1000);
    scene.add(new T.HemisphereLight(0xeef5ff, 0x8a7f6a, 1.15));
    const sun = new T.DirectionalLight(0xfff4e0, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    scene.add(sun, sun.target);
    const cs = consist(series);
    const len = Math.max(10, cs.len);
    const sc = sun.shadow.camera; sc.left = -len * 0.7; sc.right = len * 0.7; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = len * 3 + 80;
    sun.position.set(len * 0.35, 40, 30); sun.target.position.set(0, 0, 0);
    /* tor: podsypka, podkłady, szyny + cień na podłożu */
    const trackL = len + 60;
    const ground = new T.Mesh(new T.CircleGeometry(len * 0.9 + 14, 64), new T.ShadowMaterial({ opacity: 0.28 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const ballast = new T.Mesh(new T.BoxGeometry(trackL, 0.35, 3.6), new T.MeshStandardMaterial({ color: 0x8d8578, roughness: 1 }));
    ballast.position.y = 0.17; ballast.receiveShadow = true; scene.add(ballast);
    const sl = new T.InstancedMesh(new T.BoxGeometry(0.26, 0.16, 2.6), new T.MeshStandardMaterial({ color: 0x6b6259, roughness: 0.9 }), Math.ceil(trackL / 0.6));
    const m4 = new T.Matrix4();
    for (let i = 0; i < sl.count; i++) { m4.makeTranslation(-trackL / 2 + i * 0.6 + 0.3, 0.42, 0); sl.setMatrixAt(i, m4); }
    sl.receiveShadow = true; scene.add(sl);
    const railMat = new T.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.85, roughness: 0.35 });
    [-0.7175, 0.7175].forEach(z => { const r = new T.Mesh(new T.BoxGeometry(trackL, 0.16, 0.08), railMat); r.position.set(0, 0.58, z); r.castShadow = true; scene.add(r); });
    /* jednostka */
    const g = new T.Group();
    cs.cars.forEach(c => { const n = buildCar(c, {}); n.position.x = len / 2 - c.off; n.position.y = 0.0; n.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.add(n); });
    scene.add(g);
    { const bb = new T.Box3().setFromObject(g); g.position.x -= (bb.min.x + bb.max.x) / 2; g.position.z -= (bb.min.z + bb.max.z) / 2; }
    /* kamera – orbita: przeciągnij = obróć, kółko = przybliż, samo powoli się obraca */
    const V = { th: opts.theta != null ? opts.theta : 0.42, ph: 0.13, r: len * 0.78 + 6, auto: opts.auto !== false };
    const rMin = len * 0.25 + 4, rMax = len * 1.6 + 20;
    function place() { const y = 2.4; cam.position.set(Math.sin(V.th) * Math.cos(V.ph) * V.r, y + Math.sin(V.ph) * V.r, Math.cos(V.th) * Math.cos(V.ph) * V.r); cam.lookAt(0, y, 0); }
    let drag = null, idleT = 0, raf = 0, last = performance.now(), alive = true;
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, th: V.th, ph: V.ph }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; V.auto = false; });
    cv.addEventListener('pointermove', e => { if (!drag) return; V.th = drag.th - (e.clientX - drag.x) * 0.008; V.ph = clamp(drag.ph + (e.clientY - drag.y) * 0.005, 0.03, 1.2); });
    const up = () => { drag = null; cv.style.cursor = 'grab'; idleT = performance.now(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); V.r = clamp(V.r * (e.deltaY > 0 ? 1.1 : 0.9), rMin, rMax); }, { passive: false });
    cv.addEventListener('dblclick', () => { V.auto = !V.auto; });
    function frame(t) {
      if (!alive) return;
      if (!el.isConnected) { dispose(); return; }
      const dt = Math.min(0.1, (t - last) / 1000); last = t;
      if (!V.auto && !drag && idleT && t - idleT > 6000) V.auto = true;
      if (V.auto) V.th += dt * 0.22;
      const w = W(), hh = H();
      if (cv.width !== Math.round(w * renderer.getPixelRatio()) || cv.height !== Math.round(hh * renderer.getPixelRatio())) { renderer.setSize(w, hh); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
      place();
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    function dispose() {
      alive = false; cancelAnimationFrame(raf);
      [ground, ballast, sl].forEach(o => { o.geometry.dispose(); o.material.dispose(); }); railMat.dispose(); scene.children.forEach(o => { if (o.isMesh && o.geometry && o.material === railMat) o.geometry.dispose(); });
      try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { }
      if (cv.parentNode) cv.remove();
    }
    raf = requestAnimationFrame(frame);
    return { dispose, setAuto: a => { V.auto = !!a; }, get theta() { return V.th; } };
  };
  GFX3D.TS = TS;
})();
