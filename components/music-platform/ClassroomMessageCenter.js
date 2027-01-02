import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, CardContent, CircularProgress, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { createClassroomMessage, fetchClassroomMessages, musicApi, createClassroomThread } from '../../lib/musicGraciouslyApi';

function errorText(error) {
  return error?.response?.data?.detail || error?.message || 'Unable to load classroom messages.';
}

export default function ClassroomMessageCenter({ userId, role, classrooms = [], onRefresh }) {
  const [classroomId, setClassroomId] = useState('');
  const [threadRows,setThreadRows]=useState([]);
  const [newTitle,setNewTitle]=useState('');
  const [messages, setMessages] = useState([]);
  const [selectedThread, setSelectedThread] = useState('');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!classrooms.length) {
      setClassroomId('');
      setMessages([]);
      return;
    }
    if (!classrooms.some((item) => String(item.id) === String(classroomId))) {
      setClassroomId(String(classrooms[0].id));
    }
  }, [classrooms, classroomId]);

  const loadMessages = useCallback(async () => {
    if (!classroomId) return;
    setLoading(true);
    setError('');
    try {
      const [result,threadResult] = await Promise.all([fetchClassroomMessages(classroomId),musicApi.get('/api/platform/classrooms/'+classroomId+'/threads')]);
      const available=threadResult.data.threads||[];
      setThreadRows(available);
      const rows = Array.isArray(result) ? result : [];
      setMessages(rows);
      setSelectedThread((current) => current && available.some((item) => String(item.id) === current)
        ? current
        : String(available[0]?.id || ''));
    } catch (loadError) {
      setError(errorText(loadError));
    } finally {
      setLoading(false);
    }
  }, [classroomId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const threads = useMemo(() => {
    const grouped = new Map();
    threadRows.forEach(t=>grouped.set(String(t.id),[]));
    messages.forEach((message) => {
      const key = String(message.thread_id || '');
      if (!key) return;
      if (!grouped.has(key)) return;
      grouped.get(key).push(message);
    });
    return Array.from(grouped.entries()).map(([id, items]) => ({
      id,
      title: threadRows.find(t=>String(t.id)===id)?.title || items.find((item) => item.thread_title)?.thread_title || 'Classroom conversation',
      items: items.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)),
    }));
  }, [messages,threadRows]);

  const activeThread = threads.find((thread) => thread.id === selectedThread);

  async function sendMessage(event) {
    event.preventDefault();
    if (!activeThread || !draft.trim()) return;
    setSending(true);
    setError('');
    setNotice('');
    try {
      await createClassroomMessage({
        thread_id: activeThread.id,
        body: draft.trim(),
      });
      setDraft('');
      await loadMessages();
      setNotice('Message sent.');
      if (onRefresh) await onRefresh();
    } catch (sendError) {
      setError(errorText(sendError));
    } finally {
      setSending(false);
    }
  }

  return (
    <Card sx={{ width: '100%', minWidth: 0, border: '3px solid var(--brutal-ink, #111)', boxShadow: { xs: '2px 2px 0 var(--brutal-ink, #111)', sm: '4px 4px 0 var(--brutal-ink, #111)' } }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontWeight: 950 }}>Classroom message center</Typography>
          <Typography variant="body2" color="text.secondary">
            Read and reply in conversations belonging to your enrolled or managed classrooms. Access is enforced by the existing classroom message API.
          </Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
          {classrooms.length === 0 ? (
            <Alert severity="info">Join a classroom to access its conversations.</Alert>
          ) : (
            <>
              <TextField select fullWidth label="Classroom" value={classroomId} onChange={(event) => { setClassroomId(event.target.value); setSelectedThread(''); setThreadRows([]); setMessages([]); }}>
                {classrooms.map((classroom) => <MenuItem key={classroom.id} value={String(classroom.id)}>{classroom.name}</MenuItem>)}
              </TextField>
              {role==='teacher' && <Stack direction={{xs:'column',sm:'row'}} spacing={1}>
                <TextField fullWidth label="New conversation title" value={newTitle} onChange={e=>setNewTitle(e.target.value)}/>
                <Button disabled={sending||!newTitle.trim()||!classroomId} onClick={async()=>{setSending(true);setError('');try{await createClassroomThread({classroom_id:classroomId,title:newTitle.trim(),thread_type:'classroom'});setNewTitle('');await loadMessages();}catch(e){setError(errorText(e));}finally{setSending(false);}}}>Start conversation</Button>
              </Stack>}
              {loading && <Stack alignItems="center" sx={{ py: 2 }}><CircularProgress size={24} /></Stack>}
              {!loading && threads.length === 0 && <Alert severity="info">No conversations are available in this classroom yet. A teacher can start one with a classroom announcement.</Alert>}
              {!loading && threads.length > 0 && (
                <>
                  <TextField select fullWidth label="Conversation" value={selectedThread} onChange={(event) => setSelectedThread(event.target.value)}>
                    {threads.map((thread) => <MenuItem key={thread.id} value={thread.id}>{thread.title} ({thread.items.length})</MenuItem>)}
                  </TextField>
                  <Stack spacing={1} sx={{ maxHeight: 360, overflowY: 'auto', minWidth: 0, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                    {(activeThread?.items || []).map((message) => {
                      const own = String(message.sender_id) === String(userId);
                      return (
                        <Stack key={message.id} alignItems={own ? 'flex-end' : 'flex-start'} sx={{ minWidth: 0 }}>
                          <Card variant="outlined" sx={{ maxWidth: '92%', minWidth: 0, bgcolor: own ? 'primary.50' : 'background.paper' }}>
                            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                              <Typography variant="caption" color="text.secondary">{own ? 'You' : (message.sender_name || 'Class member')} · {message.created_at ? new Date(message.created_at).toLocaleString() : ''}</Typography>
                              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message.body}</Typography>
                            </CardContent>
                          </Card>
                        </Stack>
                      );
                    })}
                  </Stack>
                  <Stack component="form" spacing={1} onSubmit={sendMessage}>
                    <TextField fullWidth multiline minRows={2} maxRows={5} label="Write a reply" value={draft} onChange={(event) => setDraft(event.target.value)} />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                      <Button type="submit" variant="contained" disabled={sending || !draft.trim() || !activeThread} sx={{ fontWeight: 900 }}>{sending ? 'Sending…' : 'Send message'}</Button>
                      <Button type="button" variant="outlined" onClick={loadMessages} disabled={loading}>Refresh messages</Button>
                    </Stack>
                  </Stack>
                </>
              )}
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
