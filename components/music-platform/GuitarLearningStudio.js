import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, Grid, LinearProgress,
  MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import { createPracticeSession } from '../../lib/musicGraciouslyApi';

const STRINGS = [
  { name: 'E', midi: 64 }, { name: 'B', midi: 59 }, { name: 'G', midi: 55 },
  { name: 'D', midi: 50 }, { name: 'A', midi: 45 }, { name: 'E', midi: 40 },
];
const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const noteAt = (midi) => NOTES[((midi % 12) + 12) % 12];

function Panel({ title, children, action }) {
  return (
    <Card sx={{ height: '100%', minWidth: 0, border: '2px solid #252525', borderRadius: 3, boxShadow: '0 8px 24px rgba(20,20,20,.07)' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>{title}</Typography>
            {action}
          </Stack>
          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function GuitarLearningStudio({ role, userId }) {
  const [selected, setSelected] = useState({ string: 0, fret: 0 });
  const [tempo, setTempo] = useState(80);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [focus, setFocus] = useState('Chord transitions');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const beatRef = useRef(0);

  const selectedNote = useMemo(() => {
    const midi = STRINGS[selected.string].midi + selected.fret;
    return { name: noteAt(midi), octave: Math.floor(midi / 12) - 1 };
  }, [selected]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running) return undefined;
    const tick = () => {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioRef.current) audioRef.current = new AudioContextClass();
        const context = audioRef.current;
        if (context.state === 'suspended') context.resume();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = beatRef.current % 4 === 0 ? 1100 : 760;
        gain.gain.setValueAtTime(0.12, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.045);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.05);
        beatRef.current += 1;
      } catch (_) {
        // The visual metronome and practice timer remain usable if audio is blocked.
      }
    };
    tick();
    const timer = window.setInterval(tick, 60000 / tempo);
    return () => window.clearInterval(timer);
  }, [running, tempo]);

  useEffect(() => () => {
    if (audioRef.current) audioRef.current.close().catch(() => {});
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return mins + ':' + secs;
  };

  async function savePractice() {
    if (!userId || elapsed < 1) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await createPracticeSession({
        student_id: userId,
        duration_seconds: elapsed,
        tempo_bpm: tempo,
        focus,
        notes,
        metrics: { source: 'guitar-learning-studio', selected_note: selectedNote.name, selected_fret: selected.fret },
      });
      setMessage('Practice session saved to your learning history.');
      setElapsed(0);
      setNotes('');
      setRunning(false);
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || requestError.message || 'Could not save this practice session.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="overline" sx={{ fontWeight: 900, letterSpacing: 1.5, color: '#8a5a00' }}>THE GUITAR LAB</Typography>
        <Typography variant="h4" sx={{ fontWeight: 950, fontSize: { xs: '1.6rem', sm: '2.15rem' } }}>Turn practice into progress.</Typography>
        <Typography color="text.secondary">An interactive fretboard, focused practice timer and precision metronome in one workspace.</Typography>
      </Box>
      {message && <Alert severity="success" onClose={() => setMessage('')}>{message}</Alert>}
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      <Grid container spacing={2}>
        <Grid item xs={12} lg={7}>
          <Panel title="Interactive fretboard" action={<Chip color="warning" label={selectedNote.name + selectedNote.octave} />}>
            <Typography variant="body2" color="text.secondary">Select any string and fret to identify the note. Standard tuning · 12 frets.</Typography>
            <Box sx={{ overflowX: 'auto', pb: 1 }}>
              <Box sx={{ minWidth: 560, display: 'grid', gridTemplateColumns: '38px repeat(13, minmax(34px, 1fr))', gap: '3px', alignItems: 'center' }}>
                <Box />
                {Array.from({ length: 13 }, (_, fret) => <Typography key={fret} variant="caption" textAlign="center" fontWeight={900}>{fret}</Typography>)}
                {STRINGS.map((string, stringIndex) => (
                  <React.Fragment key={stringIndex}>
                    <Typography fontWeight={900} textAlign="center">{string.name}</Typography>
                    {Array.from({ length: 13 }, (_, fret) => {
                      const active = selected.string === stringIndex && selected.fret === fret;
                      const note = noteAt(string.midi + fret);
                      return (
                        <Button key={fret} onClick={() => setSelected({ string: stringIndex, fret })}
                          aria-label={'String ' + string.name + ', fret ' + fret + ', ' + note}
                          aria-pressed={active}
                          sx={{ minWidth: 0, minHeight: 40, p: 0, borderRadius: 1, border: '1px solid #c9c4b8', bgcolor: active ? '#f5b82e' : (fret === 0 ? '#eee9dd' : '#faf8f2'), color: '#242424', fontWeight: 900, '&:hover': { bgcolor: '#ffe2a0' } }}>
                          {note}
                        </Button>
                      );
                    })}
                  </React.Fragment>
                ))}
              </Box>
            </Box>
            <Typography variant="body2" color="text.secondary">Selected: string {STRINGS[selected.string].name}, fret {selected.fret} · MIDI note {STRINGS[selected.string].midi + selected.fret}</Typography>
          </Panel>
        </Grid>
        <Grid item xs={12} lg={5}>
          <Stack spacing={2} sx={{ height: '100%' }}>
            <Panel title="Precision metronome">
              <Typography variant="h2" textAlign="center" sx={{ fontWeight: 950, fontVariantNumeric: 'tabular-nums' }}>{tempo} <Typography component="span" color="text.secondary" variant="h6">BPM</Typography></Typography>
              <input aria-label="Metronome tempo" type="range" min="40" max="220" step="1" value={tempo} onChange={(event) => setTempo(Number(event.target.value))} style={{ width: '100%', accentColor: '#c58a16' }} />
              <Stack direction="row" justifyContent="space-between"><Typography variant="caption">40 BPM</Typography><Typography variant="caption">220 BPM</Typography></Stack>
              <Button variant="contained" onClick={() => setRunning((value) => !value)} sx={{ minHeight: 48, fontWeight: 900, bgcolor: '#242424' }}>{running ? 'Pause practice' : 'Start practice'}</Button>
            </Panel>
            <Panel title="Practice session">
              <Typography variant="h2" textAlign="center" sx={{ fontWeight: 950, fontVariantNumeric: 'tabular-nums' }}>{formatTime(elapsed)}</Typography>
              <LinearProgress variant="determinate" value={Math.min(100, (elapsed / 1800) * 100)} sx={{ height: 8, borderRadius: 8 }} />
              <TextField select label="Practice focus" value={focus} onChange={(event) => setFocus(event.target.value)} fullWidth>
                {['Chord transitions', 'Scales & technique', 'Rhythm & strumming', 'Fingerstyle', 'Sight reading', 'Song repertoire'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
              </TextField>
              <TextField label="Practice notes (optional)" value={notes} onChange={(event) => setNotes(event.target.value)} multiline minRows={2} fullWidth />
              {role === 'student' ? (
                <Button variant="contained" disabled={!userId || elapsed < 1 || saving} onClick={savePractice} sx={{ minHeight: 46, fontWeight: 900, bgcolor: '#a66b08' }}>{saving ? 'Saving…' : 'Save practice session'}</Button>
              ) : (
                <Alert severity="info">Teacher mode: use this studio to demonstrate tempo targets and note positions during a lesson.</Alert>
              )}
              <Typography variant="caption" color="text.secondary">Your session is recorded against your authenticated account; no sample progress is shown as real data.</Typography>
            </Panel>
          </Stack>
        </Grid>
      </Grid>
      <Panel title={role === 'teacher' ? 'Teaching cues' : 'Your next practice cues'}>
        <Grid container spacing={1.5}>
          {[
            ['Warm up', 'Play a one-octave scale slowly, keeping every note even.'],
            ['Build accuracy', 'Choose a tempo where you can play cleanly three times in a row.'],
            ['Reflect', 'Note one improvement and one thing to revisit next session.'],
          ].map(([label, description]) => (
            <Grid item xs={12} md={4} key={label}>
              <Box sx={{ p: 1.75, bgcolor: '#f7f3e9', borderRadius: 2, height: '100%' }}>
                <Typography fontWeight={900}>{label}</Typography>
                <Typography variant="body2" color="text.secondary">{description}</Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Panel>
    </Stack>
  );
}
