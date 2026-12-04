// Выполнить через javascript_tool на странице https://ya-prd2.planradar.com/dr/238639/242351/defects
// Кладёт результат в window._out (JSON {R,D}); затем вторым вызовом вернуть window._out.
const G={};(await (await fetch('/api/v2/238639/groups',{headers:{Accept:'application/json'}})).json()).data.forEach(g=>G[g.id]=g.attributes.name);
const base='/api/v3/238639/projects/242351/tickets';
async function all(extra=''){let out=[],inc=[],p=1;for(;;){const r=await fetch(`${base}?page=${p}&pagesize=100&include_plan_rooms=true${extra}`,{headers:{Accept:'application/json'}});if(!r.ok) throw new Error('HTTP '+r.status);const j=await r.json();out.push(...j.data);if(j.included)inc.push(...j.included);if(j.data.length<100)break;p++;}return {out,inc};}
const {out:T,inc}=await all();
const st={};
for(const [id,nm] of [['lm','Открыто'],['ol','В работе'],['ex','Ожидание'],['ky','Отклонено'],['ma','Решено'],['gk','Закрыто']]){const r=await all(`&filter[status-id][][value][]=${id}&filter[status-id][][predicate]=in`);r.out.forEach(t=>st[t.id]=nm);}
const ids=new Set();T.forEach(t=>{const v=t.attributes['typed-values'];['gf5e459e8506e213e1','tf2ee7c529db9998a5','tf6233fbe1c483be2b'].forEach(k=>{if(v[k])ids.add(v[k])})});
const arr=[...ids];const nm={};for(let i=0;i<arr.length;i+=80){const q=arr.slice(i,i+80).map(x=>'entry_ids[]='+x).join('&');const j=await (await fetch('/api/v2/238639/projects/242351/ticket_types/lists/entries?'+q,{headers:{Accept:'application/json'}})).json();(j.data||[]).forEach(e=>nm[e.id]=e.attributes.name||e.attributes.value);}
const users={};inc.filter(x=>x.type=='users').forEach(u=>users[u.id]=u.attributes.company||'Не указан');
const who=a=>{const id=a['assigned-to-id'];if(!id)return 'Ответственный не назначен';if(a['assignee-type']==='DefectradarGroup')return G[id]||('Группа '+id);return users[id]||'Не указан'};
const R=[],D=[];
T.forEach(t=>{const a=t.attributes,v=a['typed-values'];const room=nm[v.gf5e459e8506e213e1]||null;
if(a['ticket-type-id']=='zxmzze')R.push([room,nm[v.tf2ee7c529db9998a5]||null,nm[v.tf6233fbe1c483be2b]||null,v.tf9df10f8e01c0137a,v.tf4285dbdc183ace7e,v.tf4d0052ae64861e83,v.tfc47c0aa9c0e43ad4]);
else D.push([room,st[t.id]||'?',a['due-date']?a['due-date'].slice(0,10):null,who(a)])});
window._out=JSON.stringify({R,D});
({R:R.length,D:D.length})
