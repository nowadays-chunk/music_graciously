import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';

import { musicApi } from '../../lib/musicGraciouslyApi';

const STATE_API = '/api/learning/notification-state';
const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildNotifications({ role, assignments = [], submissions = [], messages = [], now = Date.now() }) {
  const items = [];

  if (role === 'student') {
    assignments.forEach((assignment) => {
      const due = toDate(assignment.due_at);
      const status = String(assignment.submission_status || '').toLowerCase();
      const completed = status === 'submitted' || status === 'reviewed';
      if (due && !completed) {
        const remaining = due.getTime() - now;
        if (remaining < 0) {
          items.push({ id: `overdue-${assignment.id}-${due.getTime()}`, priority: 0, severity: 'error', title: 'Assignment overdue', detail: `${assignment.title} was due ${due.toLocaleString()}.` });
        } else if (remaining <= 7 * DAY_MS) {
          items.push({ id: `due-${assignment.id}-${due.getTime()}-${remaining <= DAY_MS ? 'urgent' : 'upcoming'}`, priority: remaining <= DAY_MS ? 1 : 2, severity: 'warning', title: remaining <= DAY_MS ? 'Assignment due soon' : 'Upcoming assignment', detail: `${assignment.title} is due ${due.toLocaleString()}.` });
        }
      }
      if (assignment.teacher_feedback) {
        items.push({ id: `feedback-${assignment.id}`, priority: 3, severity: 'info', title: 'Teacher feedback available', detail: `${assignment.title}: ${assignment.teacher_feedback}` });
      }
    });
  } else {
    submissions.filter((submission) => !['reviewed', 'graded'].includes(String(submission.status || '').toLowerCase())).forEach((submission) => {
      items.push({ id: `review-${submission.id}`, priority: 1, severity: 'warning', title: 'Submission awaiting review', detail: `${submission.student_name || 'A student'} submitted ${submission.assignment_title || 'an assignment'}.` });
    });
    assignments.filter((assignment) => Number(assignment.pending_submissions || 0) > 0).forEach((assignment) => {
      items.push({ id: `pending-${assignment.id}`, priority: 2, severity: 'info', title: 'Work to review', detail: `${assignment.pending_submissions} submission(s) are waiting for ${assignment.title}.` });
    });
  }

  messages.forEach((message) => {
    const created = toDate(message.created_at);
    if (created && now - created.getTime() <= 7 * DAY_MS) {
      items.push({ id: `message-${message.id}`, priority: 4, severity: 'info', title: 'Recent classroom message', detail: `${message.classroom_name || 'Classroom'} · ${message.thread_title || 'Message'}: ${message.body || ''}`, timestamp: created.getTime() });
    }
  });

  return items.sort((a, b) => a.priority - b.priority || (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 12);
}

export default function DashboardNotifications({ role, userId, dashboard, onRefresh }) {
  const [stored, setStored] = useState({ userId: '', ids: [] });
  const dismissed = stored.userId === userId ? stored.ids : [];
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!userId || busy) return undefined;
    let active = true;
    async function sync() {
      try {
        const { data } = await musicApi.get(STATE_API);
        if (active) { setStored({ userId, ids: data.dismissed || [] }); setError(''); }
      } catch { if (active) setError('Notification synchronization unavailable.'); }
    }
    sync();
    const timer = setInterval(sync, 120000);
    return () => { active = false; clearInterval(timer); };
  }, [userId, busy]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  async function dismiss(id) {
    setBusy(true); setError('');
    try {
      await musicApi.post(STATE_API, { reminder_key: id });
      setStored({ userId, ids: [...new Set([...dismissed, id])].slice(-500) });
    } catch { setError('Could not save notification state.'); }
    finally { setBusy(false); }
  }
  async function restore() {
    setBusy(true); setError('');
    try {
      await musicApi.delete(STATE_API);
      setStored({ userId, ids: [] });
    } catch { setError('Could not restore notifications.'); }
    finally { setBusy(false); }
  }
  const notifications = useMemo(() => buildNotifications({
    role,
    now: now || Date.now(),
    assignments: dashboard?.assignments || [],
    submissions: dashboard?.submissions || [],
    messages: dashboard?.messages || [],
  }), [role, dashboard, now]);
  const visible = notifications.filter((item) => !dismissed.includes(item.id));

  return (
    <Card sx={{ width: '100%', minWidth: 0, border: '2px solid var(--brutal-ink, #111)', boxShadow: { xs: '2px 2px 0 var(--brutal-ink, #111)', sm: '4px 4px 0 var(--brutal-ink, #111)' } }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="h5" sx={{ fontWeight: 950 }}>Notifications & reminders</Typography>
              <Badge badgeContent={visible.length} color="error" />
            </Stack>
            <Button size="small" variant="outlined" onClick={onRefresh}>Refresh</Button>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {role === 'teacher'
              ? 'Keep track of student work waiting for review and recent classroom messages.'
              : 'Keep track of upcoming and overdue assignments, teacher feedback, and classroom messages.'}
          </Typography>
          {error && <Alert severity="warning">{error}</Alert>}
          {visible.length === 0 && <Alert severity="success">You are all caught up. New reminders will appear when dashboard data is refreshed.</Alert>}
          {visible.map((item) => (
            <Alert key={item.id} severity={item.severity} action={<Button color="inherit" size="small" disabled={busy} onClick={() => dismiss(item.id)}>Dismiss</Button>}>
              <Box sx={{ minWidth: 0 }}>
                <Typography fontWeight={850}>{item.title}</Typography>
                <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{item.detail}</Typography>
              </Box>
            </Alert>
          ))}
          {dismissed.length > 0 && <Button size="small" disabled={busy} onClick={restore} sx={{ alignSelf: 'flex-start' }}>Restore dismissed reminders</Button>}
        </Stack>
      </CardContent>
    </Card>
  );
}
