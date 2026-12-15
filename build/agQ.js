/* agQ: mapa 3D – cztery pory roku wg daty z mapy (zima: śnieg i gołe drzewa, wiosna: świeża zieleń i kwitnące drzewa,
   lato: pełna zieleń, jesień: żółto-pomarańczowe liście), płynne przejścia ok. 2 tygodni; śnieg także gdy pogoda online
   podaje pokrywę śnieżną / opady śniegu. Bez przebudowy geometrii – tylko wspólne uniformy shaderów (gfx3d.js: SZ.patch/SZ.update). */
window.SEASON3D = (function () {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const U = { uSnow: { value: 0 }, uWin: { value: 0 }, uSpr: { value: 0 }, uSum: { value: 1 }, uAut: { value: 0 }, uBloom: { value: 0 } };
  const MD = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const doyOf = d => MD[d.getMonth()] + d.getDate(); // 1..365 (29 II = 1 III)
  // środki przejść (dzień roku), każde trwa ~14 dni: zima→wiosna 10 III, wiosna→lato 1 VI, lato→jesień 17 IX, jesień→zima 27 XI
  const TR = [69, 152, 260, 331], HW = 7;
  function at(date) {
    const d = date instanceof Date ? date : new Date(date || Date.now());
    const n = doyOf(d), s = TR.map(c => sstep(c - HW, c + HW, n));
    const w = { zima: Math.max(1 - s[0], s[3]), wiosna: s[0] * (1 - s[1]), lato: s[1] * (1 - s[2]), jesien: s[2] * (1 - s[3]) };
    const name = Object.keys(w).reduce((a, k) => (w[k] > w[a] ? k : a), 'zima');
    const bloom = sstep(88, 100, n) * (1 - sstep(132, 146, n)); // kwitnienie: od ok. 1 IV do ok. 20 V
    return { doy: n, w, name, bloom, snow: w.zima };
  }
  const S = { U, at, state: at(new Date()), wx: 0, sea: [] };
  // pogoda online: pokrywa śnieżna (m) lub opad śniegu (cm/h) dodaje śnieg niezależnie od kalendarza
  S.wxSnow = wx => (!wx || !wx.on) ? 0 : Math.max(clamp((+wx.snowDepth || 0) / 0.03, 0, 1), sstep(0.05, 0.6, +wx.snow || 0) * 0.85);
  S.update = function (wx) {
    let t = Date.now();
    try { if (typeof MECH !== 'undefined' && MECH.clock && !MECH.clock.live && MECH.clock.t) t = MECH.clock.t; } catch (e) { }
    const st = at(new Date(t)); S.wx = S.wxSnow(wx);
    st.snow = Math.max(st.w.zima, S.wx);
    U.uSnow.value = st.snow; U.uWin.value = st.w.zima; U.uSpr.value = st.w.wiosna; U.uSum.value = st.w.lato; U.uAut.value = st.w.jesien; U.uBloom.value = st.bloom;
    S.sea.forEach(([m, c0, c1]) => m.color.copy(c0).lerp(c1, 0.55 * st.snow));
    S.state = st;
    return st;
  };
  S.seaMat = m => { try { S.sea.push([m, m.color.clone(), new THREE.Color('#5a7a8c')]); } catch (e) { } return m; };
  const HEAD = 'uniform float uSnow,uWin,uSpr,uSum,uAut,uBloom; varying vec3 vSqW; varying vec3 vSqO; varying float vSqR; varying float vSqC;\n' +
    'float sqH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n';
  const VS = {
    all: `vSqO = position; vSqC = 0.0;
#ifdef USE_COLOR
      vSqC = color.r;
#endif
      vSqW = (modelMatrix * vec4(transformed,1.0)).xyz; vSqR = 0.0;
#ifdef USE_INSTANCING
      vSqW = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz; vSqR = sqH(instanceMatrix[3].xz);
#endif`,
    leaf: `#ifdef USE_COLOR
      if (color.r > 0.9) transformed = vec3(0.0,1.9,0.0) + (transformed - vec3(0.0,1.9,0.0)) * mix(1.0, 0.82, uWin);
#endif`
  };
  const SNOWC = 'vec3(0.9,0.93,0.97)';
  const FS = {
    // grunt: zieleń wiosną jaśniejsza, jesienią przygaszona; zimą śnieg na płaskim lądzie (nie pod wodą)
    ground: `{ vec3 c = diffuseColor.rgb; float veg = clamp((c.g - max(c.r, c.b)) * 7.0, 0.0, 1.0); float fld = clamp((c.r - c.b) * 3.0, 0.0, 1.0) * (1.0 - veg);
        float lum = dot(c, vec3(0.3,0.59,0.11));
        vec3 spr = mix(c, c * vec3(1.0,1.1,0.8) + vec3(0.03,0.04,0.0), veg);
        float fst = 1.0 - smoothstep(0.11, 0.2, lum);
        vec3 aut = mix(c, mix(vec3(lum*1.2, lum*1.05, lum*0.5), vec3(lum*1.9, lum*0.95, lum*0.3), fst), max(veg, fld*0.5) * 0.7);
        vec3 win = mix(c, vec3(lum*1.05, lum*1.0, lum*0.78), max(veg, fld));
        c = c*uSum + spr*uSpr + aut*uAut + win*uWin;
        float up = inverseTransformDirection(normal, viewMatrix).y;
#ifdef SQ_FLAT
        float land = 1.0;
#else
        float land = smoothstep(0.02, 0.3, vSqW.y);
#endif
        float sn = uSnow * land * smoothstep(0.5, 0.8, up) * (1.0 - 0.4 * fst) * (0.86 + 0.14 * sqH(floor(vSqW.xz * 0.7)));
        diffuseColor.rgb = mix(c, ${SNOWC}, sn); }`,
    // dachy i perony: śnieg na powierzchniach zwróconych w górę
    roof: `{ float up = inverseTransformDirection(normal, viewMatrix).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8,0.83,0.88), uSnow * smoothstep(0.3, 0.55, up) * 0.85); }`,
    // drzewa iglaste: zimą ciemniejsze z czapami śniegu
    pine: `#ifdef USE_COLOR
      if (vSqC > 0.9) { vec3 c = diffuseColor.rgb * mix(1.0, 0.78, uWin) * mix(1.0, 1.12, uSpr);
        float y = vSqO.y, cap = max(smoothstep(2.55, 2.85, y), smoothstep(1.25, 1.5, y) * (1.0 - smoothstep(1.72, 1.8, y)));
        cap = max(cap, step(0.72, sqH(floor(vSqW.xz * 6.0) + floor(y * 5.0))) * 0.8);
        diffuseColor.rgb = mix(c, ${SNOWC}, uSnow * cap * 0.92); }
#endif`,
    // drzewa liściaste: wiosną świeże/kwitnące, latem zielone, jesienią żółte/pomarańczowe/rdzawe, zimą gołe gałęzie
    leaf: `#ifdef USE_COLOR
      if (vSqC > 0.9) { vec3 c = diffuseColor.rgb; float r = vSqR;
        vec3 spr = c * vec3(1.06,1.2,0.72) + vec3(0.05,0.07,0.0);
        float bl = uBloom * step(r, 0.36); vec3 blc = r < 0.17 ? vec3(0.9,0.48,0.58) : vec3(0.92,0.9,0.86);
        spr = mix(spr, blc, bl);
        vec3 aut = r < 0.3 ? vec3(0.75,0.36,0.015) : r < 0.55 ? vec3(0.69,0.13,0.01) : r < 0.78 ? vec3(0.36,0.045,0.012) : vec3(0.27,0.26,0.03);
        aut *= 0.8 + 0.4 * sqH(floor(vSqO.xz * 3.0) + r);
        vec3 win = vec3(0.15,0.1,0.07) * (0.8 + 0.4 * r);
        diffuseColor.rgb = c*uSum + spr*uSpr + aut*uAut + win*uWin;
        vec3 hq = floor(vSqO * 5.0); float hole = sqH(hq.xz + vec2(hq.y * 3.1, r * 7.0));
        if (uWin > 0.02 && hole < uWin * 0.62) discard;
        float up = inverseTransformDirection(normal, viewMatrix).y;
        diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOWC}, uSnow * (1.0 - uWin * 0.6) * smoothstep(0.5, 0.85, up) * 0.6); }
#endif`
  };
  S.patch = function (mat, kind) {
    if (!mat || !FS[kind.replace('flat', 'ground')]) return mat;
    const prev = mat.onBeforeCompile, fk = kind === 'flat' ? 'ground' : kind;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (kind === 'leaf' ? VS.leaf : ''))
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + VS.all);
      sh.fragmentShader = (kind === 'flat' ? '#define SQ_FLAT\n' : '') + HEAD + sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FS[fk]);
    };
    mat.customProgramCacheKey = () => 'agQ-' + kind + (prev ? '+' + prev.toString().length : '');
    mat.needsUpdate = true;
    return mat;
  };
  return S;
})();

try {
  const i = TUT.findIndex(t => t.g === 'Nowości');
  TUT.splice(i < 0 ? TUT.length : i, 0,
    { g: 'Nowości', t: 'Mapa 3D: cztery pory roku i prawdziwe godziny słońca', ic: '🍂', kw: 'mapa 3d pory roku zima wiosna lato jesień śnieg drzewa liście kwitnące słońce wschód zachód data',
      s: ['Kliknij <b>Mapa 3D</b>.',
        'Wybierz datę w polu daty nad mapą (albo kliknij <b>teraz</b>). Mapa sama pokaże porę roku dla tego dnia.',
        '<b>Zima</b>: śnieg na ziemi i dachach, drzewa liściaste bez liści, choinki ze śniegiem. <b>Wiosna</b>: jasna zieleń i kwitnące drzewa. <b>Lato</b>: soczysta zieleń. <b>Jesień</b>: żółte, pomarańczowe i rdzawe liście.',
        'Pory roku zmieniają się łagodnie, przez około dwa tygodnie – bez nagłego skoku.',
        'Gdy pogoda z internetu podaje śnieg (opady albo pokrywę śnieżną), mapa pokaże śnieg także poza zimą. Bez internetu działa sam kalendarz.',
        'Słońce wschodzi i zachodzi o prawdziwych godzinach dla Gdyni w wybranym dniu.'] });
} catch (e) { console.warn('agQ TUT', e); }
