(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let lang=LS.get('sp_lang','ru');if(!I18N[lang])lang='ru';
let D=null,costs=LS.get('sp_costs',{}),appr=LS.get('sp_appr',{}),tax=LS.get('sp_tax',4),goal=LS.get('sp_goal',1500000),advSt=LS.get('sp_adv',{}),team=LS.get('sp_team',[]);
let view='summary',P={a:0,b:0},preset='p30';
let cur=LS.get('sp_cur','KZT'),rate=LS.get('sp_rate',5.31),USER=null,CONN=new Set([1,2,3]);
const STORES={techhome:{name:'TechHome',conn:[1,2,3]},kzg:{name:'KZ Gadgets',conn:[3]}};
const PASS='demo2026';
// demo database of users: the role lives here, not in the email
const USERS0={'dana.sultanova@gmail.com':{name:'Dana S.',mem:[{s:'techhome',r:'director'}]},'timur.abenov@icloud.com':{name:'Timur A.',mem:[{s:'techhome',r:'analyst'}]},
  'aruzhan.kairat@outlook.com':{name:'Aruzhan K.',mem:[{s:'techhome',r:'manager'}]},'saule.mukhamed@mail.ru':{name:'Saule M.',mem:[{s:'techhome',r:'accountant'}]},'arman.bekov@yandex.kz':{name:'Arman B.',mem:[{s:'kzg',r:'director'}]}};
const NAV={director:['home','pay','reports','team'],analyst:['home','reports','products','prices','stock','ai','tasks'],manager:['mytasks','reports','products','prices','stock','ai'],accountant:['mytasks','finance','taxes','pay','export']};
let STORE='techhome',ROLE='director',UNAME='';
const invited=st=>LS.get('sp_mem_'+st,[]);
function members(st){const out=[];for(const [e,u] of Object.entries(USERS0))for(const m of u.mem)if(m.s===st)out.push({e,n:u.name,r:m.r,s:'active',base:1});for(const m of invited(st))out.push({e:m.e,n:m.e.split('@')[0],r:m.r,s:m.s||'pending'});return out}
function lookup(email){const res=[];for(const st in STORES)for(const m of members(st))if(m.e===email)res.push({s:st,r:m.r,n:m.n});return res}
function loadConn(){CONN=new Set(LS.get('sp_conn_'+STORE,STORES[STORE].conn))}
const isOn=mp=>CONN.has(mp);
const FX=()=>cur==='RUB'?rate:1,SYM=()=>cur==='RUB'?'₽':'₸';
const L=()=>I18N[lang];
function t(path,vars){const get=o=>path.split('.').reduce((a,k)=>a==null?a:a[k],o);let s=get(L());if(s==null)s=get(I18N.en);if(s==null)return path;if(typeof s!=='string')return s;return vars?s.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m):s}
const nf=(n,d=0)=>Number(n).toLocaleString(L()._loc,{maximumFractionDigits:d,minimumFractionDigits:0});
const kzt=n=>nf(Math.round(n/FX()))+' '+SYM();
const money=n=>{const v=n/FX(),a=Math.abs(v);if(a>=1e6)return nf(v/1e6,1)+' '+L().mln+' '+SYM();if(a>=1e4)return nf(v/1e3,0)+' '+L().thou+' '+SYM();return nf(Math.round(v))+' '+SYM()};
const sgn=n=>(n>0?'+':n<0?'−':'')+money(Math.abs(n));
const pct=(a,b)=>b?a/b*100:0;
const p1=x=>nf(x,1)+'%';
const r100=x=>Math.round(x/100)*100;
const MPS={ozon:1,wb:2,kaspi:3},MPC={1:'var(--oz)',2:'var(--wb)',3:'var(--ka)'},MPHEX={1:'#2f6bff',2:'#a43ce0',3:'#f04438'};
const GC={'Commission':'#2563eb','Logistics':'#0ea5a4','MP storage':'#5eead4','Advertising':'#8b5cf6','Subscriptions':'#c4b5fd','Payment fees':'#94a3b8','Returns':'#fb923c','Fines':'#ef4444','Own warehouse':'#0369a1','Own delivery':'#7dd3fc','Bonuses':'#84cc16','Other':'#a3acb9','Cost of goods':'#475569','Tax':'#64748b'};
const VARG=['Commission','Advertising','Payment fees','Subscriptions'];
const mpName=id=>D.mps[id-1][1];
const catName=c=>(L().cats||D.cats)[c-1];
const scLabel=code=>{const v=t('schName.'+code);return v==='schName.'+code?code:v};
const scName=s=>mpName(s[1])+' '+scLabel(s[2]);
let SCMP={},FGRP=[],FCODE=[],DAY=[],MON=[];
const costOf=k=>costs[D.skus[k][0]]??D.skus[k][3];
const dstr=i=>DAY[i];
const dlabel=i=>{const d=DAY[i];return +d.slice(8)+' '+L().months[+d.slice(5,7)-1]};
const fullDate=i=>{const d=DAY[i];return +d.slice(8)+' '+L().months[+d.slice(5,7)-1]+' '+d.slice(0,4)};
const monthName=m=>{const [y,mm]=D.months[m].split('-');return L().months[mm-1]+' '+y};

// ---------- i18n static ----------
function applyStatic(){
  document.documentElement.lang=lang==='kk'?'kk':lang;
  $$('[data-i]').forEach(e=>{e.textContent=t(e.dataset.i,{range:DAY.length?fullDate(0)+' – '+fullDate(DAY.length-1):''})});
  $$('[data-lang]').forEach(b=>{b.innerHTML=['ru','kk','en'].map(l=>`<button type="button" data-l="${l}" aria-pressed="${l===lang}">${l==='kk'?'KZ':l.toUpperCase()}</button>`).join('')});
  $('#lPoints').innerHTML=L().loginPoints.map(p=>`<li>${esc(p)}</li>`).join('');
  const LB={home:t('nav4.home'),pay:t('nav3.pay'),reports:t('nav4.reports'),team:t('nav4.team'),products:t('nav.products'),prices:t('nav2.prices'),stock:t('nav3.stock'),ai:t('nav2.ai'),tasks:t('nav4.tasks'),mytasks:t('nav4.mytasks'),finance:t('nav4.finance'),taxes:t('nav4.taxes'),export:t('nav4.export')};
  const open=tasks().filter(x=>x.who===ROLE&&x.st!=='done').length;
  $('#tabs').innerHTML=(NAV[ROLE]||[]).map(k=>`<a href="#${k}">${esc(LB[k])}${k==='mytasks'&&open?` <span class="cnt">${open}</span>`:''}</a>`).join('');
  const sc=$('#storeChip');if(sc)sc.textContent=STORES[STORE].name;const rb=$('#roleBadge');if(rb)rb.textContent=t('rl.'+ROLE);const un=$('#uname');if(un)un.textContent=UNAME;
  $$('[data-cur]').forEach(b=>{b.innerHTML=['KZT','RUB'].map(c=>`<button type="button" data-c="${c}" aria-pressed="${c===cur}" title="${c}">${c==='KZT'?'₸':'₽'}</button>`).join('')});
  const h2=$('#lHint2');if(h2)h2.textContent=t('demoHint2');
  if(USER){const av=$('#ava');if(av)av.textContent=UNAME.split(/[ .]/).filter(Boolean).map(x=>x[0]).join('').slice(0,2).toUpperCase()}
  const dl=$('#demoList');if(dl)dl.innerHTML=`<b>${esc(t('lg.demoTitle'))}</b>`+[...Object.entries(USERS0)].map(([e,u])=>`<div class="dl"><code>${esc(e)}</code><span>${esc(t('rl.'+u.mem[0].r))}${u.mem[0].s==='kzg'?' · '+esc(t('lg.store2')):''}</span></div>`).join('')+`<p class="mut" style="margin:8px 0 0;font-size:12.5px">${esc(t('lg.roleBy'))}</p>`;
  $('#fPre').innerHTML=['p7','p30','pm','p90','py','pc'].map(k=>`<option value="${k}">${esc(t('pre.'+k))}</option>`).join('');$('#fPre').value=preset;
}
const LOCK='<svg width="13" height="13" viewBox="0 0 20 20" aria-hidden="true" style="margin-left:4px;opacity:.7"><rect x="4" y="9" width="12" height="9" rx="2" fill="currentColor"/><path d="M7 9V6.5a3 3 0 016 0V9" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
document.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;cur=b.dataset.c;LS.set('sp_cur',cur);applyStatic();if(D&&!$('#app').hidden)route()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-lang] button[data-l]');if(!b||!I18N[b.dataset.l])return;lang=b.dataset.l;LS.set('sp_lang',lang);applyStatic();if(D&&!$('#app').hidden)route()});

// ---------- login ----------

function showLogin(){$('#login').hidden=false;$('#app').hidden=true;applyStatic()}
function showApp(){$('#login').hidden=true;$('#app').hidden=false;applyStatic();if(D)route();else load()}
$('#lForm').addEventListener('submit',e=>{e.preventDefault();const em=$('#lEmail').value.trim().toLowerCase(),pw=$('#lPass').value;
  const mem=lookup(em);if(mem.length&&pw===PASS){$('#lErr').hidden=true;$('#lPass').value='';const go=m=>{enter(em,m);if($('#lRem').checked)LS.set('sp_session',{u:em,s:m.s});else LS.del('sp_session');showApp()};
    if(mem.length===1)go(mem[0]);else{$('#pickBox').hidden=false;$('#pickBox').innerHTML=`<b>${esc(t('lg.pick'))}</b>`+mem.map((m,i)=>`<button type="button" class="btn alt" data-pick="${i}" style="width:100%;margin-top:8px">${esc(STORES[m.s].name)} · ${esc(t('rl.'+m.r))}</button>`).join('');$$('[data-pick]').forEach(b=>b.addEventListener('click',()=>go(mem[+b.dataset.pick])))}}else $('#lErr').hidden=false});
function enter(em,m){USER=em;STORE=m.s;ROLE=m.r;UNAME=(USERS0[em]&&USERS0[em].name)||m.n;loadConn();FC=null;const inv=invited(STORE),x=inv.find(i=>i.e===em);if(x&&x.s!=='active'){x.s='active';LS.set('sp_mem_'+STORE,inv)}
  tax=LS.get('sp_tax_'+STORE,4);location.hash='#'+NAV[ROLE][0]}
$('#lDemo').addEventListener('click',()=>{$('#lEmail').value='dana.sultanova@gmail.com';$('#lPass').value=PASS;$('#lForm').requestSubmit()});
$('#btnOut').addEventListener('click',()=>{LS.del('sp_session');USER=null;FC=null;$('#pickBox').hidden=true;location.hash='';showLogin()});
$('#btnSet').addEventListener('click',()=>{$('#sTax').value=tax;$('#sGoal').value=Math.round(goal/FX());$('#sGoal').disabled=ROLE!=='director';$('#sRate').value=rate;$('#setModal').hidden=false;$('#sTax').focus()});
const closeSet=()=>{if(ROLE==='director')goal=Math.max(0,+$('#sGoal').value||0)*FX();rate=Math.max(0.5,+$('#sRate').value||5.31);LS.set('sp_goal',goal);LS.set('sp_rate',rate);$('#setModal').hidden=true;route()};
$('#sClose').addEventListener('click',closeSet);$('#sReset').addEventListener('click',()=>{costs={};LS.set('sp_costs',costs);closeSet()});
$('#setModal').addEventListener('click',e=>{if(e.target.id==='setModal')closeSet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#setModal').hidden)closeSet()});
document.addEventListener('click',e=>{if(e.target.closest('[data-set]'))$('#btnSet').click()});

function load(){fetch('data.json?v=20261209b').then(r=>r.json()).then(d=>{D=d;prep();applyStatic();setPreset(preset);route()}).catch(()=>{$('#v-summary').innerHTML='<p class="neg">Data could not be loaded.</p>';$('#v-summary').classList.add('on')})}
function prep(){if(DAY.length)return;D.schemes.forEach(s=>SCMP[s[0]]=s[1]);D.fees.forEach(f=>{FGRP[f[0]]=f[2];FCODE[f[0]]=f[1]});
  // dataset dates stay fixed (same as the SQL database); days after its last day up to yesterday are added as daily sync would add them
  const st=Date.parse(D.start+'T00:00:00Z'),nd0=D.nd,now=new Date(),yest=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-864e5,ext=Math.max(0,Math.round((yest-st)/864e5)-(nd0-1));
  for(let i=0;i<nd0+ext;i++)DAY.push(new Date(st+i*864e5).toISOString().slice(0,10));
  if(ext>0){const edge=i=>DAY[i].slice(8)==='01'||DAY[i+1]&&DAY[i+1].slice(8)==='01';
    const byDay=(O,n)=>{const m=new Map();for(let i=0;i<n;i++){const d=O.d[i];(m.get(d)||m.set(d,[]).get(d)).push(i)}return m};
    const tmap=byDay(D.tx,D.tx.d.length),omap=byDay(D.od,D.od.d.length);
    for(let j=nd0;j<nd0+ext;j++){let src=j-7;while(src>=nd0||edge(src))src-=7;
      for(const i of tmap.get(src)||[])for(const k in D.tx)D.tx[k].push(k==='d'?j:D.tx[k][i]);
      for(const i of omap.get(src)||[])for(const k in D.od)D.od[k].push(k==='d'?j:D.od[k][i]);}
    D.nd=nd0+ext}
  D.months=[...new Set(DAY.map(x=>x.slice(0,7)))];DAY.forEach(x=>MON.push(D.months.indexOf(x.slice(0,7))));
  $('#fFrom').min=$('#fTo').min=DAY[0];$('#fFrom').max=$('#fTo').max=DAY[D.nd-1]}

// ---------- period ----------
function setPreset(p){preset=p;const e=D.nd-1;
  if(p==='p7')P={a:e-6,b:e};else if(p==='p30')P={a:e-29,b:e};else if(p==='p90')P={a:e-89,b:e};else if(p==='py')P={a:0,b:e};
  else if(p==='pm'){const m=MON[e];let a=e;while(a>0&&MON[a-1]===m)a--;P={a,b:e}}
  $('#fFrom').value=DAY[P.a];$('#fTo').value=DAY[P.b];$('#fPre').value=p}
$('#fPre').addEventListener('change',e=>{if(e.target.value!=='pc')setPreset(e.target.value);else preset='pc';route()});
const onDate=()=>{const a=DAY.indexOf($('#fFrom').value),b=DAY.indexOf($('#fTo').value);if(a<0||b<0)return;P={a:Math.min(a,b),b:Math.max(a,b)};preset='pc';$('#fPre').value='pc';route()};
$('#fFrom').addEventListener('change',onDate);$('#fTo').addEventListener('change',onDate);
const days=()=>P.b-P.a+1;
const perLabel=()=>fullDate(P.a)+' – '+fullDate(P.b);
function prevP(){const n=days();return P.a-n>=0?{a:P.a-n,b:P.a-1}:null}
const gran=()=>days()<=45?'d':days()<=190?'w':'m';
function bucket(d){const g=gran();if(g==='d')return d;if(g==='w')return P.a+Math.floor((d-P.a)/7)*7;return MON[d]}
function bucketList(){const g=gran(),out=[];if(g==='d'){for(let d=P.a;d<=P.b;d++)out.push([d,dlabel(d)])}else if(g==='w'){for(let d=P.a;d<=P.b;d+=7)out.push([d,dlabel(d)])}else{for(let m=MON[P.a];m<=MON[P.b];m++)out.push([m,L().months[+D.months[m].slice(5)-1]])}return out}

// ---------- aggregation ----------
function agg(F,keyFn){
  const out=new Map(),G=D.groups,T=D.tx,O=D.od;
  const get=k=>{let o=out.get(k);if(!o){o={g:Object.fromEntries(G.map(x=>[x,0])),cogs:0,n:0,del:0,ret:0,can:0,units:0,bp:0,sp:0};out.set(k,o)}return o};
  for(let i=0;i<T.d.length;i++){const d=T.d[i];if(d<F.a||d>F.b)continue;const mp=T.mp[i],sc=T.sc[i],k=T.k[i];if(!CONN.has(mp))continue;if((F.mp&&mp!==F.mp)||(F.sc&&sc!==F.sc)||(F.sku!=null&&k!==F.sku))continue;
    const key=keyFn({d,mp,sc,k});if(key==null)continue;get(key).g[FGRP[T.f[i]]]+=T.a[i]}
  for(let i=0;i<O.d.length;i++){const d=O.d[i];if(d<F.a||d>F.b)continue;const sc=O.sc[i],mp=SCMP[sc],k=O.k[i];if(!CONN.has(mp))continue;if((F.mp&&mp!==F.mp)||(F.sc&&sc!==F.sc)||(F.sku!=null&&k!==F.sku))continue;
    const key=keyFn({d,mp,sc,k});if(key==null)continue;const o=get(key),st=O.st[i];o.n++;if(st===0){o.del++;o.bp+=O.bp[i];o.sp+=O.sp[i]}else if(st===1)o.ret++;else o.can++;if(O.cg[i]){o.units++;o.cogs+=costOf(k)}}
  for(const o of out.values()){o.rev=o.g.Revenue;o.costs=Object.entries(o.g).filter(([x])=>x!=='Revenue').reduce((s,[,v])=>s-v,0);o.own=-(o.g['Own warehouse']+o.g['Own delivery']);o.mpk=o.costs-o.own;o.payout=o.rev-o.mpk;o.tax=Math.max(0,o.rev)*tax/100;o.net=o.rev-o.costs-o.cogs-o.tax;o.m=pct(o.net,o.rev)}
  return out;
}
const one=F=>agg(F,()=>0).get(0);
// unit economics per delivered unit: price, variable share, fixed per unit (incl. COGS)
function unit(o){if(!o||o.del<1||o.rev<=0)return null;const u=o.del;let v=0,f=0;for(const [g,val] of Object.entries(o.g)){if(g==='Revenue')continue;if(VARG.includes(g))v+=-val;else f+=-val}
  const price=o.rev/u,vs=v/o.rev,fx=f/u+o.cogs/u,ts=tax/100;const at=p=>p-p*vs-fx-p*ts;const priceFor=m=>{const den=1-vs-ts-m;return den>0?fx/den:Infinity};
  return{price,vs,fx,at,priceFor,be:priceFor(0),u,bp:o.del?o.bp/o.del:0,sp:o.del?o.sp/o.del:0}}

const ALL=()=>({a:0,b:D.nd-1});
function recentPrices(W){const m=new Map(),O=D.od;for(let i=0;i<O.d.length;i++){if(O.st[i]!==0||O.d[i]<W.a||O.d[i]>W.b||!CONN.has(SCMP[O.sc[i]]))continue;const key=SCMP[O.sc[i]]*1000+O.k[i];const x=m.get(key)||{sp:0,bp:0,n:0};x.sp+=O.sp[i];x.bp+=O.bp[i];x.n++;m.set(key,x)}
  for(const x of m.values()){x.sp/=x.n;x.bp/=x.n}return m}
function curPrice(mp,k){const W=priceWin();const r=recentPrices(W).get(mp*1000+k)||recentPrices(P).get(mp*1000+k)||recentPrices(ALL()).get(mp*1000+k);return r}
// ---------- charts ----------
const charts=new Map();const RO=new ResizeObserver(es=>es.forEach(e=>{const f=charts.get(e.target);if(f)f()}));
function chart(svg,fn){charts.set(svg,fn);RO.observe(svg);fn()}
function bars(svg,labels,series){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const narrow=W<520,n=labels.length;
  const pad={l:narrow?6:58,r:6,t:12,b:24},all=series.flatMap(s=>s.v);const max=Math.max(0,...all),min=Math.min(0,...all),rng=(max-min)||1;
  const y=v=>pad.t+(max-v)/rng*(H-pad.t-pad.b),bw=(W-pad.l-pad.r)/n,w1=bw*.82/series.length;let h='';
  if(!narrow)for(let i=0;i<=4;i++){const v=min+rng*i/4;h+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".08"/><text x="${pad.l-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".55">${esc(money(v).replace(' '+SYM(),''))}</text>`}
  const step=Math.ceil(n/(narrow?6:14));
  labels.forEach((l,i)=>{series.forEach((s,j)=>{const v=s.v[i],x=pad.l+i*bw+bw*.09+j*w1;h+=`<rect x="${x}" y="${y(Math.max(v,0))}" width="${Math.max(1,w1-.6)}" height="${Math.max(1,Math.abs(y(0)-y(v)))}" fill="${v<0&&s.neg?s.neg:s.c}" rx="${w1>6?2:0}"><title>${esc(s.n)} · ${esc(l)}: ${esc(money(v))}</title></rect>`});
    if(i%step===0)h+=`<text x="${pad.l+i*bw+bw/2}" y="${H-6}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".65">${esc(l)}</text>`});
  h+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" opacity=".35"/>`;svg.innerHTML=h}
function spark(vals,c){if(!vals.length)return'';const mx=Math.max(0,...vals),mn=Math.min(0,...vals),r=(mx-mn)||1,y=v=>28-(v-mn)/r*26,z=y(0);
  return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" style="width:100%;height:38px;display:block" aria-hidden="true"><line x1="0" x2="100" y1="${z}" y2="${z}" stroke="currentColor" opacity=".25" stroke-dasharray="2 2"/><polyline points="${vals.map((v,i)=>`${vals.length>1?i/(vals.length-1)*100:50},${y(v)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`}

// ---------- shared ----------
function kpi(label,val,sub,cls){return `<div class="kpi ${cls||''}"><span>${esc(label)}</span><b class="num">${esc(val)}</b><i>${esc(sub||'')}</i></div>`}
function delta(cur,prev){if(prev==null)return t('noPrev');const d=cur-prev;return (d>=0?'+':'−')+money(Math.abs(d))+' '+t('vsPrev')}
function bar100(o){const r=o.rev||1;const seg=[[pct(o.mpk,r),'#2563eb'],[pct(o.own+o.cogs,r),'#475569'],[pct(o.tax,r),'#94a3b8']];const keep=Math.max(0,pct(o.net,r));
  return `<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;background:var(--soft)">${seg.map(([v,c])=>`<div style="width:${Math.max(0,Math.min(100,v))}%;background:${c}"></div>`).join('')}<div style="width:${keep}%;background:var(--pos)"></div></div>`}
const status=m=>m<0?`<span class="badge b-bad">${esc(t('status.loss'))}</span>`:m<8?`<span class="badge b-warn">${esc(t('status.low'))}</span>`:`<span class="badge b-ok">${esc(t('status.ok'))}</span>`;
const pp=()=>{const v=lang==='en'?' pp':lang==='kk'?' п.т.':' п.п.';return v};
const norm=v=>v*30/days();

// ---------- SUMMARY ----------
function health(o){if(!o||!o.rev)return null;const lin=(x,good,bad,max)=>Math.max(0,Math.min(max,max*(x-bad)/(good-bad)));
  const ad=pct(-o.g.Advertising,o.rev),rr=pct(o.ret,o.del+o.ret),st=pct(-(o.g['MP storage']+o.g['Own warehouse']),o.rev),fi=pct(-o.g.Fines,o.rev);
  const parts={margin:lin(o.m,15,-10,40),ads:lin(ad,5,15,15),returns:lin(rr,3,15,15),storage:lin(st,3,12,15),fines:lin(fi,.1,1,15)};
  return{score:Math.round(Object.values(parts).reduce((a,b)=>a+b,0)),parts,max:{margin:40,ads:15,returns:15,storage:15,fines:15},raw:{margin:p1(o.m),ads:p1(ad),returns:p1(rr),storage:p1(st),fines:p1(fi)}}}
const hcol=s=>s>=70?'var(--pos)':s>=45?'var(--warn)':'var(--neg)';
const hlab=s=>t(s>=70?'health.good':s>=45?'health.mid':'health.bad');
function ring(score,size,label,sub,color){const r=size/2-size*.09,c=2*Math.PI*r,w=size*.11,f=score==null?0:Math.max(0,Math.min(100,score))/100;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}: ${score==null?'—':score}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="${w}"/>${score==null?'':`<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${c*f} ${c}" transform="rotate(-90 ${size/2} ${size/2})"/>`}
  <text x="50%" y="${size/2+size*.02}" text-anchor="middle" font-family="Inter Tight,Inter,sans-serif" font-weight="700" font-size="${size*.27}" fill="currentColor">${score==null?'—':score}</text><text x="50%" y="${size/2+size*.2}" text-anchor="middle" font-size="${Math.max(11,size*.085)}" fill="${color||'currentColor'}" font-weight="600">${esc(sub||'')}</text></svg>`}
function analyzer(T,M){const H=health(T);
  const mpBox=id=>{const o=M.get(id);if(!isOn(id))return `<a class="hm locked" href="${ROLE==='director'?'#team':'#home'}"><div class="hring">${ring(null,128,mpName(id),t('health.locked'),'var(--mut)')}</div><b><i class="dot" style="background:${MPC[id]}"></i>${esc(mpName(id))}</b><p class="mut">${esc(t('health.lockedS'))}</p></a>`;
    const h=health(o);if(!h)return `<div class="hm"><div class="hring">${ring(null,128,mpName(id),'—','var(--mut)')}</div><b><i class="dot" style="background:${MPC[id]}"></i>${esc(mpName(id))}</b></div>`;
    return `<a class="hm" href="#reports" data-rep="${id}"><div class="hring">${ring(h.score,128,mpName(id),hlab(h.score),hcol(h.score))}</div><b><i class="dot" style="background:${MPC[id]}"></i>${esc(mpName(id))} <span class="num ${o.net<0?'neg':'pos'}" style="font-weight:600">${esc(sgn(o.net))}</span></b>
      <ul class="hp">${Object.keys(h.parts).map(k=>`<li><span>${esc(t('health.parts.'+k))}</span><span class="hb"><i style="width:${h.parts[k]/h.max[k]*100}%;background:${hcol(h.parts[k]/h.max[k]*100)}"></i></span><span class="num">${esc(h.raw[k])}</span></li>`).join('')}</ul></a>`};
  return `<section class="an"><div class="anl"><p class="eyebrow">${esc(t('health.title'))}</p><div class="hring">${ring(H?H.score:null,190,t('health.overall'),H?hlab(H.score):'—',H?hcol(H.score):'var(--mut)')}</div><b>${esc(t('health.overall'))}</b><p class="mut" style="font-size:13.5px;margin:6px 0 0">${esc(t('health.lead'))}</p></div>
    <div class="anr">${[1,2,3].map(mpBox).join('')}</div></section>`}
function cumChart(svg,labels,series){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const nr=W<520,n=labels.length;
  const pad={l:nr?8:62,r:nr?70:96,t:14,b:26},all=series.flatMap(s=>s.v);const max=Math.max(0,...all),min=Math.min(0,...all),rng=(max-min)||1;
  const x=i=>pad.l+(n<2?0:i*(W-pad.l-pad.r)/(n-1)),y=v=>pad.t+(max-v)/rng*(H-pad.t-pad.b);let h='';
  if(!nr)for(let i=0;i<=4;i++){const v=min+rng*i/4;h+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".08"/><text x="${pad.l-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".55">${esc(money(v).replace(' '+SYM(),''))}</text>`}
  h+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" opacity=".45" stroke-width="1.2"/>`;
  const step=Math.ceil(n/(nr?5:10));labels.forEach((l,i)=>{if(i%step===0||i===n-1)h+=`<text x="${x(i)}" y="${H-7}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${esc(l)}</text>`});
  const ends=series.map(s=>({s,yv:y(s.v[n-1]||0)})).sort((a,b)=>a.yv-b.yv);for(let i=1;i<ends.length;i++)if(ends[i].yv-ends[i-1].yv<16)ends[i].yv=ends[i-1].yv+16;
  series.forEach(s=>{h+=`<polyline points="${s.v.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2.6" stroke-linejoin="round"/>`;
    s.v.forEach((v,i)=>{h+=`<circle cx="${x(i)}" cy="${y(v)}" r="${n>40?0:2.5}" fill="${s.c}"><title>${esc(s.n)} · ${esc(labels[i])}: ${esc(money(v))}</title></circle>`})});
  ends.forEach(({s,yv})=>{h+=`<circle cx="${x(n-1)}" cy="${y(s.v[n-1]||0)}" r="4.5" fill="${s.c}"/><text x="${x(n-1)+9}" y="${yv+4}" font-size="12" font-weight="700" fill="${s.c}">${esc(sgn(s.v[n-1]||0))}</text>`});
  svg.innerHTML=h}
function profitBars(svg,labels,vals,unitKey){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const nr=W<520,n=labels.length;
  const pad={l:nr?8:62,r:8,t:16,b:26},max=Math.max(0,...vals),min=Math.min(0,...vals),rng=(max-min)||1,avg=vals.reduce((a,b)=>a+b,0)/(n||1);
  const y=v=>pad.t+(max-v)/rng*(H-pad.t-pad.b),bw=(W-pad.l-pad.r)/n;let h='';
  if(!nr)for(let i=0;i<=4;i++){const v=min+rng*i/4;h+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".08"/><text x="${pad.l-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".55">${esc(money(v).replace(' '+SYM(),''))}</text>`}
  vals.forEach((v,i)=>{h+=`<rect x="${pad.l+i*bw+bw*.15}" y="${y(Math.max(v,0))}" width="${Math.max(1.5,bw*.7)}" height="${Math.max(1,Math.abs(y(0)-y(v)))}" rx="${bw>8?2:0}" fill="${v<0?'#ef4444':'#16a34a'}"><title>${esc(labels[i])}: ${esc(sgn(v))}</title></rect>`});
  h+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" opacity=".45"/><line x1="${pad.l}" x2="${W-pad.r}" y1="${y(avg)}" y2="${y(avg)}" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  h+=`<text x="${W-pad.r-4}" y="${y(avg)-6}" text-anchor="end" font-size="11.5" font-weight="600" fill="#2563eb">${esc(t('ch.avg'))}: ${esc(sgn(avg))}</text>`;
  const step=Math.ceil(n/(nr?6:12));labels.forEach((l,i)=>{if(i%step===0)h+=`<text x="${pad.l+i*bw+bw/2}" y="${H-7}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${esc(l)}</text>`});svg.innerHTML=h}
function xlBar(){return `<div class="xlbar"><label for="xlM">${esc(t('xl.month'))}</label><select id="xlM">${D.months.map((m,i)=>`<option value="${i}">${esc(monthName(i))}</option>`).join('')}</select><button class="btn sm" type="button" id="xlGo"><svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><path d="M10 3v9m0 0l-4-4m4 4l4-4M4 15h12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>${esc(t('xl.btn'))}</button><span class="mut" id="xlMsg" style="font-size:13px"></span></div>`}
function bindXl(){const m=$('#xlM');if(!m)return;m.value=MON[P.b];$('#xlGo').addEventListener('click',()=>exportXL(+m.value))}
function renderSummary(){
  const T=one(P),pv=prevP(),TP=pv?one(pv):null,v=$('#v-summary');
  if(!T||!T.rev){v.innerHTML=`<h1 class="head1">${esc(perLabel())}</h1><p class="mut">—</p>`;return}
  const head=T.net>=0?t('sumHead',{p:money(T.net),r:money(T.rev)}):t('sumHeadLoss',{p:money(-T.net),r:money(T.rev)});
  const M=agg(P,({mp})=>mp),B=bucketList(),MB=agg(P,({mp,d})=>mp*100000+bucket(d));
  const cards=[1,2,3].map(id=>{if(!isOn(id))return `<article class="card mpc lockc" style="border-top:4px solid ${MPC[id]}"><div style="display:flex;align-items:center;gap:8px"><i class="dot" style="background:${MPC[id]}"></i><h3>${esc(mpName(id))}</h3>${LOCK}</div><p class="mut" style="margin:14px 0">${esc(t('lock.text'))}</p>${ROLE==='director'?`<a class="btn alt sm" href="#team" style="text-decoration:none;display:inline-flex">${esc(t('lock.btn'))} →</a>`:''}</article>`;
    const o=M.get(id);if(!o)return'';const sp=B.map(([b])=>{const x=MB.get(id*100000+b);return x?x.net:0});const R=L().mpCardRows,code=['ozon','wb','kaspi'][id-1],rm=Math.round(o.m);
    return `<article class="card mpc" style="border-top:4px solid ${MPC[id]}"><div style="display:flex;align-items:center;gap:8px"><i class="dot" style="background:${MPC[id]}"></i><h3>${esc(mpName(id))}</h3><span class="badge ${o.net<0?'b-bad':o.m<8?'b-warn':'b-ok'}" style="margin-left:auto">${p1(o.m)}</span></div>
      <div class="mpbig num ${o.net<0?'neg':'pos'}">${esc(sgn(o.net))}</div><div class="mut" style="font-size:13px">${esc(t('k.profit'))}</div>${spark(sp,MPHEX[id])}
      <dl class="rows"><div><dt>${esc(R[0])}</dt><dd class="num">${esc(money(o.rev))}</dd></div><div><dt>${esc(R[1])}</dt><dd class="num neg">−${esc(money(o.mpk))}</dd></div><div><dt>${esc(R[2])}</dt><dd class="num neg">−${esc(money(o.own+o.cogs))}</dd></div><div><dt>${esc(R[3])}</dt><dd class="num neg">−${esc(money(o.tax))}</dd></div></dl>
      <div style="font-size:12.5px;color:var(--mut);margin:10px 0 6px">${esc(t('of100'))}: <b class="${rm<0?'neg':''}" style="${rm<0?'':'color:var(--ink)'}">${rm<0?'−':''}${nf(Math.abs(rm))}</b> ${esc(t('keep'))}</div>${bar100(o)}
      <a class="btn sm" href="#reports" data-rep="${id}" style="display:inline-flex;align-items:center;margin-top:14px;text-decoration:none">${esc(t('openReport'))} →</a></article>`}).join('');
  const goalAvg=norm(T.net),gp=goal?Math.max(0,Math.min(100,goalAvg/goal*100)):0;
  const advs=advice().filter(a=>!advSt[a.id]);const save=advs.reduce((s,a)=>s+a.save,0);
  v.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><div><p class="mut" style="margin:0 0 6px;font-weight:600">${esc(perLabel())}</p><h1 class="head1">${esc(head)}</h1><p class="mut" style="margin:6px 0 0">${esc(t('hello.'+ROLE))}</p></div></div>
  ${analyzer(T,M)}
  <div class="kpis">${kpi(t('k.rev'),money(T.rev),delta(T.rev,TP&&TP.rev))}${kpi(t('k.mp'),'−'+money(T.mpk),p1(pct(T.mpk,T.rev))+' '+t('ofRev'))}${kpi(t('k.own'),'−'+money(T.own+T.cogs),p1(pct(T.own+T.cogs,T.rev))+' '+t('ofRev'))}${kpi(t('k.tax'),'−'+money(T.tax),tax+'%')}${kpi(t('k.profit'),sgn(T.net),delta(T.net,TP&&TP.net),'hl')}${kpi(t('k.margin'),p1(T.m),TP?(T.m-TP.m>=0?'+':'−')+nf(Math.abs(T.m-TP.m),1)+pp()+' '+t('vsPrev'):t('noPrev'))}</div>
  <div class="grid3">${cards}</div>
  <div class="grid2 mt"><div style="display:grid;gap:20px;align-content:start">
      <div class="card"><h2>${esc(t('ch.cumTitle'))}</h2><p class="lead">${esc(t('ch.cumLead'))}</p><div class="fig"><svg id="sumChart" role="img" aria-label="${esc(t('ch.cumTitle'))}"></svg></div>
        <div class="legend">${[1,2,3].filter(isOn).map(i=>`<span><i style="background:${MPHEX[i]}"></i>${esc(mpName(i))}</span>`).join('')}</div></div>
      <div class="card"><h2>${esc(t('goal'))}</h2><p class="lead" style="margin-bottom:10px">${esc(t('goalLead'))}</p>
        <div style="display:flex;justify-content:space-between;font-weight:600"><span class="num">${esc(t('goalOf',{a:money(goalAvg),b:money(goal)}))}</span><span class="num">${nf(goal?goalAvg/goal*100:0)}%</span></div>
        <div style="height:12px;border-radius:6px;background:var(--soft);overflow:hidden;margin-top:8px"><div style="height:100%;width:${gp}%;background:${gp>=100?'var(--pos)':'var(--blue)'}"></div></div>
        ${ROLE==='director'?`<button class="btn alt sm" type="button" data-set style="margin-top:12px">${esc(t('goalChange'))}</button>`:`<p class="mut" style="font-size:13px;margin:10px 0 0">${esc(t('goalDir'))}</p>`}</div></div>
    <div style="display:grid;gap:20px;align-content:start">
      <div class="card" style="border-top:4px solid var(--pos)"><h2>${esc(t('nav2.ai'))}</h2><p class="lead" style="margin-bottom:8px">${esc(t('advTotal'))}</p><div class="mpbig num pos" style="margin:0">+${esc(money(save))}</div>
        <ol style="margin:10px 0 0;padding-left:20px;font-size:14.5px">${advs.slice(0,3).map(a=>`<li style="margin:4px 0">${esc(a.title)} <span class="pos num">+${esc(money(a.save))}</span></li>`).join('')}</ol>
        ${NAV[ROLE].includes('ai')?`<a class="btn sm" href="#ai" style="display:inline-flex;margin-top:12px;text-decoration:none">${esc(t('nav2.ai'))} →</a>`:''}</div>
      ${(()=>{const T_=tasks(),dn=T_.filter(x=>x.st==='done').length;return `<div class="card"><h2>${esc(t('tk.sum'))}</h2><p class="lead" style="margin-bottom:8px">${esc(t('tk.sumT',{a:dn,b:T_.length}))}</p><div style="height:12px;border-radius:6px;background:var(--soft);overflow:hidden"><div style="height:100%;width:${T_.length?dn/T_.length*100:0}%;background:var(--pos)"></div></div><ul class="tl">${T_.filter(x=>x.st!=='done').slice(0,4).map(x=>`<li><span class="badge ${x.st==='doing'?'b-warn':'b-blue'}">${esc(t('tk.cols.'+x.st))}</span> ${esc(taskTitle(x))} <span class="mut">· ${esc(t('rl.'+x.who))}</span></li>`).join('')}</ul>${ROLE==='analyst'?`<a class="btn sm" href="#tasks" style="display:inline-flex;margin-top:10px;text-decoration:none">${esc(t('nav4.tasks'))} →</a>`:''}</div>`})()}
      <div class="card"><h2>${esc(t('attention'))}</h2><p class="lead" style="margin-bottom:10px">${esc(t('attentionLead'))}</p><ul class="alerts">${alerts(M).map(a=>`<li class="${a[0]}"><i class="dot" style="background:${a[2]||'var(--mut)'}"></i><span>${esc(a[1])}</span></li>`).join('')||`<li>${esc(t('allGood'))}</li>`}</ul></div></div></div>
  <h2 style="margin-top:28px">${esc(t('dec.title'))}</h2><div class="dec" style="margin-top:12px">${decisions(M,T)}</div>`;
  const ser=[1,2,3].filter(isOn).map(i=>{let acc=0;return{n:mpName(i),c:MPHEX[i],v:B.map(([b])=>{const x=MB.get(i*100000+b);acc+=x?x.net:0;return acc})}});
  chart($('#sumChart'),()=>cumChart($('#sumChart'),B.map(x=>x[1]),ser));
}
function alerts(M){const A=[];
  for(const [id,o] of M){if(o.net<0)A.push(['bad',t('a.lossMp',{mp:mpName(id),v:money(-o.net),m:p1(o.m)}),MPHEX[id]]);const ad=pct(-o.g.Advertising,o.rev);if(ad>10)A.push(['warn',t('a.ads',{mp:mpName(id),v:p1(ad)}),MPHEX[id]]);const st=pct(-o.g['MP storage'],o.rev);if(st>6)A.push(['warn',t('a.storage',{mp:mpName(id),v:p1(st)}),MPHEX[id]])}
  const SK=[...agg(P,({mp,k})=>k<0?null:mp*1000+k).entries()].map(([key,o])=>({mp:Math.floor(key/1000),k:key%1000,o})).filter(x=>x.o.net<0&&x.o.rev>0).sort((a,b)=>a.o.net-b.o.net).slice(0,3);
  SK.forEach(x=>A.push(['bad',t('a.lossSku',{mp:mpName(x.mp),s:D.skus[x.k][1],v:money(-x.o.net)}),MPHEX[x.mp]]));
  const C=[...agg(P,({k})=>k<0?null:D.skus[k][2]).entries()].map(([c,o])=>({c,r:pct(o.ret,o.del+o.ret),n:o.del+o.ret})).filter(x=>x.n>=10).sort((a,b)=>b.r-a.r);
  if(C[0]&&C[0].r>10)A.push(['warn',t('a.returns',{c:catName(C[0].c),v:p1(C[0].r)})]);
  return A.slice(0,7)}
function decisions(M,T){const pairs=[...agg(P,({mp,k})=>k<0?null:mp*1000+k).values()].filter(o=>o.rev>0&&o.net<0).length;
  const rr=pct(T.ret,T.del+T.ret),fines=-T.g.Fines,mm=[...M.entries()].sort((a,b)=>b[1].m-a[1].m).map(([id,o])=>mpName(id)+' '+p1(o.m)).join(', ');
  const box=(lv,st,ttl,txt)=>`<div><div class="tags"><span class="badge b-blue">${esc(t('dec.'+lv))}</span><span class="badge ${st==='s'?'b-ok':'b-warn'}">${esc(t('dec.'+st))}</span></div><b>${esc(ttl)}</b>${esc(txt)}</div>`;
  return box('mgr','s',t('dec.d1'),t('dec.t1',{n:pairs}))+box('str','ss',t('dec.d2'),t('dec.t2',{m:mm}))+box('op','s',t('dec.d3'),t('dec.t3',{r:p1(rr),f:kzt(fines)}))}

// ---------- MARKETPLACE STATEMENT ----------
const SECTIONS=[['sales',['SALE','OZ_POINTS','OZ_PARTNER_PROGRAMS']],['custReturns',['SALE_R','OZ_POINTS_R','OZ_PARTNER_PROGRAMS_R']],['=netRev'],
  ['commission',['COMMISSION','COMMISSION_R','OZ_COMMISSION_REFUND','ACQUIRING']],['logistics',['PROCESSING','LOGISTICS','LAST_MILE','KASPI_DELIVERY','OZ_PICKUP_DELIVERY','OZ_NONSTANDARD']],
  ['storage',['STORAGE','ACCEPTANCE','WAREHOUSE_SERVICES','OZ_CROSSDOCK','OZ_TEMP_STORAGE']],['retcost',['REVERSE_LOGISTICS','RETURN_PROCESSING','UTILIZATION','OZ_REMOVAL']],
  ['ads',['AD_SEARCH','AD_PER_ORDER','AD_BANNER','REVIEW_POINTS']],['subs',['SUBSCRIPTION','OZ_PREMIUM_PCT','OZ_REVIEWS_SUB']],['fines',['FINE']],['bonus',['BONUS','COMPENSATION','OZ_RECALC']],['=payout'],
  ['own',['OWN_STORAGE','OWN_ASSEMBLY','OWN_DROPOFF','OWN_DELIVERY','_COGS','_TAX']],['=net']];
function statement(mp){const L_={},C_={},T=D.tx;
  for(let i=0;i<T.d.length;i++){if((mp&&T.mp[i]!==mp)||!CONN.has(T.mp[i])||T.d[i]<P.a||T.d[i]>P.b)continue;let code=FCODE[T.f[i]];const a=T.a[i];
    if(a<0&&['SALE','OZ_POINTS','OZ_PARTNER_PROGRAMS'].includes(code))code+='_R';if(a>0&&code==='COMMISSION')code='COMMISSION_R';L_[code]=(L_[code]||0)+a;C_[code]=(C_[code]||0)+1}
  const o=one({...P,mp});L_._COGS=-(o?o.cogs:0);L_._TAX=-(o?o.tax:0);const out=[];let run=0;
  for(const s of SECTIONS){if(s[0][0]==='='){out.push({kind:'total',key:s[0].slice(1),v:run});continue}
    const items=s[1].filter(c=>L_[c]).map(c=>({code:c,v:L_[c],n:C_[c]||0}));if(!items.length)continue;const sub=items.reduce((a,x)=>a+x.v,0);run+=sub;out.push({kind:'sec',key:s[0],v:sub,items})}
  return{rows:out,o}}
const lineName=code=>code==='_COGS'?t('st.cogs'):code==='_TAX'?t('st.tax',{r:nf(tax,1)}):t('fee.'+code);
function lockScreen(v,mp){v.innerHTML=`<div class="lockbox"><svg width="64" height="64" viewBox="0 0 20 20" aria-hidden="true" style="color:${MPHEX[mp]}"><rect x="4" y="9" width="12" height="9" rx="2" fill="currentColor"/><path d="M7 9V6.5a3 3 0 016 0V9" stroke="currentColor" stroke-width="2" fill="none"/></svg><h1 class="head1">${esc(t('lock.title',{mp:mpName(mp)}))}</h1><p class="lead" style="margin:10px auto 18px">${esc(t('lock.text'))}</p>${ROLE==='director'?`<a class="btn" href="#team" style="text-decoration:none;display:inline-flex">${esc(t('lock.btn'))} →</a>`:''}</div>`}
let repMp=0;
function mpChips(){return `<div class="chips" role="group">${[0,1,2,3].map(id=>`<button type="button" class="chip2" data-rmp="${id}" aria-pressed="${repMp===id}">${id?`<i class="dot" style="background:${MPC[id]}"></i> `:''}${esc(id?mpName(id):t('nav4.all'))}${id&&!isOn(id)?LOCK:''}</button>`).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rmp]');if(!b)return;repMp=+b.dataset.rmp;route()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rep]');if(!b)return;repMp=+b.dataset.rep});
function renderReports(){const mode=view==='finance'?'full':ROLE==='director'?'compact':'std',mp=repMp,v=$('#v-mp');
  if(mp&&!isOn(mp)){lockScreen(v,mp);v.insertAdjacentHTML('afterbegin',mpChips());return}
  renderMp(mp,mode);v.insertAdjacentHTML('afterbegin',mpChips())}
function renderMp(mp,mode){
  const v=$('#v-mp');const {rows,o}=statement(mp),ALLN={ru:['Отчёт по всем площадкам','всех площадок','всех площадках'],kk:['Барлық алаңдар бойынша есеп','барлық алаңдардың','барлық алаңдар'],en:['Report for all marketplaces','all marketplaces','all marketplaces']}[lang],name=mp?mpName(mp):t('nav4.all'),nL=mp?name:ALLN[1],nP=mp?name:ALLN[2],nH=mp?t('mpReport',{mp:name}):ALLN[0];
  if(!o||!o.rev){v.innerHTML=`<h1 class="head1">${esc(t('mpReport',{mp:name}))}</h1><p class="mut">${esc(perLabel())} — ${esc(t('calcNo'))}</p>`;return}
  const HEX=MPHEX[mp]||'#2563eb',CC=MPC[mp]||'var(--blue)';
  const pv=prevP(),OP=pv?one({...pv,mp}):null,rev=o.rev;
  const parts=[['Commission',-o.g.Commission-o.g['Payment fees']],['Advertising',-o.g.Advertising],['Logistics',-o.g.Logistics],['MP storage',-o.g['MP storage']],['Cost of goods',o.cogs],['Own warehouse',o.own]].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const plain=t('plain',{mp:nP,a:parts.map(([g,val])=>t('plainPart',{v:nf(pct(val,rev)),n:t('g.'+g).toLowerCase()})).join(', '),k:nf(o.m)});
  const rowHtml=rows.map(r=>mode==='compact'&&r.kind==='sec'?`<tr class="it"><td>${esc(t('st.'+r.key))}</td><td></td><td class="n num ${r.v<0?'neg':'pos'}">${esc(sgn(r.v))}</td><td class="n num mut">${p1(pct(r.v,rev))}</td></tr>`:r.kind==='total'?`<tr class="tot ${r.key}"><td>${esc(t('st.'+r.key))}</td><td></td><td class="n num ${r.v<0?'neg':''}">${esc(sgn(r.v))}</td><td class="n num">${p1(pct(r.v,rev))}</td></tr>`:
    `<tr class="sec"><td>${esc(t('st.'+r.key))}</td><td></td><td class="n num ${r.v<0?'neg':'pos'}">${esc(sgn(r.v))}</td><td class="n num">${p1(pct(r.v,rev))}</td></tr>`+r.items.map(x=>`<tr class="it"><td>${esc(lineName(x.code))}</td><td class="n num mut">${x.n?nf(x.n)+' '+esc(t('st.ops')):''}</td><td class="n num ${x.v<0?'neg':'pos'}">${esc(sgn(x.v))}</td><td class="n num mut">${p1(pct(x.v,rev))}</td></tr>`).join('')).join('');
  const SC=[...agg({...P,mp},({sc})=>sc||null).entries()].map(([sc,x])=>({s:D.schemes.find(z=>z[0]===sc),x}));SC.forEach(r=>{r.mp=pct(r.x.mpk,r.x.rev);r.own=pct(r.x.own,r.x.rev);r.m=pct(r.x.rev-r.x.costs-r.x.cogs,r.x.rev)});SC.sort((a,b)=>(b.mp+b.own)-(a.mp+a.own));
  const PR=[...agg({...P,mp},({k})=>k<0?null:k).entries()].map(([k,x])=>({k,x,u:unit(x)})).filter(r=>r.x.rev>0).sort((a,b)=>a.x.net-b.x.net);
  const B=bucketList(),MB=agg({...P,mp},({d})=>bucket(d));
  v.innerHTML=`<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><i class="dot" style="width:14px;height:14px;background:${CC}"></i><h1 class="head1">${esc(mode==='full'?t('fin.title')+' · '+name:nH)}</h1><button class="btn alt sm" type="button" id="copyRep" style="margin-left:auto">${esc(t('copyReport'))}</button></div>${mode==='compact'?`<p class="mut" style="font-size:13.5px;margin:4px 0 0">${esc(t('st2.compact'))}</p>`:''}
  <p class="lead" style="margin-top:6px"><b>${esc(perLabel())}</b> · ${esc(mode==='full'?t('fin.lead'):t('mpLead',{mp:nL}))}</p>
  <div class="kpis">${kpi(t('k.rev'),money(rev),delta(rev,OP&&OP.rev))}${kpi(t('k.payout'),money(o.payout),p1(pct(o.payout,rev))+' '+t('ofRev'))}${kpi(t('k.profit'),sgn(o.net),delta(o.net,OP&&OP.net),'hl')}${kpi(t('k.margin'),p1(o.m),'')}${kpi(t('k.orders'),nf(o.del),'')}${kpi(t('k.returns'),p1(pct(o.ret,o.del+o.ret)),t('returnsN',{n:nf(o.ret)}))}</div>
  <p class="plain">${esc(plain)}</p>
  <div class="stmtgrid"><div class="card"><div class="scroll"><table class="stmt"><thead><tr><th>${esc(t('st.line'))}</th><th class="n"></th><th class="n">${esc(t('st.amount'))}</th><th class="n">${esc(t('st.share'))}</th></tr></thead><tbody>${rowHtml}</tbody></table></div></div>
    <div style="display:grid;gap:20px;align-content:start"><div class="card"><h3>${esc(t('of100'))}</h3><div style="margin-top:12px">${bar100(o)}</div>
      <div class="legend"><span><i style="background:#2563eb"></i>${esc(t('k.mp'))}</span><span><i style="background:#475569"></i>${esc(t('k.own'))}</span><span><i style="background:#94a3b8"></i>${esc(t('k.tax'))}</span><span><i style="background:var(--pos)"></i>${esc(t('k.profit'))}</span></div></div>
      <div class="card"><h3>${esc(t('ch.dayTitle',{g:t('by.'+gran())}))}</h3><p class="mut" style="font-size:13.5px;margin:4px 0 0">${esc(t('ch.dayLead',{u:t('ch.u.'+gran())}))}</p><div class="fig" style="min-height:250px;margin-top:10px"><svg id="mpChart" role="img" aria-label="${esc(t('ch.dayTitle',{g:t('by.'+gran())}))}"></svg></div></div></div></div>
  ${mode!=='std'?'':`<div class="card mt"><h2>${esc(t('schemes'))}</h2><p class="lead">${esc(t('schemesLead'))}</p><div class="scroll"><table class="stack"><thead><tr><th>${esc(t('sch.scheme'))}</th><th class="n">${esc(t('sch.orders'))}</th><th class="n">${esc(t('sch.rev'))}</th><th class="n">${esc(t('sch.mpfees'))}</th><th class="n">${esc(t('sch.own'))}</th><th class="n">${esc(t('sch.total'))}</th><th class="n">${esc(t('sch.margin'))}</th></tr></thead><tbody>
    ${SC.map(r=>`<tr><td><b>${esc(scName(r.s))}</b><br><span class="mut" style="font-size:12.5px">${esc(t('schDesc.'+r.s[2]))}</span></td><td class="n num">${nf(r.x.n)}</td><td class="n num">${esc(money(r.x.rev))}</td><td class="n num">${p1(r.mp)}</td><td class="n num">${p1(r.own)}</td><td class="n num"><b>${p1(r.mp+r.own)}</b></td><td class="n num ${r.m<0?'neg':'pos'}">${p1(r.m)}</td></tr>`).join('')}</tbody></table></div></div>`}
  ${mode!=='std'?'':`<div class="card mt"><h2>${esc(t('mpProducts',{mp:name}))}</h2><p class="lead">${esc(t('mpProductsLead'))}</p>${chips()}<div class="scroll"><table class="stack"><thead><tr><th>${esc(t('p.product'))}</th><th class="n">${esc(t('pr.cur'))}</th><th class="n">${esc(t('p.units'))}</th><th class="n">${esc(t('p.rev'))}</th><th class="n">${esc(t('p.profit'))}</th><th class="n">${esc(t('p.margin'))}</th><th>${esc(t('p.status'))}</th></tr></thead><tbody>
    ${[...new Set(PR.map(r=>D.skus[r.k][2]))].sort((a,b)=>a-b).filter(c=>!catF||c===catF).map(c=>{const rr=PR.filter(r=>D.skus[r.k][2]===c),sn=rr.reduce((a,r)=>a+r.x.net,0),sr=rr.reduce((a,r)=>a+r.x.rev,0);return `<tr class="cath"><td colspan="7">${esc(catName(c))} <span class="mut" style="font-weight:400">· ${rr.length}</span></td></tr>`+rr.map(r=>`<tr><td><b>${esc(D.skus[r.k][1])}</b><br><span class="mut" style="font-size:12px">${esc(D.skus[r.k][0])}</span></td><td class="n num">${r.u?esc(kzt(r.u.price)):'—'}</td><td class="n num">${nf(r.x.units)}</td><td class="n num">${esc(money(r.x.rev))}</td><td class="n num ${r.x.net<0?'neg':'pos'}">${esc(sgn(r.x.net))}</td><td class="n num ${r.x.net<0?'neg':''}">${p1(r.x.m)}</td><td>${status(r.x.m)}</td></tr>`).join('')+`<tr class="catsub"><td>${esc(t('cat.sub',{c:catName(c)}))}</td><td></td><td></td><td class="n num">${esc(money(sr))}</td><td class="n num ${sn<0?'neg':'pos'}">${esc(sgn(sn))}</td><td class="n num">${p1(pct(sn,sr))}</td><td></td></tr>`}).join('')}</tbody></table></div></div>`}`;
  chart($('#mpChart'),()=>profitBars($('#mpChart'),B.map(x=>x[1]),B.map(([b])=>{const x=MB.get(b);return x?x.net:0})));
  $('#copyRep').addEventListener('click',e=>{const lines=[t('mpReport',{mp:name})+' · '+perLabel()];rows.forEach(r=>{if(r.kind==='total')lines.push('= '+t('st.'+r.key)+'\t'+kzt(r.v));else{lines.push(t('st.'+r.key)+'\t'+kzt(r.v));r.items.forEach(x=>lines.push('   '+lineName(x.code)+'\t'+kzt(x.v)))}});
    navigator.clipboard.writeText(lines.join('\n')).then(()=>{e.target.textContent=t('copied')},()=>{e.target.textContent=t('copyFail')})});
}

// ---------- PRODUCTS ----------
let pSort={k:'tot',d:1},catF=LS.get('sp_cat',0);
const sizeCls=k=>{const s_=D.skus[k];return s_[4]>120||s_[6]>25?'x':s_[4]>60?'l':s_[4]>15?'m':'s'};
const dims=k=>`${nf(D.skus[k][6],1)} ${t('size.kg')} · ${nf(D.skus[k][4])} ${t('size.l')} · ${t('size.cls.'+sizeCls(k))}`;
function chips(){return `<div class="chips" role="group">${[0,...D.cats.map((c,i)=>i+1)].map(c=>`<button type="button" class="chip2" data-cat="${c}" aria-pressed="${catF===c}">${esc(c?catName(c):t('cat.all'))}</button>`).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;catF=+b.dataset.cat;LS.set('sp_cat',catF);route()});
function sizeCard(){const A=agg(ALL(),({mp,k})=>k<0?null:mp*10+'smlx'.indexOf(sizeCls(k)));const cls=['s','m','l','x'];
  return `<div class="card mt"><h2>${esc(t('size.title'))}</h2><p class="lead">${esc(t('size.lead'))}</p><div class="scroll"><table class="stack"><thead><tr><th>${esc(t('size.class'))}</th><th class="n">${esc(t('size.items'))}</th>${[1,2,3].filter(isOn).map(mp=>`<th class="n"><i class="dot" style="background:${MPC[mp]}"></i> ${esc(mpName(mp))}</th>`).join('')}</tr></thead><tbody>
  ${cls.map((c,ci)=>`<tr><td><b>${esc(t('size.cls.'+c))}</b><br><span class="mut" style="font-size:12px">${esc(t('size.clsHint.'+c))}</span></td><td class="n num">${D.skus.filter((x,k)=>sizeCls(k)===c).length}</td>${[1,2,3].filter(isOn).map(mp=>{const o=A.get(mp*10+ci);if(!o||!o.del)return '<td class="n mut">—</td>';const lg=-o.g.Logistics/o.del,st=-o.g['MP storage']/o.del,pr=o.rev/o.del;
    return `<td class="n"><div class="num">${esc(t('size.logi'))}: <b>${esc(kzt(lg))}</b></div><div class="num">${esc(t('size.stor'))}: <b>${esc(kzt(st))}</b></div><div class="num mut">${esc(p1((lg+st)/pr*100))} ${esc(t('ofRev'))}</div></td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>`}
function renderProducts(){const A=agg(P,({mp,k})=>k<0?null:mp*1000+k),T=agg(P,({k})=>k<0?null:k);
  const R=D.skus.map((s,k)=>{const c=[1,2,3].map(mp=>A.get(mp*1000+k)),tt=T.get(k);const best=c.map((x,i)=>[x&&x.rev>0?x.m:-1e9,i+1]).sort((a,b)=>b[0]-a[0])[0];
    return{k,cat:s[2],name:s[1],c,tt,tot:tt?tt.net:0,m:tt&&tt.rev?tt.m:0,best:best[0]>-1e9?best[1]:0,o1:c[0]?c[0].net:-1e12,o2:c[1]?c[1].net:-1e12,o3:c[2]?c[2].net:-1e12}}).filter(r=>T.get(r.k)&&(!catF||r.cat===catF));
  R.sort((a,b)=>{const x=a[pSort.k],y=b[pSort.k];return(typeof x==='string'?x.localeCompare(y):x-y)*pSort.d});
  const th=(k,l,n)=>`<th class="sort${n?' n':''}" data-k="${k}" aria-sort="${pSort.k===k?(pSort.d>0?'ascending':'descending'):'none'}">${l}${pSort.k===k?(pSort.d>0?' ↑':' ↓'):''}</th>`;
  const cell=(x,mp)=>!isOn(mp)?`<td class="n mut">${LOCK}</td>`:x&&x.rev>0?`<td class="n num pc ${x.net<0?'lossc':'gainc'}"><b>${esc(sgn(x.net))}</b><br><span>${p1(x.m)}</span></td>`:'<td class="n mut">—</td>';
  const cats=[...new Set(R.map(r=>r.cat))].sort((a,b)=>a-b);
  const body=cats.map(c=>{const rr=R.filter(r=>r.cat===c),sub=rr.reduce((a,r)=>a+r.tot,0),srev=rr.reduce((a,r)=>a+(r.tt?r.tt.rev:0),0);
    return `<tr class="cath"><td colspan="8">${esc(catName(c))} <span class="mut" style="font-weight:400">· ${rr.length}</span></td></tr>`+rr.map(r=>`<tr><td><b>${esc(r.name)}</b><br><span class="mut" style="font-size:12px">${esc(D.skus[r.k][0])} · ${esc(dims(r.k))}</span></td><td class="n">${ROLE==='manager'?`<input class="inp num" type="number" min="0" step="1" value="${Math.round(costOf(r.k)/FX())}" data-sku="${esc(D.skus[r.k][0])}" aria-label="${esc(t('p.cogs'))} ${esc(r.name)}">`:`<span class="num">${esc(kzt(costOf(r.k)))}</span>`}</td>${r.c.map((x,i)=>cell(x,i+1)).join('')}<td class="n num ${r.tot<0?'neg':'pos'}"><b>${esc(sgn(r.tot))}</b></td><td class="n num">${p1(r.m)}</td><td>${r.best?`<span class="badge" style="background:${MPHEX[r.best]}22;color:${MPHEX[r.best]}">${esc(mpName(r.best))}</span>`:''}</td></tr>`).join('')+
      `<tr class="catsub"><td>${esc(t('cat.sub',{c:catName(c)}))}</td><td></td><td></td><td></td><td></td><td class="n num ${sub<0?'neg':'pos'}">${esc(sgn(sub))}</td><td class="n num">${p1(pct(sub,srev))}</td><td></td></tr>`}).join('');
  $('#v-products').innerHTML=`<p class="mut" style="margin:0 0 6px;font-weight:600">${esc(perLabel())}</p><h1 class="head1">${esc(t('productsTitle'))}</h1><p class="lead" style="margin-top:6px">${esc(t('productsLead'))}</p>${ROLE!=='manager'?`<p class="ro">${esc(t('ro'))}</p>`:''}${chips()}
  <div class="card"><div class="scroll"><table class="stack" id="pT"><thead><tr>${th('name',esc(t('p.product')))}<th class="n">${esc(t('p.cogs').replace('₸',SYM()))}</th>${th('o1','<i class="dot" style="background:var(--oz)"></i> Ozon',1)}${th('o2','<i class="dot" style="background:var(--wb)"></i> WB',1)}${th('o3','<i class="dot" style="background:var(--ka)"></i> Kaspi',1)}${th('tot',esc(t('p.total')),1)}${th('m',esc(t('p.margin')),1)}<th>${esc(t('p.best'))}</th></tr></thead><tbody>${body}</tbody></table></div></div>${sizeCard()}`}
document.addEventListener('click',e=>{const th=e.target.closest('#pT th.sort');if(!th)return;const k=th.dataset.k;pSort=pSort.k===k?{k,d:-pSort.d}:{k,d:1};renderProducts()});
document.addEventListener('change',e=>{const i=e.target.closest('input.inp[data-sku]');if(!i)return;costs[i.dataset.sku]=Math.max(0,+i.value||0)*FX();LS.set('sp_costs',costs);route()});

// ---------- PRICES ----------
let tgt=LS.get('sp_tgt',10);
function priceWin(){return{a:Math.max(P.a,P.b-29),b:P.b}}
function renderPrices(){const W=priceWin(),Y=agg(ALL(),({mp,k})=>k<0?null:mp*1000+k),R1=recentPrices(W),R2=recentPrices(P),R3=recentPrices(ALL());
  const cell=(mp,k)=>{const key=mp*1000+k,u=unit(Y.get(key)),r=R1.get(key)||R2.get(key);if(!u||!r)return `<td class="mut">${esc(t('pr.noSales'))}</td>`;
    const price=r.sp,m=pct(u.at(price),price),rec=r100(u.priceFor(tgt/100)),be=r100(u.be);let st;
    if(price<u.be)st=`<span class="badge b-bad">${esc(t('pr.below'))}</span>`;else if(isFinite(rec)&&rec>price*1.03)st=`<span class="badge b-warn">${esc(t('pr.raise'))}</span>`;else st=`<span class="badge b-ok">${esc(t('pr.ok'))}</span>`;
    return `<td class="pv"><b class="num">${esc(kzt(r100(price)))}</b>${mp===1?`<div>${esc(t('pr.buyer',{v:kzt(r100(r.bp))}))}</div>`:''}<div>${esc(t('pr.sold',{n:r.n}))}</div><div>${esc(t('pr.marg'))}: <span class="${m<0?'neg':'pos'}">${p1(m)}</span></div><div>${esc(t('pr.min'))}: <span class="num">${isFinite(be)?esc(kzt(be)):'—'}</span></div><div>${esc(t('pr.rec'))}: <b class="num">${isFinite(rec)?esc(kzt(rec)):'—'}</b></div><div style="margin-top:4px">${st}</div></td>`};
  $('#v-prices').innerHTML=`<p class="mut" style="margin:0 0 6px;font-weight:600">${esc(fullDate(W.a))} – ${esc(fullDate(W.b))}</p><h1 class="head1">${esc(t('prTitle'))}</h1><p class="lead" style="margin-top:6px">${esc(t('prLead'))}</p>${chips()}
  <div class="card"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><label for="tgt" style="font-weight:600;font-size:14px">${esc(t('pr.target',{v:tgt+'%'}))}</label><input type="range" id="tgt" min="0" max="30" step="1" value="${tgt}" style="max-width:260px"><span class="mut" style="font-size:13px">${esc(t('pr.ozNote'))}</span></div>
  <div class="scroll"><table class="stack prc"><thead><tr><th>${esc(t('pr.product'))}</th><th><i class="dot" style="background:var(--oz)"></i> Ozon</th><th><i class="dot" style="background:var(--wb)"></i> Wildberries</th><th><i class="dot" style="background:var(--ka)"></i> Kaspi</th></tr></thead><tbody>
  ${[...new Set(D.skus.map(s=>s[2]))].sort((a,b)=>a-b).filter(c=>!catF||c===catF).map(c=>`<tr class="cath"><td colspan="4">${esc(catName(c))}</td></tr>`+D.skus.map((s,k)=>[s,k]).filter(([s])=>s[2]===c).map(([s,k])=>`<tr><td><b>${esc(s[1])}</b><br><span class="mut" style="font-size:12px">${esc(s[0])}</span><br><span class="mut" style="font-size:12px">${esc(dims(k))}</span><br><span class="mut" style="font-size:12px">${esc(t('g.Cost of goods'))}: ${esc(kzt(costOf(k)))}</span></td>${[1,2,3].map(mp=>isOn(mp)?cell(mp,k):`<td class="mut">${LOCK}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div></div>`;
  $('#v-prices').insertAdjacentHTML('beforeend','<div id="calcHost" style="margin-top:28px"></div>');renderCalc();
  $('#tgt').addEventListener('change',e=>{tgt=+e.target.value;LS.set('sp_tgt',tgt);renderPrices()});
  $('#tgt').addEventListener('input',e=>{$('label[for=tgt]').textContent=t('pr.target',{v:e.target.value+'%'})})}

// ---------- CALCULATOR ----------
let cSku=null,cPrice={},cTgt=15;
function renderCalc(){const v=$('#calcHost')||$('#v-calc');if(cSku==null)cSku=D.skus.findIndex(s=>s[0]==='TH-GM-001');
  v.innerHTML=`<h1 class="head1">${esc(t('calcTitle2'))}</h1><p class="lead" style="margin-top:6px">${esc(t('calcLead2'))}</p><div class="card">
   <div style="display:grid;grid-template-columns:minmax(0,1fr) 200px;gap:14px;align-items:end"><div class="ctl"><label for="cSku">${esc(t('calcProduct'))}</label><select id="cSku">${D.skus.map((s,i)=>`<option value="${i}">${esc(s[1])}</option>`).join('')}</select></div>
   <div class="ctl"><label for="cTgt">${esc(t('calcTarget'))}</label><input id="cTgt" class="inp num" type="number" min="0" max="40" step="1" value="${cTgt}" style="width:100%;min-height:44px"></div></div>
   <div class="pin" id="cPin"></div><button class="btn alt sm" id="cReset" type="button">${esc(t('calcReset'))}</button>
   <div class="calc" style="margin-top:18px;grid-template-columns:minmax(0,260px) minmax(0,1fr)"><div><div class="big num" id="cBest"></div><div class="mut" id="cBestL" style="font-size:14px"></div></div><div><div class="sch" id="cRows"></div><div class="legend" id="cLeg"></div></div></div>
   <p class="mut" style="font-size:13px;margin:14px 0 0">${esc(t('pr.ozNote'))}</p></div>`;
  $('#cSku').value=cSku;$('#cSku').addEventListener('change',e=>{cSku=+e.target.value;cPrice={};renderCalc()});
  $('#cTgt').addEventListener('input',e=>{cTgt=Math.max(0,Math.min(40,+e.target.value||0));calcUpd()});
  $('#cReset').addEventListener('click',()=>{cPrice={};renderCalc()});
  const W=priceWin();
  $('#cPin').innerHTML=[1,2,3].map(mp=>{const u=unit(one({...ALL(),mp,sku:cSku})),rp=curPrice(mp,cSku);if(!u||!rp)return `<div><label><i class="dot" style="background:${MPC[mp]}"></i>${esc(t('calcPriceIn',{mp:mpName(mp)}).replace('₸',SYM()))}</label><input disabled placeholder="—"><small>${esc(t('calcNo'))}</small></div>`;
    if(cPrice[mp]==null)cPrice[mp]=r100(rp.sp);
    return `<div><label for="cp${mp}"><i class="dot" style="background:${MPC[mp]}"></i>${esc(t('calcPriceIn',{mp:mpName(mp)}).replace('₸',SYM()))}</label><input id="cp${mp}" type="number" min="0" step="1" value="${Math.round(cPrice[mp]/FX())}" data-mp="${mp}"><small>${esc(t('calcCur',{v:kzt(r100(rp.sp))}))} · <span id="cbe${mp}"></span></small></div>`}).join('');
  $$('#cPin input[data-mp]').forEach(i=>i.addEventListener('input',e=>{cPrice[+e.target.dataset.mp]=Math.max(0,+e.target.value||0)*FX();calcUpd()}));calcUpd()}
function calcUpd(){const k=cSku,W=priceWin(),parts=['Commission','Advertising','Logistics','MP storage','Returns','Own warehouse','Own delivery','Other'];
  const rows=[...agg({...ALL(),sku:k},({sc})=>sc||null).entries()].filter(([,o])=>o.del>0&&o.rev>0).map(([sc,o])=>{const mp=SCMP[sc],u=o.del,base=o.rev/u,price=cPrice[mp]||base,mul=price/base,g={};parts.forEach(p=>g[p]=0);
    for(const [x,val] of Object.entries(o.g)){if(x==='Revenue')continue;let c=-val/u;if(VARG.includes(x))c*=mul;g[parts.includes(x)?x:'Other']+=c}
    const cogs=o.cogs/u,tx=price*tax/100,profit=price-Object.values(g).reduce((a,b)=>a+b,0)-cogs-tx;return{price,g,cogs,tx,profit,n:u,s:D.schemes.find(z=>z[0]===sc)}}).sort((a,b)=>b.profit-a.profit);
  for(const mp of [1,2,3]){const el=$('#cbe'+mp);if(!el)continue;const u=unit(one({...ALL(),mp,sku:k}));if(!u){el.textContent='';continue}el.textContent=t('calcBe',{v:kzt(r100(u.be))})+' · '+t('calcFor',{m:cTgt,v:isFinite(u.priceFor(cTgt/100))?kzt(r100(u.priceFor(cTgt/100))):'—'})}
  if(!rows.length){$('#cRows').innerHTML=`<p class="mut">${esc(t('calcEmpty'))}</p>`;$('#cBest').textContent='';$('#cBestL').textContent='';return}
  const b=rows[0];$('#cBest').textContent=(b.profit<0?'−':'+')+kzt(Math.abs(b.profit));$('#cBest').className='big num '+(b.profit<0?'neg':'pos');
  $('#cBestL').textContent=t('calcBest',{s:scName(b.s)})+(b.profit<0?t('calcAllLoss'):'');
  $('#cRows').innerHTML=rows.map((r,i)=>{const seg=[...parts.map(p=>[p,r.g[p]]),['Cost of goods',r.cogs],['Tax',r.tx]].filter(x=>x[1]>0);
    return `<div class="r${i===0?' best':''}"><div class="nm">${esc(scName(r.s))}<small>${esc(t('calcPriceSold',{p:kzt(r.price),n:r.n}))}</small></div><div class="stk">${seg.map(([p,val])=>`<div style="width:${Math.min(100,val/r.price*100)}%;background:${GC[p]}" title="${esc(t('g.'+p))}: ${esc(kzt(val))}"></div>`).join('')}</div><div class="num ${r.profit<0?'neg':'pos'}" style="text-align:right;font-weight:600">${r.profit<0?'−':'+'}${esc(kzt(Math.abs(r.profit)))}</div></div>`}).join('');
  $('#cLeg').innerHTML=[...parts,'Cost of goods','Tax'].map(p=>`<span><i style="background:${GC[p]}"></i>${esc(t('g.'+p))}</span>`).join('')+`<span>${esc(t('calcBarRest'))}</span>`}

// ---------- AI ADVISOR ----------
function advice(){const out=[],A=agg(P,({mp,k})=>k<0?null:mp*1000+k),M=agg(P,({mp})=>mp),S=agg(ALL(),({sc,k})=>k<0||!sc?null:sc*1000+k),Y=agg(ALL(),({mp,k})=>k<0?null:mp*1000+k),RP=recentPrices(ALL());
  for(const [key,o] of A){if(o.net>=0||o.rev<=0)continue;const mp=Math.floor(key/1000),k=key%1000,u=unit(Y.get(key)),rp=curPrice(mp,k);if(!u||!rp)continue;const s=D.skus[k][1],loss=-o.net,cp=rp.sp;
    const p5=u.priceFor(.05),x=(p5/cp-1)*100;if(x<=0)continue;
    if(isFinite(p5)&&x<=20)out.push({id:`p${mp}-${k}`,p:norm(loss)>150000?'h':'m',save:norm(loss),title:t('adv.priceT',{s,mp:mpName(mp)}),desc:t('adv.priceD',{cur:kzt(r100(cp)),loss:money(loss),new:kzt(r100(p5)),x:nf(x)}),mp});
    else out.push({id:`d${mp}-${k}`,p:'h',save:norm(loss),title:t('adv.delistT',{s,mp:mpName(mp)}),desc:t('adv.delistD',{x:isFinite(u.be)?nf((u.be/cp-1)*100):'100+',loss:money(loss)}),mp})}
  const byMk={};for(const [key,o] of S){const sc=Math.floor(key/1000),k=key%1000,mp=SCMP[sc],u=unit(o);if(!u||o.del<3)continue;(byMk[mp*1000+k]=byMk[mp*1000+k]||[]).push({sc,u,o,ppu:(o.rev-o.costs-o.cogs-o.tax)/o.del})}
  for(const key in byMk){const L_=byMk[key].sort((a,b)=>b.ppu-a.ppu);if(L_.length<2)continue;const best=L_[0],worst=L_[L_.length-1],diff=best.ppu-worst.ppu;if(diff<1500)continue;const mp=Math.floor(key/1000),k=key%1000;const wn=one({...P,sc:worst.sc,sku:k});const pn=wn?wn.del:0;if(!pn)continue;
    const sc=id=>D.schemes.find(z=>z[0]===id)[2];out.push({id:`s${key}`,p:norm(diff*pn)>150000?'h':'m',save:norm(diff*pn),title:t('adv.schemeT',{s:D.skus[k][1],mp:mpName(mp),a:scLabel(sc(worst.sc)),b:scLabel(sc(best.sc))}),desc:t('adv.schemeD',{diff:kzt(r100(diff)),a:scLabel(sc(worst.sc)),b:scLabel(sc(best.sc)),n:pn}),mp})}
  for(const [mp,o] of M){const ad=pct(-o.g.Advertising,o.rev);if(ad>10)out.push({id:`a${mp}`,p:'h',save:norm((ad-8)/100*o.rev),title:t('adv.adsT',{mp:mpName(mp)}),desc:t('adv.adsD',{x:p1(ad)}),mp})}
  const ST=agg(P,({mp,sc,k})=>k<0||(sc!==1&&sc!==4)?null:sc*1000+k);for(const [key,o] of ST){const st=-o.g['MP storage'];if(!o.del||st<=0)continue;const per=st/o.del,price=o.rev/o.del;if(per/price<.06)continue;const sc=Math.floor(key/1000),k=key%1000,mp=SCMP[sc];
    out.push({id:`w${key}`,p:'m',save:norm(st*.5),title:t('adv.storT',{s:D.skus[k][1],mp:mpName(mp)}),desc:t('adv.storD',{v:kzt(r100(per)),x:p1(per/price*100)}),mp})}
  const q8=D.sql.find(q=>q.id==='Q8');if(q8&&q8.rows[0]){const r=q8.rows[0];const fines=agg(P,({mp})=>mp);const f=-[...fines.values()].reduce((s,o)=>s+o.g.Fines,0);if(f>0)out.push({id:'f',p:'l',save:norm(f*.6),title:t('adv.fineT',{r:r[1]}),desc:t('adv.fineD',{n:r[2],v:kzt(r[3]),mp:r[0]})})}
  const C=agg(P,({k})=>k<0?null:D.skus[k][2]);for(const [c,o] of C){const rr=pct(o.ret,o.del+o.ret);if(rr<=10||o.del+o.ret<10)continue;const rc=-o.g.Returns+Math.max(0,o.ret*(o.rev/Math.max(1,o.del))*.05);out.push({id:`r${c}`,p:'m',save:norm(rc*.33+o.ret*2000*.33),title:t('adv.retT',{c:catName(c)}),desc:t('adv.retD',{x:p1(rr)})})}
  const k3=M.get(3);if(k3){const others=[1,2].map(i=>[i,M.get(i)]).filter(x=>x[1]).sort((a,b)=>a[1].m-b[1].m);const w=others[0];if(w&&k3.m-w[1].m>8)out.push({id:'k',p:'m',save:norm((k3.m-w[1].m)/100*.1*w[1].rev),title:t('adv.kasT'),desc:t('adv.kasD',{a:p1(k3.m),b:p1(w[1].m),mp:mpName(w[0])}),mp:3})}
  return out.filter(a=>a.save>0).sort((a,b)=>b.save-a.save).slice(0,14)}
let showHidden=false;
function renderAI(){const v=$('#v-ai'),all=advice(),vis=all.filter(a=>advSt[a.id]!=='hide'||showHidden),save=all.filter(a=>!advSt[a.id]).reduce((s,a)=>s+a.save,0),done=all.filter(a=>advSt[a.id]==='done').length,hid=all.filter(a=>advSt[a.id]==='hide').length;
  v.innerHTML=`<p class="mut" style="margin:0 0 6px;font-weight:600">${esc(perLabel())}</p><h1 class="head1">${esc(t('advTitle'))}</h1><p class="lead" style="margin-top:6px">${esc(t('advLead'))}</p>
  <div class="kpis">${kpi(t('advTotal'),'+'+money(save),'','hl')}${kpi(t('advCount'),nf(all.length),'')}${kpi(t('advDoneN'),nf(done),'')}</div>
  <div class="adv">${vis.map(a=>`<article class="advc ${a.p}${advSt[a.id]==='done'?' done':''}"><div><span class="badge ${a.p==='h'?'b-bad':a.p==='m'?'b-warn':'b-blue'}">${esc(t('prio.'+a.p))}</span>${a.mp?` <span class="badge" style="background:${MPHEX[a.mp]}22;color:${MPHEX[a.mp]}">${esc(mpName(a.mp))}</span>`:''}<h3>${esc(a.title)}</h3><p>${esc(a.desc)}</p></div>
    <div class="sv">+${esc(money(a.save))}<small>${esc(t('advPer',{v:''}).replace('≈','').trim())}</small></div>
    <div class="act">${ROLE==='analyst'?`<button class="btn sm" type="button" data-mk="${esc(a.id)}">${esc(t('tk.fromAdv'))} → ${esc(t('rl.manager'))}</button><span class="mut tkmsg" style="font-size:13px"></span>`:advSt[a.id]?`<button class="btn alt sm" type="button" data-adv="${esc(a.id)}" data-st="">${esc(t('advUndo'))}</button>`:`<button class="btn sm" type="button" data-adv="${esc(a.id)}" data-st="done">${esc(t('advDone'))}</button><button class="btn alt sm" type="button" data-adv="${esc(a.id)}" data-st="hide">${esc(t('advHide'))}</button>`}</div></article>`).join('')||`<p class="mut">${esc(t('advEmpty'))}</p>`}</div>
  ${hid?`<button class="btn alt sm" type="button" id="advSh" style="margin-top:12px">${esc(t('advShowHidden',{n:hid}))}</button>`:''}
  <p class="mut" style="font-size:13.5px;margin:14px 0 0">${esc(t('advHow'))}</p>
  <h2 style="margin:36px 0 12px">${esc(t('fcSection'))}</h2><div id="fcWrap"></div>`;
  const sh=$('#advSh');if(sh)sh.addEventListener('click',()=>{showHidden=!showHidden;renderAI()});
  renderForecast($('#fcWrap'))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-adv]');if(!b)return;if(b.dataset.st)advSt[b.dataset.adv]=b.dataset.st;else delete advSt[b.dataset.adv];LS.set('sp_adv',advSt);renderAI()});

// ---------- FORECAST ----------
const A_=0.2,B_=0.05;let FC=null,fcSku=-1,fcAdj=0,fcSafe=20,fcLabels=[];
function holt(y){let L0=y[0],T0=0;const on=[null];for(let i=1;i<y.length;i++){on.push(Math.max(0,L0+T0));const Ln=A_*y[i]+(1-A_)*(L0+T0);T0=B_*(Ln-L0)+(1-B_)*T0;L0=Ln}return{one:on,next:h=>Math.max(0,L0+T0*h)}}
function buildFC(){const le=DAY[D.nd-1],lf=dateAdd(le,1).slice(8)==='01',M=lf?D.months.length:D.months.length-1,K=D.skus.length,u=Array.from({length:K},()=>Array(M).fill(0)),mbo=Array(K).fill(0),all=Array(K).fill(0),O=D.od;
  for(let i=0;i<O.d.length;i++){if(O.st[i]===2||!CONN.has(SCMP[O.sc[i]]))continue;const m=MON[O.d[i]],k=O.k[i];if(m>=M)continue;u[k][m]++;if(m>=M-3){all[k]++;if(O.sc[i]===1||O.sc[i]===4)mbo[k]++}}
  const st=6;let e=0,en=0,ea=0,tot=0,sq=0;const pr=u.map(y=>{const h=holt(y);for(let i=st;i<M;i++){const a=y[i];e+=Math.abs(a-h.one[i]);en+=Math.abs(a-y[i-1]);ea+=Math.abs(a-(y[i-1]+y[i-2]+y[i-3])/3);tot+=a;sq+=(a-h.one[i])**2}return h});
  FC={u,per:pr,M,K,w:e/tot,wn:en/tot,wa:ea/tot,rmse:Math.sqrt(sq/((M-st)*K)),mbo,all,st}}
function renderForecast(host){if(!FC)buildFC();const M=FC.M,K4=[p1(FC.w*100),p1(FC.wn*100),p1(FC.wa*100),p1((1-FC.w/FC.wn)*100)];
  const lastM=+D.months[M-1].slice(5);fcLabels=[...D.months.slice(0,M).map(m=>L().months[+m.slice(5)-1]),...[0,1,2].map(i=>L().months[(lastM+i)%12])];
  host.innerHTML=`<div class="fc">${L().fcK.map((l,i)=>`<div><span>${esc(l)}</span><b class="num ${i===3?'pos':''}">${K4[i]}</b><span>${esc(L().fcKs[i])}</span></div>`).join('')}</div>
  <div class="grid2"><div class="card"><h2>${esc(t('fcTitle'))}</h2><p class="lead">${esc(t('fcLead',{a:monthName(FC.st),b:monthName(M-1),w:K4[0],n:K4[1]}))}</p>
    <div class="ctl" style="max-width:360px"><select id="fcSku" aria-label="${esc(t('calcProduct'))}"><option value="-1">${esc(t('fcAll'))}</option>${D.skus.map((s,i)=>`<option value="${i}">${esc(s[1])}</option>`).join('')}</select></div>
    <div class="fig" style="margin-top:12px"><svg id="fcSvg" role="img" aria-label="${esc(t('fcTitle'))}"></svg></div>
    <div class="legend">${L().fcLeg.map((l,i)=>`<span><i style="background:${['var(--ink)','var(--teal)','var(--blue)','color-mix(in srgb,var(--blue) 22%,transparent)'][i]}"></i>${esc(l)}</span>`).join('')}</div></div>
  <div class="card"><h2>${esc(t('fcHow'))}</h2><div class="method">${L().fcM.map(([h,p])=>`<div><b>${esc(h)}</b><br>${esc(p)}</div>`).join('')}</div></div></div>
  <div class="card mt"><h2>${esc(t('planTitle'))}</h2><p class="lead">${esc(t('planLead'))}</p>
    <div class="pctl"><label for="fcAdj" id="fcAdjL"></label><input type="range" id="fcAdj" min="-30" max="60" step="5"><label for="fcSafe" id="fcSafeL"></label><input type="range" id="fcSafe" min="0" max="50" step="5"><button class="btn alt sm" id="fcReset" type="button">${esc(t('resetAppr'))}</button></div>
    <div class="scroll"><table class="stack" id="fcTable"></table></div><p class="mut" style="font-size:13.5px;margin:12px 0 0">${esc(t('fcLimits',{e:nf(FC.rmse,1)}))}</p></div>`;
  $('#fcSku').value=fcSku;$('#fcAdj').value=fcAdj;$('#fcSafe').value=fcSafe;
  $('#fcSku').addEventListener('change',e=>{fcSku=+e.target.value;drawFc()});$('#fcAdj').addEventListener('input',e=>{fcAdj=+e.target.value;plan()});$('#fcSafe').addEventListener('input',e=>{fcSafe=+e.target.value;plan()});
  $('#fcReset').addEventListener('click',()=>{appr={};LS.set('sp_appr',appr);plan()});chart($('#fcSvg'),drawFc);plan()}
function drawFc(){const s=$('#fcSvg');if(!s||!FC)return;const W=s.clientWidth,H=s.clientHeight;if(!W)return;const k=fcSku,M=FC.M;let act,on,nx,band;
  if(k<0){act=Array(M).fill(0);on=Array(M).fill(null);nx=[0,0,0];FC.u.forEach((y,i)=>{y.forEach((val,j)=>act[j]+=val);FC.per[i].one.forEach((val,j)=>{if(j>0)on[j]=(on[j]||0)+val});[1,2,3].forEach(h=>nx[h-1]+=FC.per[i].next(h))});band=1.28*FC.rmse*Math.sqrt(FC.K)}
  else{act=FC.u[k];on=FC.per[k].one;nx=[1,2,3].map(h=>FC.per[k].next(h));band=1.28*FC.rmse}
  const N=M+3,pad={l:W<520?26:40,r:10,t:14,b:26},max=Math.max(...act,...nx.map(x=>x+band))*1.1||1,x=i=>pad.l+i*(W-pad.l-pad.r)/(N-1),y=val=>pad.t+(1-val/max)*(H-pad.t-pad.b);let h='';
  for(let i=0;i<=4;i++){const val=max*i/4;h+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${y(val)}" y2="${y(val)}" stroke="currentColor" opacity=".08"/><text x="${pad.l-6}" y="${y(val)+4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".55">${Math.round(val)}</text>`}
  h+=`<rect x="${x(M-.5)}" y="${pad.t}" width="${x(N-1)-x(M-.5)+pad.r}" height="${H-pad.t-pad.b}" fill="var(--blue)" opacity=".05"/>`;const bt=[act[M-1],...nx],bx=[M-1,M,M+1,M+2];
  h+=`<polygon points="${bx.map((i,j)=>`${x(i)},${y(bt[j]+(j?band:0))}`).join(' ')} ${bx.slice().reverse().map((i,j)=>`${x(i)},${y(Math.max(0,bt[3-j]-(3-j?band:0)))}`).join(' ')}" fill="var(--blue)" opacity=".16"/>`;
  h+=`<polyline points="${act.map((val,i)=>`${x(i)},${y(val)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/><polyline points="${on.map((val,i)=>i>=FC.st&&val!=null?`${x(i)},${y(val)}`:'').filter(Boolean).join(' ')}" fill="none" stroke="var(--teal)" stroke-width="2" stroke-dasharray="5 4"/><polyline points="${bx.map((i,j)=>`${x(i)},${y(bt[j])}`).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.5"/>`;
  bx.slice(1).forEach((i,j)=>h+=`<circle cx="${x(i)}" cy="${y(nx[j])}" r="3.5" fill="var(--blue)"><title>${esc(fcLabels[i])}: ${nf(nx[j],1)}</title></circle>`);
  fcLabels.forEach((l,i)=>{if(W>=560||i%2===0)h+=`<text x="${x(i)}" y="${H-7}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".65">${esc(l)}</text>`});
  if(W>=420)h+=`<text x="${x(M+1)}" y="${pad.t+12}" text-anchor="middle" font-size="11" fill="var(--blue)">${esc(t('fcForecast'))}</text>`;s.innerHTML=h}
function plan(){const adj=fcAdj/100,safe=fcSafe/100;$('#fcAdjL').textContent=t('promo',{v:(adj>0?'+':'')+Math.round(adj*100)+'%'});$('#fcSafeL').textContent=t('safety',{v:Math.round(safe*100)+'%'});
  const rows=D.skus.map((s,k)=>{const f=FC.per[k].next(1)*(1+adj),share=FC.all[k]?FC.mbo[k]/FC.all[k]:0,rec=Math.max(0,Math.round(f*share*(1+safe))),stor=rec*s[4]*0.85*30*0.5;return{k,s,f,share,rec,stor}}).sort((a,b)=>b.rec-a.rec);
  const tot=rows.reduce((a,r)=>a+r.rec,0),ts=rows.reduce((a,r)=>a+r.stor,0),ap=rows.filter(r=>appr[r.s[0]]!=null).length,PL=L().plan;
  $('#fcTable').innerHTML=`<thead><tr><th>${esc(PL.product)}</th><th class="n">${esc(PL.fc)}</th><th class="n">${esc(PL.share)}</th><th class="n">${esc(PL.rec)}</th><th class="n">${esc(PL.stor)}</th><th>${esc(PL.dec)}</th></tr></thead><tbody>`+
    rows.map(r=>{const a=appr[r.s[0]];return `<tr><td><b>${esc(r.s[1])}</b><br><span class="mut" style="font-size:12px">${esc(r.s[0])} · ${r.s[4]} L</span></td><td class="n num">${nf(r.f,1)}</td><td class="n num">${p1(r.share*100)}</td><td class="n num"><b>${r.rec}</b></td><td class="n num">${esc(kzt(r.stor))}</td>
    <td>${ROLE!=='manager'?(a!=null?`<span class="badge b-ok">${esc(t('plan.approved',{n:a}))}</span>`:'<span class="mut">—</span>'):a!=null?`<span class="badge b-ok">${esc(t('plan.approved',{n:a}))}</span> <button class="btn alt sm" data-undo="${esc(r.s[0])}" type="button">${esc(PL.undo)}</button>`:`<input class="inp num" type="number" min="0" value="${r.rec}" data-q="${esc(r.s[0])}" aria-label="${esc(PL.rec)}: ${esc(r.s[1])}" style="width:76px"> <button class="btn sm" data-ok="${esc(r.s[0])}" type="button">${esc(PL.approve)}</button>`}</td></tr>`}).join('')+
    `<tr><td><b>${esc(PL.total)}</b></td><td></td><td></td><td class="n num"><b>${nf(tot)}</b></td><td class="n num"><b>${esc(kzt(ts))}</b></td><td class="mut">${esc(t('plan.apprCount',{a:ap,b:rows.length}))}</td></tr></tbody>`}
document.addEventListener('click',e=>{const ok=e.target.closest('#fcTable [data-ok]'),un=e.target.closest('#fcTable [data-undo]');
  if(ok){const sku=ok.dataset.ok,inp=$$('#fcTable input[data-q]').find(i=>i.dataset.q===sku);appr[sku]=Math.max(0,Math.round(+inp.value||0));LS.set('sp_appr',appr);plan()}
  if(un){delete appr[un.dataset.undo];LS.set('sp_appr',appr);plan()}});

// ---------- IMPORT ----------
let xlsxP=null,lastImport=null;
function loadXLSX(){if(xlsxP)return xlsxP;xlsxP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=res;s.onerror=()=>{xlsxP=null;rej()};document.body.appendChild(s)});return xlsxP}
function classify(group,type){const tt=(type||'').toLowerCase(),g=(group||'').toLowerCase();
  if(g==='продажи'||/сумм[аы] реализации|баллы за скидки|программы партн/.test(tt))return 'Revenue';if(/вознагражд/.test(tt))return 'Commission';if(/продвижен|клик|трафарет|бренд|реклам/.test(tt))return 'Advertising';if(/подписк|аналитика|premium/.test(tt))return 'Subscriptions';if(/эквайринг/.test(tt))return 'Payment fees';
  if(/компенсац|потеря|по вине|пересч[её]т|бонус/.test(tt)||g.includes('компенсац'))return 'Bonuses';if(/индекс|нерекомендован|штраф/.test(tt))return 'Fines';if(/обратная|возврат|утилизац|вывоз|брак/.test(tt))return 'Returns';if(/размещени|хранени|кросс-докинг|при[её]мк|складск/.test(tt))return 'MP storage';return 'Logistics'}
function renderImport(){const v=$('#impHost')||$('#v-import');
  v.innerHTML=`<h1 class="head1">${esc(t('impTitle'))}</h1><p class="lead" style="margin-top:6px">${esc(t('impLead'))}</p><div class="drop" id="drop"><p style="margin:0 0 12px">${esc(t('drop'))}</p><label class="btn" for="file" style="display:inline-flex;align-items:center">${esc(t('choose'))}</label><input type="file" id="file" accept=".xlsx,.xls,.csv" hidden><button class="btn alt" id="demo" type="button" style="margin-left:8px">${esc(t('demoFile'))}</button><p class="mut" id="upStatus" style="margin:12px 0 0;font-size:14px"></p></div><div id="upOut"></div>`;
  $('#file').addEventListener('change',e=>{const f=e.target.files[0];if(f)f.arrayBuffer().then(b=>handleFile(b,f.name))});
  const dr=$('#drop');dr.addEventListener('dragover',e=>{e.preventDefault();dr.classList.add('over')});dr.addEventListener('dragleave',()=>dr.classList.remove('over'));dr.addEventListener('drop',e=>{e.preventDefault();dr.classList.remove('over');const f=e.dataTransfer.files[0];if(f)f.arrayBuffer().then(b=>handleFile(b,f.name))});
  $('#demo').addEventListener('click',()=>{$('#upStatus').textContent=t('imp.loading');fetch('demo_ozon.csv').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>handleFile(b,t('imp.demoName'),true)).catch(()=>{$('#upStatus').textContent=t('imp.notFound')})});
  loadXLSX().catch(()=>{});if(lastImport)showImport(lastImport)}
async function handleFile(buf,name,csv){const st=$('#upStatus');st.textContent=t('imp.reading',{f:name});try{await loadXLSX()}catch(e){st.textContent=t('imp.libErr');return}
  let rows;try{const isCsv=csv||/\.csv$/i.test(name);const wb=isCsv?XLSX.read(new TextDecoder('utf-8').decode(buf).replace(/^﻿/,''),{type:'string'}):XLSX.read(buf,{type:'array'});rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''})}catch(e){st.textContent=t('imp.notExcel');return}
  const hi=rows.findIndex(r=>r.some(c=>String(c).trim()==='Тип начисления'));if(hi<0){st.textContent=t('imp.noType');return}
  const H=rows[hi].map(c=>String(c).trim()),col=p=>H.findIndex(h=>h.startsWith(p)),cT=col('Тип начисления'),cG=col('Группа услуг'),cA=col('Сумма итого'),cArt=col('Артикул'),cN=col('Название товара');if(cA<0){st.textContent=t('imp.noSum');return}
  const types=new Map(),arts=new Map(),grp=Object.fromEntries(D.groups.map(g=>[g,0]));let n=0;
  for(const r of rows.slice(hi+1)){const amt=+String(r[cA]).replace(',','.');if(!isFinite(amt)||r[cT]==='')continue;n++;const g=classify(r[cG],r[cT]);grp[g]+=amt;const tk=String(r[cT]);const ty=types.get(tk)||{g,c:0,s:0};ty.c++;ty.s+=amt;types.set(tk,ty);
    const ak=String(r[cArt]||'').trim();const A=arts.get(ak)||{name:String(r[cN]||''),rev:0,ded:0,units:0};if(g==='Revenue'){A.rev+=amt;if(/сумм[аы] реализации/i.test(tk))A.units+=amt>0?1:-1}else A.ded+=amt;arts.set(ak,A)}
  lastImport={n,types,arts,grp};showImport(lastImport)}
function showImport({n,types,arts,grp}){const I=k=>t('imp.'+k),rev=grp.Revenue,pay=Object.values(grp).reduce((a,b)=>a+b,0);$('#upStatus').textContent=t('imp.done',{n:nf(n),t:types.size,a:arts.size});
  const gr=Object.entries(grp).filter(([g,val])=>g!=='Revenue'&&val!==0).sort((a,b)=>a[1]-b[1]),AR=[...arts.entries()].sort((a,b)=>b[1].rev-a[1].rev);
  const wf=(l,val,c)=>`<div class="r"><span>${esc(l)}</span><div class="t"><div style="width:${Math.min(100,Math.abs(val))}%;background:${c}"></div></div><span class="num">${val<0?'+':'−'}${p1(Math.abs(val))}</span></div>`;
  $('#upOut').innerHTML=`<div class="ukp"><div><span>${esc(I('price'))}</span><b class="num">${nf(rev)}</b></div><div><span>${esc(I('kept'))}</span><b class="num">${nf(rev-pay)}</b><span>${p1(pct(rev-pay,rev))} ${esc(I('ofPrice'))}</span></div><div><span>${esc(I('paid'))}</span><b class="num">${nf(pay)}</b><span>${p1(pct(pay,rev))} ${esc(I('ofPrice'))}</span></div><div><span>${esc(I('types'))}</span><b class="num">${types.size}</b><span>${esc(t('imp.groups',{n:gr.length}))}</span></div></div>
  <div class="grid2"><div class="card"><h3 style="margin-bottom:12px">${esc(I('byGroup'))}</h3><div class="wf">${gr.map(([g,val])=>wf(t('g.'+g),pct(-val,rev),GC[g]||'#a3acb9')).join('')}</div></div>
  <div class="card"><h3 style="margin-bottom:12px">${esc(I('allTypes'))}</h3><div class="scroll" style="max-height:420px;overflow-y:auto"><table><thead><tr><th>${esc(I('type'))}</th><th>${esc(I('group'))}</th><th class="n">${esc(I('rows'))}</th><th class="n">${esc(I('sum'))}</th></tr></thead><tbody>${[...types.entries()].sort((a,b)=>a[1].s-b[1].s).map(([ty,o])=>`<tr><td>${esc(ty)}</td><td>${esc(t('g.'+o.g))}</td><td class="n num">${nf(o.c)}</td><td class="n num ${o.s<0?'neg':''}">${nf(o.s)}</td></tr>`).join('')}</tbody></table></div></div></div>
  <div class="card mt"><h3 style="margin-bottom:12px">${esc(I('byArt'))}</h3><div class="scroll"><table class="stack"><thead><tr><th>${esc(I('art'))}</th><th class="n">${esc(I('units'))}</th><th class="n">${esc(I('price'))}</th><th class="n">${esc(I('ded'))}</th><th class="n">${esc(I('payout'))}</th><th class="n">${esc(I('payoutPct'))}</th></tr></thead><tbody>${AR.map(([k,o])=>`<tr><td><b>${esc(k||I('storeLevel'))}</b><br><span class="mut" style="font-size:12px">${esc(o.name)}</span></td><td class="n num">${nf(o.units)}</td><td class="n num">${nf(o.rev)}</td><td class="n num neg">${nf(o.ded)}</td><td class="n num">${nf(o.rev+o.ded)}</td><td class="n num">${o.rev?p1(pct(o.rev+o.ded,o.rev)):'—'}</td></tr>`).join('')}</tbody></table></div></div>`}

// ---------- SQL ----------
function renderSql(){const c=D.counts,Q=L().sqlQ;
  $('#v-sql').innerHTML=`<h1 class="head1">${esc(t('sqlTitle'))}</h1><p class="lead" style="margin-top:6px">${esc(t('sqlLead',{t:nf(c.transactions),o:nf(c.orders),r:nf(c.returns),a:nf(c.ad_campaigns),n:Object.keys(c).length}))}</p>`+
  D.sql.map((q,i)=>`<details class="q"${i<2?' open':''}><summary><span class="id">${esc(q.id)}</span><b>${esc(Q?Q[i]:q.q)}</b></summary><div class="body"><p class="ans"><b>${esc(t('answer'))}:</b> ${esc(q.ans[lang]||q.ans.en)}</p><button class="btn alt sm copy" type="button" data-copy="${i}">${esc(t('copySql'))}</button><pre><code>${esc(q.sql)}</code></pre>
  <div class="scroll"><table><thead><tr>${q.cols.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${q.rows.map(r=>`<tr>${r.map(val=>`<td class="${typeof val==='number'?'n num':''}">${esc(typeof val==='number'?(Number.isInteger(val)?nf(val):nf(val,1)):(val==='KASPI'?'Delivery':val))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${q.total>q.rows.length?`<p class="mut" style="font-size:13px;margin:8px 0 0">${esc(t('showing',{a:q.rows.length,b:q.total}))}</p>`:''}</div></details>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;navigator.clipboard.writeText(D.sql[+b.dataset.copy].sql).then(()=>{b.textContent=t('copied')},()=>{b.textContent=t('copyFail')})});

// ---------- SYSTEM ----------
function renderSystem(){const A=L().arch,R=L().r;
  const T=[['marketplaces','marketplace_id','name, acquiring_rate, subscription'],['fulfillment_schemes','scheme_id','marketplace_id →, code, stock_location, delivery_by'],['categories','category_id','name'],['commission_rates','rate_id','scheme_id →, category_id →, rate, valid_from, valid_to'],['products','sku','category_id →, cost_price, list_price, weight, volume'],['fee_types','fee_type_id','code, name, fee_group, payer_side, sign'],['orders','order_id','marketplace_id →, scheme_id →, sku →, order_date, price, status, city'],['transactions','transaction_id','order_id →, scheme_id →, sku →, fee_type_id →, txn_date, amount'],['returns','return_id','order_id →, return_date, reason, restockable'],['ad_campaigns','campaign_id','marketplace_id →, sku →, ad_type, spend, clicks, orders'],['stock','period + scheme_id + sku','qty_on_hand'],['stores','store_id','name, tax_regime, tax_rate, currency'],['users','user_id','email, password_hash, full_name'],['store_members','member_id','store_id →, user_id →, role, status'],['marketplace_connections','connection_id','store_id →, marketplace_id →, api_key_encrypted, status, last_sync_at'],['tasks','task_id','store_id →, assigned_to →, created_by →, title, due_date, status']];
  $('#v-system').innerHTML=`<div class="card"><h2>${esc(t('sysTitle'))}</h2><p class="lead">${esc(t('sysLead'))}</p><div class="fig" style="min-height:420px"><svg id="archSvg" role="img" aria-label="${esc(t('sysTitle'))}"></svg></div></div>
  <div class="grid2 mt"><div class="card"><h3 style="margin-bottom:10px">${esc(t('isTitle'))}</h3><table class="ist"><tbody>${L().is.map(([a,b],i)=>`<tr><td class="${i===4?'mut':''}">${esc(a)}</td><td class="${i===4?'mut':''}">${esc(b)}</td></tr>`).join('')}</tbody></table></div>
  <div class="card"><h3 style="margin-bottom:10px">${esc(t('ratesTitle'))}</h3><div class="scroll" style="max-height:330px;overflow-y:auto"><table><thead><tr><th>${esc(R.mp)}</th><th>${esc(R.scheme)}</th><th>${esc(R.cat)}</th><th class="n">${esc(R.rate)}</th></tr></thead><tbody>${D.rates.map(r=>`<tr><td>${esc(mpName(r[0]))}</td><td>${esc(scLabel(r[1]))}</td><td>${esc(catName(D.cats.indexOf(r[2])+1))}</td><td class="n num">${nf(r[3],1)}%</td></tr>`).join('')}</tbody></table></div></div></div>
  <div class="card mt"><h3 style="margin-bottom:4px">${esc(t('dbTitle'))}</h3><p class="lead">${esc(t('dbLead'))}</p><div class="erd">${T.map(([n,pk,f])=>`<div><b>${n}<span class="num mut" style="font-size:13px;font-weight:400">${nf(D.counts[n])}</span></b><code>PK ${esc(pk)}</code><br><span class="mut">${esc(f)}</span></div>`).join('')}</div></div>`;
  chart($('#archSvg'),()=>{const s=$('#archSvg'),W=s.clientWidth;if(!W)return;const nr=W<640;
    const box=(x,y,w,h,tt,sub,fill,ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="var(--line)"/><text x="${x+w/2}" y="${y+h/2-(sub?4:-5)}" text-anchor="middle" font-size="${nr?11.5:14}" font-weight="600" fill="${ink||'currentColor'}">${esc(tt)}</text>${sub?`<text x="${x+w/2}" y="${y+h/2+14}" text-anchor="middle" font-size="${nr?10:12}" fill="${ink||'currentColor'}" opacity=".75">${esc(sub)}</text>`:''}`;
    const ln=(x1,y1,x2,y2,ar,da)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" opacity=".45" stroke-width="1.6" ${ar?'marker-end="url(#ah)"':''} ${da?'stroke-dasharray="4 4"':''}/>`;
    const c=(W-32)/4,g=12,bh=nr?60:64,r1=10,r2=r1+bh+46,r3=r2+bh+46,r4=r3+bh+56;let h=`<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="currentColor" opacity=".5"/></marker></defs>`;
    h+=box(16,r1,c*2-g,bh,A.seller,A.sellerS,'var(--soft)')+box(16+c*2,r1,c*2-g,bh,A.mgr,A.mgrS,'var(--soft)')+box(16,r2,W-32-g,bh,A.app,nr?'':A.appS,'#2563eb','#fff')+box(16,r3,c*2-g,bh,A.api,A.apiS,'var(--soft)')+box(16+c*2,r3,c*2-g,bh,A.db,A.dbS,'var(--soft)');
    h+=box(16,r4,c-g,bh,'Ozon',A.ozonS,'var(--soft)')+box(16+c,r4,c-g,bh,'Wildberries',A.wbS,'var(--soft)')+box(16+c*2,r4,c-g,bh,'Kaspi',A.kaspiS,'var(--soft)')+box(16+c*3,r4,c-g,bh,A.host,A.hostS,'var(--soft)');
    h+=ln(16+c-g/2,r1+bh,16+c-g/2,r2-3,1)+ln(16+c*3-g/2,r1+bh,16+c*3-g/2,r2-3,1)+ln(16+c-g/2,r2+bh,16+c-g/2,r3-3,1)+ln(16+c*2-g,r3+bh/2,16+c*2+1,r3+bh/2,1);
    const bus=r4-24;for(let i=0;i<3;i++){const bx=16+c*i+(c-g)/2;h+=ln(bx,r4,bx,bus)}h+=ln(16+(c-g)/2,bus,16+c*2+(c-g)/2,bus)+ln(16+c-g/2,bus,16+c-g/2,r3+bh+3,1);
    if(!nr)h+=`<text x="${16+c*2+(c-g)/2+8}" y="${bus+4}" font-size="11" fill="currentColor" opacity=".6">${esc(A.sync)}</text>`;h+=ln(16+c*3+(c-g)/2,r4,16+c*3+(c-g)/2,r3+bh+3,0,1);s.innerHTML=h})}

// ---------- ACCESS ----------
function renderAccess(){const C=L().conn,TM=L().team,RL=L().roles;
  const card=(mp,steps,fields)=>`<div class="card" style="border-top:4px solid ${MPC[mp]}"><div style="display:flex;align-items:center;gap:8px"><i class="dot" style="background:${MPC[mp]}"></i><h3>${esc(mpName(mp))}</h3></div>
    ${isOn(mp)?`<p class="ok" style="margin:10px 0 2px"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M5.5 10l3 3 6-6" stroke="#fff" stroke-width="2.2" fill="none"/></svg>${esc(C.status)}</p><p class="mut" style="font-size:13px;margin:0">${esc(C.sync)}</p>`:`<p class="mut" style="margin:10px 0 2px;font-weight:600;display:flex;align-items:center;gap:4px">${LOCK}${esc(t('conn2.notConn'))}</p>`}
    <button class="btn ${isOn(mp)?'alt ':''}sm" type="button" data-conn="${mp}" style="margin-top:10px">${esc(t(isOn(mp)?'conn2.disconnect':'conn2.connect'))}</button>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">${esc(C.how)}</summary><ol>${steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${fields.map(f=>`<label>${esc(f)}<input disabled value="••••••••••" aria-label="${esc(f)}"></label>`).join('')}<button class="btn sm" type="button" disabled style="margin-top:10px;opacity:.6">${esc(C.save)}</button></details></div>`;
  const members=[{e:'demo@sellerprofit.kz',r:'owner',s:'active',you:1},...team];
  const PM=[[1,1,1,1],[0,1,1,0],[1,0,1,0],[0,0,1,0]],perm=[[1,1,1,1],[1,1,0,0],[1,1,0,0],[1,0,0,0],[1,0,0,0]];
  $('#v-access').innerHTML=`<h1 class="head1">${esc(t('accTitle'))}</h1><p class="lead" style="margin-top:6px">${esc(t('accLead'))}</p>
  <div class="steps3">${L().start.map(([h,p])=>`<div><b>${esc(h)}</b><p class="mut" style="margin:4px 0 0;font-size:14.5px">${esc(p)}</p></div>`).join('')}</div>
  <h2 style="margin:28px 0 6px">${esc(C.title)}</h2><p class="lead">${esc(C.reads)}</p>
  <div class="conn">${card(1,L().ozSteps,[C.client,C.key])}${card(2,L().wbSteps,[C.token])}${card(3,L().kaSteps,[C.token,C.merchant])}</div>
  <p class="plain" style="margin-top:14px">${esc(C.demoNote)}</p>
  <div class="card mt"><h2>${esc(TM.title)}</h2><p class="lead">${esc(TM.lead)}</p>
    <form class="inv" id="invF" novalidate><div><label for="invE" style="font-weight:600;font-size:14px">${esc(TM.email)}</label><input id="invE" type="email" placeholder="name@gmail.com"></div><div><label for="invR" style="font-weight:600;font-size:14px">${esc(TM.role)}</label><select id="invR">${['manager','analyst','accountant'].map(r=>`<option value="${r}">${esc(RL[r])}</option>`).join('')}</select></div><button class="btn" type="submit">${esc(TM.invite)}</button></form>
    <p class="mut" id="invMsg" style="font-size:13.5px;min-height:1.2em;margin:0 0 8px"></p>
    <table><tbody>${members.map((m,i)=>`<tr><td><span class="ava" style="display:inline-grid;width:28px;height:28px;font-size:12px;vertical-align:middle;margin-right:8px">${esc(m.e.slice(0,2).toUpperCase())}</span>${esc(m.e)}${m.you?` <span class="mut">(${esc(TM.you)})</span>`:''}</td><td>${esc(RL[m.r])}</td><td><span class="badge ${m.s==='active'?'b-ok':'b-warn'}">${esc(m.s==='active'?TM.active:TM.pending)}</span></td><td class="n">${m.you?'':`<button class="btn alt sm" type="button" data-rm="${i-1}">${esc(TM.remove)}</button>`}</td></tr>`).join('')}</tbody></table></div>
  <div class="grid2 mt"><div class="card"><h3 style="margin-bottom:10px">${esc(L().perms.title)}</h3><div class="scroll"><table class="perm"><thead><tr><th></th>${['owner','manager','analyst','accountant'].map(r=>`<th class="c">${esc(RL[r])}</th>`).join('')}</tr></thead><tbody>${L().perms.rows.map((r,i)=>`<tr><td>${esc(r)}</td>${perm[i].map(v=>`<td class="c ${v?'pos':'mut'}">${v?'✓':'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h3 style="margin-bottom:6px">${esc(L().sec.title)}</h3><ul style="margin:0;padding-left:20px;font-size:14.5px">${L().sec.items.map(s=>`<li style="margin:5px 0">${esc(s)}</li>`).join('')}</ul></div></div>`;
  $('#invF').addEventListener('submit',e=>{e.preventDefault();const em=$('#invE').value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){$('#invMsg').textContent=TM.bad;return}team.push({e:em,r:$('#invR').value,s:'pending'});LS.set('sp_team',team);renderAccess();$('#invMsg').textContent=TM.invited})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-conn]');if(!b)return;const mp=+b.dataset.conn;if(CONN.has(mp)){if(CONN.size>1)CONN.delete(mp)}else CONN.add(mp);LS.set('sp_conn_'+STORE,[...CONN]);FC=null;applyStatic();renderTeam()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;team.splice(+b.dataset.rm,1);LS.set('sp_team',team);renderAccess()});

// ---------- STOCK ----------
let stkMp=LS.get('sp_stkmp',0);
document.addEventListener('click',e=>{const b=e.target.closest('[data-stkmp]');if(!b)return;stkMp=+b.dataset.stkmp;LS.set('sp_stkmp',stkMp);renderStock()});
function renderStock(){const end=D.nd-1,W={a:end-29,b:end},sales=new Map(),O=D.od;
  for(let i=0;i<O.d.length;i++){if(O.st[i]===2||O.d[i]<W.a)continue;const key=O.sc[i]*1000+O.k[i];sales.set(key,(sales.get(key)||0)+1)}
  const rows=D.stock_now.filter(([sc])=>isOn(SCMP[sc])&&(!stkMp||SCMP[sc]===stkMp)).map(([sc,k,q])=>{const r=(sales.get(sc*1000+k)||0)/30,days=r?q/r:Infinity,s_=D.skus[k],mpw=sc===1||sc===4;
    const stor=mpw?q*s_[4]*(sc===1?.7:1)*30*.5:q*s_[4]*.7*30*.5;const st=days<7?'out':days<14?'low':days>90?'over':'ok';return{sc,k,q,r,days,st,val:q*costOf(k),stor,reo:Math.max(0,Math.ceil(r*30-q)),mpw}}).filter(x=>!catF||D.skus[x.k][2]===catF).sort((a,b)=>a.days-b.days);
  const tot=rows.reduce((a,r)=>a+r.q,0),val=rows.reduce((a,r)=>a+r.val,0),out=rows.filter(r=>r.st==='out').length,over=rows.filter(r=>r.st==='over').length;
  const whName=sc=>{const s_=D.schemes.find(z=>z[0]===sc),mp=s_[1];return sc===1||sc===4?t('stock.mpwh',{mp:mpName(mp)}):t('stock.ownwh',{s:scName(s_)})};
  const badge={out:'b-bad',low:'b-warn',ok:'b-ok',over:'b-blue'};const mpOrder=[1,2,3].filter(m=>isOn(m));
  $('#v-stock').innerHTML=`<h1 class="head1">${esc(t('stock.title'))}</h1><p class="lead" style="margin-top:6px">${esc(t('stock.lead'))}</p>
  <div class="kpis">${kpi(t('stock.k.units'),nf(tot),'')}${kpi(t('stock.k.value'),money(val),'')}${kpi(t('stock.k.out'),nf(out),'',out?'bad':'')}${kpi(t('stock.k.over'),nf(over),'')}</div><div class="chips" role="group">${[0,...mpOrder].map(m=>`<button type="button" class="chip2" data-stkmp="${m}" aria-pressed="${stkMp===m}">${m?`<i class="dot" style="background:${MPC[m]}"></i> `+esc(mpName(m)):esc(t('stk2.all'))}</button>`).join('')}</div>${chips()}
  ${mpOrder.map(mp=>{const R=rows.filter(r=>SCMP[r.sc]===mp);if(!R.length)return stkMp?`<div class="card"><p class="mut">${esc(t('stk2.none'))}</p></div>`:'';const u=R.reduce((s,r)=>s+r.q,0),v=R.reduce((s,r)=>s+r.val,0),lw=R.filter(r=>r.st==='out'||r.st==='low').length;return `<div class="card"><div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:0 0 12px"><h2 style="margin:0"><i class="dot" style="background:${MPC[mp]}"></i> ${esc(mpName(mp))}</h2><span class="mut">${esc(t('stk2.sum',{u:nf(u),v:money(v)}))}</span>${lw?`<span class="badge b-warn">${esc(t('stk2.low',{n:lw}))}</span>`:''}</div><div class="scroll"><table class="stack"><thead><tr><th>${esc(t('p.product'))}</th><th>${esc(t('stock.wh'))}</th><th class="n">${esc(t('stock.qty'))}</th><th class="n">${esc(t('stock.rate'))}</th><th>${esc(t('stock.days'))}</th><th class="n">${esc(t('stock.value'))}</th><th class="n">${esc(t('plan.stor'))}</th><th class="n">${esc(t('stock.reorder'))}</th></tr></thead><tbody>
  ${R.map(r=>{const pctD=isFinite(r.days)?Math.min(100,r.days/90*100):100;return `<tr><td><b>${esc(D.skus[r.k][1])}</b><br><span class="mut" style="font-size:12px">${esc(D.skus[r.k][0])} · ${esc(t('size.cls.'+sizeCls(r.k)))}</span></td><td><i class="dot" style="background:${MPC[SCMP[r.sc]]}"></i> ${esc(whName(r.sc))}</td><td class="n num"><b>${r.q}</b></td><td class="n num">${r.r?nf(r.r,2):'—'}</td>
    <td><div class="dz"><div style="width:${pctD}%;background:${r.st==='out'?'var(--neg)':r.st==='low'?'var(--warn)':r.st==='over'?'var(--blue)':'var(--pos)'}"></div></div><span class="num" style="font-size:13px">${isFinite(r.days)?esc(t('stock.daysN',{n:nf(r.days)})):esc(t('stock.never'))}</span> <span class="badge ${badge[r.st]}">${esc(t('stock.st.'+r.st))}</span></td>
    <td class="n num">${esc(money(r.val))}</td><td class="n num">${esc(kzt(r.stor))}</td><td class="n num">${r.reo?'<b>+'+r.reo+'</b>':'—'}</td></tr>`}).join('')}</tbody></table></div></div>`}).join('')}
  <div class="card"><p class="mut" style="font-size:13px;margin:12px 0 0">${esc(t('stock.note'))}</p></div>`}

// ---------- PAYOUTS ----------
const dateAdd=(iso,n)=>{const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dow=iso=>(new Date(iso+'T00:00:00Z').getUTCDay()+6)%7;
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function payouts(){const T=D.tx,ev=new Map();
  for(let i=0;i<T.d.length;i++){const mp=T.mp[i];if(!CONN.has(mp))continue;const f=T.f[i];if(D.fees[f-1][3]!=='marketplace')continue;const iso=DAY[T.d[i]];let pd,a_,b_;
    if(mp===3){pd=iso;a_=b_=iso}else if(mp===1){const y=+iso.slice(0,4),m=+iso.slice(5,7),d=+iso.slice(8);if(d<=15){pd=iso.slice(0,8)+'20';a_=iso.slice(0,8)+'01';b_=iso.slice(0,8)+'15'}else{const ny=m===12?y+1:y,nm=m===12?1:m+1;pd=ny+'-'+String(nm).padStart(2,'0')+'-05';a_=iso.slice(0,8)+'16';b_=dateAdd(ny+'-'+String(nm).padStart(2,'0')+'-01',-1)}}
    else{const ws=dateAdd(iso,-dow(iso)),we=dateAdd(ws,6);pd=dateAdd(we,3);a_=ws;b_=we}
    const key=mp+'|'+pd;const e=ev.get(key)||{mp,date:pd,a:0,from:a_,to:b_};e.a+=T.a[i];if(a_<e.from)e.from=a_;if(b_>e.to)e.to=b_;ev.set(key,e)}
  return [...ev.values()].sort((x,y)=>x.date<y.date?-1:1)}
let payM=null;
function renderPay(){const E=payouts(),today=todayISO(),months=[...new Set(E.map(e=>e.date.slice(0,7)))].sort();if(!months.length){$('#v-pay').innerHTML='<p class="mut">—</p>';return}
  if(!payM||!months.includes(payM))payM=months.includes(today.slice(0,7))?today.slice(0,7):months[months.length-1];
  const [Y,Mo]=payM.split('-').map(Number),first=payM+'-01',nd=new Date(Date.UTC(Y,Mo,0)).getUTCDate(),off=dow(first),ME=E.filter(e=>e.date.startsWith(payM));
  const fd=iso=>{const [y,m,d]=iso.split('-');return +d+' '+L().months[m-1]};
  let cells='';for(let i=0;i<off;i++)cells+='<div class="cd empty"></div>';
  for(let d=1;d<=nd;d++){const iso=payM+'-'+String(d).padStart(2,'0'),es=ME.filter(e=>e.date===iso);
    cells+=`<div class="cd${iso===today?' today':''}${iso<today?' past':''}"><span class="dn">${d}</span>${es.map(e=>`<span class="pchip" style="background:${MPHEX[e.mp]}1f;color:${MPHEX[e.mp]};border-left:3px solid ${MPHEX[e.mp]}" title="${esc(mpName(e.mp))} ${esc(e.mp===3?t('pay.forDay',{a:fd(e.from)}):t('pay.forWeek',{a:fd(e.from),b:fd(e.to)}))}"><b class="num">${esc(money(e.a))}</b><span>${esc(mpName(e.mp))}</span></span>`).join('')}</div>`}
  const tot=[1,2,3].filter(isOn).map(mp=>[mp,ME.filter(e=>e.mp===mp).reduce((a,e)=>a+e.a,0)]);
  const up=E.filter(e=>e.date>=today).slice(0,8),ix=months.indexOf(payM);
  const mLabel=m=>{const [y,mm]=m.split('-');return L().months[mm-1]+' '+y};
  $('#v-pay').innerHTML=`<h1 class="head1">${esc(t('pay.title'))}</h1><p class="lead" style="margin-top:6px">${esc(t('pay4.lead'))}</p>
  <div class="kpis">${tot.map(([mp,a])=>kpi(mpName(mp),money(a),t('pay.totalMonth'))).join('')}${kpi(t('pay.totalMonth'),money(tot.reduce((a,x)=>a+x[1],0)),mLabel(payM),'hl')}</div>
  <div class="grid2" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)"><div class="card"><div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><button class="btn alt sm" type="button" data-pm="${ix-1}" ${ix<=0?'disabled':''} aria-label="prev">←</button><h2 style="margin:0;flex:1;text-align:center">${esc(mLabel(payM))}</h2><button class="btn alt sm" type="button" data-pm="${ix+1}" ${ix>=months.length-1?'disabled':''} aria-label="next">→</button></div>
    <div class="cal">${L().pay.dow.map(d=>`<div class="dh">${esc(d)}</div>`).join('')}${cells}</div>
    <div class="legend">${[1,2,3].filter(isOn).map(i=>`<span><i style="background:${MPHEX[i]}"></i>${esc(mpName(i))}</span>`).join('')}<span><i style="background:transparent;border:2px solid var(--blue)"></i>${esc(t('pay.today'))}</span></div></div>
  <div class="card"><h2>${esc(t('pay.upcoming'))}</h2>${up.length?`<ul class="upl">${up.map(e=>`<li><i class="dot" style="background:${MPHEX[e.mp]}"></i><div><b>${esc(fd(e.date))} · ${esc(mpName(e.mp))}</b><br><span class="mut" style="font-size:12.5px">${esc(e.mp===3?t('pay.forDay',{a:fd(e.from)}):t('pay.forWeek',{a:fd(e.from),b:fd(e.to)}))}</span></div><b class="num ${e.a<0?'neg':''}">${esc(money(e.a))}</b><span class="badge b-warn">${esc(t('pay.expected'))}</span></li>`).join('')}</ul>`:`<p class="mut">${esc(t('pay.none'))}</p>`}
    <p class="mut" style="font-size:13px;margin:12px 0 0">${esc(t('pay.note'))}</p></div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(!b||b.disabled)return;const E=payouts(),months=[...new Set(E.map(x=>x.date.slice(0,7)))].sort();payM=months[+b.dataset.pm];renderPay()});

// ---------- EXCEL EXPORT ----------
async function exportXL(m){const msg=$('#xlMsg');const say=x=>{if(msg)msg.textContent=x};say(t('xl.busy'));
  let dl=null;try{dl=await claude.use('downloads')}catch(e){}
  if(!dl)dl={save:async({filename,data})=>{const u=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),l=document.createElement('a');l.href=u;l.download=filename;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}};
  try{await loadXLSX()}catch(e){say(t('imp.libErr'));return}
  const keep=P;let a=MON.indexOf(m),b=MON.lastIndexOf(m);P={a,b};
  try{const wb=XLSX.utils.book_new(),C=v=>Math.round(v/FX()),cur_=SYM(),sheet=(name,rows)=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=rows[0].map((_,i)=>({wch:i===0?42:16}));XLSX.utils.book_append_sheet(wb,ws,name.slice(0,31))};
    const M=agg(P,({mp})=>mp),T=one(P)||{rev:0,mpk:0,own:0,cogs:0,tax:0,net:0,m:0};
    const sumRows=[[t('nav.summary')+' · '+monthName(m)+' · '+cur_,...[1,2,3].filter(isOn).map(mpName),t('p.total')]];
    [['k.rev',o=>o.rev],['k.mp',o=>-o.mpk],['k.own',o=>-(o.own+o.cogs)],['k.tax',o=>-o.tax],['k.profit',o=>o.net]].forEach(([k,f])=>sumRows.push([t(k),...[1,2,3].filter(isOn).map(mp=>{const o=M.get(mp);return o?C(f(o)):0}),C(f(T))]));
    sumRows.push([t('k.margin'),...[1,2,3].filter(isOn).map(mp=>{const o=M.get(mp);return o?+o.m.toFixed(1):0}),+T.m.toFixed(1)]);sheet(t('nav.summary'),sumRows);
    for(const mp of [1,2,3].filter(isOn)){const {rows:st}=statement(mp),o=M.get(mp);const rr=[[t('st.line'),t('st.ops'),t('st.amount')+', '+cur_,t('st.share')]];
      st.forEach(r=>{if(r.kind==='total')rr.push(['= '+t('st.'+r.key),'',C(r.v),o?+pct(r.v,o.rev).toFixed(1):0]);else{rr.push([t('st.'+r.key),'',C(r.v),o?+pct(r.v,o.rev).toFixed(1):0]);r.items.forEach(x=>rr.push(['   '+lineName(x.code),x.n||'',C(x.v),o?+pct(x.v,o.rev).toFixed(1):0]))}});sheet(mpName(mp),rr)}
    const txr=[[t('tx.title')+' · '+monthName(m)+' · '+cur_,t('tx.base')+', '+cur_,t('tx.tax')+', '+cur_,t('tx.rate')]];[1,2,3].filter(isOn).forEach(mp=>{const o=M.get(mp);txr.push([mpName(mp),o?C(o.rev):0,o?C(o.tax):0,tax])});txr.push([t('p.total'),C(T.rev),C(T.tax),tax]);sheet(t('tx.title'),txr);
    const A=agg(P,({mp,k})=>k<0?null:mp*1000+k),pr=[['SKU',t('p.product'),t('p.cat'),'Marketplace',t('p.units'),t('p.rev')+', '+cur_,t('k.mp')+', '+cur_,t('k.own')+', '+cur_,t('k.tax')+', '+cur_,t('p.profit')+', '+cur_,t('p.margin')+', %']];
    for(const [key,o] of A){const mp=Math.floor(key/1000),k=key%1000;pr.push([D.skus[k][0],D.skus[k][1],catName(D.skus[k][2]),mpName(mp),o.units,C(o.rev),C(-o.mpk),C(-(o.own+o.cogs)),C(-o.tax),C(o.net),+o.m.toFixed(1)])}sheet(t('nav.products'),pr);
    const pm=D.months[m],pay=[[t('pay.title'),'Marketplace',t('st.amount')+', '+cur_,t('st.line')]];payouts().filter(e=>e.date.startsWith(pm)).forEach(e=>pay.push([e.date,mpName(e.mp),C(e.a),e.from+' – '+e.to]));sheet(t('nav3.pay'),pay);
    const sk=[['SKU',t('p.product'),t('stock.wh'),t('stock.qty'),t('stock.value')+', '+cur_]];D.stock_now.filter(([sc])=>isOn(SCMP[sc])).forEach(([sc,k,q])=>sk.push([D.skus[k][0],D.skus[k][1],scName(D.schemes.find(z=>z[0]===sc)),q,C(q*costOf(k))]));sheet(t('nav3.stock'),sk);
    const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});P=keep;
    await dl.save({filename:`SellerProfit_TechHome_${pm}.xlsx`,data:out});say(t('xl.saved'))}
  catch(e){P=keep;say(e&&e.code==='declined'?t('xl.declined'):e&&(e.code==='unavailable'||e.code==='host_unavailable'||e.code==='not_granted')?t('xl.na'):t('xl.err'))}}

// ---------- TASKS ----------
function tasks(){let T_=LS.get('sp_tasks_'+STORE,null);if(!T_){const S=L().seed,td=todayISO();T_=[{id:1,seed:0,title:S[0],who:'manager',due:dateAdd(td,3),st:'doing',by:'Timur A.'},{id:2,seed:1,title:S[1],who:'manager',due:dateAdd(td,5),st:'new',by:'Timur A.'},{id:3,seed:2,title:S[2],who:'accountant',due:dateAdd(td,-1),st:'new',by:'Timur A.'}];LS.set('sp_tasks_'+STORE,T_)}return T_}
function saveTasks(T_){LS.set('sp_tasks_'+STORE,T_);applyStatic()}
function inAllLangs(fn){const o={},keep=lang;try{for(const l of Object.keys(I18N)){lang=l;o[l]=fn()}}finally{lang=keep}return o}
function taskTitle(x){if(x.seed!=null&&L().seed&&L().seed[x.seed])return L().seed[x.seed];if(x.tt)return x.tt[lang]||x.tt.en||x.title;for(const l of Object.keys(I18N)){const i=(I18N[l].seed||[]).indexOf(x.title);if(i>=0&&L().seed&&L().seed[i])return L().seed[i]}return x.title}
function addTask(title,who,due){const T_=tasks();const tt=typeof title==='object'&&title?title:null;if(tt)title=tt[lang]||tt.en;T_.push({id:Date.now(),title,...(tt?{tt}:{}),who,due:due||dateAdd(todayISO(),3),st:'new',by:UNAME});saveTasks(T_)}
const fdate=iso=>{const [y,m,d]=iso.split('-');return +d+' '+L().months[m-1]};
function tcard(x,actions){const od=x.st!=='done'&&x.due<todayISO();return `<div class="tcard"><b>${esc(taskTitle(x))}</b><div class="tmeta"><span class="badge b-blue">${esc(t('rl.'+x.who))}</span><span class="${od?'neg':'mut'}">${esc(t('tk.due',{d:fdate(x.due)}))}${od?' · '+esc(t('tk.overdue')):''}</span><span class="mut">${esc(t('tk.by',{n:x.by||''}))}</span></div>${actions?`<div class="act">${actions}</div>`:''}</div>`}
function renderTasks(){const T_=tasks(),cols=['new','doing','done'];
  $('#v-tasks').innerHTML=`<h1 class="head1">${esc(t('tk.title'))}</h1><p class="lead" style="margin-top:6px">${esc(t('tk.lead'))}</p>
  <form class="card tkf" id="tkF" novalidate><h3>${esc(t('tk.new'))}</h3><div class="tkg"><div><label for="tkT">${esc(t('tk.fTitle'))}</label><input id="tkT" type="text" maxlength="160"></div><div><label for="tkW">${esc(t('tk.fWho'))}</label><select id="tkW"><option value="manager">${esc(t('rl.manager'))}</option><option value="accountant">${esc(t('rl.accountant'))}</option></select></div><div><label for="tkD">${esc(t('tk.fDue'))}</label><input id="tkD" type="date" value="${dateAdd(todayISO(),3)}"></div><button class="btn" type="submit">${esc(t('tk.create'))}</button></div><p class="mut" id="tkMsg" style="margin:8px 0 0;font-size:13.5px"></p></form>
  <div class="board">${cols.map(c=>`<div class="bcol"><h3>${esc(t('tk.cols.'+c))} <span class="mut">${T_.filter(x=>x.st===c).length}</span></h3>${T_.filter(x=>x.st===c).map(x=>tcard(x,`<button class="btn alt sm" type="button" data-tdel="${x.id}">${esc(t('tk.del'))}</button>`)).join('')||`<p class="mut">${esc(t('tk.none'))}</p>`}</div>`).join('')}</div>`;
  $('#tkF').addEventListener('submit',e=>{e.preventDefault();const ti=$('#tkT').value.trim();if(!ti){$('#tkMsg').textContent=t('tk.bad');return}addTask(ti,$('#tkW').value,$('#tkD').value);renderTasks();$('#tkMsg').textContent=t('tk.created',{r:t('rl.'+$('#tkW').value)})})}
function renderMyTasks(){const T_=tasks().filter(x=>x.who===ROLE),cols=['new','doing','done'];
  $('#v-tasks').innerHTML=`<h1 class="head1">${esc(t('tk.mineTitle'))}</h1><p class="lead" style="margin-top:6px">${esc(t('tk.mineLead'))}</p>
  <div class="board">${cols.map(c=>`<div class="bcol"><h3>${esc(t('tk.cols.'+c))} <span class="mut">${T_.filter(x=>x.st===c).length}</span></h3>${T_.filter(x=>x.st===c).map(x=>tcard(x,c==='new'?`<button class="btn sm" type="button" data-tst="${x.id}" data-to="doing">${esc(t('tk.take'))}</button>`:c==='doing'?`<button class="btn sm" type="button" data-tst="${x.id}" data-to="done">${esc(t('tk.finish'))}</button>`:`<button class="btn alt sm" type="button" data-tst="${x.id}" data-to="doing">${esc(t('tk.reopen'))}</button>`)).join('')||`<p class="mut">${esc(t('tk.none'))}</p>`}</div>`).join('')}</div>`}
document.addEventListener('click',e=>{const d=e.target.closest('[data-tdel]'),m=e.target.closest('[data-tst]'),k=e.target.closest('[data-mk]');
  if(d){saveTasks(tasks().filter(x=>x.id!==+d.dataset.tdel));renderTasks()}
  if(m){const T_=tasks(),x=T_.find(y=>y.id===+m.dataset.tst);if(x){x.st=m.dataset.to;saveTasks(T_);renderMyTasks()}}
  if(k){const aid=k.dataset.mk,tt=inAllLangs(()=>{const a=advice().find(z=>z.id===aid);return a?a.title:''});addTask(Object.values(tt).every(Boolean)?tt:(k.closest('article').querySelector('h3,h2,strong')||{}).textContent||aid,'manager');const sp=k.parentElement.querySelector('.tkmsg');k.disabled=true;if(sp)sp.textContent=t('tk.created',{r:t('rl.manager')})}});

// ---------- TAXES ----------
function renderTaxes(){const reg=LS.get('sp_reg_'+STORE,'simple'),M=agg(P,({d})=>MON[d]),MP=agg(P,({mp})=>mp),T=one(P)||{rev:0,tax:0};
  const ms=[...M.entries()].sort((a,b)=>a[0]-b[0]);
  $('#v-taxes').innerHTML=`<p class="mut" style="margin:0 0 6px;font-weight:600">${esc(perLabel())}</p><h1 class="head1">${esc(t('tx.title'))}</h1><p class="lead" style="margin-top:6px">${esc(t('tx.lead'))}</p>
  <div class="card"><div class="txc"><div><label for="txR">${esc(t('tx.regime'))}</label><select id="txR"><option value="simple">${esc(t('tx.reg.simple'))}</option><option value="custom">${esc(t('tx.reg.custom'))}</option></select></div><div><label for="txV">${esc(t('tx.rate'))}</label><input id="txV" type="number" min="0" max="30" step="0.5" value="${tax}"></div></div></div>
  <div class="kpis">${kpi(t('tx.base'),money(T.rev),'')}${kpi(t('tx.total'),money(T.tax),tax+'%','hl')}${[1,2,3].filter(isOn).map(mp=>{const o=MP.get(mp);return kpi(mpName(mp),money(o?o.tax:0),t('tx.tax'))}).join('')}</div>
  <div class="card"><h2>${esc(t('tx.byMonth'))}</h2><div class="scroll"><table class="stack"><thead><tr><th>${esc(t('tx.month'))}</th><th class="n">${esc(t('tx.base'))}</th>${[1,2,3].filter(isOn).map(mp=>`<th class="n">${esc(mpName(mp))}</th>`).join('')}<th class="n">${esc(t('tx.tax'))}</th></tr></thead><tbody>
  ${ms.map(([m,o])=>`<tr><td><b>${esc(monthName(m))}</b></td><td class="n num">${esc(money(o.rev))}</td>${[1,2,3].filter(isOn).map(mp=>{const x=agg({a:Math.max(P.a,MON.indexOf(m)),b:Math.min(P.b,MON.lastIndexOf(m)),mp},()=>0).get(0);return `<td class="n num">${esc(money(x?x.tax:0))}</td>`}).join('')}<td class="n num"><b>${esc(money(o.tax))}</b></td></tr>`).join('')}
  <tr class="catsub"><td>${esc(t('p.total'))}</td><td class="n num">${esc(money(T.rev))}</td>${[1,2,3].filter(isOn).map(mp=>{const o=MP.get(mp);return `<td class="n num">${esc(money(o?o.tax:0))}</td>`}).join('')}<td class="n num">${esc(money(T.tax))}</td></tr></tbody></table></div>
  <p class="mut" style="font-size:13px;margin:12px 0 0">${esc(t('tx.note'))}</p></div>`;
  $('#txR').value=reg;$('#txR').addEventListener('change',e=>{LS.set('sp_reg_'+STORE,e.target.value);if(e.target.value==='simple'){tax=4;LS.set('sp_tax_'+STORE,tax)}renderTaxes()});
  $('#txV').addEventListener('change',e=>{tax=Math.min(30,Math.max(0,+e.target.value||0));LS.set('sp_tax_'+STORE,tax);LS.set('sp_reg_'+STORE,tax===4?'simple':'custom');renderTaxes()})}

// ---------- EXPORT ----------
function renderExport(){$('#v-export').innerHTML=`<h1 class="head1">${esc(t('ex.title'))}</h1><p class="lead" style="margin-top:6px">${esc(t('ex.lead'))}</p>
  <div class="grid2"><div class="card"><h2>${esc(t('xl.btn'))}</h2>${xlBar()}</div><div class="card"><h3>${esc(t('ex.what'))}</h3><ul class="exl">${L().ex.list.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div>
  <div id="impHost" class="mt"></div>`;bindXl();renderImport()}

// ---------- TEAM ----------
function renderTeam(){const C=L().conn,TM=L().team,T4=L().tm,RLS=['director','analyst','manager','accountant'];
  const card=(mp,steps,fields)=>`<div class="card" style="border-top:4px solid ${MPC[mp]}"><div style="display:flex;align-items:center;gap:8px"><i class="dot" style="background:${MPC[mp]}"></i><h3>${esc(mpName(mp))}</h3></div>
    ${isOn(mp)?`<p class="ok" style="margin:10px 0 2px"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M5.5 10l3 3 6-6" stroke="#fff" stroke-width="2.2" fill="none"/></svg>${esc(C.status)}</p><p class="mut" style="font-size:13px;margin:0">${esc(C.sync)}</p>`:`<p class="mut" style="margin:10px 0 2px;font-weight:600;display:flex;align-items:center;gap:4px">${LOCK}${esc(t('conn2.notConn'))}</p>`}
    <button class="btn ${isOn(mp)?'alt ':''}sm" type="button" data-conn="${mp}" style="margin-top:10px">${esc(t(isOn(mp)?'conn2.disconnect':'conn2.connect'))}</button>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">${esc(C.how)}</summary><ol>${steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${fields.map(f=>`<label>${esc(f)}<input disabled value="••••••••••" aria-label="${esc(f)}"></label>`).join('')}</details></div>`;
  const ms=members(STORE);
  $('#v-team').innerHTML=`<h1 class="head1">${esc(T4.title)}</h1><p class="lead" style="margin-top:6px">${esc(T4.lead)}</p>
  <h2 style="margin:18px 0 6px">${esc(C.title)}</h2><p class="lead">${esc(C.reads)}</p>
  <div class="conn">${card(1,L().ozSteps,[C.client,C.key])}${card(2,L().wbSteps,[C.token])}${card(3,L().kaSteps,[C.token,C.merchant])}</div><p class="plain" style="margin-top:14px">${esc(C.demoNote)}</p>
  <div class="card mt"><h2>${esc(TM.title)}</h2><p class="lead">${esc(TM.lead)} ${esc(T4.demoLogin)}</p>
    <form class="inv" id="invF" novalidate><div><label for="invE" style="font-weight:600;font-size:14px">${esc(TM.email)}</label><input id="invE" type="email" placeholder="name@gmail.com"></div><div><label for="invR" style="font-weight:600;font-size:14px">${esc(T4.role)}</label><select id="invR">${RLS.slice(1).map(r=>`<option value="${r}">${esc(t('rl.'+r))}</option>`).join('')}</select></div><button class="btn" type="submit">${esc(TM.invite)}</button></form>
    <p class="mut" id="invMsg" style="font-size:13.5px;min-height:1.2em;margin:0 0 8px"></p>
    <div class="scroll"><table><tbody>${ms.map(m=>`<tr><td><b>${esc(m.n)}</b>${m.e===USER?` <span class="mut">(${esc(TM.you)})</span>`:''}<br><span class="mut" style="font-size:12.5px">${esc(m.e)}</span></td><td>${m.e===USER||m.base?`<span class="badge b-blue">${esc(t('rl.'+m.r))}</span>`:`<select data-role="${esc(m.e)}" aria-label="${esc(T4.change)}">${RLS.slice(1).map(r=>`<option value="${r}"${r===m.r?' selected':''}>${esc(t('rl.'+r))}</option>`).join('')}</select>`}</td><td><span class="badge ${m.s==='active'?'b-ok':'b-warn'}">${esc(m.s==='active'?TM.active:TM.pending)}</span></td><td class="n">${m.base?'':`<button class="btn alt sm" type="button" data-rmm="${esc(m.e)}">${esc(TM.remove)}</button>`}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="grid2 mt"><div class="card"><h3 style="margin-bottom:10px">${esc(L().perms.title)}</h3><div class="scroll"><table class="perm"><thead><tr><th></th>${RLS.map(r=>`<th class="c">${esc(t('rl.'+r))}</th>`).join('')}</tr></thead><tbody>${L().perm4.rows.map((r,i)=>`<tr><td>${esc(r)}</td>${L().perm4.m[i].map(v=>`<td class="c ${v?'pos':'mut'}">${v?'✓':'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h3 style="margin-bottom:6px">${esc(L().sec.title)}</h3><ul style="margin:0;padding-left:20px;font-size:14.5px">${L().sec.items.map(x=>`<li style="margin:5px 0">${esc(x)}</li>`).join('')}</ul></div></div>`;
  $('#invF').addEventListener('submit',e=>{e.preventDefault();const em=$('#invE').value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)||members(STORE).some(m=>m.e===em)){$('#invMsg').textContent=TM.bad;return}
    const inv=invited(STORE);inv.push({e:em,r:$('#invR').value,s:'pending'});LS.set('sp_mem_'+STORE,inv);renderTeam();$('#invMsg').textContent=TM.invited})}
document.addEventListener('change',e=>{const s_=e.target.closest('select[data-role]');if(!s_)return;const inv=invited(STORE),x=inv.find(i=>i.e===s_.dataset.role);if(x){x.r=s_.value;LS.set('sp_mem_'+STORE,inv)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rmm]');if(!b)return;LS.set('sp_mem_'+STORE,invited(STORE).filter(i=>i.e!==b.dataset.rmm));renderTeam()});

$('#aboutLink').addEventListener('click',e=>{e.preventDefault();const go=()=>{$('#login').hidden=true;$('#about').hidden=false;renderSql();renderSystem();window.scrollTo(0,0)};if(D)go();else fetch('data.json?v=20261209b').then(r=>r.json()).then(d=>{D=d;prep();setPreset(preset);go()})});
$('#aboutBack').addEventListener('click',()=>{$('#about').hidden=true;$('#login').hidden=false});


// ---------- hover menus (like Seller cabinets) ----------
const DDT={ru:{mps:'Площадки',cats:'Категории товаров',secs:'Разделы',all:'Все площадки',allc:'Все категории'},kk:{mps:'Алаңдар',cats:'Тауар санаттары',secs:'Бөлімдер',all:'Барлық алаңдар',allc:'Барлық санаттар'},en:{mps:'Marketplaces',cats:'Product categories',secs:'Sections',all:'All marketplaces',allc:'All categories'}};
function ddFor(k){const T=DDT[lang]||DDT.en,dot=c=>`<i class="dot" style="background:${c}"></i>`;
  if(k==='reports'||k==='finance')return{h:T.mps,cols:1,it:[0,1,2,3].map(id=>({l:id?mpName(id):T.all,ic:id?dot(MPC[id]):'',a:{go:k,mp:id},cur:view===k&&repMp===id,lk:id&&!isOn(id)}))};
  if(k==='products'||k==='prices'||k==='stock')return{h:T.cats,cols:2,it:[0,...D.cats.map((c,i)=>i+1)].map(c=>({l:c?catName(c):T.allc,a:{go:k,cat:c},cur:view===k&&catF===c}))};
  if(k==='ai')return{h:T.secs,cols:1,it:[t('advTitle'),t('fcTitle'),t('planTitle')].map(x=>({l:x.split(/[—:]/)[0].trim(),a:{go:k,h:x}}))};
  if(k==='team')return{h:T.secs,cols:1,it:[L().conn.title,L().team.title,L().perms.title,L().sec.title].map(x=>({l:x,a:{go:k,h:x}}))};
  return null}
let ddTimer=null,ddKey=null;const ddp=$('#ddp');
function ddShow(a){const k=a.getAttribute('href').slice(1),m=D&&ddFor(k);clearTimeout(ddTimer);if(!m){ddp.hidden=true;ddKey=null;return}
  ddKey=k;ddp.style.setProperty('--cols',m.cols);
  ddp.innerHTML=`<h4>${esc(m.h)}</h4><div class="ddg">${m.it.map((x,i)=>`<button type="button" role="menuitem" data-dd="${i}" aria-current="${!!x.cur}" class="${x.lk?'lk':''}">${x.ic||''}${esc(x.l)}${x.lk?LOCK:''}</button>`).join('')}</div>`;
  ddp._it=m.it;ddp.hidden=false;const r=a.getBoundingClientRect(),w=ddp.offsetWidth;ddp.style.top=(r.bottom+6)+'px';ddp.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px'}
const ddHide=()=>{clearTimeout(ddTimer);ddTimer=setTimeout(()=>{ddp.hidden=true;ddKey=null},180)};
$('#tabs').addEventListener('mouseover',e=>{const a=e.target.closest('a');if(a)ddShow(a)});
$('#tabs').addEventListener('mouseleave',ddHide);ddp.addEventListener('mouseenter',()=>clearTimeout(ddTimer));ddp.addEventListener('mouseleave',ddHide);
window.addEventListener('scroll',()=>{if(!ddp.hidden)ddp.hidden=true},{passive:true});
ddp.addEventListener('click',e=>{const b=e.target.closest('[data-dd]');if(!b)return;const x=ddp._it[+b.dataset.dd].a;ddp.hidden=true;
  if(x.mp!=null)repMp=x.mp;if(x.cat!=null){catF=x.cat;LS.set('sp_cat',catF)}
  if(location.hash==='#'+x.go)route();else location.hash='#'+x.go;
  setTimeout(()=>{if(x.h){const el=$$('#app .view.on h1,#app .view.on h2,#app .view.on h3').find(h=>h.textContent.trim()===x.h);if(el){el.scrollIntoView({behavior:'smooth',block:'start'});return}}window.scrollTo(0,0)},60)});
// ---------- routing ----------
function route(){if(!D||!USER)return;const id=(location.hash||'').slice(1);const nav=NAV[ROLE];view=nav.includes(id)?id:nav[0];if(id!==view)history.replaceState(null,'','#'+view);
  charts.clear();RO.disconnect();$$('#app .view').forEach(e=>e.classList.remove('on'));
  const VID={home:'summary',reports:'mp',finance:'mp',tasks:'tasks',mytasks:'tasks'};$('#v-'+(VID[view]||view)).classList.add('on');
  $$('#tabs a').forEach(a=>{if(a.getAttribute('href')==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  $('#per').style.display=['home','reports','finance','products','prices','ai','taxes'].includes(view)?'':'none';
  ({home:renderSummary,reports:renderReports,finance:renderReports,products:renderProducts,prices:renderPrices,stock:renderStock,pay:renderPay,ai:renderAI,tasks:renderTasks,mytasks:renderMyTasks,taxes:renderTaxes,export:renderExport,team:renderTeam})[view]();
  const cur=$('#tabs a[aria-current]');if(cur)cur.scrollIntoView({block:'nearest',inline:'nearest'})}
window.addEventListener('hashchange',()=>{if(!$('#app').hidden){route();window.scrollTo(0,0)}});

applyStatic();
function bootFail(e){try{Object.keys(localStorage).filter(k=>k.startsWith('sp_')).forEach(k=>localStorage.removeItem(k))}catch(_){}try{showLogin()}catch(_){const l=document.getElementById('login');if(l)l.hidden=false}const b=document.createElement('p');b.style.cssText='position:fixed;left:8px;bottom:8px;max-width:90vw;font:12px monospace;background:#fee;color:#900;padding:6px 8px;border-radius:6px;z-index:9999';b.textContent='Start error, saved settings were reset: '+(e&&e.message||e);document.body.appendChild(b)}
try{const ses=LS.get('sp_session',null);const m=ses&&lookup(ses.u).find(x=>x.s===ses.s);if(m){enter(ses.u,m);showApp()}else showLogin()}catch(e){bootFail(e)}

})();
