// Copyright (c) 2026 Michael Behrmann. Alle Rechte vorbehalten. Siehe LICENSE.
// Live-Verbindung der Familienfassung.
// Alle Geräte mit demselben Tischcode finden sich über einen festen Namen beim Vermittlungsdienst (PeerJS).
// Das erste Gerät wird Knoten, die anderen verbinden sich mit ihm. Fällt es aus, übernimmt ein anderes.
{
const ZEICHEN='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const sauber=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12);
const neu=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(x=>ZEICHEN[x%32]).join('');
const lies=()=>{try{return localStorage.getItem('skat.tisch')}catch{return null}};
let code=sauber(new URLSearchParams(location.search).get('tisch'));
const eingeladen=code.length>=6;
if(!eingeladen)code=sauber(lies())||neu();
try{localStorage.setItem('skat.tisch',code)}catch{}
const link=()=>location.origin+location.pathname+'?tisch='+code;
// Code in der Adresse halten: So behält ihn auch das Symbol auf dem iPhone-Startbildschirm
if(location.protocol!=='file:')history.replaceState(null,'',link());

const HUB='skat-stammtisch-'+code.toLowerCase(),ich=neu().toLowerCase(),TOT=14000;
let meins={},andere=new Map(),peer=null,oben=null,kinder=new Map(),rolle='aus',an=false,runde=0,versuche=0,verbunden=false;
const hoerer=new Set(),status=new Set();let geplant=false;
const alle=()=>[{peer:ich,sameTab:true,isMe:true,kind:'viewer',presence:meins},...[...andere].map(([k,v])=>({peer:k,sameTab:false,isMe:false,kind:'viewer',presence:v.p}))];
const melde=()=>{if(geplant)return;geplant=true;setTimeout(()=>{geplant=false;const peers=alle();hoerer.forEach(f=>f({peers}))},0)};
const zeige=x=>{if(verbunden!==x){verbunden=x;status.forEach(f=>f(x))}};
const schick=(c,m)=>{try{if(c?.open)c.send(m)}catch{}};
const verteile=(m,ausser)=>kinder.forEach((c,k)=>{if(k!==ausser)schick(c,m)});
const gueltig=m=>m&&typeof m==='object'&&JSON.stringify(m).length<20000;
const merke=(k,p)=>{if(typeof k!=='string'||k===ich||k.length>40||!p||typeof p!=='object')return;andere.set(k,{p,t:Date.now()});melde()};
const weg=k=>{if(andere.delete(k))melde()};
const sage=()=>{const m={f:ich,p:meins};rolle==='knoten'?verteile(m):schick(oben,m)};

function schluss(){runde++;kinder.clear();oben=null;rolle='aus';const p=peer;peer=null;try{p?.destroy()}catch{}}
function nochmal(ms){schluss();const r=runde;versuche++;if(versuche>1)zeige(false);setTimeout(()=>{if(an&&r===runde)suche()},ms??700+Math.random()*2300)}
const neuerPeer=id=>{const o={debug:0,...(window.SKAT_PEER||{})};return id?new Peer(id,o):new Peer(o)};
function suche(){schluss();const r=runde,p=peer=neuerPeer();let fertig=false;
  const zeit=setTimeout(()=>{if(r===runde&&!fertig)nochmal()},12000);
  p.on('open',()=>{if(r!==runde)return;const c=oben=p.connect(HUB,{reliable:true,serialization:'json'});
    c.on('open',()=>{if(r!==runde)return;fertig=true;clearTimeout(zeit);rolle='gast';versuche=0;oben.t=Date.now();zeige(true);sage()});
    c.on('data',m=>{if(r!==runde||!gueltig(m))return;c.t=Date.now();
      if(m.da&&Array.isArray(m.da)){const t=Date.now();m.da.forEach(k=>{const a=andere.get(k);if(a)a.t=t})}
      else if(m.weg)weg(m.weg);else merke(m.f,m.p)});
    c.on('close',()=>{if(r===runde)nochmal(300+Math.random()*1500)})});
  p.on('error',e=>{if(r!==runde)return;clearTimeout(zeit);if(e.type==='peer-unavailable')knoten();else nochmal(e.type==='network'||e.type==='server-error'?4000:undefined)})}
function knoten(){schluss();const r=runde,p=peer=neuerPeer(HUB);
  p.on('open',()=>{if(r!==runde)return;rolle='knoten';versuche=0;zeige(true)});
  p.on('connection',c=>{let k=null;if(kinder.size>=12){c.on('open',()=>c.close());return}
    c.on('data',m=>{if(r!==runde||!gueltig(m))return;c.t=Date.now();
      if(!k){if(typeof m.f!=='string'||m.f===ich||m.f.length>40)return;k=m.f;kinder.set(k,c);schick(c,{f:ich,p:meins});andere.forEach((v,j)=>{if(j!==k)schick(c,{f:j,p:v.p})})}
      if(m.hb){const a=andere.get(k);if(a)a.t=Date.now();return}
      if(m.f===k&&kinder.get(k)===c){merke(k,m.p);verteile({f:k,p:m.p},k)}});
    c.on('close',()=>{if(r===runde&&k&&kinder.get(k)===c){kinder.delete(k);weg(k);verteile({weg:k})}})});
  p.on('disconnected',()=>{if(r===runde&&!p.destroyed)setTimeout(()=>{if(r===runde&&p.disconnected&&!p.destroyed)try{p.reconnect()}catch{}},1500)});
  p.on('error',e=>{if(r!==runde)return;if(e.type==='unavailable-id')nochmal();else if(rolle!=='knoten')nochmal(4000)})}
setInterval(()=>{if(!an)return;const t=Date.now();
  if(rolle==='knoten'){verteile({da:[ich,...kinder.keys()]});kinder.forEach((c,k)=>{if(t-(c.t||t)>TOT){kinder.delete(k);try{c.close()}catch{}weg(k);verteile({weg:k})}})}
  else if(rolle==='gast'){schick(oben,{hb:1});if(t-oben.t>TOT)return nochmal(200)}
  andere.forEach((v,k)=>{if(t-v.t>TOT+6000)weg(k)})},3500);
// Nach dem Entsperren des Handys sofort neu verbinden statt auf das Zeitlimit zu warten
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&an){if(rolle==='gast'&&Date.now()-oben.t>6000||rolle==='aus')nochmal(100);else if(rolle==='knoten'&&peer?.disconnected)try{peer.reconnect()}catch{}}});
addEventListener('pagehide',()=>{if(rolle==='knoten')verteile({weg:ich});try{peer?.destroy()}catch{}});
addEventListener('pageshow',e=>{if(e.persisted&&an)nochmal(100)});

const raum={peers:alle,connected:()=>verbunden,onPeers(f){hoerer.add(f);melde();return()=>hoerer.delete(f)},onConnection(f){status.add(f);setTimeout(()=>f(verbunden));return()=>status.delete(f)},
  async presence(x){meins={...meins};for(const k in x)if(x[k]===null)delete meins[k];else meins[k]=JSON.parse(JSON.stringify(x[k]));sage();melde()}};
window.SkatRaum={raum,eingeladen,get code(){return code},link,get rolle(){return rolle},
  start(){if(!an&&window.Peer){an=true;suche()}},
  wechsel(s){const c=sauber(s);if(c.length<6)return false;try{localStorage.setItem('skat.tisch',c)}catch{}location.href=location.pathname+'?tisch='+c;return true}};
window.claude={use:async n=>n==='room'&&window.Peer?raum:null};

// Bildschirm während einer Partie anlassen, sonst reißt die Verbindung ab
let wach=null;const wachbleiben=async()=>{try{if(document.visibilityState==='visible'&&window.SKAT?.V&&(!wach||wach.released))wach=await navigator.wakeLock?.request('screen')}catch{}};
document.addEventListener('click',wachbleiben);document.addEventListener('visibilitychange',wachbleiben);

// Startbildschirm: iPhone und iPad merken sich die Adresse samt Tischcode, alle anderen nutzen das Manifest
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
SkatRaum.ios=ios;SkatRaum.installiert=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(!ios){const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.append(l)}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();SkatRaum.installieren=()=>e.prompt();document.dispatchEvent(new Event('skat-neu'))});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
