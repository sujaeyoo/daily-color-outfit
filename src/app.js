// 화면과 저장. 조합 계산은 engine.js, 그림은 draw.js
{
const E=Engine, {COLORS,TYPES,GROUPS,SLOTS,SID,OPTIONAL,OCC,STYLE,SRC,FITS,SIL}=E, $=i=>document.getElementById(i);
const pad=n=>String(n).padStart(2,'0'), ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n));};
const nice=s=>{const [y,m,d]=s.split('-').map(Number);return `${m}월 ${d}일 ${'일월화수목금토'[new Date(y,m-1,d).getDay()]}요일`;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MONTH=[0,2,7,13,19,23,26,27,22,15,8,2];
const BANDS=[[4,'두꺼운 코트, 패딩, 히트텍, 목도리'],[8,'코트, 가죽 자켓, 히트텍, 니트'],[11,'자켓, 트렌치코트, 야상'],[16,'자켓, 가디건, 청바지, 면바지'],[19,'얇은 니트, 맨투맨, 가디건'],[22,'긴팔 티셔츠, 셔츠, 슬랙스'],[26,'반팔, 얇은 셔츠, 면바지'],[99,'반팔, 반바지, 린넨']];

// ---------- 상태 ----------
let today=ymd(new Date());
// 외부 날씨를 부를 수 있는 곳(독립 웹 페이지)에서만 자동 설정을 쓴다
const WEB=!window.claude;
let cfg={temp:MONTH[new Date().getMonth()],asked:0,auto:1,loc:'seoul',pos:null,wd:'',occ:[0,6].includes(new Date().getDay())?'week':'work',skin:'none',style:'all',outer:'auto',inner:'auto',sil:'auto',scope:'all'};
let lock={}, outfit=null, n=0, hist=[], shown=[], open=null, more=false, allc=false, fresh=new Set();
let wx=null, wxs='wait', wxe='';
let grp={};
let closet=[], wear=[], form={slot:'top',t:'knit',c:'black',m:'울'}, pcol='khaki', week=[], touched=false;
const cx=()=>({...cfg});

// 저장된 값은 아는 항목만 통과시킨다
const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const okItem=(slot,x)=>x&&has(TYPES,slot)&&has(TYPES[slot],x.t)&&has(COLORS,x.c)&&TYPES[slot][x.t].m.includes(x.m)?{t:x.t,c:x.c,m:x.m,...(typeof x.f==='string'&&E.hasFit(slot,x.t,x.f)?{f:x.f}:{}),...(x.id?{id:String(x.id)}:{})}:null;
const okFit=o=>{const r={};for(const k of SID){const x=okItem(k,o?.[k]);if(x)r[k]=x;}return r.top&&r.bottom&&r.shoes?r:null;};
const okCfg=c=>{const r={...cfg};if(!c)return r;if(c.temp>=-25&&c.temp<=42)r.temp=Math.round(c.temp);r.auto=c.auto===0?0:1;const q=c.pos;r.pos=q&&Math.abs(q.lat)<=90&&Math.abs(q.lon)<=180?{lat:+q.lat,lon:+q.lon}:null;r.loc=c.loc==='me'&&r.pos?'me':Weather.CITIES[c.loc]?c.loc:'seoul';r.wd=typeof c.wd==='string'?c.wd:'';if(OCC[c.occ])r.occ=c.occ;if(STYLE[c.style])r.style=c.style;if(['none','warm','cool'].includes(c.skin))r.skin=c.skin;for(const k of['outer','inner'])if(['auto','on','off'].includes(c[k]))r[k]=c[k];if(['all','closet'].includes(c.scope))r.scope=c.scope;if(has(SIL,c.sil))r.sil=c.sil;r.asked=c.asked?1:0;return r;};
const okLock=l=>{const r={};for(const k of SID){const v=l?.[k];if(!v)continue;const q={};if(COLORS[v.c])q.c=v.c;if(TYPES[k][v.t])q.t=v.t;if(q.t&&TYPES[k][q.t].m.includes(v.m))q.m=v.m;if(FITS[k]&&has(FITS[k],v.f)&&(!q.t||E.hasFit(k,q.t,v.f)))q.f=v.f;if(v.x===0||v.x===1)q.x=v.x;if(Object.keys(q).length)r[k]=q;}return r;};
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s);

// ---------- 저장소 ----------
const LS='outfit-v1'; let db=null, base='', cloud='wait', pend={closet:{},wear:{}}, setBusy=false, setAgain=false;
const cur=()=>({date:today,cfg,lock,outfit,n,shown:shown.slice(-14)});
const mirror=()=>{try{localStorage.setItem(LS,JSON.stringify({s:cur(),closet,wear,pend}));}catch{}};
let tm; const save=()=>{mirror();clearTimeout(tm);tm=setTimeout(pushSet,900);};
async function pushSet(){ if(!db)return; if(setBusy){setAgain=true;return;} setBusy=true; try{await db.doc(base+'/settings').set(JSON.parse(JSON.stringify(cur())));}catch{} setBusy=false; if(setAgain){setAgain=false;pushSet();} }
async function put(col,id,data){ // data가 null이면 삭제
  pend[col][id]=data; mirror(); if(!db)return true;
  try{const r=db.doc(`${base}/lists/${col}/${id}`); data?await r.set(data):await r.delete(); if(pend[col][id]===data)delete pend[col][id]; mirror(); return true;}
  catch{ toast('계정에 저장하지 못했습니다. 이 브라우저에는 남아 있습니다.'); return false; } }
const merge=(col,docs)=>{const m=new Map(docs.map(d=>[d.id,d]));for(const [id,v] of Object.entries(pend[col]))v?m.set(id,{...v,id}):m.delete(id);return [...m.values()];};
const readCloset=a=>a.filter(d=>okItem(d.slot,d)).map(d=>({id:d.id,slot:d.slot,...okItem(d.slot,{...d,id:null}),at:+d.at||0})).sort((a,b)=>a.at-b.at);
const readWear=a=>a.filter(d=>isDate(d.id)&&okFit(d.o)).map(d=>({id:d.id,d:d.id,o:okFit(d.o),temp:+d.temp||0})).sort((a,b)=>a.d<b.d?1:-1);
function takeState(s){ if(!s)return false; cfg=okCfg(s.cfg); shown=(s.shown||[]).filter(h=>isDate(h.d)&&okFit(h.o)).map(h=>({d:h.d,o:okFit(h.o)})); if(s.date===today){lock=okLock(s.lock);outfit=okFit(s.outfit);n=+s.n||0;} else {lock={};outfit=null;n=0;} return true; }
async function connect(){
  let u=null; try{[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);}catch{db=null;}
  const id=db&&u?await u.id():null; if(!id){db=null;cloud='local';if(view()==='closet')drawCloset();return;}
  base='data/users/'+id; cloud='on';
  try{const s=await db.doc(base+'/settings').get(); if(s.exists&&!touched){takeState(JSON.parse(JSON.stringify(s.data())));if(!outfit)roll(false);else drawToday();}else if(!s.exists||touched)pushSet();}catch{}
  for(const col of['closet','wear']) for(const [i,v] of Object.entries(pend[col])) put(col,i,v);
  const sub=(col,fn)=>db.collection(`${base}/lists/${col}`).onSnapshot(s=>{fn(merge(col,s.docs.map(d=>({...d.data(),id:d.id}))));mirror();},()=>{cloud='err';if(view()==='closet')drawCloset();});
  sub('closet',a=>{closet=readCloset(a);if(view()==='closet')drawCloset();else drawCond();});
  sub('wear',a=>{wear=readWear(a);if(view()==='log')drawLog();drawWearBtn();});
}

// ---------- 추천 ----------
const recent=(d=today)=>[...wear,...shown.filter(h=>!wear.some(w=>w.d===h.d)).map(h=>({...h,k:.6}))].filter(h=>h.d!==d);
const make=(lk,seed,day=today,w=recent(day),temp=cfg.temp,seen=[])=>E.generate({cx:{...cx(),temp},lock:lk,seed,wear:w,seen,today:day,closet});
const seed=(d,k)=>E.hash([d,k,cfg.occ,cfg.style,cfg.skin,cfg.scope,cfg.temp,JSON.stringify(lock)].join('|'));
function setFit(o,push=true){ if(push&&outfit){hist.push({outfit,lock:JSON.parse(JSON.stringify(lock))});if(hist.length>40)hist.shift();} fresh=new Set(SID.filter(k=>JSON.stringify(outfit?.[k])!==JSON.stringify(o[k]))); outfit=o; shown=shown.filter(h=>h.d!==today).concat({d:today,o}).slice(-14); }
// 색과 종류는 두고 핏만 다시 맞춘다. 옷장에서 온 옷의 핏은 바꾸지 않는다
function dressed(o,lk=lock){const q={};for(const k of SID)if(o[k]){q[k]={...o[k]};if(!q[k].id)delete q[k].f;}return E.dress(q,{cx:cx(),lock:lk,seed:seed(today,n),old:recent(today).slice(0,4).map(h=>h.o)});}
function refit(){setFit(dressed(outfit));drawToday();save();}
// ---------- 날씨 ----------
const place=()=>cfg.loc==='me'&&cfg.pos?cfg.pos:{lat:Weather.CITIES[cfg.loc]?.[1]??37.57,lon:Weather.CITIES[cfg.loc]?.[2]??126.98};
const pkey=()=>{const p=place();return p.lat+','+p.lon;};
const pname=()=>cfg.loc==='me'?(()=>{const [n,km]=Weather.near(cfg.pos);return km<40?`내 위치(${n} 부근)`:'내 위치';})():Weather.CITIES[cfg.loc][0];
const dayWx=d=>WEB&&cfg.auto&&wx&&wx.key===pkey()?wx.days[d]:null;
async function loadWx(force){
  if(!WEB)return; const key=pkey();
  if(!force&&wx&&wx.key===key&&wx.days[today]&&Date.now()-wx.at<18e5){wxs='ok';return useWx();}
  wxs='load';if(outfit)drawCond();
  try{const r=await Weather.load(place());if(key!==pkey())return;if(!r.days[today])throw Error('날짜가 다름');
    // 아침에 받은 하루 평균을 저녁의 남은 시간 평균으로 바꾸지 않는다
    const old=wx?.key===key?wx.days[today]:null;if(old&&(old.from??8)<(r.days[today].from??8))r.days[today]=old;
    wx={...r,key,at:Date.now()};wxs='ok';try{localStorage.setItem(LS+'-wx',JSON.stringify(wx));}catch{}}
  catch(e){if(key!==pkey())return;wxs='err';wxe=e.message;drawCond();return;}
  useWx();later(); }
// 하루 한 번 맞춘다. 그 뒤에는 예보가 3도 이상 바뀔 때만 조합을 다시 고른다
function useWx(){ const d=dayWx(today); if(!d)return; const mark=today+pkey(), first=cfg.wd!==mark;
  if(!first&&Math.abs(d.mean-cfg.temp)<3){if(outfit)drawCond();return;}
  const moved=cfg.temp!==d.mean; cfg.wd=mark; cfg.temp=d.mean; if(!outfit)return;
  if(moved&&!wear.some(w=>w.d===today))roll(touched);else{drawToday();save();} }
function locate(quiet){ if(!navigator.geolocation)return quiet||toast('이 브라우저는 위치를 알려 주지 않습니다. 도시를 골라 주세요.');
  navigator.geolocation.getCurrentPosition(g=>{const r=v=>Math.round(v*100)/100,p={lat:r(g.coords.latitude),lon:r(g.coords.longitude)};if(quiet&&cfg.pos&&Math.hypot(p.lat-cfg.pos.lat,p.lon-cfg.pos.lon)<.05)return;cfg.pos=p;cfg.loc='me';cfg.auto=1;save();loadWx();},()=>{if(!quiet)toast('위치를 받지 못했습니다. 도시를 골라 주세요.');drawCond();},{maximumAge:6e5,timeout:12000}); }
function roll(push=true,soft,seen){ // soft: 이번 계산에만 쓰는 임시 고정. seen: 방금까지 보여 준 조합
  const lk=JSON.parse(JSON.stringify(lock)); for(const k in soft||{}) lk[k]={...soft[k],...lk[k]};
  setFit(make(lk,seed(today,n),today,recent(today),cfg.temp,seen),push); drawToday(); save(); }
const act={
  next(){n++; const before=JSON.stringify(outfit), seen=[outfit,...hist.slice(-11).reverse().map(h=>h.outfit)].filter(Boolean); roll(true,null,seen); for(let i=0;i<4&&JSON.stringify(outfit)===before;i++){n++;hist.pop();roll(true,null,seen);}},
  back(){const h=hist.pop();if(!h)return;lock=h.lock;fresh=new Set();outfit=h.outfit;setFit(outfit,false);drawToday();save();},
  clear(){const old=lock;lock={};if(cfg.outer!=='auto'||cfg.inner!=='auto'){cfg.outer='auto';cfg.inner='auto';}drawToday();save();toast('고정을 모두 풀었습니다.',()=>{lock=old;drawToday();save();});},
  open(d){open=open===d.slot?null:d.slot;allc=false;grp={};drawRows();if(!open)$('r-'+d.slot).scrollIntoView({block:'nearest'});},
  pin(d){const k=d.slot,x=outfit[k];if(pinned(k)){delete lock[k];if(k==='outer'||k==='inner')cfg[k]='auto';}else if(x)lock[k]={c:x.c,t:x.t,m:x.m,...(x.f?{f:x.f}:{})};else setUse(k,'off');drawRows();drawLay();drawCond();save();later();},
  use(d){setUse(d.slot,d.v);roll();},
  color(d){const k=d.slot,x=outfit[k],own=Object.values(TYPES[k]).some(t=>t.c.includes(d.v));lock[k]={...lock[k],c:d.v};delete lock[k].x;if(k==='outer'||k==='inner')if(cfg[k]==='off')cfg[k]='auto';
    const keep=x&&(TYPES[k][x.t].c.includes(d.v)||!own); if(!keep&&lock[k].t&&!TYPES[k][lock[k].t].c.includes(d.v)&&own&&COLORS[d.v].denim){delete lock[k].t;delete lock[k].m;delete lock[k].f;} roll(true,keep?{[k]:{t:x.t,m:x.m,...(x.f?{f:x.f}:{})}}:null);},
  type(d){const k=d.slot,x=outfit[k];lock[k]={...lock[k],t:d.v};delete lock[k].m;delete lock[k].x;if(!E.hasFit(k,d.v,lock[k].f))delete lock[k].f;if(cfg[k]==='off')cfg[k]='auto';roll(true,x&&TYPES[k][d.v].c.includes(x.c)?{[k]:{c:x.c}}:null);},
  mat(d){const k=d.slot,x=outfit[k];lock[k]={...lock[k],t:x.t,m:d.v};roll(true,{[k]:{c:x.c,...(x.f?{f:x.f}:{})}});},
  fit(d){const k=d.slot,x=outfit[k];if(!x||!E.hasFit(k,x.t,d.v))return;lock[k]={...lock[k],f:d.v};delete lock[k].x;const {id,f,...y}=x;setFit(dressed({...outfit,[k]:y}));drawToday();save();},
  mine(d){const i=closet.find(q=>q.id===d.v);if(!i)return;lock[i.slot]={c:i.c,t:i.t,m:i.m,...(i.f?{f:i.f}:{})};if(cfg[i.slot]==='off')cfg[i.slot]='auto';roll();},
  allc(){allc=!allc;drawRows();},
  cfg(d){cfg[d.f]=d.v;if(d.f==='sil'&&cfg.scope!=='closet')refit();else roll();},
  here(){locate();}, wxre(){loadWx(true);}, auto(){cfg.auto=1;cfg.wd='';drawCond();save();loadWx();},
  scope(d){cfg.scope=d.v;roll();},
  look(d){const l=E.LOOKS.find(q=>q.id===d.v);lock={};setFit(E.dress(JSON.parse(JSON.stringify(l.o)),{cx:cx(),seed:seed(today,n)}));drawToday();save();top0();toast(`${l.n}을 펼쳤습니다. 자료에 없는 핏은 어울리는 핏으로 채웠습니다.`);},
  pinfit(d){const p=E.PINS.find(q=>q.id===d.v);if(!p)return;const lk=JSON.parse(JSON.stringify(p.o));hist.push({lock,outfit});setFit(dressed({...make(lk,seed(today,n)),...lk},{}));lock={};drawToday();save();top0();toast('핀터레스트 조합을 펼쳤습니다. 적히지 않은 부위는 기온에, 핏은 짝에 맞춰 채웠습니다.');},
  day(d){const w=week[+d.v];if(!w)return;setFit(w.o);drawToday();save();top0();},
  wish(d){const x=wishL[+d.v];if(!x)return;const lk={[x.slot]:{c:x.c,t:x.t,m:x.m}},old=cfg.scope;if(x.slot==='outer')cfg.outer='auto';cfg.scope='closet';const o=make(lk,seed(today,n));cfg.scope=old;setFit(o);lock=lk;drawToday();save();top0();toast(`${name(x.slot,x)}: 내 옷과 맞춰 펼쳤습니다.`);},
  got(d){const x=wishL[+d.v];if(!x)return;const ids=addItems([{slot:x.slot,t:x.t,c:x.c,m:x.m}]);drawWish();if(ids)toast(`${name(x.slot,x)}: 옷장에 넣었습니다.`,()=>{closet=closet.filter(i=>!ids.includes(i.id));ids.forEach(i=>put('closet',i,null));drawWish();});},
  async wear(){const old=wear.find(w=>w.d===today),rec={o:outfit,temp:cfg.temp,at:Date.now()};wear=readWear(merge('wear',[...wear.filter(w=>w.d!==today).map(w=>({...w})),{id:today,...rec}]));drawWearBtn();if(await put('wear',today,JSON.parse(JSON.stringify(rec))))toast('오늘 입은 조합으로 기록했습니다.',()=>{if(old)act.rewear(old);else act.unwear({v:today});});},
  rewear(o){wear=[...wear.filter(w=>w.d!==o.d),o].sort((a,b)=>a.d<b.d?1:-1);put('wear',o.d,{o:o.o,temp:o.temp,at:Date.now()});drawWearBtn();if(view()==='log')drawLog();},
  unwear(d){const o=wear.find(w=>w.d===d.v);if(!o)return;wear=wear.filter(w=>w.d!==d.v);put('wear',d.v,null);drawWearBtn();if(view()==='log')drawLog();toast('기록을 지웠습니다.',()=>act.rewear(o));},
  fslot(d){form.slot=d.v;delete grp.form;fixForm();ownColor();drawForm();}, fcolor(d){form.c=d.v;fixForm();drawForm();}, fmat(d){form.m=d.v;drawForm();}, ffit(d){form.f=d.v;fixForm();drawForm();},
  add(){const {f,...x}=form;addItems([f?{...x,f}:x]);},
  addfit(){addItems(SID.filter(k=>outfit[k]).map(k=>({slot:k,...okItem(k,{...outfit[k],id:null})})));},
  del(d){const i=closet.find(q=>q.id===d.v);if(!i)return;closet=closet.filter(q=>q.id!==d.v);put('closet',d.v,null);drawCloset();toast('옷장에서 뺐습니다.',()=>{closet=[...closet,i].sort((a,b)=>a.at-b.at);put('closet',i.id,bare(i));drawCloset();});},
  pcol(d){pcol=d.v;drawPartner();},
  grp(d){grp[d.slot]=d.v;if(d.slot==='form')drawForm();else drawRows();}, ftype(d){form.t=d.v;fixForm();ownColor();drawForm();},
  async box(){if(!closet.length)return toast('옷장에 옷을 먼저 넣어 주세요.');const u=boxUrl(),i=$('boxurl');i.value=u;i.hidden=false;try{await navigator.clipboard.writeText(u);toast('옷장 링크를 복사했습니다. 다른 기기에서 한 번 여세요.');}catch{i.select();toast('아래 칸의 링크를 직접 복사해 주세요.');}},
  async copy(){const t=JSON.stringify({closet:closet.map(bare),wear:wear.map(({d,o,temp})=>({d,o,temp}))});try{await navigator.clipboard.writeText(t);toast('복사했습니다. 옮길 기기의 내 옷장 화면에 붙여 넣으세요.');}catch{$('move').value=t;$('move').select();toast('아래 칸의 글을 직접 복사해 주세요.');}},
  paste(){let j;try{j=JSON.parse($('move').value);}catch{return toast('복사한 글 전체를 붙여 넣어 주세요.');}
    const c=readCloset((Array.isArray(j?.closet)?j.closet:[]).map((x,i)=>({...x,id:'x'+i}))).map(({id,at,...x})=>x),w=readWear((Array.isArray(j?.wear)?j.wear:[]).map(x=>({...x,id:x?.d}))).filter(x=>!wear.some(q=>q.d===x.d));
    if(!c.length&&!w.length)return toast('가져올 옷이나 기록이 없습니다.');const n0=closet.length;if(c.length)addItems(c);w.forEach(x=>{wear.push(x);put('wear',x.d,{o:x.o,temp:x.temp,at:Date.now()});});wear.sort((a,b)=>a.d<b.d?1:-1);$('move').value='';toast(`옷 ${closet.length-n0}벌과 기록 ${w.length}일을 가져왔습니다.`);},
};
function setItemFit(id,f){const i=closet.find(q=>q.id===id);if(!i)return;const x={...i};delete x.f;if(E.hasFit(i.slot,i.t,f))x.f=f;closet=closet.map(q=>q.id===id?x:q);put('closet',id,bare(x));}
// 옷장 링크: 칸 번호-종류-색-소재 번호-핏을 _로 잇는다. 핏은 모르면 적지 않는다. 이미 나간 링크가 깨지지 않게 칸과 소재의 순서는 바꾸지 말고 뒤에만 더한다
const SITE=WEB&&/^https?:$/.test(location.protocol)?location.origin+location.pathname:'https://sujaeyoo.github.io/daily-color-outfit/';
const boxUrl=()=>SITE+'#box='+closet.map(i=>[SID.indexOf(i.slot),i.t,i.c,TYPES[i.slot][i.t].m.indexOf(i.m),...(i.f?[i.f]:[])].join('-')).join('_');
const unbox=s=>s.split('_').slice(0,400).map(p=>{const [a,t,c,q,f]=p.split('-'),slot=SID[+a];return {slot,t,c,m:slot&&has(TYPES[slot],t)?TYPES[slot][t].m[+q]:null,f};}).filter(x=>okItem(x.slot,x)).map(x=>({slot:x.slot,...okItem(x.slot,x)}));
function takeLink(){const m=/^#box=([\w-]+)$/.exec(location.hash);if(!m)return false;const a=unbox(m[1]);history.replaceState(null,'','#closet');
  if(!a.length)toast('링크에서 옷을 찾지 못했습니다. 링크 전체를 복사했는지 확인해 주세요.');else{const ids=addItems(a);if(ids)toast(`링크에서 옷 ${ids.length}벌을 가져왔습니다.`,()=>{closet=closet.filter(i=>!ids.includes(i.id));ids.forEach(i=>put('closet',i,null));drawCloset();});}return true;}
const bare=({slot,t,c,m,f,at})=>({slot,t,c,m,...(f?{f}:{}),at});
// 같은 옷이 핏 모름으로 있으면 새로 넣지 않고 핏만 채운다
function addItems(a){let filled=0;const like=(q,x)=>q.slot===x.slot&&q.t===x.t&&q.c===x.c&&q.m===x.m;
  a=a.filter(x=>{if(closet.some(q=>like(q,x)&&(!x.f||q.f===x.f)))return false;const e=x.f&&closet.find(q=>like(q,x)&&!q.f);if(!e)return true;filled++;setItemFit(e.id,x.f);return false;});
  if(!a.length&&filled){drawCloset();return toast(`옷장에 있던 ${filled}벌의 핏을 채웠습니다.`);}
  const nu=a.map((x,i)=>({...x,at:Date.now()+i,id:'i'+(Date.now()+i).toString(36)+Math.random().toString(36).slice(2,6)}));if(!nu.length)return toast('이미 옷장에 있는 옷입니다.');closet=[...closet,...nu];drawCloset();for(const {id,...x} of nu)put('closet',id,x);toast(nu.length>1?`${nu.length}벌을 옷장에 넣었습니다.`:'옷장에 넣었습니다.');return nu.map(x=>x.id);}
const pinned=k=>{const l=lock[k];return !!(l&&(l.c||l.t||l.m||l.f||l.x!==undefined))||((k==='outer'||k==='inner')&&cfg[k]!=='auto');};
const pinText=k=>{const l=lock[k]||{},u=useOf(k),a=[l.c&&'색',l.t&&'종류',l.m&&(outfit?.[k]?matHead(k,outfit[k].t):'소재'),l.f&&'핏'].filter(Boolean);return a.length?`${a.join(', ')} 고정`:u==='off'?'빼기로 고정':u==='on'?'넣기로 고정':'';};
const useOf=k=>k==='outer'||k==='inner'?cfg[k]:lock[k]?.x===0?'off':lock[k]?.x===1?'on':'auto';
function setUse(k,v){if(k==='outer'||k==='inner'){cfg[k]=v;if(v==='off')delete lock[k];}else if(v==='auto'){if(lock[k])delete lock[k].x;if(!Object.keys(lock[k]||{}).length)delete lock[k];}else if(v==='off')lock[k]={x:0};else{lock[k]={...lock[k],x:1};}}

// ---------- 그리기 ----------
const pub=s=>esc(SRC[s].by.replace(/,? ?\d{4}$/,''));
const fill=c=>{const p={bstripe:'repeating-linear-gradient(90deg,#f1f4f7 0 6px,#6d8fb5 6px 8px)',mstripe:'repeating-linear-gradient(0deg,#1d1d20 0 7px,#ecebe7 7px 10px)',mcheck:'repeating-linear-gradient(0deg,transparent 0 11px,#d9d8d4 11px 13px),repeating-linear-gradient(90deg,#222226 0 11px,#d9d8d4 11px 13px)'}[c];return `background:${p||COLORS[c].h}`;};
const paint=(el,html)=>{const k=el.contains(document.activeElement)&&document.activeElement.dataset.k;el.innerHTML=html;if(k)el.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll:true});};
const cn=(c,k,t)=>E.cname(c,k,t), name=(k,x)=>`${cn(x.c,k,x.t)} ${TYPES[k][x.t].n}`;
// 데님은 소재 대신 워싱을 고른다
const matHead=(k,t)=>E.isDenim(k,t)?'워싱':'소재', matName=(k,t,m)=>E.isDenim(k,t)?E.WASH[m].n:m;
// 핏 이름. 옷장에서 온 옷인데 핏을 정하지 않았으면 모름으로 적는다
const fitName=(k,x)=>!FITS[k]?'':x.f?FITS[k][x.f]:'핏 모름';
const and=a=>`${a[0]} & ${a[1]}`;
const PINI=on=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 3h8l-1.2 7 3.2 3.4V15H6v-1.6L9.200 10z" ${on?'fill="currentColor"':''}/><path d="M12 15v6"/></svg>`;
const sc=()=>E.score(outfit,cx());

function drawLay(){
  const s=sc(), pins=SID.filter(k=>outfit[k]&&pinned(k)).map(k=>{const [x,y]=Draw.PIN[k];return `<g transform="translate(${x} ${y})" pointer-events="none"><path d="M3 5L-24 34" stroke="#d9d9d6" stroke-width="3.4"/><path d="M8 12L-14 38" stroke="#000" stroke-width="5" opacity=".22"/><circle cx="6" cy="0" r="14" fill="#d3222b"/><circle cx="2" cy="-5" r="4.4" fill="#fff" opacity=".65"/></g>`;}).join('');
  const desc=SID.filter(k=>outfit[k]).map(k=>`${SLOTS[k]} ${name(k,outfit[k])}${outfit[k].f?` ${FITS[k][outfit[k].f]}`:''}`).join(', ');
  $('lay').innerHTML=Draw.svg(outfit,{over:pins,attr:`role="img" aria-label="${esc(desc)}"`});
  const t=E.title(outfit); $('title').textContent=and(t); $('meta').textContent=`${nice(today)}, 체감 ${cfg.temp}도, ${OCC[cfg.occ].n}. 색 조합 ${Math.round(s.v)}점${(f=>f.known?`, 핏은 위 ${FITS[f.u][f.uf]} & 아래 ${FITS.bottom[f.b]}`:'')(E.silOf(outfit,cx()))}`;
  const a=outfit.outer||outfit.top,b=outfit.bottom,ak=outfit.outer?'outer':'top',an=[a.c,cn(a.c,ak,a.t)],ch=a.c===b.c&&outfit.outer?[an,[outfit.top.c,cn(outfit.top.c,'top',outfit.top.t)]]:[an,[b.c,cn(b.c,'bottom',b.t)]];
  $('chips').innerHTML=ch.filter(([c],i)=>!i||c!==ch[0][0]).map(([c,q])=>`<div class="chip"><i style="${fill(c)}"></i>${q}</div>`).join('');
  const w=[]; for(const k of SID){const x=outfit[k];if(!x)continue;const T=TYPES[k][x.t],d=E.tempOff(T,cfg.temp);if(d>1)w.push(`${T.n}: ${cfg.temp<T.r[0]?`${T.r[0]}도 이상`:`${T.r[1]}도 이하`}에서 권장합니다. 지금 체감온도는 ${cfg.temp}도입니다.`);}
  s.av.forEach(r=>w.push(`${SLOTS[r.a[0]]}와 ${SLOTS[r.b[0]]}: ${r.x}`));
  if(outfit.top&&E.SHEER.includes(outfit.top.t)&&COLORS[outfit.top.c].L>85&&outfit.inner&&['black','white'].includes(outfit.inner.c))w.push('밝은 셔츠 안에는 오트밀이나 그레이 이너가 덜 비칩니다.');
  $('warn').hidden=!w.length; $('warn').innerHTML=w.map(t=>`<li>${esc(t)}</li>`).join('');
}
function drawCond(){
  const b=BANDS.find(b=>cfg.temp<=b[0]), seg=(f,o,lab)=>`<div class="field"><span>${lab}</span><div class="seg" role="group" aria-label="${lab}">${Object.entries(o).map(([v,t])=>`<button data-act="cfg" data-f="${f}" data-v="${v}" data-k="${f+v}" aria-pressed="${cfg[f]===v}">${t.n||t}</button>`).join('')}</div></div>`;
  const d=dayWx(today), city=`<div class="place"><select id="city" data-k="city" aria-label="날씨 지역">${cfg.loc==='me'?`<option value="me" selected>${pname()}</option>`:''}${Object.entries(Weather.CITIES).map(([k,c])=>`<option value="${k}" ${cfg.loc===k?'selected':''}>${c[0]}</option>`).join('')}</select><button class="btn" data-act="here" data-k="here">내 위치 사용</button></div>`;
  const note=!WEB?`체감온도를 직접 맞춰 주세요. 이 화면은 외부 날씨를 불러올 수 없습니다.`:!cfg.auto?'직접 맞춘 값입니다.':d?`${pname()} ${d.from>21?'지금 체감온도입니다':`오늘 ${d.from??8}시부터 21시까지 평균 체감온도입니다`}. 최저 ${d.min}도, 최고 ${d.max}도${wx.now===null?'':`, 지금 ${wx.now}도`}${d.pop===null?'':`, 강수확률 ${d.pop}%`}.${d.max-d.min>=10?` 하루 차이가 ${d.max-d.min}도입니다. 벗기 쉬운 겉옷을 고르세요.`:''}`:wxs==='err'?`날씨를 불러오지 못했습니다(${esc(wxe)}). 다시 시도하거나 직접 맞춰 주세요.`:'오늘 날씨를 불러오고 있습니다.';
  const wbtn=!WEB?'':!cfg.auto?'<button class="btn quiet" data-act="auto" data-k="auto">오늘 날씨로 되돌리기</button>':wxs==='err'?'<button class="btn quiet" data-act="wxre" data-k="wxre">날씨 다시 불러오기</button>':'';
  const u={auto:'기온에 맞춤',on:'넣기',off:'빼기'};
  paint($('cond'),`<div class="temp"><output class="num" id="tout" for="temp"><small>체감</small> ${cfg.temp}도</output><input type="range" id="temp" data-k="temp" min="-25" max="42" step="1" value="${cfg.temp}" aria-label="체감온도"><p class="small" id="tnote">${b[1]}</p><p class="small soft">${note}</p>${wbtn}</div>${WEB?city+`<p class="small soft">날씨 자료: ${d&&wx.src==='met'?'<a href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a> (CC BY 4.0), 체감온도는 <a href="https://data.kma.go.kr/climate/windChill/selectWindChillChart.do" target="_blank" rel="noopener">기상청 식</a>으로 계산':'<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0)'}</p>`:''}
  ${seg('occ',OCC,'상황')}${seg('scope',{all:'전체 컬러',closet:`내 옷장만 (${closet.length}벌)`},'추천 범위')}${cfg.scope==='closet'&&closet.length<4?'<p class="small soft">옷장에 없는 칸은 새 옷으로 채웁니다. <a href="#closet">내 옷장</a>에 옷을 먼저 넣어 주세요.</p>':''}${seg('sil',SIL,'핏 비율 (위 & 아래)')}
  <details class="more" ${more?'open':''}><summary data-k="more">아우터, 이너, 스타일, 피부 톤 설정</summary><div>${seg('outer',u,'아우터')}${seg('inner',u,'이너(히트텍)')}${seg('style',STYLE,'스타일')}${seg('skin',{none:'모름',warm:'따뜻한 톤',cool:'차가운 톤'},'피부 톤')}</div></details>`);
}
// 종류 고르기: 하위 카테고리 탭과 그림. gk는 탭 상태를 담는 이름
function typePick(k,cur,on,c,act,gk){
  const G=GROUPS[k],T=TYPES[k],g=G?(G[grp[gk]]?grp[gk]:T[cur]?.grp||Object.keys(G)[0]):null,list=G?G[g]:Object.keys(T);
  const tabs=G?`<div class="tabs" role="group" aria-label="${SLOTS[k]} 하위 카테고리">${Object.entries(G).map(([n,a],i)=>`<button type="button" data-act="grp" data-slot="${gk}" data-v="${n}" data-k="g${gk}${i}" aria-pressed="${n===g}">${n} <span class="num">${a.length}</span></button>`).join('')}</div>`:'';
  return tabs+`<div class="tiles">${list.map(t=>{const d=T[t],off=E.tempOff(d,cfg.temp)>1&&gk!=='form';return `<button type="button" data-act="${act}" data-slot="${k}" data-v="${t}" data-k="${gk==='form'?'ft':'t'}${t}" aria-pressed="${on===t}"><i>${Draw.svg({[k]:{t,c:c||d.c[0],m:(t===on&&(gk==='form'?form.m:outfit?.[k]?.m))||d.m[0]}},{lite:1,box:Draw.box(k,t)})}</i><b>${d.n}</b>${d.ex?`<span class="small soft">${d.ex}</span>`:''}${off?`<span class="small soft">${cfg.temp<d.r[0]?'지금은 추움':'지금은 더움'}</span>`:''}</button>`;}).join('')}</div>`;
}
function editor(k){
  const x=outfit[k],l=lock[k]||{},u=useOf(k); let h='';
  if(OPTIONAL.includes(k))h+=`<div><h3>${SLOTS[k]} 사용</h3><div class="seg">${[['auto','자동'],['on','넣기'],['off','빼기']].map(([v,t])=>`<button data-act="use" data-slot="${k}" data-v="${v}" data-k="u${v}" aria-pressed="${u===v&&!(v==='auto'&&(l.c||l.t))}">${t}</button>`).join('')}</div></div>`;
  // 내 옷장만 쓸 때는 맨 앞, 아니면 색과 종류 다음에 둔다
  const mine=closet.filter(i=>i.slot===k), box=!mine.length?'':`<div><h3>내 옷장에 있는 ${SLOTS[k]} <span class="small soft num">${mine.length}벌</span></h3><div class="seg">${mine.map(i=>`<button class="opt" data-act="mine" data-v="${esc(i.id)}" data-k="m${esc(i.id)}" aria-pressed="${!!x&&l.c===i.c&&l.t===i.t&&l.m===i.m&&(!i.f||l.f===i.f)}"><i class="sw" style="width:22px;height:22px;${fill(i.c)}"></i>${name(k,i)}${i.f?` ${FITS[k][i.f]}`:''}</button>`).join('')}</div></div>`;
  if(cfg.scope==='closet')h+=box;
  const cs=E.colorScores(k,outfit,cx(),closet).filter(c=>k!=='belt'||['black','dbrown','brown','camel','navy','burgundy','grey','beige','white'].includes(c.c)); let top=cs.slice(0,8); if(l.c&&!top.some(c=>c.c===l.c))top=[cs.find(c=>c.c===l.c),...top.slice(0,7)].filter(Boolean);
  h+=`<div><h3>색 <span class="small soft">숫자는 이 색으로 바꿨을 때의 점수</span></h3><div class="sws num">${(allc?cs:top).map(({c,v})=>`<button data-act="color" data-slot="${k}" data-v="${c}" data-k="c${c}" aria-pressed="${l.c===c}"><i style="${fill(c)}"></i><span>${cn(c,k,x?.t)}<br><b>${Math.round(v)}</b></span></button>`).join('')}</div>${cs.length>8?`<button class="btn quiet" style="padding-inline:0" data-act="allc" data-k="allc">${allc?'잘 맞는 색만 보기':`전체 ${cs.length}색 보기`}</button>`:''}</div>`;
  h+=`<div><h3>종류 <span class="small soft">${x&&!l.t?`지금 추천은 ${TYPES[k][x.t].n}`:''}</span></h3>${typePick(k,x?.t,l.t,x?.c,'type',k)}</div>`;
  if(x&&FITS[k])h+=`<div><h3>핏 <span class="small soft">숫자는 ${k==='bottom'?'지금 상체':'지금 하의'}와 맞춘 핏 점수</span></h3><div class="tiles fit num">${Object.keys(TYPES[k][x.t].fit).map(f=>`<button data-act="fit" data-slot="${k}" data-v="${f}" data-k="z${f}" aria-pressed="${l.f===f}"><i>${Draw.svg({[k]:{...x,f}},{lite:1,box:Draw.fitBox(k,x.t)})}</i><b>${FITS[k][f]}</b><span class="small soft">${Math.round(E.silOf({...outfit,[k]:{...x,f}},cx()).v*100)}${x.f===f&&!l.f?', 지금 추천':''}</span></button>`).join('')}</div></div>`;
  if(x)h+=`<div><h3>${matHead(k,x.t)} <span class="small soft">${TYPES[k][x.t].n} 기준</span></h3><div class="seg">${E.mats(k,x.t,x.c).map(m=>`<button data-act="mat" data-slot="${k}" data-v="${m}" data-k="s${m}" aria-pressed="${l.m===m}">${matName(k,x.t,m)}</button>`).join('')}</div></div>`;
  if(cfg.scope!=='closet')h+=box;
  return `<div class="edit" role="group" aria-label="${SLOTS[k]} 고르기">${h}<button class="btn shut" data-act="open" data-slot="${k}" data-k="x${k}">${SLOTS[k]} 접기</button></div>`;
}
function drawRows(){
  paint($('rows'),SID.map(k=>{const x=outfit[k],p=pinned(k),t=pinText(k),no=cfg.scope==='closet'&&x&&!closet.some(i=>i.slot===k&&i.c===x.c&&i.t===x.t&&i.m===x.m&&(!i.f||!x.f||i.f===x.f));
    return `<li class="${fresh.has(k)?'fresh':''}${open===k?' opened':''}" id="r-${k}"><div class="row"><button class="pick" data-act="open" data-slot="${k}" data-k="o${k}" aria-expanded="${open===k}"><i class="sw ${x?'':'none'}" style="${x?fill(x.c):''}"></i><span class="k">${SLOTS[k]}</span><span class="v">${x?`<b>${name(k,x)}</b><span>${FITS[k]?fitName(k,x)+', ':''}${x.m}${no?', 옷장에 없음':''}${t?`, ${t}`:''}</span>`:`<b>없음</b>${t?`<span>${t}</span>`:''}`}</span></button><button class="pinb" data-act="pin" data-slot="${k}" data-k="p${k}" aria-pressed="${p}" aria-label="${SLOTS[k]} ${p?'고정 풀기':'고정'}" title="${p?'고정 풀기':'고정'}">${PINI(p)}</button></div>${open===k?editor(k):''}</li>`;}).join(''));
  $('backb').disabled=!hist.length; $('clearb').hidden=!SID.some(pinned); fresh=new Set();
}
function drawWearBtn(){const w=wear.find(w=>w.d===today),same=w&&outfit&&JSON.stringify(strip(w.o))===JSON.stringify(strip(outfit))&&SID.every(k=>!w.o[k]?.f||w.o[k].f===outfit[k]?.f);$('wearb').textContent=same?'오늘 기록함':w?'오늘 기록 바꾸기':'오늘 이걸로 입기';$('wearb').disabled=!!same;}
const strip=o=>SID.map(k=>o[k]&&[o[k].t,o[k].c,o[k].m]);
function drawWhy(){
  const s=sc(), P=s.P, wt=Object.keys(P).reduce((a,k)=>a+E.W[k],0);
  const lines=[['outer','bottom'],['outer','top'],['top','bottom'],['bottom','shoes'],['scarf','outer'],['scarf','top']].filter(([a,b])=>outfit[a]&&outfit[b]).slice(0,5);
  const nr=s.nr, ref=nr.r.s==='look'?nr.r.n:nr.r.n;
  paint($('why'),`<div><p class="score num">${Math.round(s.v)}</p><p style="margin-top:12px">가장 가까운 레퍼런스는 ${nr.r.s==='look'?`<b>선호 ${esc(ref)}</b>`:`<b>${esc(ref)}</b> (<a href="${nr.r.u||SRC[nr.r.s].u}" target="_blank" rel="noopener">${pub(nr.r.s)}</a>)`}입니다. 색 배치가 ${Math.round(nr.s*100)}% 비슷합니다.</p>
  <ul class="bars num" style="margin-top:24px">${Object.keys(P).map(k=>`<li><span>${E.WN[k]}</span><span class="t"><i style="width:${(P[k]*100).toFixed(1)}%"></i></span><span>${(P[k]*E.W[k]*100/wt).toFixed(1)} / ${(E.W[k]*100/wt).toFixed(1)}</span></li>`).join('')}</ul></div>
  <div><h3 style="margin-bottom:10px">색 쌍마다 확인한 근거</h3><ul class="pairs">${lines.map(([a,b])=>{const A=outfit[a].c,B=outfit[b].c,p=E.pair(A,B);return `<li><span class="duo"><i style="${fill(A)}"></i><i style="${fill(B)}"></i></span><p><b>${SLOTS[a]}와 ${SLOTS[b]}</b>, ${cn(A,a,outfit[a].t)} & ${cn(B,b,outfit[b].t)}<br><span class="soft">${A===B?'같은 색입니다. 소재나 질감 차이로 구분합니다.':p.e?p.e.s.slice(0,4).map(s=>s==='look'?'선호 LOOK':`<a href="${s==='pin'?E.pinUrl(E.PIN[E.key(A,B)]):SRC[s].u}" target="_blank" rel="noopener">${s==='pin'?'Pinterest: 같은 색 쌍의 핀':pub(s)+': '+esc(SRC[s].t)}</a>`).join(', ')+(p.e.s.length>4?` 외 ${p.e.s.length-4}건`:''):'직접 근거로 삼은 출처가 없습니다. 색채 규칙 점수만 반영했습니다.'}</span></p></li>`;}).join('')}</ul></div>${whyFit()}`);
}
const srcLinks=a=>a.map(s=>`<a href="${SRC[s].u}" target="_blank" rel="noopener">${pub(s)}: ${esc(SRC[s].t)}</a>${SRC[s].k==='abs'?'(요약 확인)':''}`).join(', ');
function whyFit(){
  const f=E.silOf(outfit,cx()), up=Math.round(E.silRatio(outfit)*100);
  if(!f.known)return `<div class="wide"><h3>핏 짝</h3><p style="margin-top:8px">${f.u==='outer'?'아우터':'상의'}나 하의의 핏을 몰라서 짝을 보지 못했습니다. <a href="#closet">내 옷장</a> 목록에서 핏을 골라 주세요.</p></div>`;
  return `<div class="wide"><h3>핏 짝: ${SLOTS[f.u]} ${FITS[f.u][f.uf]} & 하의 ${FITS.bottom[f.b]} <span class="num">${Math.round(f.v*100)}점</span></h3>
  <div class="ratio num" role="img" aria-label="보이는 길이 비율, 위 ${up} 아래 ${100-up}"><span style="flex:${up}">위 ${up}</span><span style="flex:${100-up}">아래 ${100-up}</span></div>
  <p>${f.x}</p>${f.note.map(t=>`<p>${t}</p>`).join('')}<p class="small soft">근거: ${srcLinks(f.s)}. 비율은 어깨부터 발끝까지 보이는 길이를 평균 체형으로 어림한 값입니다.</p></div>`;
}
const card=(o,b,s,at)=>`<button class="card" ${at}>${Draw.svg(o,{lite:1})}<b>${esc(b)}</b><span>${esc(s)}</span></button>`;
let wt, wrun=0;
function later(){clearTimeout(wt);const id=++wrun;wt=setTimeout(()=>{week=[];const w=[...recent(''),{d:today,o:outfit}];let i=0;const step=()=>{if(id!==wrun)return;const d=addDays(today,i+1),fw=dayWx(d),o=make(lock,seed(d,0),d,w,fw?fw.mean:cfg.temp);w.push({d,o});week.push({d,o,t:fw?.mean});i++;$('week').innerHTML=week.map((q,j)=>card(q.o,and(E.title(q.o)),nice(q.d)+(q.t===undefined?'':`, 체감 ${q.t}도`),`data-act="day" data-v="${j}"`)).join('')+Array.from({length:6-i},()=>'<div class="card"><div class="hold"></div></div>').join('');if(i<6)setTimeout(step,20);};step();$('weeklead').textContent=(dayWx(today)?'날짜마다 예보된 체감온도에 맞추고, ':'지금 조건을 그대로 두고, ')+'고정한 항목은 지키면서 앞날과 겹치지 않게 고릅니다. 누르면 위에 펼칩니다.';},260);}
// 더 있으면 좋을 옷. 옷장이나 조건이 바뀔 때만 다시 계산한다
let wishKey='', wishL=[], wishRun=0;
const comma=n=>String(n).replace(/\B(?=(\d{3})+$)/g,',');
function drawWish(){
  const has2=closet.filter(i=>['outer','top','bottom','shoes'].includes(i.slot)).length>=3;
  const c=cx(), key=JSON.stringify([has2,c.temp,c.occ,c.style,c.skin,c.outer,closet.map(i=>i.slot+i.t+i.c+i.m)]); if(key===wishKey)return; wishKey=key; const id=++wishRun;
  if(!has2){wishL=[];$('wishlead').textContent='옷장에 아우터, 상의, 하의, 신발을 합쳐 3벌 이상 넣으면, 하나만 더 있어도 조합이 크게 늘어나는 옷을 골라 드립니다.';$('wish').innerHTML='';$('wishgo').hidden=false;return;}
  $('wishgo').hidden=true;$('wishlead').textContent=`내 옷장에 한 벌을 더할 때 새 조합이 많이 생기는 옷입니다. 가진 옷과 비슷한 것은 뒤로 미뤘습니다. 체감온도 ${c.temp}도, ${OCC[c.occ].n} 기준입니다. 누르면 내 옷과 맞춰 위에 펼칩니다.`;
  $('wish').innerHTML=Array.from({length:6},()=>'<li><div class="card"><div class="hold sq"></div></div></li>').join('');
  const w=E.wish(c,closet,E.hash(key)); let i=0;
  const step=()=>{if(id!==wishRun)return;const t=performance.now();while(i<w.jobs.length&&performance.now()-t<14)w.jobs[i++]();if(i<w.jobs.length)return setTimeout(step,12);
    wishL=w.pick(6);const line=x=>x.need?`지금 입을 ${SLOTS[x.slot]}${x.slot==='outer'||x.slot==='top'||x.slot==='bottom'?'가':'이'} 옷장에 없음`:x.gain>=1?`새 조합 약 ${comma(x.gain>=100?Math.round(x.gain/10)*10:Math.round(x.gain))}개`:'새 조합이 적음';
    $('wish').innerHTML=wishL.map((x,j)=>`<li><button class="card" data-act="wish" data-v="${j}" data-k="ws${j}"><i class="shot">${Draw.svg({[x.slot]:x},{lite:1,box:Draw.box(x.slot,x.t)})}</i><b>${name(x.slot,x)}</b><span>${x.m}, ${line(x)}</span><span class="soft">${(m=>m.length?'어울리는 내 옷: '+m.join(', '):'')(['outer','top','bottom','shoes'].filter(k=>x.mates[k]&&closet.some(q=>q.slot===k&&q.t===x.mates[k].t&&q.c===x.mates[k].c)).slice(0,2).map(k=>name(k,x.mates[k])))}</span></button><button class="btn quiet" data-act="got" data-v="${j}" data-k="wg${j}">옷장에 넣기</button></li>`).join('')||'<li class="soft">지금 옷장에 더할 옷을 찾지 못했습니다.</li>';};
  setTimeout(step,60);
}
// 핀터레스트 조합: 지금 기온에 맞는 것부터
let pinKey='';
function drawPins(){const t=cfg.temp;if(pinKey===String(t))return;pinKey=String(t);
  const off=p=>Object.entries(p.o).filter(([k])=>['outer','top','bottom','shoes'].includes(k)).reduce((s,[k,x])=>s+E.tempOff(TYPES[k][x.t],t),0)+(p.o.outer||t>16?0:4), L=E.PINS.map(p=>[off(p),p]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  $('pinlead').textContent=`남자 코디 핀과 공식 리포트에서 색이 부위별로 확인된 ${L.length}벌입니다. 체감온도 ${t}도에 맞는 것부터 놓았습니다. 누르면 위에 펼칩니다.`;
  $('pins').innerHTML=L.map(p=>`<div>${card(p.o,p.n,'',`data-act="pinfit" data-v="${p.id}" data-k="pf${p.id}"`)}<a class="src1" href="${p.u||SRC[p.s].u}" target="_blank" rel="noopener">${p.u?'핀 보기':'리포트 보기'}</a></div>`).join('');$('pins').scrollLeft=0;}
function drawToday(){drawLay();drawCond();drawRows();drawWearBtn();drawWhy();later();drawPins();drawWish();}
const top0=()=>$('v-today').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});

// 내 옷장
// 칸이나 종류를 바꾸면 그 종류에 흔한 색으로 맞춘다
function ownColor(){const own=TYPES[form.slot][form.t].c;if(!own.includes(form.c))form.c=own[0];}
function fixForm(){const T=TYPES[form.slot];if(!T[form.t])form.t=Object.keys(T)[0];if(!E.hasFit(form.slot,form.t,form.f))delete form.f;const cs=formColors();if(!cs.includes(form.c))form.c=cs[0];const M=E.mats(form.slot,form.t,form.c);if(!M.includes(form.m))form.m=M[0];}
const formColors=()=>{const T=TYPES[form.slot][form.t].c;return [...T,...E.CID.filter(c=>!T.includes(c)&&!COLORS[c].pat&&!COLORS[c].denim)];};
function drawForm(){const T=TYPES[form.slot];paint($('cform'),`<div class="field"><span>어떤 옷</span><div class="seg">${SID.map(k=>`<button type="button" data-act="fslot" data-v="${k}" data-k="f${k}" aria-pressed="${form.slot===k}">${SLOTS[k]}</button>`).join('')}</div></div>
<div class="field"><span>종류</span><div>${typePick(form.slot,form.t,form.t,form.c,'ftype','form')}</div></div>
${FITS[form.slot]?`<div class="field"><span>핏</span><div class="seg">${[['','모름'],...Object.keys(T[form.t].fit).map(f=>[f,FITS[form.slot][f]])].map(([f,t])=>`<button type="button" data-act="ffit" data-v="${f}" data-k="fz${f}" aria-pressed="${(form.f||'')===f}">${t}</button>`).join('')}</div></div>`:''}
<div class="field"><span>${matHead(form.slot,form.t)}</span><div class="seg">${E.mats(form.slot,form.t,form.c).map(m=>`<button type="button" data-act="fmat" data-v="${m}" data-k="fm${m}" aria-pressed="${form.m===m}">${matName(form.slot,form.t,m)}</button>`).join('')}</div></div>
<div class="field"><span>색</span><div>${E.isDenim(form.slot,form.t)?'<p class="small soft" style="margin-bottom:10px">한 걸음 떨어져서 봤을 때 가장 넓게 보이는 밝기로 고릅니다. 허벅지만 밝으면 워싱으로 표시합니다.</p>':''}<div class="sws">${formColors().map(c=>`<button type="button" data-act="fcolor" data-v="${c}" data-k="fc${c}" aria-pressed="${form.c===c}"><i style="${fill(c)}"></i>${cn(c,form.slot,form.t)}</button>`).join('')}</div></div></div>
<button type="button" class="btn on" data-act="add" data-k="add">${cn(form.c,form.slot,form.t)} ${T[form.t].n}${form.f?` ${FITS[form.slot][form.f]}`:''} 넣기</button>`);}
// 옷장 목록 한 칸: 하위 카테고리로 묶고, 그 안은 종류와 색 순서로 놓는다
function closetPart(k){
  const T=Object.keys(TYPES[k]),mine=closet.filter(i=>i.slot===k).sort((a,b)=>T.indexOf(a.t)-T.indexOf(b.t)||E.CID.indexOf(a.c)-E.CID.indexOf(b.c));
  const row=i=>`<li><i class="pic">${Draw.svg({[k]:i},{lite:1,box:Draw.box(k,i.t)})}</i><div><b>${name(k,i)}</b><span>${i.m}</span>${FITS[k]?`<select class="fits" data-fitof="${esc(i.id)}" data-k="q${esc(i.id)}" aria-label="${name(k,i)} 핏"><option value="">핏 모름</option>${Object.keys(TYPES[k][i.t].fit).map(f=>`<option value="${f}" ${i.f===f?'selected':''}>${FITS[k][f]}</option>`).join('')}</select>`:''}</div><button class="pinb" data-act="del" data-v="${esc(i.id)}" data-k="d${esc(i.id)}" aria-label="${name(k,i)} 빼기" title="빼기"><svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16"/></svg></button></li>`;
  const G=GROUPS[k]?Object.keys(GROUPS[k]).map(n=>[n,mine.filter(i=>TYPES[k][i.t].grp===n)]).filter(g=>g[1].length):[['',mine]];
  return `<div class="grp"><h3>${SLOTS[k]} <span class="soft num">${mine.length}</span></h3>${G.map(([n,a])=>`<div class="sub">${n?`<h4>${n} <span class="soft num">${a.length}</span></h4>`:''}<ul class="items">${a.map(row).join('')}</ul></div>`).join('')}</div>`;
}
function drawCloset(){drawForm();const note=cloud==='on'?'계정에 저장합니다. 다른 기기에서도 보입니다.':cloud==='wait'?'저장소에 연결하고 있습니다. 지금 넣은 옷은 이 브라우저에 먼저 남습니다.':'이 브라우저에 저장합니다. 로그인은 필요 없습니다.';
  const nof=closet.filter(i=>FITS[i.slot]&&!i.f).length;
  paint($('clist'),(nof?`<p style="margin-bottom:22px">핏을 모르는 옷이 ${nof}벌 있습니다. 옷마다 핏을 고르면 내 옷장만으로 고를 때도 핏 짝을 맞춥니다.</p>`:'')+(closet.length?SID.filter(k=>closet.some(i=>i.slot===k)).map(closetPart).join(''):`<div class="empty"><p>아직 넣은 옷이 없습니다. 자주 입는 상의 3벌, 하의 2벌, 신발 1켤레부터 넣어 보세요.</p></div>`)+`<div class="acts" style="margin-top:22px"><button class="btn" data-act="addfit" data-k="addfit">오늘 조합을 통째로 넣기</button></div><p class="small soft" style="margin-top:12px">${note}</p>`);}
function drawLog(){paint($('llist'),wear.length?`<ul class="log">${wear.slice(0,60).map(w=>`<li><div class="floor">${Draw.svg(w.o,{lite:1})}</div><b style="display:block;margin-top:8px">${and(E.title(w.o))}</b><span class="small soft num">${nice(w.d)}, ${w.temp}도</span><br><button class="btn quiet" data-act="unwear" data-v="${w.d}" data-k="w${w.d}">기록 지우기</button></li>`).join('')}</ul>`:'<div class="empty" style="margin-top:22px"><p>아직 기록이 없습니다. 오늘 화면에서 ‘오늘 이걸로 입기’를 누르면 여기에 쌓입니다.</p><a class="btn on" style="text-decoration:none" href="#today">오늘 조합 보기</a></div>');}
// 조합식
const WD={ref:'부위별 색 쌍이 출처에 있는지, 레퍼런스 착장 43벌과 색 배치가 가까운지 봅니다. 피해야 할 쌍은 22%를 깎습니다.',hue:'색상이 비슷하고 채도가 낮을수록 높습니다. (Schloss, Palmer 2011)',light:'아우터, 상의, 하의의 밝기 차이를 봅니다. 색은 다른데 구분이 안 되는 쌍은 낮춥니다.',mid:'완전히 맞춘 조합과 제각각인 조합을 모두 낮춥니다. 정점은 레퍼런스 43벌의 평균입니다. (Gray 외 2014)',point:'강한 색은 한 가지만, 작은 면적에 쓸 때 가장 높습니다.',fit:'상황에 맞는 격식, 기온, 소재 차이를 봅니다.',leather:'신발, 가방, 벨트의 가죽 색이 같은 계열인지 봅니다.',skin:'얼굴에 가까운 상의와 목도리만 봅니다. ‘모름’이면 계산에서 뺍니다.'};
function drawFormula(){
  $('weights').innerHTML=Object.entries(E.W).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<li><span class="p num">${v}</span><b>${E.WN[k]}</b><span class="soft">${WD[k]}</span></li>`).join('');
  $('facts').innerHTML=[[Object.keys(E.EV).length+'쌍','출처에서 확인한 색 쌍'],['43벌','부위별 색을 확인한 레퍼런스 착장. 선호 LOOK 7벌, 매체 15벌, 핀터레스트 21벌'],['66','출처를 빼고 채점한 선호 LOOK과 매체 착장의 평균 백분위. 무작위면 50'],['42','같은 방법으로 채점한 핀터레스트 착장의 평균 백분위']].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('');
  const L=Object.entries(SRC);$('nsrc').textContent=L.length;
  $('srcs').innerHTML=L.map(([k,s])=>`<li><b>${s.u?`<a href="${s.u}" target="_blank" rel="noopener">${esc(s.t)}</a>`:esc(s.t)}</b><br><span class="small soft">${s.by?esc(s.by)+'. ':''}${s.k==='abs'||s.k==='pin'?'요약 확인. ':s.k==='look'?'직접 보내 준 자료. ':'원문 확인. '}</span><br><span class="small">${esc(s.use)}</span></li>`).join('');
  $('fits').innerHTML=Object.entries(E.PAIRF).sort((a,b)=>b[1].v-a[1].v).map(([k,p])=>{const [u,b]=k.split('|');return `<li><i>${Draw.svg({top:{t:'sweat',c:'navy',m:TYPES.top.sweat.m[0],f:u},bottom:{t:'chino',c:'beige',m:TYPES.bottom.chino.m[0],f:b}},{lite:1,box:'84 10 572 900'})}</i><div><b>${FITS.top[u]} & ${FITS.bottom[b]} <span class="num">${Math.round(p.v*100)}</span></b><p>${p.x}</p><p class="small soft">${srcLinks(p.s)}</p></div></li>`;}).join('');
  drawPartner();
}
function drawPartner(){
  const cs=E.CID.filter(c=>!COLORS[c].pat);paint($('pcol'),cs.map(c=>`<button data-act="pcol" data-v="${c}" data-k="pc${c}" aria-pressed="${pcol===c}"><i style="${fill(c)}"></i>${COLORS[c].n}</button>`).join(''));
  const a=cs.filter(c=>c!==pcol&&E.EV[E.key(c,pcol)]).map(c=>[c,E.EV[E.key(c,pcol)]]).sort((x,y)=>y[1].w-x[1].w),mx=a[0]?.[1].w||1;
  $('plist').innerHTML=a.map(([c,e])=>`<li><i class="sw" style="${fill(c)}"></i><div><b>${COLORS[pcol].n} & ${COLORS[c].n}</b><span style="display:block;height:8px;background:var(--ink);width:${(e.w/mx*100).toFixed(0)}%;margin:4px 0"></span><span class="small soft">${e.s.map(s=>s==='look'?'선호 LOOK':pub(s)).filter((v,i,q)=>q.indexOf(v)===i).join(', ')}</span></div></li>`).join('')||'<li>모아 둔 출처에 이 색의 짝이 없습니다.</li>';
}
let tt; function toast(t,undo){const e=$('toast');e.innerHTML='';const s=document.createElement('span');s.textContent=t;e.append(s);if(undo){const b=document.createElement('button');b.textContent='되돌리기';b.onclick=()=>{e.hidden=true;undo();};e.append(b);}e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,6000);}

// ---------- 이동과 입력 ----------
const view=()=>{const h=location.hash.slice(1);return ['closet','log','formula'].includes(h)?h:'today';};
function route(){const v=view();for(const k of['today','closet','log','formula'])$('v-'+k).hidden=k!==v;document.querySelectorAll('nav a').forEach(a=>a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(v==='closet')drawCloset();if(v==='log')drawLog();if(v==='formula')drawFormula();if(v==='today'&&outfit){drawCond();drawWish();}scrollTo(0,0);}
addEventListener('hashchange',()=>{takeLink();route();});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){touched=true;act[b.dataset.act]?.(b.dataset);return;}
  const g=e.target.closest('#lay [data-slot]');if(g){open=g.dataset.slot;allc=false;grp={};drawRows();$('r-'+open).scrollIntoView({block:innerWidth<680?'start':'nearest',behavior:'smooth'});}});
document.addEventListener('input',e=>{if(e.target.id==='temp'){$('tout').lastChild.textContent=' '+e.target.value+'도';$('tnote').textContent=BANDS.find(b=>+e.target.value<=b[0])[1];}});
document.addEventListener('change',e=>{if(e.target.id==='temp'){touched=true;cfg.temp=+e.target.value;cfg.asked=1;cfg.auto=0;roll();}if(e.target.dataset.fitof){touched=true;setItemFit(e.target.dataset.fitof,e.target.value);drawCloset();}if(e.target.id==='city'){touched=true;if(e.target.value!=='me'){cfg.loc=e.target.value;cfg.auto=1;save();drawCond();loadWx();}}});
document.addEventListener('toggle',e=>{if(e.target.matches?.('details.more'))more=e.target.open;},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(ymd(new Date())!==today){today=ymd(new Date());lock={};n=0;hist=[];outfit=null;touched=false;roll(false);}loadWx();});

function start(d){
  try{const l=JSON.parse(localStorage.getItem(LS)||'null');if(l){takeState(l.s);pend={closet:l.pend?.closet||{},wear:l.pend?.wear||{}};closet=readCloset(l.closet||[]);wear=readWear((l.wear||[]).map(w=>({...w,id:w.d})));}}catch{}
  if(outfit&&!outfit.top.f&&!outfit.bottom.f)outfit=dressed(outfit);
  if(d?.s){takeState(d.s);open=SLOTS[d.open]?d.open:null;more=!!d.more;if(d.form&&TYPES[d.form.slot]){form=d.form;fixForm();}touched=!!d.touched;}
  $('looks').innerHTML=E.LOOKS.map(l=>card(l.o,and(E.title(l.o)),l.n,`data-act="look" data-v="${l.id}"`)).join('');
  if(WEB){try{const w=JSON.parse(localStorage.getItem(LS+'-wx')||'null');if(w?.days&&typeof w.key==='string')wx=w;}catch{}useWx();}
  if(outfit)drawToday();else roll(false); takeLink(); route(); connect(); loadWx(); if(WEB&&cfg.loc==='me')locate(true);
}
window.claude?.hot?.snapshot(()=>({s:cur(),open,more,form,touched}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
}
