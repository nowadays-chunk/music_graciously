import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import {RoleListSection} from '../../components/music-platform/RoleListPage';
import TeacherResults from '../../components/music-platform/TeacherResults';
import DashboardNavigation,{resolveDashboardLocation} from '../../components/music-platform/DashboardNavigation';
import PlatformShell from '../../components/music-platform/PlatformShell';
import TeacherConnectOnboarding from '../../components/music-platform/TeacherConnectOnboarding';
import LearningSubscription from '../../components/music-platform/LearningSubscription';
import NotificationPreferences from '../../components/music-platform/NotificationPreferences';
import DashboardNotifications from '../../components/music-platform/DashboardNotifications';
import PrivateMessageInbox from '../../components/music-platform/PrivateMessageInbox';
import ClassroomMessageCenter from '../../components/music-platform/ClassroomMessageCenter';
import { DashboardGrid } from '../../components/music-platform/DashboardCards';
import DashboardWorkspace from '../../components/music-platform/DashboardWorkspace';
import LearningProgressPanel from '../../components/music-platform/LearningProgressPanel';
import TeacherLessonPlanner from '../../components/music-platform/TeacherLessonPlanner';
import TransactionalLessonCalendar from '../../components/music-platform/TransactionalLessonCalendar';
import LessonCalendar from '../../components/music-platform/LessonCalendar';
import useDashboardData from '../../lib/useDashboardData';
import useLearningReadiness from '../../lib/useLearningReadiness';
import useAuthenticatedUser from '../../lib/useAuthenticatedUser.js';

export default function TeacherDashboardPage() {
  const router = useRouter();
  const active=resolveDashboardLocation('teacher',router.query);
  const {section,resource}=active;
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('teacher');
  const readiness = useLearningReadiness(user?.id);
  const {dashboard,dashboardLoading,dashboardError,ready,membershipReady,loadDashboard,onClassroomSaved,onClassroomDeleted}=useDashboardData(user,'teacher');

  return (
    <>
      <Head><title>Teacher Dashboard | Music Graciously</title></Head>
      <PlatformShell userRole="teacher" title="Teacher Dashboard" subtitle="Track classrooms and assignments, practice time, AI transcription feedback, class messages, and progress.">
        <Stack spacing={3}>
          {authLoading && !user && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
          {authError && <Alert severity="warning" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {dashboardError && <Alert severity="warning" action={<Button onClick={loadDashboard}>Retry data</Button>}>{dashboardError} Saved records are not deleted by a failed request.</Alert>}
          {dashboardLoading && !ready && <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress size={22} /></Box>}
          {user && <DashboardNavigation role="teacher" active={active}><Stack spacing={2} sx={{ width: '100%', minWidth: 0, mx: 'auto', '& > *': { minWidth: 0, maxWidth: '100%' } }}>
            {!membershipReady && !dashboardLoading && <Alert severity="error" action={<Button onClick={loadDashboard}>Retry</Button>}>Saved classrooms could not be verified. Do not recreate them; retry the connection.</Alert>}
            {['assignments','tasks'].includes(section) && <RoleListSection key={user.id+':'+section+':'+(resource||'')} mode={section} resource={resource} user={user} dashboard={dashboard} loading={dashboardLoading} onRefresh={()=>loadDashboard(user.id)} />}
            {section==='overview' && resource==='summary' && membershipReady && <DashboardGrid role="teacher" counts={dashboard.counts} classrooms={dashboard.classrooms} analytics={dashboard.analytics} />}
{['classrooms','tools'].includes(section) && <DashboardWorkspace section={section} resource={resource} role="teacher" dashboard={dashboard} userId={user.id} onClassroomSaved={onClassroomSaved} onClassroomDeleted={onClassroomDeleted} onRefresh={() => loadDashboard(user.id)} />}
            {section === 'settings' && resource==='subscription' && (process.env.NEXT_PUBLIC_LEARNING_SUBSCRIPTIONS === 'true' && readiness.features.subscription_checkout && <LearningSubscription key={user.id} />)}
            {section==='settings'&&resource==='payouts'&&!(process.env.NEXT_PUBLIC_TEACHER_CONNECT==='true'&&readiness.features.teacher_connect)&&<Alert severity="info">Teacher payout setup is not currently enabled.</Alert>}
            {section === 'settings' && resource==='payouts' && (process.env.NEXT_PUBLIC_TEACHER_CONNECT === 'true' && readiness.features.teacher_connect && <TeacherConnectOnboarding key={user.id} userId={user.id} />)}
            {section === 'settings' && resource==='notifications' && (readiness.features.notification_preferences && <NotificationPreferences key={user.id} userId={user.id} />)}
            {section==='messages'&&resource==='private'&&!readiness.features.private_messages&&<Alert severity="info">Private messages are temporarily unavailable. Classroom conversations remain accessible from the menu.</Alert>}
            {section==='settings'&&resource==='notifications'&&!readiness.features.notification_preferences&&<Alert severity="info">Notification preferences are temporarily unavailable.</Alert>}
            {section==='settings'&&resource==='subscription'&&!(process.env.NEXT_PUBLIC_LEARNING_SUBSCRIPTIONS==='true'&&readiness.features.subscription_checkout)&&<Alert severity="info">Subscription management is not currently enabled.</Alert>}
            {readiness.checked && !readiness.features.private_messages && <Alert severity="info">Some new learning services are temporarily unavailable. Your existing classroom tools remain accessible.</Alert>}
            {section === 'overview' && resource==='activity' && <DashboardNotifications userId={user.id} role="teacher" dashboard={dashboard} onRefresh={() => loadDashboard(user.id)} />}
            {section === 'calendar' && (process.env.NEXT_PUBLIC_TRANSACTIONAL_LESSONS === 'true' && readiness.features.lessons ? <><TransactionalLessonCalendar key={user.id} role="teacher" userId={user.id} classrooms={dashboard.classrooms} paidLessonsEnabled={process.env.NEXT_PUBLIC_LEARNING_PAID_LESSONS === 'true' && Boolean(readiness.features.paid_lessons)} /><LessonCalendar readOnly role="teacher" userId={user.id} classrooms={dashboard.classrooms} /></> : <LessonCalendar role="teacher" userId={user.id} classrooms={dashboard.classrooms} />)}
            {section === 'messages' && resource==='private' && (readiness.features.private_messages && <PrivateMessageInbox key={user.id} role="teacher" userId={user.id} />)}
            {section === 'messages' && resource==='classroom' && <ClassroomMessageCenter role="teacher" userId={user.id} classrooms={dashboard.classrooms} onRefresh={() => loadDashboard(user.id)} />}
            {section==='results'&&<TeacherResults key={user.id} userId={user.id} onRefresh={()=>loadDashboard(user.id)}/>}
            {section === 'progress' && <LearningProgressPanel role="teacher" progress={dashboard.learningProgress} />}

          </Stack></DashboardNavigation>}
        </Stack>
      </PlatformShell>
    </>
  );
}
