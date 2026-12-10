self.addEventListener("push", (event) => {
    const data = event.data?.json()?.data ?? {};
    event.waitUntil(
        self.registration.showNotification(data.title || "Finora", {
            body: data.body,
            tag: "daily-reminder",
            data: { url: data.url || "/" },
        })
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    event.waitUntil(clients.openWindow(event.notification.data.url));
});