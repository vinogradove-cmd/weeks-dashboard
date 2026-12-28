var CACHE = 'gym-v4';
var FILES = ['./index.html', './', 'https://telegram.org/js/telegram-web-app.js'];

self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(FILES.map(function(f){ return c.add(new Request(f, {cache:'reload'})); }).map(function(p){
      return p.catch(function(){});
    }));
  }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

function fromCache(req, fallback){
  return caches.match(req, {ignoreSearch:true}).then(function(hit){
    if (hit) return hit;
    return caches.match(fallback, {ignoreSearch:true});
  });
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var isPage = req.mode === 'navigate' || /index\.html$/.test(url.pathname) || url.pathname === '/weeks-dashboard/gym/';
  var isTg = /telegram-web-app\.js$/.test(url.pathname);
  if (!isPage && !isTg) return;

  if (isTg || !navigator.onLine){
    e.respondWith(fromCache(req, isPage ? './index.html' : req).then(function(r){
      return r || fetch(req).catch(function(){ return new Response('', {status:503}); });
    }));
    return;
  }

  e.respondWith(
    fetch(req).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(isPage ? './index.html' : req, copy); }).catch(function(){});
      return res;
    }).catch(function(){ return fromCache(req, isPage ? './index.html' : req); })
  );
});
