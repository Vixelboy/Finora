const CACHE_NAME = "finora-v3";
const STATIC_ASSETS = [
  "/manifest.json",
  "/finoralogo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>FINORA — Sedang Offline</title>
  <style>
    body { margin:0; min-height:100vh; display:grid; place-items:center; font-family:system-ui,-apple-system,sans-serif; background:#f5f3ff; color:#1e293b; padding:1rem; text-align:center; }
    .card { max-width:340px; background:#fff; border-radius:24px; padding:24px; box-shadow:8px 14px 28px rgba(100,116,139,.18), inset 3px 3px 6px rgba(255,255,255,.95); }
    h1 { font-size:18px; margin:8px 0; }
    p { font-size:13px; color:#64748b; line-height:1.5; }
    button { margin-top:16px; border:none; border-radius:16px; padding:10px 20px; font-weight:700; color:#fff; background:linear-gradient(135deg,#38bdf8,#f472b6); cursor:pointer; }
  </style>
</head>
<body>
  <div class="card">
    <div style="font-size:36px">📡</div>
    <h1>Koneksi Terputus</h1>
    <p>Finora membutuhkan koneksi internet untuk menyinkronkan data keuanganmu dengan aman.</p>
    <button onclick="location.reload()">Coba Lagi</button>
  </div>
</body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Hanya tangani GET same-origin; jangan pernah cache API, Auth, atau Supabase
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.hostname.includes("supabase")
  ) {
    return;
  }

  // Aset statis Next.js, ikon, font: Cache First
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.json" ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".woff2")
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res.ok && res.type === "basic") {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return res;
        });
      })
    );
    return;
  }

  // Navigasi halaman terautentikasi: selalu Network-First, tampilkan halaman offline aman jika putus
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          })
      )
    );
  }
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes("/notifications") && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow("/notifications");
      }
    })
  );
});
