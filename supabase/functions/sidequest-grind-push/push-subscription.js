export function isGrindPushEndpoint(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    const host = url.hostname;
    return url.protocol === 'https:' && !url.port && !url.username && !url.password && !url.hash &&
      url.pathname.length > 1 &&
      (host === 'fcm.googleapis.com' || host === 'updates.push.services.mozilla.com' ||
       host === 'push.apple.com' || host.endsWith('.push.apple.com') ||
       host === 'notify.windows.com' || host.endsWith('.notify.windows.com'));
  } catch {
    return false;
  }
}

export function grindPushSubscription(value) {
  const {endpoint, keys} = value ?? {};
  if (!isGrindPushEndpoint(endpoint) ||
      !/^[A-Za-z0-9_-]{87}$/.test(keys?.p256dh ?? '') ||
      !/^[A-Za-z0-9_-]{22}$/.test(keys?.auth ?? '')) return null;
  return {endpoint, keys: {p256dh: keys.p256dh, auth: keys.auth}};
}
