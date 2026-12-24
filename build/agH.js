/* ====================================================================================================
   agH – telefon (aplikacja z przeglądarki + widok mobilny), podgląd na żywo dla naczelnika,
   mapa (etykiety pociągów, opóźnienia PKP PLK), Samouczek (kolejność „Nowości”, aktualne opisy).
   ==================================================================================================== */

/* ---------- 1. Aplikacja na telefonie ---------- */
const AGH_VIEW_KEY = 'pracaSA.viewLink';
const aghStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } };
const aghIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const aghAndroid = () => /Android/i.test(navigator.userAgent || '');
const aghPhone = () => aghIOS() || aghAndroid() || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820);

/* Podgląd na żywo zainstalowany jako aplikacja: ikonka otwiera program bez „#podglad=…” – wtedy wracamy do zapamiętanego linku podglądu.
   Tylko na urządzeniu, które samo nic nie edytuje (brak własnych danych i brak pracy na żywo w trybie edycji) – komputer dyspozytora nigdy nie przełączy się sam w podgląd. */
(function aghViewRestore() {
  try {
    const hs = location.hash || '';
    if (/^#(podglad|edycja)=/i.test(hs)) { localStorage.setItem(AGH_VIEW_KEY, hs); return; } // każdy link: podgląd i edycja – aplikacja działa tak samo
    if (hs || !aghStandalone()) return;
    const v = localStorage.getItem(AGH_VIEW_KEY); if (!v || !/^#(podglad|edycja)=/i.test(v)) return;
    /* 10.71 MECHANIZM (dyspozytor 23.12.2026: koleżanka – podgląd z ikonki na pulpicie się zawieszał): TE SAME linki co zawsze (nic nowego).
       Ikonka aplikacji otwiera program bez „#…” → wracamy do linku, z którego otwierano program. Blokada tylko jak w 10.69: komputer EDYTUJĄCY na żywo
       (wtedy otwiera się zwykła edycja z zapisanych ustawień – bez ponownego „Dołącz”). Własne dane na urządzeniu NIE blokują już podglądu. Nie usuwać. */
    let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('pracaSA.live') || '{}') || {}; } catch (e) { }
    if (cfg.mode === 'edit' && cfg.db && cfg.room) return;
    history.replaceState(null, '', location.href.split('#')[0] + v);
  } catch (e) { }
})();

/* w podglądzie: instalacja z telefonu ma otwierać od razu podgląd (start_url = link podglądu) */
function aghViewManifest() {
  try {
    if (!(typeof LIVE !== 'undefined' && (LIVE.mode === 'view' || LIVE.mode === 'edit')) || !/^#(podglad|edycja)=/i.test(location.hash || '')) return;
    const ln = document.querySelector('link[rel="manifest"]'); if (!ln || ln.dataset.agh) return;
    const base = location.href.split('#')[0], abs = p => new URL(p, base).href;
    const m = { id: abs('./index.html'), name: 'Dyspozytor Trakcji PRS Gdynia', short_name: 'Dyspozytor PRS', lang: 'pl', start_url: base + (location.hash || ''), scope: abs('./'), display: 'standalone', background_color: '#ffffff', theme_color: '#d4001a',
      icons: [['icons/icon-192.png', '192x192', 'any'], ['icons/icon-512.png', '512x512', 'any'], ['icons/maskable-192.png', '192x192', 'maskable'], ['icons/maskable-512.png', '512x512', 'maskable']].map(([s, z, p]) => ({ src: abs(s), sizes: z, type: 'image/png', purpose: p })) };
    ln.href = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' })); ln.dataset.agh = '1';
  } catch (e) { }
}

let AGH_INST = null;
addEventListener('beforeinstallprompt', e => { AGH_INST = e; });
function aghDlg(title, html, btns) {
  document.querySelectorAll('.aghov').forEach(x => x.remove());
  const box = h('div', { class: 'uidlg aghdlg', tabindex: '-1' }, h('h3', {}, title), h('div', { class: 'aghtxt', html }), h('div', { class: 'uibtn' }, ...(btns || []).map(b => h('button', { class: 'btn' + (b.pri ? ' pri' : ''), onclick: () => { ov.remove(); b.f && b.f(); } }, b.t))));
  const ov = h('div', { class: 'uiov aghov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') ov.remove(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) ov.remove(); });
  document.body.append(ov); setTimeout(() => { const b = box.querySelector('.btn.pri'); if (b) b.focus(); }, 0); return ov;
}
const AGH_ADDR = 'mcpelle.github.io/Dyspozytor-trakcji';
function aghInstallHtml() {
  const view = typeof LIVE !== 'undefined' && LIVE.mode === 'view';
  const vNote = view ? '<p class="aghnote">👁 To jest <b>podgląd na żywo</b>. Zainstaluj go teraz, na tej stronie – ikonka na telefonie będzie zawsze otwierać ten podgląd (tylko do oglądania, odświeża się sam).</p>' : '';
  const and = '<h4>📱 Android (Samsung, Xiaomi i inne) – przeglądarka Chrome</h4><ol><li>Otwórz w <b>Chrome</b> adres: <b>' + AGH_ADDR + '</b>' + (view ? ' (albo link podglądu, który dostałeś)' : '') + '.</li><li>Dotknij <b>⋮</b> (trzy kropki w prawym górnym rogu).</li><li>Dotknij <b>Zainstaluj aplikację</b> (albo <b>Dodaj do ekranu głównego</b>).</li><li>Potwierdź <b>Zainstaluj</b>. Na ekranie telefonu pojawi się ikonka <b>Dyspozytor PRS</b>.</li></ol>';
  const ios = '<h4>🍎 iPhone / iPad – przeglądarka Safari</h4><ol><li>Otwórz w <b>Safari</b> adres: <b>' + AGH_ADDR + '</b>' + (view ? ' (albo link podglądu, który dostałeś)' : '') + '.</li><li>Na dole dotknij <b>Udostępnij</b> – kwadrat ze strzałką do góry <b>⬆</b>.</li><li>Przewiń listę w dół i dotknij <b>Do ekranu początkowego</b>.</li><li>Dotknij <b>Dodaj</b> (prawy górny róg). Na ekranie pojawi się ikonka <b>Dyspozytor PRS</b>.</li></ol>';
  const end = '<p>Od teraz otwierasz program jednym dotknięciem ikonki – na całym ekranie, jak zwykłą aplikację. Nic nie trzeba pobierać ze sklepu.</p>';
  if (aghIOS()) return vNote + ios + end + '<p class="muted">W innej przeglądarce na iPhonie (np. Chrome) też jest Udostępnij → Do ekranu początkowego.</p>';
  if (aghAndroid()) return vNote + and + end;
  return vNote + '<p>Na telefonie program działa jak aplikacja – z ikonką na ekranie. Zrób to <b>na telefonie</b>:</p>' + and + ios + end;
}
async function aghInstall() {
  if (aghStandalone()) { aghDlg('📱 Program działa jako aplikacja', '<p>Ten program jest już zainstalowany i otwarty jako aplikacja. Nic więcej nie trzeba robić.</p>', [{ t: 'OK', pri: true }]); return; }
  const ev = AGH_INST || (typeof X2_INST !== 'undefined' ? X2_INST : null);
  if (ev && aghPhone()) { try { ev.prompt(); const c = await ev.userChoice; if (c && c.outcome === 'accepted') { AGH_INST = null; toast('Zainstalowano – ikonka jest na ekranie telefonu', 'ok'); return; } } catch (e) { } }
  aghDlg('📱 Zainstaluj na telefonie', aghInstallHtml(), [{ t: 'OK', pri: true }]);
}

/* ---------- 2. Widok na telefonie (tylko małe ekrany / dotyk – komputer bez zmian) ---------- */
(function aghCss() {
  const MQ = '@media (max-width: 820px), (pointer: coarse) and (max-height: 520px)';
  const css = `
.aghmob{display:none!important}
.aghdlg{max-width:min(640px,96vw);max-height:90vh;overflow:auto;font-size:15px;line-height:1.45}
.aghdlg h3{margin:0 0 8px}.aghdlg h4{margin:12px 0 4px;font-size:15px}.aghdlg ol{margin:4px 0 6px 20px;padding:0}.aghdlg li{margin:3px 0}
.aghdlg .aghnote{background:#e8f5ee;border:1px solid #9fd3b4;border-radius:8px;padding:6px 10px}
.plkst{font-size:11px;font-weight:600;margin-left:6px;padding:1px 6px;border-radius:8px;background:#e8f5ee;color:#1f6b3a;white-space:nowrap}
.plkst.err{background:#fde8e8;color:#a40000}
.m3t em.dl.plk::after{content:' PLK';font-size:9px;font-style:normal;opacity:.8}
.plkres{margin-top:6px;padding:6px 8px;border-radius:6px;background:#f4f6f9;font-size:13px;white-space:pre-line}
.plkres.ok{background:#e8f5ee;color:#1f6b3a}.plkres.err{background:#fde8e8;color:#a40000}
/* podgląd na żywo (link dla naczelnika): bez przycisków do zmian – tylko oglądanie */
body.liveview #gridTools>.btn:not(.aghro),body.liveview #gridTools>.sep,body.liveview #gridTools .fsz,body.liveview #btnFmt,body.liveview #fmtBar,body.liveview .xqat{display:none!important}
body.liveview #fxInp{pointer-events:none;background:transparent}
body.liveview #sheethost .grid th.title button:not(.syd):not([data-act*="print"]):not([data-act*="pdf"]):not([data-act*="dl"]):not(.aghro){display:none!important}
body.liveview .sheettabs .stabdel,body.liveview .sheettabs button[title*="Usuń"]{display:none!important}
${MQ}{
 .aghmob{display:inline-flex!important}
 html,body{overscroll-behavior:none;-webkit-text-size-adjust:100%}
 #app{height:100vh;height:100dvh;grid-template-columns:minmax(0,1fr)}
 #app>*{min-width:0;max-width:100vw}
 button,.btn,.tab,.stab,.syd,.mbtn{touch-action:manipulation}
 .top{gap:8px!important;padding:4px 8px!important;overflow-x:auto;overflow-y:hidden;flex-wrap:nowrap;scrollbar-width:none}
 .top::-webkit-scrollbar,.nav::-webkit-scrollbar,.toolbar::-webkit-scrollbar,.sheettabs::-webkit-scrollbar{display:none}
 .top>*{flex:none}
 .top .logo{gap:6px}
 .top .logo img,.top .logo svg{height:28px!important;padding:2px 4px!important}
 .top .logo>div{font-size:15px!important;letter-spacing:.2px!important;white-space:nowrap}
 .top .logo>div small,.top .sp,.top #pracaInfo,.top .appver,.top .dysp,.top .live{display:none!important}
 .top .monsel{max-width:none!important;margin:0!important;overflow:visible!important}
 .top select.inp{min-width:0!important;max-width:60vw}
 .top .liveind{max-width:70vw}
 .top .clock{font-size:14px!important;padding:2px 8px!important}
 .aghmpan{position:fixed;top:46px;right:6px;z-index:9500;background:#fff;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);padding:6px;display:flex;flex-direction:column;min-width:220px;max-height:80vh;overflow:auto}
 .aghmi{font-size:16px;text-align:left;padding:11px 14px;border:0;background:none;border-radius:8px;cursor:pointer}
 .aghmi.on{background:#fde8e8;font-weight:700}.aghmi:focus-visible{outline:2px solid #c00}
 .aghmv{font-size:12px;color:#666;padding:6px 14px}
 #sheethost table.grid.ss:has(td.sywr){min-width:1150px}#sheethost table.grid.ss:has(td.sywr) col:nth-child(8){width:230px!important}#sheethost table.grid.ss:has(td.sywr) col:nth-child(10){width:320px!important}
 body:not(.liveview) .top .liveind{display:none!important}
 html body .top .monsel .mbtn.ymyb,html body .top .monsel .ymmb{padding:5px 9px!important}
 .top{gap:6px!important}
 .top .aghmenu{font-size:14px!important;padding:5px 12px!important;font-weight:700}

 body.liveview .top .logo>div,body.liveview .top::after{display:none!important}
 body.liveview .top .liveind{order:-1}body.liveview .top .logo{order:-2}
 .nav{overflow-x:auto;overflow-y:hidden;flex-wrap:nowrap;padding:4px 6px!important;gap:4px!important;scrollbar-width:none}
 .nav>*{flex:none}
 .nav .sp{display:none}
 .nav .tab{padding:6px 10px!important;font-size:14px!important;white-space:nowrap}
 .nav .tab svg{width:16px;height:16px}
 .nav .btn.sm{padding:6px 10px!important;font-size:13px!important;white-space:nowrap}
 .toolbar,html body #app #gridTools{flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;padding:4px 6px!important;gap:6px!important;scrollbar-width:none}
 .toolbar>*{flex:none}
 .toolbar .btn.sm{padding:6px 10px!important;font-size:13px!important;white-space:nowrap}
 .toolbar .legend{display:none!important}
 html body #app #fmtBar{flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;max-height:46vh}
 .fxbar{font-size:13px}
 .sheettabs,html body #app #sheettabs.sheettabs{flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden;padding:4px 6px 0!important;min-height:36px;scrollbar-width:none}
 .sheettabs>*{flex:none}
 .stab{padding:7px 10px!important;font-size:12px!important;white-space:nowrap}
 .stab:hover{transform:none!important}
 .status{gap:8px!important;padding:3px 6px!important;font-size:11px!important}
 .status .adv{display:none!important}
 .gridwrap{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
 .gridwrap.ss.hbarw{overflow-x:auto!important}
 .sshbar{height:10px!important}.sshbar::-webkit-scrollbar{height:10px!important}
 #sheethost .sstt{white-space:nowrap!important;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}
 #sheethost .sstt .btn.sm{padding:5px 9px!important;font-size:13px!important}
 #sheethost .sstt .pklegs{display:none!important}
 #sheethost .sstt .fcnear,#sheethost .sstt .kmsum{white-space:nowrap}
 #sheethost:has(>.sumside){flex-direction:column!important}
 #sheethost>.sumside{width:auto!important;max-height:26vh;order:2;border-left:0!important;border-top:1px solid var(--line);padding:6px 10px!important}
 .gridwrap::-webkit-scrollbar{width:8px!important;height:8px!important}
 .gridwrap::-webkit-scrollbar-thumb{border-width:1px!important;min-width:30px}
 .side{position:fixed!important;left:0!important;right:0!important;top:auto!important;bottom:0!important;width:auto!important;max-height:60vh;z-index:60;box-shadow:0 -6px 18px rgba(0,0,0,.25)}
 .uidlg{max-width:96vw!important;max-height:92vh;max-height:92dvh;overflow:auto;box-sizing:border-box}
 .ctx{max-width:96vw}
 .tutdlg.uidlg{width:98vw!important;height:94vh!important;height:94dvh!important;padding:10px!important;font-size:15px}
 .tutbody{flex-direction:column}
 .tutlist{width:auto!important;max-height:32vh;border-right:0!important;border-bottom:1px solid #ddd;padding:0 0 6px!important}
 .tutpane h3{font-size:19px!important}
 .tutsrch input{font-size:16px}
 .toasts{left:8px!important;right:8px!important;max-width:none!important;transform:none!important}
 .m3wrap{flex-direction:column}
 .m3side{width:auto!important;max-height:34vh}
 input,select,textarea{font-size:16px}
}`;
  const st = document.createElement('style'); st.id = 'aghCss'; st.textContent = css; (document.head || document.documentElement).append(st);
})();

/* przycisk „📱 Zainstaluj na telefonie”: w menu u góry (widoczny na telefonie) i na wstążce w karcie Widok (komputer) */
function aghNavBtn() {
  const nav = document.getElementById('nav'); if (!nav || nav.querySelector('.aghinst')) return;
  if (aghStandalone()) return;
  nav.append(h('button', { class: 'btn sm aghmob aghinst', title: 'Zainstaluj program na telefonie – ikonka na ekranie, jak aplikacja (Android i iPhone)', onclick: () => aghInstall(), html: '📱 Zainstaluj na telefonie' }));
}
if (typeof xrBuild === 'function') (function () { const o = xrBuild; xrBuild = function (bar, B) { const fresh = !bar.querySelector('.xrtabs'); const r = o.apply(this, arguments); if (fresh) try { const v = bar.querySelector('.xrpane[data-p="view"]'); if (v) v.append(h('span', { class: 'sep' }), h('span', { class: 'xrgrp', title: 'Telefon' }, B('📱 Zainstaluj na telefonie', 'Jak zainstalować program na telefonie z Androidem albo na iPhonie (ikonka na ekranie)', aghInstall))); } catch (e) { } return r; }; })();


/* Łatka 10.4: telefon – przycisk „☰ Menu” u góry (wszystkie zakładki i przyciski z paska w jednym miejscu) */
function aghMenuBtn() {
  const top = document.querySelector('.top'), clk = document.getElementById('clock'); if (!top || !clk || top.querySelector('.aghmenu')) return;
  top.insertBefore(h('button', { class: 'btn sm aghmob aghmenu', title: 'Menu – wszystkie zakładki i polecenia', onclick: e => { e.stopPropagation(); aghMenuOpen(); } }, '☰ Menu'), clk);
}
function aghMenuOpen() {
  const old = document.querySelector('.aghmpan'); if (old) { old.remove(); return; }
  const pan = h('div', { class: 'aghmpan', role: 'menu' });
  document.querySelectorAll('#nav > button').forEach(b => { if (b.offsetParent === null && !b.classList.contains('aghmob')) return; const t = b.textContent.replace(/\s+/g, ' ').trim(); if (!t) return;
    pan.append(h('button', { class: 'aghmi' + (b.classList.contains('active') ? ' on' : ''), role: 'menuitem', onclick: () => { pan.remove(); b.click(); } }, t)); });
  const li = document.querySelector('.top .liveind'); if (li && !document.body.classList.contains('liveview')) pan.append(h('button', { class: 'aghmi', role: 'menuitem', onclick: () => { pan.remove(); li.click(); } }, li.textContent.replace(/\s+/g, ' ').trim() || 'Na żywo'));
  const lc = document.getElementById('liveCnt'); if (lc) pan.append(h('button', { class: 'aghmi', role: 'menuitem', onclick: () => { pan.remove(); showView('mapa'); } }, '● w ruchu teraz: ' + lc.textContent));
  const v = document.querySelector('.top .appver'); if (v && v.textContent.trim()) pan.append(h('div', { class: 'aghmv' }, v.textContent.trim()));
  document.body.append(pan); const f = pan.querySelector('button'); f && f.focus();
  const close = ev => { if (!pan.contains(ev.target)) { pan.remove(); document.removeEventListener('pointerdown', close, true); } };
  document.addEventListener('pointerdown', close, true);
  pan.addEventListener('keydown', ev => { if (ev.key === 'Escape') { pan.remove(); document.querySelector('.aghmenu')?.focus(); } });
}

/* ---------- 3. Podgląd na żywo (naczelnik): tylko oglądanie ---------- */
function aghViewRo() {
  if (!(typeof LIVE !== 'undefined' && (LIVE.mode === 'view' || LIVE.mode === 'edit')) || !/^#(podglad|edycja)=/i.test(location.hash || '')) return;
  document.body.classList.add('liveview');
  const fx = document.getElementById('fxInp'); if (fx) { fx.readOnly = true; fx.setAttribute('inputmode', 'none'); fx.tabIndex = -1; }
  // Szukaj zostaje (tylko ogląda)
  document.querySelectorAll('#gridTools .btn').forEach(b => { if (/openSearch|nextHit/.test(b.getAttribute('onclick') || '')) b.classList.add('aghro'); });
  aghViewManifest();
}
if (typeof showLive === 'function') (function () { const o = showLive; showLive = function (opt) { const r = o.apply(this, arguments); try {
  if (typeof LIVE !== 'undefined' && (LIVE.mode === 'view' || LIVE.mode === 'edit')) { const bx = document.querySelector('.livedlg .uibtn'); if (bx && !bx.querySelector('.aghinst2')) {
    bx.prepend(h('button', { class: 'btn aghinst2', title: 'Ikonka na telefonie / komputerze, która zawsze otwiera ten link (podgląd albo edycja) – działa tak samo jak w przeglądarce', onclick: () => { document.querySelectorAll('.liveov').forEach(x => x.remove()); aghInstall(); } }, '📱 Zainstaluj na telefonie'));
    if (localStorage.getItem(AGH_VIEW_KEY)) bx.prepend(h('button', { class: 'btn', title: 'Ikonka programu na tym urządzeniu przestanie sama otwierać zapamiętany link', onclick: () => { try { localStorage.removeItem(AGH_VIEW_KEY); } catch (e) { } toast('Ten telefon nie będzie już sam otwierał podglądu – link podglądu nadal działa', 'ok'); } }, 'Zapomnij podgląd na tym urządzeniu'));
  } } } catch (e) { } return r; }; })();
if (typeof liveApply === 'function') (function () { const o = liveApply; liveApply = function () { const r = o.apply(this, arguments); try { aghViewRo(); } catch (e) { } try { aghViewManifest(); } catch (e) { } return r; }; })();

/* ---------- 4. Mapa: etykieta = sam numer pociągu; PWJ / PWM / MAN wyraźnie inne ---------- */
let AGH_ROWS = null, AGH_ROWS_K = -1;
function aghRow(uid) {
  if (uid == null) return null;
  const k = (typeof DATA_REV !== 'undefined' ? DATA_REV : 0) + ':' + ((S && S.prace) ? S.prace.length : 0);
  if (!AGH_ROWS || AGH_ROWS_K !== k) { AGH_ROWS = new Map(); AGH_ROWS_K = k; try { for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) AGH_ROWS.set(r.uid, r); } catch (e) { } }
  return AGH_ROWS.get(uid) || null;
}
/* rodzaj z rodzaju pociągu: ROJ/ROM/ROS = pasażerski, PWJ/PWM (i PS…) = próżny / służbowy, MAN = manewry */
function aghKind(rodz, nr, kind) {
  const R = String(rodz || '').toUpperCase().trim();
  if (/MAN/.test(R) || /manewr/i.test(String(nr || ''))) return 'man';
  if (/^P[WS]/.test(R)) return 'srv';
  if (/^R|^M/.test(R)) return 'pas';
  return kind || 'pas';
}
function aghTrainLabel(d) {
  const r = (d && d.r) || aghRow(d && (d.uid != null ? d.uid : d.id));
  const nr = String((r && r.nr != null && r.nr !== '') ? r.nr : (d && d.label != null ? d.label : (d && d.id) || '')).trim();
  const R = String(r && r.rodz || '').toUpperCase().trim();
  const k = aghKind(R, nr, d && d.kind);
  if (k === 'srv') { const pre = R || 'PW'; return new RegExp('^' + pre + '\\b', 'i').test(nr) ? nr : (pre + ' ' + nr).trim(); }
  if (k === 'man') return /\d/.test(nr) ? 'MAN ' + nr.replace(/^MAN\s*/i, '') : 'MAN';
  // pasażerski: rodzaj PKP PLK przed numerem (ROJ = EZT, ROM = szynobus SA, ROS/ROE = lokomotywa, MOM…), gdy brak w danych – z trakcji pojazdu
  let K = /^[A-Z]{3}$/.test(R) ? R : '';
  if (!K) { const ser = String((r && (r.seria || r.skl)) || (d && d.ser) || '').toUpperCase(); K = /\bSA\d|SN8|SR\d|VT|ROM/.test(ser) ? 'ROM' : ser ? 'ROJ' : ''; }
  return K && !new RegExp('^' + K + '\\b').test(nr) ? K + ' ' + nr : nr;
}
/* lista pociągów przed narysowaniem: etykieta bez służby i nazwiska, rodzaj wg rodzaju pociągu, opóźnienie z PKP PLK (gdy brak ręcznego) */
function aghMapPrep(list) {
  for (const d of (list || [])) {
    if (!d || d.id == null || d._agh) continue;
    const r = d.r || aghRow(d.uid != null ? d.uid : d.id);
    const nr = r ? r.nr : d.label;
    if (r) d.kind = aghKind(r.rodz, r.nr, d.kind);
    d.label = aghTrainLabel(d);
    d.driver = '';
    if (!(+d.delay)) { const p = plkDelayFor(nr); if (p) { d.delay = p.d; d.plk = 1; } }
    d._agh = 1;
  }
  return list;
}
if (window.GFX3D && typeof GFX3D.mount === 'function') (function () {
  const o = GFX3D.mount; GFX3D.mount = function () { const ctl = o.apply(this, arguments);
    if (ctl && typeof ctl.update === 'function' && !ctl._agh) { const u = ctl.update; ctl.update = function (list) { try { aghMapPrep(list); } catch (e) { console.warn('etykiety mapy', e); } return u.apply(this, arguments); }; ctl._agh = 1; }
    return ctl; };
})();

/* ---------- 5. Opóźnienia PKP PLK (API Otwarte Dane) ----------
   Klucz tylko w tej przeglądarce (localStorage), wysyłany wyłącznie do pdp-api.plk-sa.pl w nagłówku X-Api-Key.
   Zapytania: słownik stacji „GDYNIA” (raz), rozkład dnia dla tych stacji (raz na dobę), operacje czasu rzeczywistego (co 3 min, tylko gdy otwarta Mapa).
   Limit pakietu Basic: 100 zapytań/h – program robi ok. 20/h. Ręcznie wpisane opóźnienie (⏱) ma zawsze pierwszeństwo. */
const PLK_API = 'https://pdp-api.plk-sa.pl';
const PLK = { dl: new Map(), t: 0, busy: false, err: '', route: null, routeDay: '', n: 0, m: 0 };
const plkNrKeys = nr => { const s = String(nr || '').trim(); const m = /^(\d+)\/(\d+)$/.exec(s); if (m) { const a = m[1], b = a.slice(0, a.length - m[2].length) + m[2]; return [a, b]; } return /^\d+$/.test(s) ? [s] : []; };
function plkDelayFor(nr) { if (!PLK.dl.size) return null; for (const k of plkNrKeys(nr)) { const x = PLK.dl.get(k); if (x) return x; } return null; }
function plkErrText(st, j, e) {
  if (e && !st) return 'brak połączenia z serwerem PKP PLK – sprawdź internet. Jeśli internet działa, serwer PLK nie przyjmuje zapytań z przeglądarki (wtedy opóźnienia PLK nie mogą działać w tym programie).';
  const c = j && (j.errorCode || j.code) || '';
  if (st === 401 && /NotActive/i.test(c)) return 'klucz jest NIEAKTYWNY – kliknij link aktywacyjny z maila od PKP PLK (albo wpisz 8-cyfrowy kod) i zaakceptuj regulamin API.';
  if (st === 401) return 'klucz NIEPRAWIDŁOWY – sprawdź, czy wkleiłeś cały klucz z maila (bez spacji na początku i końcu).';
  if (st === 403) return 'nie zaakceptowano regulaminu API PKP PLK – zaakceptuj go (link w mailu od PLK).';
  if (st === 429) return 'wyczerpany limit zapytań klucza (np. 100 na godzinę) – spróbuj za godzinę.';
  if (st >= 500) return 'serwer PKP PLK ma chwilowy problem (HTTP ' + st + ') – spróbuję później.';
  return 'błąd HTTP ' + st + (j && (j.message || j.title) ? ' – ' + (j.message || j.title) : '');
}
async function plkReq(path, key) {
  let r; try { r = await fetch(PLK_API + path, { headers: { 'X-Api-Key': key, Accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(25000) }); }
  catch (e) { const er = new Error(plkErrText(0, null, e)); er.net = true; throw er; }
  let j = null; try { j = await r.json(); } catch (e) { }
  if (!r.ok) { const er = new Error(plkErrText(r.status, j)); er.status = r.status; throw er; }
  return j;
}
/* „Sprawdź klucz” – GET /api/v1/apikey/info */
async function plkTest(key) {
  key = key || (plkCfg().key || '');
  if (!key) return { ok: false, msg: 'Brak klucza – wklej klucz i kliknij „Zapisz klucz”.' };
  try {
    const j = await plkReq('/api/v1/apikey/info', key); const d = (j && j.data) || j || {};
    if (d.isActive === false) return { ok: false, msg: 'Klucz rozpoznany („' + (d.name || '') + '”), ale NIEAKTYWNY – kliknij link aktywacyjny z maila od PKP PLK i zaakceptuj regulamin API.' };
    return { ok: true, msg: '✓ Klucz DZIAŁA. Nazwa: ' + (d.name || '—') + (d.accessLevel ? ' · pakiet ' + d.accessLevel : '') + (d.hourlyRateLimit ? ' · limit ' + d.hourlyRateLimit + ' zapytań/h' : '') + (d.dailyRateLimit ? ', ' + d.dailyRateLimit + '/dobę' : '') + '.' };
  } catch (e) { return { ok: false, msg: '✗ Klucz nie działa: ' + e.message }; }
}
async function plkRefresh(force) {
  const c = plkCfg(); if (!c.key || PLK.busy) return false;
  if (!force && (document.hidden || (typeof S !== 'undefined' && S.view !== 'mapa'))) return false;
  if (!force && Date.now() - PLK.t < 180e3) return false;
  PLK.busy = true; PLK.t = Date.now();
  try {
    let st = Array.isArray(c.st) && c.st.length && Date.now() - (c.stT || 0) < 30 * 864e5 ? c.st : null;
    if (!st) { const j = await plkReq('/api/v1/dictionaries/stations?search=' + encodeURIComponent('GDYNIA') + '&pageSize=200', c.key); st = ((j && j.stations) || []).filter(x => x && /^gdynia/i.test(String(x.name || x.nm || ''))).map(x => x.id).filter(x => x != null).slice(0, 40); if (!st.length) throw new Error('w słowniku PLK nie ma stacji Gdynia'); plkCfgSet({ ...plkCfg(), st, stT: Date.now() }); }
    const day = (typeof todayIso === 'function' ? todayIso() : new Date().toISOString().slice(0, 10));
    if (!PLK.route || PLK.routeDay !== day) {
      const j = await plkReq(`/api/v1/schedules?dateFrom=${day}&dateTo=${day}&stations=${st.join(',')}&dictionaries=false`, c.key);
      const M = new Map(); for (const rt of ((j && j.routes) || [])) { const ks = new Set([rt.nationalNumber, rt.internationalDepartureNumber, rt.internationalArrivalNumber].filter(Boolean).map(String)); for (const s of (rt.stations || [])) { if (s.arrivalTrainNumber) ks.add(String(s.arrivalTrainNumber)); if (s.departureTrainNumber) ks.add(String(s.departureTrainNumber)); } M.set(rt.scheduleId + '/' + rt.orderId, [...ks]); }
      PLK.route = M; PLK.routeDay = day;
    }
    const j = await plkReq(`/api/v1/operations?stations=${st.join(',')}&withPlanned=true&fullRoutes=true&pageSize=2000`, c.key);
    const D = new Map(); let n = 0;
    for (const t of ((j && j.trains) || [])) {
      n++; const nums = PLK.route.get(t.scheduleId + '/' + t.orderId); if (!nums) continue;
      let dl = null; for (const s of (t.stations || [])) { const a = s.actualDeparture ? s.departureDelayMinutes : s.actualArrival ? s.arrivalDelayMinutes : null; if (a != null) dl = +a; }
      const x = t.trainStatus === 'X' ? { d: 0, x: 1 } : dl != null ? { d: Math.round(dl), st: t.trainStatus } : null; if (!x) continue;
      for (const k of nums) D.set(k, x);
    }
    PLK.dl = D; PLK.n = n; PLK.err = '';
    plkCfgSet({ ...plkCfg(), last: { t: Date.now(), n, m: D.size, err: '' } });
    return true;
  } catch (e) { PLK.err = e.message || String(e); plkCfgSet({ ...plkCfg(), last: { t: Date.now(), err: PLK.err } }); return false; }
  finally { PLK.busy = false; }
}
setInterval(() => { plkRefresh(false).catch(() => { }); }, 30e3);
function plkStatusText() {
  const c = plkCfg(); if (!c.key) return '';
  const L = c.last; if (!L) return 'PLK: łączę…';
  const tm = new Date(L.t).toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit' });
  return L.err ? 'PLK: błąd ' + tm : `PLK ✓ ${tm}`;
}
if (typeof mapTick === 'function') (function () { const o = mapTick; mapTick = function () { const r = o.apply(this, arguments); try {
  const side = document.getElementById('m3side'); const tx = plkStatusText(); const hd = side && side.querySelector('h4');
  if (hd) { let s = hd.querySelector('.plkst'); if (!tx) { if (s) s.remove(); } else { if (!s) { s = h('span', { class: 'plkst' }); hd.append(s); } s.textContent = tx; const L = plkCfg().last; s.classList.toggle('err', !!(L && L.err)); s.title = L && L.err ? 'Opóźnienia PKP PLK: ' + L.err : 'Opóźnienia z PKP PLK – ostatnie pobranie. Ręcznie wpisane ⏱ ma pierwszeństwo.'; } }
  if (side && PLK.dl.size) side.querySelectorAll('.m3t').forEach(x => { const t = (MV.list || []).find(y => String(y.id) === x.dataset.id); const em = x.querySelector('em.dl'); if (t && t.plk && em) { em.classList.add('plk'); em.title = 'Opóźnienie z PKP PLK'; } });
  if (S.view === 'mapa') plkRefresh(false).catch(() => { });
} catch (e) { } return r; }; })();
/* karta w Ustawieniach: zapis, „Sprawdź klucz”, stan pobierania */
function plkCard() {
  const c = plkCfg();
  const inp = h('input', { class: 'inp', type: 'text', autocomplete: 'off', spellcheck: 'false', 'data-lpignore': 'true', 'data-1p-ignore': 'true', 'data-form-type': 'other', style: '-webkit-text-security:disc;text-security:disc', /* Łatka 10.10: zwykłe pole (zakryte kropkami) – przeglądarka nie pyta „Zapisać hasło?” przy pracy w arkuszach */ placeholder: c.key ? '•••••••• (zapisany)' : 'wklej klucz z maila od PKP PLK' });
  const st = h('div', { class: 'muted', style: 'margin-top:6px' });
  const res = h('div', { class: 'plkres', style: 'display:none' });
  const show = (ok, msg) => { res.style.display = ''; res.className = 'plkres ' + (ok ? 'ok' : 'err'); res.textContent = msg; };
  const paint = () => { const x = plkCfg(); const L = x.last; st.textContent = !x.key ? 'Brak klucza – na mapie są tylko opóźnienia wpisane ręcznie (⏱).' : '✓ Klucz zapisany na tym komputerze (' + fmtWhen(x.t || Date.now()) + '). Opóźnienia pobierają się same co 3 minuty, gdy otwarta jest Mapa 3D.' + (L ? '\nOstatnie pobranie: ' + fmtWhen(L.t) + (L.err ? ' – BŁĄD: ' + L.err : ` – ${L.n || 0} pociągów PLK, z numerem pociągu: ${L.m || 0}.`) : ''); };
  st.style.whiteSpace = 'pre-line'; paint();
  const test = async () => { show(true, 'Sprawdzam klucz…'); const r = await plkTest(); show(r.ok, r.msg); if (r.ok) { PLK.t = 0; await plkRefresh(true); } paint(); };
  return h('div', { class: 'dcard' }, h('h3', {}, 'Opóźnienia PKP PLK'),
    h('p', { class: 'muted', style: 'margin:0 0 8px' }, 'Klucz do „API Otwarte Dane” PKP PLK (darmowy – formularz na stronie PLK). Klucz zostaje wyłącznie w tej przeglądarce: nie jest wysyłany w pracy na żywo, nie trafia do kopii ani eksportu. Program wysyła go tylko do serwera PKP PLK (pdp-api.plk-sa.pl). Nie wklejaj go nigdzie indziej.'),
    h('label', { class: 'ufield' }, h('span', {}, 'Klucz API'), inp),
    h('div', { style: 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap' },
      h('button', { class: 'btn sm pri', onclick: async () => { const v = inp.value.trim(); if (!v) { toast('Wklej klucz'); return; } plkCfgSet({ ...plkCfg(), key: v, t: Date.now(), last: null }); PLK.route = null; PLK.dl = new Map(); inp.value = ''; inp.placeholder = '•••••••• (zapisany)'; toast('Klucz PKP PLK zapisany na tym komputerze – sprawdzam…', 'ok'); await test(); } }, 'Zapisz klucz'),
      h('button', { class: 'btn sm', title: 'Pyta serwer PKP PLK, czy klucz jest ważny i aktywny, i od razu pobiera opóźnienia', onclick: test }, '🔌 Sprawdź klucz'),
      h('button', { class: 'btn sm', onclick: async () => { if (!(await uiConfirm('Usunąć klucz PKP PLK z tego komputera?'))) return; const x = plkCfg(); delete x.key; delete x.last; plkCfgSet(x); PLK.dl = new Map(); PLK.route = null; res.style.display = 'none'; paint(); toast('Klucz usunięty'); } }, 'Usuń klucz')),
    res, st);
}

/* ---------- 6. Samouczek: „Nowości” od najstarszej do najnowszej ---------- */
/* kolejność wpisów z historii wydań (pierwsze pojawienie się w programie); nowe wpisy – wg kolejności dopisania (TUT._n z main.js) – zawsze na końcu */
const AGH_TUT_ORDER = [
  'Ikonka programu na pulpicie (instalacja jak aplikacja)',
  'Nowy rozkład jazdy z pliku Excel – jak wczytać i jak cofnąć',
  'Zgasł prąd / padł komputer / nie ma internetu – co wtedy?',
  'Delete – usuwanie wpisu do końca',
  'Pasek u góry i Aa Formatowanie na każdej zakładce',
  'Pasek „Szybki dostęp” (małe przyciski nad wstążką)',
  'Mapa – nazwy stacji i przystanków',
  'Parametry taboru – miejsca, masy, długość, prędkość',
  'PK+PH – skąd są liczby i jak je poprawić lub usunąć',
  'Kopiowanie i wklejanie razem z kolorami (Ctrl+C / Ctrl+V)',
  'Sytuacja taborowa – domyślne rozmiary czcionek',
  'Przykładowa Sytuacja taborowa do wydruku',
  'Oficjalne kolory Sytuacji taborowej',
  'Znak wodny na wydruku Sytuacji',
  'Sytuacja zawsze na jednej kartce',
  'Dopisany pojazd – numer na czarno',
  'Długie uwagi i hala na drugiej kartce',
  'Pobierz PDF / Excel – cały miesiąc',
  'Liczniki – jak Sytuacja taborowa',
  'Liczniki – położenie z Sytuacji taborowej',
  'EZT – bez podpowiedzi terminu PK',
  'Wydruk Sytuacji – szerokie UWAGI, równe linie',
  'Liczniki – bez szarych kilometrów',
  'PK+PH – wyliczanie km wyłączone',
  'Autobusy – termin PK i PH liczony od wpisu',
  'PK+PH – bez prognozy przeglądów',
  'Próba hamulca (PH) – cykle autobusów',
  'PK+PH – pojazd poza Gdynią wykreślony',
  'Wczytanie planu obiegów – 1:1, bez dubli',
  'Zestawienia pociągów z planu (np. EN57+EN57)',
  'Przesuwanie zakładek myszką (jak w Excelu)',
  'Obiegi zawsze w całości – bez zwijania',
  'Kopiuj, wytnij, wklej – w każdej zakładce, także godziny',
  'Paliwo z planu zawsze w UWAGACH PRZEJŚCIA',
  'Sytuacja: numer wyjazdowy - numer handlowy',
  'PALIWO: wiersze jak w Excelu (wstaw, usuń kilka naraz)',
  'Skróty Excela we wszystkich zakładkach (Ctrl+R, Ctrl+strzałka, Ctrl+−)',
  'Wczytaj rozkład tylko do D albo tylko do C',
  'Suma częściowa (np. km dla każdego obiegu)',
  'Ostatnio używane funkcje (★)',
  'Tabela przestawna i Konsoliduj (pełne, jak w Excelu)',
  'Sytuacja: wydruk zawsze na jednej kartce z halą',
  'Żywe formuły w komórkach (=SUMA, =A1+B2…)',
  'PK+PH: tabela CYKL PRZEGLĄDÓW (P1, P2, PH) dla każdej jednostki',
  'Liczniki współgrają z PK+PH i Sytuacją',
  'Formuły: kopiowanie, wypełnianie, $ i F4',
  'PK+PH: prognoza przeglądu EZT w kalendarzu (P1?, P2!)',
  'PK+PH: km dzienne wpisane ręcznie (np. 412 km) – EZT, hybrydy, SA',
  'PK+PH: w kalendarzu „1 535/1 700” – km od przeglądu / granica',
  'PK+PH: kalendarz sam liczy przegląd – dni i km, kolory',
  'Formuły z innej zakładki: =\'PARAMETRY TABORU\'!C1',
  'PK+PH: LEGENDA – kolory, wpisy, cykle i tolerancje',
  'Sytuacja i Liczniki: pojazd wraca z Chojnic – sam dostaje kolor swojej grupy',
  'Sytuacja: przycisk „📥 Wczytaj z Excela” zawsze widoczny',
  'Nazwy pobieranych plików: miesiąc i rok',
  'Po wczytaniu z Excela: lista pominiętych pojazdów',
  'PK+PH: „⚠ ile na tolerancji” jednym kliknięciem',
  'Sytuacja: kiedy ostatnio wczytano z Excela',
  'Menu pod prawym przyciskiem zawsze mieści się na ekranie',
  'PALIWO: wiersze stoją w miejscu',
  'PRACA: pojazdy duże i czytelne',
  'KM: dopiski nie zerują licznika, dojazd do GP / CIS',
  'PRACA: małe litery',
  'Wagony rowerowe 120A w PK+PH',
  'Nowa zakładka: PARAMETRY EZT (zmiana parametrów na EZT)',
  'Nowa zakładka: PRZEKROCZENIE GODZIN (druk poziomo)',
  'Nowa zakładka: TAŚMY PRĘDKOŚCIOMIERZY (4 albo 6 na kartce)',
  'SYTUACJA: „+ Nowy dzień” = dokładna kopia',
  'PK+PH: przy P2 samo „P2”, w Chojnicach samo „CH”',
  'Zmiana nazwy każdej zakładki',
  'Bez czerwonych linii, bez ucinania, równa czcionka',
  'SYTUACJA: P2 bordo, PUC4 granat',
  'Czcionka i rozmiar widoczne na pasku',
  'Pasek fx – poprawianie i usuwanie treści',
];
function aghTutKey(c) { const i = AGH_TUT_ORDER.indexOf(c.t); return i >= 0 ? i : 1000 + (c._n != null ? c._n : 99999); }
function aghTutSort() {
  const idx = []; TUT.forEach((c, i) => { if (c && c.g === 'Nowości') idx.push(i); }); if (idx.length < 2) return;
  const items = idx.map(i => TUT[i]).map((c, j) => [c, j]).sort((a, b) => aghTutKey(a[0]) - aghTutKey(b[0]) || a[1] - b[1]).map(x => x[0]);
  const sp = Array.prototype.splice; for (let j = idx.length - 1; j >= 0; j--) sp.call(TUT, idx[j], 1); sp.call(TUT, Math.min(idx[0], TUT.length), 0, ...items);
}
if (typeof tutOpen === 'function') (function () { const o = tutOpen; tutOpen = function (start) { const cur0 = typeof start === 'number' ? TUT[start] : null; try { aghTutSort(); } catch (e) { } if (cur0) { const i = TUT.indexOf(cur0); if (i >= 0) arguments[0] = i; } return o.apply(this, arguments); }; })();

/* aktualne opisy (po ostatnich łatkach) – prosty język, kroki „kliknij…” */
function aghTutFix(t, f) { const c = TUT.find(x => x && x.t === t); if (c) try { f(c); } catch (e) { } }
aghTutFix('Jak wygląda program – co gdzie jest', c => { c.s = c.s.map(x => /^Na dole ekranu są zakładki/.test(x) ? 'Na dole ekranu są zakładki – tak jak arkusze w Excelu: prace <b>(D)</b> i <b>(C)</b>, <b>PALIWO</b>, <b>PK+PH</b>, <b>SYTUACJA TABOROWA</b>, <b>OZNACZENIA SA</b>, <b>PARAMETRY TABORU</b>, <b>ZMIANY PARAMETRÓW EZT</b>, <b>PRZEKROCZENIE GODZIN</b> i <b>TAŚMY PRĘDKOŚCIOMIERZY</b>. Gdy nie mieszczą się na ekranie – przewiń pasek w bok.' : x); });
aghTutFix('Zakładki na dole (D, C, PALIWO, PK+PH, SYTUACJA)', c => { c.s = [...c.s, 'Są też zakładki: <b>OZNACZENIA SA</b>, <b>PARAMETRY TABORU</b>, <b>ZMIANY PARAMETRÓW EZT</b>, <b>PRZEKROCZENIE GODZIN</b> i <b>TAŚMY PRĘDKOŚCIOMIERZY</b> – w każdym miesiącu.', 'Nazwę każdej zakładki możesz zmienić: kliknij ją <b>dwa razy</b> (albo prawy przycisk → <b>Zmień nazwę</b>), wpisz nową nazwę i naciśnij Enter.']; c.kw += ' oznaczenia parametry ezt przekroczenie godzin taśmy prędkościomierzy zmień nazwę'; });
aghTutFix('Sytuacja taborowa na nowy dzień', c => { c.s = ['Na dole kliknij zakładkę <b>SYTUACJA TABOROWA</b>.',
  'Otwórz dzień, z którego robisz kopię (np. <b>13/14</b> na dole), i kliknij <b>＋ Nowy dzień</b> – program zrobi <b>14/15</b> i od razu go otworzy. Działa tak samo przez koniec miesiąca i roku (31/01 → 01/02).',
  'Nowy dzień to <b>dokładna kopia 1:1</b> poprzedniego: praca, położenie, uwagi, terminy, kolory.',
  'Wyjątek – <b>Praca na nowy dzień wygrywa</b>: jeśli pojazd ma wpisane kursy w zakładce Pracy na ten nowy dzień, kolumny <b>PRACA</b> i <b>POŁOŻENIE</b> program bierze z Pracy, a nie z kopii.',
  'Popraw to, co się zmieniło: kliknij komórkę, wpisz, Enter.',
  '<b>Szare</b> wpisy to podpowiedzi programu – zaznacz je, kliknij prawym przyciskiem → <b>Wpisz podpowiedzi w zaznaczeniu</b> (albo Alt+P), a wpiszą się na stałe.']; c.kw += ' kopia 1:1 praca wygrywa'; });
aghTutFix('SYTUACJA: „+ Nowy dzień” = dokładna kopia', c => { c.s = ['Kliknij <b>+ Nowy dzień</b> – nowa zakładka (np. 15/16) jest <b>identyczną kopią 1:1</b> poprzedniej (14/15): praca, położenie, uwagi, kolory.',
  '<b>Praca na nowy dzień wygrywa</b>: gdy pojazd ma w Pracy kursy na ten nowy dzień, PRACA i POŁOŻENIE biorą się z Pracy, a nie z kopii.',
  'Potem poprawiasz tylko to, co się zmieniło.', 'Ctrl+Z cofa zmiany jak zwykle.']; c.kw += ' praca wygrywa'; });
aghTutFix('Wpisać tankowanie (PALIWO)', c => { c.s = [...c.s, 'Wiersze same ustawiają się wg <b>dnia</b>, a w dniu wg <b>godziny w dobie</b> (od 00:00 do 23:59). Wiersz bez godziny zostaje tam, gdzie go wpisałeś.', 'Wpisanie dyspozytora albo litrów nie przesuwa wiersza.']; c.kw = (c.kw || '') + ' sortowanie godzina kolejność'; });
aghTutFix('Przeglądy PK+PH (P1, P2, PH)', c => { c.s = c.s.map(x => /Prognoza/.test(x) && /podpowiada/.test(x) ? 'Termin następnego przeglądu program pokazuje <b>w kalendarzu</b> (dni przy pojeździe). Kolumna „Prognoza przeglądów” jest na razie pusta.' : x); });
aghTutFix('PK+PH – skąd są liczby i jak je poprawić lub usunąć', c => { c.s = c.s.map(x => /^Prognoza przeglądów, Do P1 i Km od PK/.test(x) ? '<b>Do P1</b> i <b>Km od PK</b> program liczy sam: ostatni wpisany przegląd (P1, P2, PH) + cykl serii (przycisk <b>⚙ Cykle przeglądów</b>) + kilometry z Pracy. Terminy przeglądów widać w kalendarzu.' : /^Prognoza sama przechodzi/.test(x) ? 'Terminy w kalendarzu same przechodzą na kolejne miesiące (styczeń, luty…) – otwórz zakładkę PK+PH nowego miesiąca, przeglądy już tam są.' : x); });
aghTutFix('Praca na żywo – kilka komputerów naraz', c => { c.s = [...c.s, 'Link <b>podglądu</b> działa też na telefonie (np. dla naczelnika): otwórz go, a potem kliknij u góry napis „PODGLĄD NA ŻYWO” → <b>📱 Zainstaluj na telefonie</b>. Ikonka zawsze otworzy podgląd. W podglądzie nic nie da się zmienić, a dane odświeżają się same.']; c.kw = (c.kw || '') + ' telefon naczelnik podgląd'; });
aghTutFix('Mapa 3D', c => { c.s = [...c.s, 'Na etykiecie pociągu jest <b>rodzaj i numer pociągu</b> (bez nazwisk). Jazdy próżne mają przed numerem rodzaj i kolor <b>fioletowy</b> (np. <b>PWJ 556222</b>, <b>PWM 556313</b>), manewry – <b>MAN</b> i kolor pomarańczowy, pasażerskie – czerwony, z rodzajem przed numerem: <b>ROJ</b> (elektryczny zespół – EZT, np. <b>ROJ 50241</b>) albo <b>ROM</b> (spalinowy – szynobus SA, np. <b>ROM 90309</b>).', 'Opóźnienie (np. <b>+4\'</b>) – wpisane przyciskiem ⏱ albo pobrane z PKP PLK (gdy w Ustawieniach jest klucz PLK).']; c.kw = (c.kw || '') + ' etykieta numer pociągu pwj pwm man opóźnienie plk'; });
aghTutFix('Ustawienia', c => { c.s = c.s.map(x => /Klucz <b>Opóźnienia PKP PLK<\/b>/.test(x) ? 'Klucz <b>Opóźnienia PKP PLK</b> wpisuje się tylko tutaj – wklej go i kliknij <b>Zapisz klucz</b>, potem <b>🔌 Sprawdź klucz</b>. Nigdy nie wysyłaj go nikomu.' : x); });

/* nowe rozdziały (dopisane na końcu – najnowsze) */
TUT.push(
  { g: 'Nowości', t: 'Program na telefonie (Android i iPhone) – ikonka jak aplikacja', ic: '📱', kw: 'telefon komórka smartfon android iphone ipad zainstaluj na telefonie ekran początkowy udostępnij dodaj do ekranu safari chrome aplikacja ikonka',
    s: ['<b>Android</b>: otwórz program w <b>Chrome</b> → dotknij <b>⋮</b> (prawy górny róg) → <b>Zainstaluj aplikację</b> (albo <b>Dodaj do ekranu głównego</b>) → <b>Zainstaluj</b>.',
      '<b>iPhone</b>: otwórz program w <b>Safari</b> → dotknij <b>Udostępnij</b> (kwadrat ze strzałką ⬆ na dole) → <b>Do ekranu początkowego</b> → <b>Dodaj</b>.',
      'Na telefonie u góry jest przycisk <b>📱 Zainstaluj na telefonie</b> – pokazuje te kroki. Na komputerze: <b>Aa Formatowanie</b> → karta <b>Widok</b> → <b>📱 Zainstaluj na telefonie</b>.',
      'Na telefonie menu, przyciski i zakładki na dole <b>przesuwasz palcem w bok</b>. Tabelę przewijasz palcem, a powiększasz dwoma palcami (albo suwakiem na dole).'],
    show: { view: 'grid', sel: '#nav' } },
  { g: 'Nowości', t: 'Podgląd i edycja na żywo – dla każdego, także jako aplikacja', ic: '👁', kw: 'podgląd naczelnik każdy telefon link edycji link podglądu aplikacja tylko do odczytu na żywo odświeża',
    s: ['Dyspozytor: kliknij u góry napis <b>„na żywo”</b> i skopiuj <b>Link PODGLĄDU</b> – wyślij go naczelnikowi (tylko osobom z firmy).',
      'Każdy z linkiem (naczelnik, mistrz, drugi dyspozytor) otwiera go na telefonie albo komputerze. Widzi Pracę, Sytuację, PK+PH, Paliwo – wszystko odświeża się samo po kilku sekundach.',
      'W podglądzie <b>nic nie da się zmienić</b> – nie ma przycisków do wpisywania, a próba wpisu pokazuje „tylko do odczytu”.',
      'Kliknij u góry napis <b>na żywo</b> → <b>📱 Zainstaluj na telefonie</b>. Działa <b>tak samo dla linku podglądu i linku edycji</b>: ikonka zawsze otworzy ten link, który był otwarty przy instalacji – z linku edycji można pisać, z linku podglądu tylko oglądać.'] },
  { g: 'Nowości', t: 'Mapa: na etykiecie rodzaj i numer pociągu (ROJ, ROM, PWJ, PWM)', ic: '🏷', kw: 'mapa etykieta numer pociągu rodzaj roj rom kategoria bez nazwiska służba pwj pwm man próżny manewry kolor',
    s: ['Na mapie przy pociągu jest <b>tylko numer pociągu</b> – bez numeru służby i bez nazwiska.',
      'Jazdy próżne mają rodzaj przed numerem i fioletowy pasek: <b>PWJ 556222</b>, <b>PWM 556313</b>. Manewry: <b>MAN</b> (pomarańczowy). Pasażerskie (czerwony): rodzaj i numer – <b>ROJ 50241</b> (EZT), <b>ROM 90309</b> (szynobus SA).',
      'Kto prowadzi – kliknij pociąg na liście „W ruchu” po prawej.'] },
  { g: 'Nowości', t: 'Opóźnienia PKP PLK – jak sprawdzić, czy klucz działa', ic: '🔌', kw: 'pkp plk klucz api opóźnienia sprawdź klucz działa mapa otwarte dane',
    s: ['Kliknij w menu <b>Ustawienia</b> → karta <b>Opóźnienia PKP PLK</b>.',
      'Wklej klucz z maila od PKP PLK i kliknij <b>Zapisz klucz</b> (albo <b>🔌 Sprawdź klucz</b>, gdy klucz już jest).',
      'Działa: zielony napis <b>„✓ Klucz DZIAŁA”</b> z nazwą i limitem zapytań, a niżej „Ostatnie pobranie: … pociągów PLK”.',
      'Nie działa: czerwony napis z przyczyną – np. klucz nieprawidłowy, nieaktywny (kliknij link aktywacyjny z maila i zaakceptuj regulamin), limit wyczerpany albo brak połączenia z serwerem PLK.',
      'Na <b>Mapie 3D</b>, w liście „W ruchu”, obok tytułu widać <b>PLK ✓ 12:03</b> (godzina pobrania), a przy pociągach opóźnienie, np. <b>+4\' PLK</b>. Opóźnienie wpisane ręcznie (⏱) ma zawsze pierwszeństwo.'],
    show: { view: 'ust', sel: '#nav' } }
);

/* ---------- start ---------- */
function aghBoot() { try { aghNavBtn(); } catch (e) { } try { aghMenuBtn(); } catch (e) { } try { aghViewRo(); } catch (e) { } try { aghTutSort(); } catch (e) { } }
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', () => setTimeout(aghBoot, 0)) : setTimeout(aghBoot, 0);
