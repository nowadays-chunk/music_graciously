import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import PlatformShell from '../../components/music-platform/PlatformShell';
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
import GuitarAudioAnalysis from '../../components/music-platform/GuitarAudioAnalysis';
import PracticeRecordingReview from '../../components/music-platform/PracticeRecordingReview';
import StudentClassroomDiscovery from '../../components/music-platform/StudentClassroomDiscovery';
import TransactionalLessonCalendar from '../../components/music-platform/TransactionalLessonCalendar';
import LessonCalendar from '../../components/music-platform/LessonCalendar';
import { fetchStudentDashboard } from '../../lib/musicGraciouslyApi';
import useLearningReadiness from '../../lib/useLearningReadiness';
import useAuthenticatedUser from '../../lib/useAuthenticatedUser.js';

const EMPTY_DASHBOARD = { counts: {}, analytics: {}, classrooms: [], assignments: [], submissions: [], practiceSessions: [], messages: [], generationJobs: [], transcriptions: [] };

export default function StudentDashboardPage() {
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('student');
  const readiness = useLearningReadiness(user?.id);
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const loadDashboard = useCallback(async (id) => {
    setDashboardLoading(true);
    setDashboardError('');
    try {
      const data = await fetchStudentDashboard(id);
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
      <Head><title>Student Dashboard | Music Graciously</title></Head>
      <PlatformShell userRole="student" title="Student Dashboard" subtitle="Track assigned exercises, practice time, AI transcription feedback, class messages, and progress.">
        <Stack spacing={3}>
          {authLoading && !user && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
          {authError && <Alert severity="warning" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {dashboardError && <Alert severity="warning">{dashboardError} Dashboard cards remain available and will refresh when the backend responds.</Alert>}
          {dashboardLoading && <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress size={22} /></Box>}
          {user && <Stack spacing={4} sx={{ width: '100%', minWidth: 0, mx: 'auto', '& > *': { minWidth: 0, maxWidth: '100%' } }}>
            <DashboardGrid role="student" counts={dashboard.counts} classrooms={dashboard.classrooms} analytics={dashboard.analytics} />
            {process.env.NEXT_PUBLIC_LEARNING_SUBSCRIPTIONS === 'true' && readiness.features.subscription_checkout && <LearningSubscription key={user.id} />}
            {readiness.features.notification_preferences && <NotificationPreferences key={user.id} userId={user.id} />}
            {readiness.checked && !readiness.features.private_messages && <Alert severity="info">Some new learning services are temporarily unavailable. Your existing classroom tools remain accessible.</Alert>}
            <DashboardNotifications userId={user.id} role="student" dashboard={dashboard} onRefresh={() => loadDashboard(user.id)} />
            <StudentClassroomDiscovery userId={user.id} enrolledClassrooms={dashboard.classrooms} onJoined={() => loadDashboard(user.id)} />
            {process.env.NEXT_PUBLIC_TRANSACTIONAL_LESSONS === 'true' && readiness.features.lessons ? <><TransactionalLessonCalendar key={user.id} role="student" userId={user.id} classrooms={dashboard.classrooms} paidLessonsEnabled={process.env.NEXT_PUBLIC_LEARNING_PAID_LESSONS === 'true' && Boolean(readiness.features.paid_lessons)} /><LessonCalendar readOnly role="student" userId={user.id} classrooms={dashboard.classrooms} /></> : <LessonCalendar role="student" userId={user.id} classrooms={dashboard.classrooms} />}
            {readiness.features.private_messages && <PrivateMessageInbox key={user.id} role="student" userId={user.id} />}
            <ClassroomMessageCenter role="student" userId={user.id} classrooms={dashboard.classrooms} onRefresh={() => loadDashboard(user.id)} />
            <DashboardWorkspace role="student" dashboard={dashboard} userId={user.id} onRefresh={() => loadDashboard(user.id)} />
            <Box id="instrument-studio" sx={{minWidth:0,scrollMarginTop:24}}><InstrumentLearningStudio role="student" userId={user.id} /></Box>
            <Box id="theory-trainer" sx={{minWidth:0,scrollMarginTop:24}}><GuitarTheoryTrainer /></Box>
            <Box id="audio-analysis" sx={{minWidth:0,scrollMarginTop:24}}><GuitarAudioAnalysis assignments={dashboard.assignments} userId={user.id} onRefresh={() => loadDashboard(user.id)} /></Box>
            <LearningProgressPanel role="student" progress={dashboard.learningProgress} />
            <AdaptiveLearningCoach role="student" dashboard={dashboard} />
            <AIGuitarTutor role="student" />
            <Box id="practice-recording" sx={{minWidth:0,scrollMarginTop:24}}><PracticeRecordingReview userId={user.id} /></Box>

          </Stack>}
        </Stack>
      </PlatformShell>
    </>
  );
}
