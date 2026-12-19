const grindPushRoute = '/api/grind-push';
const grindPushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function grindPushRegistration() {
  return navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready);
}

async function grindPushRequest(method, body) {
  const response = await fetch(grindPushRoute, {
    method, cache: 'no-store', credentials: 'same-origin',
    headers: body ? {'Content-Type': 'application/json'} : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) throw Error('SideQuest could not change notifications. Try again shortly.');
  return response.json();
}

async function removeGrindPush(subscription) {
  await grindPushRequest('DELETE', {endpoint: subscription.endpoint});
  await subscription.unsubscribe();
}

async function stopGrindPushForSignOut() {
  if (!grindPushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) await removeGrindPush(subscription);
}

async function bindGrindPush(paper) {
  const button = paper.querySelector('.grind-push');
  const status = paper.querySelector('.grind-push-status');
  if (!grindPushSupported()) {
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      button.hidden=false;
      button.title='How to enable edition alerts on iPhone';
      button.setAttribute('aria-label',button.title);
      button.addEventListener('click',()=>{status.textContent=status.textContent?'':'For alerts, open SideQuest in Safari, choose Share → Add to Home Screen, then open it from your Home Screen.'});
    }
    return;
  }
  const setSubscription = value => {
    button.title = value ? 'Turn off edition alerts' : 'Turn on edition alerts';
    button.setAttribute('aria-pressed', String(Boolean(value)));
  };
  try {
    const registration = await grindPushRegistration();
    let subscription = await registration.pushManager.getSubscription();
    setSubscription(subscription);
    button.hidden = false;
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = '';
      try {
        if (subscription) {
          await removeGrindPush(subscription);
          subscription = null;
        } else {
          const permission = await Notification.requestPermission();
          if (permission !== 'granted') {
            status.textContent = 'Allow SideQuest notifications in your device settings.';
            return;
          }
          const {publicKey} = await grindPushRequest('GET');
          const bytes = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
          const newSubscription = await registration.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: bytes});
          try {
            await grindPushRequest('POST', {subscription: newSubscription.toJSON()});
          } catch (error) {
            await newSubscription.unsubscribe();
            throw error;
          }
          subscription = newSubscription;
        }
        setSubscription(subscription);
        status.textContent = subscription ? 'Edition alerts are on for this device.' : 'Edition alerts are off for this device.';
      } catch (error) {
        status.textContent = error.message || 'Could not change edition alerts.';
      } finally {
        button.disabled = false;
      }
    });
  } catch {
    status.textContent = 'Edition alerts are temporarily unavailable.';
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'open-jayly-grind') {
      if (ready && !preview) openJayToday();
      else location.assign('/?edition=today');
    }
  });
}
