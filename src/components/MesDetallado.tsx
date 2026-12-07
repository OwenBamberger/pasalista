import { Box, ButtonBase, Typography } from '@mui/material';
import type { ClaseDeCurso } from '../data/useClases';
import { celdasDelMes } from '../domain/calendarViews';
import type { ISODate } from '../domain/types';

const INICIALES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/**
 * Un mes con las clases de todos los cursos: en pantallas anchas, cada clase con su hora y curso;
 * en el celular, un punto de color por clase. Tocar un día abre su detalle.
 */
export default function MesDetallado({
  mes,
  clases,
  hoy,
  sombreado,
  onDia,
}: {
  mes: string;
  clases: ClaseDeCurso[];
  hoy: ISODate;
  sombreado: (fecha: ISODate) => boolean;
  onDia: (fecha: ISODate) => void;
}) {
  const porDia = new Map<ISODate, ClaseDeCurso[]>();
  for (const c of clases) {
    if (c.doc?.estado === 'movida' || !c.fecha.startsWith(mes)) continue;
    const l = porDia.get(c.fecha) ?? [];
    l.push(c);
    porDia.set(c.fecha, l);
  }
  for (const l of porDia.values()) l.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

  return (
    <Box data-testid="vista-mes">
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', mb: 0.5 }}>
        {INICIALES.map((d, i) => (
          <Typography key={i} variant="caption" color="text.secondary" sx={{ textAlign: 'center', fontWeight: 600 }}>
            {d}
          </Typography>
        ))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.5 }}>
        {celdasDelMes(mes).map((f, i) => {
          if (!f) return <Box key={i} />;
          const delDia = porDia.get(f) ?? [];
          const resumen = delDia.map((c) => `${c.horaInicio} ${c.course.nombre}`).join(', ');
          return (
            <ButtonBase
              key={f}
              onClick={() => onDia(f)}
              aria-label={`${Number(f.slice(8))}${delDia.length ? `: ${resumen}` : ''}`}
              data-fecha={f}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'flex-start',
                minHeight: { xs: '3.25rem', sm: '6.5rem' },
                p: 0.5,
                borderRadius: 1,
                border: 1,
                borderColor: f === hoy ? 'primary.main' : 'divider',
                bgcolor: sombreado(f) ? 'rgba(144,164,174,0.25)' : 'background.paper',
                minWidth: 0,
                textAlign: 'left',
              }}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: f === hoy ? 800 : 500, color: f === hoy ? 'primary.main' : 'text.primary', lineHeight: 1.4, px: 0.25 }}
              >
                {Number(f.slice(8))}
              </Typography>
              {/* Celular: puntos */}
              <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexWrap: 'wrap', gap: '3px', px: 0.25 }}>
                {delDia.slice(0, 6).map((c) => (
                  <Box
                    key={`${c.course.id}/${c.key}`}
                    sx={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      bgcolor: c.fecha <= hoy ? c.course.color : 'transparent',
                      border: c.fecha <= hoy ? 'none' : '1.5px solid',
                      borderColor: c.course.color,
                      boxSizing: 'border-box',
                    }}
                  />
                ))}
              </Box>
              {/* Pantallas anchas: hora y curso */}
              <Box sx={{ display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                {delDia.slice(0, 3).map((c) => (
                  <Box
                    key={`${c.course.id}/${c.key}`}
                    sx={{
                      fontSize: '0.6875rem',
                      lineHeight: 1.35,
                      px: 0.5,
                      borderRadius: 0.75,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      bgcolor: c.fecha <= hoy ? c.course.color : 'transparent',
                      color: c.fecha <= hoy ? 'white' : 'text.primary',
                      border: '1px solid',
                      borderColor: c.course.color,
                    }}
                  >
                    {c.horaInicio} {c.course.nombre}
                  </Box>
                ))}
                {delDia.length > 3 && (
                  <Typography variant="caption" color="text.secondary" sx={{ px: 0.5, lineHeight: 1.2 }}>
                    +{delDia.length - 3} más
                  </Typography>
                )}
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}
