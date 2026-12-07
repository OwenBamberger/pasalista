import { Box, Stack, Typography } from '@mui/material';
import { COLOR_ESTADO } from '../domain/labels';
import { PuntoObservacion } from './MonthCalendar';

/** Referencias de colores de los calendarios de un curso. */
export default function Leyenda({ conReceso = true, color, conObservacion = false }: { conReceso?: boolean; color?: string; conObservacion?: boolean }) {
  const items = [
    { color: COLOR_ESTADO.dada, label: 'Dada' },
    { color: COLOR_ESTADO.pendiente, label: 'Sin registrar' },
    { color: COLOR_ESTADO.docenteAusente, label: 'Docente ausente' },
    { color: COLOR_ESTADO.suspendida, label: 'Paro / feriado' },
  ];
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, mt: 2, justifyContent: 'center' }}>
      {items.map((l) => (
        <Stack key={l.label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: l.color }} />
          <Typography variant="caption">{l.label}</Typography>
        </Stack>
      ))}
      {color && (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: '50%', border: 2, borderColor: color, boxSizing: 'border-box' }} />
          <Typography variant="caption">Próxima</Typography>
        </Stack>
      )}
      {conObservacion && (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: '50%', border: 1, borderColor: 'text.secondary', position: 'relative', boxSizing: 'border-box', color: 'text.primary' }}>
            <PuntoObservacion sx={{ top: '12%', width: 3, height: 3 }} />
          </Box>
          <Typography variant="caption">Con observación</Typography>
        </Stack>
      )}
      {conReceso && (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 12, height: 12, borderRadius: 0.5, bgcolor: 'rgba(144,164,174,0.5)' }} />
          <Typography variant="caption">Vacaciones</Typography>
        </Stack>
      )}
    </Stack>
  );
}
