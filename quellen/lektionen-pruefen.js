// Prüft alle Lektionen aus trainer.js: node quellen/lektionen-pruefen.js
// Regeltreue Vorgeschichte, richtige Antworten, Manfreds Tipps bis zum Spielende, Zahlen in den Texten
const fs=require('fs'),vm=require('vm'),W=__dirname+'/../';
for(const f of ['spiel.js','trainer.js'])vm.runInThisContext(fs.readFileSync(W+f,'utf8').replace(/^const /gm,'var '));
const T=TRAINER,N=c=>'CHPX'[c>>3]+'789DKZAB'[c&7],k=l=>l.map(N).join(' '),fehler=[],klon=S=>({...cloneS(S),dp:S.dp.slice()});
const soll=(l,b,t)=>{if(!b){fehler.push(`${l.i+1} ${l.t}: ${t}`);console.log('   FEHLER',t)}};
const zug=(S,c)=>{if(turnOf(S)===S.d)S.dp.push(c);return play(S,c)};
// Manfred kennt nur, was der Lernende sieht
const rat=(S,p,a)=>{const me=p===S.d,sk=me&&!a.hand?S.sk:0,B={...klon(S),h:S.h.map((h,q)=>q===p?h:Array(h.length).fill(0)),sk,eyes:S.eyes-skEyes(S.sk)+skEyes(sk)};return festerRat(B,{...a,cards:me&&!a.hand?a.cards:null})};
const spiel=(S,a,p,wahl)=>{const log=[];while(!finished(S,a)){const q=turnOf(S),c=q===p?wahl(S):pol(S,q);if(!legal(S.h[q],S.t,S.g).includes(c))throw 'verbotene Karte '+N(c);if(q===p)log.push(N(c));zug(S,c)}return {r:score(a,S.eyes,S.dt,S.n),S,log}};
// Gewinnquote mit sorgfältigem Drücken: je Skat das beste von zehn Paaren, danach unabhängig nachgemessen
const prozent=(h,p,g,o={})=>{if(o.known)return 100*simulate(h,p,g,{n:20000,...o}).p;h=shuffle(h.slice());const U=[...Array(32).keys()].filter(c=>!h.includes(c));let w=0,m=1500;
  for(let i=0;i<m;i++){shuffle(U);const c12=shuffle([...h,U[0],U[1]]);let b=null;for(const d of discards(c12,g,10)){const kn=[d[1],d[2]],q=simulate(c12.filter(c=>!kn.includes(c)),p,g,{n:40,known:kn}).p;if(!b||q>b[0])b=[q,kn]}
    w+=simulate(c12.filter(c=>!b[1].includes(c)),p,g,{n:30,known:b[1]}).p}return 100*w/m};
for(const l of T.L){console.log(`${l.i+1}. ${l.t}`);
  for(const f of l.f){soll(l,f.e&&f.q,'Text fehlt');if(f.a)soll(l,f.r>=0&&f.r<f.a.length,'Antwortnummer');
    const b=l.H?T.karten(l,f):l.blatt;for(const c of [...(f.k||[]),...(f.auch||[]),...(f.z||[]).flat(),...(f.zauch||[]).flat()])soll(l,b.includes(c),'Karte nicht auf der Hand '+N(c))}
  if(!l.H){soll(l,l.blatt.length===10&&new Set(l.blatt).size===10,'Blatt');continue}
  const alle=[...l.H.flat(),...l.weg];soll(l,alle.length===32&&new Set(alle).size===32&&l.H.every(h=>h.length===10)&&l.zehn.length===10,'Kartenverteilung');
  {const S=startS(l.H,l.d,l.g,l.weg);for(const c of l.vor){soll(l,legal(S.h[turnOf(S)],S.t,S.g).includes(c),'Vorgeschichte '+N(c));zug(S,c)}}
  const {S,a}=T.lage(l),gewonnen=r=>(l.p===l.d)===r.won,ziel=x=>gewonnen(x.r)&&(!l.ziel||x.S.eyes>=l.ziel);
  soll(l,minValue(a)>=l.bid,'überreizt');
  const m=spiel(klon(S),a,l.p,X=>rat(X,l.p,a));console.log('   Tipps befolgt:',ziel(m)?'gewonnen':'VERLOREN',m.S.eyes,m.log.join(' '));soll(l,ziel(m),'Tipps führen nicht zum Ziel');
  // Frage nach einer Karte am Zug: Die richtigen Karten müssen gewinnen, und der erste Tipp muss dazu passen
  const f=l.f.find(f=>f.k&&!f.bl);if(f&&turnOf(S)===l.p){const erst=T.K(m.log[0])[0],L=legal(S.h[l.p],S.t,l.g);const erg=L.map(c=>{const X=klon(S);zug(X,c);return [c,ziel(spiel(X,a,l.p,Y=>rat(Y,l.p,a)))]});
    console.log('   erste Karte:',erg.map(([c,w])=>N(c)+(w?'+':'-')).join(' '),'richtig',k(f.k));if(l.i!==22)soll(l,f.k.includes(erst),'erster Tipp '+N(erst)+' passt nicht');for(const [c,w] of erg)if(f.k.includes(c)&&l.i!==22)soll(l,w,'richtige Karte verliert '+N(c))}
  for(const q of l.f)if(q.z&&q.bl===12)soll(l,q.z.some(z=>T.werte({z:[l.weg]},z)===2),'gedrückt passt nicht zur Antwort')}
// Zahlen, die in den Texten stehen
const zahl=(l,t,ist,soll_,tol)=>{console.log(`   ${t}: ${ist.toFixed(1)} (Text ${soll_})`);soll(T.L[l-1],Math.abs(ist-soll_)<=tol,t)};
const K=T.K,h=i=>T.L[i-1].blatt,z=i=>T.L[i-1].zwoelf,ohne=(c,x)=>c.filter(y=>!K(x).includes(y));
zahl(2,'vorne',prozent(h(2),0,3),80,4);zahl(2,'hinten',prozent(h(2),2,3),80,3);zahl(2,'Mitte',prozent(h(2),1,3),69,4);
zahl(4,'bestes Spiel',Math.max(...[0,1,2,3,4,5].map(g=>prozent(h(4),0,g))),1,2);zahl(5,'Kreuz',prozent(h(5),0,3),27,4);zahl(5,'zwei Trümpfe im Skat',100*21/231,9,.5);
zahl(19,'vorne',prozent(h(19),0,4),79,4);zahl(19,'Mitte',prozent(h(19),1,4),70,4);zahl(19,'Kreuz',prozent(h(19),0,3),99,2);
zahl(21,'mit Karo 9',prozent(h(21),1,5),93.5,2);zahl(21,'mit Karo 8',prozent([...ohne(h(21),'C9'),...K('C8')],1,5),98.4,1.5);zahl(21,'mit Pik Dame',prozent([...ohne(h(21),'PK'),...K('PD')],1,5),95,2);
zahl(25,'ohne Kreuz-Bube',prozent(h(25),0,0),79,3);for(const x of ['XB','CA','XA'])console.log('   Tausch',x,prozent([...ohne(h(25),'CD'),...K(x)],0,0).toFixed(1));
zahl(28,'beide Zehnen',prozent(ohne(z(28),'PZ HZ'),0,0,{known:K('PZ HZ')}),72,2);zahl(28,'X8 X7',prozent(ohne(z(28),'X8 X7'),0,0,{known:K('X8 X7')}),8,2);
zahl(29,'genau ein schwarzer Bube im Skat',100*40/231,17,.5);
// exakt über alle Verteilungen der unbekannten Karten, mit bestem Gegenspiel
const comb=(U,n)=>{const r=[];(function f(i,a){if(a.length===n){r.push(a);return}for(;i<U.length;i++)f(i+1,[...a,U[i]])})(0,[]);return r};
for(const [i,gut] of [[12,'HK'],[30,'HB']]){const l=T.L[i-1],{S}=T.lage(l),p=l.p,un=maskCards(~(S.seen|maskOf(S.h[p])|S.sk)>>>0);console.log('  ',i,'draußen',k(un));for(const c of S.h[p]){let n=0,w=0,min=999;for(const A of comb(un,4)){const X=cloneS(S);X.h=[];X.h[p]=S.h[p];X.h[(p+1)%3]=A;X.h[(p+2)%3]=un.filter(x=>!A.includes(x));play(X,c);const e=solve(X,-9,999);n++;w+=e>=61;min=Math.min(min,e)}console.log('     ',N(c),(100*w/n).toFixed(0)+' %, mindestens',min);soll(l,N(c)===gut?w===n:w/n<.8,'Karte '+N(c))}}
console.log(fehler.length?'\n'+fehler.length+' Fehler:\n'+fehler.join('\n'):'\nAlles in Ordnung.');process.exit(fehler.length?1:0);
