import React, { useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { analyzeGuitarAudio, assessGuitarExercise } from '../../lib/musicGraciouslyApi';

export default function GuitarAudioAnalysis() {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [exerciseNotes, setExerciseNotes] = useState('E2, A2, D3, G3');
  const [targetTempo, setTargetTempo] = useState(90);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function runAnalysis() {
    if (!file || loading) return;
    setLoading(true);
    setError('');
    setAnalysis(null);
    try {
      const response = await analyzeGuitarAudio(file);
      setAnalysis(response.analysis);
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || requestError.message || 'Audio analysis failed. Please try another WAV recording.');
    } finally {
      setLoading(false);
    }
  }

  async function runExerciseAssessment() {
    if (!file || loading) return;
    const notes = exerciseNotes.split(',').map((note) => note.trim()).filter(Boolean);
    if (!notes.length || notes.length > 64) { setError('Enter between 1 and 64 note names, separated by commas.'); return; }
    setLoading(true); setError(''); setAssessment(null);
    try {
      const response = await assessGuitarExercise(file, notes, Number(targetTempo));
      setAssessment(response.assessment);
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || requestError.message || 'Exercise assessment failed.');
    } finally { setLoading(false); }
  }

  function selectFile(event) {
    const next = event.target.files?.[0] || null;
    setAnalysis(null);
    setAssessment(null);
    setError('');
    if (!next) {
      setFile(null);
      return;
    }
    if (!/\.wav$/i.test(next.name) || next.size > 10 * 1024 * 1024) {
      setFile(null);
      setError('Choose a WAV file no larger than 10 MB.');
      event.target.value = '';
      return;
    }
    setFile(next);
  }

  return (
    <Card sx={{ border: '1px solid #d8d2c7', borderRadius: 3 }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="overline" fontWeight={900} color="text.secondary" letterSpacing={1.2}>PRACTICE LAB</Typography>
            <Typography variant="h5" fontWeight={950}>Guitar audio analysis</Typography>
            <Typography variant="body2" color="text.secondary">Upload a short, clean single-note WAV recording to estimate detected notes and note onsets.</Typography>
          </Box>
          <Alert severity="info">
            First version: 16-bit PCM WAV, up to 10 seconds and 10 MB. Pitch detection is most reliable for isolated notes, not full chords or noisy mixes. Audio is analyzed in memory and is not saved.
          </Alert>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
            <Button component="label" variant="outlined" sx={{ fontWeight: 800 }}>
              Choose WAV recording
              <input hidden type="file" accept=".wav,audio/wav" onChange={selectFile} />
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{file ? file.name : 'No recording selected'}</Typography>
            <Box sx={{ flex: 1 }} />
            <Button variant="contained" disabled={!file || loading} onClick={runAnalysis} sx={{ bgcolor: '#242424', fontWeight: 900, minHeight: 44 }}>
              {loading ? <><CircularProgress size={16} color="inherit" sx={{ mr: 1 }} />Analyzing</> : 'Analyze recording'}
            </Button>
          </Stack>
          {error && <Alert severity="warning">{error}</Alert>}
          {analysis && (
            <Stack spacing={2}>
              <Divider />
              <Stack direction="row" flexWrap="wrap" gap={1}>
                <Chip label={`Duration: ${analysis.duration_seconds}s`} />
                <Chip label={`Onsets: ${analysis.onset_times_seconds.length}`} />
                <Chip color={analysis.estimated_tempo_bpm ? 'success' : 'default'} label={analysis.estimated_tempo_bpm ? `Estimated tempo: ${analysis.estimated_tempo_bpm} BPM` : 'Tempo: insufficient clear onsets'} />
              </Stack>
              <Typography variant="subtitle1" fontWeight={900}>Detected note estimates</Typography>
              {analysis.pitch_events.length ? (
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small" aria-label="Detected guitar notes">
                    <TableHead><TableRow><TableCell>Time</TableCell><TableCell>Note</TableCell><TableCell>Frequency</TableCell><TableCell>Cents</TableCell><TableCell>Confidence</TableCell></TableRow></TableHead>
                    <TableBody>
                      {analysis.pitch_events.slice(0, 24).map((event, index) => (
                        <TableRow key={index}>
                          <TableCell>{event.time_seconds}s</TableCell>
                          <TableCell><Typography fontWeight={900}>{event.note}</Typography></TableCell>
                          <TableCell>{event.frequency_hz} Hz</TableCell>
                          <TableCell>{event.cents_from_nearest_note > 0 ? '+' : ''}{event.cents_from_nearest_note}</TableCell>
                          <TableCell>{Math.round(event.confidence * 100)}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              ) : <Alert severity="warning">No confident single-note pitches were detected. Try a louder, cleaner isolated note.</Alert>}
              <Typography variant="caption" color="text.secondary">Onset markers (seconds): {analysis.onset_times_seconds.join(', ') || 'No clear attacks detected.'}</Typography>
              {analysis.limitations.map((item, index) => <Typography key={index} variant="caption" color="text.secondary">• {item}</Typography>)}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
