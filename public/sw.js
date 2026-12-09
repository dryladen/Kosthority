// Service worker for the daily bill reminder (docs/adr/0015). It only handles push. There is deliberately no
// caching here: the app is always online data, and a stale cache would show an out-of-date arrears list.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = { title: "Kosthority", body: event.data.text() };
  }

  event.waitUntil(
    self.registration.showNotification(data.title || "Kosthority", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      // One reminder per day: a newer one replaces the older one instead of stacking.
      tag: "kosthority-reminder",
      data: { url: data.url || "/laporan" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/laporan", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) {
        return open.focus().then(() => open.navigate(target));
      }
      return self.clients.openWindow(target);
    })
  );
});
