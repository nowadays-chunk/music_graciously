import React, { useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';

const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const CHORDS = {
  major: { label: 'Major', intervals: [0, 4, 7], formula: '1 · 3 · 5', mood: 'Bright and resolved' },
  minor: { label: 'Minor', intervals: [0, 3, 7], formula: '1 · ♭3 · 5', mood: 'Warm and introspective' },
  'dominant-7': { label: 'Dominant 7', intervals: [0, 4, 7, 10], formula: '1 · 3 · 5 · ♭7', mood: 'Tension that wants to resolve' },
  maj7: { label: 'Major 7', intervals: [0, 4, 7, 11], formula: '1 · 3 · 5 · 7', mood: 'Colorful and open' },
  sus2: { label: 'Suspended 2', intervals: [0, 2, 7], formula: '1 · 2 · 5', mood: 'Open, floating sound' },
  sus4: { label: 'Suspended 4', intervals: [0, 5, 7], formula: '1 · 4 · 5', mood: 'Anticipation and movement' },
};
const SCALES = {
  major: { label: 'Major (Ionian)', steps: [0, 2, 4, 5, 7, 9, 11], formula: 'W · W · H · W · W · W · H' },
  minor: { label: 'Natural minor (Aeolian)', steps: [0, 2, 3, 5, 7, 8, 10], formula: 'W · H · W · W · H · W · W' },
  pentatonic: { label: 'Minor pentatonic', steps: [0, 3, 5, 7, 10], formula: '1 · ♭3 · 4 · 5 · ♭7' },
  blues: { label: 'Blues scale', steps: [0, 3, 5, 6, 7, 10], formula: '1 · ♭3 · 4 · ♭5 · 5 · ♭7' },
};
const note = (root, interval) => NOTES[(NOTES.indexOf(root) + interval) % 12];

function Panel({ title, children }) {
  return <Card sx={{ border: '2px solid #252525', borderRadius: 3, boxShadow: '0 8px 24px rgba(20,20,20,.06)' }}><CardContent sx={{ p: { xs: 2, sm: 2.5 } }}><Stack spacing={2}><Typography variant="h6" fontWeight={900}>{title}</Typography>{children}</Stack></CardContent></Card>;
}

export default function GuitarTheoryTrainer() {
  const [root, setRoot] = useState('C');
  const [chordType, setChordType] = useState('major');
  const [scaleType, setScaleType] = useState('major');
  const [quizIndex, setQuizIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [revealed, setRevealed] = useState(false);
  const chord = CHORDS[chordType];
  const chordNotes = useMemo(() => chord.intervals.map((step) => note(root, step)), [root, chordType]);
  const scale = SCALES[scaleType];
  const scaleNotes = useMemo(() => scale.steps.map((step) => note(root, step)), [root, scaleType]);
  const questions = [
    { prompt: 'Which interval gives a major chord its bright quality?', choices: ['Minor 3rd', 'Major 3rd', 'Perfect 4th'], correct: 'Major 3rd', explanation: 'A major triad is built from root, major 3rd and perfect 5th.' },
    { prompt: 'How many notes are in a minor pentatonic scale?', choices: ['5', '6', '7'], correct: '5', explanation: 'Penta means five: root, ♭3, 4, 5 and ♭7.' },
    { prompt: 'Which scale degree is lowered in a natural minor scale compared with major?', choices: ['2, 4 and 6', '3, 6 and 7', '4 and 5'], correct: '3, 6 and 7', explanation: 'Natural minor uses a flat 3rd, 6th and 7th.' },
  ];
  const question = questions[quizIndex];
  const correct = answer === question.correct;

  return (
    <Stack spacing={2.5}>
      <Box><Typography variant="overline" fontWeight={900} letterSpacing={1.4} color="#8a5a00">MUSIC ALL-INSTRUMENT MUSIC THEORY</Typography><Typography variant="h4" fontWeight={950} fontSize={{ xs: '1.55rem', sm: '2rem' }}>Understand the music behind every instrument.</Typography><Typography color="text.secondary">Explore chords, scales, intervals and ear-training concepts that transfer across all eight instruments.</Typography></Box>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Panel title="Chord constructor">
            <TextField select label="Root note" value={root} onChange={(e) => setRoot(e.target.value)} fullWidth>{NOTES.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}</TextField>
            <TextField select label="Chord quality" value={chordType} onChange={(e) => setChordType(e.target.value)} fullWidth>{Object.entries(CHORDS).map(([key, item]) => <MenuItem key={key} value={key}>{item.label}</MenuItem>)}</TextField>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f7f3e9' }}>
              <Typography variant="h4" fontWeight={950}>{root} {chord.label}</Typography>
              <Typography color="text.secondary">{chord.mood}</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1} mt={2}>{chordNotes.map((n, i) => <Chip key={n + i} label={n} color={i === 0 ? 'warning' : 'default'} sx={{ fontWeight: 900 }} />)}</Stack>
              <Typography mt={1.5} fontWeight={800}>Formula: {chord.formula}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">Practice: play the chord tones together where your instrument supports it, or arpeggiate them one at a time on monophonic instruments. Move to another root and listen for the same quality.</Typography>
          </Panel>
        </Grid>
        <Grid item xs={12} md={6}>
          <Panel title="Scale explorer">
            <TextField select label="Scale root" value={root} onChange={(e) => setRoot(e.target.value)} fullWidth>{NOTES.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}</TextField>
            <TextField select label="Scale type" value={scaleType} onChange={(e) => setScaleType(e.target.value)} fullWidth>{Object.entries(SCALES).map(([key, item]) => <MenuItem key={key} value={key}>{item.label}</MenuItem>)}</TextField>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f7f3e9' }}>
              <Typography variant="h5" fontWeight={950}>{root} {scale.label}</Typography>
              <Grid container spacing={1} mt={0.5}>{scaleNotes.map((n, i) => <Grid item xs={3} sm={2} key={n + i}><Box sx={{ textAlign: 'center', p: 1, borderRadius: 2, bgcolor: i === 0 ? '#f5b82e' : '#fff', border: '1px solid #ded7c9' }}><Typography fontWeight={950}>{n}</Typography><Typography variant="caption" color="text.secondary">{i + 1}</Typography></Box></Grid>)}</Grid>
              <Typography mt={1.5} variant="body2" fontWeight={800}>{scale.formula}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">Practice: ascend and descend slowly, say each note aloud, then improvise using only these notes over a matching backing track.</Typography>
          </Panel>
        </Grid>
        <Grid item xs={12}>
          <Panel title="Quick theory challenge">
            <Typography fontWeight={800}>{question.prompt}</Typography>
            <Grid container spacing={1}>{question.choices.map((choice) => <Grid item xs={12} sm={4} key={choice}><Button fullWidth variant={answer === choice ? 'contained' : 'outlined'} onClick={() => { setAnswer(choice); setRevealed(false); }} sx={{ minHeight: 48, fontWeight: 800 }}>{choice}</Button></Grid>)}</Grid>
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} gap={1}>
              <Button variant="contained" disabled={!answer} onClick={() => setRevealed(true)} sx={{ fontWeight: 900 }}>Check answer</Button>
              <Button variant="text" onClick={() => { setQuizIndex((quizIndex + 1) % questions.length); setAnswer(''); setRevealed(false); }}>Next question</Button>
              {revealed && <Chip color={correct ? 'success' : 'error'} label={correct ? 'Correct!' : 'Not quite — try the next one'} />}
            </Stack>
            {revealed && <Alert severity={correct ? 'success' : 'info'}>{question.explanation}</Alert>}
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}
