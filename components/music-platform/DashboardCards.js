import React from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';

export function StatCard({ label, value, helper }) {
  return (
    <Card sx={{ border: { xs: '3px solid var(--brutal-ink, #111)', sm: '4px solid var(--brutal-ink, #111)' }, boxShadow: { xs: '4px 4px 0 var(--brutal-ink, #111)', sm: '8px 8px 0 var(--brutal-ink, #111)' }, bgcolor: 'white', height: '100%', minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Typography variant="overline" sx={{ fontWeight: 950, color: 'var(--brutal-ink, #111)' }}>{label}</Typography>
        <Typography variant="h3" sx={{ fontSize: { xs: '1.6rem', sm: '2rem' }, fontWeight: 950, lineHeight: 1, my: 1, overflowWrap: 'anywhere' }}>{value ?? 0}</Typography>
        {helper && <Typography sx={{ fontWeight: 800, color: 'text.secondary' }}>{helper}</Typography>}
      </CardContent>
    </Card>
  );
}

export function ClassroomCard({ classroom, role }) {
  return (
    <Card sx={{ width: '100%', minWidth: 0, border: '3px solid var(--brutal-ink, #111)', boxShadow: { xs: '4px 4px 0 var(--brutal-ink, #111)', sm: '6px 6px 0 var(--brutal-ink, #111)' }, bgcolor: 'white', boxSizing: 'border-box' }}>
      <CardContent>
        <Stack spacing={1}>
          <Typography variant="h5" sx={{ fontWeight: 950 }}>{classroom.name}</Typography>
          <Typography sx={{ fontWeight: 800 }}>{classroom.instrument || 'All instruments'} · {classroom.status}</Typography>
          {role === 'teacher' && <Typography sx={{ fontWeight: 800 }}>{classroom.enrolled_students ?? classroom.enrolledStudents ?? 0} active students</Typography>}
          <Box sx={{ display: 'inline-flex', alignSelf: 'flex-start', px: 1.5, py: 0.75, bgcolor: 'var(--brutal-yellow, #ffd400)', border: '2px solid var(--brutal-ink, #111)', fontWeight: 950 }}>
            {((classroom.price_cents ?? classroom.priceCents ?? 0) / 100).toFixed(2)} {(classroom.currency || 'eur').toUpperCase()}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function DashboardGrid({ role = 'student', counts = {}, classrooms = [], analytics = {}, showClassrooms = false }) {
  const stats = role === 'teacher'
    ? [
      { label: 'Classrooms', value: counts.teacher_classrooms ?? classrooms.length, helper: 'Classes you manage' },
      { label: 'Active students', value: analytics.active_students, helper: 'Enrolled across your classrooms' },
      { label: 'Assignments', value: counts.teacher_assignments, helper: 'Draft or published' },
      { label: 'To review', value: analytics.pending_submissions, helper: 'Student submissions' },
    ]
    : [
      { label: 'Classrooms', value: counts.student_classrooms ?? classrooms.length, helper: 'Classes you attend' },
      { label: 'Assignments', value: analytics.assigned_assignments, helper: 'Published for your classes' },
      { label: 'Practice hours', value: (Number(analytics.practice_seconds || 0) / 3600).toFixed(1), helper: 'Total logged practice' },
      { label: 'Practice sessions', value: analytics.sessions_this_week, helper: 'This week' },
    ];

  return (
    <Stack spacing={2} sx={{ width: '100%', minWidth: 0 }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, gap: {xs:1.5,sm:2}, minWidth: 0 }}>
        {stats.map((stat) => (
          <Box key={stat.label} sx={{ minWidth: 0 }}>
            <StatCard label={stat.label} value={stat.value} helper={stat.helper} />
          </Box>
        ))}
      </Box>

      {showClassrooms && <Box>
        <Typography variant="h4" sx={{ fontWeight: 950, mb: 2 }}>Classrooms</Typography>
        <Box sx={{ display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",sm:"repeat(2,minmax(0,1fr))",md:"repeat(3,minmax(0,1fr))"},gap:{xs:2,sm:3},minWidth:0 }}>
          {classrooms.length ? classrooms.map((classroom) => (
            <Box key={classroom.id} sx={{ minWidth: 0 }}>
              <ClassroomCard classroom={classroom} role={role} />
            </Box>
          )) : (
            <Box sx={{gridColumn:"1 / -1"}}>
              <Card sx={{ border: '3px dashed var(--brutal-ink, #111)', bgcolor: 'white' }}>
                <CardContent>
                  <Typography sx={{ fontWeight: 900 }}>{role === 'teacher' ? 'Create your first classroom to assign exercises.' : 'Find and join a classroom below to start learning.'}</Typography>
                </CardContent>
              </Card>
            </Box>
          )}
        </Box>
      </Box>}
    </Stack>
  );
}
