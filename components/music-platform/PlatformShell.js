import React from 'react';
import { Box, Container, Stack, Typography } from '@mui/material';

export default function PlatformShell({ title, subtitle, children, actions, userRole }) {
  return (
    <Box sx={{ minHeight: '100vh', width: '100%', overflowX: 'hidden', pt: 'var(--mg-header-height, 80px)', boxSizing:'border-box', bgcolor: 'var(--brutal-paper, #fffaf0)' }}>
      <Container maxWidth="xl" sx={{ pt: { xs: 3, sm: 4, md: 5 }, pb: { xs: 3, md: 6 }, px: { xs: 1.5, sm: 2 } }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ xs: 'center', md: 'flex-end' }} justifyContent="space-between" sx={{ mb: 4, textAlign: { xs: 'center', md: 'left' } }}>
          <Box>
            <Typography variant="h1" sx={{ fontSize: { xs: '2rem', sm: '2.7rem', md: '4.5rem' }, lineHeight: 1.12, overflowWrap: 'anywhere', fontWeight: 950, color: 'var(--brutal-ink, #111)' }}>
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
