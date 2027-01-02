import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';

export default function LearningSubscription() {
  const [subscription, setSubscription] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const { data } = await musicApi.get('/api/learning/subscriptions/me');
        if (active) { setSubscription(data.subscription); setError(''); }
      } catch { if (active) setError('Subscription service unavailable.'); }
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  async function checkout() {
    setBusy(true); setError('');
    try {
      const { data } = await musicApi.post('/api/learning/subscriptions/checkout');
      const url = new URL(data.checkout_url);
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Invalid checkout URL');
      window.location.assign(url.href);
    } catch { setError('Checkout is unavailable. Please try again later.'); }
    finally { setBusy(false); }
  }
  async function manage() {
    setBusy(true); setError('');
    try {
      const { data } = await musicApi.post('/api/learning/subscriptions/portal');
      const url = new URL(data.portal_url);
      if (url.protocol !== 'https:' || url.hostname !== 'billing.stripe.com') throw new Error('Invalid portal URL');
      window.location.assign(url.href);
    } catch { setError('Billing portal unavailable. Please try again later.'); }
    finally { setBusy(false); }
  }
  return <Card variant="outlined"><CardContent><Stack spacing={2}>
    <Typography variant="h6" fontWeight={900}>Learning subscription</Typography>
    {error && <Alert severity="warning">{error}</Alert>}
    {subscription && <Typography>Status: {subscription.status}</Typography>}
    {subscription?.premium_active && <Alert severity="success">Subscription active</Alert>}
    {subscription?.current_period_end && <Typography>Current period ends: {new Date(subscription.current_period_end).toLocaleDateString()}</Typography>}
    {subscription && ['inactive','canceled','incomplete_expired'].includes(subscription.status) && <Button variant="contained" disabled={busy} onClick={checkout}>View subscription price and checkout</Button>}
    {subscription?.has_billing_account && <Button variant="outlined" disabled={busy} onClick={manage}>Manage subscription and invoices</Button>}
    <Typography variant="body2" color="text.secondary">Review the price and billing terms on Stripe before confirming. Existing learning access is unchanged.</Typography>
  </Stack></CardContent></Card>;
}
