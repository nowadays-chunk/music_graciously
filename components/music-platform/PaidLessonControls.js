import React, { useEffect, useState } from 'react';
import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';

const BASE = '/api/learning';
const currencies = ['eur', 'usd', 'gbp'];

function formatPrice(minor, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: (currency || 'eur').toUpperCase() }).format(minor / 100);
  } catch { return (minor / 100).toFixed(2) + ' ' + currency; }
}

export default function PaidLessonControls({ slot, role, isMine, refresh }) {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('eur');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    setAmount(slot.amount_minor == null ? '' : (slot.amount_minor / 100).toFixed(2));
    setCurrency(slot.currency || 'eur');
    setError('');
  }, [slot.id, slot.amount_minor, slot.currency]);
  async function run(method, url, data) {
    if (busy) return null;
    setBusy(true); setError('');
    try {
      const result = await musicApi[method](url, ...(data === undefined ? [] : [data]));
      refresh();
      return result.data;
    } catch (err) {
      setError(typeof err?.response?.data?.detail === 'string'
        ? err.response.data.detail : 'The payment service is temporarily unavailable.');
      return null;
    } finally { setBusy(false); }
  }
  async function saveQuote() {
    const minor = Math.round(Number(amount) * 100);
    if (!Number.isSafeInteger(minor) || minor < 100 || minor > 1000000) {
      setError('Enter an amount between 1 and 10,000 in the selected currency.');
      return;
    }
    await run('put', BASE + '/lesson-payments/' + slot.id + '/quote', { amount_minor: minor, currency });
  }
  async function pay() {
    const data = await run('post', BASE + '/paid-lessons/' + slot.id + '/checkout');
    if (!data?.checkout_url) return;
    try {
      const url = new URL(data.checkout_url);
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Untrusted URL');
      window.location.assign(url.href);
    } catch { setError('Invalid payment destination.'); }
  }
  async function refund() {
    if (!window.confirm('Cancel this paid lesson and request a full refund?')) return;
    await run('post', BASE + '/paid-lessons/' + slot.id + '/refund');
  }
  const future = new Date(slot.starts_at).getTime() > Date.now();
  return <Stack spacing={1}>
    {error && <Alert severity="warning">{error}</Alert>}
    {slot.amount_minor != null && <Typography variant="body2" fontWeight={800}>
      Lesson price: {formatPrice(slot.amount_minor, slot.currency)}
    </Typography>}
    {future && role === 'teacher' && slot.status === 'available' && <Stack spacing={1}>
      <TextField size="small" type="number" label="Lesson price" inputProps={{ min: 1, max: 10000, step: 0.01 }} value={amount} onChange={(e) => setAmount(e.target.value)} />
      <TextField size="small" select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
        {currencies.map((code) => <MenuItem key={code} value={code}>{code.toUpperCase()}</MenuItem>)}
      </TextField>
      <Button disabled={busy} onClick={saveQuote} variant="outlined">Set lesson price</Button>
      {slot.amount_minor != null && <Button disabled={busy} onClick={() => run('delete', BASE + '/lesson-payments/' + slot.id + '/quote')}>Remove lesson price</Button>}
    </Stack>}
    {future && role === 'student' && slot.status === 'available' && slot.amount_minor != null &&
      <Button disabled={busy} onClick={pay} variant="contained">Pay securely and book</Button>}
    {future && slot.is_paid && (role === 'teacher' || isMine) &&
      <Button disabled={busy} color="error" onClick={refund}>Cancel and refund paid lesson</Button>}
  </Stack>;
}
