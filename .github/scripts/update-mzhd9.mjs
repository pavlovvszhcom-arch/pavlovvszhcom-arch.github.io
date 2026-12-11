// Автообновление сайта МЖД9 (centropolis/index.html) из PlanRadar.
// Запускается GitHub Actions по расписанию. Нужен секрет PLANRADAR_API_KEY.
// Данные 1С (G1C) не трогаются: берутся из текущего index.html.

// ---- ядро: одинаково работает в Node и в браузере (для проверки) ----
async function buildSite(getJson, html, TODAY) {
  const CUST = '238639', PROJ = '242351';
  const all = [], inc = [];
  for (let p = 1; p <= 20; p++) {
    const j = await getJson(`/api/v2/${CUST}/projects/${PROJ}/tickets?page=${p}&pagesize=500`);
    all.push(...j.data); inc.push(...(j.included || []));
    if (j.data.length < 500) break;
  }
  const mem = await getJson(`/api/v1/${CUST}/projects/${PROJ}/memberships`);
  const users = {}, groups = {};
  [...inc, ...(mem.included || [])].forEach(i => { if (i.type === 'users') users[i.id] = i.attributes; if (i.type === 'groups') groups[i.id] = i.attributes; });
  const GN = { bjdq: 'УСМР Железно МЖД 9', naqa: 'ИП Лысова(группа)', wjwp: 'Нуждин & Денисов', wjdw: 'ИП Фарисей' };
  const V = all.map(t => t.attributes);
  const R = V.filter(a => a['ticket-type-id'] === 'zxmzze'), D = V.filter(a => a['ticket-type-id'] === 'ogelzj');
  const tv = (a, f) => a['typed-values'][f];
  const F = ['tf2ee7c529db9998a5', 'tf13479363260d8b71', 'tf6233fbe1c483be2b'];
  const ids = new Set(); R.forEach(t => F.forEach(f => { const v = tv(t, f); if (v) ids.add(v); }));
  const ej = await getJson(`/api/v2/${CUST}/projects/${PROJ}/ticket_types/lists/entries?` + [...ids].map(i => 'entry_ids[]=' + i).join('&'));
  const E = {}; (ej.data || []).forEach(e => E[e.id] = e.attributes.name);
  const S = { lm: 'open', ol: 'in_work', ex: 'feedback', ky: 'rejected', ma: 'resolved', gk: 'closed' };
  const KMAP = { 'Базовая отделка': 'b', 'Получистовая Whitebox': 'w', 'Чистовая отделка STONE': 's', 'Чистовая отделка WOOD': 'd', 'Черновая отделка': 'c' };
  const STM = { 'Не готово к передаче': 'x', 'Не выполнен обход': 'n', 'Готово к передаче': 'g' };
  const byUuid = {}, byRoom = {}; R.forEach(a => { a._d = []; byUuid[a.uuid] = a; });
  R.forEach(a => { const k = tv(a, 'gf5e459e8506e213e1'); const cur = byRoom[k]; if (!cur || (!tv(cur, 'tf4d0052ae64861e83') && tv(a, 'tf4d0052ae64861e83'))) byRoom[k] = a; });
  let unl = 0; D.forEach(d => { const r = byRoom[tv(d, 'gf5e459e8506e213e1')] || byUuid[d['parent-id']]; if (r) r._d.push(d); else unl++; });
  const due = d => d['due-date'] || tv(d, 'tf39fddbe2f47c50cb');
  const isOd = d => ['open', 'in_work', 'feedback'].includes(S[d['status-id']]) && due(d) && due(d) < TODAY;
  const numOf = a => tv(a, 'tf3801e8d548ee5e1f') || +((a.subject || '').match(/\d+/) || [])[0] || null;
  const room = a => {
    const c = { open: 0, in_work: 0, feedback: 0, rejected: 0, resolved: 0, closed: 0 }; let od = 0;
    a._d.forEach(d => { c[S[d['status-id']]]++; if (isOd(d)) od++; });
    const u = c.open + c.in_work + c.feedback;
    const o = { n: numOf(a), s: tv(a, 'tf9df10f8e01c0137a'), st: STM[E[tv(a, 'tf6233fbe1c483be2b')]], p: tv(a, 'tf4285dbdc183ace7e'), f: tv(a, 'tf4d0052ae64861e83'), t: a._d.length, u };
    if (a._d.length) { Object.assign(o, { o: c.open, w: c.in_work, a: c.feedback, r: c.rejected, d: c.resolved + c.closed, od }); if (c.resolved) o.m = c.resolved; }
    return o;
  };
  const typ = a => E[tv(a, 'tf2ee7c529db9998a5')];
  const main = new Set(Object.values(byRoom)); const RM = R.filter(a => main.has(a));
  const A = RM.filter(a => typ(a) === 'Квартира').map(a => { const o = room(a); o.k = KMAP[E[tv(a, 'tf13479363260d8b71')]]; return o; }).sort((x, y) => x.n - y.n);
  const Ok = RM.filter(a => typ(a) === 'Кладовая').map(room).sort((x, y) => x.n - y.n);
  const Oc = RM.filter(a => typ(a) === 'Коммерческое помещение').map(room).sort((x, y) => x.n - y.n);
  const comp = d => {
    const id = d['assigned-to-id'];
    if (!id) return 'Ответственный не назначен';
    if (groups[id] && !users[id]) return groups[id].name;
    if (d['assignee-type'] === 'Group') return (groups[id] || {}).name || GN[id] || ('?G' + id);
    return (users[id] || {}).company || GN[id] || ('?U' + id);
  };
  const C = {};
  D.forEach(d => {
    const k = comp(d);
    const r = C[k] = C[k] || { company: k, open: 0, in_work: 0, feedback: 0, rejected: 0, resolved: 0, closed: 0, od: 0, od_open: 0, od_work: 0 };
    const s = S[d['status-id']]; r[s]++;
    if (isOd(d)) { r.od++; if (s === 'open') r.od_open++; else r.od_work++; }
  });
  const line = n => new RegExp('^const ' + n + ' = (.*);$', 'm');
  const g = n => JSON.parse(html.match(line(n))[1]);
  const G1C = g('G1C'), oA = g('A'), oO = g('O');
  A.forEach(a => { if (G1C.a[a.n]) a.gd = G1C.a[a.n]; });
  Ok.forEach(a => { if (G1C.k[a.n]) a.gd = G1C.k[a.n]; });
  const CC = Object.values(C).sort((a, b) => a.company.localeCompare(b.company, 'ru'));

  // Защита: при подозрительных данных сайт не трогаем.
  const problems = [];
  if (A.length < oA.length * 0.95) problems.push(`квартир ${A.length}, было ${oA.length}`);
  if (Ok.length < oO.k.length * 0.95) problems.push(`кладовых ${Ok.length}, было ${oO.k.length}`);
  if (A.some(a => !a.n || !a.k || !a.st)) problems.push('у квартир пустые номер/отделка/статус');
  if (D.length < 100) problems.push(`замечаний всего ${D.length}`);
  if (problems.length) throw new Error('Данные PlanRadar выглядят неполными: ' + problems.join('; '));

  const O = Object.assign({}, oO, { k: Ok, c: Oc });
  const js = JSON.stringify;
  const out = html
    .replace(line('REPORT_DATE'), () => 'const REPORT_DATE = ' + js(TODAY) + ';')
    .replace(line('A'), () => 'const A = ' + js(A) + ';')
    .replace(line('O'), () => 'const O = ' + js(O) + ';')
    .replace(line('C'), () => 'const C = ' + js(CC) + ';');
  const unres = D.filter(d => ['lm', 'ol', 'ex'].includes(d['status-id'])).length;
  const unk = CC.filter(r => r.company.startsWith('?')).map(r => r.company);
  return { html: out, info: { apartments: A.length, storages: Ok.length, offices: Oc.length, defects: D.length, unresolved: unres, unlinked: unl, unknownCompanies: unk } };
}

// ---- запуск в GitHub Actions ----
if (typeof process !== 'undefined' && process.env && process.env.GITHUB_ACTIONS) {
  const fs = await import('node:fs');
  const KEY = process.env.PLANRADAR_API_KEY;
  if (!KEY) { console.log('::warning::Секрет PLANRADAR_API_KEY ещё не добавлен — обновление пропущено'); process.exit(0); }
  const BASE = process.env.PLANRADAR_BASE || 'https://ya-prd2.planradar.com';
  const getJson = async (path) => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const r = await fetch(BASE + path, { headers: { accept: 'application/json', 'X-PlanRadar-API-Key': KEY } });
      if (r.status === 429) { await new Promise(z => setTimeout(z, 70000)); continue; }
      if (!r.ok) throw new Error(`PlanRadar ${r.status} на ${path.split('?')[0]}: ${(await r.text()).slice(0, 300)}`);
      return r.json();
    }
    throw new Error('PlanRadar: превышен лимит запросов');
  };
  // Дата по местному времени (UTC+4)
  const TODAY = new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10);
  const FILE = 'centropolis/index.html';
  const html = fs.readFileSync(FILE, 'utf8');
  const { html: out, info } = await buildSite(getJson, html, TODAY);
  console.log('Дата отчёта:', TODAY, JSON.stringify(info));
  if (info.unknownCompanies.length) console.log('::warning::Неизвестные ответственные: ' + info.unknownCompanies.join(', '));
  if (out !== html) { fs.writeFileSync(FILE, out); console.log('Сайт обновлён'); } else console.log('Изменений нет');
}

export { buildSite };
