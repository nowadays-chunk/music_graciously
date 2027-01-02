import React, { useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, Stack, TextField, Typography } from '@mui/material';
import { askGuitarTutor } from '../../lib/musicGraciouslyApi';

const WELCOME = {
  role: 'assistant',
  content: 'Hi! I’m your guitar practice tutor. Tell me what you are working on—chords, scales, rhythm, technique, or a song—and we’ll break it into manageable steps.',
};

export default function AIGuitarTutor({ role = 'student' }) {
  const [messages, setMessages] = useState([WELCOME]);
  const [draft, setDraft] = useState('');
  const [level, setLevel] = useState('beginner');
  const [goal, setGoal] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const canSend = useMemo(() => draft.trim().length > 0 && !loading, [draft, loading]);

  async function sendMessage(event) {
    event?.preventDefault?.();
    const question = draft.trim();
    if (!question || loading) return;
    const next = [...messages, { role: 'user', content: question }];
    setMessages(next);
    setDraft('');
    setError('');
    setLoading(true);
    try {
      // The welcome copy is UI-only; send only actual conversation turns.
      const history = next.filter((message, index) => !(index === 0 && message === WELCOME)).slice(-12);
      const response = await askGuitarTutor({
        messages: history,
        instrument: 'guitar',
        level,
        goal,
      });
      setMessages((current) => [...current, { role: 'assistant', content: response.answer }]);
    } catch (requestError) {
      const detail = requestError?.response?.data?.detail;
      setError(detail || requestError.message || 'The tutor could not respond. Please try again.');
      setMessages((current) => current.filter((message, index) => !(index === current.length - 1 && message.role === 'user' && message.content === question)));
      setDraft(question);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card sx={{ border: '2px solid #252525', borderRadius: 3, boxShadow: '0 8px 24px rgba(20,20,20,.06)' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="overline" fontWeight={900} letterSpacing={1.4} color="#8a5a00">PERSONAL PRACTICE ASSISTANT</Typography>
            <Typography variant="h5" fontWeight={950}>AI Guitar Tutor</Typography>
            <Typography variant="body2" color="text.secondary">Ask for chord fingerings, scale explanations, practice plans, rhythm exercises, or help solving a technique problem.</Typography>
          </Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
            <TextField select label="Your level" size="small" value={level} onChange={(event) => setLevel(event.target.value)} SelectProps={{ native: true }} sx={{ minWidth: 150 }}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </TextField>
            <TextField label="Current goal (optional)" size="small" fullWidth value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="e.g. cleaner barre chords" inputProps={{ maxLength: 240 }} />
          </Stack>
          <Box sx={{ bgcolor: '#f7f5ef', borderRadius: 2, p: { xs: 1.5, sm: 2 }, maxHeight: 420, overflowY: 'auto' }} aria-live="polite">
            <Stack spacing={1.5}>
              {messages.map((message, index) => (
                <Box key={index} sx={{ alignSelf: message.role === 'user' ? 'flex-end' : 'stretch', maxWidth: message.role === 'user' ? '90%' : '100%', bgcolor: message.role === 'user' ? '#242424' : '#fff', color: message.role === 'user' ? '#fff' : 'text.primary', borderRadius: 2, px: 1.75, py: 1.25, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                  <Typography variant="caption" fontWeight={900} sx={{ opacity: .75 }}>{message.role === 'user' ? 'YOU' : 'GUITAR TUTOR'}</Typography>
                  <Typography variant="body2" sx={{ mt: .5, lineHeight: 1.65 }}>{message.content}</Typography>
                </Box>
              ))}
              {loading && <Stack direction="row" alignItems="center" gap={1}><CircularProgress size={16} /><Typography variant="body2" color="text.secondary">Tutor is preparing an answer…</Typography></Stack>}
            </Stack>
          </Box>
          {error && <Alert severity="warning" onClose={() => setError('')}>{error}</Alert>}
          <Box component="form" onSubmit={sendMessage}>
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
              <TextField fullWidth multiline minRows={2} maxRows={5} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask your guitar question…" inputProps={{ maxLength: 4000 }} disabled={loading} />
              <Button type="submit" variant="contained" disabled={!canSend} sx={{ minWidth: { sm: 112 }, minHeight: 48, fontWeight: 900, bgcolor: '#242424' }}>{loading ? 'Thinking…' : 'Ask tutor'}</Button>
            </Stack>
          </Box>
          <Divider />
          <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
            <Chip size="small" label={role === 'teacher' ? 'Teacher workspace' : 'Student workspace'} />
            <Typography variant="caption" color="text.secondary">The tutor uses your question and stated level. It cannot hear recordings or see your dashboard performance.</Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
