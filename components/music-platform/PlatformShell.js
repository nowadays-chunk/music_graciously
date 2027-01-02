import React from 'react';
import Link from 'next/link';
import {useRouter} from 'next/router';
import { Box, Button, Container, Stack, Typography } from '@mui/material';

export default function PlatformShell({ title, subtitle, children, actions, userRole }) {
  const router=useRouter();
  const dashboardHref = userRole === 'teacher' ? '/dashboard/teacher' : '/dashboard/student';
  const navItems = ['teacher', 'student'].includes(userRole) ? [
    { href: dashboardHref, label: 'Dashboard' },
    { href: dashboardHref+'?section=assignments', label: 'Assignments' },
    { href: dashboardHref+'?section=tasks', label: 'Tasks' },
    { href: userRole === 'teacher' ? '/classrooms' : '/dashboard/student?section=classrooms', label: 'Classrooms' },
    { href: dashboardHref+'?section=calendar', label: 'Lessons' },
    { href: dashboardHref+'?section=messages', label: 'Messages' },
    { href: dashboardHref+'?section=settings', label: 'Settings' },
    { href: '/transcriber', label: 'Transcriber' },
  ] : [];

  return (
    <Box sx={{ minHeight: '100vh', width: '100%', overflowX: 'hidden', bgcolor: 'var(--brutal-paper, #fffaf0)' }}>
      <Box sx={{ borderBottom: '4px solid var(--brutal-ink, #111)', bgcolor: 'var(--brutal-yellow, #ffd400)' }}>
        <Container maxWidth="xl" sx={{ py: 2, px: { xs: 2, sm: 3 } }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'center', md: 'center' }} justifyContent="space-between">
            <Box>
              <Typography component={Link} href="/" variant="h5" sx={{ color: 'var(--brutal-ink, #111)', textDecoration: 'none', fontWeight: 950 }}>
                Music Graciously
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 800, color: 'var(--brutal-ink, #111)' }}>
                AI transcription, classrooms, score editing, and practice.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, width: { xs: '100%', md: 'auto' }, '& > a': { flex: { xs: '1 1 auto', md: '0 0 auto' }, minWidth: { xs: 'calc(50% - 8px)', sm: 'auto' } } }}>
              {navItems.map((item) => (
                <Button key={item.href} component={Link} href={item.href} variant="outlined" aria-current={router.asPath===item.href?'page':undefined} size="small" sx={{ bgcolor: 'white', border: '2px solid var(--brutal-ink, #111)', color: 'var(--brutal-ink, #111)', fontWeight: 900 }}>
                  {item.label}
                </Button>
              ))}
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: { xs: 2.5, sm: 4, md: 6 }, px: { xs: 1.5, sm: 2 } }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ xs: 'center', md: 'flex-end' }} justifyContent="space-between" sx={{ mb: 4, textAlign: { xs: 'center', md: 'left' } }}>
          <Box>
            <Typography variant="h1" sx={{ fontSize: { xs: '2rem', sm: '2.7rem', md: '4.5rem' }, lineHeight: { xs: 1.05, md: 0.95 }, overflowWrap: 'anywhere', fontWeight: 950, color: 'var(--brutal-ink, #111)' }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="h6" sx={{ mt: 2, maxWidth: 820, fontWeight: 800, color: 'var(--brutal-ink, #111)' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {actions}
        </Stack>
        {children}
      </Container>
    </Box>
  );
}
