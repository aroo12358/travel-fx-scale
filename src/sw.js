// 한 번 연 저울은 비행기 안에서도 열립니다. 언제나 인터넷을 먼저 보고, 끊겼을 때만 저장해 둔 화면을 씁니다. 열어 본 적 없는 페이지는 첫 화면으로 보냅니다.
const CACHE = 'scale-__VERSION__';
const CORE = [
  './',
  'index.html',
  'assets/app.js',
  'assets/shared.js',
  'assets/states.js',
  'assets/quiz.js',
  'assets/draw.js',
  'assets/card.js',
  'assets/tilt.js',
  'assets/today.js',
  'today/',
  'assets/answer.js',
  'assets/places.js',
  'assets/countries.js',
  'assets/words.js',
  'assets/paste.js',
  'assets/decade.js',
  'assets/play.js',
  'answer/',
  'assets/history.json',
  'assets/fonts/core-500.woff2',
  'assets/fonts/core-700.woff2',
  'assets/fonts/core-900.woff2',
  'assets/icon.svg',
];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))) // 브라우저가 들고 있던 예전 파일 말고 새 파일로
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('scale-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);
/**
 * 다른 앱에서 '공유'로 보낸 글(manifest의 share_target). 글은 인터넷으로 나가지 않습니다.
 * 이 기기에 잠깐 두었다가 받은 AI 답 화면(paste.js)이 열리면서 꺼내고 지웁니다.
 */
async function takeShared(request) {
  const form = await request.formData();
  const text = ['title', 'text'].map((k) => form.get(k) || '').join('\n');
  const box = await caches.open('shared-text');
  await box.put(`${self.registration.scope}shared-text`, new Response(text));
  return Response.redirect(`${self.registration.scope}answer/?from=share`, 303);
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.href.split('?')[0] === `${self.registration.scope}answer/`)
    return e.respondWith(takeShared(e.request));
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok && r.type === 'basic') {
          const copy = r.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(u.origin + u.pathname, copy)));
        }
        return r;
      })
      .catch(
        async (err) =>
          (await caches.match(u.origin + u.pathname)) ||
          (e.request.mode === 'navigate' && Response.redirect(self.registration.scope)) ||
          Promise.reject(err),
      ),
  );
});
