// Ręczne przesunięcie PH/P1: wpis jutro (8. doba) → następny = jutro + cykl
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(() => {
    const out = {}; const t = todayIso(); const put = (id, d, v) => { const mon = d.slice(0, 7), day = +d.slice(8); S.pkph = S.pkph || {}; S.pkph[mon] = S.pkph[mon] || {}; S.pkph[mon][id] = S.pkph[mon][id] || {}; S.pkph[mon][id][day] = v; MECH.invalidate(); };
    const ids = (S.fleet || []).map(f => f.id);
    const ph = ids.find(id => /133-029/.test(id)); const p1 = ids.find(id => /138-001/.test(id));
    out.ids = [ph, p1];
    // PH: ostatni 7 dni temu, wpis ręczny jutro (8. doba)
    put(ph, addDays(t, -7), 'PH'); put(ph, addDays(t, 1), 'PH');
    const cyc = MECH.cycle(MECH.veh(ph)).PH; out.phDni = cyc && cyc.dni;
    const marks = {}; for (let i = 0; i <= 12; i++) { const d = addDays(t, i); const m = pkNxMark(ph, d, ''); if (m) marks[i] = m.replace(/<[^>]+>/g, ''); }
    out.phMarks = marks;
    let F = null; try { F = MECH.forecast(ph); } catch (e) { out.fe = e.message; } out.phF = F && F.next;
    out.phNast = pkCycCell({ id: ph }, 'PH', 'nast', t).raw;
    // P1 SA138: ostatni 6 dni temu, zrobiony dziś wieczorem/jutro (7. dzień)
    put(p1, addDays(t, -6), 'P1'); put(p1, addDays(t, 1), 'P1');
    const c1 = MECH.cycle(MECH.veh(p1)).P1; out.p1Dni = c1 && c1.dni;
    const m1 = {}; for (let i = 0; i <= 12; i++) { const d = addDays(t, i); const m = pkNxMark(p1, d, ''); if (m) m1[i] = m.replace(/<[^>]+>/g, ''); }
    out.p1Marks = m1; out.p1Nast = pkCycCell({ id: p1 }, 'P1', 'nast', t).raw;
    return out;
  });
  console.log(JSON.stringify(r));
  const phDue = 1 + (r.phDni || 7);
  ok('PH: prognoza po ręcznym wpisie jutro = jutro + ' + r.phDni + ' dni', Object.entries(r.phMarks).some(([i, m]) => +i === phDue && /PH\?/.test(m)), JSON.stringify(r.phMarks));
  ok('PH: brak starej prognozy na dziś', !Object.entries(r.phMarks).some(([i, m]) => +i === 0 && /PH/.test(m)), JSON.stringify(r.phMarks));
  const p1Due = 1 + (r.p1Dni || 6);
  ok('P1: prognoza po wpisie w 7. dniu = +' + r.p1Dni + ' dni', Object.entries(r.p1Marks).some(([i, m]) => +i === p1Due && /P1\?/.test(m)), JSON.stringify(r.p1Marks));
});
