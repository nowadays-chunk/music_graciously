import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert, Box, Button, Card, CardContent, Chip, LinearProgress, Stack, Typography } from '@mui/material';

const NOTE_INDEX = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const START_OCTAVE = { guitar: 3, piano: 4, violin: 4, bass: 2, trumpet: 4, saxophone: 4, ukulele: 4, 'double-bass': 2 };
const CUES = {
  guitar: 'Fret just behind the fret wire, use the fingertip, and keep unused strings muted.',
  piano: 'Use a relaxed curved hand. The fingering overlay gives a suggested scale pattern; reverse hands where appropriate.',
  violin: 'Keep the left thumb relaxed and use a straight, economical bow. Check intonation against the played reference.',
  bass: 'Alternate index and middle plucking fingers and mute strings that are not sounding.',
  trumpet: 'Use the valve diagram as a starting point. Keep the air steady and tongue each note lightly.',
  saxophone: 'Follow the key diagram and keep the embouchure relaxed. Use steady airflow and avoid biting the reed.',
  ukulele: 'Use the fingertip close to the fret and keep the strumming hand moving evenly.',
  'double-bass': 'Keep the left wrist neutral; practise slow shifts and use a consistent bow or pizzicato attack.',
};

export default function InstrumentFingeringCoach({ instrument, root, sequence = [], intervals = [], exerciseType = 'scale' }) {
  const [step, setStep] = useState(0);
  const [completed, setCompleted] = useState([]);
  const notes = useMemo(() => {
    const startOctave = START_OCTAVE[instrument] || 4;
    const startMidi = (startOctave + 1) * 12 + (NOTE_INDEX[root] ?? 0);
    return sequence.map((note, index) => {
      const midi = startMidi + (Number.isFinite(intervals[index]) ? intervals[index] : 0);
      const octave = Math.floor(midi / 12) - 1;
      return { note, octave, label: note + octave, degree: index + 1 };
    });
  }, [instrument, root, sequence, intervals]);
  useEffect(() => {
    setStep(0);
    setCompleted([]);
  }, [instrument, root, exerciseType, sequence]);
  if (!notes.length) return null;
  const current = notes[Math.min(step, notes.length - 1)];
  const rootSlug = root.replace('#', 'sharp');
  const completedCount = completed.length;

  function markCurrent() {
    setCompleted((old) => old.includes(step) ? old : [...old, step]);
    if (step < notes.length - 1) setStep(step + 1);
  }

  return (
    <Card variant="outlined" sx={{ border: '2px solid', borderColor: 'divider', borderRadius: 2 }}>
      <CardContent>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" fontWeight={950}>Guided {exerciseType} fingering</Typography>
            <Typography variant="body2" color="text.secondary">Follow one note at a time. Open the instrument diagram to see its available fingering, keyboard, valve or fingerboard positions.</Typography>
          </Box>
          <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
            <Chip color="primary" label={`Step ${step + 1} of ${notes.length}`} />
            <Typography variant="body2" fontWeight={800}>{completedCount} / {notes.length} played</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={(completedCount / notes.length) * 100} />
          <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Typography variant="overline">Play this sounding note</Typography>
            <Typography variant="h3" fontWeight={950} sx={{ fontVariantNumeric: 'tabular-nums' }}>{current.label}</Typography>
            <Typography variant="body2" color="text.secondary">Scale step {current.degree}</Typography>
          </Box>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {notes.map((item, index) => (
              <Chip key={index} label={item.label} color={index === step ? 'primary' : completed.includes(index) ? 'success' : 'default'} variant={index === step ? 'filled' : 'outlined'} onClick={() => setStep(index)} />
            ))}
          </Stack>
          <Alert severity="info">{CUES[instrument] || 'Use a relaxed posture and practise slowly.'}</Alert>
          {['trumpet', 'saxophone'].includes(instrument) && <Alert severity="warning">Exercise notes are shown in concert pitch. Confirm the written transposition on your instrument chart before reading from printed parts.</Alert>}
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
            <Button component={Link} href={`/play/${instrument}/${rootSlug}/scale/major/fingering`} variant="contained" sx={{ fontWeight: 900 }}>Open {instrument.replace('-', ' ')} fingering diagram</Button>
            <Button variant="outlined" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>Previous note</Button>
            <Button variant="outlined" onClick={markCurrent}>{completed.includes(step) ? 'Next note' : 'Played this note'}</Button>
          </Stack>
          {completedCount === notes.length && <Alert severity="success" action={<Button color="inherit" size="small" onClick={() => { setCompleted([]); setStep(0); }}>Repeat</Button>}>Sequence completed. Repeat it slowly, then increase the tempo.</Alert>}
        </Stack>
      </CardContent>
    </Card>
  );
}
