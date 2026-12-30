// Speichert die App auf dem Gerät: Sie startet sofort aus dem Speicher und allein spielen geht auch ohne Internet.
// Wichtig: Wer eine Datei ändert, muss ihr hier und an der Stelle, die sie lädt, eine neue Nummer (?v=) geben und LAGER hochzählen.
const LAGER='skat-19',SEITE=['./','manifest.webmanifest'],TEILE=['stil.css?v=19','spiel.js?v=19','trainer.js?v=19','bilder/manfred.svg?v=19','app.js?v=19','maumau.js?v=18','avatare.js?v=17','verbindung.js?v=17','bilder/deck-fr2.webp?v=16','bilder/deck-de.webp?v=16','bilder/suits-de.webp','bilder/tisch.webp?v=16','bilder/stube.webp','bilder/whisky.webp?v=15','bilder/zigarre.webp?v=13','bilder/rauch.webp','bilder/noten.webp','bilder/avatar-karl.webp','bilder/avatar-heinz.webp','bilder/avatar-erna.webp','bilder/avatar-helga.webp','bilder/icon-48.png','schrift/alegreya-sans-400.woff2','schrift/alegreya-sans-700.woff2','schrift/alegreya-sans-800.woff2'];
// Unveränderte Dateien aus der vorigen Fassung übernehmen, nur Neues laden
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(LAGER);
  await Promise.all(TEILE.map(async t=>{const alt=await caches.match(t);return alt?c.put(t,alt):c.add(t)}));
  await c.addAll(SEITE.map(s=>new Request(s,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('skat-')&&x!==LAGER).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  // Die Seite selbst kommt frisch aus dem Netz, bei langsamem oder fehlendem Netz nach kurzer Zeit aus dem Speicher
  if(r.mode==='navigate'){e.respondWith((async()=>{const da=await caches.match('./'),netz=fetch(new Request(r.url,{cache:'no-cache'}));if(!da)return netz;
    netz.catch(()=>{});return Promise.race([netz.then(a=>a.ok?a:da,()=>da),new Promise(f=>setTimeout(f,700,da))])})());return}
  e.respondWith(caches.match(r).then(da=>da||fetch(r).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||Response.error()))))});
