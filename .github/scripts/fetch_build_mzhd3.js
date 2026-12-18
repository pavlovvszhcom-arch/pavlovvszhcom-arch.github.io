// МЖД №3 «Светлые кварталы» — выгрузка из PlanRadar и расчёт данных сайта.
// Выполнить через javascript_tool на странице https://ya-prd2.planradar.com/dr/238639/242350/defects
// Результат: window._site = {REPORT_DATE, A, O, C, report}; window.patchSite(html) — подставляет данные в index.html.
const PRJ = '242350', ACC = '238639', H = {headers: {Accept: 'application/json'}};
const pad2 = n => String(n).padStart(2, '0'), now = new Date();
const REPORT_DATE = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
const G = {}; (await (await fetch(`/api/v2/${ACC}/groups`, H)).json()).data.forEach(g => G[g.id] = g.attributes.name);
const base = `/api/v3/${ACC}/projects/${PRJ}/tickets`;
async function all(extra = '') { let out = [], inc = [], p = 1; for (;;) { const r = await fetch(`${base}?page=${p}&pagesize=100&include_plan_rooms=true${extra}`, H); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); out.push(...j.data); if (j.included) inc.push(...j.included); if (j.data.length < 100) break; p++; } return {out, inc}; }
const {out: T, inc} = await all();
const st = {};
for (const [id, nm] of [['lm', 'Открыто'], ['ol', 'В работе'], ['ex', 'Ожидание'], ['ky', 'Отклонено'], ['ma', 'Решено'], ['gk', 'Закрыто']]) { const r = await all(`&filter[status-id][][value][]=${id}&filter[status-id][][predicate]=in`); r.out.forEach(t => st[t.id] = nm); }
const F = {room: 'gf5e459e8506e213e1', type: 'tf2ee7c529db9998a5', obh: 'tf6233fbe1c483be2b', sec: 'tf9df10f8e01c0137a', plan: 'tf4285dbdc183ace7e', fact: 'tf4d0052ae64861e83', otd: 'tf13479363260d8b71'};
const ids = new Set(); T.forEach(t => { const v = t.attributes['typed-values']; [F.room, F.type, F.obh, F.otd].forEach(k => { if (v[k]) ids.add(v[k]); }); });
const arr = [...ids], nm = {};
for (let i = 0; i < arr.length; i += 80) { const q = arr.slice(i, i + 80).map(x => 'entry_ids[]=' + x).join('&'); const j = await (await fetch(`/api/v2/${ACC}/projects/${PRJ}/ticket_types/lists/entries?` + q, H)).json(); (j.data || []).forEach(e => nm[e.id] = e.attributes.name || e.attributes.value); }
const users = {}; inc.filter(x => x.type == 'users').forEach(u => users[u.id] = u.attributes.company || 'Не указан');
const who = a => { const id = a['assigned-to-id']; if (!id) return 'Ответственный не назначен'; if (a['assignee-type'] === 'DefectradarGroup') return G[id] || ('Группа ' + id); return users[id] || 'Не указан'; };

// ---- расчёт ----
const num = r => { const m = /№\s*0*(\d+)/.exec(r || ''); return m ? +m[1] : null; };
const kindOf = (typ, room) => typ === 'Квартира' ? 'a' : typ === 'Кладовая' ? 'k' : (typ || '').startsWith('Комм') ? 'c'
  : /Квартира$/.test(room || '') ? 'a' : /Кладов/.test(room || '') ? 'k' : /Коммерч/.test(room || '') ? 'c' : '-';
const SM = {'Готово к передаче': 'g', 'Не готово к передаче': 'x', 'Не выполнен обход': 'n'}, RANK = {g: 3, x: 2, n: 1};
const OTDK = {'Базовая отделка': 'b', 'Получистовая Whitebox': 'w', 'Черновая отделка': 'c', 'Чистовая отделка STONE': 's', 'Чистовая отделка WOOD': 'd'};
const OPEN = ['Открыто', 'В работе', 'Ожидание'];
const rooms = {}, dups = {}, cnt = {}, CC = {}, unknownRooms = {};
const key = {'Открыто': 'open', 'В работе': 'in_work', 'Ожидание': 'feedback', 'Отклонено': 'rejected', 'Решено': 'resolved', 'Закрыто': 'closed'};
T.forEach(t => {
  const a = t.attributes, v = a['typed-values'], room = nm[v[F.room]] || null, n = num(room);
  if (a['ticket-type-id'] === 'zxmzze') {
    const kd = kindOf(nm[v[F.type]], room), k = kd + n, x = {st: SM[nm[v[F.obh]]] || 'n', s: v[F.sec] || null, p: v[F.plan] || null, f: v[F.fact] || null, k: OTDK[nm[v[F.otd]]] || null};
    if (rooms[k]) { dups[k] = (dups[k] || 1) + 1; const o = rooms[k]; if (RANK[x.st] > RANK[o.st]) o.st = x.st; ['s', 'p', 'f', 'k'].forEach(f => { if (!o[f] && x[f]) o[f] = x[f]; }); }
    else rooms[k] = {kd, n, ...x};
  } else {
    const s = st[t.id] || '?', due = a['due-date'] ? a['due-date'].slice(0, 10) : null, c = who(a), kd = kindOf(null, room), k = kd + n;
    if (kd === '-') unknownRooms[room] = (unknownRooms[room] || 0) + 1;
    const z = cnt[k] = cnt[k] || {}; z[s] = (z[s] || 0) + 1;
    const cc = CC[c] = CC[c] || {}; cc[key[s]] = (cc[key[s]] || 0) + 1;
    if (OPEN.includes(s) && due && due < REPORT_DATE) { z.od = (z.od || 0) + 1; cc.od = (cc.od || 0) + 1; const kk = s === 'Открыто' ? 'od_open' : 'od_work'; cc[kk] = (cc[kk] || 0) + 1; }
  }
});
const g0 = (o, k) => o[k] || 0;
function fill(x, c = {}) {
  const o = g0(c, 'Открыто'), w = g0(c, 'В работе'), a = g0(c, 'Ожидание'), r = g0(c, 'Отклонено'), d = g0(c, 'Решено') + g0(c, 'Закрыто');
  x.t = o + w + a + r + d; x.u = o + w + a;
  if (x.t) { Object.assign(x, {o, w, a, r, d, od: g0(c, 'od')}); if (c['Решено']) x.m = c['Решено']; }
  return x;
}
const mk = r => { const x = {n: r.n, s: r.s, st: r.st, p: r.p, f: r.f}; fill(x, cnt[r.kd + r.n]); if (r.kd === 'a' && r.k) x.k = r.k; return x; };
const list = kd => Object.values(rooms).filter(r => r.kd === kd && r.n != null).sort((a, b) => a.n - b.n).map(mk);
const A = list('a'), O = {k: list('k'), c: list('c')};
const C = Object.keys(CC).sort().map(c => { const v = CC[c], o = {company: c}; ['open', 'in_work', 'feedback', 'rejected', 'resolved', 'closed', 'od', 'od_open', 'od_work'].forEach(k => o[k] = v[k] || 0); return o; });
const aptN = A.map(a => a.n), missing = []; for (let i = 1; i <= Math.max(...aptN); i++) if (!aptN.includes(i)) missing.push(i);
const sum = (L, k) => L.reduce((x, a) => x + (a[k] || 0), 0), byStat = L => L.reduce((m, a) => (m[a.st] = (m[a.st] || 0) + 1, m), {});
const report = {
  date: REPORT_DATE, tickets: T.length, apts: A.length, stor: O.k.length, comm: O.c.length, missing,
  noSection: A.filter(a => !a.s).map(a => a.n), duplicates: dups, unknownRooms,
  defects: Object.values(st).length ? T.filter(t => t.attributes['ticket-type-id'] !== 'zxmzze').length : 0,
  unres: sum(A, 'u') + sum(O.k, 'u') + sum(O.c, 'u'), unresAll: C.reduce((x, c) => x + c.open + c.in_work + c.feedback, 0),
  obhod: {a: byStat(A), k: byStat(O.k), c: byStat(O.c)}, unknownStatus: T.filter(t => t.attributes['ticket-type-id'] !== 'zxmzze' && !st[t.id]).length
};
window._site = {REPORT_DATE, A, O, C, report};
window.patchSite = html => {
  const J = x => JSON.stringify(x); let n = 0;
  const rep = (re, s) => { html = html.replace(re, () => { n++; return s; }); };
  rep(/const REPORT_DATE = "[0-9-]+";/, `const REPORT_DATE = "${REPORT_DATE}";`);
  rep(/const A = \[.*?\];\n/s, 'const A = ' + J(A) + ';\n');
  rep(/const O = \{.*?\};\n/s, 'const O = ' + J(O) + ';\n');
  rep(/const C = \[.*?\];\n/s, 'const C = ' + J(C) + ';\n');
  if (n !== 4) throw new Error('patchSite: заменено ' + n + ' из 4');
  return html;
};
report
