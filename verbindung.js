// Copyright (c) 2026 Michael Behrmann. Alle Rechte vorbehalten. Siehe LICENSE.
// Live-Verbindung der Familienfassung.
// Jeder Tisch hat einen eigenen Code, der im Einladungslink steckt. Alle Geräte an einem Tisch tauschen Nachrichten über öffentliche Vermittlungsserver (MQTT über WebSocket).
// Jede Nachricht ist mit einem Schlüssel aus dem Tischcode verschlüsselt. Es laufen mehrere Server gleichzeitig,
// damit der Ausfall eines Servers nicht stört.
{
const ZEICHEN='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',SERVER=window.SKAT_SERVER||['wss://mqtt.eclipseprojects.io/mqtt','wss://public.cloud.shiftr.io|public|public','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const sauber=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12);
const neu=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(x=>ZEICHEN[x%32]).join('');
// Einladung aus dem Link übernehmen und die Adresse wieder säubern, damit ein Symbol auf dem Startbildschirm neutral bleibt
const ausLink=sauber(new URLSearchParams(location.search).get('tisch')),eingeladen=ausLink.length>=6?ausLink:null;
if(location.protocol!=='file:'&&location.search)history.replaceState(null,'',location.origin+location.pathname);
let code=null;const link=c=>location.origin+location.pathname+'?tisch='+(c||code);

// ---------- Kleinster nötiger Teil von MQTT 3.1.1: verbinden, abonnieren, senden, empfangen ----------
const TE=new TextEncoder(),TD=new TextDecoder();
const text=s=>{const b=TE.encode(s);return[b.length>>8,b.length&255,...b]};
const paket=(kopf,teile)=>{let n=0;for(const t of teile)n+=t.length;const l=[];let x=n;do{let b=x%128;x=x>>7;if(x)b|=128;l.push(b)}while(x);
  const a=new Uint8Array(1+l.length+n);a[0]=kopf;a.set(l,1);let o=1+l.length;for(const t of teile){a.set(t,o);o+=t.length}return a};
class Leitung{
  constructor(ziel,thema,empfang,status){const [url,name,wort]=ziel.split('|');Object.assign(this,{url,name,wort,thema,empfang,status,offen:false,warte:1000,rest:new Uint8Array(0)});this.auf()}
  auf(){if(this.ende)return;clearTimeout(this.neu);let w;try{w=this.ws=new WebSocket(this.url,'mqtt')}catch{return this.spaeter()}
    w.binaryType='arraybuffer';this.rest=new Uint8Array(0);this.gehoert=Date.now();
    const frist=setTimeout(()=>{if(!this.offen)w.close()},9000);
    this.stand='';w.onopen=()=>{this.stand='offen, keine Anmeldung';w.send(paket(0x10,[text('MQTT'),[4,this.name?0xc2:2,0,40],text('skat-'+neu()),...(this.name?[text(this.name),text(this.wort)]:[])]))};
    w.onmessage=e=>{if(w!==this.ws)return;this.gehoert=Date.now();const d=new Uint8Array(e.data),a=new Uint8Array(this.rest.length+d.length);a.set(this.rest);a.set(d,this.rest.length);this.rest=a;this.lese()};
    w.onclose=e=>{clearTimeout(frist);if(w!==this.ws)return;this.grund=(this.stand||'keine Antwort')+', '+e.code;if(this.offen){this.offen=false;this.status()}this.spaeter()};w.onerror=()=>{}}
  spaeter(){if(this.ende)return;clearTimeout(this.neu);this.neu=setTimeout(()=>this.auf(),this.warte+Math.random()*500);this.warte=Math.min(this.warte*2,20000)}
  lese(){for(;;){const a=this.rest;let n=0,m=1,i=1,b;do{if(i>=a.length)return;b=a[i++];n+=(b&127)*m;m*=128}while(b&128&&i<6);
      if(a.length<i+n)return;const typ=a[0]>>4,qos=a[0]>>1&3,k=a.subarray(i,i+n);this.rest=a.slice(i+n);
      if(typ===2){this.stand='angemeldet '+k[1];if(k[1]!==0){this.ws.close();return}this.ws.send(paket(0x82,[[0,1],text(this.thema),[0]]))}
      else if(typ===9){if(k[2]===128){this.ws.close();return}this.offen=true;this.warte=1000;this.status()}
      else if(typ===3){const l=k[0]<<8|k[1];this.empfang(k.slice(2+l+(qos?2:0)))}}}
  sende(b){if(this.offen&&this.ws.readyState===1)this.ws.send(paket(0x30,[text(this.thema),b]))}
  puls(){if(!this.offen)return;if(Date.now()-this.gehoert>45000){const w=this.ws;this.offen=false;this.ws=null;try{w.close()}catch{}this.status();this.auf();return}this.ws.send(new Uint8Array([0xc0,0]))}
  zu(){this.ende=true;clearTimeout(this.neu);this.offen=false;const w=this.ws;this.ws=null;try{w?.close()}catch{}}
  frisch(){this.warte=1000;if(!this.offen){try{const w=this.ws;this.ws=null;w?.close()}catch{}this.auf()}}
}

// ---------- Raum: jeder teilt seinen Zustand, alle sehen alle ----------
const ich=neu().toLowerCase(),TOT=17000;let meins={},nr=0,schluessel=null,leitungen=[],an=false,verbunden=false,geplant=false;
const andere=new Map(),hoerer=new Set(),status=new Set();
const alle=()=>[{peer:ich,sameTab:true,isMe:true,kind:'viewer',presence:meins},...[...andere].filter(([,v])=>v.p).map(([k,v])=>({peer:k,sameTab:false,isMe:false,kind:'viewer',presence:v.p}))];
const melde=()=>{if(geplant)return;geplant=true;setTimeout(()=>{geplant=false;const peers=alle();hoerer.forEach(f=>f({peers}))},0)};
const lage=()=>{const x=leitungen.some(l=>l.offen);if(x!==verbunden){verbunden=x;status.forEach(f=>f(x))}};
// Nacheinander verschlüsseln, damit die Reihenfolge stimmt
let kette=Promise.resolve();
const funk=m=>{if(!schluessel)return;const ziel=leitungen,s=JSON.stringify({f:ich,...m});kette=kette.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},schluessel,TE.encode(s))),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);ziel.forEach(l=>l.sende(b))}).catch(()=>{})};
const ganz=x=>funk({n:nr,p:meins,...x});
async function hoere(b){if(b.length<30||b.length>60000)return;let m;try{m=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},schluessel,b.slice(12))))}catch{return}
  const k=m.f;if(typeof k!=='string'||k===ich||k.length>20)return;
  if(m.weg){if(andere.delete(k))melde();return}
  if(m.will===ich){ganz();return}
  let a=andere.get(k);if(!a){if(andere.size>20)return;andere.set(k,a={n:-1,p:null})}a.t=Date.now();
  if(m.p&&typeof m.p==='object'){if(m.n>a.n){a.n=m.n;a.p=m.p;melde()}if(m.hallo&&a.gruss!==m.hallo){a.gruss=m.hallo;ganz()}}
  else if(Number.isFinite(m.n)&&m.n>a.n&&Date.now()-(a.frage||0)>1500){a.frage=Date.now();funk({will:k})}}
const hallo=()=>ganz({hallo:Date.now()});
let puls=[];
function stopp(){if(!code)return;if(an)funk({weg:1});const alt=leitungen;leitungen=[];setTimeout(()=>alt.forEach(l=>l.zu()),300);puls.forEach(clearInterval);puls=[];an=false;code=null;andere.clear();lage();melde()}
async function start(c){if(!c||c===code)return;stopp();code=c;const lauf=c;
  const roh=await crypto.subtle.importKey('raw',TE.encode('skat-stammtisch:'+code),'PBKDF2',false,['deriveKey','deriveBits']),salz=s=>({name:'PBKDF2',hash:'SHA-256',salt:TE.encode('skat-am-stammtisch-'+s),iterations:150000});
  const neuerS=await crypto.subtle.deriveKey(salz('inhalt'),roh,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const t=[...new Uint8Array(await crypto.subtle.deriveBits(salz('thema'),roh,96))].map(x=>x.toString(16).padStart(2,'0')).join('');
  if(code!==lauf)return;schluessel=neuerS;an=true;leitungen=SERVER.map(u=>new Leitung(u,'skat-am-stammtisch/'+t,hoere,()=>{lage();hallo()}));
  puls=[setInterval(()=>{funk({n:nr});const j=Date.now();andere.forEach((v,k)=>{if(j-v.t>TOT){andere.delete(k);melde()}})},4000),
  setInterval(()=>leitungen.forEach(l=>l.puls()),20000)]}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&an){const j=Date.now();andere.forEach(v=>v.t=Math.max(v.t,j-TOT+9000));leitungen.forEach(l=>l.frisch());hallo()}});
addEventListener('online',()=>leitungen.forEach(l=>l.frisch()));
addEventListener('pagehide',()=>{if(an)funk({weg:1})});
addEventListener('pageshow',e=>{if(e.persisted&&an){leitungen.forEach(l=>l.frisch());hallo()}});

const raum={peers:alle,connected:()=>verbunden,onPeers(f){hoerer.add(f);melde();return()=>hoerer.delete(f)},onConnection(f){status.add(f);setTimeout(()=>f(verbunden));return()=>status.delete(f)},
  async presence(x){const vor=JSON.stringify(meins),n={...meins};for(const k in x)if(x[k]===null)delete n[k];else n[k]=JSON.parse(JSON.stringify(x[k]));if(JSON.stringify(n)===vor)return;meins=n;nr++;ganz();melde()}};
const geht=!!(window.WebSocket&&crypto.subtle);
window.SkatRaum={raum,eingeladen,neu,link,start,stopp,sauber,get code(){return code},get server(){return leitungen.map(l=>[l.url.replace('wss://','').split(/[:/]/)[0],l.offen,l.grund||''])}};
window.claude={use:async n=>n==='room'&&geht?raum:null};

// Bildschirm während einer Partie anlassen, sonst reißt die Verbindung ab
let wach=null;const wachbleiben=async()=>{try{if(document.visibilityState==='visible'&&window.SKAT?.V&&(!wach||wach.released))wach=await navigator.wakeLock?.request('screen')}catch{}};
document.addEventListener('click',wachbleiben);document.addEventListener('visibilitychange',wachbleiben);

const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
SkatRaum.ios=ios;SkatRaum.installiert=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(!ios){const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.append(l)}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();SkatRaum.installieren=()=>e.prompt();document.dispatchEvent(new Event('skat-neu'))});
if('serviceWorker'in navigator&&location.protocol==='https:')addEventListener('load',()=>setTimeout(()=>navigator.serviceWorker.register('sw.js').catch(()=>{}),2500));
}
