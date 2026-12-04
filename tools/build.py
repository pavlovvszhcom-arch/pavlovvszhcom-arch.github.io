import json,re,collections,sys
src,html,T=sys.argv[1],sys.argv[2],sys.argv[3]
raw=json.load(open(src))[0]['text'];d=json.loads(json.JSONDecoder().raw_decode(raw)[0]);R,D=d['R'],[x[:4] for x in d['D']]
s=open(html,encoding='utf-8').read()
A0={a['n']:a for a in json.loads(re.search(r'const A = (\[.*?\]);\n',s,re.S).group(1))}
_om=re.search(r'const O = (\{.*?\});\n',s,re.S); O0=json.loads(_om.group(1)) if _om else {'k':[],'c':[]}
PK={x['n']:x for x in O0.get('k',[])}; PC={x['n']:x for x in O0.get('c',[])}
def gdate(x,prev,g):
    if x['st']!='g': return
    x['gd']=g or (prev or {}).get('gd') or T
SM={'Готово к передаче':'g','Не готово к передаче':'x','Не выполнен обход':'n',None:'n'}
num=lambda r:(int(m.group(1)) if (m:=re.match(r'№\s*0*(\d+)',r or '')) else None)
kind=lambda r:'Квартира' if (r or '').endswith('Квартира') else 'Кладовая' if 'Кладов' in (r or '') else 'Комм' if 'Коммерч' in (r or '') else '-'
cnt=collections.defaultdict(collections.Counter)
for room,st,due,c in D:
    k=(kind(room),num(room)); cnt[k][st]+=1
    if st in('Открыто','В работе','Ожидание') and due and due<T: cnt[k]['od']+=1
def fill(x,c):
    o,w,a,r=c['Открыто'],c['В работе'],c['Ожидание'],c['Отклонено'];dd=c['Решено']+c['Закрыто']
    x.update(t=o+w+a+r+dd,u=o+w+a)
    if x['t']:
        x.update(o=o,w=w,a=a,r=r,d=dd,od=c['od'])
        if c['Решено']: x['m']=c['Решено']
reg={};Ok=[];Oc=[]
for room,typ,st,sec,p,f,g in R:
    n=num(room)
    if typ=='Квартира':
        if n in reg and (reg[n][2] or reg[n][3]): continue
        reg[n]=(st,sec,p,f,g)
    else:
        x=dict(n=n,s=sec,st=SM[st],p=p,f=f);fill(x,cnt[('Кладовая' if typ=='Кладовая' else 'Комм',n)]);gdate(x,(PK if typ=='Кладовая' else PC).get(n),g);(Ok if typ=='Кладовая' else Oc).append(x)
A=[]
for n in range(1,255):
    st,sec,p,f,g=reg[n];old=A0[n]
    x=dict(n=n,s=sec or old['s'],st=SM[st]);fill(x,cnt[('Квартира',n)]);x['p'],x['f']=p,f
    if 'k' in old:x['k']=old['k']
    gdate(x,old,g)
    A.append(x)
CC=collections.defaultdict(collections.Counter)
key={'Открыто':'open','В работе':'in_work','Ожидание':'feedback','Отклонено':'rejected','Решено':'resolved','Закрыто':'closed'}
for room,st,due,c in D:
    CC[c][key[st]]+=1
    if st in('Открыто','В работе','Ожидание') and due and due<T: CC[c]['od']+=1;CC[c]['od_open' if st=='Открыто' else 'od_work']+=1
C=[dict(company=c,**{k:v[k] for k in ['open','in_work','feedback','rejected','resolved','closed','od','od_open','od_work']}) for c,v in sorted(CC.items())]
Ok.sort(key=lambda x:x['n']);Oc.sort(key=lambda x:x['n'])
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
s=re.sub(r'const A = \[.*?\];\n',lambda m:'const A = '+J(A)+';\n',s,count=1,flags=re.S)
s=re.sub(r'const C = \[.*?\];\n',lambda m:'const C = '+J(C)+';\n',s,count=1,flags=re.S)
s=re.sub(r'const O = \{.*?\};\n',lambda m:'const O = '+J({'k':Ok,'c':Oc})+';\n',s,count=1,flags=re.S)
s=re.sub(r'const REPORT_DATE = "[0-9-]+";','const REPORT_DATE = "%s";'%T,s,count=1)
open(html,'w',encoding='utf-8').write(s)
st=collections.Counter(x[1] for x in D)
print('статусы',dict(st),'неустр',st['Открыто']+st['В работе']+st['Ожидание'])
print('кв неустр',sum(a['u'] for a in A0.values()),'->',sum(a['u'] for a in A),'обход',dict(collections.Counter(a['st'] for a in A)))
cand=lambda L:[a['n'] for a in L if a['st']!='g' and a['t']>0 and a.get('k') not in('s','d') and (a['u']==0 or a.get('m',0)>=a['u'])]
print('cand',cand(A));print('u1',len([a for a in A if a['u']==1]))
print('O',[(x['n'],x['st'],x['u']) for x in Ok+Oc if x['u'] or x['st']=='x'])
