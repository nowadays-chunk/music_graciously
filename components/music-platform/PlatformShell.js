import React from 'react';
import { Box, Container, Stack, Typography } from '@mui/material';

export default function PlatformShell({ title, subtitle, children, actions, userRole }) {
  return (
    <Box sx={{ minHeight: '100vh', width: '100%', overflowX: 'hidden', pt: 'max(var(--mg-header-height, 0px), 88px)', boxSizing:'border-box', bgcolor: 'var(--brutal-paper, #fffaf0)' }}>
      <Container maxWidth="xl" sx={{ pt: { xs: 4, sm: 5, md: 6 }, pb: { xs: 3, md: 6 }, px: { xs: 1.5, sm: 2 } }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ xs: 'center', md: 'flex-end' }} justifyContent="space-between" sx={{ mt: { xs: 1, md: 2 }, mb: 3, textAlign: { xs: 'center', md: 'left' } }}>
          <Box>
            <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', sm: '2.1rem', md: '2.6rem' }, lineHeight: 1.12, overflowWrap: 'anywhere', fontWeight: 950, color: 'var(--brutal-ink, #111)' }}>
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
