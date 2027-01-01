import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import PlatformShell from '../../components/music-platform/PlatformShell';
import { DashboardGrid } from '../../components/music-platform/DashboardCards';
import DashboardWorkspace from '../../components/music-platform/DashboardWorkspace';
import { fetchTeacherDashboard } from '../../lib/musicGraciouslyApi';
import useAuthenticatedUser from '../../lib/useAuthenticatedUser';

export default function TeacherDashboardPage() {
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('teacher');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (id) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTeacherDashboard(id);
      setDashboard(data);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Unable to load teacher dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) loadDashboard(user.id);
  }, [loadDashboard, user?.id]);

  return (
    <>
      <Head>
        <title>Teacher Dashboard | Music Graciously</title>
      </Head>
      <PlatformShell
        userRole="teacher"
        title="Teacher Dashboard"
        subtitle="Manage classrooms, assignments, transcription-powered exercises, feedback, and teacher revenue."
      >
        <Stack spacing={3}>
          {authLoading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
          {authError && <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
          {dashboard && user && !authLoading && (
            <Stack spacing={4}>
              <DashboardGrid role="teacher" counts={dashboard.counts} classrooms={dashboard.classrooms} analytics={dashboard.analytics} />
              <DashboardWorkspace role="teacher" dashboard={dashboard} userId={user.id} onRefresh={() => loadDashboard(user.id)} />
            </Stack>
          )}
          {!dashboard && !loading && !authLoading && !authError && !error && <Alert severity="info">Loading your teacher workspace...</Alert>}
        </Stack>
      </PlatformShell>
    </>
  );
}
