import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';
import PaidLessonControls from './PaidLessonControls';

import {futureLocalStart,localDateTime,lessonError} from '../../lib/lessonScheduling';

const base = '/api/learning/lessons';
export default function TransactionalLessonCalendar({ role, userId, classrooms = [], paidLessonsEnabled = false }) {
  const [slots, setSlots] = useState([]);
  const [classroom, setClassroom] = useState('');
  const [start, setStart] = useState('');
  const [duration, setDuration] = useState(30);
  const [editing, setEditing] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [notice,setNotice]=useState('');
  useEffect(()=>{if(!editing)setClassroom(old=>classrooms.some(c=>String(c.id)===old&&c.status==='active')?old:String(classrooms.find(c=>c.status==='active')?.id||''));},[classrooms,editing]);
  useEffect(() => {
    let active = true;
    musicApi.get(base).then(({ data }) => {
      if (active) setSlots(data.slots || []);
    }).catch(() => { if (active) setError('The new booking service is unavailable.'); });
    return () => { active = false; };
  }, [userId, version]);
  async function action(path, payload) {
    if (busy) return;
    setBusy(true); setError('');setNotice('');
    try {
      const {data}=await musicApi.post(base + path, payload);
      if(data.slot?.id)setSlots(old=>[{...data.slot,classroom_name:classrooms.find(c=>String(c.id)===String(data.slot.classroom_id))?.name||'Classroom'},...old.filter(s=>s.id!==data.slot.id)]);
      setNotice('Lesson saved.');
      setVersion((n) => n + 1);
      setEditing('');
    } catch (err) {
      setError(lessonError(err));
    } finally { setBusy(false); }
  }
  function publish(event) {
    event.preventDefault();
    const iso=futureLocalStart(start);
    if (!classroom || !iso) {
      setError('Choose a classroom and a future date.');
      return;
    }
    if(!Number.isInteger(Number(duration))||Number(duration)<15||Number(duration)>180){setError('Duration must be between 15 and 180 minutes.');return;}
    action(editing ? '/' + editing + '/reschedule' : '', { classroom_id: classroom, starts_at: iso, duration_minutes: Number(duration) });
  }
  return <Card variant="outlined"><CardContent><Stack spacing={2}>
    <Typography variant="h5" fontWeight={950}>Direct lesson booking</Typography>
    <Typography variant="body2">New lesson slots are booked immediately through the secure booking service. Older classroom requests remain in the legacy calendar; contact your teacher if they need reconciling.</Typography>
    {error && <Alert severity="warning">{error}</Alert>}
    {notice&&<Alert severity="success">{notice}</Alert>}
    {role === 'teacher' && <Stack component="form" onSubmit={publish} spacing={1}>
      <TextField select label="Classroom" disabled={Boolean(editing)} value={classroom} onChange={(e) => setClassroom(e.target.value)} required>
        <MenuItem value="">Choose classroom</MenuItem>
        {classrooms.filter((c) => c.status === 'active').map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>)}
      </TextField>
      <TextField type="datetime-local" label="Lesson start (date and time)" InputLabelProps={{ shrink: true }} inputProps={{min:localDateTime(Date.now()+60000)}} helperText={"Local time zone: "+Intl.DateTimeFormat().resolvedOptions().timeZone+". No assignment deadline required."} value={start} onChange={(e) => setStart(e.target.value)} required />
      <TextField type="number" label="Duration in minutes" inputProps={{ min: 15, max: 180 }} value={duration} onChange={(e) => setDuration(e.target.value)} required />
      <Button type="submit" variant="contained" disabled={busy}>{editing ? "Save new lesson time" : "Publish direct booking slot"}</Button>
      {editing && <Button onClick={() => setEditing('')} disabled={busy}>Cancel editing</Button>}
    </Stack>}
    <Button onClick={() => { setError(''); setVersion((n) => n + 1); }} disabled={busy}>Refresh lessons</Button>
    {slots.map((slot) => {
      const future = new Date(slot.starts_at).getTime() > Date.now();
      const mine = String(slot.student_id) === String(userId);
      return <Stack key={slot.id} spacing={1} sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
        <Typography fontWeight={800}>{slot.classroom_name} · {new Date(slot.starts_at).toLocaleString([], {year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'})}</Typography>
        <Typography variant="body2">{slot.status} · Ends {new Date(slot.ends_at).toLocaleString([], {year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'})}{mine ? ' · Your booking' : ''}</Typography>
        {slot.status==='booked' && (role==='teacher'||mine) && <Button href={'/dashboard/'+role+'?section=assignments&lesson='+slot.id}>{role==='teacher'?'Attach assessment or view lesson work':'Open lesson exercises'}</Button>}
        {future && role === 'teacher' && slot.status === 'available' && <Button disabled={busy} onClick={() => { setEditing(slot.id); setClassroom(slot.classroom_id); setStart(localDateTime(slot.starts_at)); setDuration(Math.round((new Date(slot.ends_at) - new Date(slot.starts_at)) / 60000)); }}>Reschedule using form above</Button>}
        {future && role === 'student' && slot.status === 'available' && slot.amount_minor == null && <Button disabled={busy} onClick={() => action('/' + slot.id + '/book')}>Book lesson</Button>}
        {slot.amount_minor != null && !paidLessonsEnabled && <Alert severity="info">Paid booking is not currently enabled. Please contact your teacher.</Alert>}
        {paidLessonsEnabled && <PaidLessonControls slot={slot} role={role} isMine={mine} refresh={() => setVersion((n) => n + 1)} />}
        {future && !slot.is_paid && slot.status !== 'cancelled' && (role === 'teacher' || mine) && <Button color="error" disabled={busy} onClick={() => { if (window.confirm('Cancel this lesson or booking?')) action('/' + slot.id + '/cancel'); }}>Cancel</Button>}
      </Stack>;
    })}
  </Stack></CardContent></Card>;
}
