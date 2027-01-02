import React, { useEffect, useState } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';

const root = '/api/learning/push';
function decodeKey(value) {
  const raw = atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '='));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
export default function BrowserPushPreferences() {
  const [config, setConfig] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) {
      musicApi.get(root + '/config').then(({data}) => { if (active) setConfig(data); }).catch(() => {});
    }
    return () => { active = false; };
  }, []);
  async function enable() {
    setBusy(true); setMessage('');
    try {
      if (await Notification.requestPermission() !== 'granted') throw new Error('Permission not granted');
      const registration = await navigator.serviceWorker.register('/learning-push-sw.js', {scope: '/learning-push/'});
      const worker = registration.installing || registration.waiting;
      if (!registration.active && worker) await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Worker timeout')), 15000);
        const check = () => {
          if (worker.state === 'activated' || worker.state === 'redundant') {
            clearTimeout(timer);
            worker.removeEventListener('statechange', check);
            worker.state === 'activated' ? resolve() : reject(new Error('Worker failed'));
          }
        };
        worker.addEventListener('statechange', check); check();
      });
      const sub = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: decodeKey(config.public_key)});
      const data = sub.toJSON();
      try {
        await musicApi.post(root + '/subscriptions', {endpoint: data.endpoint, p256dh: data.keys.p256dh, auth: data.keys.auth});
      } catch (error) { await sub.unsubscribe(); throw error; }
      setMessage('Browser notifications enabled on this device.');
    } catch { setMessage('Could not enable browser notifications. Check browser permissions and try again.'); }
    finally { setBusy(false); }
  }
  async function disable() {
    setBusy(true); setMessage('');
    try {
      const registration = await navigator.serviceWorker.getRegistration('/learning-push/');
      const sub = await registration?.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
        await musicApi.delete(root + '/subscriptions', {data: {endpoint: sub.endpoint}});
      }
      setMessage('Browser notifications disabled on this device.');
    } catch { setMessage('Could not complete notification removal.'); }
    finally { setBusy(false); }
  }
  if (!config?.enabled || !config.public_key) return null;
  return <Stack spacing={1}>
    <Typography fontWeight={700}>Browser notifications</Typography>
    {message && <Alert severity="info">{message}</Alert>}
    <Button disabled={busy} onClick={enable}>Enable on this device</Button>
    <Button disabled={busy} onClick={disable}>Disable on this device</Button>
  </Stack>;
}
