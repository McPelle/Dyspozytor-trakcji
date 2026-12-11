/* =====================================================================
   GENERATOR MAPY – automatyczna rozbudowa sieci (mapa 2D / 3D)
   Po wczytaniu planu z nowymi relacjami program sam:
   1) znajduje stacje, których nie ma na mapie,
   2) pobiera z Wikipedii ich współrzędne i numery linii kolejowych,
   3) pobiera schemat linii (wszystkie stacje i przystanki po drodze),
   4) dokłada brakujący odcinek od najbliższej znanej stacji – w tym samym wyglądzie.
   Bez internetu: stację można dodać ręcznie (współrzędne z mapy Google + sąsiednia stacja).
   ===================================================================== */
const MAPX = { busy: false, log: [] };
const MAPX_COLORS = ['#0e9f9a', '#7c3aed', '#ea580c', '#0891b2', '#be185d', '#4d7c0f', '#b45309', '#1d4ed8', '#9f1239', '#047857'];
const mxNrm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/\(.*?\)/g, ' ').replace(/[.,_–-]+/g, ' ').replace(/\s+/g, ' ').trim();
const mxSkip = n => !n || /manewr|postój|postoj|odstaw|^\W*$|^\?+$|^x$/i.test(n);

function mapExtState() { return S.mapExt || (S.mapExt = { st: [], edges: [], lines: {} }); }
function mapKnown(name) { const N = window.GFX && GFX.NET; if (!N) return true; const id = N.alias(name); if (!id) return false; const s = N.byId[id]; const a = mxNrm(name), b = mxNrm(s.name); return a === b || b.startsWith(a) || a.startsWith(b) || !!N.alias(name) && a.split(' ').length <= 2; }
/* stacje z planów, których nie ma na mapie: nazwa → { n: liczba kursów, via: znane stacje-sąsiedzi } */
function mapUnknown(prace) {
  const out = new Map(); const N = window.GFX && GFX.NET; if (!N) return out;
  for (const p of prace || S.prace) for (const ob of p.obiegi || []) for (const r of ob.rows || []) {
    for (const [a, b] of [[r.od, r.do], [r.do, r.od]]) {
      const n = String(a || '').trim(); if (mxSkip(n) || N.alias(n)) continue;
      const o = out.get(n) || { name: n, n: 0, via: new Set() }; o.n++; if (b && N.alias(b)) o.via.add(N.byId[N.alias(b)].name); out.set(n, o);
    }
  }
  return out;
}

/* ---------- Wikipedia (API z CORS: origin=*) ---------- */
async function mxApi(q) {
  const u = 'https://pl.wikipedia.org/w/api.php?' + new URLSearchParams({ ...q, format: 'json', formatversion: '2', origin: '*' });
  for (let i = 0; i < 3; i++) {
    let r; try { r = await fetch(u, { headers: { 'Api-User-Agent': 'PracaSA-tool/1.0 (offline railway map builder)' } }); } catch (e) { if (i < 2 && navigator.onLine !== false) { await new Promise(f => setTimeout(f, 2500 * (i + 1))); continue; } throw e; }
    if (r.status === 429) { await new Promise(f => setTimeout(f, 3000 * (i + 1))); continue; }
    if (!r.ok) throw new Error('Wikipedia: HTTP ' + r.status);
    return r.json();
  }
  throw new Error('Wikipedia: zbyt wiele zapytań – spróbuj za chwilę');
}
function mxCoordsFromText(t) {
  const m = /współrzędne\s*=\s*([^|}\n]*)/.exec(t || ''); if (!m) return null;
  const v = m[1].replace(/,/g, '.').replace(/'/g, '′').replace(/"/g, '″');
  const dms = [...v.matchAll(/(\d+(?:\.\d+)?)\s*°\s*(?:(\d+(?:\.\d+)?)\s*′)?\s*(?:(\d+(?:\.\d+)?)\s*″)?\s*([NE])/g)];
  if (dms.length === 2) { const r = {}; for (const d of dms) r[d[4]] = +d[1] + (+d[2] || 0) / 60 + (+d[3] || 0) / 3600; return [r.E, r.N]; }
  const f = v.match(/\d+\.\d+/g); return f && f.length >= 2 ? [+f[1], +f[0]] : null;
}
async function mxStation(name) {
  const base = name.replace(/\s+(Gł\.?|Gl\.?)$/i, ' Główny');
  const titles = [base + ' (stacja kolejowa)', base + ' (przystanek kolejowy)', base];
  const d = await mxApi({ action: 'query', prop: 'coordinates|revisions', rvprop: 'content', rvslots: 'main', titles: titles.join('|'), redirects: '1' });
  const pages = (d.query && d.query.pages) || [];
  const byT = {}; for (const p of pages) byT[p.title] = p;
  const red = {}; for (const r of (d.query && d.query.redirects) || []) red[r.from] = r.to;
  const norm = {}; for (const r of (d.query && d.query.normalized) || []) norm[r.from] = r.to;
  for (const t of titles) {
    const t2 = red[norm[t] || t] || norm[t] || t; const p = byT[t2]; if (!p || p.missing) continue;
    const txt = p.revisions && p.revisions[0] && (p.revisions[0].slots ? p.revisions[0].slots.main.content : p.revisions[0].content) || '';
    if (!/kolej|stacja|przystanek/i.test(txt)) continue;
    const c = p.coordinates && p.coordinates[0] ? [p.coordinates[0].lon, p.coordinates[0].lat] : mxCoordsFromText(txt);
    const lines = [...new Set([...txt.matchAll(/Linia kolejowa nr (\d+[a-z]?)/gi)].map(m => m[1]))];
    return { title: p.title, coord: c, lines, halt: /przystanek/i.test(p.title) || /rodzaj\s*=\s*przystanek/i.test(txt) };
  }
  return null;
}
function mxParseLine(txt) {
  const out = [];
  for (const line of String(txt).split('\n')) {
    if (!line.startsWith('{{LK')) continue;
    const parts = line.trim().slice(2, -2).split('|');
    const st = parts.slice(1, 6).filter(s => /(BHF|HST|DST)/.test(s) && !/(^|=)(e|ex|x)[A-Zvl-]/.test(s) && !/BHFq/.test(s));
    if (!st.length) continue;
    const m = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(line); if (!m) continue;
    const km = /\|(\d+,\d+)\|/.exec(line);
    const name = (m[2] || m[1]).trim();
    if (/^podg|bocznica/i.test(name) || /DST/.test(st[0])) continue;
    out.push({ sym: st[0], title: m[1], name, km: km ? parseFloat(km[1].replace(',', '.')) : null, halt: /HST/.test(st[0]) });
  }
  return out;
}
async function mxLine(n) {
  const d = await mxApi({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: 'Linia kolejowa nr ' + n, redirects: '1' });
  const p = d.query && d.query.pages && d.query.pages[0]; if (!p || p.missing) return [];
  const txt = p.revisions[0].slots ? p.revisions[0].slots.main.content : p.revisions[0].content;
  return mxParseLine(txt);
}
async function mxCoordsBatch(titles) {
  const res = {};
  for (let i = 0; i < titles.length; i += 45) {
    const part = titles.slice(i, i + 45);
    const d = await mxApi({ action: 'query', prop: 'coordinates', titles: part.join('|'), redirects: '1', colimit: 'max' });
    const red = {}; for (const r of (d.query && d.query.redirects) || []) red[r.from] = r.to;
    const norm = {}; for (const r of (d.query && d.query.normalized) || []) norm[r.from] = r.to;
    const pg = {}; for (const p of (d.query && d.query.pages) || []) pg[p.title] = p;
    for (const t of part) { const p = pg[red[norm[t] || t] || norm[t] || t]; if (p && p.coordinates && p.coordinates[0]) res[t] = [p.coordinates[0].lon, p.coordinates[0].lat]; }
  }
  return res;
}

/* ---------- dodawanie do mapy ---------- */
function mxId(name) { const X = mapExtState(); const base = 'e' + mxNrm(name).replace(/[^a-z]/g, '').slice(0, 6); let id = base, i = 1; const N = GFX.NET; while ((N.byId[id] && N.byId[id].name !== name) || X.st.some(s => s.id === id && s.name !== name)) id = base + (i++); return id; }
function mxLineKey(n, label) {
  const X = mapExtState(); const k = 'L' + n; const N = GFX.NET;
  if (!X.lines[k] && !N.lines[k]) X.lines[k] = { name: label || 'Linia ' + n, color: MAPX_COLORS[Object.keys(X.lines).length % MAPX_COLORS.length], w: 3.2 };
  return k;
}
function mxFindKnown(L) { const N = GFX.NET; return L.map((s, i) => { const id = N.alias(s.name) || N.alias(s.title.replace(/\s*\(.*\)$/, '')); return id && mxNrm(N.byId[id].name) === mxNrm(s.name) ? { i, id } : null; }).filter(Boolean); }
function mxAddSeg(seg, lineKey, log) {
  // seg: [{name, title, coord, halt, id?}] – pierwszy (lub ostatni) to znana stacja
  const X = mapExtState(); const N = GFX.NET; let prev = null, added = 0;
  for (const s of seg) {
    let id = s.id || N.alias(s.name) && mxNrm(N.byId[N.alias(s.name)].name) === mxNrm(s.name) && N.alias(s.name) || (X.st.find(x => mxNrm(x.name) === mxNrm(s.name)) || {}).id;
    if (!id) {
      if (!s.coord) { log.push(`⚠ ${s.name}: brak współrzędnych – pominięto`); continue; }
      if (!(s.coord[0] > 14 && s.coord[0] < 24.5 && s.coord[1] > 49 && s.coord[1] < 55.2)) { log.push(`⚠ ${s.name}: współrzędne poza Polską (${s.coord.join(', ')}) – pominięto, dodaj ręcznie`); continue; }
      id = mxId(s.name); X.st.push({ id, name: s.name, lon: +s.coord[0].toFixed(5), lat: +s.coord[1].toFixed(5), kind: s.halt ? 'minor' : 'minor', halt: !!s.halt, side: 'r' }); added++;
      log.push(`＋ ${s.name} (${s.halt ? 'przystanek' : 'stacja'})`);
    }
    if (prev && prev !== id && !X.edges.some(e => (e[0] === prev && e[1] === id) || (e[0] === id && e[1] === prev)) && !N.edges.some(e => (e[0] === prev && e[1] === id) || (e[0] === id && e[1] === prev))) X.edges.push([prev, id, lineKey]);
    prev = id;
  }
  return added;
}
function mxInterp(seg) {
  // brakujące współrzędne – po kilometrażu między sąsiadami
  for (let j = 0; j < seg.length; j++) {
    if (seg[j].coord || seg[j].km == null) continue;
    let a = j - 1; while (a >= 0 && !(seg[a].coord && seg[a].km != null)) a--;
    let b = j + 1; while (b < seg.length && !(seg[b].coord && seg[b].km != null)) b++;
    if (a < 0 || b >= seg.length) continue;
    const t = (seg[j].km - seg[a].km) / ((seg[b].km - seg[a].km) || 1); const A = seg[a].coord, B = seg[b].coord;
    seg[j].coord = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  }
}
function mapExtSave() {
  const X = mapExtState(); save(true);
  try { localStorage.setItem('prs_mapext', JSON.stringify(X)); } catch (e) {}
}
/* sprawdzenie przy starcie: rozbudowa zapisana w Pracy (np. z innego komputera) → wczytaj do mapy */
function mapExtBoot() {
  if (!S.mapExt || !S.mapExt.st || !S.mapExt.st.length) return;
  let cur = null; try { cur = localStorage.getItem('prs_mapext'); } catch (e) { return; }
  const want = JSON.stringify(S.mapExt); if (cur === want) return;
  try { localStorage.setItem('prs_mapext', want); } catch (e) { return; }
  if (!sessionStorage.getItem('prs_mapext_rl')) { sessionStorage.setItem('prs_mapext_rl', '1'); location.reload(); }
}
async function mapExtend(names, opt = {}) {
  if (MAPX.busy) return; MAPX.busy = true; const log = MAPX.log = []; let added = 0, fail = [];
  const upd = () => { const el = $('#mapxLog'); if (el) el.textContent = log.join('\n'); };
  try {
    for (const name of names) {
      log.push(`🔎 ${name}…`); upd();
      let st = null; try { st = await mxStation(name); } catch (e) { log.push('✖ brak połączenia z internetem / Wikipedią: ' + (e.message || e)); fail.push(name); upd(); break; }
      if (!st || !st.coord) { log.push(`✖ ${name}: nie znaleziono w Wikipedii – dodaj ręcznie`); fail.push(name); upd(); continue; }
      let done = false;
      for (const n of st.lines) {
        let L = []; try { L = await mxLine(n); } catch (e) { continue; }
        if (!L.length) continue;
        const iU = L.findIndex(s => s.title === st.title || mxNrm(s.name) === mxNrm(name) || mxNrm(s.title) === mxNrm(st.title));
        if (iU < 0) continue;
        const K = mxFindKnown(L); if (!K.length) continue;
        const k = K.sort((a, b) => Math.abs(a.i - iU) - Math.abs(b.i - iU))[0];
        const seg = (k.i < iU ? L.slice(k.i, iU + 1) : L.slice(iU, k.i + 1).reverse()).map(s => ({ ...s }));
        seg[0].id = k.id; seg[seg.length - 1].coord = st.coord;
        const need = seg.filter(s => !s.coord && !s.id).map(s => s.title);
        if (need.length) { const C = await mxCoordsBatch(need); for (const s of seg) if (!s.coord && C[s.title]) s.coord = C[s.title]; }
        mxInterp(seg);
        const lk = mxLineKey(n);
        added += mxAddSeg(seg, lk, log); log.push(`✔ ${name}: linia ${n}, ${seg.length - 1} odcinków od ${GFX.NET.byId[k.id].name}`); upd();
        done = true; break;
      }
      if (!done) {
        // bez schematu linii: połącz prosto z najbliższą znaną stacją
        const via = opt.via && opt.via[name];
        const N = GFX.NET; let near = via && N.alias(via) ? N.byId[N.alias(via)] : null;
        if (!near) { const [x, y] = N.proj(st.coord[0], st.coord[1]); near = N.stations.reduce((b, s) => (!b || Math.hypot(s.x - x, s.y - y) < Math.hypot(b.x - x, b.y - y) ? s : b), null); }
        added += mxAddSeg([{ name: near.name, id: near.id }, { name, coord: st.coord, halt: st.halt }], mxLineKey('X', 'Nowe połączenia'), log);
        log.push(`✔ ${name}: połączono z ${near.name} (bez schematu linii)`); upd();
      }
    }
  } finally { MAPX.busy = false; }
  if (added) { mapExtSave(); logChange(`Mapa: dodano ${added} stacji/przystanków`); }
  upd(); mapxRender();
  return { added, fail };
}
function mapAddManual(name, coordTxt, viaName, halt) {
  const f = String(coordTxt || '').replace(/,(?=\d{3,})/g, '.').match(/-?\d+(?:\.\d+)?/g);
  if (!f || f.length < 2) { toast('Wpisz współrzędne, np. 54.1234, 17.9876', 'warn'); return; }
  let lat = +f[0], lon = +f[1]; if (lat < 30) [lat, lon] = [lon, lat];
  const N = GFX.NET; const via = N.alias(viaName) ? N.byId[N.alias(viaName)] : null; if (!via) { toast('Wybierz sąsiednią stację', 'warn'); return; }
  const log = []; const n = mxAddSeg([{ name: via.name, id: via.id }, { name, coord: [lon, lat], halt }], mxLineKey('X', 'Nowe połączenia'), log);
  if (n) { mapExtSave(); toast(`Dodano „${name}” – odśwież mapę`, 'ok'); }
  mapxRender();
}
async function mapExtClear() {
  if (!(await uiConfirm('Usunąć wszystkie stacje i odcinki dodane przez generator mapy?'))) return;
  S.mapExt = { st: [], edges: [], lines: {} }; mapExtSave(); try { localStorage.removeItem('prs_mapext'); } catch (e) {} toast('Usunięto rozbudowę mapy – przeładowuję', 'ok'); setTimeout(() => location.reload(), 600);
}
/* ---------- widok (w zakładce Rozkład / import) ---------- */
function mapxView(el) {
  const card = h('div', { class: 'card mapx' });
  card.append(h('h3', {}, '🗺 Generator mapy – nowe linie, stacje i przystanki'),
    h('p', { class: 'muted ssimple' }, '👉 Tu nic nie trzeba robić – mapa sama się dorysuje, gdy w rozkładzie pojawi się nowa stacja.'), h('p', { class: 'muted adv' }, 'Gdy wczytany plan ma relacje dalej niż obecna mapa, program sam pobiera z internetu (Wikipedia) współrzędne stacji i schemat linii, a potem dorysowuje brakujący odcinek wraz ze wszystkimi przystankami po drodze. Bez internetu stację można dodać ręcznie.'),
    h('div', { id: 'mapxOut' }));
  el.append(card); mapxRender();
}
function mapxRender() {
  const host = $('#mapxOut'); if (!host) return; host.innerHTML = '';
  const U = [...mapUnknown().values()].sort((a, b) => b.n - a.n); const X = mapExtState();
  host.append(h('div', { class: 'gsum' },
    h('div', { class: 'gk' }, h('b', {}, String(GFX.NET.stations.length)), h('span', {}, 'stacji na mapie')),
    h('div', { class: 'gk ok' }, h('b', {}, String(X.st.length)), h('span', {}, 'dodanych przez generator')),
    h('div', { class: 'gk ' + (U.length ? 'warn' : 'ok') }, h('b', {}, String(U.length)), h('span', {}, 'nieznanych w planach'))));
  const bar = h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;margin:10px 0' },
    h('button', { class: 'btn primary', disabled: !U.length || MAPX.busy, onclick: async () => { const via = {}; for (const u of U) via[u.name] = [...u.via][0]; const r = await mapExtend(U.map(u => u.name), { via }); if (r && r.added) mapxReloadAsk(r.added); } }, MAPX.busy ? '⏳ Pobieram…' : '🌐 Rozbuduj mapę automatycznie'),
    h('button', { class: 'btn', disabled: !X.st.length, onclick: () => location.reload() }, '↻ Odśwież mapę 3D'),
    h('button', { class: 'btn', disabled: !X.st.length, onclick: mapExtClear }, '🗑 Cofnij rozbudowę'));
  host.append(bar);
  if (U.length) {
    const opts = GFX.NET.stations.filter(s => s.kind !== 'node').map(s => s.name).sort((a, b) => a.localeCompare(b, 'pl'));
    const tb = h('table', { class: 'tbl mapxt' }, h('tr', {}, h('th', {}, 'Stacja z planu'), h('th', {}, 'Kursów'), h('th', {}, 'Sąsiednia znana'), h('th', {}, 'Ręcznie: współrzędne (Google Maps)'), h('th', {}, '')));
    for (const u of U.slice(0, 60)) {
      const inp = h('input', { placeholder: 'np. 54.1234, 17.9876', style: 'width:170px' });
      const sel = h('select', {}, ...opts.map(o => h('option', { value: o, selected: o === [...u.via][0] }, o)));
      const hal = h('input', { type: 'checkbox', title: 'przystanek' });
      tb.append(h('tr', {}, h('td', {}, h('b', {}, u.name)), h('td', { class: 'c' }, String(u.n)), h('td', {}, sel), h('td', {}, inp, ' ', h('label', { class: 'muted' }, hal, ' przystanek')), h('td', {}, h('button', { class: 'btn sm', onclick: () => mapAddManual(u.name, inp.value, sel.value, hal.checked) }, 'Dodaj'))));
    }
    host.append(tb);
  } else host.append(h('p', { class: 'ok' }, '✔ Wszystkie stacje z planów są na mapie.'));
  host.append(h('pre', { id: 'mapxLog', class: 'mapxlog' }, MAPX.log.join('\n')));
}
function mapxReloadAsk(n) { toast(`Mapa rozbudowana o ${n} stacji/przystanków – nowe stacje pokażą się na mapie po odświeżeniu strony (Ctrl+F5).`, 'ok'); }
/* po naniesieniu nowego planu – automatyczne sprawdzenie */
async function mapAutoAfterImport() {
  const U = [...mapUnknown().values()]; if (!U.length) return;
  toast(`Nowe stacje w planie (${U.length}) – rozbudowuję mapę…`, 'info');
  const via = {}; for (const u of U) via[u.name] = [...u.via][0];
  const r = await mapExtend(U.map(u => u.name), { via });
  if (r && r.added) mapxReloadAsk(r.added); else if (r && r.fail.length) toast(`Nie udało się dodać automatycznie: ${r.fail.join(', ')} – Rozkład / import › Generator mapy`, 'warn');
}
