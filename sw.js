const CACHE_NAME = "darkz-cache-v6";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

// INSTALL
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

// ACTIVATE
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// FETCH
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();

          caches.open(CACHE_NAME)
            .then(cache => cache.put(event.request, copy));
        }

        return response;
      })
      .catch(() =>
        caches.match(event.request)
          .then(cached => cached || caches.match("./index.html"))
      )
  );
});

// NOTIFICATION CLICK
self.addEventListener("notificationclick", event => {
  event.waitUntil((async () => {
    const notification = event.notification;
    const data = notification.data || {};

    const targetURL = new URL(
      data.url || "./?mode=display",
      self.registration.scope
    ).href;

    const windows = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    let appWindow = windows.find(client =>
      client.url.startsWith(self.registration.scope)
    );

    if (appWindow) {
      await appWindow.focus();

      if ("navigate" in appWindow) {
        await appWindow.navigate(targetURL);
      }
    } else {
      await self.clients.openWindow(targetURL);
    }

    // Recreate the notification after it is clicked.
    // Android may still control whether it remains visible.
    if (data.keepNotification !== false) {
      await new Promise(resolve => setTimeout(resolve, 700));

      await self.registration.showNotification(
        data.title || "DARKZ",
        {
          body: data.body || "Your custom display is active.",
          icon: "./icon-192.png",
          badge: "./icon-192.png",
          tag: "darkz-active",
          renotify: false,
          requireInteraction: true,
          data: {
            url: "./?mode=display",
            keepNotification: true
          }
        }
      );
    }
  })());
});
