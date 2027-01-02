import React, { useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { analyzeGuitarAudio, assessGuitarExercise, createPracticeSession, submitAssignment } from '../../lib/musicGraciouslyApi';
import { LEARNING_INSTRUMENTS } from './InstrumentLearningStudio';

function readExerciseTarget(assignment) {
  const match = String(assignment?.description || '').match(/<!--(?:MUSIC_EXERCISE_V2|GUITAR_EXERCISE_V1):([^>]+)-->/);
  if (!match) return null;
  try {
    const target = JSON.parse(decodeURIComponent(match[1]));
    return Array.isArray(target.notes) && target.notes.length ? target : null;
  } catch {
    return null;
  }
}

export default function GuitarAudioAnalysis({ assignments = [], userId, onRefresh }) {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [exerciseNotes, setExerciseNotes] = useState('C4, D4, E4, G4');
  const [instrument, setInstrument] = useState('guitar');
  const [exerciseType, setExerciseType] = useState('scale');
  const [targetTempo, setTargetTempo] = useState(90);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionNotice, setSubmissionNotice] = useState('');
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
      const [response, audioResponse] = await Promise.all([
        assessGuitarExercise(file, notes, Number(targetTempo)),
        analyzeGuitarAudio(file),
      ]);
      setAssessment(response.assessment);
      setAnalysis(audioResponse.analysis);
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || requestError.message || 'Exercise assessment failed.');
    } finally { setLoading(false); }
  }
 
  function chooseAssignment(assignmentId) {
    setSelectedAssignmentId(assignmentId);
    setAssessment(null);
    setSubmissionNotice('');
    const assignment = assignments.find((item) => item.id === assignmentId);
    const target = readExerciseTarget(assignment);
    if (target) {
      setExerciseNotes(target.notes.join(', '));
      setTargetTempo(target.tempo_bpm || 90);
      setInstrument(target.instrument || 'guitar');
      setExerciseType(target.exercise_type || 'scale');
    }
  }

  async function submitAttempt() {
    if (!selectedAssignmentId || !userId || !assessment || submitting) return;
    setSubmitting(true);
    setError('');
    setSubmissionNotice('');
    try {
      const duration = Math.max(0, Math.round(Number(analysis?.duration_seconds || 0)));
      await createPracticeSession({
        student_id: userId,
        assignment_id: selectedAssignmentId,
        duration_seconds: duration,
        tempo_bpm: Number(targetTempo),
        focus: (LEARNING_INSTRUMENTS.find((item) => item.id === instrument)?.label || instrument) + ' exercise assessment',
        notes: 'Submitted instrument exercise attempt for teacher review.',
        metrics: {
          source: 'multi-instrument-exercise-assessment',
          instrument,
          exercise_type: exerciseType,
          pitch_reference: 'concert',
          assessment_mode: 'automated_signal_estimate',
          expected_notes: exerciseNotes.split(',').map((note) => note.trim()).filter(Boolean),
          target_tempo_bpm: Number(targetTempo),
          exercise_assessment: assessment,
          audio_stored: false,
        },
      });
      await submitAssignment(selectedAssignmentId, { student_id: userId, practice_seconds: duration });
      setSubmissionNotice('Your exercise attempt and assessment have been submitted to your teacher.');
      if (onRefresh) await onRefresh();
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || requestError.message || 'Could not submit this attempt.');
    } finally {
      setSubmitting(false);
    }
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
            <Typography variant="h5" fontWeight={950}>Instrument audio analysis</Typography>
            <Typography variant="body2" color="text.secondary">Upload a short, clean single-note WAV recording for any of the eight instruments to estimate detected notes and note onsets.</Typography>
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
          <Divider />
          {assignments.filter((item) => item.status === 'published').length > 0 && (
            <TextField select fullWidth size="small" label="Submit against classroom assignment (optional)" value={selectedAssignmentId} onChange={(event) => chooseAssignment(event.target.value)}>
              <MenuItem value="">Personal practice (not submitted)</MenuItem>
              {assignments.filter((item) => item.status === 'published').map((item) => <MenuItem key={item.id} value={item.id}>{item.title} · {item.classroom_name}</MenuItem>)}
            </TextField>
          )}
          <Typography variant="subtitle1" fontWeight={900}>Assess an instrument exercise</Typography>
          <TextField select fullWidth size="small" label="Instrument" value={instrument} onChange={(event) => setInstrument(event.target.value)}>
            {LEARNING_INSTRUMENTS.map((item) => <MenuItem key={item.id} value={item.id}>{item.label}</MenuItem>)}
          </TextField>
          <TextField select fullWidth size="small" label="Exercise type" value={exerciseType} onChange={(event) => setExerciseType(event.target.value)}>
            <MenuItem value="technique">Technique</MenuItem><MenuItem value="scale">Scale</MenuItem><MenuItem value="arpeggio">Arpeggio / chord tones</MenuItem><MenuItem value="rhythm">Rhythm</MenuItem><MenuItem value="ear">Ear training</MenuItem>
          </TextField>
          <Typography variant="body2" color="text.secondary">Enter one expected sounding note per beat in concert pitch. Example: C4, D4, E4, G4. The first detected onset anchors the sequence. For piano, record one note at a time; full chords and polyphonic passages are not graded.</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField fullWidth size="small" label="Expected concert-pitch notes (comma-separated)" value={exerciseNotes} onChange={(event) => setExerciseNotes(event.target.value)} />
            <TextField size="small" type="number" label="Target BPM" value={targetTempo} onChange={(event) => setTargetTempo(event.target.value)} inputProps={{ min: 40, max: 240 }} sx={{ minWidth: { sm: 130 } }} />
          </Stack>
          <Button variant="outlined" disabled={!file || loading} onClick={runExerciseAssessment} sx={{ alignSelf: 'flex-start', fontWeight: 900, minHeight: 42 }}>{loading ? 'Assessing…' : 'Assess exercise'}</Button>
          {assessment && (
            <Stack spacing={1.5}>
              <Typography variant="h6" fontWeight={950}>Exercise feedback</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1}>
                <Chip color={assessment.pitch_accuracy_percent >= 80 ? 'success' : 'default'} label={'Note match: ' + assessment.pitch_accuracy_percent + '%'} />
                <Chip label={'Matched: ' + assessment.matched_note_count + '/' + assessment.expected_note_count} />
                <Chip label={assessment.timing_consistency_ms == null ? 'Timing: insufficient data' : 'Timing variation: ' + assessment.timing_consistency_ms + ' ms'} />
              </Stack>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" aria-label="Exercise assessment results">
                  <TableHead><TableRow><TableCell>Step</TableCell><TableCell>Expected</TableCell><TableCell>Detected</TableCell><TableCell>Result</TableCell><TableCell>Timing</TableCell></TableRow></TableHead>
                  <TableBody>{assessment.note_results.map((item) => <TableRow key={item.index}><TableCell>{item.index}</TableCell><TableCell>{item.expected_note}</TableCell><TableCell>{item.detected_note || 'Not detected'}</TableCell><TableCell>{item.matched ? 'Match' : 'Check note'}</TableCell><TableCell>{item.timing_error_ms == null ? '—' : item.timing_error_ms + ' ms'}</TableCell></TableRow>)}</TableBody>
                </Table>
              </Box>
              {assessment.recommendations.map((item, index) => <Alert key={index} severity="info">{item}</Alert>)}
              {assessment.scoring_notes.map((item, index) => <Typography key={index} variant="caption" color="text.secondary">• {item}</Typography>)}
            </Stack>
          )}
          {selectedAssignmentId && assessment && (
            <Stack spacing={1}>
              <Button variant="contained" disabled={submitting || !userId} onClick={submitAttempt} sx={{ alignSelf: 'flex-start', fontWeight: 900, minHeight: 44 }}>
                {submitting ? 'Submitting…' : 'Submit attempt to teacher'}
              </Button>
              {submissionNotice && <Alert severity="success">{submissionNotice}</Alert>}
            </Stack>
          )}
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
                  <Table size="small" aria-label="Detected instrument notes">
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
