// Preserve the existing parent document when a user follows an explicit parent-return link.
// This keeps the original admin/test-screen navigation history and avoids reloading login.
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-return-parent]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  let target;
  let referrer;
  try {
    target = new URL(link.href, location.href);
    referrer = new URL(document.referrer);
  } catch {
    return;
  }
  if (target.origin !== location.origin || referrer.origin !== location.origin || target.pathname !== referrer.pathname) return;
  event.preventDefault();
  history.back();
});
