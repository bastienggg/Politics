/*
 * Service worker de Politics : reçoit les notifications push et ouvre la bonne
 * page quand on les touche. Aucune mise en cache : le jeu reste toujours à jour.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: event.data ? event.data.text() : "Politics" };
  }
  const title = data.title || "Politics";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.tag,
      renotify: !!data.tag,
      data: { href: data.href || "/boosters" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = (event.notification.data && event.notification.data.href) || "/boosters";
  const url = new URL(href, self.location.origin);
  // Uniquement des pages du site.
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const win of wins) {
        if (new URL(win.url).origin === url.origin && "focus" in win) {
          win.navigate(url.href);
          return win.focus();
        }
      }
      return self.clients.openWindow(url.href);
    }),
  );
});
