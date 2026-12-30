// Copyright (c) 2026 Michael Behrmann. Alle Rechte vorbehalten. Siehe LICENSE.
// ---------- Skat-Regelwerk nach Internationaler Skatordnung ----------
// Karte 0..31: Farbe = c>>3 (0 Karo, 1 Herz, 2 Pik, 3 Kreuz), Rang = c&7 (7 8 9 D K 10 A B)
// Spiel g: 0..3 Farbspiel, 4 Grand, 5 Null. Positionen 0 Vorhand, 1 Mittelhand, 2 Hinterhand
const EYES=[0,0,0,3,4,10,11,2],BASE=[9,10,11,12,24],NRANK=[0,1,2,5,6,3,7,4];
const eye=c=>EYES[c&7];
const FS=[],ST=[],HI=[],SM=[];
for(let g=0;g<6;g++){
  FS[g]=[];ST[g]=[];HI[g]=[];SM[g]=[0,0,0,0,0];
  for(let c=0;c<32;c++){const s=c>>3,r=c&7;
    if(g===5){FS[g][c]=s;ST[g][c]=NRANK[r]}
    else if(r===7){FS[g][c]=4;ST[g][c]=20+s}
    else{FS[g][c]=s===g?4:s;ST[g][c]=r}
    SM[g][FS[g][c]]|=1<<c}
  for(let c=0;c<32;c++){HI[g][c]=0;for(let d=0;d<32;d++)if(FS[g][d]===FS[g][c]&&ST[g][d]>ST[g][c])HI[g][c]|=1<<d}
}
const pop=x=>{let n=0;x>>>=0;while(x){x&=x-1;n++}return n};
const maskOf=a=>a.reduce((m,c)=>m|1<<c,0);
const BIDS=(()=>{const s=new Set([23,35,46,59]);for(let g=0;g<4;g++)for(let m=2;m<=18;m++)s.add(BASE[g]*m);for(let m=2;m<=11;m++)s.add(24*m);return [...s].sort((a,b)=>a-b)})();
const nextBid=v=>BIDS.find(b=>b>v);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(){const d=shuffle([...Array(32).keys()]);
  // 3 - Skat - 4 - 3
  return {h:[0,1,2].map(p=>[...d.slice(p*3,p*3+3),...d.slice(11+p*4,15+p*4),...d.slice(23+p*3,26+p*3)]),skat:d.slice(9,11)}}
function spitzen(cards,g){const m=maskOf(cards),o=[31,23,15,7];if(g<4)for(let r=6;r>=0;r--)o.push(g*8+r);
  const has=!!(m&1<<31);let n=0;while(n<o.length&&!!(m&1<<o[n])===has)n++;return {n,mit:has}}
const nullVal=(hand,ouv)=>ouv?(hand?59:46):(hand?35:23);
// a: Ansage {g,hand,sa,swa,ouv,bid,cards(12 Karten des Alleinspielers)}
function minValue(a){if(a.g===5)return nullVal(a.hand,a.ouv);const sp=spitzen(a.cards,a.g).n;
  return BASE[a.g]*(sp+1+(a.hand?1:0)+(a.sa?2:0)+(a.swa?2:0)+(a.ouv?1:0))}
function score(a,eyes,dt,tricks=10){
  if(a.g===5){const v=nullVal(a.hand,a.ouv),won=dt===0;return {won,value:v,pts:won?v:-2*v,over:false}}
  const sp=spitzen(a.cards,a.g),schwarz=dt===tricks||dt===0,schn=schwarz||eyes>=90||eyes<=30;
  let won=eyes>=61&&(!a.sa||eyes>=90)&&(!a.swa||dt===tricks);
  const mult=sp.n+1+(a.hand?1:0)+(schn||a.sa?1:0)+(a.sa?1:0)+(schwarz||a.swa?1:0)+(a.swa?1:0)+(a.ouv?1:0);
  let value=BASE[a.g]*mult,over=false;
  if(value<a.bid){over=true;won=false;value=BASE[a.g]*Math.ceil(a.bid/BASE[a.g])}
  return {won,value,pts:won?value:-2*value,over,mult,sp,schn,schwarz}}
function legal(h,t,g){if(!t.length)return h;const f=FS[g][t[0]],l=h.filter(c=>FS[g][c]===f);return l.length?l:h}
const beats=(g,a,b)=>FS[g][a]===FS[g][b]?ST[g][a]>ST[g][b]:FS[g][a]===4&&g!==5;
function winIdx(t,g){let w=0;for(let i=1;i<t.length;i++)if(beats(g,t[i],t[w]))w=i;return w}
// Stichspiel-Zustand S: g,d(Alleinspieler),h[3],t(Stich),lead,seen,sk(Skat-Maske),eyes,dt,n(gespielte Stiche),v[3](fehlende Farben)
const turnOf=S=>(S.lead+S.t.length)%3;
function play(S,c){const p=turnOf(S),g=S.g;S.h[p]=S.h[p].filter(x=>x!==c);
  if(S.t.length&&FS[g][c]!==FS[g][S.t[0]])S.v[p]|=1<<FS[g][S.t[0]];
  S.t.push(c);S.seen|=1<<c;
  if(S.t.length<3)return null;
  const w=(S.lead+winIdx(S.t,g))%3,e=S.t.reduce((s,x)=>s+eye(x),0),r={cards:S.t,lead:S.lead,w,e};
  if(w===S.d){S.eyes+=e;S.dt++}S.n++;S.lead=w;S.t=[];return r}
const cloneS=S=>({g:S.g,d:S.d,h:S.h.slice(),t:S.t.slice(),lead:S.lead,seen:S.seen,sk:S.sk,eyes:S.eyes,dt:S.dt,n:S.n,v:S.v.slice()});
const finished=(S,a)=>S.n===10||(S.g===5&&S.dt>0)||(!!a.swa&&S.g!==5&&S.dt<S.n);

// ---------- Computerspieler ----------
const best=(a,f)=>{let b=a[0],s=-1e9;for(const c of a){const v=f(c);if(v>s){s=v;b=c}}return b};
function pol(S,p){
  const g=S.g,h=S.h[p],L=legal(h,S.t,g);if(L.length===1)return L[0];
  if(g===5)return polNull(S,p,L);
  const F=FS[g],Q=ST[g],me=p===S.d,un=~(S.seen|maskOf(h)|(me?S.sk:0)),boss=c=>!(HI[g][c]&un),t=S.t,n=t.length;
  const low=a=>best(a,c=>-(eye(c)*4+(F[c]===4?12:0)+Q[c]*.1+(boss(c)?14:0)));
  if(!n){
    const T=h.filter(c=>F[c]===4),N=h.filter(c=>F[c]!==4),out=pop(SM[g][4]&un),B=N.filter(boss);
    if(me){
      if(out&&T.length){const top=best(T,c=>Q[c]);if(boss(top)&&(g<4||T.length>1||out>1))return top;
        if(g<4&&(T.length>=out||T.length>4))return best(T,c=>-eye(c)*3-Q[c]*.1)}
      if(B.length)return best(B,c=>eye(c)-(g===4?0:pop(SM[g][F[c]]&maskOf(h))));
      if(N.length)return best(N,c=>-eye(c)*2+pop(SM[g][F[c]]&maskOf(h))*2-Q[c]*.1);
      return low(T)}
    if(!N.length)return low(T);
    const free=N.filter(c=>!(S.v[S.d]>>F[c]&1)),A=free.length?free:N,BB=B.filter(c=>A.includes(c));
    if(BB.length)return best(BB,c=>eye(c)-pop(SM[g][F[c]]&maskOf(h)));
    const mid=(p+1)%3===S.d;
    return best(A,c=>-eye(c)*1.5+(mid?1:-1)*pop(SM[g][F[c]]&maskOf(h))-Q[c]*.1)}
  const wi=winIdx(t,g),wc=t[wi],wp=(S.lead+wi)%3,tp=t.reduce((s,c)=>s+eye(c),0),last=n===2;
  const W=L.filter(c=>beats(g,c,wc)),follow=F[L[0]]===F[t[0]]&&L.every(c=>F[c]===F[t[0]]);
  if(me){
    if(last){if(W.length&&(follow||tp>=3))return best(W,c=>(c&7)===7?-ST[g][c]*.2:eye(c));return low(W.length&&!follow&&L.some(c=>F[c]!==4&&eye(c)<3)?L.filter(c=>F[c]!==4):L)}
    if(W.length){const b=W.filter(boss);
      if(follow&&F[L[0]]!==4){if(b.length)return best(b,eye);return low(L)}
      if(follow)return b.length?best(b,c=>-Q[c]):best(W,c=>-eye(c)*2-Q[c]*.1);
      if(tp>=3)return b.length?best(b,c=>eye(c)-Q[c]*.1):best(W,c=>Q[c]);
      const z=L.filter(c=>F[c]!==4&&eye(c)<4);return z.length?low(z):best(W,c=>-eye(c)-Q[c]*.1)}
    return low(L)}
  const dDone=(S.d-S.lead+3)%3<n;
  if(wp!==S.d&&(dDone||(boss(wc)&&(F[wc]===4||!(S.v[S.d]>>F[wc]&1)))))
    return best(L,c=>eye(c)-(F[c]===4?(c&7)===7?9:4:0)-(boss(c)&&F[c]!==4?3:0));
  if(last&&W.length)return best(W,c=>eye(c)-((c&7)===7?3:0)-Q[c]*.05);
  if(W.length){const b=W.filter(boss);if(b.length&&(follow||tp>=2))return best(b,c=>-Q[c]*.1+(dDone?eye(c):0))}
  return low(L)}
function polNull(S,p,L){
  const h=S.h[p],Q=ST[5],F=FS[5],me=p===S.d,t=S.t,un=~(S.seen|maskOf(h)|(me?S.sk:0)),len=c=>pop(SM[5][F[c]]&maskOf(h));
  if(!t.length)return me?best(L,c=>pop(HI[5][c]&un)*2-Q[c]-len(c)*.3)
    :best(L,c=>-Q[c]-len(c)*.6-(S.v[S.d]>>F[c]&1?8:0)-(pop(HI[5][c]&un)?0:9));
  const wc=t[winIdx(t,5)],follow=F[L[0]]===F[t[0]];
  if(me){if(!follow)return best(L,c=>Q[c]*2-len(c)-pop(SM[5][F[c]]&un&~HI[5][c])*-.5);
    const u=L.filter(c=>!beats(5,c,wc));return u.length?best(u,c=>Q[c]):best(L,c=>-Q[c])}
  if(!follow)return best(L,c=>Q[c]-len(c)*2);
  const dDone=(S.d-S.lead+3)%3<t.length,wp=(S.lead+winIdx(t,5))%3;
  if(!dDone)return best(L,c=>-Q[c]);
  if(wp===S.d){const u=L.filter(c=>!beats(5,c,wc));return u.length?best(u,c=>Q[c]):best(L,c=>-Q[c])}
  return best(L,c=>Q[c])}

function rollout(S,a){while(!finished(S,a))play(S,pol(S,turnOf(S)));return S}
const util=(S,a)=>{const r=score(a,S.eyes,S.dt,S.n);return r.pts+(r.won?50:-50)+(S.g===5?0:S.eyes*.25)};
// exakte Lösung der letzten Stiche (Augen des Alleinspielers)
function solve(S,al,be){
  if(S.g===5&&S.dt)return -1;if(S.n===10)return S.eyes;
  const p=turnOf(S),mx=p===S.d;let b=mx?-9:999,L=legal(S.h[p],S.t,S.g).slice();
  L.sort((x,y)=>ST[S.g][y]-ST[S.g][x]);
  for(const c of L){const N=cloneS(S);play(N,c);const v=solve(N,al,be);
    if(mx){if(v>b)b=v;if(b>al)al=b}else{if(v<b)b=v;if(b<be)be=b}if(al>=be)break}
  return b}
// zieht eine mögliche Kartenverteilung aus dem, was Spieler p wissen darf
function sample(S,p,a){
  const g=S.g,mine=maskOf(S.h[p]),knowSk=p===S.d&&!a.hand;
  const h=[null,null,null];h[p]=S.h[p];let used=S.seen|mine|(knowSk?S.sk:0);
  if(a.ouv&&p!==S.d){h[S.d]=S.h[S.d];used|=maskOf(h[S.d])}
  const slots=[];for(let q=0;q<3;q++)if(!h[q]){slots.push({q,n:S.h[q].length,v:S.v[q]})}
  if(!knowSk)slots.push({q:3,n:2,v:0});
  const U=[];for(let c=0;c<32;c++)if(!(used&1<<c))U.push(c);
  for(let tr=0;tr<25;tr++){
    const strict=tr<20,r=slots.map(s=>({...s,a:[]}));let ok=true;
    const ord=shuffle(U.slice()).map(c=>[c,r.filter(s=>!(s.v>>FS[g][c]&1)).length]).sort((x,y)=>x[1]-y[1]);
    for(const [c] of ord){
      let tot=0;const w=r.map(s=>{let x=s.n-s.a.length;if(x<=0||(strict&&s.v>>FS[g][c]&1))return 0;
        if(s.q===3&&!a.hand&&g<5&&FS[g][c]===4)x*=.05;else if(s.q===S.d&&g<5&&FS[g][c]===4)x*=1.8;
        else if(s.q===S.d&&g===5&&ST[5][c]<3)x*=1.7;tot+=x;return x});
      if(!tot){ok=false;break}let z=Math.random()*tot,i=0;while((z-=w[i])>0&&i<w.length-1)i++;
      while(!w[i])i=(i+1)%w.length;r[i].a.push(c)}
    if(!ok)continue;
    let sk=S.sk;for(const s of r)if(s.q===3)sk=maskOf(s.a);else h[s.q]=s.a;
    return {h,sk}}
  return {h:S.h.map(x=>x.slice()),sk:S.sk}}
function botPlay(S,a,level,ms=350,fix=0){ // fix: feste Zahl von Versuchen statt Zeitgrenze
  const p=turnOf(S),L=legal(S.h[p],S.t,S.g);if(L.length===1)return L[0];
  if(level===0)return Math.random()<.3?L[Math.random()*L.length|0]:pol(S,p);
  if(level===1)return pol(S,p);
  // Augen, die p kennt: Skat-Augen nur als Alleinspieler ohne Handspiel
  const pub=S.eyes-skEyes(S.sk),sum=L.map(()=>0),end=Date.now()+ms;let n=0;
  const left=S.h[p].length,sgn=p===S.d?1:-1;
  while(fix?n<fix:n<400&&(n<6||Date.now()<end)){
    const w=sample(S,p,a),cards=a.ouv||p===S.d&&!a.hand?a.cards:null;
    const dh=w.h[S.d],full=cards||[...dh,...S.dp,...maskCards(w.sk)],aw={...a,cards:full};
    for(let i=0;i<L.length;i++){
      const N=cloneS(S);N.h=w.h.slice();N.sk=w.sk;N.eyes=pub+skEyes(w.sk);play(N,L[i]);
      let u;if(left<=4&&!finished(N,aw)){const e=solve(N,-9,999);
        if(S.g===5){N.dt=e<0?1:0;N.n=10}else{const d0=N.dt,n0=N.n;N.dt=e===120&&d0===n0?10:e===0?0:Math.min(9,Math.max(1,d0));N.eyes=e;N.n=10}u=util(N,aw)}
      else u=util(rollout(N,aw),aw);
      sum[i]+=u*sgn}
    n++}
  let bi=0;for(let i=1;i<L.length;i++)if(sum[i]>sum[bi]+1e-9)bi=i;
  // Gegen den Null bei praktisch gleichwertigen Abwürfen die höchste Karte wählen, die kleinen bleiben wichtig
  if(fix&&S.g===5&&sgn<0&&S.t.length&&FS[5][L[0]]!==FS[5][S.t[0]])return best(L.filter((c,i)=>sum[i]>=sum[bi]-n),c=>ST[5][c]);
  return L[bi]}
// Rat mit festem Zufall: dieselbe Lage ergibt immer denselben Rat, so lässt er sich vorab prüfen
function festerRat(S,a,fix=S.h[turnOf(S)].length<5?120:500){const alt=Math.random;let z=(maskOf(S.h[turnOf(S)])^Math.imul(S.seen|0,2654435761)^maskOf(S.t)*7)|0;
  Math.random=()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  try{return botPlay(S,a,2,0,fix)}finally{Math.random=alt}}
const maskCards=m=>{const r=[];for(let c=0;c<32;c++)if(m&1<<c)r.push(c);return r};
const skEyes=m=>maskCards(m).reduce((s,c)=>s+eye(c),0);
// Güte eines Blattes nach dem Drücken
function shape(m,g){
  let s=0;
  if(g===5){for(let f=0;f<4;f++){const r=[];for(let c=f*8;c<f*8+8;c++)if(m&1<<c)r.push(NRANK[c&7]);r.sort((a,b)=>a-b);r.forEach((x,i)=>s-=Math.max(0,x-2*i)**1.5)}return s}
  for(let f=0;f<4;f++){if(f===g)continue;const x=m>>>(f*8)&127,n=pop(x),A=x>>6&1,Z=x>>5&1,K=x>>4&1;
    if(!n){s+=7;continue}
    s+=A*11+(A&&Z?10:0)-(n-A-(A&&Z?1:0))*3;if(Z&&!A)s+=n===1?-9:K?-1:-5}
  return s+pop(m&SM[g][4])*12}
function discards(c12,g,k){const m=maskOf(c12),r=[];
  for(let i=0;i<12;i++)for(let j=i+1;j<12;j++){const a=c12[i],b=c12[j];r.push([shape(m&~(1<<a)&~(1<<b),g)+(g===5?0:(eye(a)+eye(b))*.45),a,b])}
  r.sort((x,y)=>y[0]-x[0]);return r.slice(0,k)}
function startS(h,d,g,skat){const sk=maskOf(skat);return {g,d,h:h.map(x=>x.slice()),t:[],lead:0,seen:0,sk,eyes:skEyes(sk),dt:0,n:0,v:[0,0,0],dp:[]}}
function simulate(h10,p,g,opt){ // opt: n, known (gedrückte Karten) oder skat unbekannt, hand, bid
  let win=0,u=0;const w=[],m=maskOf(h10)|(opt.known?maskOf(opt.known):0),U=[];for(let c=0;c<32;c++)if(!(m&1<<c))U.push(c);
  for(let i=0;i<opt.n;i++){shuffle(U);let my=h10,sk=opt.known,k=0;
    if(!sk){sk=U.slice(20,22);if(!opt.hand){const c12=[...h10,...sk],d=discards(c12,g,1)[0];my=c12.filter(c=>c!==d[1]&&c!==d[2]);sk=[d[1],d[2]]}}
    const h=[];h[p]=my;h[(p+1)%3]=U.slice(0,10);h[(p+2)%3]=U.slice(10,20);
    const a={g,hand:opt.hand,ouv:opt.ouv,bid:opt.bid||18,cards:[...my,...sk]},S=rollout(startS(h,p,g,sk),a),r=score(a,S.eyes,S.dt,S.n);
    win+=r.won;if(r.won)w.push(r.value);u+=r.pts+(r.won?50:-50)}
  return {p:win/opt.n,u:u/opt.n,w}}
// höchstes Gebot bis v, das in mindestens dem Anteil q der Fälle gewonnen wird (ein Bube im Skat kann den Wert senken)
const sicherBis=(r,n,v,q)=>BIDS.reduce((b,x)=>x<=v&&r.w.filter(y=>y>=x).length>=q*n?x:b,0);
const LV=[{n:7,p:.66},{n:24,p:.6},{n:60,p:.58}];
function botLimit(h,p,level){
  const L=LV[level];let lim=0,g0=-1;
  for(let g=0;g<6;g++){
    const v=g===5?(shape(maskOf(h),5)===0?46:23):BASE[g]*(spitzen(h,g).n+1);
    if(v<=lim)continue;if(g<5&&pop(maskOf(h)&SM[g][4])<(g===4?2:4))continue;if(g===5&&shape(maskOf(h),5)<-9)continue;
    const x=sicherBis(simulate(h,p,g,{n:L.n}),L.n,v,L.p);if(x>lim){lim=x;g0=g}}
  return {lim,g:g0}}
// Vorsichtige Einschätzung für die Hilfe, je Spiel: s 2 = gut, 1 = riskant, 0 = zu schwach
function reizTipp(h,p){const m=maskOf(h),bu=pop(m&0x80808080),l=[];
  for(let g=0;g<6;g++){const ouv=g===5&&shape(m,5)===0,wert=g===5?(ouv?46:23):BASE[g]*(spitzen(h,g).n+1),n=400,tr=g===5?0:pop(m&SM[g][4]),
      x=simulate(h,p,g,{n}),duenn=g<4?tr<5||tr===5&&bu<2:g===4&&!bu,s=x.p<.55?0:duenn||x.p<.72?1:2;
    l.push({g,wert,tr,bu,p:x.p,duenn,s,lim:s===2?sicherBis(x,n,wert,.72):0})}
  const gut=l.filter(x=>x.lim).sort((a,b)=>b.lim-a.lim||b.p-a.p)[0],risk=l.filter(x=>x.s===1).sort((a,b)=>b.p-a.p)[0];
  return {l,gut,risk,lim:gut?.lim||0,g:gut?gut.g:-1}}
function botHand(h,p,bid,level){ // Handspiel?
  if(level===0)return null;let b=null;
  for(let g=0;g<6;g++){const nu=g===5,v=nu?35:BASE[g]*(spitzen(h,g).n+2);if(v<bid)continue;
    if(!nu&&pop(maskOf(h)&SM[g][4])<(g===4?3:6))continue;if(nu&&shape(maskOf(h),5)<-1)continue;
    const r=simulate(h,p,g,{n:LV[level].n,hand:true,bid});if(r.p>=.88&&(!b||r.u>b.u))b={g,u:r.u}}
  return b}
function botDeclare(c12,p,bid,level){
  let b=null;const n=[8,20,40][level],k=[1,2,4][level];
  for(let g=0;g<6;g++){
    if(g===5&&bid>46)continue;if(g<5&&pop(maskOf(c12)&SM[g][4])<(g===4?1:3))continue;
    for(const d of discards(c12,g,k)){const my=c12.filter(c=>c!==d[1]&&c!==d[2]);
      const ouv=g===5&&(bid>23||shape(maskOf(my),5)===0);
      const r=simulate(my,p,g,{n,known:[d[1],d[2]],bid,ouv});if(!b||r.u>b.u)b={g,ouv,drop:[d[1],d[2]],u:r.u,p:r.p}}}
  return b||{g:0,ouv:false,drop:c12.filter(c=>(c&7)!==7).slice(0,2)}}
// Reizen: Mittelhand reizt Vorhand, danach Hinterhand den Verbliebenen
const newBid=()=>({call:1,hear:0,val:0,turn:'call',stage:1,win:null});
const bidActor=b=>b.stage===3?0:b.turn==='call'?b.call:b.hear;
function bidAct(b,x){ // x: Zahl (reizen), true (halten), false (passen)
  if(b.stage===3){if(x){b.val=18;b.win=0}else b.win=-1;return}
  if(b.turn==='call'){if(x){b.val=x;b.turn='hear';return}
    if(b.stage===1){b.stage=2;b.call=2;return}
    if(b.val)b.win=b.hear;else b.stage=3;return}
  if(x){b.turn='call';return}
  if(b.stage===1){b.stage=2;b.hear=b.call;b.call=2;b.turn='call'}else b.win=b.call}
// ---------- Hinwerfen: Behauptung mit den tatsächlichen Karten prüfen ----------
// Ziel 0: Alleinspieler bekommt keinen Stich mehr; 1: Alleinspieler bekommt alle; 2: Gegenspieler bekommen alle
function safeNull(h,out){for(let f=0;f<4;f++){const s=a=>a.filter(c=>c>>3===f).map(c=>ST[5][c]).sort((x,y)=>x-y),m=s(h),o=s(out);for(let i=0;i<Math.min(m.length,o.length);i++)if(m[i]>o[i])return false}return true}
function safeAll(h,A,B,g){for(const f of [4,0,1,2,3]){const s=a=>a.filter(c=>FS[g][c]===f).map(c=>ST[g][c]).sort((x,y)=>y-x),m=s(h),a=s(A),b=s(B),n=Math.max(a.length,b.length),top=Math.max(-1,a[0]??-1,b[0]??-1);
  if(f===4&&m.length<n)return false;for(let i=0;i<Math.min(m.length,n);i++)if(m[i]<top)return false}return true}
function holds(S,goal,box){ // true/false; wirft 'budget', wenn es zu lange dauert
  if(S.h.every(h=>!h.length)&&!S.t.length)return true;
  const d=S.d,g=S.g;let k;
  if(!S.t.length){const A=S.h[(d+1)%3],B=S.h[(d+2)%3];
    if(goal===0&&S.lead!==d&&safeNull(S.h[d],[...A,...B]))return true;
    if(goal===1&&S.lead===d&&safeAll(S.h[d],A,B,g))return true;
    k=S.h.map(maskOf).join()+S.lead;const m=box.m.get(k);if(m!==undefined)return m}
  if(++box.n>box.max)throw 'budget';
  const p=turnOf(S),own=(goal===2)===(p!==d),L=legal(S.h[p],S.t,g).slice();
  const up=goal===0?(p===d?-1:-1):1;L.sort((x,y)=>up*(ST[g][y]-ST[g][x]+(FS[g][y]===4?30:0)-(FS[g][x]===4?30:0)));
  let res=!own;for(const c of L){const N=cloneS(S),r=play(N,c);let v;
    if(r&&(goal===0?r.w===d:goal===1?r.w!==d:r.w===d))v=false;else v=holds(N,goal,box);
    if(own&&v){res=true;break}if(!own&&!v){res=false;break}}
  if(k)box.m.set(k,res);return res}
const newBox=max=>({m:new Map(),n:0,max:max||250000});
function verify(S,goal){try{return holds(cloneS(S),goal,newBox())}catch(e){if(e==='budget')return null;throw e}}
// zeigt den Stich, an dem eine falsche Behauptung scheitert
function refute(S,goal){const N=cloneS(S),box=newBox(1e6);try{for(let i=0;i<30;i++){const p=turnOf(N),own=(goal===2)===(p!==N.d),L=legal(N.h[p],N.t,N.g);let c=null;
    if(own)c=pol(N,p);else for(const x of L){const M=cloneS(N),r=play(M,x),bad=r&&(goal===1?r.w!==M.d:r.w===M.d);if(bad||!holds(M,goal,box)){c=x;break}}
    const r=play(N,c??L[0]);if(r&&(goal===1?r.w!==N.d:r.w===N.d))return {c:r.cards,l:r.lead,w:r.w,no:N.n}}}catch(e){}return null}
// kind: 0 Null-Behauptung, 1 "alle restlichen Stiche", 2 "schon entschieden". Ergebnis null = noch nicht entscheidbar
function claim(S,a,by,kind){const me=by===S.d,all=S.h.flat().concat(S.t),rest=all.reduce((s,c)=>s+eye(c),0),opp=120-S.eyes-rest;
  let ok,ref=null,sc=null;const goal=kind===0?0:me?1:2;
  if(kind===2)ok=me?S.eyes>=(a.sa?90:61)&&!a.swa:opp>=(a.sa?31:60);
  else{const v=verify(S,goal);if(v===null)return null;ok=kind===0&&!me?!v:v;if(!ok&&!(kind===0&&!me))ref=refute(S,goal)}
  if(ok){if(kind===0)sc=score(a,0,me?0:1,10);
    else if(me)sc=kind===1?score(a,S.eyes+rest,S.dt+10-S.n,10):score(a,S.eyes,Math.min(9,S.dt),10);
    else sc=kind===1?score(a,S.eyes,S.dt,10):score(a,S.eyes+rest,Math.max(1,S.dt),10)}
  else{sc=score(a,me?31:61,a.g===5&&!me?0:1,10);if(me){sc.won=false;sc.pts=-2*sc.value}else{sc.won=true;sc.pts=sc.value}}
  return {sc,ok,ref,eyes:me?S.eyes:opp,fin:kind===1&&ok&&me?S.eyes+rest:S.eyes+(kind===2&&!me?rest:0)}}
function botClaims(S){const p=S.d,h=S.h[p];if(turnOf(S)!==p&&S.g!==5||h.length<2||S.t.length)return false;
  const kn=S.seen|maskOf(h)|S.sk,out=maskCards(~kn);return S.g===5?S.lead!==p&&safeNull(h,out):safeAll(h,out,out,S.g)}
