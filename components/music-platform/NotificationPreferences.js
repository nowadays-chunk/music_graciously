import BrowserPushPreferences from './BrowserPushPreferences';
import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, CardContent, FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';

const path = '/api/learning/notification-preferences';
const fields = [['assignment_email', 'Assignment emails'], ['lesson_email', 'Lesson emails'], ['message_email', 'Private message emails']];
export default function NotificationPreferences({ userId }) {
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [values, setValues] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setSaved(false);
    musicApi.get(path).then(({ data }) => { if (active) setValues(data); })
      .catch(() => { if (active) setError('Notification preferences unavailable.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId, refresh]);
  async function save() {
    setBusy(true); setError(''); setSaved(false);
    try {
      const { data } = await musicApi.put(path, values);
      setValues(data); setSaved(true);
    } catch { setError('Could not save preferences.'); }
    finally { setBusy(false); }
  }
  return <Card variant="outlined"><CardContent><Stack spacing={1}>
    <Typography variant="h6" fontWeight={900}>Email notification preferences</Typography>
    <Typography variant="body2">Choose which emails you want to receive when email delivery becomes available.</Typography>
    {error && <Alert severity="warning">{error}</Alert>}
    {saved && <Alert severity="success">Preferences saved.</Alert>}
    {values && fields.map(([key, label]) => <FormControlLabel key={key} label={label} control={<Switch disabled={busy || loading} checked={Boolean(values[key])} onChange={(e) => { setSaved(false); setValues((old) => ({ ...old, [key]: e.target.checked })); }} />} />)}
    <Button variant="contained" disabled={!values || busy || loading} onClick={save}>Save preferences</Button>
    <Button disabled={busy || loading} onClick={() => setRefresh(n => n+1)}>{loading ? 'Refreshing…' : 'Refresh preferences'}</Button>
    <BrowserPushPreferences key={userId} />
  </Stack></CardContent></Card>;
}
