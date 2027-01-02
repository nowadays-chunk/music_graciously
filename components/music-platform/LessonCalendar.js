import LearningRecordActions from './LearningRecordActions';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, CardContent, Chip, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { createClassroomMessage, fetchClassroomMessages, musicApi } from '../../lib/musicGraciouslyApi';

import {futureLocalStart,localDateTime,lessonError} from '../../lib/lessonScheduling';

function readMeta(message) {
  if (!message?.metadata) return {};
  if (typeof message.metadata === 'string') {
    try { return JSON.parse(message.metadata); } catch { return {}; }
  }
  return message.metadata;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString([], { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit', timeZoneName:'short' });
}

export default function LessonCalendar({ role, userId, classrooms = [], readOnly = false }) {
  const [selectedClassroom, setSelectedClassroom] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [duration, setDuration] = useState(30);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isTeacher = role === 'teacher';
  useEffect(()=>{setSelectedClassroom(old=>classrooms.some(c=>String(c.id)===old&&c.status==='active')?old:String(classrooms.find(c=>c.status==='active')?.id||''));},[classrooms]);

  const load = useCallback(async () => {
    if (!classrooms.length) { setMessages([]); return; }
    setLoading(true);
    setError('');
    try {
      const results = await Promise.all(classrooms.map(async (classroom) => {
        const data = await fetchClassroomMessages(classroom.id);
        return (data || []).map((message) => ({ ...message, classroom_id: classroom.id, classroom_name: classroom.name }));
      }));
      setMessages(results.flat());
    } catch (loadError) {
      setError(loadError?.response?.data?.detail || loadError.message || 'Could not load the lesson calendar.');
    } finally {
      setLoading(false);
    }
  }, [classrooms]);

  useEffect(() => { load(); }, [load]);

  const events = useMemo(() => {
    const slots = messages.filter((message) => readMeta(message).kind === 'lesson-slot');
    const requests = messages.filter((message) => readMeta(message).kind === 'lesson-booking-request');
    const decisions = messages.filter((message) => readMeta(message).kind === 'lesson-booking-decision');
    const cancellations = messages.filter((message) => readMeta(message).kind === 'lesson-slot-cancelled');
    return slots.map((slot) => {
      const meta = readMeta(slot);
      const slotRequests = requests.filter((request) => request.thread_id === slot.thread_id);
      const getDecision = (request) => decisions.filter((decision) => decision.thread_id === slot.thread_id && String(readMeta(decision).request_message_id) === String(request.id)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
      return {
        ...slot,
        starts_at: meta.starts_at,
        duration_minutes: Number(meta.duration_minutes || 30),
        cancelled: cancellations.some((message) => message.thread_id === slot.thread_id && String(readMeta(message).slot_message_id) === String(slot.id) && String(message.sender_id) === String(slot.sender_id)),
        requests: slotRequests.map((request) => ({ ...request, decision: getDecision(request) })),
      };
    }).filter((slot) => slot.starts_at && !Number.isNaN(new Date(slot.starts_at).getTime()))
      .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  }, [messages]);

  async function publishSlot(event) {
    event.preventDefault();
    if (!selectedClassroom || !userId) {setError('Select a published classroom.');return;}
    const iso=futureLocalStart(startsAt);
    const start = new Date(iso||NaN);
    if (!iso) {
      setError('Choose a future date and time.');
      return;
    }
    const minutes = Number(duration);
    if (!Number.isInteger(minutes) || minutes < 15 || minutes > 180) {
      setError('Choose a duration between 15 and 180 minutes.');
      return;
    }
    const end = start.getTime() + minutes * 60000;
    if (events.some((slot) => !slot.cancelled && start.getTime() < new Date(slot.starts_at).getTime() + slot.duration_minutes * 60000 && end > new Date(slot.starts_at).getTime())) {
      setError('This time overlaps an existing lesson slot.');
      return;
    }
    setSaving(true); setError(''); setNotice('');
    try {
      const classroom = classrooms.find((item) => String(item.id) === String(selectedClassroom));
      await musicApi.post('/api/learning/lessons/legacy/publish',{classroom_id:selectedClassroom,starts_at:iso,duration_minutes:minutes});
      setNotice('Lesson slot published for ' + (classroom?.name || 'the classroom') + '.');
      setStartsAt('');
      await load();
    } catch (saveError) {
      setError(lessonError(saveError));
    } finally { setSaving(false); }
  }

  async function cancelSlot(slot) {
    if (!isTeacher || slot.cancelled || String(slot.sender_id) !== String(userId)) return;
    if (!window.confirm('Cancel this lesson time and all associated bookings?')) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await createClassroomMessage({ thread_id: slot.thread_id, sender_id: userId, body: 'This lesson time has been cancelled by the teacher.', metadata: { kind: 'lesson-slot-cancelled', slot_message_id: slot.id } });
      setNotice('Lesson cancelled. Publish a new slot if you need to reschedule.');
      await load();
    } catch (err) { setError(err?.response?.data?.detail || err.message || 'Could not cancel lesson.'); }
    finally { setSaving(false); }
  }

  async function requestSlot(slot) {
    if (slot.cancelled || new Date(slot.starts_at).getTime() <= Date.now()) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await createClassroomMessage({
        thread_id: slot.thread_id,
        sender_id: userId,
        body: 'I would like to book this lesson slot.',
        metadata: { kind: 'lesson-booking-request', student_id: userId, slot_message_id: slot.id },
      });
      setNotice('Booking request sent to your teacher.');
      await load();
    } catch (saveError) {
      setError(saveError?.response?.data?.detail || saveError.message || 'Could not request this lesson.');
    } finally { setSaving(false); }
  }

  async function decideRequest(slot, request, status) {
    if (slot.cancelled || !isTeacher) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await createClassroomMessage({
        thread_id: slot.thread_id,
        sender_id: userId,
        body: status === 'confirmed' ? 'Your lesson booking is confirmed.' : 'This lesson request was declined. Please choose another available time.',
        metadata: { kind: 'lesson-booking-decision', request_message_id: request.id, status, teacher_id: userId },
      });
      setNotice(status === 'confirmed' ? 'Lesson booking confirmed.' : 'Booking request declined.');
      await load();
    } catch (saveError) {
      setError(saveError?.response?.data?.detail || saveError.message || 'Could not update the booking request.');
    } finally { setSaving(false); }
  }

  return (
    <Card sx={{ border: '3px solid var(--brutal-ink, #111)', boxShadow: { xs: '3px 3px 0 var(--brutal-ink, #111)', sm: '6px 6px 0 var(--brutal-ink, #111)' }, minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
            <div>
              <Typography variant="overline" fontWeight={900}>LESSON SCHEDULING</Typography>
              <Typography variant="h5" fontWeight={950}>{readOnly ? "Historical lesson requests (read-only)" : "Lesson calendar"}</Typography>
              <Typography variant="body2" color="text.secondary">{readOnly ? "Previous requests and decisions remain visible. New reservations use the direct booking calendar above." : "Publish available lesson times and manage booking requests inside your classrooms."}</Typography>
            </div>
            <Button variant="outlined" onClick={load} disabled={loading}>Refresh</Button>
          </Stack>
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          {isTeacher && !readOnly && (
            <Stack component="form" onSubmit={publishSlot} spacing={1.5} sx={{ p: 2, border: '1px solid #ddd', borderRadius: 2 }}>
              <Typography fontWeight={900}>Publish an available lesson</Typography>
              <TextField select label="Classroom" value={selectedClassroom} onChange={(event) => setSelectedClassroom(event.target.value)} required fullWidth>
                {classrooms.filter((item) => item.status === 'active').map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.name}</MenuItem>)}
              </TextField>
              <Typography variant="caption">Times are entered and displayed in your device’s local time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}).</Typography>
              <TextField label="Lesson start (date and time)" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} InputLabelProps={{ shrink: true }} inputProps={{min:localDateTime(Date.now()+60000)}} helperText="Choose a future lesson start. No assignment due date is needed." required fullWidth />
              <TextField label="Duration (minutes)" type="number" value={duration} onChange={(event) => setDuration(event.target.value)} inputProps={{ min: 15, max: 180, step: 15 }} fullWidth />
              <Button type="submit" variant="contained" disabled={saving || loading || !selectedClassroom || !startsAt || Number(duration) < 15 || Number(duration) > 180}>Publish lesson time</Button>
            </Stack>
          )}
          {loading && <Typography color="text.secondary">Loading lesson calendar…</Typography>}
          {!loading && events.length === 0 && <Alert severity="info">{readOnly ? "No historical lesson requests." : isTeacher ? 'No lesson times published yet. Add your first available time above.' : 'No lesson times are available in your classrooms yet.'}</Alert>}
          {events.map((slot) => {
            const expired = new Date(slot.starts_at).getTime() <= Date.now();
            const myRequest = slot.requests.find((request) => String(readMeta(request).student_id) === String(userId));
            const confirmed = slot.requests.find((request) => readMeta(request.decision).status === 'confirmed');
            return (
              <Stack key={slot.id} spacing={1.2} sx={{ p: 2, border: '1px solid #ddd', borderRadius: 2, minWidth: 0 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
                  <div>
                    <Typography fontWeight={950}>{formatDate(slot.starts_at)} — {formatDate(new Date(new Date(slot.starts_at).getTime()+slot.duration_minutes*60000))}</Typography>
                    <Typography variant="body2" color="text.secondary">{slot.classroom_name} · {slot.duration_minutes} minutes</Typography>
                  </div>
                  <Chip size="small" color={confirmed ? 'success' : 'default'} label={slot.cancelled ? 'Cancelled' : confirmed ? 'Booked' : expired ? 'Past' : 'Available'} />
                </Stack>
                {slot.cancelled ? <Alert severity="info">This lesson has been cancelled.</Alert> : isTeacher ? (
                  <Stack spacing={1}>
                    {!readOnly && !expired && String(slot.sender_id) === String(userId) && <><LearningRecordActions record={slot} kind="legacy-lesson" canEdit={!slot.requests.length} canDelete={!slot.requests.length} onRefresh={load}/><Button color="error" variant="outlined" disabled={saving || loading} onClick={() => cancelSlot(slot)}>Cancel lesson</Button></>}
                    <Typography variant="subtitle2" fontWeight={900}>Booking requests ({slot.requests.length})</Typography>
                    {slot.requests.length === 0 && <Typography variant="body2" color="text.secondary">No student requests yet.</Typography>}
                    {slot.requests.map((request) => {
                      const decision = readMeta(request.decision);
                      return (
                        <Stack key={request.id} direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={1}>
                          <Typography variant="body2">Student {String(readMeta(request).student_id || '').slice(0, 8)} · {decision.status || 'Awaiting response'}</Typography>
                          {!readOnly && !decision.status && (
                            <Stack direction="row" spacing={1}>
                              <Button size="small" variant="contained" disabled={saving || loading || expired || Boolean(confirmed)} onClick={() => decideRequest(slot, request, 'confirmed')}>Confirm</Button>
                              <Button size="small" variant="outlined" disabled={saving} onClick={() => decideRequest(slot, request, 'declined')}>Decline</Button>
                            </Stack>
                          )}
                        </Stack>
                      );
                    })}
                    {confirmed && <Typography variant="caption" color="success.main">A booking has been confirmed for this time.</Typography>}
                  </Stack>
                ) : (
                  <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={1}>
                    <Typography variant="body2">{myRequest ? (readMeta(myRequest.decision).status === 'confirmed' ? 'Your lesson is confirmed.' : readMeta(myRequest.decision).status === 'declined' ? 'Your request was declined.' : 'Your request is awaiting teacher confirmation.') : 'Request this lesson time from your teacher.'}</Typography>
                    {!readOnly && !myRequest && !confirmed && new Date(slot.starts_at).getTime() > Date.now() && <Button variant="contained" disabled={saving || loading} onClick={() => requestSlot(slot)}>Request this lesson</Button>}
                  </Stack>
                )}
              </Stack>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}
