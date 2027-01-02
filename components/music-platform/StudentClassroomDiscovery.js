import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, CircularProgress, Grid, Stack, TextField, Typography } from '@mui/material';
import { enrollInClassroom, fetchAvailableClassrooms, musicApi } from '../../lib/musicGraciouslyApi';

export default function StudentClassroomDiscovery({ userId, enrolledClassrooms = [], onJoined }) {
  const [checkoutEnabled, setCheckoutEnabled] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState('');
  const [confirmedIds,setConfirmedIds]=useState([]);
  const [membershipReady,setMembershipReady]=useState(false);
  const [query, setQuery] = useState('');
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState('');
  const [error, setError] = useState('');
  const [joinedIds, setJoinedIds] = useState([]);

  const enrolledIds = useMemo(
    () => new Set([...enrolledClassrooms.map((item) => String(item.id)), ...joinedIds.map(String), ...confirmedIds.map(String)]),
    [enrolledClassrooms, joinedIds,confirmedIds]
  );

  const loadClassrooms = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [available,membership] = await Promise.all([fetchAvailableClassrooms(),musicApi.get('/api/platform/classrooms/my-enrollments')]);
      setConfirmedIds((membership.data.classrooms||[]).map(c=>c.id));setMembershipReady(true);
      setClassrooms(Array.isArray(available) ? available : []);
    } catch (err) {
      setMembershipReady(false);setError('Could not verify classroom membership. Refresh to retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadClassrooms(); }, [loadClassrooms]);

  useEffect(() => {
    let active = true;
    setCheckoutEnabled(false);
    if (userId) musicApi.get('/api/learning/classroom-payments/config').then(({data}) => { if (active) setCheckoutEnabled(data.enabled === true); }).catch(() => {});
    return () => { active = false; };
  }, [userId]);
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get('classroom_payment');
    if (status === 'processing') setPaymentNotice('Your payment is being verified. Your classroom will appear after confirmation. Refresh your dashboard if needed.');
    if (status === 'cancelled') setPaymentNotice('Checkout cancelled. You can try again.');
  }, []);
  async function joinClassroom(classroom) {
    const classroomId = classroom.id;
    setJoiningId(String(classroomId));
    setError('');
    try {
      if (Number(classroom.price_cents || 0) > 0) {
        if (!checkoutEnabled) throw new Error('Paid enrollment is unavailable.');
        const {data} = await musicApi.post('/api/learning/classroom-payments/' + classroomId + '/checkout');
        const url = new URL(data.checkout_url);
        if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Unexpected checkout URL.');
        window.location.assign(url.href);
        return;
      }
      await enrollInClassroom(classroomId, userId);
      setJoinedIds((current) => [...new Set([...current, String(classroomId)])]);
      if (onJoined) await onJoined();
      await loadClassrooms();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Unable to join this classroom.');
    } finally {
      setJoiningId('');
    }
  }

  const available = classrooms.filter((classroom) => !enrolledIds.has(String(classroom.id)));
  const discoverable = available.filter(c => [c.name,c.instrument,c.description,c.teacher_name].filter(Boolean).join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Box id="discover-classrooms" sx={{ width: '100%', minWidth: 0, scrollMarginTop: 24 }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 950 }}>Discover classrooms</Typography>
          <Typography sx={{ fontWeight: 700, color: 'text.secondary' }}>Join an active classroom to see its assignments and teacher updates on your dashboard.</Typography>
        </Box>
        <TextField fullWidth label="Search classrooms" value={query} onChange={e => setQuery(e.target.value)} />
        <Button onClick={loadClassrooms} disabled={loading}>Refresh classrooms</Button>
        {paymentNotice && <Alert severity="info" action={<Button onClick={async () => { if (onJoined) await onJoined(); await loadClassrooms(); }}>Check enrollment</Button>}>{paymentNotice}</Alert>}
        {error && <Alert severity="error" action={<Button color="inherit" size="small" onClick={loadClassrooms}>Retry</Button>}>{error}</Alert>}
        {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={26} /></Box>}
        {!loading && membershipReady && discoverable.length === 0 && (
          <Card sx={{ width: '100%', border: '3px dashed var(--brutal-ink, #111)', boxSizing: 'border-box' }}>
            <CardContent><Typography sx={{ fontWeight: 850 }}>{query ? 'No classrooms match your search.' : 'There are no other active classrooms to join right now.'}</Typography></CardContent>
          </Card>
        )}
        {!loading && discoverable.length > 0 && (
          <Grid container spacing={2} sx={{ width: '100%', m: 0 }}>
            {discoverable.map((classroom) => (
              <Grid item xs={12} sm={6} md={4} key={classroom.id} sx={{ minWidth: 0 }}>
                <Card sx={{ height: '100%', border: '3px solid var(--brutal-ink, #111)', boxShadow: { xs: '4px 4px 0 var(--brutal-ink, #111)', sm: '6px 6px 0 var(--brutal-ink, #111)' }, bgcolor: 'white', boxSizing: 'border-box' }}>
                  <CardContent>
                    <Stack spacing={1.5}>
                      <Typography variant="h5" sx={{ fontWeight: 950, overflowWrap: 'anywhere' }}>{classroom.name}</Typography>
                      <Typography sx={{ fontWeight: 750 }}>{classroom.instrument || 'All instruments'}</Typography>
                      {classroom.description && <Typography color="text.secondary">{classroom.description}</Typography>}
                      <Typography sx={{ fontWeight: 850 }}>{((classroom.price_cents || 0) / 100).toFixed(2)} {(classroom.currency || 'eur').toUpperCase()}</Typography>
                      <Button variant="contained" disabled={Boolean(joiningId) || (Number(classroom.price_cents || 0) > 0 && !checkoutEnabled)} onClick={() => joinClassroom(classroom)} sx={{ fontWeight: 900 }}>
                        {joiningId === String(classroom.id) ? 'Joining…' : Number(classroom.price_cents || 0) > 0 ? (checkoutEnabled ? 'Pay and join' : 'Paid enrollment unavailable') : 'Join classroom'}
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Stack>
    </Box>
  );
}
