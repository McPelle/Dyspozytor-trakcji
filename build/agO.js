/* agO: mapa 3D – podpisy stacji nie są ucinane krawędzią ani chowane pod kartą pogody, płynna kamera,
   słońce wg pory roku (zmiany w gfx3d.js: layoutLabels, camStep, sunDay/skyState) + wpis do Samouczka. */
try {
  const i = TUT.findIndex(t => t.g === 'Nowości');
  TUT.splice(i < 0 ? TUT.length : i, 0,
    { g: 'Nowości', t: 'Mapa 3D: czytelne podpisy i prawdziwe słońce', ic: '🗺️', kw: 'mapa 3d podpisy stacji ucięte krawędź kamera płynna słońce zima lato zmrok noc latarnie',
      s: ['Kliknij <b>Mapa 3D</b>.',
        'Nazwy stacji przy brzegu mapy nie są już ucięte – podpis dosuwa się do krawędzi, a gdy stacja wyjdzie poza mapę, podpis znika (jak w nawigacji samochodowej).',
        'Podpisy nie chowają się pod kartą <b>Pogoda</b>.',
        'Przybliżanie, przesuwanie i śledzenie pociągu są płynne – kamera łagodnie rusza i łagodnie się zatrzymuje.',
        'Słońce wschodzi i zachodzi jak naprawdę w Gdyni: w grudniu ciemno ok. 15:30, latem jasno do ok. 21. Po zmroku na stacjach świecą latarnie.'] });
} catch (e) { console.warn('agO TUT', e); }
