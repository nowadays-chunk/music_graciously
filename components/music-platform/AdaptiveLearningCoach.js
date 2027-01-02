import React, { useMemo } from 'react';
import { Alert, Box, Card, CardContent, Chip, Grid, Stack, Typography } from '@mui/material';

function recommendation(title, reason, action, priority = 'info') {
  return { title, reason, action, priority };
}

export function buildLearningRecommendations(role, dashboard = {}) {
  if (role === 'teacher') {
    const submissions = Array.isArray(dashboard.submissions) ? dashboard.submissions : [];
    const classrooms = Array.isArray(dashboard.classrooms) ? dashboard.classrooms : [];
    const pending = submissions.filter((item) => item.status === 'submitted');
    const withoutAssignments = classrooms.filter((room) => !room.assignments_count && !room.active_assignments);
    const results = [];
    if (pending.length) {
      results.push(recommendation(
        'Review submitted work',
        pending.length + ' submission' + (pending.length === 1 ? ' is' : 's are') + ' awaiting your review in the latest dashboard results.',
        'Open the Assignments workspace and leave targeted feedback.',
        'warning',
      ));
    }
    if (!classrooms.length) {
      results.push(recommendation('Set up your first classroom', 'No classrooms are currently listed in your teacher dashboard.', 'Create a classroom to organize students and publish lessons.', 'info'));
    } else {
      results.push(recommendation('Use focused weekly goals', 'Break each student’s next milestone into one technique goal and one musical application.', 'Add measurable goals to your next classroom assignment.', 'success'));
    }
    if (Number(dashboard.analytics?.student_practice_seconds || 0) === 0 && classrooms.length) {
      results.push(recommendation('Start a practice baseline', 'The dashboard currently reports no student practice time for your active classrooms.', 'Ask students to log a short baseline practice session this week.', 'info'));
    }
    return results.slice(0, 3);
  }

  const sessions = Array.isArray(dashboard.practiceSessions) ? dashboard.practiceSessions : [];
  const assignments = Array.isArray(dashboard.assignments) ? dashboard.assignments : [];
  const recent = sessions.slice(0, 7);
  const totalSeconds = recent.reduce((sum, item) => sum + Number(item.duration_seconds || 0), 0);
  const averageTempo = recent.map((item) => Number(item.tempo_bpm)).filter((value) => value > 0);
  const outstanding = assignments.filter((item) => !item.submission_id || ['returned', 'in_progress'].includes(item.submission_status));
  const results = [];

  if (!sessions.length) {
    results.push(recommendation('Build your first practice streak', 'Your dashboard has no recorded practice sessions yet, so start with a short, achievable baseline.', 'Try 10 minutes: warm up, practice one chord change, then log how it felt.', 'success'));
  } else if (totalSeconds < 900) {
    results.push(recommendation('Add a little more focused practice', 'Your latest recorded sessions total ' + Math.round(totalSeconds / 60) + ' minutes. A short, consistent session can build momentum.', 'Aim for one focused 15-minute session and record a specific goal.', 'success'));
  } else {
    results.push(recommendation('Keep your practice balanced', 'You have logged ' + Math.round(totalSeconds / 60) + ' minutes across your latest sessions.', 'Split your next session between technique, repertoire and a short reflection.', 'success'));
  }

  if (outstanding.length) {
    results.push(recommendation('Make progress on class assignments', outstanding.length + ' assignment' + (outstanding.length === 1 ? ' needs' : 's need') + ' attention in your dashboard.', 'Choose one assignment and practice its hardest section with the metronome.', 'warning'));
  }
  if (averageTempo.length) {
    const mean = Math.round(averageTempo.reduce((sum, value) => sum + value, 0) / averageTempo.length);
    results.push(recommendation('Train tempo with control', 'Your recent logged sessions average ' + mean + ' BPM. Clean timing matters more than speed.', 'Practice at a comfortable tempo, then increase by 3–5 BPM only after three clean repetitions.', 'info'));
  } else {
    results.push(recommendation('Find your comfortable tempo', 'No tempo has been recorded in your recent practice sessions.', 'Use the metronome to find a speed where every note sounds clear and even.', 'info'));
  }
  return results.slice(0, 3);
}

export default function AdaptiveLearningCoach({ role, dashboard }) {
  const recommendations = useMemo(() => buildLearningRecommendations(role, dashboard), [role, dashboard]);
  return (
    <Card sx={{ border: '2px solid #252525', borderRadius: 3, boxShadow: '0 8px 24px rgba(20,20,20,.06)' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="overline" fontWeight={900} letterSpacing={1.4} color="#8a5a00">ADAPTIVE LEARNING ENGINE</Typography>
            <Typography variant="h5" fontWeight={950}>{role === 'teacher' ? 'Teaching priorities' : 'Your next best steps'}</Typography>
            <Typography variant="body2" color="text.secondary">Recommendations are generated from the latest dashboard data and transparent practice rules — not invented progress or unverified AI analysis.</Typography>
          </Box>
          <Grid container spacing={1.5}>
            {recommendations.map((item, index) => (
              <Grid item xs={12} md={4} key={item.title}>
                <Box sx={{ height: '100%', p: 2, borderRadius: 2, bgcolor: '#f7f3e9', border: '1px solid #e6dece' }}>
                  <Stack spacing={1.25} height="100%">
                    <Chip size="small" color={item.priority} label={item.priority === 'warning' ? 'Needs attention' : item.priority === 'success' ? 'Recommended' : 'Next step'} sx={{ alignSelf: 'flex-start', fontWeight: 800 }} />
                    <Typography fontWeight={950}>{item.title}</Typography>
                    <Typography variant="body2" color="text.secondary">{item.reason}</Typography>
                    <Box sx={{ flexGrow: 1 }} />
                    <Typography variant="body2" fontWeight={800}>{item.action}</Typography>
                  </Stack>
                </Box>
              </Grid>
            ))}
          </Grid>
          {!recommendations.length && <Alert severity="info">More recommendations will appear when learning activity is available.</Alert>}
        </Stack>
      </CardContent>
    </Card>
  );
}
