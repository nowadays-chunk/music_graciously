import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { Alert, Box, Button, Card, CardContent, CircularProgress, Grid, Stack, TextField, Typography } from '@mui/material';
import PlatformShell from '../components/music-platform/PlatformShell';
import { ClassroomCard } from '../components/music-platform/DashboardCards';
import { createClassroom, fetchTeacherClassrooms } from '../lib/musicGraciouslyApi';
import useAuthenticatedUser from '../lib/useAuthenticatedUser.js';

export default function ClassroomsPage() {
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('teacher');
  const [form, setForm] = useState({ name: '', instrument: '', description: '', price_cents: 0 });
  const [created, setCreated] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  const loadClassrooms = useCallback(async (teacherId) => {
    if (!teacherId) return;
    setListLoading(true);
    try {
      const rows = await fetchTeacherClassrooms(teacherId);
      setClassrooms(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Unable to load your saved classrooms.');
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) loadClassrooms(user.id);
  }, [loadClassrooms, user?.id]);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: name === 'price_cents' ? Number(value) : value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await createClassroom({ ...form, teacher_id: user.id });
      setCreated(data.classroom);
      setForm({ name: '', instrument: '', description: '', price_cents: 0 });
      await loadClassrooms(user.id);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Unable to create classroom.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head><title>Classrooms | Music Graciously</title></Head>
      <PlatformShell userRole="teacher" title="Classrooms" subtitle="Create and manage your music classrooms. Students can discover active classrooms and join them from their dashboard.">
        {authLoading && <Stack alignItems="center" sx={{ py: 6 }}><CircularProgress /></Stack>}
        {authError && <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
        {user && !authLoading && (
          <Stack spacing={4} sx={{ width: '100%', minWidth: 0 }}>
            <Grid container spacing={3} sx={{ width: '100%', mx: 'auto' }}>
              <Grid item xs={12} md={6} sx={{ minWidth: 0 }}>
                <Card sx={{ width: '100%', border: '4px solid var(--brutal-ink)', boxShadow: { xs: '4px 4px 0 var(--brutal-ink)', sm: '8px 8px 0 var(--brutal-ink)' }, bgcolor: 'white', boxSizing: 'border-box' }}>
                  <CardContent>
                    <Stack component="form" spacing={2} onSubmit={submit}>
                      <Typography variant="h4" sx={{ fontWeight: 950 }}>Create a classroom</Typography>
                      {error && <Alert severity="error">{error}</Alert>}
                      {created && <Alert severity="success">Saved to your classrooms: {created.name}</Alert>}
                      <TextField label="Classroom name" name="name" value={form.name} onChange={update} required />
                      <TextField label="Instrument" name="instrument" value={form.instrument} onChange={update} />
                      <TextField label="Description" name="description" value={form.description} onChange={update} multiline minRows={3} />
                      <TextField label="Price in cents" name="price_cents" type="number" value={form.price_cents} onChange={update} />
                      <Button type="submit" variant="contained" disabled={loading} sx={{ fontWeight: 950 }}>{loading ? 'Saving…' : 'Create classroom'}</Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={6} sx={{ minWidth: 0 }}>
                <Card sx={{ width: '100%', border: '4px solid var(--brutal-ink)', boxShadow: { xs: '4px 4px 0 var(--brutal-ink)', sm: '8px 8px 0 var(--brutal-ink)' }, bgcolor: 'var(--brutal-yellow)', boxSizing: 'border-box' }}>
                  <CardContent>
                    <Typography variant="h4" sx={{ fontWeight: 950, mb: 2 }}>What classrooms enable</Typography>
                    <Stack spacing={1.2} sx={{ fontWeight: 850 }}>
                      <Typography>Teacher-to-student assignment workflows.</Typography>
                      <Typography>Practice timers and submission review.</Typography>
                      <Typography>Feedback threads and direct messages.</Typography>
                      <Typography>Student discovery and enrollment.</Typography>
                      <Typography>AI transcription exercises generated from scores.</Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Box>
              <Typography variant="h4" sx={{ fontWeight: 950, mb: 2 }}>Your saved classrooms</Typography>
              {listLoading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}><CircularProgress size={24} /></Box>}
              {!listLoading && classrooms.length === 0 && (
                <Card sx={{ width: '100%', border: '3px dashed var(--brutal-ink)', boxSizing: 'border-box' }}>
                  <CardContent><Typography sx={{ fontWeight: 850 }}>No saved classrooms yet. Create one above; it will remain listed here after a page refresh.</Typography></CardContent>
                </Card>
              )}
              {!listLoading && classrooms.length > 0 && (
                <Grid container spacing={2} sx={{ width: '100%', mx: 'auto' }}>
                  {classrooms.map((classroom) => (
                    <Grid item xs={12} sm={6} md={4} key={classroom.id} sx={{ minWidth: 0 }}>
                      <ClassroomCard classroom={classroom} />
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          </Stack>
        )}
      </PlatformShell>
    </>
  );
}
