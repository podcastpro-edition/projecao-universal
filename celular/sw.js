// Guarda o app no aparelho para abrir sem internet. Mudou qualquer arquivo: suba o número.
const CAIXA = 'projecao-4';
const TUDO = ['./', 'index.html', 'app.css', 'comum.js', 'desenho.js', 'app.js', 'arte.js', 'saidas.js', 'ponte.js', 'envia.js', 'biblia.js', 'manifest.webmanifest', 'icone-180.png', 'icone-512.png', 'fontes/Montserrat.ttf', 'fontes/Montserrat-Italic.ttf', 'fontes/BebasNeue.otf', 'fontes/Cinzel.ttf', 'fontes/CinzelDecorative-Regular.otf', 'fontes/CinzelDecorative-Bold.otf', 'fontes/CinzelDecorative-Black.otf'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAIXA).then(c => c.addAll(TUDO.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('projecao-') && k !== CAIXA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
