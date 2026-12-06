import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

/** Contenedor estándar de página con título y acciones opcionales. */
export default function Page({
  titulo,
  acciones,
  children,
  maxWidth = 960,
}: {
  titulo?: ReactNode;
  acciones?: ReactNode;
  children: ReactNode;
  maxWidth?: number;
}) {
  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth, mx: 'auto' }}>
      {(titulo || acciones) && (
        <Stack direction="row" sx={{ alignItems: 'center', mb: 2, gap: 1, flexWrap: 'wrap' }}>
          {titulo && (
            <Typography component="h1" variant="h5" sx={{ fontWeight: 700, flexGrow: 1 }}>
              {titulo}
            </Typography>
          )}
          {acciones}
        </Stack>
      )}
      {children}
    </Box>
  );
}
