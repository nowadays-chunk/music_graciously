import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  createAssignment,
  createClassroom,
  releaseClassroom,
  fetchAvailableClassrooms,
  enrollInClassroom,
  createClassroomMessage,
  createClassroomThread,
  createMusicGeneration,
  createPracticeSession,
  createTranscriptionFromUrl,
  fetchMusicGenerationJob,
  fetchTranscriptionJob,
  reviewAssignmentSubmission,
  submitAssignment,
} from '../../lib/musicGraciouslyApi';


function getExerciseAssessment(submission) {
  try {
    const metrics = typeof submission.practice_metrics === 'string' ? JSON.parse(submission.practice_metrics) : submission.practice_metrics;
    return metrics?.exercise_assessment || null;
  } catch { return null; }
}

function getExerciseInstrument(submission) {
  try {
    const metrics = typeof submission.practice_metrics === 'string' ? JSON.parse(submission.practice_metrics) : submission.practice_metrics;
    const names = { guitar: 'Guitar', piano: 'Piano', violin: 'Violin', bass: 'Bass', trumpet: 'Trumpet', saxophone: 'Saxophone', ukulele: 'Ukulele', 'double-bass': 'Double Bass' };
    return names[metrics?.instrument] || '';
  } catch { return ''; }
}

function cleanAssignmentDescription(description) {
  return String(description || '').replace(/\n?\n?<!--(?:MUSIC_EXERCISE_V2|GUITAR_EXERCISE_V1):[^>]+-->/, '').trim();
}

function messageForError(error) {
  return error?.response?.data?.detail || error.message || 'The request could not be completed.';
}

function isTranscriptionDone(status) {
  return status === 'completed' || status === 'failed';
}

function isGenerationDone(status) {
  return status === 'finished' || status === 'failed';
}

function JobList({ title, jobs, kind }) {
  return (
    <Card sx={{ border: '3px solid var(--brutal-ink, #111)', bgcolor: 'white', height: '100%' }}>
      <CardContent>
        <Stack spacing={1.5}>
          <Typography variant="h5" sx={{ fontWeight: 950 }}>{title}</Typography>
          {jobs.length === 0 && <Typography>No jobs yet.</Typography>}
          {jobs.map((job) => (
            <Stack key={job.id} spacing={0.75} sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
              <Stack direction="row" justifyContent="space-between" spacing={1}>
                <Typography sx={{ fontWeight: 850, overflowWrap: 'anywhere' }}>
                  {kind === 'music' ? `Music project ${job.project_id || ''}` : `${job.source_type || 'Audio'} transcription`}
                </Typography>
                <Chip size="small" label={job.status || 'queued'} />
              </Stack>
              <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, Number(job.progress || 0)))} />
              <Typography variant="caption">{job.id}</Typography>
              {(job.error_message || (job.status === 'failed' && job.message)) && (
                <Alert severity="error">{job.error_message || job.message}</Alert>
              )}
              {kind === 'music' && job.result?.urls?.audio_mp3 && (
                <audio controls src={job.result.urls.audio_mp3} style={{ width: '100%' }} />
              )}
            </Stack>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

function FieldCard({ title, children }) {
  return (
    <Card sx={{ border: '3px solid var(--brutal-ink, #111)', boxShadow: { xs: '2px 2px 0 var(--brutal-ink, #111)', sm: '4px 4px 0 var(--brutal-ink, #111)' }, bgcolor: 'white', height: '100%', minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack spacing={2} sx={{ minWidth: 0, '& .MuiFormControl-root': { width: '100%', minWidth: 0 }, '& .MuiButton-root': { width: { xs: '100%', sm: 'fit-content' }, minHeight: 44 }, '& audio': { maxWidth: '100%' } }}>
          <Typography variant="h5" sx={{ fontWeight: 950 }}>{title}</Typography>
          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function DashboardWorkspace({ role, dashboard, userId, onRefresh }) {
  const isTeacher = role === 'teacher';
  const [classrooms, setClassrooms] = useState(dashboard.classrooms || []);
  const [availableClassrooms, setAvailableClassrooms] = useState([]);
  const [enrollingClassroomId, setEnrollingClassroomId] = useState('');
  const assignments = dashboard.assignments || [];
  const submissions = dashboard.submissions || [];
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [musicJobs, setMusicJobs] = useState(dashboard.generationJobs || []);
  const [transcriptions, setTranscriptions] = useState(dashboard.transcriptions || []);
  const [classroomName, setClassroomName] = useState('');
  const [classroomInstrument, setClassroomInstrument] = useState('');
  const [assignmentForm, setAssignmentForm] = useState({ classroom_id: '', title: '', description: '', due_at: '' });
  const [practiceForm, setPracticeForm] = useState({ assignment_id: '', duration_minutes: 15, tempo_bpm: '', focus: '', notes: '' });
  const [announcementForm, setAnnouncementForm] = useState({ classroom_id: '', title: '', body: '' });
  const [transcriptionUrl, setTranscriptionUrl] = useState('');
  const [musicPrompt, setMusicPrompt] = useState('');
  const [musicGenre, setMusicGenre] = useState('');
  const [musicDuration, setMusicDuration] = useState(30);
  const [submissionDrafts, setSubmissionDrafts] = useState({});

  useEffect(() => {
    setClassrooms(dashboard.classrooms || []);
  }, [dashboard.classrooms]);

  useEffect(() => {
    if (isTeacher) return undefined;
    let cancelled = false;
    fetchAvailableClassrooms()
      .then((items) => {
        if (!cancelled) {
          const enrolledIds = new Set((dashboard.classrooms || []).map((item) => String(item.id)));
          setAvailableClassrooms(items.filter((item) => !enrolledIds.has(String(item.id))));
        }
      })
      .catch((loadError) => { if (!cancelled) setError(messageForError(loadError)); });
    return () => { cancelled = true; };
  }, [isTeacher, userId, dashboard.classrooms]);

  useEffect(() => {
    setMusicJobs(dashboard.generationJobs || []);
    setTranscriptions(dashboard.transcriptions || []);
  }, [dashboard]);

  useEffect(() => {
    const activeTranscriptions = transcriptions.filter((job) => !isTranscriptionDone(job.status));
    const activeMusicJobs = musicJobs.filter((job) => !isGenerationDone(job.status));
    if (!activeTranscriptions.length && !activeMusicJobs.length) return undefined;

    const timer = setInterval(async () => {
      try {
        const [nextTranscriptions, nextMusicJobs] = await Promise.all([
          Promise.all(activeTranscriptions.map((job) => fetchTranscriptionJob(job.id))),
          Promise.all(activeMusicJobs.map((job) => fetchMusicGenerationJob(job.id))),
        ]);
        setTranscriptions((current) => current.map((job) => nextTranscriptions.find((next) => next.id === job.id) || job));
        setMusicJobs((current) => current.map((job) => nextMusicJobs.find((next) => next.id === job.id) || job));
      } catch (pollError) {
        setError(messageForError(pollError));
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [musicJobs, transcriptions]);

  async function runAction(action, successMessage) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(successMessage);
      if (onRefresh) await onRefresh();
    } catch (actionError) {
      setError(messageForError(actionError));
    } finally {
      setBusy(false);
    }
  }

  function updateAssignment(event) {
    const { name, value } = event.target;
    setAssignmentForm((current) => ({ ...current, [name]: value }));
  }

  function updatePractice(event) {
    const { name, value } = event.target;
    setPracticeForm((current) => ({ ...current, [name]: value }));
  }

  async function createAssignmentFromDashboard() {
    await createAssignment({
      ...assignmentForm,
      teacher_id: userId,
      due_at: assignmentForm.due_at ? new Date(assignmentForm.due_at).toISOString() : null,
      status: 'published',
    });
    setAssignmentForm({ classroom_id: '', title: '', description: '', due_at: '' });
  }

  async function createPracticeLog() {
    await createPracticeSession({
      student_id: userId,
      assignment_id: practiceForm.assignment_id || null,
      duration_seconds: Number(practiceForm.duration_minutes) * 60,
      tempo_bpm: practiceForm.tempo_bpm ? Number(practiceForm.tempo_bpm) : null,
      focus: practiceForm.focus,
      notes: practiceForm.notes,
    });
    setPracticeForm({ assignment_id: '', duration_minutes: 15, tempo_bpm: '', focus: '', notes: '' });
  }

  async function postAnnouncement() {
    const result = await createClassroomThread({
      classroom_id: announcementForm.classroom_id,
      title: announcementForm.title,
      thread_type: 'classroom',
    });
    await createClassroomMessage({
      thread_id: result.thread.id,
      sender_id: userId,
      body: announcementForm.body,
    });
    setAnnouncementForm({ classroom_id: '', title: '', body: '' });
  }

  async function startTranscription() {
    const job = await createTranscriptionFromUrl({
      url: transcriptionUrl,
      user_id: userId,
      selected_stems: ['vocals', 'drums', 'bass', 'other'],
      target_stem: 'vocals',
    });
    setTranscriptions((current) => [job, ...current.filter((item) => item.id !== job.id)]);
    setTranscriptionUrl('');
  }

  async function startMusicGeneration() {
    const result = await createMusicGeneration({
      user_id: userId,
      prompt: {
        text_prompt: musicPrompt,
        genre: musicGenre || null,
        duration_seconds: Number(musicDuration),
      },
    });
    const job = {
      id: result.jobId,
      project_id: result.projectId,
      status: result.status || 'queued',
      progress: 0,
    };
    setMusicJobs((current) => [job, ...current.filter((item) => item.id !== job.id)]);
    setMusicPrompt('');
  }

  async function submitWork(assignment) {
    await submitAssignment(assignment.id, {
      student_id: userId,
      practice_seconds: Number(practiceForm.duration_minutes) * 60,
    });
  }

  async function reviewWork(submission) {
    const draft = submissionDrafts[submission.id] || {};
    await reviewAssignmentSubmission(submission.assignment_id, submission.id, {
      teacher_id: userId,
      grade: draft.grade === '' || draft.grade == null ? null : Number(draft.grade),
      teacher_feedback: draft.feedback || '',
      status: 'reviewed',
    });
  }

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}

      <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ minWidth: 0 }}>
        {isTeacher && (
          <>
            <Grid item xs={12} md={6}>
              <FieldCard title="Step 1 · Create a classroom">
                <TextField label="Classroom name" value={classroomName} onChange={(event) => setClassroomName(event.target.value)} required />
                <TextField label="Instrument" value={classroomInstrument} onChange={(event) => setClassroomInstrument(event.target.value)} />
                <Button
                  variant="contained"
                  disabled={busy || !classroomName.trim()}
                  onClick={() => runAction(async () => {
                    const result = await createClassroom({ teacher_id: userId, name: classroomName, instrument: classroomInstrument });
                    const created = result.classroom;
                    if (created) setClassrooms((current) => [created, ...current.filter((item) => item.id !== created.id)]);
                    setClassroomName('');
                    setClassroomInstrument('');
                    if (onRefresh) await onRefresh();
                  }, 'Classroom created and saved.')}
                  sx={{ fontWeight: 900 }}
                >
                  Create classroom
                </Button>
              </FieldCard>
            </Grid>
            <Grid item xs={12}>
              <FieldCard title="Your classrooms">
                {classrooms.length === 0 && <Typography>No classrooms yet.</Typography>}
                {classrooms.map((classroom) => (
                  <Stack key={classroom.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
                    <Stack spacing={0.25}>
                      <Typography sx={{ fontWeight: 900 }}>{classroom.name}</Typography>
                      <Typography variant="caption">{classroom.instrument || 'All instruments'} · {classroom.status || 'unpublished'}</Typography>
                    </Stack>
                    {classroom.status !== 'active' ? (
                      <Button variant="contained" disabled={busy} onClick={() => runAction(async () => {
                        const result = await releaseClassroom(classroom.id);
                        const released = result.classroom;
                        if (released) setClassrooms((current) => current.map((item) => item.id === released.id ? released : item));
                        if (onRefresh) await onRefresh();
                      }, 'Classroom released. Students can now discover and join it.')}>Release to students</Button>
                    ) : <Chip size="small" color="success" label="Visible to students" />}
                  </Stack>
                ))}
              </FieldCard>
            </Grid>
            <Grid item xs={12} md={6}>
              <FieldCard title="Step 2 · Create and publish an assignment">
                {classrooms.length === 0 && <Alert severity="info">First create a classroom in Step 1. Once it appears here, you can create and assign work to that class.</Alert>}
                <TextField select label="Classroom" name="classroom_id" value={assignmentForm.classroom_id} onChange={updateAssignment} required disabled={classrooms.length === 0}>
                  <MenuItem value="">Select a classroom</MenuItem>
                  {classrooms.map((classroom) => <MenuItem key={classroom.id} value={classroom.id}>{classroom.name}</MenuItem>)}
                </TextField>
                <TextField label="Assignment title" name="title" value={assignmentForm.title} onChange={updateAssignment} required />
                <TextField label="Instructions" name="description" value={assignmentForm.description} onChange={updateAssignment} multiline minRows={2} />
                <TextField label="Due date" name="due_at" type="datetime-local" value={assignmentForm.due_at} onChange={updateAssignment} InputLabelProps={{ shrink: true }} />
                <Button
                  variant="contained"
                  disabled={busy || !classrooms.length || !assignmentForm.classroom_id || !assignmentForm.title.trim()}
                  onClick={() => runAction(createAssignmentFromDashboard, 'Assignment published.')}
                  sx={{ fontWeight: 900 }}
                >
                  Publish assignment
                </Button>
              </FieldCard>
            </Grid>
            <Grid item xs={12}>
              <FieldCard title="Classroom announcement">
                <TextField select label="Classroom" value={announcementForm.classroom_id} onChange={(event) => setAnnouncementForm((current) => ({ ...current, classroom_id: event.target.value }))}>
                  <MenuItem value="">Select a classroom</MenuItem>
                  {classrooms.map((classroom) => <MenuItem key={classroom.id} value={classroom.id}>{classroom.name}</MenuItem>)}
                </TextField>
                <TextField label="Announcement title" value={announcementForm.title} onChange={(event) => setAnnouncementForm((current) => ({ ...current, title: event.target.value }))} />
                <TextField label="Message" value={announcementForm.body} onChange={(event) => setAnnouncementForm((current) => ({ ...current, body: event.target.value }))} multiline minRows={3} />
                <Button
                  variant="contained"
                  disabled={busy || !announcementForm.classroom_id || !announcementForm.title.trim() || !announcementForm.body.trim()}
                  onClick={() => runAction(postAnnouncement, 'Announcement posted.')}
                  sx={{ fontWeight: 900 }}
                >
                  Post announcement
                </Button>
              </FieldCard>
            </Grid>
          </>
        )}

        {!isTeacher && (
          <>
            <Grid item xs={12}>
              <FieldCard title="My classrooms">
                {(dashboard.classrooms || []).length === 0 && <Typography>You have not joined a classroom yet.</Typography>}
                {(dashboard.classrooms || []).map((classroom) => (
                  <Stack key={classroom.id} spacing={0.25} sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
                    <Typography sx={{ fontWeight: 900 }}>{classroom.name}</Typography>
                    <Typography variant="caption">{classroom.instrument || 'All instruments'} · {classroom.status}</Typography>
                  </Stack>
                ))}
              </FieldCard>
              <FieldCard title="Released classrooms">
                <Typography variant="body2">Join a classroom released by a teacher. Newly released classes are loaded from the API without refreshing the page.</Typography>
                {availableClassrooms.length === 0 && <Typography>No new released classrooms available right now.</Typography>}
                {availableClassrooms.map((classroom) => (
                  <Stack key={classroom.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
                    <Stack spacing={0.25}>
                      <Typography sx={{ fontWeight: 900 }}>{classroom.name}</Typography>
                      <Typography variant="caption">{classroom.instrument || 'All instruments'}</Typography>
                    </Stack>
                    <Button variant="contained" disabled={busy || enrollingClassroomId === classroom.id} onClick={() => runAction(async () => {
                      setEnrollingClassroomId(classroom.id);
                      try {
                        await enrollInClassroom(classroom.id, userId);
                        setAvailableClassrooms((current) => current.filter((item) => item.id !== classroom.id));
                        if (onRefresh) await onRefresh();
                      } finally {
                        setEnrollingClassroomId('');
                      }
                    }, 'You joined the classroom. It is now available on your dashboard.')}>Join classroom</Button>
                  </Stack>
                ))}
              </FieldCard>
            </Grid>
            <Grid item xs={12} md={7}>
              <FieldCard title="Log a practice session">
                <TextField select label="Assignment (optional)" name="assignment_id" value={practiceForm.assignment_id} onChange={updatePractice}>
                  <MenuItem value="">Independent practice</MenuItem>
                  {assignments.map((assignment) => <MenuItem key={assignment.id} value={assignment.id}>{assignment.title}</MenuItem>)}
                </TextField>
                <TextField label="Duration (minutes)" name="duration_minutes" type="number" inputProps={{ min: 1 }} value={practiceForm.duration_minutes} onChange={updatePractice} />
                <TextField label="Tempo (BPM, optional)" name="tempo_bpm" type="number" inputProps={{ min: 1, max: 400 }} value={practiceForm.tempo_bpm} onChange={updatePractice} />
                <TextField label="Focus" name="focus" value={practiceForm.focus} onChange={updatePractice} placeholder="Scales, rhythm, sight reading..." />
                <TextField label="Notes" name="notes" value={practiceForm.notes} onChange={updatePractice} multiline minRows={2} />
                <Button variant="contained" disabled={busy} onClick={() => runAction(createPracticeLog, 'Practice session logged.')} sx={{ fontWeight: 900 }}>
                  Save practice session
                </Button>
              </FieldCard>
            </Grid>
            <Grid item xs={12} md={5}>
              <FieldCard title="Recent practice">
                {(dashboard.practiceSessions || []).length === 0 && <Typography>No practice sessions logged yet.</Typography>}
                {(dashboard.practiceSessions || []).map((session) => (
                  <Stack key={session.id} spacing={0.5} sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
                    <Typography sx={{ fontWeight: 850 }}>{Math.round(Number(session.duration_seconds || 0) / 60)} min · {session.focus || 'Practice'}</Typography>
                    <Typography variant="body2">{session.notes || 'No notes added'}</Typography>
                    <Typography variant="caption">{new Date(session.started_at).toLocaleString()}</Typography>
                  </Stack>
                ))}
              </FieldCard>
            </Grid>
          </>
        )}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <FieldCard title="AI music generation">
            <TextField label="Describe the music" value={musicPrompt} onChange={(event) => setMusicPrompt(event.target.value)} multiline minRows={2} required />
            <TextField label="Genre (optional)" value={musicGenre} onChange={(event) => setMusicGenre(event.target.value)} />
            <TextField label="Duration (seconds)" type="number" inputProps={{ min: 5, max: 300 }} value={musicDuration} onChange={(event) => setMusicDuration(event.target.value)} />
            <Button variant="contained" disabled={busy || !musicPrompt.trim()} onClick={() => runAction(startMusicGeneration, 'Music generation queued.')} sx={{ fontWeight: 900 }}>
              Generate music
            </Button>
          </FieldCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <FieldCard title="AI transcription from URL">
            <TextField label="Audio or YouTube URL" type="url" value={transcriptionUrl} onChange={(event) => setTranscriptionUrl(event.target.value)} required />
            <Typography variant="body2">The transcription worker will create downloadable score outputs when processing finishes.</Typography>
            <Button variant="contained" disabled={busy || !transcriptionUrl.trim()} onClick={() => runAction(startTranscription, 'Transcription queued.')} sx={{ fontWeight: 900 }}>
              Queue transcription
            </Button>
          </FieldCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <JobList title="Transcription jobs" jobs={transcriptions} kind="transcription" />
        </Grid>
        <Grid item xs={12} md={6}>
          <JobList title="Music generation jobs" jobs={musicJobs} kind="music" />
        </Grid>
      </Grid>

      {isTeacher ? (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <FieldCard title="Assignments">
              {assignments.length === 0 && <Typography>No assignments yet. Publish one above.</Typography>}
              {assignments.map((assignment) => (
                <Stack key={assignment.id} spacing={0.5} sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
                  <Typography sx={{ fontWeight: 900 }}>{assignment.title}</Typography>
                  <Typography variant="body2">{assignment.classroom_name} · {assignment.status} · {assignment.pending_submissions || 0} awaiting review</Typography>
                  {assignment.due_at && <Typography variant="caption">Due {new Date(assignment.due_at).toLocaleString()}</Typography>}
                </Stack>
              ))}
            </FieldCard>
          </Grid>
          <Grid item xs={12} md={6}>
            <FieldCard title="Submission review">
              {submissions.length === 0 && <Typography>No submissions to review.</Typography>}
              {submissions.map((submission) => (
                <Stack key={submission.id} spacing={1} sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
                  <Typography sx={{ fontWeight: 900 }}>{submission.student_name || 'Student'} · {submission.assignment_title}</Typography>
                  <Typography variant="body2">{submission.classroom_name} · {Math.round(Number(submission.practice_seconds || 0) / 60)} min practiced · {submission.status}</Typography>
                  {getExerciseAssessment(submission) && (
                    <Card variant="outlined" sx={{ bgcolor: "#fafafa" }}>
                      <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
                        <Typography fontWeight={900} variant="subtitle2">Latest instrument exercise assessment</Typography>
                        {getExerciseInstrument(submission) && <Chip size="small" label={getExerciseInstrument(submission)} sx={{ alignSelf: "flex-start", mb: 1 }} />}
                        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ my: 1 }}>
                          <Chip size="small" label={'Note match: ' + getExerciseAssessment(submission).pitch_accuracy_percent + '%'} />
                          <Chip size="small" label={'Matched: ' + getExerciseAssessment(submission).matched_note_count + '/' + getExerciseAssessment(submission).expected_note_count} />
                          <Chip size="small" label={getExerciseAssessment(submission).timing_consistency_ms == null ? 'Timing unavailable' : 'Timing variation: ' + getExerciseAssessment(submission).timing_consistency_ms + ' ms'} />
                        </Stack>
                        {(getExerciseAssessment(submission).note_results || []).map((item) => (
                          <Typography key={item.index} variant="caption" display="block">
                            {item.index}. {item.expected_note} → {item.detected_note || 'Not detected'} · {item.matched ? 'Match' : 'Review'}
                          </Typography>
                        ))}
                        {(getExerciseAssessment(submission).recommendations || []).map((item, index) => <Typography key={index} variant="caption" color="text.secondary" display="block">{item}</Typography>)}
                      </CardContent>
                    </Card>
                  )}
                  <TextField
                    label="Grade"
                    type="number"
                    inputProps={{ min: 0 }}
                    value={submissionDrafts[submission.id]?.grade ?? submission.grade ?? ''}
                    onChange={(event) => setSubmissionDrafts((current) => ({
                      ...current,
                      [submission.id]: { ...current[submission.id], grade: event.target.value },
                    }))}
                  />
                  <TextField
                    label="Feedback"
                    value={submissionDrafts[submission.id]?.feedback ?? submission.teacher_feedback ?? ''}
                    onChange={(event) => setSubmissionDrafts((current) => ({
                      ...current,
                      [submission.id]: { ...current[submission.id], feedback: event.target.value },
                    }))}
                    multiline
                  />
                  <Button
                    variant="outlined"
                    disabled={busy || submission.status === 'reviewed'}
                    onClick={() => runAction(() => reviewWork(submission), 'Submission reviewed.')}
                  >
                    Save review
                  </Button>
                </Stack>
              ))}
            </FieldCard>
          </Grid>
        </Grid>
      ) : (
        <FieldCard title="Assignments">
          {assignments.length === 0 && <Typography>No published assignments yet.</Typography>}
          {assignments.map((assignment) => (
            <Stack key={assignment.id} spacing={0.75} sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
              <Typography sx={{ fontWeight: 900 }}>{assignment.title}</Typography>
              <Typography variant="body2">{assignment.classroom_name} · {assignment.due_at ? `Due ${new Date(assignment.due_at).toLocaleDateString()}` : 'No due date'}</Typography>
              {cleanAssignmentDescription(assignment.description) && <Typography variant="body2">{cleanAssignmentDescription(assignment.description)}</Typography>}
              {assignment.teacher_feedback && <Alert severity="info">Teacher feedback: {assignment.teacher_feedback}</Alert>}
              <Button
                variant="outlined"
                disabled={busy || assignment.submission_status === 'submitted' || assignment.submission_status === 'reviewed'}
                onClick={() => runAction(() => submitWork(assignment), 'Assignment submitted.')}
                sx={{ alignSelf: 'flex-start' }}
              >
                {assignment.submission_status || 'Mark submitted'}
              </Button>
            </Stack>
          ))}
        </FieldCard>
      )}

      <FieldCard title="Classroom messages">
        {(dashboard.messages || []).length === 0 && <Typography>No classroom messages yet.</Typography>}
        {(dashboard.messages || []).map((message) => (
          <Stack key={message.id} spacing={0.5} sx={{ borderTop: '1px solid #ddd', pt: 1 }}>
            <Typography sx={{ fontWeight: 900 }}>{message.classroom_name} · {message.thread_title}</Typography>
            <Typography>{message.body}</Typography>
            <Typography variant="caption">{new Date(message.created_at).toLocaleString()}</Typography>
          </Stack>
        ))}
      </FieldCard>
    </Stack>
  );
}
