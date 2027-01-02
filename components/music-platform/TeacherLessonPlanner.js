import React, { useMemo, useState } from 'react';
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { createAssignment } from '../../lib/musicGraciouslyApi';

export default function TeacherLessonPlanner({ teacherId, classrooms = [] }) {
  const available = useMemo(() => classrooms.filter((item) => item.status === 'active'), [classrooms]);
  const [classroomId, setClassroomId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [maxGrade, setMaxGrade] = useState(20);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (!teacherId || !classroomId || !title.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await createAssignment({
        teacher_id: teacherId,
        classroom_id: classroomId,
        title: title.trim(),
        description: description.trim(),
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
        max_grade: Number(maxGrade),
        status: 'published',
      });
      setFeedback({ type: 'success', text: 'Assignment published to the selected classroom.' });
      setTitle('');
      setDescription('');
      setDueAt('');
      setMaxGrade(20);
    } catch (error) {
      setFeedback({ type: 'error', text: error?.response?.data?.detail || error.message || 'Could not publish this assignment.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card sx={{ border: '2px solid #252525', borderRadius: 3, boxShadow: '0 8px 24px rgba(20,20,20,.06)' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={2} component="form" onSubmit={submit}>
          <div>
            <Typography variant="overline" fontWeight={900} letterSpacing={1.4} color="#8a5a00">TEACHER WORKSPACE</Typography>
            <Typography variant="h5" fontWeight={950}>Plan a guitar lesson</Typography>
            <Typography color="text.secondary" variant="body2">Publish a focused practice assignment directly to one of your active classrooms.</Typography>
          </div>
          {feedback && <Alert severity={feedback.type} onClose={() => setFeedback(null)}>{feedback.text}</Alert>}
          {available.length === 0 ? (
            <Alert severity="info">Create and activate a classroom before publishing lesson assignments.</Alert>
          ) : (
            <>
              <TextField select required label="Classroom" value={classroomId} onChange={(e) => setClassroomId(e.target.value)} fullWidth>
                {available.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
              </TextField>
              <TextField required label="Lesson or assignment title" value={title} onChange={(e) => setTitle(e.target.value)} inputProps={{ maxLength: 220 }} fullWidth />
              <TextField label="Learning goals and instructions" value={description} onChange={(e) => setDescription(e.target.value)} multiline minRows={3} fullWidth />
              <TextField label="Due date (optional)" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
              <TextField label="Maximum grade" type="number" value={maxGrade} onChange={(e) => setMaxGrade(e.target.value)} inputProps={{ min: 1, max: 1000, step: 1 }} fullWidth />
              <Button type="submit" variant="contained" disabled={saving || !teacherId || !classroomId || !title.trim() || Number(maxGrade) <= 0} sx={{ minHeight: 48, fontWeight: 900, bgcolor: '#242424' }}>{saving ? 'Publishing…' : 'Publish assignment'}</Button>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
