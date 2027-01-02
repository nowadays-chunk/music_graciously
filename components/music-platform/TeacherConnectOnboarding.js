import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';

const BASE = '/api/learning/teacher-payouts';

export default function TeacherConnectOnboarding({ userId }) {
  const [account, setAccount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const { data } = await musicApi.get(BASE + '/me');
        if (active) { setAccount(data.connect); setError(''); }
      } catch {
        if (active) setError('Unable to check teacher payout onboarding.');
      }
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [userId]);
  async function onboard() {
    setBusy(true);
    setError('');
    try {
      const { data } = await musicApi.post(BASE + '/onboard');
      const url = new URL(data.onboarding_url);
      if (url.protocol !== 'https:' || url.hostname !== 'connect.stripe.com') {
        throw new Error('Invalid Stripe Connect destination');
      }
      window.location.assign(url.href);
    } catch (err) {
      setError(typeof err?.response?.data?.detail === 'string'
        ? err.response.data.detail : 'Stripe Connect onboarding is temporarily unavailable.');
    } finally { setBusy(false); }
  }
  return <Card variant="outlined"><CardContent><Stack spacing={2}>
    <Typography variant="h6" fontWeight={900}>Teacher payout account</Typography>
    <Typography variant="body2" color="text.secondary">
      Set up your verified Stripe Connect account for future teacher payouts. Payout transfers are not enabled yet.
    </Typography>
    {error && <Alert severity="warning">{error}</Alert>}
    {account?.payouts_enabled && account?.details_submitted
      ? <Alert severity="success">Your Stripe account is verified and eligible for payouts when transfers are enabled.</Alert>
      : <Alert severity="info">Your Stripe payout account is not yet fully verified.</Alert>}
    {account?.country && <Typography variant="body2">Account country: {account.country}</Typography>}
    <Button disabled={busy} onClick={onboard} variant="outlined">
      {account?.details_submitted ? 'Update Stripe account information' : 'Set up Stripe Connect'}
    </Button>
  </Stack></CardContent></Card>;
}
