// Copyright (c) 2026 Michael Behrmann. Alle Rechte vorbehalten. Siehe LICENSE.
{
const AV=window.AVATARE;
const oldNames=g=>{g?.pl?.forEach(p=>{if(p.k==='bot'&&['Kenji','Ren','Yuki','Hana','Karl','Heinz','Erna','Helga'].includes(p.name))p.name=AV[p.av].name});return g};
// Bilder schon auf der Startseite holen und entpacken, damit der Tisch in einem Zug erscheint
const lager={},hol=u=>lager[u]??=(()=>{const i=new Image();if(!u.includes('avatar'))i.fetchPriority='low';i.src=u;return {i,p:i.decode().catch(()=>{}).then(()=>lager[u].da=true)}})();
const TISCH=AV.map(a=>a.src).concat(['manfred.svg?v=19','tisch.webp?v=16','stube.webp','whisky.webp?v=15','zigarre.webp?v=13','noten.webp','rauch.webp'].map(b=>'bilder/'+b)),blatt=()=>`bilder/deck-${dkDe?'de':'fr2'}.webp?v=16`;
let gezeigt=false;
function zeigen(){if(gezeigt)return;const g=$('game'),alle=[...TISCH,blatt()].map(hol);if(alle.every(x=>x.da)){gezeigt=true;g.classList.remove('laedt');return}
  if(g.classList.contains('laedt'))return;g.classList.add('laedt');const auf=()=>{gezeigt=true;g.classList.remove('laedt')};Promise.all(alle.map(x=>x.p)).then(auf);setTimeout(auf,4000)}
const RING=['#ffc83d','#5cc8ff','#8be28b','#ff9ad0'],LN=['Leicht','Mittel','Schwer'];
const DE=[0,1,2,3].map(i=>`<i class="su" style="--s:${i}"></i>`);
let SYM,RN,GN,SU,RL;
let dkDe=false;
function setDeck(){const de=dkDe=V?.dk!=null?V.dk===1:(Net.join?false:set.deck==='de');SU=de?['Schellen','Rot','Grün','Eichel']:['Karo','Herz','Pik','Kreuz'];GN=[...SU,'Grand','Null'];RL=['7','8','9',de?'Ober':'Dame','König','10',de?'Daus':'Ass',de?'Unter':'Bube'];RN=['7','8','9',de?'O':'D','K','10',de?'D':'A',de?'U':'B'];SYM=de?DE:['♦\uFE0E','♥\uFE0E','♠\uFE0E','♣\uFE0E']}
const dt=t=>!dkDe?t:t.replace(/Kreuz-Bube/g,'Eichel-Unter').replace(/Buben/g,'Unter').replace(/Bube/g,'Unter').replace(/Dame/g,'Ober').replace(/Ass/g,'Daus').replace(/Kreuz/g,'Eichel').replace(/Pik/g,'Grün').replace(/Herz/g,'Rot').replace(/Karo/g,'Schellen');
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),uid=()=>Math.random().toString(36).slice(2,10);
const store={get(k){try{return JSON.parse(localStorage.getItem('skat.'+k))}catch{return null}},set(k,v){try{v===null?localStorage.removeItem('skat.'+k):localStorage.setItem('skat.'+k,JSON.stringify(v))}catch{}}};
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,clean=s=>String(s??'').replace(/[\u0000-\u001f\u200b-\u202e]/g,'').trim().slice(0,14);
let set={name:'',av:1,mode:SkatRaum.eingeladen?'net':'solo',n:3,level:1,rounds:12,more:1,opp:[0,2,3],deck:'fr2',speed:900,rid:uid(),sp:0,mn:3,mr:5,...store.get('set')};
set.regeln=MAU.pruefe(set.regeln);
if(set.deck!=='de')set.deck='fr2';
if(SkatRaum.eingeladen||!set.mw){set.mode='net';set.mw=1}
if(!set.mv){set.mv=1;set.more=3}
const saveSet=()=>store.set('set',set);
// Spiel: 0 Skat, 1 Mau-Mau. gefragt: ob nach dem Öffnen schon ein Spiel gewählt ist
let gefragt,bube=null,vormau=false,lern=false;
const sn=()=>set.sp?set.mn:set.n,ablage=sp=>sp?'mau':'game',sname=sp=>sp?'Mau-Mau':'Skat';
let G=null,V=null,timer=null,ff=false,sel=[],gs=null,opt={},handMode=false,lastKey=null,lastT='',tip=null,taken=[];
// Skatkarten, die offen in der Mitte liegen und noch nicht angetippt wurden
const openSk=()=>V?.ph==='drop'&&V.act[V.w]===V.me?(V.x.sk||[]).filter(c=>!taken.includes(c)):[];

// ---------- Spielleitung (läuft auf dem Gerät des Gastgebers) ----------
const bot=(i,used)=>{let a=used;return {name:AV[a].name,av:a,k:'bot'}};
function newGame(net){store.set('zu',null);
  const me={name:clean(set.name)||'Spieler',av:set.av,k:'me'},pl=[me],free=[0,1,2,3].filter(a=>a!==set.av);
  if(net)for(let i=1;i<4;i++)pl.push({name:'',av:0,k:'open'});
  else for(let i=0;i<sn()-1;i++)pl.push(bot(i,set.opp[i]));
  G={tid:uid(),net,cfg:{n:net?4:sn(),level:set.level,rounds:set.sp?set.mr:set.rounds,deck:set.deck,...set.sp?{sp:1,r:{...set.regeln}}:{}},code:net?SkatRaum.neu():null,t0:Date.now(),pl,no:0,dealer:0,list:[],key:0,D:null,ph:net?'lobby':'bid'};
  if(!net)newDeal();}
function newDeal(){const n=G.cfg.n;if(G.no)G.dealer=(G.dealer+1)%n;else G.dealer=Math.random()*n|0;G.no++;
  if(G.cfg.sp){G.D=MAU.geben(n,G.dealer,G.cfg.r);G.ph='mau';G.key++;return}
  const d=deal();
  const act=n===3?[1,2,3].map(i=>(G.dealer+i)%n):[1,2,3].map(i=>(G.dealer+i)%n);
  G.D={act,o:d.h.map(h=>h.slice()),h:d.h,sk:d.skat,b:newBid(),say:['','',''],lim:[],a:null,d:null,S:null,lt:null,res:null,rdy:[],pt:null};G.ph='bid';G.key++}
// Tisch zurücksetzen: Spielstand weg, alle Menschen behalten ihren Platz, auch wer gerade nicht verbunden ist
function reset(){if(!G?.net)return;clearTimeout(timer);ff=hold=false;const pl=G.pl.filter(p=>p.k==='me'||p.rid);
  pl.forEach(p=>{if(p.k==='bot'){p.k='net';p.off=true}if(p.k==='net')p.st=true});while(pl.length<4)pl.push({name:'',av:0,k:'open'});
  G.pl=pl;Object.assign(G,{cfg:{...G.cfg,n:4},t0:Date.now(),no:0,dealer:0,list:[],D:null,ph:'lobby',key:G.key+1});changed()}
const actorPos=()=>G.ph==='bid'?bidActor(G.D.b):G.ph==='hand'||G.ph==='drop'?G.D.d:G.ph==='play'?turnOf(G.D.S):-1;
const actor=()=>{if(G.cfg.sp)return G.ph==='mau'?G.D.w:-1;const p=actorPos();return p<0?-1:G.D.act[p]};
const sees=(a)=>a.ouv;
function finish(up){const D=G.D,a=D.a,S=D.S;let r;
  if(a){r=up?score({...a},a.g===5?0:31,1,10):score(a,S.eyes,S.dt,S.n);if(up){r.won=false;r.pts=-2*r.value;r.up=true}
    D.res={...r,eyes:S.eyes,dt:S.dt};G.list.push([`${a.g}${a.hand?1:0}${a.sa?1:0}${a.swa?1:0}${a.ouv?1:0}`,D.act[D.d],r.pts])}
  else{D.res={pass:true};G.list.push(['-',-1,0])}
  G.ph='end'}
const lastDeal=()=>G.cfg.sp?G.cfg.rounds>0?G.no>=G.cfg.rounds:G.cfg.rounds<0&&Math.max(...MAU.summen(G.cfg.n,G.list))>=-G.cfg.rounds:G.cfg.rounds>0&&G.no>=G.cfg.rounds*G.cfg.n;
function apply(pi,x){ // Zug von Spieler pi prüfen und ausführen
  const D=G.D;if(!D||!x)return false;
  if(G.cfg.sp&&G.ph==='mau'){if(x.no!==G.no||x.k!=='mau'&&x.key!==G.key||!MAU.zug(D,pi,x,G.cfg.r))return false;
    if(D.res){G.list.push({w:D.res.w,x:D.res.x,p:D.res.pt});G.ph='end'}G.key++;return true}
  if(x.k==='claim'){const p=D.act.indexOf(pi),S=D.S;if(p<0||x.no!==G.no||!['play','trick'].includes(G.ph)||finished(S,D.a)||!int(x.kind,0,2)||(x.kind===0)!==(D.a.g===5))return false;
    const r=claim(S,D.a,p,x.kind);if(!r){D.nx=pi;G.key++;return true}
    D.pt=null;D.res={...r.sc,eyes:r.fin,dt:S.dt,cl:{by:p,kind:x.kind,ok:r.ok,ref:r.ref,e:r.eyes,n:S.h[p].length}};D.left=S.h.map(h=>h.slice());
    G.list.push([`${D.a.g}${D.a.hand?1:0}${D.a.sa?1:0}${D.a.swa?1:0}${D.a.ouv?1:0}`,D.act[D.d],r.sc.pts]);G.ph='end';G.key++;return true}
  if(x.key!==G.key)return false;D.nx=-1;
  if(G.ph==='end'){if(x.k!=='next'||D.rdy.includes(pi))return false;D.rdy.push(pi);
    if(G.pl.every((p,i)=>p.k==='bot'||D.rdy.includes(i))){if(lastDeal()){G.ph='over';G.key++}else newDeal()}return true}
  if(pi!==actor())return false;const p=actorPos(),b=D.b;
  if(G.ph==='bid'){if(x.k!=='bid')return false;const v=x.v;
    if(b.stage<3&&b.turn==='call'){if(v!==false&&!(BIDS.includes(v)&&v>b.val))return false}else if(v!==true&&v!==false)return false;
    D.say[p]=v===false?'Passe':v===true?'Ja':'Ja';bidAct(b,v);G.key++;
    if(b.win===-1)finish();else if(b.win!==null){D.d=b.win;G.ph='hand'}return true}
  const h=D.h[p];
  if(G.ph==='hand'){
    if(x.k==='skat'){D.h[p]=[...h,...D.sk];G.ph='drop';G.key++;return true}
    if(x.k!=='hand'||!int(x.g,0,5))return false;const nu=x.g===5,ouv=!!x.ouv,swa=!nu&&(!!x.swa||ouv),sa=!nu&&(!!x.sa||swa);
    if(nu&&nullVal(true,ouv)<b.val)return false;
    startPlay({g:x.g,hand:true,sa,swa,ouv,bid:b.val,cards:[...h,...D.sk]});return true}
  if(G.ph==='drop'){const dr=x.drop;if(x.k!=='drop'||!int(x.g,0,5)||!Array.isArray(dr)||dr.length!==2||dr[0]===dr[1]||!dr.every(c=>h.includes(c)))return false;
    const nu=x.g===5,ouv=nu&&!!x.ouv;if(nu&&nullVal(false,ouv)<b.val)return false;
    const cards=h.slice();D.h[p]=h.filter(c=>!dr.includes(c));D.sk=dr.slice();startPlay({g:x.g,hand:false,sa:false,swa:false,ouv,bid:b.val,cards});return true}
  if(G.ph==='play'){const S=D.S;
    if(x.k==='up'){if(p!==S.d||S.h[p].length<9)return false;finish(true);G.key++;return true}
    if(x.k!=='card'||!legal(S.h[p],S.t,S.g).includes(x.c))return false;
    if(p===S.d)S.dp.push(x.c);const r=play(S,x.c);if(r){D.lt=r;D.pt=r;G.ph='trick'}G.key++;return true}
  return false}
function startPlay(a){const D=G.D;D.a=a;D.S=startS(D.h,D.d,a.g,D.sk);D.say=['','',''];G.ph='play';G.key++}
function botAct(ms){const D=G.D,p=actorPos(),b=D.b,lv=G.cfg.level,key=G.key;
  if(G.ph==='bid'){const L=D.lim[p]??=botLimit(D.h[p],p,lv).lim;
    return {key,k:'bid',v:b.stage===3?L>=18:b.turn==='call'?(nextBid(b.val)<=L?nextBid(b.val):false):b.val<=L}}
  if(G.ph==='hand'){const h=botHand(D.h[p],p,b.val,lv);return h?{key,k:'hand',g:h.g}:{key,k:'skat'}}
  if(G.ph==='drop'){const x=botDeclare(D.h[p],p,b.val,lv);return {key,k:'drop',g:x.g,ouv:x.ouv,drop:x.drop}}
  if(p===D.d&&lv>0&&!G.tr&&botClaims(D.S))return {k:'claim',no:G.no,kind:D.a.g===5?0:1};
  return {key,k:'card',c:botPlay(D.S,D.a,lv,ms)}}
let hold=false;
function loop(){clearTimeout(timer);if(!G||!G.D||hold)return;
  if(G.cfg.sp){if(G.ph==='mau'&&G.pl[G.D.w].k==='bot'){const q=G.D.offen,wart=q>=0&&['me','net'].includes(G.pl[q].k)&&!G.pl[q].off; // Zeit lassen, um „Mau“ zu sagen
      timer=setTimeout(()=>{const w=G.D.w,x=MAU.computer(G.D,G.cfg.r,G.cfg.level);apply(w,{...x,no:G.no,key:G.key});changed()},wart?Math.max(2600,set.speed):set.speed*1.15)}return}
  if(G.tr&&G.tr.st!=='spiel')return;
  if(!G.tr&&G.ph==='play'&&G.D.a.g===5&&G.cfg.level>0&&G.pl[G.D.act[G.D.d]].k==='bot'&&botClaims(G.D.S)){timer=setTimeout(()=>{apply(G.D.act[G.D.d],{k:'claim',no:G.no,kind:0});changed()},ff?90:set.speed*1.5);return}
  if(G.ph==='trick'){timer=setTimeout(()=>{G.D.pt=null;G.ph=finished(G.D.S,G.D.a)?'play':'play';if(finished(G.D.S,G.D.a))finish();G.key++;changed()},ff?90:set.speed*1.5);return}
  const a=actor();if(a>=0&&G.pl[a].k==='bot')timer=setTimeout(()=>{const x=botAct(ff?60:350);if(!apply(a,x)){ // Sicherheitsnetz
      const S=G.D.S;if(G.ph==='play')apply(a,{key:G.key,k:'card',c:legal(S.h[actorPos()],S.t,S.g)[0]});else if(G.ph==='drop')apply(a,{key:G.key,k:'drop',g:4,drop:G.D.h[actorPos()].slice(0,2)});else apply(a,{key:G.key,k:G.ph==='bid'?'bid':'skat',v:false})}
    changed()},ff?30:G.ph==='bid'?set.speed*.8:G.ph==='play'&&!G.D.S.n&&!G.D.S.t.length?set.speed*2.8:set.speed)}
function totals(n,list){const t=Array.from({length:n},()=>[0,0,0]);for(const [k,p,v] of list)if(p>=0){t[p][0]+=v;t[p][v>0?1:2]++}return t}
function sichtMau(o){const D=G.D,c=G.cfg;Object.assign(o,{sp:1,r:c.r,lo:G.list.length-o.ls.length,tt:MAU.summen(c.n,G.list),sg:G.pl.map((_,i)=>G.list.filter(e=>e.w===i).length)});
  if(D)Object.assign(o,{w:D.w,ab:D.ab,top:D.ab.slice(-3),f:D.f,zug:D.zug,aus:D.aus,gez:D.gez,ri:D.ri,cnt:D.h.map(h=>h.length),st:D.st.length,mau:D.mau,off:D.offen,say:D.say,neu:D.neu,rdy:D.rdy,ld_:lastDeal()?1:0,...D.res?{res:D.res,hh:D.h}:{}});return o}
function view(){const D=G.D,c=G.cfg,o={tid:G.tid,t0:G.t0||0,dk:G.net?(c.deck==='de'?1:0):null,n:c.n,lv:c.level,rd:c.rounds,pl:G.pl.map(p=>[p.name,p.av,p.k[0],p.off?1:0]),ph:G.ph,key:G.key,no:G.no,ls:G.list.slice(-60),tt:c.sp?[]:totals(c.n,G.list)};
  if(c.sp)return sichtMau(o);
  if(!D)return o;const S=D.S,p=G.ph==='frage'?D.p:actorPos();
  Object.assign(o,{dl:G.dealer,act:D.act,w:p,b:[D.b.call,D.b.hear,D.b.val,D.b.turn==='call'?0:1,D.b.stage],say:D.say,cnt:(S?S.h:D.h).map(h=>h.length),d:D.d,rdy:D.rdy,nx:D.nx??-1,ld_:lastDeal()?1:0});
  if(S){const {cards,...a}=D.a;Object.assign(o,{a,t:D.pt?D.pt.cards:S.t,ld:D.pt?D.pt.lead:S.lead,tw:D.pt?D.pt.w:-1,lt:D.lt&&{c:D.lt.cards,l:D.lt.lead,w:D.lt.w},dt:S.dt,nt:S.n,sn:S.seen,v:S.v,pe:S.eyes-skEyes(S.sk),dp:S.dp,oh:D.a.ouv?S.h[S.d]:null})}
  if(D.res)Object.assign(o,{res:D.res,lf:D.left||null,oc:D.o,sk:D.sk,c12:D.a?D.a.cards:null});
  return o}
function priv(pi){const D=G.D;if(!D)return {};if(G.cfg.sp)return D.h[pi]?{h:D.h[pi],nur:D.w===pi?D.nur:-1}:{};const p=D.act.indexOf(pi);if(p<0)return {};const S=D.S,d=p===D.d;
  return {h:(S?S.h:D.h)[p],sk:d&&(G.ph==='drop'||(D.a&&!D.a.hand))?D.sk:null,c12:d&&D.a&&!D.a.hand?D.a.cards:null}}
function changed(){if(G.tr)lernStand();V={...view(),me:0,x:priv(0)};if(G.tr)V.tr={...G.tr};else{store.set(ablage(G.cfg.sp),G);store.set('akt',ablage(G.cfg.sp))}if(G.net)Net.publish();render();loop()}
function act(x){x={key:V.key,...x};if(V.me===0&&G){if(apply(0,x))changed()}else Net.send(x)}

// ---------- Live-Verbindung: Raum aller, die die Seite offen haben ----------
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),EC={name:'ECDH',namedCurve:'P-256'};
const FRISCH=12*36e5;
const Net={einl:null,room:null,state:'wait',kp:null,pk:null,keys:{},join:null,seq:0,busy:false,again:false,gone:0,
  async init(){try{const r=await window.claude?.use?.('room');if(!r){this.state='none';render();return}
      this.kp=await crypto.subtle.generateKey(EC,false,['deriveKey']);this.pk=b64(await crypto.subtle.exportKey('raw',this.kp.publicKey));
      this.room=r;this.state='ok';r.onPeers(()=>this.peers(),()=>{this.state='none';render()});r.onConnection(c=>{this.conn=c;render()},()=>{});
      if(G?.net)this.publish();else if(this.join)this.enter(this.join.tid);render()}catch(e){this.state='none';render()}},
  async key(pk){return this.keys[pk]??=await crypto.subtle.deriveKey({name:'ECDH',public:await crypto.subtle.importKey('raw',ub(pk),EC,false,[])},this.kp.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])},
  async enc(pk,o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await this.key(pk),new TextEncoder().encode(JSON.stringify(o)));return b64(iv)+'.'+b64(c)},
  async dec(pk,s){const [i,c]=s.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub(i)},await this.key(pk),ub(c))))},
  da(){if(!this.room)return;const w=set.mode==='net'||G?.net||this.join?{n:clean(set.name)||'Ohne Namen',a:set.av}:null;this.room.presence({w}).catch(()=>{})},
  leute(){return (this.room?.peers()??[]).filter(p=>!p.sameTab&&p.presence.w&&typeof p.presence.w==='object').map(p=>[clean(p.presence.w.n)||'Ohne Namen',int(p.presence.w.a,0,3)?p.presence.w.a:0])},
  offen(){return this.tables().filter(p=>p.presence.t.v.ph==='lobby'&&Array.isArray(p.presence.t.v.pl)&&p.presence.t.v.pl.some(q=>q[2]==='o')).sort((a,b)=>(a.presence.t.v.t0-b.presence.t.v.t0)||(a.presence.t.v.tid<b.presence.t.v.tid?-1:1))},
  tables(){return (this.room?.peers()??[]).filter(p=>!p.sameTab&&p.presence.t?.v&&typeof p.presence.t.v.tid==='string')},
  async publish(){if(!this.room||!G?.net)return;if(this.busy){this.again=true;return}this.busy=true;
    do{this.again=false;try{const v=view(),x={};for(let i=1;i<G.pl.length;i++){const p=G.pl[i];if(p.k==='net'&&p.pk&&!p.off)x[i]=await this.enc(p.pk,{key:v.key,...priv(i)})}
        while(JSON.stringify(v).length+JSON.stringify(x).length>9000&&v.ls.length)v.ls=v.ls.slice(Math.ceil(v.ls.length/4));if(v.sp)v.lo=G.list.length-v.ls.length;
        if(G?.net)await this.room.presence({t:{v,x,pk:this.pk}})}catch(e){console.error(e)}}while(this.again);this.busy=false},
  close(){this.room?.presence({t:null,j:null}).catch(()=>{})},
  enter(tid){this.gone=0;this.join={tid,code:SkatRaum.code,t:Date.now()};store.set('join',this.join);store.set('platz',tid);this.room.presence({j:{to:tid,rid:set.rid,name:clean(set.name)||'Gast',av:set.av,pk:this.pk}});this.peers()},
  leave(){this.last=null;store.set('letzter',{code:this.join?.code||this.einl?.code,t:Date.now()});this.join=null;this.einl=null;V=null;store.set('join',null);store.set('einl',null);this.close();render()},
  // Welcher Tisch wird gerade gebraucht?
  raumcode(){if(G?.tr)return null;return G?.net?G.code:this.join?this.join.code:set.mode==='net'&&this.einl?this.einl.code:null},
  lade(code){this.full=false;this.last=null;this.join=null;this.einl={code,t:Date.now(),seit:Date.now()};store.set('join',null);store.set('einl',this.einl);set.mode='net';saveSet();setTimeout(()=>{if(!V)render()},9000);render()},
  async send(x){const t=this.host;if(!t)return;tip=null;const a=await this.enc(t.pk,x);await this.room.presence({j:{to:this.join.tid,rid:set.rid,name:clean(set.name)||'Gast',av:set.av,pk:this.pk,a}})},
  async peers(){if(G?.tr)return;
    // Haben zwei gleichzeitig einen Tisch eröffnet, bleibt der ältere, der andere setzt sich dazu
    if(G?.net&&G.ph==='lobby'){const a=this.offen()[0]?.presence.t.v;if(a&&(a.t0<G.t0||a.t0===G.t0&&a.tid<G.tid)){store.set(ablage(G.cfg.sp),null);G=null;V=null;await this.room.presence({t:null});this.last=null;this.enter(a.tid);return}}
    if(G?.net){await this.hostSide();return}
    if(this.join){await this.guestSide();return}
    if(this.einl&&set.mode==='net'&&clean(set.name)&&!this.warteName){const a=this.offen()[0]||this.tables().find(p=>p.presence.t.v.tid===store.get('platz'));if(a){this.last=null;this.full=false;this.enter(a.presence.t.v.tid);return}}
    render()},
  async hostSide(){let ch=false;const here=(this.room.peers()).filter(p=>!p.sameTab&&p.presence.j?.to===G.tid);
    for(const p of here){const j=p.presence.j;if(typeof j.rid!=='string'||typeof j.pk!=='string')continue;
      let i=G.pl.findIndex(q=>q.rid===j.rid);
      if(i<0){if(G.ph!=='lobby')continue;i=G.pl.findIndex(q=>q.k==='open');if(i<0)continue;G.pl[i]={k:'net',rid:j.rid};ch=true}
      const q=G.pl[i];if(q.pk!==j.pk||q.off||q.k==='bot'){Object.assign(q,{pk:j.pk,off:false,k:'net',name:clean(j.name)||'Gast',av:int(j.av,0,3)?j.av:0});ch=true}
      if(typeof j.a==='string'&&q.la!==j.a){q.la=j.a;try{const x=await this.dec(q.pk,j.a);if(G&&apply(i,x))ch=true}catch(e){}}}
    G?.pl.forEach(q=>{if(q.k==='net'&&!q.off&&!here.some(p=>p.presence.j.rid===q.rid)){if(G.ph==='lobby'&&!q.st){delete q.rid;q.k='open';q.name=''}else q.off=true;ch=true}});
    if(ch&&G)changed()},
  async guestSide(){const p=this.tables().find(p=>p.presence.t.v.tid===this.join.tid);
    if(!p&&(!V||V.ph==='lobby')){const a=this.offen()[0];if(a){this.last=null;this.enter(a.presence.t.v.tid);return}}
    if(!p){if(!this.gone)this.gone=Date.now();setTimeout(()=>render(),4000);render();return}this.gone=0;
    const t=p.presence.t;this.host=t;const s=JSON.stringify([t.v.key,t.x,t.v.pl,t.v.rdy]);if(s===this.last){return}this.last=s;
    let me=-1,x={};for(const i in t.x)try{x=await this.dec(t.pk,t.x[i]);me=+i;break}catch(e){}
    if(!this.join)return;if(me<0&&t.v.ph!=='lobby'){this.full=true}else this.full=false;V={...safeV(t.v),me,x};render()}};
// Daten anderer Geräte prüfen, bevor sie angezeigt werden
function safeV(v){v=JSON.parse(JSON.stringify(v));v.pl=(v.pl||[]).slice(0,4).map(p=>[clean(p[0]),int(p[1],0,3)?p[1]:0,String(p[2])[0],p[3]?1:0]);v.say=(v.say||[]).map(s=>clean(s));
  const num=o=>{for(const k in o){const w=o[k];if(k==='pl'||k==='say'||k==='tid'||k==='ph')continue;if(w&&typeof w==='object')num(w);else if(typeof w==='string')o[k]=w.replace(/[^0-9-]/g,'')}};num(v);if(v.sp)v.r=MAU.pruefe(v.r);return v}

// ---------- Anzeige ----------
const card=(c,cls='',attr='',tag='div',st='')=>`<${tag} class="card ${cls}" ${attr} style="--r:${c&7};--s:${c>>3};${st}" ${tag==='div'?'role="img" ':''}aria-label="${SU[c>>3]} ${RL[c&7]}"></${tag}>`;
const img=(a,cls='av',st='')=>`<img class="${cls}" src="${AV[a].src}" alt="${AV[a].name}" style="${st}" decoding="sync">`;
const sortH=(h,g)=>{const G2=g??4;const k=c=>g===5?(c>>3)*50+NRANK[c&7]:(FS[G2][c]===4?1000:[0,2,1,3][c>>3]*100)+ST[G2][c];return h.slice().sort((a,b)=>k(b)-k(a))};
const gname=a=>a.g===5?`Null${a.ouv?' ouvert':''}${a.hand?' Hand':''}`:`${GN[a.g]}${a.ouv?' ouvert':a.hand?' Hand':''}${a.swa&&!a.ouv?', Schwarz angesagt':a.sa&&!a.ouv?', Schneider angesagt':''}`;
const seg=(k,arr)=>`<div class="seg">${arr.map(([v,l])=>`<button class="b" id="s-${k}-${v}" data-set="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${set[k]===v}">${l}</button>`).join('')}</div>`;
const pick=(k,cur,lab)=>`<div class="pick" role="group" aria-label="${lab}">${AV.map((a,i)=>`<button id="p-${k}-${i}" data-pick="${k}" data-v="${i}" aria-pressed="${cur===i}">${img(i,'')}${a.name}</button>`).join('')}</div>`;
function fixOpp(){const n=sn(),used=[set.av];for(let i=0;i<n-1;i++){if(used.includes(set.opp[i])||set.opp[i]==null)set.opp[i]=[0,1,2,3].find(a=>!used.includes(a)&&!set.opp.slice(i+1,n-1).includes(a))??[0,1,2,3].find(a=>!used.includes(a));used.push(set.opp[i])}}
// Einstellungen: Kachel zeigt den Wert, Antippen öffnet die Auswahl
const WAHL={deck:['Kartenblatt',()=>[['fr2','Französisch'],['de','Deutsch']]],n:['Spieler am Tisch',()=>[[3,'Drei'],[4,'Vier','Der Geber setzt aus']]],mn:['Spieler am Tisch',()=>[[2,'Zwei'],[3,'Drei'],[4,'Vier']]],mr:['Länge',()=>[[1,'1 Runde'],[3,'3 Runden'],[5,'5 Runden'],[10,'10 Runden'],[-100,'Bis 100 Punkte','Schluss, sobald jemand 100 Strafpunkte hat'],[0,'Ohne Ende']]],regeln:['Regeln',()=>[]],
  level:['Stärke des Computers',()=>LN.map((l,i)=>[i,l])],
  rounds:['Länge',()=>[[1,'1 Runde'],[3,'3 Runden'],[12,set.mode==='solo'&&!G?.net?`${12*set.n} Spiele`:'12 Runden','Eine ganze Serie'],[0,'Ohne Ende']]],speed:['Tempo',()=>[[1500,'Gemütlich'],[900,'Normal'],[400,'Schnell']]]};
const kachel=(k,l)=>`<button class="kach" data-wahl="${k}" id="k-${k}"><small>${l||WAHL[k][0]}</small><b>${k==='regeln'?MAU.satz(set.regeln):k==='opp'?set.opp.slice(0,sn()-1).map(a=>AV[a].name).join(', '):WAHL[k][1]().find(x=>x[0]===set[k])?.[1]??''}</b></button>`;
const kacheln=(...l)=>`<div class="kacheln" style="--sp:${l.length}">${l.join('')}</div>`;
function wahlDlg(k){if(k==='regeln')dlg('Eure Regeln für Mau-Mau',`<p>Such dir einen Regelsatz aus oder stell jede Regel einzeln ein.</p>${mau.regelwahl(set.regeln)}<div class="bt"><button class="b p" data-a="close">Fertig</button></div>`);
  else if(k==='opp')dlg('Deine Gegner',`<div class="opp">${Array.from({length:sn()-1},(_,i)=>`<div class="row"><b>Gegner ${i+1}</b>${pick(i,set.opp[i],'Gegner '+(i+1))}</div>`).join('')}</div>`);
  else dlg(WAHL[k][0],`<div class="wahl aus">${WAHL[k][1]().map(([v,l,n])=>`<button class="b" id="s-${k}-${v}" data-set="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${set[k]===v}">${l}${n?`<small>${n}</small>`:''}</button>`).join('')}</div>`)}
const infoDlg=()=>dlg('Über diese App',`<p>© 2026 Michael Behrmann. Nur für private, nicht kommerzielle Nutzung durch eingeladene Mitspieler. <a href="LICENSE" target="_blank" rel="noopener">Lizenz</a></p><p>„Mit der Familie“ laufen die Nachrichten verschlüsselt über öffentliche Vermittlungsserver.</p><p>Avatare: „Lorelei“ von Lisa Wischofsky über DiceBear, frei nutzbar (CC0 1.0); Anna und Jenny sind eigene Zeichnungen. Tischplatte: Holzaufnahme von Poly Haven (CC0 1.0). Deutsches Blatt: XSkat von Gunter Gerhardt, als SVG von Luciano Montanaro, <a href="https://github.com/KDE/libkdegames/tree/master/src/carddecks/svg-xskat-german" target="_blank" rel="noopener">Quelle</a>, GPL ab Version 2. Französisches Blatt: gemeinfrei, über skaat-deck, Buchstaben angepasst.</p>`);
const instDlg=()=>dlg('Als App auf den Startbildschirm',`<p>${SkatRaum.ios?'In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“.':'Im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.'}</p>`);
const laeuft=(sp,solo)=>{const g=store.get(ablage(sp));return g?.D&&g.ph!=='over'&&(solo==null||(solo?!g.net:g.net&&g.code))?g:null};
// Erste Frage nach dem Öffnen: Was wird gespielt?
const spielfrage=()=>`<section class="wasspiel"><h1>Was spielen wir?</h1><div class="zwei">${[[0,'Skat','Zu dritt oder viert, mit Reizen',[31,23,15,7]],[1,'Mau-Mau','Zu zweit bis viert, mit euren Hausregeln',[0,25,18,31]]].map(([sp,n,t,k])=>{const g=laeuft(sp);return `<button class="spk" data-spiel="${sp}" id="spiel${sp}"><span class="fan" aria-hidden="true">${k.map((c,i)=>card(c,'','','div',`transform:rotate(${i*11-16}deg)`)).join('')}</span><b>${n}</b><small>${t}</small>${g?`<em>${sp?'Runde':'Spiel'} ${+g.no} läuft noch</em>`:''}</button>`}).join('')}</div><button class="spk lernk" data-a="lernen" id="lernen"><img src="bilder/manfred.svg?v=19" alt=""><span><b>Skat lernen</b><small>Manfred erklärt es dir in ${TRAINER.L.length} kleinen Lektionen</small></span></button></section>`;
function startHTML(){if(lern)return lernHTML();if(gefragt===false||!gefragt&&!(set.mode==='net'&&Net.einl))return spielfrage()+fuss();
  fixOpp();const M=set.sp,solo=set.mode==='solo',old=laeuft(M,solo);set.more=Math.min(set.more,set.n-1);
  const weiter=old?`<button class="b" data-a="resume" id="resume">Weiterspielen<small>${M?'Runde':'Spiel'} ${+old.no}</small></button>`:'';
  const tisch=M?kacheln(kachel('regeln'),kachel('deck'),kachel('mr')):kacheln(kachel('deck'),kachel('rounds'),kachel('speed'));
  return `<header><div><h1 class="${M?"lang":""}">${sname(M)} am Stammtisch</h1><button class="b klein" data-a="wechsel" id="wechsel">Anderes Spiel</button></div><div class="fan">${(M?[0,25,18,31]:[31,23,15,7]).map((c,i)=>card(c,'','','div',`transform:rotate(${i*11-16}deg)`)).join('')}</div></header>
<section class="ich"><label class="f"><span>Dein Name</span><input type="text" id="name" maxlength="14" autocomplete="off" placeholder="Wie heißt du?" value="${esc(set.name)}"></label>${pick('me',set.av,'Dein Avatar')}</section>
<section class="spiel"><div class="tabs">${seg('mode',[['solo','Gegen die App'],['net','Mit der Familie']])}</div>
${solo?`${M?kacheln(kachel('regeln'),kachel('mn','Spieler'),kachel('opp',set.mn>2?'Gegner':'Dein Gegner'),kachel('level','Stärke'),kachel('mr'),kachel('speed'),kachel('deck')):kacheln(kachel('deck'),kachel('n','Spieler'),kachel('opp','Gegner'),kachel('level','Stärke'),kachel('rounds'),kachel('speed'))}<div class="los2">${weiter}<button class="b p gross" id="go" data-a="solo">Karten geben</button></div>`:famHTML(tisch,weiter)}</section>
${M?'':`<button class="spk lernk" data-a="lernen" id="lernen"><img src="bilder/manfred.svg?v=19" alt=""><span><b>Skat lernen</b><small>Mit Manfred, Schritt für Schritt</small></span></button>`}${fuss()}`}
const fuss=()=>`<footer>${SkatRaum.installiert?'':`<button data-a="${SkatRaum.installieren?'installieren':'inst'}" id="installieren">Als App installieren</button>`}<button data-a="info" id="info">Über diese App</button></footer>`;
function famHTML(tisch,weiter){
  if(Net.state==='none')return '<p class="note">Dieser Browser kann keine Live-Verbindung aufbauen. Allein spielen geht trotzdem.</p>';
  const E=Net.einl,l=store.get('letzter');let oben='';
  if(E){const t=Net.tables().map(p=>safeV(p.presence.t.v))[0],lange=Date.now()-(E.seit||0)>8500,netz='<button class="b" data-a="netz" id="netz">Verbindung prüfen</button>',weg='<button class="b" data-a="absagen" id="absagen">Einladung verwerfen</button>';
    if(t){const frei=t.pl.filter(q=>q[2]==='o').length;
      oben=t.ph==='lobby'&&frei?`<div class="fam ein">${img(t.pl[0][1],'av','width:72px')}<h2>${esc(t.pl[0][0])} lädt dich zu${t.sp?' Mau-Mau':'m Skat'} ein</h2><p class="note">Trag oben deinen Namen ein und such dir einen Avatar aus.</p><button class="b p" data-a="platz" id="platz">Platz nehmen</button></div>`
       :`<div class="fam"><b>Tisch von ${esc(t.pl[0][0])}</b><p class="note">${t.ph==='lobby'?'Alle Plätze sind schon besetzt.':'Die Partie läuft schon.'}</p>${weg}</div>`}
    else oben=`<div class="fam"><b>${Net.conn&&lange?'Der Tisch antwortet gerade nicht':'Dein Platz wird gesucht …'}</b><p class="note">${!lange?'Einen Moment bitte.':Net.conn?'Vielleicht verschickt der Spielleiter noch Einladungen, dann geht es gleich weiter. Oder der Tisch ist schon geschlossen, dann kannst du unten selbst einen eröffnen.':'Die Verbindung kommt noch nicht zustande.'}</p><div class="seg">${lange?netz:''}${weg}</div></div>`;
    if(t||!lange)return oben}
  return oben+`${!E&&l?.code&&Date.now()-l.t<FRISCH/2?'<button class="b" data-a="zurueck" id="zurueck">Zurück an den letzten Tisch</button>':''}${tisch}<p class="note">Wer eröffnet, ist Spielleiter und lädt danach per WhatsApp ein.</p><div class="los2">${weiter}<button class="b p gross" id="go" data-a="open">Tisch eröffnen</button></div>`}
const waText=()=>`${clean(set.name)||'Jemand'} lädt dich zu${G.cfg.sp?' Mau-Mau':'m Skat'} ein. Tippe auf den Link, dann sitzt du mit am Tisch: ${SkatRaum.link(G.code)}`;
const nm=i=>V.me===i?'Du':esc(V.pl[i][0]);
function lobbyHTML(){const host=!!G,da=V.pl.filter(p=>p[2]!=='o').length,open=V.pl.length-da,L=esc(V.pl[0][0]);
  const wer=(v,p,t,k)=>`<button class="b ${p?'p':''}" data-a="begin" data-v="${v}">${t}${k?`<small>${k}</small>`:''}</button>`;
  const start=V.sp?da===1?wer(3,0,'Doch allein gegen zwei Computer spielen'):da===2?wer(2,1,'Niemand kommt mehr dazu: zu zweit spielen','Nur ihr beide, kein Computer')+wer(3,0,'Zu dritt spielen, mit einem Computer'):da===3?wer(3,1,'Niemand kommt mehr dazu: zu dritt spielen','Nur Menschen, kein Computer')+wer(4,0,'Zu viert spielen, mit einem Computer'):wer(4,1,'Karten geben')
   :da===1?`<button class="b" data-a="begin" data-v="3">Doch allein gegen zwei Computer spielen</button>`
    :da===2?`<button class="b p" data-a="begin" data-v="3">Niemand kommt mehr dazu: zu zweit spielen<small>Den dritten Platz übernimmt der Computer</small></button>`
    :da===3?`<button class="b p" data-a="begin" data-v="3">Niemand kommt mehr dazu: zu dritt spielen<small>Nur Menschen, kein Computer</small></button><button class="b" data-a="begin" data-v="4">Zu viert spielen, mit einem Computer</button>`
    :`<button class="b p" data-a="begin" data-v="4">Karten geben<small>Zu viert, der Geber setzt immer aus</small></button>`;
  return `<div class="top"><div><b>Tisch von ${L}</b></div><button data-a="quit">Verlassen</button></div>
<div class="lob" style="display:grid;gap:16px;justify-items:center;margin:auto;padding:16px 4px;text-align:center"><h2>${host?da===1?'Dein Tisch ist offen':da===4?'Der Tisch ist voll':`${da-1===1?'Ein Mitspieler ist':da-1+' Mitspieler sind'} da`:'Du sitzt mit am Tisch'}</h2>
<div class="sitze">${V.pl.map((p,i)=>`<div class="seat" style="--ring:${RING[i]}">${p[2]==='o'?'<div class="av frei">frei</div>':img(p[1])}<b>${p[2]==='o'?'&nbsp;':esc(p[0])}</b><span class="tag">${p[2]==='o'?'&nbsp;':p[3]?'nicht verbunden':i?'spielt mit':'Spielleiter'}</span>${host&&i&&p[3]?`<button class="b klein" data-a="frei" data-v="${i}">Platz freigeben</button>`:''}</div>`).join('')}</div>
${host?`${open?`<a class="b wa" id="wa" href="https://wa.me/?text=${encodeURIComponent(waText())}" target="_blank" rel="noopener">${da>1?'Noch jemanden per WhatsApp einladen':'Per WhatsApp einladen'}</a>${da===1?'<p class="note">Wähle in WhatsApp aus, wer mitspielt, und komm danach hierher zurück.</p>':''}`:''}
<div class="wahl los">${start}</div>
${kacheln(...(da<=3?[kachel('level','Computer')]:[]),kachel('deck'),kachel(V.sp?'mr':'rounds'),...(V.sp?[kachel('regeln')]:[]))}
<div class="seg" style="justify-content:center">${open?'<button class="b" data-a="einladen">Anders teilen</button>':''}<button class="b" data-a="netz">Verbindung prüfen</button></div><p class="note" id="geteilt" role="status"></p>
<p class="note">${Net.conn?'Verbunden.':'Verbindung wird aufgebaut …'} Lass die App bei dir während der Partie offen.</p>`:`<p class="note">${L} ist Spielleiter und gibt gleich die Karten.${V.sp?' Gespielt wird Mau-Mau.':''}</p>${V.sp?'<button class="b" data-a="rules">Regeln ansehen</button>':''}`}</div>`}
function seat(p,cls=''){const i=V.act[p],P=V.pl[i],on=V.w===p,decl=V.d===p&&V.ph!=='bid',me=cls==='me';
  const role=['Vorhand','Mittelhand','Hinterhand'][p]+(V.dl===i?', gibt':'');
  const tags=`<b>${me&&V.me===i?'Du':esc(P[0])}</b>${decl?'<span class="tag d">Alleinspieler</span>':''}<span class="tag">${P[3]?'nicht verbunden':role}${V.nt&&decl?`, ${V.dt} ${V.dt===1?'Stich':'Stiche'}`:''}</span>`;
  const say=V.say?.[p]?`<span class="say">${esc(V.say[p])}</span>`:'';
  return me?`<div class="me ${on?'on':''}" style="--ring:${RING[i]}">${img(P[1])}<div>${say}${tags}</div></div>`
   :`<div class="seat ${on?'on':''}" style="--ring:${RING[i]}">${img(P[1])}${tags}<div class="backs" aria-label="${V.cnt[p]} Karten">${Array.from({length:V.cnt[p]},(_,k)=>`<i style="--b:${k-(V.cnt[p]-1)/2}"></i>`).join('')}</div>${say}</div>`}
// ---------- Mau-Mau: Anzeige aus maumau.js mit den Bausteinen dieser App ----------
const mau=MAU.anzeige({card,img,esc,RING,dt,nm:i=>nm(i),sym:f=>SYM[f],farbname:f=>SU[f],oder:l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' oder '+l[l.length-1],host:()=>!!G?.net,gast0:()=>!!G,
  lage:v=>({o:v.ab[v.ab.length-1],f:v.f,zug:v.zug,aus:v.aus,nur:v.x.nur??-1})});
function mauHTML(){const off=V.pl.findIndex((p,i)=>p[3]&&p[2]==='n');
  const top=`<div class="top"><div>Runde ${V.no}${V.rd>0?'/'+V.rd:''}</div><button data-a="list">Liste</button><button data-a="rules">Regeln</button><button data-a="${G?.net?'tischmenu':'quit'}">Menü</button></div>`;
  if(V.ph==='end')return top+mau.ergebnis(V)+(G?.net&&off>0?`<div id="dock"><button class="b" data-a="sub" data-v="${off}">Computer für ${esc(V.pl[off][0])} einsetzen</button></div>`:'');
  return top+(V.ph==='over'?mau.ende(V):mau.tisch(V,{hilf:set.hilf,bube,mau:vormau,tip:rat?.k===ratKey()?rat:null}))}
// ---------- Skat lernen: Lektionen mit Manfred ----------
const mann=()=>'<img class="man" src="bilder/manfred.svg?v=19" alt="">';
// {XB} als Karte zeigen, {L} und {R} sind die Mitspieler links und rechts
const lt0=s=>dkDe?dt(s.replace(/Assen/g,'Däusern').replace(/Asse(?![a-z])/g,'Däuser').replace(/Damen/g,'Ober')):s;
const lt=s=>lt0(s).replace(/\{([XPHC])(.)\}/g,(m,f,r)=>{const c=TRAINER.K(f+r)[0];return `<span class="kk s${c>>3}">${SYM[c>>3]}${RN[c&7]}</span>`}).replace(/\{([LR])\}/g,(m,x)=>{const b=V.act.indexOf(V.me);return `<b>${esc(V.pl[V.act[(b+(x==='L'?1:2))%3]][0])}</b>`});
const lehrer=t=>`<div id="lehrer"><div class="blase" role="status"><div><b class="wer">Manfred:</b> ${t}</div></div>${mann()}</div>`;
const lernTop=()=>{const l=TRAINER.L[V.tr.i];return `<div class="top"><div>${l.i+1}. ${l.t}</div>${V.lt&&V.ph!=='end'?'<button data-a="last">Letzter Stich</button>':''}<button data-a="rules">Regeln</button><button data-a="lernen">Zur Liste</button></div>`};
let letzteL=null;
function lektion(i){letzteL=i;const l=TRAINER.L[i];fixOpp();const vier=set.opp.slice(0,2),dealer=(5-l.p)%3,act=[1,2,3].map(k=>(dealer+k)%3),x=l.H?TRAINER.lage(l):null;clearTimeout(timer);ff=false;rat=null;lern=false;
  G={tid:uid(),net:false,tr:{i,q:0,st:'frage',an:null,ok:[]},cfg:{n:3,level:1,rounds:0,deck:set.deck},code:null,t0:Date.now(),pl:[{name:clean(set.name)||'Spieler',av:set.av,k:'me'},...vier.map(a=>({name:AV[a].name,av:a,k:'bot'}))],no:1,dealer,list:[],key:0,ph:'frage',
    D:{act,p:l.p,o:x?x.o:[0,1,2].map(p=>p===l.p?l.blatt:Array(10).fill(0)),h:x?x.S.h:[0,1,2].map(p=>p===l.p?l.blatt:Array(10).fill(0)),sk:l.weg||[],b:{...newBid(),val:l.bid||18,win:l.d??null},say:['','',''],lim:[],a:x?x.a:null,d:x?l.d:null,S:x?x.S:null,lt:x?x.lt:null,res:null,rdy:[],pt:null}};changed();scrollTo(0,0)}
// Antwort x auf die laufende Frage; danach geht es mit „Weiter“ zur nächsten
function lernAntwort(x){const T=G.tr,f=TRAINER.L[T.i].f[T.q];if(T.st!=='frage'||T.an)return;const w=TRAINER.werte(f,x);T.an={x,w};T.ok.push(w);G.key++;changed()}
function lernWeiter(){const T=G.tr,l=TRAINER.L[T.i];if(T.st==='frage'){if(!T.an)return;T.an=null;if(++T.q>=l.f.length){if(l.H)T.st='los';else{T.st='fertig';G.ph='end'}}}else if(T.st==='los'){T.st='spiel';G.ph='play'}G.key++;changed()}
// Striche wie auf dem Bierdeckel: einer fürs Durchspielen, die anderen für richtige Antworten und das gewonnene Spiel
function lernStand(){const T=G.tr;if(G.ph!=='end'||T.striche)return;const l=TRAINER.L[T.i],f=T.ok.filter(x=>!x).length,r=G.D.res;
  if(l.H){T.sieg=r.won===(l.p===l.d)&&(!l.ziel||r.eyes>=l.ziel);T.striche=1+(f?0:1)+(T.sieg?1:0)}else T.striche=1+(f<2?1:0)+(f?0:1);
  const s=store.get('lern')||{};s[T.i]=Math.max(s[T.i]||0,T.striche);store.set('lern',s)}
const striche=n=>`<span class="striche" role="img" aria-label="${n} von 3 Strichen">${[1,2,3].map(k=>`<i class="${k<=n?'an':''}"></i>`).join('')}</span>`;
function lernHTML(){const s=store.get('lern')||{},L=TRAINER.L,sum=l=>l.reduce((a,x)=>a+(s[x.i]||0),0),erst=L.find(x=>!s[x.i])?.k??0;
  return `<header class="lk">${mann()}<div><h1>Skat lernen</h1><p>Hallo, ich bin Manfred. Tipp eine Lektion an, dann verteile ich die Karten.</p></div></header><button class="b klein" data-a="lernzu" id="lernzu">Zurück</button>
${TRAINER.KAP.map((n,k)=>{const l=L.filter(x=>x.k===k);return `<details class="kap" ${k===erst?'open':''}><summary><small>Kapitel ${k+1}</small><b>${lt0(n)}</b><span>${sum(l)}/${l.length*3}</span></summary><div class="ks">${l.map(x=>`<button class="lekt" data-lekt="${x.i}" id="lekt${x.i}"><span class="lo"><b>${x.i+1}. ${lt0(x.t)}</b>${striche(s[x.i]||0)}</span><span class="lh" aria-hidden="true">${sortH(x.blatt,x.g).map(c=>card(c)).join('')}</span><small>${lt0(x.u)}</small></button>`).join('')}</div></details>`}).join('')}
<p class="note">Drei Striche gibt es für jede Lektion: einen fürs Durchspielen, einen für richtige Antworten und einen, wenn du das Spiel gewinnst. Bei Lektionen ohne Spiel zählen nur die Antworten.</p>`}
function frageHTML(){const T=V.tr,l=TRAINER.L[T.i],los=T.st==='los',f=los?null:l.f[T.q],an=T.an,offen=f&&!an,vorher=f&&f.bl||!l.H,p=l.p,L=(p+1)%3,R=(p+2)%3,W=V;
  const h=los?V.x.h:TRAINER.karten(l,f),g=l.g??4;
  if(vorher)V={...V,a:null,d:null,nt:0,lt:null};V={...V,w:p};
  const ann=V.a?`<div class="ann now"><span>${gsym(g)}${gname(V.a)}</span><small>${nm(V.act[l.d])} ${l.d===p?'spielst':'spielt'} allein</small></div>`:'',
    trick=V.a&&V.t.length?`<div class="trick">${V.t.map((c,i)=>card(c,`t${((V.ld+i)%3-p+3)%3}`)).join('')}</div>`:'',
    mid=f?.zeig?`<div class="sk"><div class="ann">Der Skat</div><div>${f.zeig.map(c=>card(c)).join('')}</div></div>`:ann||trick?`<div class="midcol">${ann}${trick}</div>`:'';
  const gut=an&&f&&!f.a?(f.k||f.z[0]):[],mein=an&&!f.a?[].concat(an.x):[];
  const H=sortH(h,V.a||f?.bl===12||l.H&&f?.a==null?g:l.g??4).map((c,k,H)=>{const tippbar=offen&&!f.a&&!(f.fest||[]).includes(c)&&!(f.nur==='trumpf'&&FS[g][c]!==4),up=sel.includes(c)||(f?.fest||[]).includes(c);
    return `<div style="--b:${k-(H.length-1)/2}">${card(c,`${up?'up':''} ${gut.includes(c)?'gutk':''} ${mein.includes(c)&&!gut.includes(c)&&!an.w?'falsch':''} ${offen&&!f.a&&!tippbar&&!up?'no':''} ${f?.bl===12&&!an&&l.sk.includes(c)&&!up?'nu':''}`,`data-c="${c}" id="c${c}" ${tippbar?'':'disabled'} ${offen&&f.z?`aria-pressed="${sel.includes(c)}"`:''}`,'button')}</div>`}).join('');
  const text=los?lt(l.los):!an?lt(f.q):`<b class="u${an.w}">${an.w===2?'Richtig!':an.w?'Geht auch.':f.a?'Nicht ganz.':'Besser so:'}</b> ${lt(an.w===1&&f.ea||f.e)}`;
  const knopf=los?'<button class="b p" data-a="lweiter" id="lweiter">Jetzt spielen</button>':an?`${f.a?`<div class="antw">${f.a.map((t,i)=>`<span class="${i===f.r?'ja':i===an.x?'nein':''}">${i===f.r?'✓ ':i===an.x?'✗ ':''}${lt(t)}</span>`).join('')}</div>`:''}<button class="b p" data-a="lweiter" id="lweiter">Weiter</button>`
    :f.a?f.a.map((t,i)=>`<button class="b" data-antw="${i}" id="antw${i}">${lt(t)}</button>`).join(''):f.z?`<button class="b p" data-a="lzwei" id="lzwei" ${sel.length<2?'disabled':''}>${sel.length<2?`Noch ${2-sel.length===1?'eine Karte':'zwei Karten'} antippen`:'Diese zwei Karten'}</button>`:'<p><span>Tippe eine Karte an.</span></p>';
  const out=lernTop()+`<div id="table">${seat(L)}<div id="mid">${mid}</div>${seat(R)}${seat(p,'me')}</div>${lehrer(text)}<div id="dock" aria-live="polite">${knopf}</div><div id="hand" class="${h.length>10?'zw':''}" style="--k:${Math.ceil(h.length/2)}">${H}</div>`;V=W;return out}
function lernEnde(){const T=V.tr,l=TRAINER.L[T.i],r=V.res,du=l.p===l.d,next=T.i+1<TRAINER.L.length,f=T.ok.filter(x=>!x).length;
  const kopf=!l.H?(f?'Geschafft!':'Alles richtig!'):T.sieg?(du?'Gewonnen!':'Ihr habt gewonnen!'):l.ziel&&r.won?'Gewonnen, aber ohne Schneider':'Diesmal verloren';
  const augen=!l.H?'':l.g===5?(r.won?'Der Alleinspieler hat keinen Stich bekommen.':'Der Alleinspieler hat einen Stich bekommen.'):du?`Du hast ${r.eyes} Punkte, gebraucht hast du ${l.ziel||61}.`:`Ihr habt ${120-r.eyes} Punkte, gebraucht habt ihr 60.`;
  return `<section class="res lende"><div class="rh">${mann()}<h2>${kopf}</h2>${striche(T.striche)}</div>${augen?`<p class="why">${augen}${T.sieg?'':' Spiel es ruhig noch einmal und folge meinen Tipps.'}</p>`:''}<div class="merk"><small>Das merkst du dir</small><b>${lt(l.m)}</b></div>
<div class="bt">${next?`<button class="b p" data-lekt="${T.i+1}" id="naechste">Nächste Lektion</button>`:'<button class="b p" data-a="lernen">Zur Liste</button>'}<button class="b" data-lekt="${T.i}" id="nochmal">Noch einmal</button>${l.H?'<button class="b" data-a="cards">Blätter ansehen</button>':''}</div></section>`}
function gameHTML(){if(V.tr&&V.ph==='frage')return frageHTML();if(V.tr&&V.ph==='end')return lernTop()+lernEnde();
  const mp=V.act.indexOf(V.me),base=mp<0?0:mp,L=(base+1)%3,R=(base+2)%3,mine=mp>=0&&V.w===mp,h=V.x.h||[];
  const rel=p=>(p-base+3)%3,tk=V.t?V.t.join():'',fresh=tk!==lastT;lastT=tk;
  let mid='';if(V.a){const ann=`<div class="ann now"><span>${gsym(V.a.g)}${gname(V.a)}</span><small>${nm(V.act[V.d])} ${V.me===V.act[V.d]?'spielst':'spielt'}, gereizt bis ${V.a.bid}</small></div>`;
    mid=`<div class="midcol">${ann}<div class="trick">${V.t.map((c,i)=>{const p=(V.ld+i)%3;return card(c,`t${rel(p)} ${fresh&&i===V.t.length-1?'new':''} ${V.tw===p?'win':''}`)}).join('')}</div></div>`}
  else if(V.ph!=='bid'&&V.ph!=='hand')mid=`<div class="ann">${V.d===null?'Eingepasst':`${nm(V.act[V.d])} ${V.me===V.act[V.d]?'hast':'hat'} das Spiel<small>gereizt bis ${V.b[2]}</small>`}</div>`;
  const os=openSk();if(os.length)mid=`<div class="sk"><div class="ann">Der Skat<small>gereizt bis ${V.b[2]}</small></div><div>${V.x.sk.map(c=>os.includes(c)?card(c,'',`data-take="${c}" id="t${c}"`,'button'):'<div class="gap"></div>').join('')}</div></div>`;
  const fresh0=V.a&&V.ph==='play'&&!V.nt&&!V.t.length;if(fresh0)mid='';
  const tick=fresh0?announce():!V.a&&(V.ph==='bid'||V.ph==='hand')?ticker():'';
  const g=V.a?V.a.g:V.ph==='drop'||handMode?gs:null,LG=V.ph==='play'&&mine?legal(h,V.t,V.a.g):[];
  const H=mp<0?'':sortH(h.filter(c=>!os.includes(c)),g).map((c,k,H)=>{const dr=V.ph==='drop'&&mine&&!os.length,ok=LG.includes(c),dis=!(ok||dr);
    return `<div style="--b:${k-(H.length-1)/2}">${card(c,`${sel.includes(c)?'up':''} ${(set.hilf||V.tr)&&rat?.k===ratKey()&&rat.c===c?'gutk':''} ${V.ph==='play'&&mine&&!ok?'no':''} ${V.ph==='drop'&&mine&&V.x.sk?.includes(c)&&!sel.includes(c)?'nu':''}`,`data-c="${c}" id="c${c}" ${dis?'disabled':''} ${dr?`aria-pressed="${sel.includes(c)}"`:''}`,'button')}</div>`}).join('');
  const top=V.tr?lernTop():`<div class="top"><div>${V.rd?`${V.no}/${V.rd*V.n}`:`Spiel ${V.no}`}</div>${V.lt?'<button data-a="last">Letzter Stich</button>':''}<button data-a="list">Liste</button><button data-a="rules">Regeln</button><button data-a="${G?.net?'tischmenu':'quit'}">Menü</button></div>`;
  const off=V.pl.findIndex((p,i)=>p[3]&&p[2]==='n');
  if(V.ph==='end'||V.ph==='over')return top+(V.ph==='end'?resHTML()+(G?.net&&off>0?`<div id="dock"><button class="b" data-a="sub" data-v="${off}">Computer für ${esc(V.pl[off][0])} einsetzen</button></div>`:''):overHTML());
  return top+`
<div id="table">${seat(L)}<div id="mid">${mid}</div>${seat(R)}${tick}${seat(base,'me')}${mp>=0&&!V.tr?`<button class="hk" data-a="hilfe" id="hilfe" aria-pressed="${!!set.hilf}">Manfred</button>`:''}<i class="deko d3" aria-hidden="true"></i>${stiche(mp)}${V.oh&&V.d!==mp?`<div class="ouv">${sortH(V.oh,V.a.g).map(c=>card(c)).join('')}</div>`:''}</div>
<div class="deko" aria-hidden="true"><i class="d1"></i><i class="d2"></i></div>
${V.tr?lehrer(rat?.k===ratKey()||!mine?`${(rat?.k===ratKey()?rat.t:standText()).replace(/Augen/g,'Punkte')}${V.a?' <button data-a="mehr" id="mehr">Karten zählen</button>':''}`:'…'):''}<div id="dock" aria-live="polite">${hilfZeile()}${dock(mine,mp,h).replace(/<p>(.*?)<\/p>/gs,(m,t)=>t?`<p><span>${t}</span></p>`:'')}</div><div id="hand" class="${h.length>10?'zw':''}" style="--k:${Math.ceil((h.length-os.length)/2)}">${H}</div>`}
// Gewonnene Stiche der eigenen Partei als Stapel auf dem Tisch
const stiche=mp=>{const n=!V.a||mp<0?0:V.d===mp?V.dt:V.nt-V.dt;return n>0?`<div class="stapel" style="--n:${n}"><i></i><span>${n} ${n===1?'Stich':'Stiche'}</span></div>`:''};
// Ansage: groß in der Mitte, bis die erste Karte fällt; danach bleibt das Schild über dem Stich
const gsym=g=>g<4?`<i class="gsy s${g}">${SYM[g]}</i>`:'';
const announce=()=>`<div class="tick say1" role="status"><small>${nm(V.act[V.d])} ${V.me===V.act[V.d]?'spielst':'spielt'}</small><h2>${gsym(V.a.g)}${gname(V.a)}</h2><small>${V.a.g===5?'Kein Trumpf. Der Alleinspieler darf keinen Stich bekommen.':V.a.g===4?`Trumpf sind nur die vier ${dkDe?'Unter':'Buben'}.`:`Trumpf sind ${GN[V.a.g]} und alle ${dkDe?'Unter':'Buben'}.`} <span class="gz">Gereizt bis ${V.a.bid}.</span></small></div>`;
// Reizuhr: läuft in der Tischmitte durch die Reizwerte
let tickAt=0;const tickVal=()=>V.ph!=='bid'?V.b[2]:V.b[4]===3?18:V.b[3]?V.b[2]:nextBid(V.b[2])||V.b[2];
function ticker(){const v=tickVal(),i=BIDS.indexOf(v),mv=v!==tickAt&&v>18;tickAt=v;const [call,hear,,turn,st]=V.b,p=V.w;
  const w=V.act[p],du=w===V.me,q=V.ph!=='bid'?`${nm(V.act[V.d])} ${V.me===V.act[V.d]?'hast':'hat'} das Spiel bei ${v}`:st===3?`Alle passen. ${du?'Spielst du':'Spielt '+nm(w)} für 18?`:du?`${turn?'Hältst':'Sagst'} du ${v}?`:`${turn?'Hält':'Sagt'} ${nm(w)} ${v}?`;
  return `<div class="tick" role="status" aria-label="Reizwert ${v}"><div class="${mv?'mv':''}">${[-3,-2,-1,0,1,2,3].map(d=>`<span class="${d<0?'old':d?'':'cur'}">${BIDS[i+d]??''}</span>`).join('')}</div><small>${q}${V.n===4?`<br>${nm(V.dl)} ${V.me===V.dl?'gibst und setzt':'gibt und setzt'} aus`:''}</small></div>`}
const chk=(k,l,dis)=>`<label class="chk"><input type="checkbox" id="o-${k}" data-o="${k}" ${opt[k]?'checked':''} ${dis?'disabled':''}>${l}</label>`;
function gameBtns(cards,hand){return `<div class="gs">${[0,1,2,3,4,5].map(g=>{const v=g===5?nullVal(hand,opt.ouv):minValue({g,hand,...hand?ann():{},cards}),low=v<V.b[2],cl=g<4?`<span class="s${g}" style="background:var(--card);border-radius:4px;padding:0 3px">${SYM[g]}</span> `:'';return `<button class="b" data-g="${g}" id="g${g}" aria-pressed="${gs===g}" ${g===5&&low?'disabled':''}>${cl}${GN[g]}<small>${low?(g===5?'zu niedrig':'überreizt'):(hand?'ab ':'')+v}</small></button>`}).join('')}</div>`}
const ann=()=>({sa:!!(opt.sa||opt.swa||opt.ouv),swa:!!(opt.swa||opt.ouv),ouv:!!opt.ouv});
function dock(mine,mp,h){
  const off=V.pl.findIndex((p,i)=>p[3]&&p[2]==='n');
  const over=G?.net&&off>0?`<button class="b" data-a="sub" data-v="${off}">Computer für ${esc(V.pl[off][0])} einsetzen</button>`:'';
  const T='',R=set.hilf&&rat?.k===ratKey()?rat:null;
  if(!mine){const w=V.w>=0?V.act[V.w]:-1;return `<p>${V.nx===V.me?'Das lässt sich noch nicht eindeutig entscheiden, bitte weiterspielen. ':''}${w<0?(V.tw>=0?`Stich für ${V.me===V.act[V.tw]?'dich':nm(V.act[V.tw])}`:''):`${nm(w)} ist am Zug`}</p>${mp<0&&G&&!G.net&&!ff?'<button class="b" data-a="ff">Spiel vorspulen</button>':''}${thr(mp)}${over}`}
  if(V.ph==='bid'){const [call,hear,val,turn,st]=V.b;
    if(st===3)return `<p>Alle haben gepasst. Spielst du für 18?</p><button class="b p" data-bid="true">Ja, 18</button><button class="b" data-bid="false">Einpassen</button>${T}`;
    if(turn)return `<p>${nm(V.act[call])} reizt dich.</p><button class="b p" data-bid="true">Ja</button><button class="b" data-bid="false">Passe</button>${T}`;
    const n=nextBid(val);return `<p>Du reizt ${nm(V.act[hear])}.</p><button class="b p" data-bid="${n}">Ja</button><button class="b" data-bid="false">Passe</button>${T}`}
  if(V.ph==='hand'){if(!handMode)return `<p>Du spielst allein, gereizt bis <b>${V.b[2]}</b>.${tip?.t?` <b>${tip.t}</b>`:''}</p><button class="b p" data-a="skat">Skat aufnehmen</button><button class="b" data-a="hm">Hand spielen</button>${T}`;
    const nu=gs===5;return `${gameBtns(h,true)}${nu?chk('ouv','Ouvert'):chk('sa','Schneider ansagen')+chk('swa','Schwarz ansagen')+chk('ouv','Ouvert')}<button class="b p" data-a="sayhand" ${gs===null?'disabled':''}>Ansagen</button><button class="b" data-a="hm">Zurück</button>`}
  if(openSk().length)return `<p>${openSk().length===2?'Tippe die beiden Skatkarten an, um sie aufzunehmen.':'Tippe auch die zweite Karte an.'}</p>${openSk().length===2?'<button class="b p" data-a="both">Beide aufnehmen</button>':''}`;
  if(V.ph==='drop')return `<p>${sel.length<2?`Lege ${sel.length?'noch eine Karte':'zwei Karten'} in den Skat und wähle dein Spiel.`:gs===null?'Wähle dein Spiel.':'Bereit.'} Gereizt bis ${V.b[2]}.</p>${gameBtns(h,false)}${gs===5||V.b[2]>23&&V.b[2]<=46?chk('ouv','Null ouvert'):''}<button class="b p" data-a="saydrop" ${sel.length<2||gs===null?'disabled':''}>Drücken und ansagen</button>${R?.drop?'<button class="b" data-a="uebern">Vorschlag übernehmen</button>':''}`;
  return `<p>${V.nx===V.me?'Das Hinwerfen lässt sich noch nicht eindeutig entscheiden, bitte weiterspielen. ':''}${V.t.length?'Du bist dran.':'Du spielst aus.'}</p>${T}${thr(mp)}`}
const thr=mp=>!V.tr&&mp>=0&&V.a&&['play','trick'].includes(V.ph)&&V.cnt[mp]?`<button class="b" data-a="throw">Hinwerfen</button>`:'';
const cn=c=>`${SU[c>>3]} ${RL[c&7]}`;
function whyClaim(){const c=V.res.cl,i=V.act[c.by],du=i===V.me,me=c.by===V.d,W=nm(i),A=V.me===V.act[V.d]?'du':esc(V.pl[V.act[V.d]][0]);
  const said=c.kind===0?(me?'kein Stich mehr':`${A} ${A==='du'?'bekommst':'bekommt'} noch einen Stich`):c.kind===1?'alle restlichen Stiche':'das Spiel ist schon entschieden';
  let t=`${W} ${du?'hast':'hat'} die Karten hingeworfen: „${said}“. `;
  if(c.ok)return t+'Das stimmt. ';
  t+='<b>Das war falsch.</b> ';
  if(c.kind===2)t+=`${du?'Du hattest':me?W+' hatte':'Die Gegenspieler hatten'} erst ${c.e} Augen${me?' mit Skat':''}, nötig waren ${me?(V.a.swa?'alle Stiche':V.a.sa?90:61):V.a.sa?31:60}. `;
  else if(c.kind===0&&!me)t+=`Mit den richtigen Karten ${A==='du'?'kannst du':'kann '+A} alle restlichen Stiche vermeiden. `;
  else if(c.ref){const f=c.ref;t+=`So geht es schief: ${f.c.map((k,j)=>`${nm(V.act[(f.l+j)%3])} ${cn(k)}`).join(', ')}. Der Stich geht an ${V.me===V.act[f.w]?'dich':nm(V.act[f.w])}. `}
  else t+='Die Gegenseite kann das verhindern. ';
  return t+(me?'Wer zu Unrecht hinwirft, verliert das Spiel. ':'Wer zu Unrecht hinwirft, verliert das Spiel für seine Partei, der Alleinspieler gewinnt. ')}
function why(){const r=V.res;if(!r.cl)return whyRes();const c=r.cl;return whyClaim()+(c.ok?whyRes():`${gname(V.a)} zählt ${r.value}${c.by===V.d?', verloren zählt doppelt':''}.`)+(c.ref&&!c.ok?`<div class="cs" style="--cw:62px;justify-content:center;margin:6px 0 0">${c.ref.c.map((k,j)=>card(k,(c.ref.l+j)%3===c.ref.w?'win':'')).join('')}</div>`:'')}
function whyRes(){const r=V.res,a=V.a;if(r.up)return 'Spiel aufgegeben.';if(a.g===5)return `${r.won?'Kein Stich.':'Der Alleinspieler hat einen Stich bekommen.'} ${gname(a)} zählt ${r.value}.`;
  const m=[`${r.sp.mit?'Mit':'Ohne'} ${r.sp.n}`,`Spiel ${r.sp.n+1}`];let k=r.sp.n+1;const add=(c,t)=>{if(c)m.push(`${t} ${++k}`)};add(a.hand,'Hand');add(r.schn||a.sa,'Schneider');add(a.sa,'angesagt');add(r.schwarz||a.swa,'Schwarz');add(a.swa,'angesagt');add(a.ouv,'ouvert');
  return `${m.join(', ')}, mal ${BASE[a.g]} = ${r.mult*BASE[a.g]}.${r.over?` Überreizt: gereizt waren ${a.bid}, daher zählen ${r.value}.`:''}${r.won?'':' Verloren zählt doppelt.'}`}
function resHTML(){const r=V.res,hu=V.pl.map((p,i)=>i).filter(i=>V.pl[i][2]!=='b'),done=V.rdy.includes(V.me),wait=hu.filter(i=>!V.rdy.includes(i)&&i!==V.me);
  const A=V.act[V.d],du=V.me===A,P=r.pass?null:V.pl[A],bar=!r.pass&&!r.up&&V.a.g!==5&&!(r.cl&&!r.cl.ok);
  return `<section class="res">${r.pass?'<h2>Eingepasst</h2><p>Niemand wollte spielen, das Spiel zählt null Punkte.</p>':`<div class="rh ${r.won?'':'lost'}">${img(P[1],'av',`--ring:${RING[A]}`)}<h2>${nm(A)} ${du?'hast':'hat'}<br>${gname(V.a)} ${r.won?'gewonnen':'verloren'}</h2><strong>${r.pts>0?'+':'−'}${Math.abs(r.pts)}</strong></div>
${bar?`<div class="eb"><div><b>${r.eyes}</b> Augen für ${du?'dich':esc(P[0])}</div><div>${V.me>=0&&!du&&V.act.includes(V.me)?'Ihr':'Gegenspieler'} <b>${120-r.eyes}</b></div><div class="br" role="img" aria-label="${r.eyes} zu ${120-r.eyes} Augen"><i style="width:${r.eyes/1.2}%"></i></div></div>`:''}<div class="why">${why()}</div>`}
<div class="stw"><h3 style="font-size:18px;margin-bottom:8px">Spielstand</h3><div class="st">${V.pl.map((p,i)=>`<div class="${i===A&&!r.pass?'ch':''}">${img(p[1],'av',`--ring:${RING[i]}`)}<span>${nm(i)}</span><b>${String(V.tt[i][0]).replace('-','−')}</b></div>`).join('')}</div></div>
<div class="bt"><button class="b p" data-a="next" ${done?'disabled':''}>${done?'Warte auf '+wait.map(nm).join(', '):V.ld_?'Zur Abrechnung':'Nächstes Spiel'}</button><button class="b" data-a="cards">Blätter ansehen</button></div></section>`}
function overHTML(){const o=V.pl.map((_,i)=>[i,sf(i)]).sort((a,b)=>b[1].s-a[1].s);return `<section class="res ov"><h2>${finalLine()}</h2><div class="rk">${o.map(([i,f],k)=>`<div class="${k?'':'ch'}"><em>${o.findIndex(x=>x[1].s===f.s)+1}.</em>${img(V.pl[i][1],'av',`--ring:${RING[i]}`)}<span>${nm(i)}<small>${f.w} gewonnen, ${f.l} verloren</small></span><b>${String(f.s).replace('-','−')}</b></div>`).join('')}</div>${V.t0&&!G?`<p class="note">${esc(V.pl[0][0])} kann mit derselben Runde eine neue Partie starten. Bleib dafür einfach hier.</p>`:''}<div class="bt">${G?.net?'<button class="b p" data-a="reset">Neue Partie, gleiche Runde</button>':''}<button class="b ${G?.net?'':'p'}" data-a="list">Abrechnung ansehen</button><button class="b" data-a="quit">Zum Menü</button></div></section>`}
const sf=i=>{const t=V.tt[i],l=V.tt.reduce((s,x,j)=>s+(j===i?0:x[2]),0);return {p:t[0],w:t[1],l:t[2],b:(t[1]-t[2])*50,o:l*(V.n===4?30:40),s:t[0]+(t[1]-t[2])*50+l*(V.n===4?30:40)}};
function finalLine(){const s=V.pl.map((_,i)=>sf(i).s),m=Math.max(...s),w=s.map((x,i)=>x===m?i:-1).filter(i=>i>=0);return w.length>1?`Gleichstand mit ${m} Punkten: ${w.map(nm).join(' und ')}.`:`${nm(w[0])} ${w[0]===V.me?'gewinnst':'gewinnt'} mit ${m} Punkten.`}
function dlg(t,html){$('dlg').innerHTML=`<div class="hd"><h2>${t}</h2><button class="b" data-a="close">Schließen</button></div>${html}`;if(!$('dlg').open)$('dlg').showModal()}
const D_={
  list(){if(V.sp){dlg('Punkteliste',mau.liste(V));return}const S=V.pl.map((_,i)=>sf(i)),run=V.tt.map(t=>t[0]),rows=[];let no=V.no-(V.ph==='end'||V.ph==='over'?0:1);
    for(const [k,p,v] of V.ls.slice().reverse()){rows.push(`<tr><td>${no--}</td><td>${p<0?'eingepasst':gname({g:+k[0],hand:+k[1],sa:+k[2],swa:+k[3],ouv:+k[4]})}</td>${V.pl.map((_,i)=>`<td class="${v<0?'neg':''}">${i===p?`${v>0?'+':''}${v}<br><b>${run[i]}</b>`:''}</td>`).join('')}</tr>`);if(p>=0)run[p]-=v}
    const line=(l,f,c='')=>`<tr class="${c}"><td colspan="2">${l}</td>${S.map(f).map(x=>`<td class="${x<0?'neg':''}">${x}</td>`).join('')}</tr>`;
    dlg('Spielliste',`<div class="scroll"><table><tr><th>Nr.</th><th>Spiel</th>${V.pl.map(p=>`<th>${esc(p[0])}</th>`).join('')}</tr>${rows.reverse().join('')||'<tr><td colspan="6">Noch kein Spiel beendet.</td></tr>'}${line('Spielpunkte',s=>s.p,'sum')}${line('Gewonnen',s=>s.w)}${line('Verloren',s=>s.l)}${line('Bonus eigene Spiele',s=>s.b)}${line('Bonus Verlustspiele der anderen',s=>s.o)}${line('Gesamt',s=>s.s,'sum')}</table></div><p>Gesamtwertung nach Seeger-Fabian: 50 Punkte je gewonnenem Spiel, minus 50 je verlorenem, dazu ${V.n===4?30:40} für jedes Verlustspiel der anderen.</p>`)},
  last(){const l=V.lt;dlg('Letzter Stich',`<div class="cs" style="--cw:84px;gap:14px">${l.c.map((c,i)=>`<div>${card(c)}<p style="text-align:center"><b>${nm(V.act[(l.l+i)%3])}</b>${(l.l+i)%3===l.w?'<br>gewinnt':''}</p></div>`).join('')}</div>`)},
  cards(){dlg('Alle Blätter',(V.oc||[]).map((h,p)=>`<h3>${nm(V.act[p])}${p===V.d?' (Alleinspieler)':''}</h3><div class="cs">${sortH(h,V.a?.g).map(c=>card(c)).join('')}</div>`).join('')+`<h3>${V.a&&!V.a.hand?'Gedrückt':'Im Skat'}</h3><div class="cs">${V.sk.map(c=>card(c)).join('')}</div>`)},
  throw(){hold=true;clearTimeout(timer);const mp=V.act.indexOf(V.me),me=mp===V.d,A=esc(V.pl[V.act[V.d]][0]);
    const o=V.a.g===5?[[0,me?'Ich bekomme keinen Stich mehr':`${A} bekommt noch einen Stich`]]:me?[[1,'Alle restlichen Stiche gehören mir'],[2,'Ich habe schon gewonnen, der Rest ist egal']]:[[1,'Alle restlichen Stiche gehören uns'],[2,`${A} hat schon verloren`]];
    dlg('Karten hinwerfen',`<p>Was behauptest du? Die App prüft es gegen das beste Spiel der anderen Seite. <b>Ist es falsch, hast du das Spiel verloren.</b></p><div style="display:grid;gap:8px;margin-top:14px">${o.map(([k,l])=>`<button class="b" data-claim="${k}">${l}</button>`).join('')}${me&&V.cnt[mp]>=9&&V.w===mp?'<button class="b" data-a="up">Ich gebe auf, das Spiel ist verloren</button>':''}<button class="b" data-a="close">Doch weiterspielen</button></div>`)},
  rules(){if(V.sp){dlg('Regeln an diesem Tisch',mau.kurz(V.r));return}dlg('Kurzregeln',dt(`<p>Einer spielt allein gegen zwei. In Farbspielen und im Grand braucht er 61 der 120 Augen, im Null darf er keinen Stich bekommen.</p>
<h3>Reizen</h3><p>Mittelhand reizt Vorhand, danach Hinterhand den, der übrig ist. Es beginnt bei 18. Passen alle, kann Vorhand noch für 18 spielen, sonst wird eingepasst.</p>
<h3>Spielwert</h3><p>Grundwert mal Spitzen plus Gewinnstufen. Spitzen sind die lückenlosen Trümpfe ab Kreuz-Bube, die der Alleinspieler samt Skat hat (mit) oder nicht hat (ohne).</p><table><tr><th>Spiel</th><th>Grundwert</th></tr>${[4,3,2,1,0].map(g=>`<tr><td>${GN[g]}</td><td>${BASE[g]}</td></tr>`).join('')}<tr><td>Null, Hand, ouvert, ouvert Hand</td><td>23, 35, 46, 59</td></tr></table>
<p>Je eine Stufe: Spiel, Hand, Schneider (Gegenseite hat höchstens 30 Augen), Schneider angesagt, Schwarz (kein Stich), Schwarz angesagt, ouvert. Ansagen geht nur im Handspiel.</p>
<h3>Trumpf und Rang</h3><p>Buben sind immer Trumpf: Kreuz, Pik, Herz, Karo. Danach Ass, 10, König, Dame, 9, 8, 7. Im Null gilt Ass, König, Dame, Bube, 10, 9, 8, 7 ohne Trumpf.</p>
<h3>Augen</h3><p>Ass 11, Zehn 10, König 4, Dame 3, Bube 2. Der Skat zählt für den Alleinspieler.</p>
<h3>Verloren und überreizt</h3><p>Verlorene Spiele zählen doppelt minus. Liegt der Spielwert unter dem Reizwert, zählt das nächste passende Vielfache des Grundwerts als verloren.</p>
<h3>Hinwerfen</h3><p>Steht das Ergebnis fest, kannst du die Karten hinwerfen und sagen, was du behauptest. Stimmt es, wird sofort abgerechnet. Stimmt es nicht, verliert der Werfende das Spiel, und die App zeigt, warum. Wirft ein Gegenspieler falsch hin, haftet sein Partner mit.</p>
<h3>Bedienen</h3><p>Die ausgespielte Farbe muss bedient werden. Karten, die nicht erlaubt sind, sperrt die App.</p>
<p><a href="https://dskv.de/app/uploads/sites/18/2020/08/ISKO.pdf" target="_blank" rel="noopener">Internationale Skatordnung (PDF des Deutschen Skatverbands)</a></p>`))}};
function render(){
  {const c=Net.raumcode();c?SkatRaum.start(c):SkatRaum.stopp()}Net.da();
  if(V&&V.key+V.ph!==lastKey){lastKey=V.key+V.ph;sel=[];gs=null;opt={};handMode=false;tip=null;taken=[];bube=null;vormau=false;if(V.ph==='end'||V.ph==='bid'&&V.act?.includes(V.me))ff=false}
  setDeck();[...TISCH,blatt()].forEach(hol);document.body.classList.toggle('de',dkDe);const foc=document.activeElement?.id,inG=!!(V||Net.join);$('start').hidden=inG;$('game').hidden=!inG;
  if(!inG){const n=$('name'),pos=foc==='name'?n.selectionStart:null;$('start').innerHTML=startHTML();if(foc)$(foc)?.focus();if(pos!==null)$('name').setSelectionRange(pos,pos);return}
  if(!G&&Net.join&&(!V||(V.me<0&&V.ph!=='lobby')||(Net.gone&&Date.now()-Net.gone>3500))){$('game').innerHTML=`<div style="margin:auto;text-align:center;display:grid;gap:14px;justify-items:center"><h2>${Net.full?'Diese Partie läuft schon':V?'Verbindung zum Gastgeber unterbrochen':'Tisch wird gesucht …'}</h2><p class="note">${Net.full?'Ein freier Platz ist nicht mehr da.':'Es geht weiter, sobald der Gastgeber die Seite wieder offen hat.'}</p><button class="b" data-a="quit">Zum Menü</button></div>`;return}
  $('game').classList.toggle('lern',!!V.tr);$('game').classList.toggle('drop',V.ph==='drop'&&!openSk().length||handMode);if(V.ph!=='lobby')zeigen();$('game').style.setProperty('--uhr',-(performance.now()/1000).toFixed(2)+'s');$('game').innerHTML=V.ph==='lobby'?lobbyHTML():V.sp?mauHTML():gameHTML();if(V.act||V.sp)hilfe();if(foc)$(foc)?.focus()}
// ---------- Hilfe: jeder schaltet sie für sich ein. Sie nutzt nur, was der Spieler selbst wissen darf ----------
let rat=null,reizRat=null;
const ratKey=()=>V?`${V.tid}.${V.no}.${V.key}.${V.ph}.${V.act?openSk().length:0}`:'';
const spText=(cards,g)=>{const p=spitzen(cards,g);return `${p.mit?'mit':'ohne'} ${p.n}, Spiel ${p.n+1}, mal ${BASE[g]}`};
const wissen=()=>{const mp=V.act.indexOf(V.me),h=V.x.h||[],sk=V.x.sk?maskOf(V.x.sk):0;return {mp,h,sk,
  S:{g:V.a.g,d:V.d,h:V.cnt.map((n,p)=>p===mp?h:p===V.d&&V.oh?V.oh:Array(n).fill(0)),t:V.t.slice(),lead:V.ld,seen:V.sn,sk,eyes:V.pe+skEyes(sk),dt:V.dt,n:V.nt,v:V.v.slice(),dp:V.dp}}};
// Begründung in Worten, nur aus überprüfbaren Tatsachen
function grund(S,p,c){const g=S.g,F=FS[g],h=S.h[p],me=p===S.d,un=~(S.seen|maskOf(h)|S.sk),t=S.t,hoeher=maskCards(HI[g][c]&un).sort((x,y)=>ST[g][y]-ST[g][x]),chef=!hoeher.length,tr=F[c]===4&&g!==5,name=q=>V.pl[V.act[q]][0],fn=f=>f===4?'Trumpf':SU[f];
  if(legal(h,t,g).length===1)return h.length===1?'Das ist deine letzte Karte.':'Du hast keine andere erlaubte Karte.';
  const rest=h.filter(x=>x!==c&&F[x]===F[c]).length,out=pop(SM[g][4]&un);
  const klein=!legal(h,t,g).some(x=>F[x]===F[c]&&ST[g][x]<ST[g][c]),egal='Das bringt nach meiner Rechnung im Schnitt am meisten.';
  if(g===5){
    if(!t.length)return !me&&!rest?`Deine einzige Karte in ${SU[F[c]]}. Danach kannst du bei dieser Farbe etwas anderes abwerfen.`:!klein||ST[5][c]>3?egal:me?'Klein ausspielen, dann müssen die anderen am ehesten darüber.':`Klein anspielen, damit ${name(S.d)} möglichst darüber muss.`;
    const w=t[winIdx(t,5)],wp=(S.lead+winIdx(t,5))%3;
    if(me)return beats(5,c,w)?`Darunter bleiben geht hier nicht.${t.length<2?` Jetzt muss ${name((p+1)%3)} noch höher legen.`:''}`:F[c]===F[t[0]]?`Du bleibst unter ${cn(w)}.${klein?'':' Leg so hoch wie möglich, die kleineren brauchst du noch.'}`:ST[5][c]>2?'Du musst nicht bedienen: gute Gelegenheit, eine gefährliche Karte abzuwerfen.':'Du musst nicht bedienen, der Stich geht an die anderen.';
    if(wp===S.d)return beats(5,c,w)?'Du kannst hier nicht drunter bleiben.':`${name(S.d)} liegt gerade vorn. Bleib darunter, dann könnte der Stich dort bleiben.`;
    return F[c]!==F[t[0]]?!rest?`Deine letzte Karte in ${SU[F[c]]}. Danach musst du diese Farbe nicht mehr bedienen.`:ST[5][c]>2?'Wirf etwas Hohes ab, die kleinen Karten brauchst du noch.':egal:(S.d-S.lead+3)%3>=t.length?!klein?egal:`${name(S.d)} kommt noch dran. Je kleiner du bleibst, desto eher muss er drüber.`:klein&&ST[5][c]<3?egal:'Dieser Stich ist für den Alleinspieler ungefährlich, werde etwas Hohes los.'}
  if(!t.length){
    if(tr)return chef&&!out?'Außer dir hat niemand mehr Trumpf. Der Stich ist dir sicher.':chef?`Trumpf ziehen: Die Karte kann niemand schlagen, und ${out===1?'ein Trumpf ist':out+' Trümpfe sind'} noch draußen.`:'Trumpf spielen, damit die anderen ihre hohen Trümpfe hergeben müssen.';
    if(chef)return `${h.some(x=>x!==c&&F[x]===F[c]&&ST[g][x]>ST[g][c])?`Höher sind in ${fn(F[c])} nur noch deine eigenen Karten.`:`In ${fn(F[c])} ist das jetzt die höchste Karte.`}${out?' Nur ein Trumpf könnte sie noch schlagen.':' Der Stich ist dir sicher, es ist kein Trumpf mehr draußen.'}`;
    if(!me&&(p+1)%3===S.d&&rest>=2)return `${name(S.d)} kommt direkt nach dir. Faustregel: kurzer Weg, lange Farbe.`;
    if(!me&&(p+2)%3===S.d&&rest<=1)return `${name(S.d)} kommt zuletzt dran. Faustregel: langer Weg, kurze Farbe.`;
    return eye(c)<=4?`Kostet wenig Augen. Höher ${hoeher.length===1?'ist':'sind'} in ${fn(F[c])} noch: ${hoeher.slice(0,3).map(cn).join(', ')}.`:egal}
  const wi=winIdx(t,g),w=t[wi],wp=(S.lead+wi)%3,letzt=t.length===2,schlaegt=beats(g,c,w),ts=t.reduce((x,k)=>x+eye(k),0),freund=!me&&wp!==S.d;
  if(schlaegt){const e=ts+eye(c),st=tr&&F[t[0]]!==4?'Stechen: ':'';
    if(letzt)return `${st}Du holst den Stich sicher, ${e} Augen.`;
    const nach=hoeher.length;return `${st}Du liegst damit vorn. ${nach?`Darüber geht nur noch ${hoeher.slice(0,3).map(cn).join(', ')}${nach>3?' und mehr':''}${tr?'':out?' oder ein Trumpf':''}.`:tr||!out?'Schlagen kann das niemand mehr.':'Schlagen kann das nur noch ein Trumpf.'}`}
  if(freund){const leer=f=>S.v[S.d]>>f&1,fertig=letzt||(S.d-S.lead+3)%3<t.length||!(HI[g][w]&un&SM[g][F[w]]&&!leer(F[w]))&&(F[w]===4||!out||leer(4));
    return eye(c)>=3?`${name(wp)} spielt mit dir und liegt vorn${fertig?', der Stich ist euch sicher':''}. Schmieren: Gib Augen dazu.`:`${name(wp)} spielt mit dir und liegt vorn. ${fertig?'Der Stich gehört euch auch so, behalte deine starken Karten.':`Aber ${name(S.d)} kann noch drüber, gib deshalb nicht zu viel.`}`}
  const blank=F[c]!==F[t[0]]&&!rest&&!tr&&h.some(x=>F[x]===4);
  return `${cn(w)} liegt vorn und gehört ${name(wp)}. ${!legal(h,t,g).some(x=>eye(x)<eye(c))?'Gib so wenig Augen wie möglich':'Etwas Billigeres lohnt sich hier nach meiner Rechnung nicht'}${blank?`, und danach kannst du ${fn(F[c])} stechen`:''}.`}
function berate(){if(V.sp)return V.ph==='mau'&&V.w===V.me?{k:ratKey(),...mau.tipp(V)}:null;const mp=V.act?.indexOf(V.me)??-1;if(mp<0||!V.x.h)return null;const h=V.x.h,k=ratKey(),mine=V.w===mp;
  if(V.ph==='bid'){const id=[V.tid,V.t0,V.no].join('.');if(reizRat?.id!==id)reizRat={id,...reizTipp(h,mp)};const {lim,gut:x,risk:y}=reizRat,[,,val,turn,st]=V.b,
      sp=z=>z.g===5?z.wert===46?'Null ouvert':'Null':GN[z.g],n=st===3?18:turn?val:nextBid(val),
      tz=z=>`${z.tr===1?'nur ein Trumpf':`nur ${z.tr} Trümpfe`}${z.bu?z.bu===1?', davon ein Bube':'':' und kein Bube'}`,
      was=x?`${sp(x)} ist ein gutes Spiel.${x.wert>lim?` Rein rechnerisch zählt es ${x.wert}, aber liegt ein Bube im Skat, wird es weniger.`:''}`
        :y?`Am ehesten ginge ${sp(y)}, ${y.g===5?'das ist aber riskant':y.duenn&&(y.g<4)?`aber das sind ${tz(y)}`:y.duenn?'aber ohne Buben ist das riskant':'aber das ist riskant'}. Die ${y.wert} sind nur der Rechenwert.`:'Dein Blatt ist zu schwach für ein eigenes Spiel.';
    if(!mine)return {k,t:lim?`Reize höchstens bis ${lim}. ${was}`:y?`Eher passen. ${was}`:was};
    return {k,t:lim>=n?`<b>Ja sagen,</b> höchstens bis ${lim}. ${was}`:lim?`<b>Passen.</b> Weiter als ${lim} ist zu riskant. ${was}`:`<b>${y?'Eher passen':'Passen'}.</b> ${was}`}}
  if(V.ph==='hand'&&mine){const x=botHand(h,mp,V.b[2],2);return {k,t:x?`<b>${GN[x.g]} Hand</b> ist stark genug, auch ohne den Skat. Hand zählt eine Stufe mehr.`:'<b>Skat aufnehmen.</b> Für ein Handspiel ist das Blatt nicht sicher genug.'}}
  if(V.ph==='drop'&&mine){if(openSk().length)return null;const x=botDeclare(h,mp,V.b[2],2),w=x.g===5?nullVal(false,x.ouv):minValue({g:x.g,cards:h});
    return {k,drop:x.drop,g:x.g,ouv:x.ouv,t:`<b>${GN[x.g]}${x.ouv?' ouvert':''} spielen</b> und ${x.drop.map(cn).join(' und ')} drücken. ${x.g===5?`Zählt ${w}.`:`Zählt ${w} (${spText(h,x.g)}).`}${w<V.b[2]?` Achtung, überreizt: Du brauchst ${V.b[2]}, also mindestens eine Stufe mehr, zum Beispiel Schneider.`:''}`}}
  if(V.ph==='play'&&mine){const {S}=wissen(),A={...V.a,cards:V.x.c12},c=V.tr?festerRat(S,A):botPlay(S,A,2,350);return {k,c,t:`<b>${cn(c)} spielen.</b> ${grund(S,mp,c)}`}}
  if((V.ph==='play'||V.ph==='trick')&&V.a)return {k,t:standText()};
  return null}
function stand(){const {mp,h,sk}=wissen(),g=V.a.g,un=~(V.sn|maskOf(h)|sk)>>>0,lauf=V.ph==='trick'?0:V.t.reduce((s,c)=>s+eye(c),0),weg=maskCards(V.sn).reduce((s,c)=>s+eye(c),0)-lauf,al=V.pe+(sk?skEyes(sk):0);
  return {mp,h,sk,g,un,al,geg:weg-V.pe,out:g===5?0:pop(SM[g][4]&un),kennt:!!sk}}
function standText(){const s=stand();if(s.g===5)return s.mp===V.d?'Null: Du darfst keinen Stich bekommen.':'Null: Bringt den Alleinspieler dazu, einen Stich zu nehmen.';
  const tr=s.out?`Noch ${s.out===1?'ein Trumpf':s.out+' Trümpfe'} ${s.mp===V.d&&s.kennt?'bei den anderen':'nicht gesehen'}.`:'Alle anderen Trümpfe sind gefallen.';
  return s.mp===V.d?`Du hast ${s.al} Augen${s.kennt?'':' ohne Skat'}, ${s.al>=61?'das reicht schon':`du brauchst noch ${61-s.al} bis zu den 61`}. ${tr}`:`Ihr habt ${s.geg} Augen, ${s.geg>=60?'das reicht schon':`zum Gewinnen braucht ihr noch ${60-s.geg}`}. ${tr}`}
function hilfDlg(){const mp=V.act?.indexOf(V.me)??-1;if(mp<0)return;const h=V.x.h||[],T=rat?.k===ratKey()?`<div class="kurz">${rat.t}</div>`:'';
  if(!V.a){const f12=h.length===12,gut=V.ph==='bid'?reizRat?.g:rat?.g,ein=g=>{const s=V.ph==='bid'&&reizRat?.l?.[g]?.s;return typeof s==='number'?`<br><i class="e${s}">${['zu schwach','riskant','gut'][s]}</i>`:''},w=g=>minValue({g,cards:h});
    dlg('Reizhilfe',`${T}<p><b>Der Wert ist rein rechnerisch.</b> Er sagt, wie hoch du höchstens reizen darfst, nicht ob du gewinnst.${V.ph==='bid'?' Ob dein Blatt dafür reicht, steht darunter.':''}</p><table class="rw"><tr><th>Spiel</th><th>Rechnung</th><th>Wert</th><th>Hand</th></tr>${[0,1,2,3,4].map(g=>`<tr class="${g===gut?'gut':''}"><td>${gsym(g)} ${GN[g]}</td><td>${spText(h,g)}${ein(g)}</td><td><b>${w(g)}</b></td><td>${f12?'':w(g)+BASE[g]}</td></tr>`).join('')}<tr class="${gut===5?'gut':''}"><td>Null</td><td>fester Wert${ein(5)}</td><td><b>23</b></td><td>${f12?'':35}</td></tr><tr><td>Null ouvert</td><td>fester Wert</td><td><b>46</b></td><td>${f12?'':59}</td></tr></table>
<h3>So rechnest du</h3><p>${dt('Zähle ab Kreuz-Bube, wie viele Trümpfe du lückenlos von oben hast. Das ist „mit“. Fehlt dir der Kreuz-Bube, zähle, wie viele dir von oben fehlen, bis dein erster Trumpf kommt. Das ist „ohne“.')} Dann eins für das Spiel dazu, dann mal Grundwert.</p><p>Beispiel: ohne 3, Spiel 4, mal 10 = 40.</p>${V.ph==='bid'?`<p>${dt('Liegt ein fehlender Bube im Skat, ändert sich „ohne“ und der Wert kann kleiner werden. Reize bei „ohne“ also nicht zu knapp.')}</p>`:`<p>Gereizt ist bis ${V.b[2]}. Dein Spiel muss mindestens so viel wert sein.</p>`}<p>Die hinterlegte Zeile passt nach meiner Rechnung am besten zu deinem Blatt. Es ist eine Schätzung, keine Garantie.</p>`);return}
  const s=stand(),g=s.g,zeile=(n,cs)=>`<div class="zz"><b>${n}</b><div>${cs.map(c=>`<span class="z ${s.h.includes(c)?'du':s.sk&1<<c?'sk':V.sn&1<<c?'weg':''}">${g!==5&&(c&7)===7?gsym(c>>3):''}${RN[c&7]}</span>`).join('')}</div></div>`,
    ord=f=>maskCards(SM[g][f]).sort((x,y)=>ST[g][y]-ST[g][x]),hoch=[0,1,2,3].filter(f=>SM[g][f]).map(f=>{const o=ord(f),top=o.find(c=>!(V.sn&1<<c)&&!(s.sk&1<<c));if(top==null)return `${SU[f]} ist komplett weg.`;const dein=s.h.includes(top);return `${SU[f]}: Am höchsten ist jetzt ${RL[top&7]}, ${dein?'<b>und du hast sie</b>':'noch nicht gesehen'}.`}),
    leer=V.act.map((i,p)=>p===mp?'':[0,1,2,3,4].filter(f=>V.v[p]>>f&1&&(f===4||SM[g][f])).map(f=>`${esc(V.pl[i][0])} hat ${f===4?'keinen Trumpf':`kein ${SU[f]}`} mehr.`).join(' ')).filter(Boolean);
  dlg('Karten zählen',`${T}<p>${standText()}</p><div class="zt">${g===5?'':zeile('Trumpf',ord(4))}${[3,2,1,0].filter(f=>SM[g][f]).map(f=>zeile(`${gsym(f)} ${SU[f]}`,ord(f))).join('')}</div><p class="leg"><span class="z du">A</span> deine <span class="z">A</span> noch draußen${s.kennt?'':' oder im Skat'} <span class="z weg">A</span> schon gefallen${s.kennt?' <span class="z sk">A</span> von dir gedrückt':''}</p><h3>Was jetzt zählt</h3>${hoch.map(x=>`<p>${x}</p>`).join('')}${leer.map(x=>`<p>${x}</p>`).join('')}
${g===5?'':`<h3>Merksätze</h3><p>${mp===V.d?'Zieh zuerst Trumpf, damit deine Asse und Zehnen durchkommen. Zähl mit, wie viele Trümpfe noch draußen sind.':'Liegt dein Partner sicher vorn, gib ihm viele Augen (schmieren). Liegt der Alleinspieler vorn, gib wenig. Kommt er direkt nach dir, spiel eine lange Farbe an, kommt er als Letzter, eine kurze.'}</p>`}`)}
function hilfe(){if(!V||!set.hilf&&!V.tr||V.tr&&V.ph!=='play'&&V.ph!=='trick'||!V.act&&!(V.sp&&V.ph==='mau')||rat?.k===ratKey())return;clearTimeout(hilfe.z);const k=ratKey();hilfe.z=setTimeout(()=>{if(!V||ratKey()!==k)return;try{rat=berate()||{k,t:''}}catch(e){console.error(e);rat={k,t:''}}render()},60)}
const hilfZeile=()=>{if(!set.hilf||V.tr||!V.act?.includes(V.me))return '';const t=rat?.k===ratKey()?rat.t:'…';return t?`<div class="hilf"><img src="bilder/manfred.svg?v=19" alt="Manfred"><span>${t}</span><button data-a="mehr" id="mehr">${V.a?'Karten zählen':'Rechnung zeigen'}</button></div>`:''};
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.disabled)return;const d=t.dataset;
  if(d.wahl){wahlDlg(d.wahl);return}
  if(d.lekt){lektion(+d.lekt);return}
  if(d.antw){lernAntwort(+d.antw);return}
  if(d.c&&V?.tr&&V.ph==='frage'){const c=+d.c,f=TRAINER.L[V.tr.i].f[V.tr.q];if(f.z){sel=sel.includes(c)?sel.filter(x=>x!==c):[...sel.slice(-1),c];render()}else lernAntwort(c);return}
  if(d.spiel){gefragt=true;set.sp=+d.spiel;saveSet();render();scrollTo(0,0);return}
  if(d.fertig||d.regel){set.regeln=d.fertig?{...MAU.FERTIG[+d.fertig][1]}:MAU.pruefe({...set.regeln,[d.regel]:+d.v});saveSet();const y=$('dlg').scrollTop;wahlDlg('regeln');$('dlg').scrollTop=y;
    if(G?.net&&G.ph==='lobby'&&G.cfg.sp){G.cfg.r={...set.regeln};G.key++;changed()}else render();return}
  if(V?.sp){const h=V.x.h||[],leg=(c,f)=>act({k:'card',c,f,m:vormau?1:0,no:V.no});
    if(d.c){const c=+d.c;if(MAU.rang(c)===MAU.BU&&h.length>1){bube=bube===c?null:c;render()}else leg(c,-1);return}
    if(d.wf){leg(bube,+d.wf);return}
    if(d.mz){if(d.mz==='zurueck'){bube=null;render()}else if(d.mz==='vormau'){vormau=!vormau;render()}else act({k:d.mz,no:V.no});return}}
  if(d.set){set[d.set]=JSON.parse(d.v);if($('dlg').open)$('dlg').close();if(d.set==='n'||d.set==='mode')set.more=set.n-1;saveSet();if(G?.net&&G.ph==='lobby'){Object.assign(G.cfg,{deck:set.deck,rounds:G.cfg.sp?set.mr:set.rounds});G.key++;changed()}else render();return}
  if(d.pick){const v=+d.v;if(d.pick==='me'){const i=set.opp.indexOf(v);if(i>=0)set.opp[i]=set.av;set.av=v}else{const k=+d.pick,i=set.opp.slice(0,sn()-1).indexOf(v),o=set.opp[k];if(v===set.av)set.av=o;else if(i>=0)set.opp[i]=o;set.opp[k]=v}saveSet();render();if(d.pick!=='me')wahlDlg('opp');return}
  if(d.join){Net.last=null;Net.full=false;Net.enter(d.join);render();return}
  if(d.bid){act({k:'bid',v:JSON.parse(d.bid)});return}
  if(d.g){gs=+d.g;if(V.ph==='drop'&&gs!==5)opt.ouv=false;if(V.ph==='drop'&&gs===5&&V.b[2]>23)opt.ouv=true;render();return}
  if(d.c){const c=+d.c;if(V.ph==='drop'){sel=sel.includes(c)?sel.filter(x=>x!==c):[...sel.slice(-1),c];render()}else act({k:'card',c});return}
  if(d.take){taken.push(+d.take);render();return}
  if(d.claim){$('dlg').close();act({k:'claim',no:V.no,kind:+d.claim});return}
  const a=d.a;if(!a)return;
  if(a==='platz'){if(!clean(set.name)){const e=$('name');e.focus();e.scrollIntoView({block:'center'});return}Net.warteName=false;Net.peers();return}
  if(a==='absagen'){Net.einl=null;store.set('einl',null);render();return}
  if(a==='zurueck'){Net.lade(store.get('letzter').code);return}
  if(a==='netz'){dlg('Verbindung',`<p>Eine funktionierende Leitung genügt.</p>${SkatRaum.server.map(([n,o,g])=>`<p><b>${esc(n)}</b>: ${o?'verbunden':'nicht verbunden'}${!o&&g?` (${esc(g)})`:''}</p>`).join('')}<p>Andere Geräte an diesem Tisch: ${Net.leute().length}. Fassung 19.</p>`);return}
  if(a==='einladen'){const u=SkatRaum.link(G?.code),ok=t=>{const e=$('geteilt');if(e)e.textContent=t};
    if(navigator.share)navigator.share({title:sname(G?.cfg.sp)+' am Stammtisch',text:`${clean(set.name)||'Jemand'} lädt dich zu${G?.cfg.sp?' Mau-Mau':'m Skat'} ein:`,url:u}).catch(()=>{});
    else navigator.clipboard?.writeText(u).then(()=>ok('Link kopiert: '+u),()=>ok(u))??ok(u);return}
  if(a==='lernen'){if($('dlg').open)$('dlg').close();clearTimeout(timer);if(G?.tr){G=null;V=null}lern=true;const i=letzteL;render();scrollTo(0,0);if(i!=null){const e=$('lekt'+i);if(e){e.closest('details').open=true;e.scrollIntoView({block:'center'})}}return}
  if(a==='lernzu'){lern=false;render();scrollTo(0,0);return}
  if(a==='lweiter'){lernWeiter();return}
  if(a==='lzwei'){if(sel.length===2)lernAntwort(sel.slice());return}
  if(a==='wechsel'){gefragt=false;render();scrollTo(0,0);return}
  if(a==='info'){infoDlg();return}if(a==='inst'){instDlg();return}
  if(a==='installieren'){SkatRaum.installieren();return}
  if(a==='close')$('dlg').close();else if(D_[a])D_[a]();
  else if(a==='solo'||a==='open'){if(a==='open'){if(!clean(set.name)){const e=$('name');e.focus();e.scrollIntoView({block:'center'});return}Net.einl=null;store.set('einl',null)}newGame(a==='open');changed()}
  else if(a==='resume'){store.set('zu',null);G=oldNames(store.get(ablage(set.sp)));changed()}
  else if(a==='begin'){if(!G||G.ph!=='lobby')return;const pl=G.pl.filter(p=>p.k!=='open'),n=Math.max(pl.length,G.cfg.sp&&+d.v===2?2:+d.v===4?4:3),used=pl.map(p=>p.av);
    while(pl.length<n){const f=[0,1,2,3].find(x=>!used.includes(x))??pl.length;used.push(f);pl.push(bot(pl.length,f))}
    G.pl=pl;G.cfg.n=n;G.cfg.level=set.level;newDeal();changed()}
  else if(a==='tischmenu')dlg('Tisch',`<div class="wahl"><button class="b p" data-a="reset">Tisch zurücksetzen<small>Alle Mitspieler bleiben am Tisch</small></button><button class="b" data-a="quit">Tisch verlassen</button></div><p>Beim Zurücksetzen kommen alle wieder in den Warteraum. Das laufende Spiel und der Spielstand werden gelöscht. Danach kannst du Kartenblatt und Länge neu wählen und die Karten geben.</p>`)
  else if(a==='reset'){$('dlg').close();reset()}
  else if(a==='frei'){const p=G?.pl[+d.v];if(G?.ph==='lobby'&&p?.k==='net'&&p.off){G.pl[+d.v]={name:'',av:0,k:'open'};G.key++;changed()}}
  else if(a==='quit'){$('dlg').close();clearTimeout(timer);if(G){const net=G.net,ov=G.ph==='over'||G.ph==='lobby',wo=ablage(G.cfg.sp);set.sp=G.cfg.sp?1:0;gefragt=true;G=null;V=null;if(ov)store.set(wo,null);store.set('zu',1);if(net)Net.close();render()}else Net.leave()}
  else if(a==='sub'){const p=G.pl[+d.v];p.k='bot';p.off=false;changed()}
  else if(a==='both'){taken=V.x.sk.slice();render()}
  else if(a==='ff'){ff=true;render();loop()}
  else if(a==='next')act({k:'next'});else if(a==='skat')act({k:'skat'});
  else if(a==='hm'){handMode=!handMode;gs=null;opt={};render()}
  else if(a==='sayhand')act({k:'hand',g:gs,...ann()});
  else if(a==='saydrop')act({k:'drop',g:gs,ouv:gs===5&&!!opt.ouv,drop:sel});
  else if(a==='up'){$('dlg').close();act({k:'up'})}
  else if(a==='hilfe'){set.hilf=!set.hilf;rat=null;saveSet();render()}
  else if(a==='mehr')hilfDlg();
  else if(a==='uebern'){if(rat?.drop){sel=rat.drop.slice();gs=rat.g;opt={ouv:rat.ouv};render()}}});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.o){opt[t.dataset.o]=t.checked;if(t.checked&&V.ph==='hand'&&gs!==5){if(t.dataset.o==='ouv')opt.sa=opt.swa=true;if(t.dataset.o==='swa')opt.sa=true}if(!t.checked&&t.dataset.o==='sa')opt.swa=opt.ouv=false;if(!t.checked&&t.dataset.o==='swa')opt.ouv=false;render()}});
$('dlg').addEventListener('close',()=>{if(hold){hold=false;loop()}});
document.addEventListener('input',e=>{if(e.target.id==='name'){set.name=e.target.value;saveSet();clearTimeout(Net.nt);Net.nt=setTimeout(()=>Net.da(),600)}});
document.addEventListener('skat-neu',()=>{if(!V)render()});
// Angefangene Partie nach Neuladen fortsetzen
saveSet();const hot=window.claude?.hot;hot?.snapshot?.(()=>({run:!!G}));
const boot=()=>{const g=oldNames(store.get(store.get('akt')==='mau'?'mau':'game')),ein=SkatRaum.eingeladen,j=store.get('join'),e=store.get('einl'),jung=x=>x&&Date.now()-(x.t||0)<FRISCH;
  if(ein&&!(g?.net&&g.code===ein)&&!(j&&j.code===ein))Net.lade(ein);
  else if(g?.net&&g.code&&Date.now()-(g.t0||0)<FRISCH&&!store.get('zu')){G=g;changed()}
  else if(jung(j)&&j.code){Net.join=j;render()}
  else{if(jung(e)&&e.code){Net.einl={...e,seit:Date.now()};setTimeout(()=>{if(!V)render()},9000)}render()}
  if(!clean(set.name))Net.warteName=true;Net.init()};
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
window.SKAT={get G(){return G},get V(){return V},Net};
}
