// Catxpo : fonctionne hors connexion et se met à jour tout seul
const CACHE="catxpo-v78";
const CORE=["./","index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  // page : réseau d'abord (toujours la dernière version), copie de secours hors connexion
  if(r.mode==="navigate"||u.pathname.endsWith("/")||u.pathname.endsWith("index.html")){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(ca=>ca.put("index.html",c));return res}).catch(()=>caches.match("index.html")));return}
  // le reste : copie locale, rafraîchie en arrière-plan
  e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(ca=>ca.put(r,c))}return res}).catch(()=>hit);return hit||net}));
});
// notifications du club : une expo ajoutée au planning du club
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={b:e.data?e.data.text():""}}
  e.waitUntil(self.registration.showNotification(d.t||"Catxpo",{body:d.b||"Le planning du club a changé.",icon:"icon-192.png",badge:"icon-192.png",tag:typeof d.chat==="string"?"chat-"+(d.club||"")+"-"+d.chat:"club-"+(d.k||"maj"),data:{club:d.club||"",chat:typeof d.chat==="string"?d.chat:null}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const club=(e.notification.data||{}).club||"",chat=(e.notification.data||{}).chat;
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{for(const c of L){if("focus"in c){c.postMessage({type:"club",club,chat:typeof chat==="string"?chat:undefined});return c.focus()}}
    return self.clients.openWindow("./?v=club"+(club?"&c="+encodeURIComponent(club):"")+(typeof chat==="string"?"&chat="+encodeURIComponent(chat):""))}))});
