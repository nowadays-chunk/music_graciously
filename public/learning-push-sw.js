self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('Music Graciously', {
    body: 'You have a new learning update. Open your dashboard to view it.',
    tag: 'learning-update'
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/dashboard'));
});
