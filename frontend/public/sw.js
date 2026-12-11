self.addEventListener("install", () => {
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
    const data = event.data?.json()?.data ?? {};
    const origin = self.location.origin;

    event.waitUntil(
        self.registration.showNotification(data.title || "Finora", {
            body: data.body,
            icon: `${origin}/Finn-icon.jpeg`,
            badge: `${origin}/finora_bg.png`,
            image: `${origin}/notif-banner.jpeg`,
            vibrate: [100, 50, 100],
            actions: [
                { action: "record", title: data.record || "Catat sekarang" },
                { action: "later", title: data.later || "Nanti" },
            ],
            tag: "daily-reminder",
            data: { url: data.url || "/" },
        })
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    if (event.action === "later") return;
    event.waitUntil(clients.openWindow(event.notification.data.url));
});
