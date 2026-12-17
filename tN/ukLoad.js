// wczytanie kopii użytkownika (tylko lokalnie, w przeglądarce testowej)
const fs = require('fs');
module.exports = async (p, html, json) => {
  await p.goto('file://' + html); await p.waitForTimeout(2000);
  const txt = fs.readFileSync(json, 'utf8');
  await p.evaluate(t => { const x = JSON.parse(t); applyLoadedState(x); save(true); }, txt);
  await p.waitForTimeout(800); await p.reload(); await p.waitForTimeout(2500);
};
