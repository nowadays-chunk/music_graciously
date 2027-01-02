import React, { useEffect, useState } from 'react';
import {useRouter} from 'next/router';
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
  MenuItem,
} from '@mui/material';
import Link from 'next/link';
import PlatformShell from './PlatformShell';
import PerformancePlayback from './PerformancePlayback';
import AssignmentAssessment from './AssignmentAssessment';
import TeacherLessonPlanner from './TeacherLessonPlanner';
import AssignmentAttachments from './AssignmentAttachments';
import { submitAssignment, reviewAssignmentSubmission } from '../../lib/musicGraciouslyApi';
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

export function RoleListSection({ mode, user, dashboard, loading, onRefresh }) {
  const [busy, setBusy] = useState('');
  const [attempted,setAttempted]=useState({});
  const [drafts, setDrafts] = useState({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const role = user?.role;
  const isTeacher = role === 'teacher';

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
      await onRefresh();
    } catch (e) { setError(e?.response?.data?.detail || 'Action failed. Please retry.'); }
    finally { setBusy(''); }
  }
  function change(id, key, value) {
    setDrafts(old => ({...old, [id]: {...old[id], [key]:value}}));
  }
  const router=useRouter();
  const lessonFilter=typeof router.query.lesson==='string'?router.query.lesson:'';
  const items = pageContent(mode, role, dashboard).filter(item=>!lessonFilter||String(item.lesson_id)===lessonFilter);
  const isTasksPage = mode === 'tasks';
  const title = isTasksPage ? 'Tasks' : 'Assignments';
  const subtitle = isTasksPage
    ? (isTeacher ? 'Review student submissions that need your attention.' : 'Keep track of assignments you still need to submit.')
    : (isTeacher ? 'Manage the assignments published to your classrooms.' : 'View assignments from your enrolled classrooms.');

  return (
    <Stack spacing={2} sx={{width:'100%',minWidth:0}}>
      <Typography variant="h4" fontWeight={950}>{title}</Typography>
      <Typography color="text.secondary">{subtitle}</Typography>
      {lessonFilter&&<Alert severity="info" action={<Button onClick={()=>router.push('/dashboard/'+role+'?section='+mode)}>Show all</Button>}>Showing work linked to the selected lesson.</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          {user && <Button onClick={onRefresh} disabled={loading || Boolean(busy)}>Refresh</Button>}
          {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>}
          {user && !['teacher', 'student'].includes(role) && (
            <Alert severity="info">Learning workspaces are available to student and teacher accounts.</Alert>
          )}
          {isTeacher && user && <TeacherLessonPlanner key={mode} initialWorkType={mode==='tasks'?'task':'exercise'} initialLessonId={lessonFilter} teacherId={user.id} classrooms={dashboard.classrooms||[]} onRefresh={onRefresh} />}
          {(!loading || items.length>0) && (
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
                        {item.lesson_id&&<Chip size="small" label="Linked lesson"/>}
                        {item.component_key&&<Chip size="small" label={item.component_key}/>}
                      </Stack>
                      {item.description && <Typography sx={{overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>{String(item.description).replace(/<!--(?:MUSIC_EXERCISE_V2|GUITAR_EXERCISE_V1):[^>]+-->/g, '').trim()}</Typography>}
                      {((isTeacher&&!task)||(!isTeacher&&(item.attachment_count==null||Number(item.attachment_count)>0))) && <AssignmentAttachments key={item.id} assignmentId={item.id} teacher={isTeacher} />}
                      {item.rating != null && <Chip label={'Rating: '+item.rating+'/10'} size="small" sx={{alignSelf:'flex-start'}} />}
                      {!isTeacher && !item.assessment_kind && item.component_key && item.component_key !== 'general' && <Button component={Link} href={item.component_key === 'ear-training' ? '/ear-training' : '/dashboard/student?section=practice&resource='+item.component_key}>Open practice component</Button>}
                      {item.teacher_feedback && <Alert severity="info">Teacher feedback: {item.teacher_feedback}</Alert>}
                      {task && isTeacher && item.practice_seconds != null && (
                        <Typography variant="body2">
                          {Math.round(Number(item.practice_seconds) / 60)} minutes practiced
                        </Typography>
                      )}
                      {isTeacher && task && item.assessment_audio_stored && <PerformancePlayback key={item.assessment_attempt_id} assignmentId={item.assignment_id} attemptId={item.assessment_attempt_id}/>}
                      {isTeacher && task && item.assessment_result && <Alert severity="info">{(() => {try{const a=typeof item.assessment_result==='string'?JSON.parse(item.assessment_result):item.assessment_result;return 'Server assessment: '+(a.accuracy_percent??a.pitch_accuracy_percent)+'%'+(a.passed!=null?' · '+(a.passed?'Passed':'Needs practice')+' · '+a.score_out_of_10+'/10':'');}catch{return 'Assessment available';}})()}</Alert>}
                      {!isTeacher && item.assessment_kind && <AssignmentAssessment readOnly={['submitted','reviewed'].includes(item.submission_status)} assignmentId={item.id} onAttempt={()=>setAttempted(old=>({...old,[item.id]:true}))}/>}
                      {isTeacher && task && <Stack spacing={1}>
                        <TextField select label="Rating (1–10)" value={drafts[item.id]?.rating ?? item.rating ?? ''} onChange={e => change(item.id,'rating',e.target.value)}>{Array.from({length:10},(_,i)=><MenuItem key={i+1} value={i+1}>{i+1}/10</MenuItem>)}</TextField>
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
    </Stack>
  );
}

export default function RoleListPage({mode}) {
  const router = useRouter();
  const {user, loading, error, retry} = useAuthenticatedUser();
  useEffect(() => {
    if (router.isReady && ['teacher','student'].includes(user?.role)) {
      router.replace('/dashboard/'+user.role+'?section='+mode);
    }
  }, [router, router.isReady, user?.role, mode]);
  return <PlatformShell userRole={user?.role} title={mode==='tasks'?'Tasks':'Assignments'}>
    {error ? <Alert severity="error" action={<Button onClick={retry}>Retry</Button>}>{error}</Alert> :
      loading || ['teacher','student'].includes(user?.role) ? <Box sx={{display:'flex',justifyContent:'center',py:4}}><CircularProgress /></Box> :
      <Alert severity="info">Sign in with a teacher or student account to access this workspace.</Alert>}
  </PlatformShell>;
}
