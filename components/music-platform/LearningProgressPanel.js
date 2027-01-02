import React from 'react';
import { Box, Card, CardContent, Chip, Grid, LinearProgress, Stack, Typography } from '@mui/material';

const INSTRUMENT_LABELS = { guitar:'Guitar', piano:'Piano', violin:'Violin', bass:'Bass', trumpet:'Trumpet', saxophone:'Saxophone', ukulele:'Ukulele', 'double-bass':'Double Bass' };
const EXERCISE_LABELS = { interval:'Interval recognition', rhythm:'Rhythm dictation' };
const minutes = (seconds) => Math.round(Number(seconds || 0) / 60);

export default function LearningProgressPanel({ role, progress = {} }) {
  const instruments = Array.isArray(progress.by_instrument) ? progress.by_instrument : [];
  const ear = Array.isArray(progress.ear_training) ? progress.ear_training : [];
  const week = Array.isArray(progress.weekly_practice) ? progress.weekly_practice : [];
  const maxSeconds = Math.max(1, ...week.map((item) => Number(item.practice_seconds || 0)));
  const totalSeconds = instruments.reduce((sum, item) => sum + Number(item.practice_seconds || 0), 0);
  const totalSessions = instruments.reduce((sum, item) => sum + Number(item.sessions || 0), 0);
  return (
    <Card sx={{ border:'2px solid #252525', borderRadius:3, boxShadow:'0 8px 24px rgba(20,20,20,.06)' }}>
      <CardContent sx={{ p:{xs:2,sm:2.5} }}>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="overline" fontWeight={900} letterSpacing={1.4} color="#8a5a00">LEARNING ANALYTICS</Typography>
            <Typography variant="h5" fontWeight={950}>{role === 'teacher' ? 'Class learning progress' : 'Your learning progress'}</Typography>
            <Typography variant="body2" color="text.secondary">{role === 'teacher' ? 'Aggregated activity from students enrolled in your active classrooms.' : 'Practice history and assessed work recorded in your learning sessions.'}</Typography>
          </Box>
          <Grid container spacing={1.5}>
            <Grid item xs={6} md={3}><Box sx={{p:1.5,bgcolor:'#f7f3e9',borderRadius:2}}><Typography variant="caption">Practice time</Typography><Typography variant="h5" fontWeight={950}>{minutes(totalSeconds)} min</Typography></Box></Grid>
            <Grid item xs={6} md={3}><Box sx={{p:1.5,bgcolor:'#f7f3e9',borderRadius:2}}><Typography variant="caption">Instrument sessions</Typography><Typography variant="h5" fontWeight={950}>{totalSessions}</Typography></Box></Grid>
            <Grid item xs={6} md={3}><Box sx={{p:1.5,bgcolor:'#f7f3e9',borderRadius:2}}><Typography variant="caption">Ear-training sets</Typography><Typography variant="h5" fontWeight={950}>{ear.reduce((sum,x)=>sum+Number(x.sessions||0),0)}</Typography></Box></Grid>
            <Grid item xs={6} md={3}><Box sx={{p:1.5,bgcolor:'#f7f3e9',borderRadius:2}}><Typography variant="caption">Recorded days</Typography><Typography variant="h5" fontWeight={950}>{week.filter(x=>Number(x.sessions||0)>0).length}/7</Typography></Box></Grid>
          </Grid>
          <Box>
            <Typography fontWeight={900} mb={1}>Practice by instrument</Typography>
            {instruments.length === 0 ? <Typography variant="body2" color="text.secondary">Instrument-specific practice data will appear after sessions are saved.</Typography> : <Stack spacing={1.5}>
              {instruments.map((item) => <Box key={item.instrument}>
                <Stack direction="row" justifyContent="space-between" gap={1}><Typography fontWeight={800}>{INSTRUMENT_LABELS[item.instrument] || item.instrument}</Typography><Typography variant="body2" color="text.secondary">{minutes(item.practice_seconds)} min · {item.sessions} sessions</Typography></Stack>
                <LinearProgress variant="determinate" value={Math.min(100,Number(item.practice_seconds||0)/Math.max(1,...instruments.map(x=>Number(x.practice_seconds||0)))*100)} sx={{height:8,borderRadius:8}}/>
                {item.average_pitch_accuracy !== null && item.average_pitch_accuracy !== undefined && <Typography variant="caption" color="text.secondary">Average note-match accuracy: {item.average_pitch_accuracy}%</Typography>}
              </Box>)}
            </Stack>}
          </Box>
          <Box>
            <Typography fontWeight={900} mb={1}>Ear-training results</Typography>
            {ear.length === 0 ? <Typography variant="body2" color="text.secondary">No saved interval or rhythm sets yet.</Typography> : <Stack direction="row" gap={1} flexWrap="wrap">{ear.map((item)=><Chip key={item.exercise_type} label={(EXERCISE_LABELS[item.exercise_type]||item.exercise_type)+': '+item.average_accuracy+'% · '+item.sessions+' sets'} color="primary" variant="outlined"/>)}</Stack>}
          </Box>
          <Box>
            <Typography fontWeight={900} mb={1}>Last seven days</Typography>
            <Grid container spacing={1} alignItems="end">
              {week.map((item)=><Grid item xs key={item.date}>
                <Stack alignItems="center" spacing={.5}>
                  <Typography variant="caption">{minutes(item.practice_seconds)}m</Typography>
                  <Box sx={{width:'100%',height:72,display:'flex',alignItems:'end',bgcolor:'#f1eee7',borderRadius:1,overflow:'hidden'}}><Box sx={{width:'100%',height:Math.max(3,Number(item.practice_seconds||0)/maxSeconds*72),bgcolor:'#497b68'}}/></Box>
                  <Typography variant="caption">{new Date(item.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})}</Typography>
                </Stack>
              </Grid>)}
            </Grid>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
