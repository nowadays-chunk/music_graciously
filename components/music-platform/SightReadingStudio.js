import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, FormControl, InputLabel, MenuItem, Paper, Select, Stack, Typography } from '@mui/material';
import { Formatter, Renderer, Stave, StaveNote, StaveConnector, Voice } from 'vexflow';

const INSTRUMENTS = [
  { id: 'guitar', label: 'Guitar', clef: 'treble', shift: 12, octaveNote: 'Written one octave above sounding pitch' },
  { id: 'piano', label: 'Piano', clef: 'grand', shift: 0, octaveNote: 'Grand staff · concert pitch' },
  { id: 'violin', label: 'Violin', clef: 'treble', shift: 0, octaveNote: 'Concert pitch' },
  { id: 'bass', label: 'Bass', clef: 'bass', shift: 12, octaveNote: 'Written one octave above sounding pitch' },
  { id: 'trumpet', label: 'Trumpet in B♭', clef: 'treble', shift: 2, octaveNote: 'Written a major second above concert pitch' },
  { id: 'saxophone', label: 'Alto saxophone in E♭', clef: 'treble', shift: 9, octaveNote: 'Written a major sixth above concert pitch' },
  { id: 'ukulele', label: 'Ukulele', clef: 'treble', shift: 12, octaveNote: 'Written one octave above sounding pitch' },
  { id: 'double-bass', label: 'Double Bass', clef: 'bass', shift: 12, octaveNote: 'Written one octave above sounding pitch' },
];
const NOTE_CHOICES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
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
const NATURAL_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const randomItem = (items) => items[Math.floor(Math.random() * items.length)];
const midiFor = (note) => (note.octave + 1) * 12 + NATURAL_SEMITONES[note.letter];
const noteFromMidi = (midi) => {
  const name = NOTE_CHOICES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { midi, name, octave, key: name.toLowerCase() + '/' + octave, label: name + octave };
};
const createExercise = (instrument) => {
  const rhythm = randomItem(RHYTHMS);
  const range = instrument.clef === 'grand'
    ? [...STAFF_SEQUENCE.bass, ...STAFF_SEQUENCE.treble]
    : STAFF_SEQUENCE[instrument.clef];
  const notes = rhythm.durations.map(() => {
    const concert = randomItem(range);
    const concertMidi = midiFor(concert);
    const written = noteFromMidi(concertMidi + instrument.shift);
    return {
      ...concert,
      concertMidi,
      concertLabel: concert.letter + concert.octave,
      written,
      staff: instrument.clef === 'grand' ? (written.midi < 60 ? 'bass' : 'treble') : instrument.clef,
    };
  });
  return { rhythm, notes, answer: notes[0].written.name };
};
const frequencyFor = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const restDuration = (duration) => duration + 'r';

function makeTickables(notes, durations, staff) {
  return notes.map((note, index) => {
    const duration = durations[index];
    if (note.staff === staff) {
      return new StaveNote({ clef: staff, keys: [note.written.key], duration });
    }
    return new StaveNote({ clef: staff, keys: [staff === 'bass' ? 'b/3' : 'b/4'], duration: restDuration(duration) });
  });
}

export default function SightReadingStudio() {
  const [instrumentId, setInstrumentId] = useState('guitar');
  const [exercise, setExercise] = useState(() => createExercise(INSTRUMENTS[0]));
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
      const isGrand = instrument.clef === 'grand';
      const height = isGrand ? 350 : 220;
      const renderer = new Renderer(notationRef.current, Renderer.Backends.SVG);
      renderer.resize(760, height);
      const context = renderer.getContext();
      if (isGrand) {
        const trebleStave = new Stave(38, 22, 690);
        const bassStave = new Stave(38, 172, 690);
        trebleStave.addClef('treble').addTimeSignature('4/4');
        bassStave.addClef('bass');
        trebleStave.setContext(context).draw();
        bassStave.setContext(context).draw();
        new StaveConnector(bassStave, trebleStave).setType(StaveConnector.type.BRACE).setContext(context).draw();
        new StaveConnector(bassStave, trebleStave).setType(StaveConnector.type.SINGLE_LEFT).setContext(context).draw();
        const trebleVoice = new Voice({ num_beats: 4, beat_value: 4 });
        const bassVoice = new Voice({ num_beats: 4, beat_value: 4 });
        trebleVoice.setStrict(false);
        bassVoice.setStrict(false);
        trebleVoice.addTickables(makeTickables(exercise.notes, exercise.rhythm.durations, 'treble'));
        bassVoice.addTickables(makeTickables(exercise.notes, exercise.rhythm.durations, 'bass'));
        new Formatter().joinVoices([trebleVoice, bassVoice]).format([trebleVoice, bassVoice], 560);
        trebleVoice.draw(context, trebleStave);
        bassVoice.draw(context, bassStave);
      } else {
        const stave = new Stave(18, 38, 720);
        stave.addClef(instrument.clef).addTimeSignature('4/4');
        stave.setContext(context).draw();
        const tickables = exercise.notes.map((note, index) => new StaveNote({
          clef: instrument.clef,
          keys: [note.written.key],
          duration: exercise.rhythm.durations[index],
        }));
        const voice = new Voice({ num_beats: 4, beat_value: 4 });
        voice.setStrict(false);
        voice.addTickables(tickables);
        new Formatter().joinVoices([voice]).format([voice], 600);
        voice.draw(context, stave);
      }
    } catch (error) {
      notationRef.current.textContent = 'Notation could not be rendered in this browser.';
    }
    return undefined;
  }, [exercise, instrument]);

  function newExercise() {
    setExercise(createExercise(instrument));
    setSelectedNote('');
    setResult(null);
  }

  function changeInstrument(nextId) {
    const nextInstrument = INSTRUMENTS.find((item) => item.id === nextId) || INSTRUMENTS[0];
    setInstrumentId(nextId);
    setExercise(createExercise(nextInstrument));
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
        oscillator.frequency.setValueAtTime(frequencyFor(note.concertMidi), cursor);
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
        ? 'Correct — you identified the first written note.'
        : 'Not quite. The first written note is ' + exercise.answer + '.',
    });
  }

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto', px: { xs: 1.5, sm: 3 }, py: 3 }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="overline" fontWeight={900} letterSpacing={1.5} color="primary">MUSIC READING LAB</Typography>
          <Typography variant="h3" fontWeight={950} sx={{ fontSize: { xs: '2rem', sm: '2.7rem' } }}>Sight-reading studio</Typography>
          <Typography color="text.secondary">Read the written part, identify its first note, and listen to the sounding pitch and rhythm.</Typography>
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
              <Chip label={instrument.clef === 'grand' ? 'Grand staff' : instrument.clef === 'bass' ? 'Bass clef' : 'Treble clef'} />
              <Chip label={instrument.octaveNote} />
              <Chip label={`Score: ${score.correct}/${score.attempted}`} color="primary" />
            </Stack>
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ p: { xs: 1, sm: 2 }, overflowX: 'auto' }}>
          <Typography variant="h6" fontWeight={900}>Read the written phrase</Typography>
          <Typography variant="body2" color="text.secondary">{exercise.rhythm.label} · 4/4 time</Typography>
          <Box ref={notationRef} sx={{ minWidth: 760, minHeight: instrument.clef === 'grand' ? 350 : 220, '& svg': { maxWidth: '100%', height: 'auto' } }} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="contained" onClick={playSequence} disabled={playing}>{playing ? 'Playing…' : 'Play sounding phrase'}</Button>
            <Button variant="outlined" onClick={newExercise}>New phrase</Button>
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" fontWeight={900}>Which written note starts the phrase?</Typography>
          <Typography variant="body2" color="text.secondary">Choose the written note name shown by the first notehead.</Typography>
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
          Transposition defaults: B♭ trumpet + major second, alto E♭ saxophone + major sixth, and guitar, bass, ukulele and double bass + octave. Saxophone is specified as alto saxophone; other saxophone models use different transpositions.
        </Alert>
      </Stack>
    </Box>
  );
}
