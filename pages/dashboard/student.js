import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import {RoleListSection} from '../../components/music-platform/RoleListPage';
import DashboardNavigation,{resolveDashboardLocation} from '../../components/music-platform/DashboardNavigation';
import PlatformShell from '../../components/music-platform/PlatformShell';
import LearningSubscription from '../../components/music-platform/LearningSubscription';
import NotificationPreferences from '../../components/music-platform/NotificationPreferences';
import DashboardNotifications from '../../components/music-platform/DashboardNotifications';
import PrivateMessageInbox from '../../components/music-platform/PrivateMessageInbox';
import ClassroomMessageCenter from '../../components/music-platform/ClassroomMessageCenter';
import { DashboardGrid } from '../../components/music-platform/DashboardCards';
import DashboardWorkspace from '../../components/music-platform/DashboardWorkspace';
import InstrumentLearningStudio from '../../components/music-platform/InstrumentLearningStudio';
import RhythmIntervalTrainer from '../../components/music-platform/RhythmIntervalTrainer';
import GuitarTheoryTrainer from '../../components/music-platform/GuitarTheoryTrainer';
import AdaptiveLearningCoach from '../../components/music-platform/AdaptiveLearningCoach';
import LearningProgressPanel from '../../components/music-platform/LearningProgressPanel';
import AIGuitarTutor from '../../components/music-platform/AIGuitarTutor';
import GuitarAudioAnalysis from '../../components/music-platform/GuitarAudioAnalysis';
import PracticeRecordingReview from '../../components/music-platform/PracticeRecordingReview';
import StudentClassroomDiscovery from '../../components/music-platform/StudentClassroomDiscovery';
import TransactionalLessonCalendar from '../../components/music-platform/TransactionalLessonCalendar';
import LessonCalendar from '../../components/music-platform/LessonCalendar';
import useDashboardData from '../../lib/useDashboardData';
import useLearningReadiness from '../../lib/useLearningReadiness';
import useAuthenticatedUser from '../../lib/useAuthenticatedUser.js';

export default function StudentDashboardPage() {
  const router = useRouter();
  const active=resolveDashboardLocation('student',router.query);
  const {section,resource}=active;
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('student');
  const readiness = useLearningReadiness(user?.id);
  const {dashboard,dashboardLoading,dashboardError,ready,membershipReady,loadDashboard,onClassroomSaved}=useDashboardData(user,'student');

  return (
    <>
      <Head><title>Student Dashboard | Music Graciously</title></Head>
      <PlatformShell userRole="student" title="Student Dashboard" subtitle="Track assigned exercises, practice time, AI transcription feedback, class messages, and progress.">
        <Stack spacing={3}>
          {authLoading && !user && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
          {authError && <Alert severity="warning" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {dashboardError && <Alert severity="warning" action={<Button onClick={loadDashboard}>Retry data</Button>}>{dashboardError} Saved records are not deleted by a failed request.</Alert>}
          {dashboardLoading && !ready && <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress size={22} /></Box>}
          {user && <DashboardNavigation role="student" active={active}><Stack spacing={2} sx={{ width: '100%', minWidth: 0, mx: 'auto', '& > *': { minWidth: 0, maxWidth: '100%' } }}>
            {!membershipReady && !dashboardLoading && <Alert severity="error" action={<Button onClick={loadDashboard}>Retry</Button>}>Saved classrooms could not be verified. Do not recreate them; retry the connection.</Alert>}
            {['assignments','tasks'].includes(section) && <RoleListSection key={user.id+':'+section+':'+(resource||'')} mode={section} resource={resource} user={user} dashboard={dashboard} loading={dashboardLoading} onRefresh={()=>loadDashboard(user.id)} />}
            {((section==='overview'&&resource==='summary')||(section==='classrooms'&&resource==='mine')) && membershipReady && <DashboardGrid showClassrooms={section==='classrooms'} role="student" counts={dashboard.counts} classrooms={dashboard.classrooms} analytics={dashboard.analytics} />}
            {section === 'settings' && resource==='subscription' && (process.env.NEXT_PUBLIC_LEARNING_SUBSCRIPTIONS === 'true' && readiness.features.subscription_checkout && <LearningSubscription key={user.id} />)}
            {section === 'settings' && resource==='notifications' && (readiness.features.notification_preferences && <NotificationPreferences key={user.id} userId={user.id} />)}
            {section==='messages'&&resource==='private'&&!readiness.features.private_messages&&<Alert severity="info">Private messages are temporarily unavailable. Classroom conversations remain accessible from the menu.</Alert>}
            {section==='settings'&&resource==='notifications'&&!readiness.features.notification_preferences&&<Alert severity="info">Notification preferences are temporarily unavailable.</Alert>}
            {section==='settings'&&resource==='subscription'&&!(process.env.NEXT_PUBLIC_LEARNING_SUBSCRIPTIONS==='true'&&readiness.features.subscription_checkout)&&<Alert severity="info">Subscription management is not currently enabled.</Alert>}
            {readiness.checked && !readiness.features.private_messages && <Alert severity="info">Some new learning services are temporarily unavailable. Your existing classroom tools remain accessible.</Alert>}
            {section === 'overview' && resource==='activity' && <DashboardNotifications userId={user.id} role="student" dashboard={dashboard} onRefresh={() => loadDashboard(user.id)} />}
            {section === 'classrooms' && resource==='discover' && <StudentClassroomDiscovery userId={user.id} enrolledClassrooms={dashboard.classrooms} onJoined={() => loadDashboard(user.id)} />}
            {section === 'calendar' && (process.env.NEXT_PUBLIC_TRANSACTIONAL_LESSONS === 'true' && readiness.features.lessons ? <><TransactionalLessonCalendar key={user.id} role="student" userId={user.id} classrooms={dashboard.classrooms} paidLessonsEnabled={process.env.NEXT_PUBLIC_LEARNING_PAID_LESSONS === 'true' && Boolean(readiness.features.paid_lessons)} /><LessonCalendar readOnly role="student" userId={user.id} classrooms={dashboard.classrooms} /></> : <LessonCalendar role="student" userId={user.id} classrooms={dashboard.classrooms} />)}
            {section === 'messages' && resource==='private' && (readiness.features.private_messages && <PrivateMessageInbox key={user.id} role="student" userId={user.id} />)}
            {section === 'messages' && resource==='classroom' && <ClassroomMessageCenter role="student" userId={user.id} classrooms={dashboard.classrooms} onRefresh={() => loadDashboard(user.id)} />}
{(section==='tools'||(section==='practice'&&['log','history'].includes(resource))) && <DashboardWorkspace section={section} resource={resource} role="student" dashboard={dashboard} userId={user.id} onRefresh={() => loadDashboard(user.id)} />}
            {section === 'practice' && resource==='instrument-studio' && <Box id="instrument-studio" sx={{minWidth:0,scrollMarginTop:24}}><InstrumentLearningStudio role="student" userId={user.id} /></Box>}
            {section === 'practice' && resource==='theory-trainer' && <Box id="theory-trainer" sx={{minWidth:0,scrollMarginTop:24}}><GuitarTheoryTrainer /></Box>}
            {section === 'practice' && resource==='audio-analysis' && <Box id="audio-analysis" sx={{minWidth:0,scrollMarginTop:24}}><GuitarAudioAnalysis assignments={dashboard.assignments} userId={user.id} onRefresh={() => loadDashboard(user.id)} /></Box>}
            {section === 'progress' && resource==='analytics' && <LearningProgressPanel role="student" progress={dashboard.learningProgress} />}
            {section === 'progress' && resource==='coach' && <AdaptiveLearningCoach role="student" dashboard={dashboard} />}
            {section==='practice'&&resource==='ear-training'&&<><RhythmIntervalTrainer/><Button href='/ear-training' variant='outlined'>Explore additional listening exercises</Button></>}
            {section === 'practice' && resource==='tutor' && <AIGuitarTutor role="student" />}
            {section === 'practice' && resource==='practice-recording' && <Box id="practice-recording" sx={{minWidth:0,scrollMarginTop:24}}><PracticeRecordingReview userId={user.id} /></Box>}

          </Stack></DashboardNavigation>}
        </Stack>
      </PlatformShell>
    </>
  );
}
