// Shows staff alerts while the app is closed or the phone is locked. It keeps
// no copies of pages, so it can never serve an old version of the app.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  const message = event.data ? event.data.json() : { title: "Growth Restro", body: "", tag: "app", url: "/dashboard" };
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // The open app is already ringing by itself.
      if (windows.some((w) => w.focused && w.visibilityState === "visible")) return;
      await self.registration.showNotification(message.title, {
        body: message.body,
        tag: message.tag,
        renotify: !!message.ring,
        silent: !message.ring,
        requireInteraction: !!message.ring,
        ...(message.ring ? { vibrate: [600, 200, 600, 200, 600, 600, 600, 200, 600, 200, 600] } : {}),
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        data: { url: message.url, accept: message.accept && message.accept.path },
        actions: message.accept ? [{ action: "accept", title: message.accept.label }] : [],
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  const { url, accept } = event.notification.data || {};
  event.notification.close();
  event.waitUntil(
    (async () => {
      if (event.action === "accept" && accept) {
        const reply = await fetch(accept, { method: "POST", credentials: "include" }).catch(() => null);
        if (reply && reply.ok) return;
      }
      const target = new URL(url || "/dashboard", self.location.origin).href;
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) {
        await open.focus();
        return;
      }
      await self.clients.openWindow(target);
    })(),
  );
});
