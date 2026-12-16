// agJ: atrapa Firebase Realtime Database (REST + strumień SSE) ze sterowaniem awariami.
// /__ctl/down?ms=N – przez N ms zrywa wszystkie zapytania GET (strumień i odczyt) i zamyka otwarte strumienie („brak internetu” u odbiorców)
// /__ctl/mute?on=1 – strumienie żyją, ale nie dostają zmian (półotwarte połączenie – wykrywa strażnik)
// /__ctl/silent?on=1 – jak mute, a do tego bez keep-alive (martwe połączenie)
// /__ctl/stats – liczniki zapytań
const http = require('http'); const url = require('url');
const PORT = +(process.argv[2] || 8790); const KA = +(process.env.KA || 0);
let store = {}; const subs = []; let off = false, downUntil = 0, mute = false, silent = false; const stats = { get: 0, sse: 0, patch: 0, put: 0, meta: 0, shallow: 0 };
const get = p => p.split('/').filter(Boolean).reduce((o, k) => o == null ? undefined : o[k], store);
function setp(p, v) { const ks = p.split('/').filter(Boolean); if (!ks.length) { store = v || {}; return; } let o = store; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; } const l = ks[ks.length - 1]; if (v == null) delete o[l]; else o[l] = v; }
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PATCH,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': '*' };
const send = (p, ev, data) => { if (mute) return; for (const s of subs) if (p.startsWith(s.p + '/') || p === s.p) { const rel = p === s.p ? '/' : p.slice(s.p.length); s.r.write(`event: ${ev}\ndata: ${JSON.stringify({ path: rel, data })}\n\n`); } };
if (KA) setInterval(() => { if (silent) return; for (const s of subs) s.r.write('event: keep-alive\ndata: null\n\n'); }, KA);
http.createServer((q, r) => {
  const u = url.parse(q.url, true); const p = u.pathname.replace(/\.json$/, '').replace(/\/+$/, '');
  if (u.pathname.startsWith('/__ctl/')) {
    const c = u.pathname.slice(7);
    if (c === 'down') { downUntil = Date.now() + (+u.query.ms || 3000); for (const s of subs.splice(0)) s.r.destroy(); }
    if (c === 'mute') mute = u.query.on === '1';
    if (c === 'silent') { silent = mute = u.query.on === '1'; }
    if (c === 'reset') { store = {}; }
    if (c === 'off') { off = u.query.on === '1'; if (off) for (const s of subs.splice(0)) s.r.destroy(); }
    r.writeHead(200, { ...H, 'Content-Type': 'application/json' }); return r.end(JSON.stringify({ stats, subs: subs.length, down: downUntil > Date.now(), mute }));
  }
  if (off && !q.headers['x-ctl']) { q.socket.destroy(); return; } // brak internetu
  if (q.method === 'OPTIONS') { r.writeHead(204, H); return r.end(); }
  if (q.method === 'GET' && Date.now() < downUntil) { q.socket.destroy(); return; }
  if (q.method === 'GET' && /event-stream/.test(q.headers.accept || '')) {
    stats.sse++;
    r.writeHead(200, { ...H, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    r.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: get(p) ?? null })}\n\n`);
    const s = { p, r }; subs.push(s); q.on('close', () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }); return;
  }
  if (q.method === 'GET') {
    stats.get++; if (/\/meta$/.test(p)) stats.meta++;
    let v = get(p) ?? null; if (u.query.shallow === 'true' && v && typeof v === 'object') { stats.shallow++; v = Object.fromEntries(Object.keys(v).map(k => [k, true])); }
    r.writeHead(200, { ...H, 'Content-Type': 'application/json' }); return r.end(JSON.stringify(v));
  }
  if (q.method === 'PATCH' || q.method === 'PUT' || q.method === 'DELETE') {
    let b = ''; q.on('data', d => b += d); q.on('end', () => {
      if (q.method === 'PATCH') { stats.patch++; const body = JSON.parse(b || '{}'); for (const [k, v] of Object.entries(body)) setp(p + '/' + k, v); send(p, 'patch', body); }
      else { stats.put++; const v = q.method === 'DELETE' ? null : JSON.parse(b || 'null'); setp(p, v); send(p, 'put', v); }
      r.writeHead(200, { ...H, 'Content-Type': 'application/json' }); r.end(b || 'null');
    }); return;
  }
  r.writeHead(405, H); r.end();
}).listen(PORT, '127.0.0.1', () => console.log('mock ok ' + PORT));
