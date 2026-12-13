self.addEventListener("push", (event) => {
  const { title, body, url } = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(title || "Trackio", {
      body,
      icon: "/icon-512.png",
      data: { url: url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((open) => {
      const client = open.find((c) => c.url.startsWith(self.location.origin));
      return client ? client.navigate(url).then((c) => c?.focus()) : self.clients.openWindow(url);
    }),
  );
});
