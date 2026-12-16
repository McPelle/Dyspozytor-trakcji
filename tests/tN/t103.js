require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => {
    const o = {}; const W = ms => new Promise(r => setTimeout(r, ms));
    // 1 Szukaj
    showView('grid'); openSearch(); await W(300);
    const sb = document.querySelector('#search').getBoundingClientRect(), gw = document.querySelector('#gridwrap').getBoundingClientRect();
    o.searchBelow = sb.top >= gw.top - 1;
    const p = curPraca(); const ob = p.obiegi[0]; const nr = String(ob.rows[0].nr);
    const other = S.prace.find(q => q !== p && pracaDates(q).some(d => d.slice(0, 7) === pracaDates(p)[0].slice(0, 7)));
    o.hasOther = !!other;
    if (other) { const ob2 = other.obiegi.find(x => x.rows.length); const nr2 = String(ob2.rows[0].nr); const i = document.querySelector('#searchInp'); i.value = nr2; runSearch(nr2); await W(100); o.otherLink = (document.querySelector('#searchOther') || {}).textContent || ''; o.hereHits = G.hits.length; }
    closeSearch();
    // 2 Formuły – Sytuacja/arkusz albo Praca
    // 3 okna pytań
    const pr = uiConfirm('Usunąć coś testowego?'); await W(100); const btns = [...document.querySelectorAll('.uiov .uibtn button')].map(b => b.textContent); o.btns = btns.join('|'); document.querySelector('.uiov .uibtn button').click(); await pr;
    // 4 menu
    setSel(0, G.cols.findIndex(c => c.date)); gridContextMenu(300, 300); await W(200);
    const items = [...document.querySelectorAll('.ctx .it')].map(e => e.innerText.split('\n')[0]); o.nItems = items.length; o.more = items.some(t => /Więcej poleceń/.test(t));
    const ks = [...document.querySelectorAll('.ctx .it')].map(e => (e.innerText.split('\n')[1] || '').trim()).filter(Boolean); o.dupK = ks.length !== new Set(ks).size;
    o.mini = (document.querySelector('.ctxmini') || {}).textContent || '';
    closeContext(); await W(100);
    // 5 miesiąc
    ymToggle(); await W(300); o.ymFocus = document.activeElement && document.activeElement.className; 
    const a0 = document.activeElement; a0.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await W(100); o.ymMoved = document.activeElement !== a0;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await W(100); o.ymClosed = !document.querySelector('#ymPanel');
    o.now = TUT.some(x => /Łatka 10.3/.test(x.t));
    return o;
  });
  console.log(JSON.stringify(r));
  ok('szukaj pod paskiem', r.searchBelow);
  ok('szukaj w całym miesiącu', !r.hasOther || /też w:/.test(r.otherLink) || r.hereHits > 0);
  ok('pytanie: Usuń / Nie, zostaw', /Nie, zostaw/.test(r.btns) && /Usuń/.test(r.btns));
  ok('menu krótsze + Więcej', r.more && !r.dupK);
  ok('mini pasek z podpisami', /Ramka/.test(r.mini));
  ok('miesiąc z klawiatury', /ymm|ymy/.test(r.ymFocus || '') && r.ymClosed);
  ok('nowości', r.now);
});
