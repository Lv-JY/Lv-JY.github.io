---
layout: null
permalink: /sw.js
---
// Only cache the blog shell and published posts. Other Pages projects share this origin.
const prefix = 'ljy-blog-' + self.registration.scope + '-';
const version = prefix + '{{ site.time | date: "%s" }}';
const offline = new URL('offline.html', self.registration.scope).href;
const shell = [
  './', 'archive/', 'about/', 'projects/', 'offline.html', 'assets/site.css', 'assets/site.js',
  'assets/arm.svg', 'assets/mark.svg', 'search.json', 'pwa/manifest.json',
  'pwa/icons/192.png', 'pwa/icons/512.png'
].map(path => new URL(path, self.registration.scope).href);
const allowed = new Set([...shell,
  {% for post in site.posts %}new URL({{ post.url | relative_url | jsonify }}, self.location).href,
  {% endfor %}
]);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(shell.map(url => new Request(url, {cache: 'reload'})))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    for (const key of await caches.keys()) {
      if (key === 'main-precache-then-runtime') await caches.delete(key);
      if (key === version || !key.startsWith(prefix)) continue;
      const old = await caches.open(key);
      for (const request of await old.keys()) {
        if (allowed.has(request.url) && !shell.includes(request.url)) {
          await cache.put(request, await old.match(request));
        }
      }
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  if (!allowed.has(url.href)) return;

  // Prefer fresh content, even for previously read posts.
  const response = fetch(request);
  const cache = caches.open(version);
  event.waitUntil(response.then(async result => {
    if (result.ok && !result.redirected) {
      const copy = result.clone();
      await (await cache).put(url.href, copy);
    }
  }).catch(() => {}));
  event.respondWith(response.catch(async () => {
    const store = await cache;
    return await store.match(url.href) ||
      (request.mode === 'navigate' ? store.match(offline) : Response.error());
  }));
});
