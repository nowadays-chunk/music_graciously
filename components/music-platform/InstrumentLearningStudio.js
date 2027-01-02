import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';
import Link from 'next/link';
import { createPracticeSession } from '../../lib/musicGraciouslyApi';
import InstrumentFingeringCoach from './InstrumentFingeringCoach';

export const LEARNING_INSTRUMENTS = [
  { id: 'guitar', label: 'Guitar', family: 'Frets', range: 'E2–E6', cue: 'Alternate picking, fretting-hand economy, clean bends and chord changes.', practice: 'Play the scale across adjacent strings; keep fingertips close to the frets.' },
  { id: 'piano', label: 'Piano', family: 'Keyboard', range: 'A0–C8', cue: 'Hand independence, even touch, fingering and voicing.', practice: 'Play the sequence hands separately, then together; use a relaxed curved hand.' },
  { id: 'violin', label: 'Violin', family: 'Bowed strings', range: 'G3–A7', cue: 'Bow control, intonation, shifting and left-hand frame.', practice: 'Use slow bow strokes and listen for a stable pitch before increasing tempo.' },
  { id: 'bass', label: 'Bass', family: 'Frets', range: 'E1–G4', cue: 'Consistent plucking, muting, groove and root-note accuracy.', practice: 'Lock the roots to the metronome and keep note lengths consistent.' },
  { id: 'trumpet', label: 'Trumpet', family: 'Brass', range: 'F#3–D6', cue: 'Breath support, embouchure, articulation and sustained tone.', practice: 'Use comfortable dynamics, steady air and clear tongued attacks.' },
  { id: 'saxophone', label: 'Saxophone', family: 'Reed', range: 'Bb2–F6', cue: 'Breath support, reed response, articulation and voicing.', practice: 'Start with long tones, then connect notes smoothly with relaxed airflow.' },
  { id: 'ukulele', label: 'Ukulele', family: 'Frets', range: 'C4–A5', cue: 'Chord transitions, strumming consistency and fretting accuracy.', practice: 'Keep strumming motion relaxed and change chord shapes without stopping the pulse.' },
  { id: 'double-bass', label: 'Double Bass', family: 'Bowed / plucked strings', range: 'E1–G4', cue: 'Bow distribution, pizzicato consistency, intonation and shifting.', practice: 'Practice open-string tone first, then add a slow scale with clear shifts.' },
];

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const EXERCISES = {
  technique: { label: 'Technique', intervals: [0, 0, 0, 0], title: 'Control and consistency' },
  scale: { label: 'Scale', intervals: [0, 2, 4, 5, 7, 9, 11, 12], title: 'Major scale' },
  arpeggio: { label: 'Arpeggio / chord tones', intervals: [0, 4, 7, 12, 7, 4, 0], title: 'Major arpeggio' },
  rhythm: { label: 'Rhythm', intervals: [0, 7, 0, 7, 0, 7, 0, 7], title: 'Alternating pulse' },
  ear: { label: 'Ear training', intervals: [0, 4, 7, 4, 0], title: 'Hear and reproduce' },
};
const noteAt = (root, interval) => NOTES[(NOTES.indexOf(root) + interval) % 12];

export default function InstrumentLearningStudio({ role = 'student', userId }) {
  const [instrument, setInstrument] = useState('guitar');
  const [exerciseType, setExerciseType] = useState('scale');
  const [root, setRoot] = useState('C');
  const [tempo, setTempo] = useState(80);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reflection, setReflection] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const beatRef = useRef(0);
  const currentInstrument = LEARNING_INSTRUMENTS.find((item) => item.id === instrument) || LEARNING_INSTRUMENTS[0];
  const exercise = EXERCISES[exerciseType];
  const sequence = useMemo(() => exercise.intervals.map((step) => noteAt(root, step)), [exercise, root]);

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
        oscillator.frequency.value = beatRef.current % 4 === 0 ? 1050 : 720;
        gain.gain.setValueAtTime(0.12, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.045);
        oscillator.connect(gain); gain.connect(context.destination);
        oscillator.start(); oscillator.stop(context.currentTime + 0.05);
        beatRef.current += 1;
      } catch (_) { /* Visual timer remains usable when audio is unavailable. */ }
    };
    tick();
    const timer = window.setInterval(tick, 60000 / tempo);
    return () => window.clearInterval(timer);
  }, [running, tempo]);

  useEffect(() => () => { if (audioRef.current) audioRef.current.close().catch(() => {}); }, []);

  function playReference() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const start = context.currentTime + 0.08;
      sequence.forEach((note, index) => {
        const midi = 60 + NOTES.indexOf(note);
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'triangle';
        oscillator.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
        const at = start + index * (60 / tempo);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.linearRampToValueAtTime(0.12, at + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
        oscillator.connect(gain); gain.connect(context.destination);
        oscillator.start(at); oscillator.stop(at + 0.34);
      });
      window.setTimeout(() => context.close().catch(() => {}), sequence.length * (60000 / tempo) + 700);
    } catch (_) {
      setError('Audio playback is unavailable in this browser.');
    }
  }
  async function savePractice() {
    if (!userId || elapsed < 1 || saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await createPracticeSession({
        student_id: userId,
        duration_seconds: elapsed,
        tempo_bpm: tempo,
        focus: currentInstrument.label + ' · ' + exercise.label,
        notes: reflection,
        metrics: {
          source: 'multi-instrument-learning-studio',
          instrument,
          instrument_family: currentInstrument.family,
          exercise_type: exerciseType,
          exercise_title: exercise.title,
          root_note: root,
          expected_note_sequence: sequence,
          tempo_bpm: tempo,
          pitch_reference: 'concert',
        },
      });
      setNotice('Practice session saved for ' + currentInstrument.label + '.');
      setElapsed(0); setRunning(false); setReflection('');
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || requestError.message || 'Could not save this practice session.');
    } finally { setSaving(false); }
  }

  const formatTime = (value) => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="overline" sx={{ fontWeight: 900, letterSpacing: 1.5, color: '#8a5a00' }}>ALL-INSTRUMENT PRACTICE LAB</Typography>
        <Typography variant="h4" sx={{ fontWeight: 950, fontSize: { xs: '1.6rem', sm: '2.15rem' } }}>One learning studio. Eight instruments.</Typography>
        <Typography color="text.secondary">The same practice, theory, rhythm and ear-training exercises adapt to your selected instrument.</Typography>
      </Box>
      {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      <Grid container spacing={2}>
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%', border: '2px solid #252525', borderRadius: 3 }}>
            <CardContent><Stack spacing={2}>
              <TextField select label="Instrument" value={instrument} onChange={(event) => { const nextInstrument = event.target.value; setInstrument(nextInstrument); if (nextInstrument === 'saxophone' && root === 'C') setRoot('D'); }} fullWidth>
                {LEARNING_INSTRUMENTS.map((item) => <MenuItem key={item.id} value={item.id}>{item.label}</MenuItem>)}
              </TextField>
              <Stack direction="row" flexWrap="wrap" gap={1}><Chip label={currentInstrument.family} /><Chip label={'Typical range: ' + currentInstrument.range} /></Stack>
              <Typography fontWeight={900}>Instrument-specific focus</Typography>
              <Typography variant="body2">{currentInstrument.cue}</Typography>
              <Alert severity="info">{currentInstrument.practice}</Alert>
              <Button component={Link} href={'/play/' + instrument} variant="outlined" sx={{ fontWeight: 900, minHeight: 44 }}>Open {currentInstrument.label} visualizer</Button>
            </Stack></CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%', border: '2px solid #252525', borderRadius: 3 }}>
            <CardContent><Stack spacing={2}>
              <Typography variant="h6" fontWeight={950}>Exercise builder</Typography>
              <TextField select label="Exercise type" value={exerciseType} onChange={(event) => setExerciseType(event.target.value)} fullWidth>
                {Object.entries(EXERCISES).map(([key, item]) => <MenuItem key={key} value={key}>{item.label}</MenuItem>)}
              </TextField>
              <TextField select label="Root note" value={root} onChange={(event) => setRoot(event.target.value)} fullWidth>
                {NOTES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
              </TextField>
              <Typography fontWeight={900}>{exercise.title} · {root}</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {sequence.map((item, index) => <Chip key={index} color={index === 0 ? 'warning' : 'default'} label={item} />)}
              </Stack>
              <Button variant="outlined" onClick={playReference} sx={{ alignSelf: 'flex-start', fontWeight: 900 }}>Play reference tones</Button>
              {exerciseType === 'arpeggio' && <Alert severity="info">Chord tones are played one at a time, so this exercise works for keyboard, fretted, bowed and wind instruments—not only chord-playing instruments.</Alert>}
              {exerciseType === 'ear' && <Alert severity="info">Listen to the sequence, sing or play it back, then repeat at a comfortable tempo.</Alert>}
              <Typography variant="body2" color="text.secondary">Use the instrument visualizer above to find the notes and fingerings. For transposing instruments, this shared exercise displays concert-pitch note names.</Typography>
            </Stack></CardContent>
          </Card>
        </Grid>
        <Grid item xs={12}>
          <InstrumentFingeringCoach instrument={instrument} root={root} sequence={sequence} intervals={exercise.intervals} exerciseType={exercise.label} />
        </Grid>
        <Grid item xs={12}>
          <Card sx={{ border: '2px solid #252525', borderRadius: 3 }}>
            <CardContent><Stack spacing={2}>
              <Typography variant="h6" fontWeight={950}>Practice timer and metronome</Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={4}><Typography variant="h3" fontWeight={950} fontVariantNumeric="tabular-nums">{formatTime(elapsed)}</Typography><Typography variant="caption" color="text.secondary">Elapsed practice time</Typography></Grid>
                <Grid item xs={12} sm={4}><TextField fullWidth type="number" label="Tempo (BPM)" value={tempo} onChange={(event) => setTempo(Math.max(40, Math.min(220, Number(event.target.value) || 40)))} inputProps={{ min: 40, max: 220 }} /></Grid>
                <Grid item xs={12} sm={4}><Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}><Button fullWidth variant="contained" onClick={() => setRunning((value) => !value)} sx={{ minHeight: 44, fontWeight: 900 }}>{running ? 'Pause' : 'Start'}</Button><Button fullWidth variant="outlined" onClick={() => { setRunning(false); setElapsed(0); }} sx={{ minHeight: 44, fontWeight: 900 }}>Reset</Button></Stack></Grid>
              </Grid>
              <TextField fullWidth multiline minRows={2} label="Practice reflection (optional)" value={reflection} onChange={(event) => setReflection(event.target.value)} />
              <Button variant="contained" disabled={!userId || elapsed < 1 || saving} onClick={savePractice} sx={{ alignSelf: 'flex-start', minHeight: 44, fontWeight: 900 }}>{saving ? 'Saving…' : 'Save ' + currentInstrument.label + ' practice session'}</Button>
            </Stack></CardContent>
          </Card>
        </Grid>
      </Grid>
      <Typography variant="caption" color="text.secondary">This studio records your chosen instrument and exercise with each practice session. Instrument-specific notation, tuning and visualizer layouts remain available on the instrument pages.</Typography>
    </Stack>
  );
}
