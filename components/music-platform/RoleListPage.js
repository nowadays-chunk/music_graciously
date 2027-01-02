import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Stack,
  Typography,
  TextField,
} from '@mui/material';
import Link from 'next/link';
import PlatformShell from './PlatformShell';
import PerformancePlayback from './PerformancePlayback';
import AssignmentAssessment from './AssignmentAssessment';
import TeacherLessonPlanner from './TeacherLessonPlanner';
import AssignmentAttachments from './AssignmentAttachments';
import { fetchStudentDashboard, fetchTeacherDashboard, submitAssignment, reviewAssignmentSubmission } from '../../lib/musicGraciouslyApi';
import useAuthenticatedUser from '../../lib/useAuthenticatedUser.js';

function pageContent(mode, role, dashboard) {
  const assignments = dashboard?.assignments || [];
  if (mode === 'assignments') return assignments;
  if (role === 'teacher') {
    return (dashboard?.submissions || []).filter((submission) => submission.status === 'submitted');
  }
  return assignments.filter(
    (assignment) => !['submitted', 'reviewed'].includes(assignment.submission_status),
  );
}

export default function RoleListPage({ mode }) {
  const { user, loading: authLoading, error: authError, retry } = useAuthenticatedUser();
  const [dashboard, setDashboard] = useState({ assignments: [], submissions: [] });
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState('');
  const [attempted,setAttempted]=useState({});
  const [drafts, setDrafts] = useState({});
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const role = user?.role;
  const isTeacher = role === 'teacher';

  useEffect(() => {
    if (!user?.id || !['teacher', 'student'].includes(user.role)) return;
    let active = true;
    setLoading(true);
    setError('');
    const load = isTeacher ? fetchTeacherDashboard : fetchStudentDashboard;
    load(user.id)
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError?.response?.data?.detail || loadError.message || 'Unable to load this page.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, user?.role, isTeacher, refresh]);

  async function act(item) {
    if (busy) return;
    setBusy(item.id); setError(''); setNotice('');
    try {
      if (isTeacher) {
        const draft = drafts[item.id] || {};
        await reviewAssignmentSubmission(item.assignment_id, item.id, {teacher_id:user.id, rating:Number(draft.rating ?? item.rating), teacher_feedback:draft.feedback || '', status:'reviewed'});
      } else {
        await submitAssignment(item.id, {student_id:user.id, practice_seconds:Math.max(0, Math.round(Number(drafts[item.id]?.minutes || 0)*60))});
      }
      setNotice(isTeacher ? 'Review saved.' : 'Assignment submitted.');
      setRefresh(n => n+1);
    } catch (e) { setError(e?.response?.data?.detail || 'Action failed. Please retry.'); }
    finally { setBusy(''); }
  }
  function change(id, key, value) {
    setDrafts(old => ({...old, [id]: {...old[id], [key]:value}}));
  }
  const items = pageContent(mode, role, dashboard);
  const isTasksPage = mode === 'tasks';
  const title = isTasksPage ? 'Tasks' : 'Assignments';
  const subtitle = isTasksPage
    ? (isTeacher ? 'Review student submissions that need your attention.' : 'Keep track of assignments you still need to submit.')
    : (isTeacher ? 'Manage the assignments published to your classrooms.' : 'View assignments from your enrolled classrooms.');

  return (
    <>
      <Head><title>{title} | Music Graciously</title></Head>
      <PlatformShell userRole={role} title={title} subtitle={subtitle}>
        <Stack spacing={2}>
          {authLoading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
          {authError && <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{authError}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          {user && <Button onClick={() => setRefresh(n => n+1)} disabled={loading || Boolean(busy)}>Refresh</Button>}
          {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
          {user && !['teacher', 'student'].includes(role) && (
            <Alert severity="info">Learning workspaces are available to student and teacher accounts.</Alert>
          )}
          {isTeacher && mode==='assignments' && user && <TeacherLessonPlanner teacherId={user.id} classrooms={dashboard.classrooms||[]} onRefresh={()=>setRefresh(n=>n+1)} />}
          {!loading && (
            items.length ? items.map((item) => {
              const task = isTasksPage;
              const name = task && isTeacher
                ? `${item.student_name || 'Student'} · ${item.assignment_title || 'Assignment'}`
                : item.title || item.assignment_title || 'Assignment';
              const status = task && isTeacher ? item.status : (item.submission_status || item.status || 'published');
              return (
                <Card key={item.id} sx={{ border: '3px solid var(--brutal-ink, #111)', bgcolor: 'white' }}>
                  <CardContent>
                    <Stack spacing={1}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1} sx={{ minWidth: 0 }}>
                        <Typography variant="h6" sx={{ fontWeight: 900, overflowWrap: 'anywhere', minWidth: 0 }}>{name}</Typography>
                        <Chip label={status} size="small" />
                      </Stack>
                      <Typography variant="body2">
                        {item.classroom_name || 'Classroom'}
                        {item.due_at ? ` · Due ${new Date(item.due_at).toLocaleDateString()}` : ''}
                      </Typography>
                      <Stack direction="row" flexWrap="wrap" gap={1}>
                        <Chip size="small" label={item.work_type||'assignment'}/>
                        <Chip size="small" label={item.difficulty||'intermediate'}/>
                        {item.estimated_minutes!=null&&<Chip size="small" label={item.estimated_minutes+' min'}/>}
                        {item.component_key&&<Chip size="small" label={item.component_key}/>}
                      </Stack>
                      {item.description && <Typography sx={{overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>{String(item.description).replace(/<!--(?:MUSIC_EXERCISE_V2|GUITAR_EXERCISE_V1):[^>]+-->/g, '').trim()}</Typography>}
                      {(!isTeacher || !task) && <AssignmentAttachments key={item.id} assignmentId={item.id} teacher={isTeacher} />}
                      {item.rating != null && <Chip label={'Rating: '+item.rating+'/10'} size="small" sx={{alignSelf:'flex-start'}} />}
                      {!isTeacher && item.component_key && item.component_key !== 'general' && <Button component={Link} href={item.component_key === 'ear-training' ? '/ear-training' : '/dashboard/student?section=practice#'+item.component_key}>Open practice component</Button>}
                      {item.teacher_feedback && <Alert severity="info">Teacher feedback: {item.teacher_feedback}</Alert>}
                      {task && isTeacher && item.practice_seconds != null && (
                        <Typography variant="body2">
                          {Math.round(Number(item.practice_seconds) / 60)} minutes practiced
                        </Typography>
                      )}
                      {isTeacher && task && item.assessment_audio_stored && <PerformancePlayback key={item.assessment_attempt_id} assignmentId={item.assignment_id} attemptId={item.assessment_attempt_id}/>}
                      {isTeacher && task && item.assessment_result && <Alert severity="info">{(() => {try{const a=typeof item.assessment_result==='string'?JSON.parse(item.assessment_result):item.assessment_result;return 'Server assessment: '+(a.accuracy_percent??a.pitch_accuracy_percent)+'%';}catch{return 'Assessment available';}})()}</Alert>}
                      {!isTeacher && item.assessment_kind && <AssignmentAssessment readOnly={['submitted','reviewed'].includes(item.submission_status)} assignmentId={item.id} onAttempt={()=>setAttempted(old=>({...old,[item.id]:true}))}/>}
                      {isTeacher && task && <Stack spacing={1}>
                        <TextField label="Rating (1–10)" type="number" inputProps={{min:1,max:10,step:1}} value={drafts[item.id]?.rating ?? item.rating ?? ''} onChange={e => change(item.id,'rating',e.target.value)} />
                        <TextField label="Feedback" multiline value={drafts[item.id]?.feedback || ''} onChange={e => change(item.id,'feedback',e.target.value)} />
                        <Button variant="contained" disabled={Boolean(busy) || !Number.isInteger(Number(drafts[item.id]?.rating ?? item.rating)) || Number(drafts[item.id]?.rating ?? item.rating)<1 || Number(drafts[item.id]?.rating ?? item.rating)>10} onClick={() => act(item)}>Save review</Button>
                      </Stack>}
                      {!isTeacher && !['submitted','reviewed'].includes(item.submission_status) && <Stack spacing={1}>
                        <TextField label="Practice minutes" type="number" inputProps={{min:0,max:1440}} value={drafts[item.id]?.minutes ?? ''} onChange={e => change(item.id,'minutes',e.target.value)} />
                        <Button variant="contained" disabled={Boolean(busy)||Boolean(item.assessment_kind&&!attempted[item.id])} onClick={() => act(item)}>Submit assignment</Button>
                      </Stack>}
                    </Stack>
                  </CardContent>
                </Card>
              );
            }) : <Alert severity="info">{isTasksPage ? 'You have no outstanding tasks.' : 'No assignments yet.'}</Alert>
          )}
          {!authLoading && !user && !error && ['teacher', 'student'].includes(role) && (
            <Alert severity="info">Loading your {title.toLowerCase()}...</Alert>
          )}
          {dashboard && (
            <Button component={Link} href={isTeacher ? '/dashboard/teacher' : '/dashboard/student'} sx={{ alignSelf: 'flex-start', fontWeight: 900 }}>
              Back to dashboard
            </Button>
          )}
        </Stack>
      </PlatformShell>
    </>
  );
}
