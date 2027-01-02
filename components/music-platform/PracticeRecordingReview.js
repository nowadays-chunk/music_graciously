import React, { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, FormControlLabel, Checkbox, LinearProgress, Stack, Typography } from '@mui/material';
import { createPracticeSession } from '../../lib/musicGraciouslyApi';

export default function PracticeRecordingReview({ userId }) {
  const [recording, setRecording] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [selfChecks, setSelfChecks] = useState({ timing: false, cleanNotes: false, steadyPosture: false });
  const [focus, setFocus] = useState('Song performance');
  const [feedback, setFeedback] = useState(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const urlRef = useRef('');

  useEffect(() => {
    if (!recording) return undefined;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  async function startRecording() {
    setFeedback(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setFeedback({ type: 'error', text: 'Audio recording is not supported in this browser. Try a current version of Chrome, Edge, Firefox or Safari over HTTPS.' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      streamRef.current = stream;
      chunksRef.current = [];
      const preferred = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(blob);
        setAudioUrl(urlRef.current);
        setMimeType(blob.type);
        if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };
      recorder.start(250);
      setSeconds(0);
      setAudioUrl('');
      setRecording(true);
    } catch (error) {
      setFeedback({ type: 'error', text: error.name === 'NotAllowedError' ? 'Microphone access was denied. Allow microphone access in your browser to record.' : (error.message || 'Could not start recording.') });
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    setRecording(false);
  }

  async function saveReview() {
    if (!userId || !audioUrl || seconds < 1) return;
    setSaving(true);
    setFeedback(null);
    try {
      await createPracticeSession({
        student_id: userId,
        duration_seconds: seconds,
        focus,
        notes: 'Recorded a performance review. Self-checks: ' + Object.entries(selfChecks).filter(([, value]) => value).map(([key]) => key).join(', '),
        metrics: {
          source: 'browser-practice-recording',
          recording_seconds: seconds,
          recording_mime_type: mimeType,
          recording_saved_locally: true,
          self_assessment: selfChecks,
          assessment_mode: 'student-self-review',
        },
      });
      setFeedback({ type: 'success', text: 'Your practice review has been added to your learning history. The audio itself remains in this browser session and was not uploaded.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error?.response?.data?.detail || error.message || 'Could not save practice review.' });
    } finally {
      setSaving(false);
    }
  }

  const time = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');

  return (
    <Card sx={{ border: '2px solid #252525', borderRadius: 3, boxShadow: '0 8px 24px rgba(20,20,20,.06)' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="overline" fontWeight={900} letterSpacing={1.4} color="#8a5a00">PERFORMANCE REVIEW STUDIO</Typography>
            <Typography variant="h5" fontWeight={950}>Record. Listen. Improve.</Typography>
            <Typography variant="body2" color="text.secondary">Capture a short take, listen back, and assess your timing and note clarity. Your recording stays local to this browser session.</Typography>
          </Box>
          {feedback && <Alert severity={feedback.type} onClose={() => setFeedback(null)}>{feedback.text}</Alert>}
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" gap={1}>
            <Typography variant="h2" fontWeight={950} sx={{ fontVariantNumeric: 'tabular-nums' }}>{time}</Typography>
            <Chip color={recording ? 'error' : audioUrl ? 'success' : 'default'} label={recording ? 'Recording' : audioUrl ? 'Take ready' : 'Ready'} sx={{ fontWeight: 900, alignSelf: { xs: 'flex-start', sm: 'center' } }} />
          </Stack>
          {recording && <LinearProgress />}
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
            <Button variant="contained" onClick={startRecording} disabled={recording || saving} sx={{ minHeight: 48, fontWeight: 900, bgcolor: '#242424' }}>Start recording</Button>
            <Button variant="outlined" onClick={stopRecording} disabled={!recording} sx={{ minHeight: 48, fontWeight: 900 }}>Stop take</Button>
          </Stack>
          {audioUrl && <Box sx={{ p: 2, bgcolor: '#f7f3e9', borderRadius: 2 }}>
            <Typography fontWeight={900} mb={1}>Listen to your take</Typography>
            <audio controls src={audioUrl} style={{ width: '100%' }}>Your browser does not support audio playback.</audio>
            <Typography variant="caption" color="text.secondary">Audio format: {mimeType || 'browser default'} · {seconds} seconds</Typography>
          </Box>}
          <Typography fontWeight={900}>Self-review checklist</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} flexWrap="wrap" gap={1}>
            <FormControlLabel control={<Checkbox checked={selfChecks.timing} onChange={(event) => setSelfChecks((current) => ({ ...current, timing: event.target.checked }))} />} label="I stayed in time" />
            <FormControlLabel control={<Checkbox checked={selfChecks.cleanNotes} onChange={(event) => setSelfChecks((current) => ({ ...current, cleanNotes: event.target.checked }))} />} label="Notes sounded clean" />
            <FormControlLabel control={<Checkbox checked={selfChecks.steadyPosture} onChange={(event) => setSelfChecks((current) => ({ ...current, steadyPosture: event.target.checked }))} />} label="My technique felt relaxed" />
          </Stack>
          <Button variant="contained" disabled={!audioUrl || !userId || saving} onClick={saveReview} sx={{ minHeight: 48, fontWeight: 900, bgcolor: '#a66b08' }}>{saving ? 'Saving review…' : 'Save review to practice history'}</Button>
          <Typography variant="caption" color="text.secondary">This version records and stores practice metadata only. It does not claim automated pitch, rhythm or AI grading; the recording is not sent to the server.</Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
