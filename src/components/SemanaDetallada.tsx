import { Box, Chip, List, ListItemButton, ListItemIcon, ListItemText, Stack, Typography } from '@mui/material';
import BeachAccessOutlined from '@mui/icons-material/BeachAccessOutlined';
import { Link as RouterLink } from 'react-router';
import CourseAvatar from './CourseAvatar';
import EstadoChip from './EstadoChip';
import type { ClaseDeCurso } from '../data/useClases';
import { diasDeSemana } from '../domain/calendarViews';
import { capitalizar, formatFecha, rangoHorario } from '../domain/dates';
import { feriadoDe } from '../domain/feriados';
import type { ISODate, Receso } from '../domain/types';

/** La semana día por día, con cada clase, su horario, su estado y un acceso a la asistencia. */
export default function SemanaDetallada({
  lunes,
  clases,
  hoy,
  recesos,
}: {
  lunes: ISODate;
  clases: ClaseDeCurso[];
  hoy: ISODate;
  recesos: Receso[];
}) {
  return (
    <Stack spacing={1.5} data-testid="vista-semana">
      {diasDeSemana(lunes).map((f) => {
        const delDia = clases
          .filter((c) => c.fecha === f)
          .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio) || a.course.nombre.localeCompare(b.course.nombre));
        const receso = recesos.find((r) => r.desde <= f && f <= r.hasta);
        const feriado = feriadoDe(f);
        return (
          <Box key={f} data-fecha={f} sx={{ border: 1, borderColor: f === hoy ? 'primary.main' : 'divider', borderRadius: 2, overflow: 'hidden' }}>
            <Stack
              direction="row"
              sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, px: 2, py: 1, bgcolor: f === hoy ? 'rgba(31,111,92,0.08)' : 'action.hover' }}
            >
              <Typography sx={{ fontWeight: 600 }}>{capitalizar(formatFecha(f, 'EEEE d/MM'))}</Typography>
              {f === hoy && <Chip size="small" color="primary" label="Hoy" />}
              {feriado && (
                <Typography variant="caption" color="text.secondary">
                  Feriado: {feriado.nombre}
                </Typography>
              )}
            </Stack>
            {receso ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 2, py: 1.25 }}>
                <BeachAccessOutlined fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  {receso.nombre}: no hay clases.
                </Typography>
              </Stack>
            ) : delDia.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1.25 }}>
                Sin clases.
              </Typography>
            ) : (
              <List dense disablePadding>
                {delDia.map((c) => (
                  <ListItemButton
                    key={`${c.course.id}/${c.key}`}
                    component={RouterLink}
                    to={`/cursos/${c.course.id}/asistencia?clase=${encodeURIComponent(c.key)}`}
                    divider
                    sx={{ gap: 1, flexWrap: 'wrap' }}
                  >
                    <ListItemIcon sx={{ minWidth: 0 }}>
                      <CourseAvatar course={c.course} size={30} />
                    </ListItemIcon>
                    <ListItemText
                      primary={c.course.nombre}
                      secondary={`${rangoHorario(c.horaInicio, c.duracionMin)}${c.origen === 'extra' ? ' · clase extra' : ''}`}
                      sx={{ minWidth: 0, flex: '1 1 8rem' }}
                    />
                    <EstadoChip c={c} hoy={hoy} />
                  </ListItemButton>
                ))}
              </List>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
