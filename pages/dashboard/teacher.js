import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import PlatformShell from '../../components/music-platform/PlatformShell';
import TeacherConnectOnboarding from '../../components/music-platform/TeacherConnectOnboarding';
import LearningSubscription from '../../components/music-platform/LearningSubscription';
import NotificationPreferences from '../../components/music-platform/NotificationPreferences';
import DashboardNotifications from '../../components/music-platform/DashboardNotifications';
import PrivateMessageInbox from '../../components/music-platform/PrivateMessageInbox';
import ClassroomMessageCenter from '../../components/music-platform/ClassroomMessageCenter';
import { DashboardGrid } from '../../components/music-platform/DashboardCards';
import DashboardWorkspace from '../../components/music-platform/DashboardWorkspace';
import InstrumentLearningStudio from '../../components/music-platform/InstrumentLearningStudio';
import GuitarTheoryTrainer from '../../components/music-platform/GuitarTheoryTrainer';
import AdaptiveLearningCoach from '../../components/music-platform/AdaptiveLearningCoach';
import LearningProgressPanel from '../../components/music-platform/LearningProgressPanel';
import AIGuitarTutor from '../../components/music-platform/AIGuitarTutor';
import TeacherLessonPlanner from '../../components/music-platform/TeacherLessonPlanner';
import TransactionalLessonCalendar from '../../components/music-platform/TransactionalLessonCalendar';
import LessonCalendar from '../../components/music-platform/LessonCalendar';
import { fetchTeacherDashboard } from '../../lib/musicGraciouslyApi';
import useLearningReadiness from '../../lib/useLearningReadiness';
import useAuthenticatedUser from '../../lib/useAuthenticatedUser.js';

const EMPTY_DASHBOARD = { counts: {}, analytics: {}, classrooms: [], assignments: [], submissions: [], practiceSessions: [], messages: [], generationJobs: [], transcriptions: [] };

export default function TeacherDashboardPage() {
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('teacher');
  const readiness = useLearningReadiness(user?.id);
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const loadDashboard = useCallback(async (id) => {
    setDashboardLoading(true);
    setDashboardError('');
    try {
      const data = await fetchTeacherDashboard(id);
      setDashboard({ ...EMPTY_DASHBOARD, ...data, counts: data?.counts || {}, analytics: data?.analytics || {}, classrooms: data?.classrooms || [] });
    } catch (err) {
      setDashboardError(err?.response?.data?.detail || err.message || 'Dashboard data is temporarily unavailable. You can still use the workspace.');
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) loadDashboard(user.id);
  }, [loadDashboard, user?.id]);

  useEffect(() => {
    if (!user?.id) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadDashboard(user.id);
    }, 120000);
    return () => clearInterval(timer);
  }, [loadDashboard, user?.id]);

  return (
    <>
      <Head><title>Teacher Dashboard | Music Graciously</title></Head>
      <PlatformShell userRole="teacher" title="Teacher Dashboard" subtitle="Track classrooms and assignments, practice time, AI transcription feedback, class messages, and progress.">
        <Stack spacing={3}>
          {authLoading && !user && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
          {authError && <Alert severity="warning" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {dashboardError && <Alert severity="warning">{dashboardError} Dashboard cards remain available and will refresh when the backend responds.</Alert>}
          {dashboardLoading && <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress size={22} /></Box>}
          {user && <Stack spacing={4}>
            <DashboardGrid role="teacher" counts={dashboard.counts} classrooms={dashboard.classrooms} analytics={dashboard.analytics} />
            {process.env.NEXT_PUBLIC_LEARNING_SUBSCRIPTIONS === 'true' && readiness.features.subscription_checkout && <LearningSubscription key={user.id} />}
            {process.env.NEXT_PUBLIC_TEACHER_CONNECT === 'true' && readiness.features.teacher_connect && <TeacherConnectOnboarding key={user.id} userId={user.id} />}
            {readiness.features.notification_preferences && <NotificationPreferences key={user.id} userId={user.id} />}
            {readiness.checked && !readiness.features.private_messages && <Alert severity="info">Some new learning services are temporarily unavailable. Your existing classroom tools remain accessible.</Alert>}
            <DashboardNotifications userId={user.id} role="teacher" dashboard={dashboard} onRefresh={() => loadDashboard(user.id)} />
            <InstrumentLearningStudio role="teacher" userId={user.id} />
            <GuitarTheoryTrainer />
            <TeacherLessonPlanner teacherId={user.id} classrooms={dashboard.classrooms} />
            {process.env.NEXT_PUBLIC_TRANSACTIONAL_LESSONS === 'true' && readiness.features.lessons ? <><TransactionalLessonCalendar key={user.id} role="teacher" userId={user.id} classrooms={dashboard.classrooms} paidLessonsEnabled={process.env.NEXT_PUBLIC_LEARNING_PAID_LESSONS === 'true' && Boolean(readiness.features.paid_lessons)} /><LessonCalendar readOnly role="teacher" userId={user.id} classrooms={dashboard.classrooms} /></> : <LessonCalendar role="teacher" userId={user.id} classrooms={dashboard.classrooms} />}
            {readiness.features.private_messages && <PrivateMessageInbox key={user.id} role="teacher" userId={user.id} />}
            <ClassroomMessageCenter role="teacher" userId={user.id} classrooms={dashboard.classrooms} onRefresh={() => loadDashboard(user.id)} />
            <LearningProgressPanel role="teacher" progress={dashboard.learningProgress} />
            <AdaptiveLearningCoach role="teacher" dashboard={dashboard} />
            <AIGuitarTutor role="teacher" />
            <DashboardWorkspace role="teacher" dashboard={dashboard} userId={user.id} onRefresh={() => loadDashboard(user.id)} />
          </Stack>}
        </Stack>
      </PlatformShell>
    </>
  );
}
