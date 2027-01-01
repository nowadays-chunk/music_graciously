import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import PlatformShell from '../../components/music-platform/PlatformShell';
import { DashboardGrid } from '../../components/music-platform/DashboardCards';
import DashboardWorkspace from '../../components/music-platform/DashboardWorkspace';
import { fetchStudentDashboard } from '../../lib/musicGraciouslyApi';
import useAuthenticatedUser from '../../lib/useAuthenticatedUser.js';

export default function StudentDashboardPage() {
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('student');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (id) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchStudentDashboard(id);
      setDashboard(data);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Unable to load student dashboard.');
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
        <title>Student Dashboard | Music Graciously</title>
      </Head>
      <PlatformShell
        userRole="student"
        title="Student Dashboard"
        subtitle="Track assigned exercises, practice time, AI transcription feedback, class messages, and progress."
      >
        <Stack spacing={3}>
          {authLoading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
          {authError && <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
          {dashboard && user && !authLoading && (
            <Stack spacing={4}>
              <DashboardGrid role="student" counts={dashboard.counts} classrooms={dashboard.classrooms} analytics={dashboard.analytics} />
              <DashboardWorkspace role="student" dashboard={dashboard} userId={user.id} onRefresh={() => loadDashboard(user.id)} />
            </Stack>
          )}
          {!dashboard && !loading && !authLoading && !authError && !error && <Alert severity="info">Loading your student workspace...</Alert>}
        </Stack>
      </PlatformShell>
    </>
  );
}
