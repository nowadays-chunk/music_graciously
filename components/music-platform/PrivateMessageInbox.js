import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';

const base = '/api/learning/private-messages';
export default function PrivateMessageInbox({ role, userId }) {
  const [contacts, setContacts] = useState([]);
  const [selected, setSelected] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) setRefresh(n => n + 1); }, 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    musicApi.get(base + '/contacts').then(({ data }) => {
      if (active) setContacts(data.contacts || []);
    }).catch(() => { if (active) setError('Private messaging is currently unavailable.'); });
    return () => { active = false; };
  }, [userId, refresh]);
  useEffect(() => {
    let active = true;
    if (selected) musicApi.get(base + '/' + selected).then(({ data }) => {
      if (!active) return;
      const rows = data.messages || [];
      setMessages(rows);
      const ids = rows.filter(m => Object.prototype.hasOwnProperty.call(m, 'read_at') && !m.read_at && String(m.sender_id) !== String(userId)).map(m => m.id);
      if (ids.length && !document.hidden) musicApi.post(base + '/' + selected + '/read', { message_ids: ids }).then(() => {
        if (active) setContacts(old => old.map(c => c.classroom_id + '/' + c.student_id === selected ? { ...c, unread_count: Math.max(0, Number(c.unread_count || 0) - ids.length) } : c));
      }).catch(() => {});

    }).catch(() => { if (active) setError('Could not load conversation.'); });
    return () => { active = false; };
  }, [selected, refresh, userId]);
  async function send(event) {
    event.preventDefault();
    if (!selected || !draft.trim() || busy) return;
    setBusy(true); setError('');
    try {
      await musicApi.post(base + '/' + selected, { body: draft.trim() });
      setDraft(''); setRefresh((n) => n + 1);
    } catch (e) { setError(typeof e?.response?.data?.detail==='string'?e.response.data.detail:(e.message||'Could not send message.')); }
    finally { setBusy(false); }
  }
  return <Card variant="outlined" sx={{ minWidth: 0 }}>
    <CardContent><Stack spacing={2}>
      <Typography variant="h5" fontWeight={950}>Private messages</Typography>
      <Typography variant="body2">One-to-one conversations with your teacher or enrolled students.</Typography>
      {error && <Alert severity="warning">{error}</Alert>}
      <TextField select label="Conversation" value={selected} disabled={busy} onChange={(e) => { setMessages([]); setSelected(e.target.value); setDraft(''); setError(''); }}>
        <MenuItem value="">Choose a conversation</MenuItem>
        {contacts.map((c) => <MenuItem key={c.classroom_id + '/' + c.student_id} value={c.classroom_id + '/' + c.student_id}>{c.classroom_name} · {role === 'teacher' ? c.student_name : c.teacher_name}{Number(c.unread_count) > 0 ? ' (' + c.unread_count + ' unread)' : ''}</MenuItem>)}
      </TextField>
      {selected && <Stack spacing={1} sx={{ maxHeight: 360, overflowY: 'auto' }}>
        {messages.map((m) => <Stack key={m.id} alignItems={String(m.sender_id) === String(userId) ? 'flex-end' : 'flex-start'}>
          <Typography variant="caption">{String(m.sender_id) === String(userId) ? 'You' : 'Contact'} · {new Date(m.created_at).toLocaleString()}{String(m.sender_id) === String(userId) && m.read_at ? ' · Read' : ''}</Typography>
          <Typography sx={{ p: 1, bgcolor: 'action.hover', borderRadius: 1, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', maxWidth: '100%' }}>{m.body}</Typography>
        </Stack>)}
      </Stack>}
      <Stack component="form" onSubmit={send} spacing={1}>
        <TextField multiline minRows={2} label="Private message" value={draft} disabled={!selected || busy} inputProps={{ maxLength: 4000 }} onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" variant="contained" disabled={!selected || !draft.trim() || busy}>Send private message</Button>
        <Button onClick={() => { setError(''); setRefresh((n) => n + 1); }} disabled={busy}>Refresh</Button>
      </Stack>
    </Stack></CardContent>
  </Card>;
}
