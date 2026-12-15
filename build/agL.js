/* agL: mapa 3D – łagodne ruszanie i hamowanie przy stacjach (kosmetyka ruchu) + Samouczek.
   moveAlong (views.js) zastąpiony wersją z profilem prędkości: rozpęd → jazda → hamowanie między kolejnymi
   miejscami zatrzymania (stacja początkowa, postoje pośrednie, stacja końcowa). Czasy przejazdu, postoje
   i kolejność stacji bez zmian – zmienia się tylko rozkład prędkości w obrębie odcinka. */
(function () {
  const RAMP = 0.14; // część czasu odcinka na rozpęd i tyle samo na hamowanie
  const prof = u => { u = Math.max(0, Math.min(1, u)); const r = RAMP, vm = 1 / (1 - r);
    return u < r ? vm * u * u / (2 * r) : u > 1 - r ? 1 - vm * (1 - u) * (1 - u) / (2 * r) : vm * (u - r / 2); };
  window.agLprof = prof;
  moveAlong = function (from, to, t, dur, stops) {
    const N = window.GFX && GFX.NET; if (!N || dur <= 0) return { frac: dur > 0 ? prof(t / dur) : 0 };
    const ids = N.path(from, to); if (!ids || ids.length < 2) return { frac: prof(t / dur) };
    const segL = []; for (let i = 1; i < ids.length; i++) { const a = N.byId[ids[i - 1]], b = N.byId[ids[i]]; segL.push(Math.hypot(b.x - a.x, b.y - a.y)); }
    const tot = segL.reduce((a, b) => a + b, 0) || 1; const stopAt = i => !N.byId[ids[i]].pass; const k = stops ? ids.slice(1, -1).filter(id => !N.byId[id].pass).length : 0;
    const dw = k ? Math.min(0.75, (dur * 0.25) / k) : 0; const run = dur - dw * k;
    // odcinki między zatrzymaniami
    const legs = []; let L = 0;
    for (let i = 0; i < segL.length; i++) { L += segL[i]; if (i === segL.length - 1 || (k && stopAt(i + 1))) { legs.push({ L, at: i < segL.length - 1 ? N.byId[ids[i + 1]].name : '' }); L = 0; } }
    let tt = t, done = 0;
    for (let j = 0; j < legs.length; j++) {
      const g = legs[j], ts = run * g.L / tot;
      if (tt <= ts) return { frac: (done + g.L * (ts ? prof(tt / ts) : 1)) / tot };
      tt -= ts; done += g.L;
      if (j < legs.length - 1) { if (tt <= dw) return { frac: done / tot, stopped: true, at: g.at }; tt -= dw; }
    }
    return { frac: 1 };
  };
})();
try {
  TUT.splice(TUT.findIndex(t => t.g === 'Nowości') < 0 ? TUT.length : TUT.findIndex(t => t.g === 'Nowości'), 0,
    { g: 'Nowości', t: 'Mapa 3D: płynniejszy ruch pociągów', ic: '🚆', kw: 'mapa 3d płynny ruch hamowanie ruszanie stacja światła końcowe noc zaplecze poprawki',
      s: ['Kliknij <b>Mapa 3D</b>, potem <b>▶ odtwórz</b>.',
        'Pociągi jadą teraz równo, bez szarpania co sekundę. Przed stacją łagodnie hamują, a po postoju spokojnie ruszają.',
        'W nocy z tyłu pociągu świeci czerwona poświata świateł końcowych – łatwo poznać, w którą stronę jedzie.',
        'Pojazdy jadące w składzie wielokrotnym (np. <b>18+19</b>) nie pokazują się już jednocześnie na <b>Zapleczu</b>.'] });
} catch (e) { console.warn('agL TUT', e); }
