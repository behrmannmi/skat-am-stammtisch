// Speichert die App auf dem Gerät: Allein spielen geht auch ohne Internet. Mit Internet kommt immer die neueste Fassung.
const LAGER='skat-11',TEILE=['./','stil.css?v=11','spiel.js?v=11','app.js?v=11','avatare.js?v=11','verbindung.js?v=11','manifest.webmanifest','bilder/deck-fr2.webp','bilder/deck-de.webp','bilder/suits-de.webp','bilder/tisch.webp','bilder/stube.webp','bilder/icon-192.png','schrift/alegreya-sans-400.woff2','schrift/alegreya-sans-700.woff2','schrift/alegreya-sans-800.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(LAGER).then(c=>c.addAll(TEILE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==LAGER).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r.mode==='navigate'?new Request(r.url,{cache:'no-cache'}):r).then(a=>{if(a.ok){const k=a.clone();caches.open(LAGER).then(c=>c.put(r.mode==='navigate'?'./':r,k))}return a}).catch(()=>caches.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})))});
