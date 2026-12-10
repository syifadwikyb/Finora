self.addEventListener("push", (event) => {
    const data = event.data?.json()?.data ?? {};
    event.waitUntil(
        self.registration.showNotification(data.title || "Finora", {
            body: data.body,
            icon: "/Finn-wave.png",
            badge: "/finora_logo.png",
            image: "/notif-banner.jpeg",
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