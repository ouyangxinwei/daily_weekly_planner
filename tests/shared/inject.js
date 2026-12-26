// Runs in the app page before any app script. No request leaves this computer.
(() => {
  const realFetch = window.fetch.bind(window);
  const realSetInterval = window.setInterval.bind(window);
  const testing = { errors: [], minuteTimers: [] };
  window.testing = testing;

  window.addEventListener('error', event => testing.errors.push(event.message));
  window.addEventListener('unhandledrejection', event => testing.errors.push(String(event.reason)));
  window.fetch = (input, options) => {
    const url = new URL(input?.url || input, location.href);
    return url.origin === location.origin ? realFetch(url, options) : window.parent.fakeCloud.fetch(url.href, options);
  };
  // Registered before the listeners of the app: missStorageEvents() in app.js keeps the messages from them.
  window.addEventListener('storage', event => { if (testing.missStorageEvents) event.stopImmediatePropagation(); });
  const { refuseSaving } = window.parent;
  if (refuseSaving) {
    const realSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (refuseSaving(key)) throw new Error('storage is full');
      realSetItem.call(this, key, value);
    };
  }
  // The app pages of the tests get no offline cache; platform-offline.page.js installs one by itself.
  if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.resolve();
  if (window.parent.blockDatabase) IDBFactory.prototype.open = () => { throw new Error('database is blocked'); };
  // Timers of a minute or more are kept, so a test can run them without waiting.
  window.setInterval = (callback, delay, ...rest) => {
    if (delay >= 60000) testing.minuteTimers.push(callback);
    return realSetInterval(callback, delay, ...rest);
  };
})();
