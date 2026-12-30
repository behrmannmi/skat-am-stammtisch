// Copyright (c) 2026 Michael Behrmann. Alle Rechte vorbehalten. Siehe LICENSE.
// Mau-Mau: Regeln mit Auswahl, Computergegner und Anzeige. Karten wie beim Skat: c = Rang + 8 * Farbe.
{
const R7=0,R8=1,R9=2,DA=3,KO=4,R10=5,AS=6,BU=7,WERT=[0,0,0,3,4,10,11,2];
const rang=c=>c&7,farbe=c=>c>>3;
// ---------- Regelauswahl: Schlüssel, Titel, Erklärung, Möglichkeiten ----------
const REGELN=[
  ['n9','Sticht die 9 die 7?','Wer eine 9 auf die 7 legt, muss nicht ziehen. Die Strafe ist dann weg.',[[0,'Nein'],[2,'Nur in gleicher Farbe'],[1,'Ja, jede 9']]],
  ['bb','Bube auf Bube?','Sonst gilt: Bube auf Bube stinkt.',[[0,'Nein'],[1,'Ja']]],
  ['s7','7 auf 7?','Die 7 lässt den Nächsten zwei Karten ziehen. Mit einer eigenen 7 gibt er die Strafe weiter, sie wächst jedes Mal um zwei.',[[1,'Ja'],[0,'Nein']]],
  ['z7','Nach dem Strafziehen','',[[1,'Darf noch legen'],[0,'Der Nächste ist dran']]],
  ['a8','Was macht die 8?','',[[1,'Nächster setzt aus'],[2,'Aussetzen, mit 8 weitergeben'],[0,'Nichts']]],
  ['bi','Worauf passt der Bube?','Wer ihn legt, wünscht sich eine Farbe.',[[1,'Auf jede Karte'],[0,'Nur auf gleiche Farbe']]],
  ['be','Mit einem Buben aufhören?','',[[2,'Ja, zählt doppelt'],[1,'Ja'],[0,'Nein']]],
  ['as','Was macht das Ass?','',[[0,'Nichts'],[1,'Noch einmal legen'],[2,'Nächster setzt aus']]],
  ['ri','Richtungswechsel?','Ab drei Spielern.',[[0,'Nein'],[R9,'Mit der 9'],[R10,'Mit der 10'],[DA,'Mit der Dame'],[KO,'Mit dem König']]],
  ['zi','Wenn nichts passt','',[[1,'Eine ziehen, wenn sie passt legen'],[0,'Eine ziehen, dann ist Schluss'],[2,'Ziehen, bis eine passt']]],
  ['ma','„Mau“ vergessen','Vor der letzten Karte musst du „Mau“ sagen.',[[1,'1 Strafkarte'],[2,'2 Strafkarten'],[0,'Keine Strafe']]],
  ['ek','Wirkt schon die erste aufgedeckte Karte?','',[[0,'Nein'],[1,'Ja']]],
  ['k','Karten zu Beginn','',[[4,'4'],[5,'5'],[6,'6']]]];
const NORMAL={n9:0,bb:0,s7:1,z7:1,a8:1,bi:1,be:2,as:0,ri:0,zi:1,ma:1,ek:0,k:5};
const FERTIG=[['Klassisch',NORMAL],['Locker',{...NORMAL,n9:1,bb:1,a8:2,be:1}],['Scharf',{...NORMAL,n9:2,z7:0,a8:2,be:0,as:1,ri:KO,zi:2,ma:2,ek:1,k:6}]];
const pruefe=r=>Object.fromEntries(REGELN.map(([k,,,o])=>[k,o.some(x=>x[0]===r?.[k])?r[k]:NORMAL[k]]));
const satz=r=>FERTIG.find(([,f])=>REGELN.every(([k])=>f[k]===r[k]))?.[0]??'Eigene Regeln';

// ---------- Spielregeln ----------
const zufall=n=>{const g=Math.floor(2**32/n)*n,a=new Uint32Array(1);do crypto.getRandomValues(a);while(a[0]>=g);return a[0]%n};
const mische=a=>{for(let i=a.length-1;i>0;i--){const j=zufall(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// s: {o oberste Karte, f gewünschte Farbe oder -1, zug offene Strafkarten, aus Aussetzen offen, nur einzige erlaubte Karte oder -1}
function passt(c,anz,s,r){const k=rang(c),o=s.o;
  if(s.nur>=0&&c!==s.nur)return false;
  if(k===BU&&!r.be&&anz===1)return false;
  if(s.zug)return k===R7&&!!r.s7||k===R9&&(r.n9===1||r.n9===2&&farbe(c)===farbe(o));
  if(s.aus)return k===R8;
  if(k===BU){if(rang(o)===BU)return !!r.bb;if(r.bi)return true}
  return farbe(c)===(s.f>=0?s.f:farbe(o))||k===rang(o)}
const erlaubt=(h,s,r)=>h.filter(c=>passt(c,h.length,s,r));
const lage=D=>({o:D.ab[D.ab.length-1],f:D.f,zug:D.zug,aus:D.aus,nur:D.nur});
function geben(n,geber,r){const st=mische(Array.from({length:32},(_,i)=>i)),h=Array.from({length:n},()=>st.splice(0,r.k));
  const D={h,st,ab:[st.pop()],w:(geber+1)%n,ri:1,zug:0,aus:0,f:-1,gez:0,nur:-1,mau:h.map(()=>0),offen:-1,say:h.map(()=>''),leer:0,neu:-1,z:0,res:null,rdy:[]};
  if(r.ek){const k=rang(D.ab[0]);if(k===R7)D.zug=2;else if(k===r.ri&&r.ri)wende(D);if(k===R8&&r.a8||k===AS&&r.as===2){D.say[D.w]='setzt aus';weiter(D)}}
  return D}
const wende=D=>{if(D.h.length>2){D.ri*=-1}};
function weiter(D){const n=D.h.length;D.w=(D.w+D.ri+n)%n;D.gez=0;D.nur=-1}
function zieh(D,p,n){const neu=[];while(n-->0){if(!D.st.length){if(D.ab.length<2)break;const o=D.ab.pop();D.st=mische(D.ab);D.ab=[o]}neu.push(D.st.pop())}
  D.h[p].push(...neu);if(D.h[p].length!==1)D.mau[p]=0;return neu}
function schluss(D,p,r){const doppelt=p>=0&&r.be===2&&rang(D.ab[D.ab.length-1])===BU?2:1;
  D.res={w:p,x:doppelt,pt:D.h.map(h=>h.reduce((s,c)=>s+WERT[rang(c)],0)*doppelt)};D.zug=D.aus=0}
// Führt einen Zug aus. Ergebnis: true, wenn er gültig war
function zug(D,p,x,r){
  if(D.res)return false;
  if(x.k==='mau'){if(D.offen!==p||D.h[p].length!==1||D.mau[p])return false;D.mau[p]=1;D.offen=-1;D.say[p]='Mau!';return true}
  if(p!==D.w)return false;const s=lage(D),h=D.h[p],ok=erlaubt(h,s,r);
  if(x.k==='card'){if(!ok.includes(x.c)||rang(x.c)===BU&&h.length>1&&!(Number.isInteger(x.f)&&x.f>=0&&x.f<4))return false}
  else if(x.k==='zieh'){if(D.gez||D.aus)return false}
  else if(x.k==='weiter'){if(!D.gez&&!D.aus)return false}
  else return false;
  D.say=D.h.map(()=>'');D.neu=-1;
  // Wer „Mau“ vergessen hat, zieht, sobald der nächste Zug kommt
  if(D.offen>=0){const q=D.offen;D.offen=-1;if(!D.mau[q]&&D.h[q].length===1&&r.ma){zieh(D,q,r.ma);D.say[q]='Mau vergessen'}
    if(q===p&&x.k==='card'&&!erlaubt(D.h[p],s,r).includes(x.c))return true}
  if(++D.z>700){schluss(D,-1,r);return true}
  if(x.k==='card'){const k=rang(x.c);D.h[p]=D.h[p].filter(c=>c!==x.c);D.ab.push(x.c);D.neu=p;D.leer=0;D.f=-1;
    const rest=D.h[p].length;D.mau[p]=0;
    if(!rest){D.say[p]='Mau-Mau!';schluss(D,p,r);return true}
    if(rest===1){if(x.m||!r.ma){D.mau[p]=1;D.say[p]='Mau!'}else D.offen=p}
    if(k===BU)D.f=x.f>=0&&x.f<4?x.f:farbe(x.c);if(k===R9)D.zug=0;if(k===R7)D.zug+=2;if(r.ri&&k===r.ri)wende(D);
    if(k===AS&&r.as===1){D.gez=0;D.nur=-1;return true}
    weiter(D);
    if(k===R8&&r.a8===2){D.aus=1;if(!erlaubt(D.h[D.w],lage(D),r).length){D.aus=0;D.say[D.w]='setzt aus';weiter(D)}}
    else if(k===R8&&r.a8||k===AS&&r.as===2){D.say[D.w]='setzt aus';weiter(D)}
    return true}
  if(x.k==='weiter'){if(D.aus){D.aus=0;D.say[p]='setzt aus'}else D.say[p]='legt nicht';weiter(D);return true}
  // Ziehen: Strafe, eine Karte oder so lange, bis eine passt
  if(D.zug){const g=zieh(D,p,D.zug).length;D.say[p]=`zieht ${g}`;D.zug=0;D.gez=1;D.leer=0;if(!r.z7||!erlaubt(D.h[p],lage(D),r).length)weiter(D);return true}
  let g=0,passend=false;do{const [c]=zieh(D,p,1);if(c===undefined)break;g++;passend=passt(c,D.h[p].length,lage(D),r);if(passend)D.nur=c}while(r.zi===2&&!passend);
  D.say[p]=g?`zieht ${g}`:'passt';D.gez=1;if(g)D.leer=0;else if(++D.leer>=D.h.length){schluss(D,-1,r);return true}
  if(!passend||!r.zi)weiter(D);return true}

// ---------- Computergegner: kennt nur eigene Karten, Kartenzahlen und die abgelegten Karten ----------
function wunsch(h,gesehen,lv){const a=[0,1,2,3].map(f=>{const eigen=h.filter(c=>farbe(c)===f&&rang(c)!==BU).length,weg=gesehen.filter(c=>farbe(c)===f).length;return eigen*3+(lv>0?weg*.2:0)+Math.random()*.3});return a.indexOf(Math.max(...a))}
function bewerte(c,h,s,r,cnt,naechster,lv){const k=rang(c),rest=h.filter(x=>x!==c),n=cnt[naechster],eng=Math.min(...cnt.filter((_,i)=>i!==cnt.ich))<=2;
  let v=WERT[k]*(eng?.55:.14);
  const f=farbe(c);v+=rest.filter(x=>farbe(x)===f&&rang(x)!==BU).length*1.1+rest.filter(x=>rang(x)===k&&k!==BU).length*.7;
  if(k===BU)v+=rest.length<=1?6:eng?0:-6;
  if(k===R7)v+=s.zug?5:n<=2?6:rest.some(x=>rang(x)===R7||rang(x)===R9&&r.n9)?1:-.5;
  if(k===R9&&s.zug)v+=3;
  if(k===R8&&r.a8||k===AS&&r.as===2)v+=n<=2?5:.8;
  if(k===AS&&r.as===1)v+=rest.some(x=>farbe(x)===f||rang(x)===AS)?3:-2;
  if(rest.length===1&&lv>0){const x=rest[0];v+=farbe(x)===f||rang(x)===k||rang(x)===BU&&r.bi&&r.be?3:0}
  return v}
function waehle(h,s,r,cnt,ich,ri,ab,lv){const ok=erlaubt(h,s,r);if(!ok.length)return null;const n=cnt.length,z=Object.assign(cnt.slice(),{ich});
  let c;if(lv===0&&Math.random()<.6)c=ok[zufall(ok.length)];
  else c=ok.map(x=>[bewerte(x,h,s,r,z,(ich+ri+n)%n,lv)+Math.random()*(lv===2?.1:1.2),x]).sort((a,b)=>b[0]-a[0])[0][1];
  return {c,f:rang(c)===BU?wunsch(h.filter(x=>x!==c),ab,lv):-1}}
// Stärke „Schwer“: spielt jede Möglichkeit mit zufällig verteilten fremden Karten oft zu Ende und nimmt die beste
const billig=n=>Math.random()*n|0;
function durchspielen(D,r,p,ms){const h=D.h[p],s=lage(D),ok=erlaubt(h,s,r);if(!ok.length)return null;
  const wahl=ok.flatMap(c=>rang(c)===BU&&h.length>1?[0,1,2,3].filter(f=>h.some(x=>x!==c&&farbe(x)===f)).map(f=>({k:'card',c,f,m:1})):[{k:'card',c,f:-1,m:1}]).concat(ok.length<h.length&&!D.gez&&!D.zug&&!D.aus&&ok.every(c=>rang(c)===BU)?[{k:'zieh'}]:[]);
  if(wahl.length===1)return wahl[0];
  const sum=wahl.map(()=>0),fremd=D.h.flatMap((x,i)=>i===p?[]:x).concat(D.st),t0=Date.now();let n=0;
  while(n<400&&(n<24||Date.now()-t0<ms)){n++;const f=fremd.slice();for(let i=f.length-1;i>0;i--){const j=billig(i+1);[f[i],f[j]]=[f[j],f[i]]}
    const H=D.h.map((x,i)=>i===p?h:f.splice(0,x.length));
    wahl.forEach((x,i)=>{const E={...D,h:H.map(y=>y.slice()),st:f.slice(),ab:D.ab.slice(),mau:D.mau.slice(),say:D.say.slice(),offen:-1};zug(E,p,x,r);
      let z=0;while(!E.res&&z++<120){const y=computer(E,r,1);if(!zug(E,E.w,y,r))break}
      const e=E.res;if(e){const m=e.pt.reduce((a,b)=>a+b,0)/(e.pt.length-1);sum[i]+=(e.w===p?25:0)+m-e.pt[p]*1.5}})}
  return wahl[sum.indexOf(Math.max(...sum))]}
function computer(D,r,lv,ms=120){if(lv===2){const x=durchspielen(D,r,D.w,ms);return x||(D.gez||D.aus?{k:'weiter'}:{k:'zieh'})}
  const p=D.w,h=D.h[p],b=waehle(h,lage(D),r,D.h.map(x=>x.length),p,D.ri,D.ab,lv);
  if(b)return {k:'card',c:b.c,f:b.f,m:lv>0||Math.random()>.2?1:0};
  return D.gez||D.aus?{k:'weiter'}:{k:'zieh'}}
const summen=(n,l)=>{const t=Array(n).fill(0);for(const e of l)e.p.forEach((v,i)=>t[i]+=v);return t};

// ---------- Anzeige: bekommt die Bausteine der App (Karte, Bild, Namen) und liefert HTML ----------
const ZAHL=['null','eine','zwei','drei','vier','fünf','sechs','sieben','acht'],karten=n=>n===1?'eine Karte':`${ZAHL[n]??n} Karten`;
const anzeige=A=>{const {card,img,nm,esc,RING,dt,lage:L}=A;
  const name=c=>dt(`${['Karo','Herz','Pik','Kreuz'][farbe(c)]} ${['7','8','9','Dame','König','10','Ass','Bube'][rang(c)]}`),sym=f=>`<i class="gsy s${f}">${A.sym(f)}</i>`;
  // Ansichten vom eigenen Platz aus: der Nächste sitzt links
  const platz=(i,V,cls='')=>{const P=V.pl[i],on=V.w===i&&V.ph==='mau',me=cls==='me',n=V.cnt[i],b=Math.min(n,10);
    const tags=`<b>${me&&V.me===i?'Du':esc(P[0])}</b>${n===1&&V.mau[i]?'<span class="tag d">Mau</span>':''}<span class="tag">${P[3]?'nicht verbunden':`${n} ${n===1?'Karte':'Karten'}`}</span>`,say=V.say[i]?`<span class="say">${esc(V.say[i])}</span>`:'';
    return me?`<div class="me ${on?'on':''}" style="--ring:${RING[i]}">${img(P[1])}<div>${say}${tags}</div></div>`
     :`<div class="seat ${on?'on':''}" style="--ring:${RING[i]}">${img(P[1])}${tags}<div class="backs" aria-hidden="true">${Array.from({length:b},(_,k)=>`<i style="--b:${k-(b-1)/2}"></i>`).join('')}</div>${say}</div>`};
  let alt='',altN=0;
  const tisch=(V,st)=>{const n=V.n,base=V.me<0?0:V.me,sitz=k=>(base+k)%n,h=V.x.h||[],mine=V.me>=0&&V.w===V.me,s=L(V),ok=mine?erlaubt(h,s,V.r):[];
    const [li,ob,re]=n===2?[-1,sitz(1),-1]:n===3?[sitz(1),-1,sitz(2)]:[sitz(1),sitz(2),sitz(3)],leer='<div class="seat"></div>';
    const key=V.no+'.'+V.top.join(),frisch=key!==alt&&V.neu>=0;alt=key;const rel=V.neu<0?0:(V.neu-base+n)%n,her=rel===0?0:V.neu===li?1:V.neu===re?2:3;
    const ab=V.top.map((c,i)=>card(c,`a${i+3-V.top.length} ${frisch&&i===V.top.length-1?`new t${her}`:''}`)).join('');
    const hin=V.f>=0?`<span class="wu">${sym(V.f)} ${A.farbname(V.f)} gewünscht</span>`:V.zug?`<span class="wu st">${V.zug} Strafkarten</span>`:V.aus?'<span class="wu st">Aussetzen</span>':'';
    const kannZ=mine&&!V.gez&&!V.aus&&st.bube==null;
    const mitte=`<div id="mid" class="mm">${ob>=0?platz(ob,V):''}<div class="haufen"><button class="ruck" ${kannZ?'data-mz="zieh"':'disabled'} aria-label="Stapel, noch ${V.st} Karten${kannZ?', ziehen':''}"><span>${V.st}</span></button><div class="ablage">${ab}</div></div><div class="hin" role="status">${hin}${V.r.ri&&n>2?`<span class="ri">${V.ri>0?'↻ im Uhrzeigersinn':'↺ gegen den Uhrzeigersinn'}</span>`:''}</div></div>`;
    const H=h.slice().sort((a,b)=>{const g=c=>(rang(c)===BU?1000:[0,2,1,3][farbe(c)]*100)+[0,1,2,4,5,3,6,7][rang(c)];return g(b)-g(a)});
    const tip=st.hilf&&mine?st.tip||{t:'…'}:null;
    const hand=H.map((c,k)=>`<div style="--b:${k-(H.length-1)/2}">${card(c,`${st.bube===c?'up':''} ${tip?.c===c&&(st.bube==null||st.bube===c)?'gutk':''} ${mine&&!ok.includes(c)?'no':''}`,`data-c="${c}" id="c${c}" ${ok.includes(c)?'':'disabled'}`,'button')}</div>`).join('');
    const off=V.pl.findIndex(p=>p[3]&&p[2]==='n'),mauKnopf=V.r.ma&&V.me>=0?h.length===1&&V.off===V.me?'<button class="b p mau" data-mz="mau">Mau!</button>':mine&&h.length===2&&ok.length&&st.bube==null?`<button class="b mau" data-mz="vormau" aria-pressed="${!!st.mau}">Mau sagen</button>`:'':'';
    let d;if(st.bube!=null)d=`<p><span>Welche Farbe wünschst du dir?</span></p><div class="gs wf">${[3,2,1,0].map(f=>`<button class="b ${tip?.c===st.bube&&tip.f===f?'p':''}" data-wf="${f}">${sym(f)}<small>${A.farbname(f)}</small></button>`).join('')}</div><button class="b" data-mz="zurueck">Andere Karte</button>`;
    else if(!mine)d=`<p><span>${nm(V.w)} ist am Zug</span></p>${mauKnopf}`;
    else{const t=V.zug?ok.length?`Leg ${A.oder([...new Set(ok.map(c=>name(c)))])} oder zieh ${karten(V.zug)}.`:`Du musst ${karten(V.zug)} ziehen.`:V.aus?`Leg eine 8 oder setz aus.`:V.gez?'Die Karte passt. Willst du sie legen?':ok.length?'Du bist dran.':'Nichts passt, du musst ziehen.';
      d=`${tip&&!V.gez&&!V.zug&&!V.aus?'':`<p><span>${V.gez&&s.nur<0&&ok.length?'Du darfst noch legen.':t}</span></p>`}${V.aus?'<button class="b" data-mz="weiter">Aussetzen</button>':V.gez?'<button class="b" data-mz="weiter">Nicht legen</button>':`<button class="b ${ok.length?'':'p'}" data-mz="zieh">${V.zug?`${V.zug} Karten ziehen`:V.r.zi===2?'Ziehen, bis eine passt':'Karte ziehen'}</button>`}${mauKnopf}`}
    const sub=A.host()&&off>0?`<button class="b" data-a="sub" data-v="${off}">Computer für ${esc(V.pl[off][0])} einsetzen</button>`:'';
    return `<div id="table" class="mt n${n}">${li>=0?platz(li,V):leer}${mitte}${re>=0?platz(re,V):leer}${V.me>=0||n?platz(base,V,'me'):''}${V.me>=0?`<button class="hk" data-a="hilfe" id="hilfe" aria-pressed="${!!st.hilf}">Hilfe</button>`:''}</div>
<div class="deko" aria-hidden="true"><i class="d1"></i><i class="d2"></i></div>
<div id="dock" aria-live="polite">${tip&&st.bube==null?`<div class="hilf"><span>${tip.t}</span></div>`:''}${d}${sub}</div><div id="hand" class="${h.length>10?'zw':''}" style="--k:${Math.ceil(h.length/2)}">${hand}</div>`};
  // Tipp für den Hilfe-Knopf, nur aus dem, was der Spieler selbst sieht
  const tipp=V=>{const h=V.x.h||[],s=L(V),n=V.n,nx=(V.me+V.ri+n)%n;
    const D={h:V.cnt.map((c,i)=>i===V.me?h:Array(c).fill(0)),st:[],ab:V.ab.slice(),w:V.me,ri:V.ri,zug:V.zug,aus:V.aus,f:V.f,gez:V.gez,nur:s.nur,mau:V.mau.slice(),offen:-1,say:[],leer:0,neu:-1,z:0,res:null,rdy:[]};
    const weg=new Set([...h,...V.ab]);D.st=Array.from({length:32},(_,i)=>i).filter(c=>!weg.has(c));D.h=V.cnt.map((c,i)=>i===V.me?h:D.st.splice(0,c));
    const x=durchspielen(D,V.r,V.me,90),N=nm(nx);
    if(!x)return {c:-1,t:V.zug?'<b>Ziehen.</b> Du hast nichts, was die 7 abwehrt.':V.aus?'<b>Aussetzen.</b> Dir fehlt eine 8.':'<b>Karte ziehen.</b> Von deinen Karten passt keine.'};
    if(x.k==='zieh')return {c:-1,t:'<b>Lieber ziehen.</b> Heb dir den Buben für später auf.'.replace('Buben',dt('Bube')==='Bube'?'Buben':'Unter')};
    const c=x.c,k=rang(c),rest=h.filter(y=>y!==c),gl=rest.filter(y=>farbe(y)===farbe(c)).length;
    let t=k===BU&&rest.length?`Wünsch dir ${A.farbname(x.f)}, ${[0,1,2,3].every(f=>rest.filter(y=>farbe(y)===f).length<=rest.filter(y=>farbe(y)===x.f).length)?'davon hast du am meisten':'das bringt nach meiner Rechnung im Schnitt am meisten'}.`:!rest.length?'Damit bist du fertig!':k===R7&&V.zug?`Dann muss ${N} ${karten(V.zug+2)} ziehen.`:k===R9&&V.zug?'Damit ist die Strafe weg.':k===R7?`${N} muss dann zwei Karten ziehen.`:k===R8&&V.r.a8||k===AS&&V.r.as===2?`${N} setzt dann aus.`:k===AS&&V.r.as===1?'Danach darfst du noch einmal legen.':gl?`Du kannst danach mit ${A.farbname(farbe(c))} weitermachen.`:WERT[k]>=10&&rest.length?'Hohe Karten früh loswerden, sie zählen am Ende gegen dich.':'Nach meiner Rechnung bringt das im Schnitt am meisten.';
    if(rest.length===1&&V.r.ma)t+=' Vergiss „Mau“ nicht!';return {c,f:x.f,t:`<b>${name(c)} legen.</b> ${t}`}};
  const stand=V=>V.pl.map((_,i)=>i).sort((a,b)=>V.tt[a]-V.tt[b]||V.sg[b]-V.sg[a]);
  const ergebnis=V=>{const R=V.res,w=R.w,hu=V.pl.map((_,i)=>i).filter(i=>V.pl[i][2]!=='b'),da=V.rdy.includes(V.me),wart=hu.filter(i=>!V.rdy.includes(i)&&i!==V.me);
    return `<section class="res mr"><div class="rh">${w>=0?img(V.pl[w][1],'av',`--ring:${RING[w]}`):''}<h2>${w<0?'Niemand kann mehr legen':`Mau-Mau!<br>${nm(w)} ${w===V.me?'bist':'ist'} fertig`}</h2></div>
<div class="why">${R.x===2?dt('Letzte Karte war ein Bube, alle Punkte zählen doppelt. '):''}Was du noch auf der Hand hast, zählt gegen dich. Wer die wenigsten Punkte hat, gewinnt.</div>
<div class="stw"><div class="rk">${V.pl.map((p,i)=>`<div class="${i===w?'ch':''}">${img(p[1],'av',`--ring:${RING[i]}`)}<span>${nm(i)}<div class="cs">${V.hh[i].map(c=>card(c)).join('')||'<small>keine Karten mehr</small>'}</div></span><b>${R.pt[i]?'+'+R.pt[i]:'0'}<small>gesamt ${V.tt[i]}</small></b></div>`).join('')}</div></div>
<div class="bt"><button class="b p" data-a="next" ${da||V.me<0?'disabled':''}>${da?'Warte auf '+wart.map(nm).join(', '):V.ld_?'Zur Abrechnung':'Nächste Runde'}</button></div></section>`};
  const ende=V=>{const o=stand(V),m=V.tt[o[0]],gl=(a,b)=>V.tt[a]===V.tt[b]&&V.sg[a]===V.sg[b],g=o.filter(i=>gl(i,o[0]));return `<section class="res ov"><h2>${g.length>1?`Gleichstand mit ${m} Punkten: ${g.map(nm).join(' und ')}.`:`${nm(g[0])} ${g[0]===V.me?'gewinnst':'gewinnt'} mit ${m} ${m===1?'Punkt':'Punkten'}.`}</h2><div class="rk">${o.map(i=>`<div class="${gl(i,o[0])?'ch':''}"><em>${o.findIndex(j=>gl(j,i))+1}.</em>${img(V.pl[i][1],'av',`--ring:${RING[i]}`)}<span>${nm(i)}<small>${V.sg[i]} ${V.sg[i]===1?'Runde':'Runden'} gewonnen</small></span><b>${V.tt[i]}</b></div>`).join('')}</div>${V.t0&&!A.host()&&!A.gast0()?`<p class="note">${esc(V.pl[0][0])} kann mit derselben Runde eine neue Partie starten. Bleib dafür einfach hier.</p>`:''}<div class="bt">${A.host()?'<button class="b p" data-a="reset">Neue Partie, gleiche Runde</button>':''}<button class="b ${A.host()?'':'p'}" data-a="list">Abrechnung ansehen</button><button class="b" data-a="quit">Zum Menü</button></div></section>`};
  const liste=V=>`<div class="scroll"><table class="ml"><tr><th>Runde</th>${V.pl.map(p=>`<th>${esc(p[0])}</th>`).join('')}</tr>${V.ls.map((e,k)=>`<tr><td>${V.lo+k+1}${e.x===2?' (doppelt)':''}</td>${e.p.map((v,i)=>`<td>${i===e.w?'<b>0</b>':v}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="5">Noch keine Runde beendet.</td></tr>`}<tr class="sum"><td>Gesamt</td>${V.tt.map(v=>`<td>${v}</td>`).join('')}</tr></table></div><p>Am Ende einer Runde zählen die Karten auf der Hand: Ass 11, 10 zählt 10, König 4, Dame 3, Bube 2, die 7, 8 und 9 nichts. Die wenigsten Punkte gewinnen.</p>`;
  // Kurzregeln passend zu den gewählten Hausregeln
  const kurz=r=>{const w=(k)=>r[k],z=[];
    z.push(['So geht es',`Jeder bekommt ${ZAHL[r.k]} Karten. Leg eine Karte in gleicher Farbe oder mit gleichem Wert auf den Stapel. Wer zuerst keine Karten mehr hat, gewinnt die Runde.`]);
    z.push(['Ziehen',['Passt nichts, ziehst du eine Karte und der Nächste ist dran.','Passt nichts, ziehst du eine Karte. Passt sie, darfst du sie gleich legen.','Passt nichts, ziehst du so lange, bis eine Karte passt. Die darfst du gleich legen.'][r.zi]+' Du darfst auch ziehen, wenn du legen könntest.']);
    z.push(['7',`Der Nächste zieht zwei Karten. ${r.s7?'Mit einer eigenen 7 gibt er die Strafe weiter, dann sind es vier, sechs oder acht.':'Mit einer 7 weitergeben geht nicht.'} ${['Die 9 hilft nicht gegen die 7.','Jede 9 sticht die 7: Die Strafe ist weg.','Eine 9 in gleicher Farbe sticht die 7: Die Strafe ist weg.'][r.n9]} ${r.z7?'Wer Strafkarten gezogen hat, darf danach noch legen.':'Nach den Strafkarten ist der Nächste dran.'}`]);
    if(r.a8)z.push(['8',r.a8===2?'Der Nächste setzt aus. Mit einer eigenen 8 gibt er das Aussetzen weiter.':'Der Nächste setzt aus.']);
    z.push(['Bube',`${r.bi?'Er passt auf jede Karte, außer bei offenen Strafkarten.':'Er passt nur auf die gleiche Farbe.'} Wer ihn legt, wünscht sich eine Farbe. Bube auf Bube ist ${r.bb?'erlaubt':'nicht erlaubt'}. ${['Als letzte Karte ist er verboten.','Er darf auch die letzte Karte sein.','Ist er die letzte Karte, zählen die Punkte der anderen doppelt.'][r.be]}`]);
    if(r.as)z.push(['Ass',r.as===1?'Du bist gleich noch einmal dran.':'Der Nächste setzt aus.']);
    if(r.ri)z.push([['','','9','Dame','König','10'][r.ri],'Die Richtung wechselt, ab drei Spielern.']);
    z.push(['Mau',r.ma?`Legst du deine vorletzte Karte, tippe auf „Mau“, bevor der Nächste gespielt hat. Sonst ziehst du ${r.ma===1?'eine Strafkarte':'zwei Strafkarten'}.`:'Die App sagt „Mau“ für dich.']);
    if(r.ek)z.push(['Erste Karte','Auch die erste aufgedeckte Karte wirkt schon, nur der Bube nicht.']);
    z.push(['Punkte','Karten auf der Hand zählen am Ende gegen dich: Ass 11, 10 zählt 10, König 4, Dame 3, Bube 2, die 7, 8 und 9 nichts.']);
    return dt(z.map(([a,b])=>`<h3>${a}</h3><p>${b}</p>`).join(''))};
  const regelwahl=r=>dt(`<div class="fert seg">${FERTIG.map(([n],i)=>`<button class="b" data-fertig="${i}" aria-pressed="${satz(r)===n}">${n}</button>`).join('')}</div>${REGELN.map(([k,t,e,o])=>`<div class="rg"><h3>${t}</h3>${e?`<p>${e}</p>`:''}<div class="seg">${o.map(([v,l])=>`<button class="b klein" data-regel="${k}" data-v="${v}" aria-pressed="${r[k]===v}">${l}</button>`).join('')}</div></div>`).join('')}`);
  return {tisch,tipp,ergebnis,ende,liste,kurz,regelwahl}};

window.MAU={anzeige,REGELN,NORMAL,FERTIG,WERT,BU,pruefe,satz,geben,zug,erlaubt,passt,lage,computer,durchspielen,waehle,summen,rang,farbe};
}
