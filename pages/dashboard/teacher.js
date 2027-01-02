import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import {RoleListSection} from '../../components/music-platform/RoleListPage';
import TeacherResults from '../../components/music-platform/TeacherResults';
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
  const sections = [["overview","Overview"],["classrooms","Classrooms"],["assignments","Assignments"],["tasks","Tasks"],["results","Results"],["calendar","Lessons"],["messages","Messages"],["progress","Progress"],["tools","Music tools"],["settings","Settings"]];
  const section = sections.some(([id]) => id === router.query.section) ? router.query.section : 'overview';
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser('teacher');
  const readiness = useLearningReadiness(user?.id);
  const {dashboard,dashboardLoading,dashboardError,ready,membershipReady,loadDashboard,onClassroomSaved}=useDashboardData(user,'teacher');

  return (
    <>
      <Head><title>Teacher Dashboard | Music Graciously</title></Head>
      <PlatformShell userRole="teacher" title="Teacher Dashboard" subtitle="Track classrooms and assignments, practice time, AI transcription feedback, class messages, and progress.">
        <Stack spacing={3}>
          {authLoading && !user && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
          {authError && <Alert severity="warning" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {dashboardError && <Alert severity="warning" action={<Button onClick={loadDashboard}>Retry data</Button>}>{dashboardError} Saved records are not deleted by a failed request.</Alert>}
          {dashboardLoading && !ready && <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress size={22} /></Box>}
          {user && <Stack spacing={4} sx={{ width: '100%', minWidth: 0, mx: 'auto', '& > *': { minWidth: 0, maxWidth: '100%' } }}>
            <Box component="nav" aria-label="Dashboard sections" sx={{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:1,width:'100%'}}>{sections.map(([id,label])=><Button key={id} component={Link} href={'/dashboard/teacher?section='+id} variant={section===id?'contained':'outlined'} aria-current={section===id?'page':undefined} sx={{minHeight:44,flex:{xs:'1 1 125px',sm:'0 0 auto'}}}>{label}</Button>)}</Box>
            {!membershipReady && !dashboardLoading && <Alert severity="error" action={<Button onClick={loadDashboard}>Retry</Button>}>Saved classrooms could not be verified. Do not recreate them; retry the connection.</Alert>}
            {['assignments','tasks'].includes(section) && <RoleListSection key={user.id+':'+section} mode={section} user={user} dashboard={dashboard} loading={dashboardLoading} onRefresh={()=>loadDashboard(user.id)} />}
            {section==='overview' && membershipReady && <DashboardGrid role="teacher" counts={dashboard.counts} classrooms={dashboard.classrooms} analytics={dashboard.analytics} />}
{['classrooms','tools'].includes(section) && <DashboardWorkspace section={section} role="teacher" dashboard={dashboard} userId={user.id} onClassroomSaved={onClassroomSaved} onRefresh={() => loadDashboard(user.id)} />}
            {section === 'settings' && (process.env.NEXT_PUBLIC_LEARNING_SUBSCRIPTIONS === 'true' && readiness.features.subscription_checkout && <LearningSubscription key={user.id} />)}
            {section === 'settings' && (process.env.NEXT_PUBLIC_TEACHER_CONNECT === 'true' && readiness.features.teacher_connect && <TeacherConnectOnboarding key={user.id} userId={user.id} />)}
            {section === 'settings' && (readiness.features.notification_preferences && <NotificationPreferences key={user.id} userId={user.id} />)}
            {readiness.checked && !readiness.features.private_messages && <Alert severity="info">Some new learning services are temporarily unavailable. Your existing classroom tools remain accessible.</Alert>}
            {section === 'overview' && <DashboardNotifications userId={user.id} role="teacher" dashboard={dashboard} onRefresh={() => loadDashboard(user.id)} />}
            {section === 'calendar' && (process.env.NEXT_PUBLIC_TRANSACTIONAL_LESSONS === 'true' && readiness.features.lessons ? <><TransactionalLessonCalendar key={user.id} role="teacher" userId={user.id} classrooms={dashboard.classrooms} paidLessonsEnabled={process.env.NEXT_PUBLIC_LEARNING_PAID_LESSONS === 'true' && Boolean(readiness.features.paid_lessons)} /><LessonCalendar readOnly role="teacher" userId={user.id} classrooms={dashboard.classrooms} /></> : <LessonCalendar role="teacher" userId={user.id} classrooms={dashboard.classrooms} />)}
            {section === 'messages' && (readiness.features.private_messages && <PrivateMessageInbox key={user.id} role="teacher" userId={user.id} />)}
            {section === 'messages' && <ClassroomMessageCenter role="teacher" userId={user.id} classrooms={dashboard.classrooms} onRefresh={() => loadDashboard(user.id)} />}
            {section==='results'&&<TeacherResults key={user.id} userId={user.id} onRefresh={()=>loadDashboard(user.id)}/>}
            {section === 'progress' && <LearningProgressPanel role="teacher" progress={dashboard.learningProgress} />}

          </Stack>}
        </Stack>
      </PlatformShell>
    </>
  );
}
