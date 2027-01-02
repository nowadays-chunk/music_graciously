import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, FormControl, InputLabel, MenuItem, Paper, Select, Stack, Typography } from '@mui/material';
import { Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow';

const INSTRUMENTS = [
  { id: 'guitar', label: 'Guitar', clef: 'treble', octaveNote: 'Concert-pitch notation' },
  { id: 'piano', label: 'Piano', clef: 'treble', octaveNote: 'Treble staff' },
  { id: 'violin', label: 'Violin', clef: 'treble', octaveNote: 'Concert-pitch notation' },
  { id: 'bass', label: 'Bass', clef: 'bass', octaveNote: 'Bass staff' },
  { id: 'trumpet', label: 'Trumpet', clef: 'treble', octaveNote: 'Concert-pitch targets' },
  { id: 'saxophone', label: 'Saxophone', clef: 'treble', octaveNote: 'Concert-pitch targets' },
  { id: 'ukulele', label: 'Ukulele', clef: 'treble', octaveNote: 'Concert-pitch notation' },
  { id: 'double-bass', label: 'Double Bass', clef: 'bass', octaveNote: 'Bass staff' },
];
const NATURAL_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NOTE_CHOICES = NATURAL_NOTES;
const STAFF_SEQUENCE = {
  treble: [
    { letter: 'C', octave: 4 }, { letter: 'D', octave: 4 }, { letter: 'E', octave: 4 },
    { letter: 'F', octave: 4 }, { letter: 'G', octave: 4 }, { letter: 'A', octave: 4 },
    { letter: 'B', octave: 4 }, { letter: 'C', octave: 5 }, { letter: 'D', octave: 5 },
    { letter: 'E', octave: 5 }, { letter: 'F', octave: 5 }, { letter: 'G', octave: 5 },
  ],
  bass: [
    { letter: 'G', octave: 2 }, { letter: 'A', octave: 2 }, { letter: 'B', octave: 2 },
    { letter: 'C', octave: 3 }, { letter: 'D', octave: 3 }, { letter: 'E', octave: 3 },
    { letter: 'F', octave: 3 }, { letter: 'G', octave: 3 }, { letter: 'A', octave: 3 },
    { letter: 'B', octave: 3 }, { letter: 'C', octave: 4 }, { letter: 'D', octave: 4 },
  ],
};
const RHYTHMS = [
  { label: 'Four quarter notes', durations: ['q', 'q', 'q', 'q'], beats: [1, 1, 1, 1] },
  { label: 'Two eighths, then two quarters', durations: ['8', '8', 'q', 'q', 'q'], beats: [0.5, 0.5, 1, 1, 1] },
  { label: 'Two half notes', durations: ['h', 'h'], beats: [2, 2] },
  { label: 'Quarter, two eighths, quarter, quarter', durations: ['q', '8', '8', 'q', 'q'], beats: [1, 0.5, 0.5, 1, 1] },
];
const randomItem = (items) => items[Math.floor(Math.random() * items.length)];
const createExercise = (clef) => {
  const rhythm = randomItem(RHYTHMS);
  const range = STAFF_SEQUENCE[clef];
  const notes = rhythm.durations.map(() => randomItem(range));
  return { rhythm, notes, answer: notes[0].letter };
};
const frequencyFor = ({ letter, octave }) => {
  const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (octave + 1) * 12 + semitones[letter];
  return 440 * Math.pow(2, (midi - 69) / 12);
};

export default function SightReadingStudio() {
  const [instrumentId, setInstrumentId] = useState('guitar');
  const [exercise, setExercise] = useState(() => createExercise('treble'));
  const [selectedNote, setSelectedNote] = useState('');
  const [result, setResult] = useState(null);
  const [score, setScore] = useState({ correct: 0, attempted: 0 });
  const [playing, setPlaying] = useState(false);
  const notationRef = useRef(null);
  const instrument = useMemo(() => INSTRUMENTS.find((item) => item.id === instrumentId) || INSTRUMENTS[0], [instrumentId]);

  useEffect(() => {
    if (!notationRef.current) return undefined;
    notationRef.current.innerHTML = '';
    try {
      const renderer = new Renderer(notationRef.current, Renderer.Backends.SVG);
      renderer.resize(720, 210);
      const context = renderer.getContext();
      const stave = new Stave(18, 38, 680);
      stave.addClef(instrument.clef).addTimeSignature('4/4');
      stave.setContext(context).draw();
      const tickables = exercise.notes.map((note, index) => {
        const duration = exercise.rhythm.durations[index];
        return new StaveNote({
          clef: instrument.clef,
          keys: [`${note.letter.toLowerCase()}/${note.octave}`],
          duration,
        });
      });
      const voice = new Voice({ num_beats: 4, beat_value: 4 });
      voice.setStrict(false);
      voice.addTickables(tickables);
      new Formatter().joinVoices([voice]).format([voice], 560);
      voice.draw(context, stave);
    } catch (error) {
      notationRef.current.textContent = 'Notation could not be rendered in this browser.';
    }
    return undefined;
  }, [exercise, instrument.clef]);

  function newExercise() {
    setExercise(createExercise(instrument.clef));
    setSelectedNote('');
    setResult(null);
  }

  function changeInstrument(nextId) {
    const nextInstrument = INSTRUMENTS.find((item) => item.id === nextId) || INSTRUMENTS[0];
    setInstrumentId(nextId);
    setExercise(createExercise(nextInstrument.clef));
    setSelectedNote('');
    setResult(null);
  }

  async function playSequence() {
    if (playing) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      setResult({ correct: false, message: 'Audio playback is not supported in this browser.' });
      return;
    }
    setPlaying(true);
    try {
      const audio = new AudioContextClass();
      await audio.resume();
      let cursor = audio.currentTime + 0.08;
      exercise.notes.forEach((note, index) => {
        const duration = exercise.rhythm.beats[index] * 0.5;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(frequencyFor(note), cursor);
        gain.gain.setValueAtTime(0.0001, cursor);
        gain.gain.exponentialRampToValueAtTime(0.12, cursor + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, cursor + duration * 0.82);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(cursor);
        oscillator.stop(cursor + duration);
        cursor += duration;
      });
      window.setTimeout(() => {
        audio.close();
        setPlaying(false);
      }, Math.max(500, (cursor - audio.currentTime) * 1000 + 100));
    } catch (error) {
      setPlaying(false);
      setResult({ correct: false, message: 'Playback could not start. Check your browser audio permission.' });
    }
  }

  function checkAnswer() {
    if (!selectedNote) return;
    const correct = selectedNote === exercise.answer;
    setScore((current) => ({ correct: current.correct + (correct ? 1 : 0), attempted: current.attempted + 1 }));
    setResult({
      correct,
      message: correct
        ? 'Correct — you identified the first note.'
        : `Not quite. The first note is ${exercise.answer}.`,
    });
  }

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto', px: { xs: 1.5, sm: 3 }, py: 3 }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="overline" fontWeight={900} letterSpacing={1.5} color="primary">MUSIC READING LAB</Typography>
          <Typography variant="h3" fontWeight={950} sx={{ fontSize: { xs: '2rem', sm: '2.7rem' } }}>Sight-reading studio</Typography>
          <Typography color="text.secondary">Read a short phrase, identify its first note, and listen to the rhythm.</Typography>
        </Box>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
            <FormControl fullWidth sx={{ maxWidth: 340 }}>
              <InputLabel id="sight-reading-instrument-label">Instrument</InputLabel>
              <Select labelId="sight-reading-instrument-label" label="Instrument" value={instrumentId} onChange={(event) => changeInstrument(event.target.value)}>
                {INSTRUMENTS.map((item) => <MenuItem key={item.id} value={item.id}>{item.label}</MenuItem>)}
              </Select>
            </FormControl>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label={instrument.clef === 'bass' ? 'Bass clef' : 'Treble clef'} />
              <Chip label={instrument.octaveNote} />
              <Chip label={`Score: ${score.correct}/${score.attempted}`} color="primary" />
            </Stack>
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ p: { xs: 1, sm: 2 }, overflowX: 'auto' }}>
          <Typography variant="h6" fontWeight={900}>Read the phrase</Typography>
          <Typography variant="body2" color="text.secondary">{exercise.rhythm.label} · 4/4 time</Typography>
          <Box ref={notationRef} sx={{ minWidth: 700, minHeight: 210, '& svg': { maxWidth: '100%', height: 'auto' } }} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="contained" onClick={playSequence} disabled={playing}>{playing ? 'Playing…' : 'Play phrase'}</Button>
            <Button variant="outlined" onClick={newExercise}>New phrase</Button>
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" fontWeight={900}>Which note starts the phrase?</Typography>
          <Typography variant="body2" color="text.secondary">Choose the note name shown by the first notehead on the staff.</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
            {NOTE_CHOICES.map((note) => (
              <Button key={note} variant={selectedNote === note ? 'contained' : 'outlined'} onClick={() => { setSelectedNote(note); setResult(null); }} sx={{ minWidth: 48 }}>{note}</Button>
            ))}
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }}>
            <Button variant="contained" disabled={!selectedNote} onClick={checkAnswer}>Check answer</Button>
            <Button variant="text" onClick={newExercise}>Skip</Button>
          </Stack>
          {result && <Alert severity={result.correct ? 'success' : 'info'} sx={{ mt: 2 }}>{result.message}</Alert>}
        </Paper>
        <Alert severity="info">
          Transposing instruments (trumpet and saxophone) are displayed in concert pitch for this exercise. Guitar, ukulele and double bass octave-transposing written notation is not applied yet. Piano currently uses a single treble staff; grand-staff reading is a follow-up improvement.
        </Alert>
      </Stack>
    </Box>
  );
}
