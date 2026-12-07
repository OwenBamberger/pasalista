import { Box, ButtonBase, IconButton, Stack, Typography } from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { endOfMonth, format, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { addDaysISO, isoWeekday, parseDate, toISODate } from '../domain/dates';
import type { ISODate } from '../domain/types';

import { moverMes, type Mes } from './marcas';

export interface MarcaDia {
  color: string;
  /** Relleno = clase pasada (registrada o pendiente); contorno = clase futura. */
  relleno: boolean;
  titulo: string;
  /** La clase tiene una observación: se marca con un punto chico arriba del número. */
  nota?: boolean;
}

const INICIALES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function MonthCalendar({
  mes,
  onMes,
  marcas,
  hoy,
  onDia,
  compacto = false,
  minMes,
  maxMes,
  sombreado,
  todosClickables = false,
}: {
  mes: Mes;
  /** Sin onMes no se muestran las flechas para cambiar de mes. */
  onMes?: (m: Mes) => void;
  marcas: Record<ISODate, MarcaDia[]>;
  hoy: ISODate;
  onDia?: (fecha: ISODate) => void;
  compacto?: boolean;
  minMes?: Mes;
  maxMes?: Mes;
  /** Días a sombrear (por ejemplo, las vacaciones). */
  sombreado?: (fecha: ISODate) => boolean;
  /** onDia también para días sin clases. */
  todosClickables?: boolean;
}) {
  const primero = toISODate(startOfMonth(parseDate(`${mes}-01`)));
  const ultimo = toISODate(endOfMonth(parseDate(primero)));
  const celdas: (ISODate | null)[] = Array(isoWeekday(primero) - 1).fill(null);
  for (let f = primero; f <= ultimo; f = addDaysISO(f, 1)) celdas.push(f);

  // En rem: crece con el tamaño de letra; en pantallas angostas las celdas se achican para que entren los 7 días.
  const tam = compacto ? '2rem' : '2.75rem';

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1 }}>
        {onMes && (
          <IconButton size="small" aria-label="Mes anterior" disabled={!!minMes && mes <= minMes} onClick={() => onMes(moverMes(mes, -1))}>
            <ChevronLeft />
          </IconButton>
        )}
        <Typography sx={{ flexGrow: 1, textAlign: 'center', fontWeight: 600, textTransform: 'capitalize' }}>
          {format(parseDate(primero), 'MMMM yyyy', { locale: es })}
        </Typography>
        {onMes && (
          <IconButton size="small" aria-label="Mes siguiente" disabled={!!maxMes && mes >= maxMes} onClick={() => onMes(moverMes(mes, 1))}>
            <ChevronRight />
          </IconButton>
        )}
      </Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', rowGap: 0.5, justifyItems: 'center' }}>
        {INICIALES.map((d, i) => (
          <Typography key={i} variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {d}
          </Typography>
        ))}
        {celdas.map((f, i) => {
          if (!f) return <Box key={`v${i}`} />;
          const ms = marcas[f] ?? [];
          const principal = ms[0];
          const clickable = !!onDia && (ms.length > 0 || todosClickables);
          const enSombra = sombreado?.(f) ?? false;
          return (
            <ButtonBase
              key={f}
              disabled={!clickable}
              onClick={() => onDia?.(f)}
              title={ms.map((m) => m.titulo).join('\n') || undefined}
              aria-label={ms.length ? `${f}: ${ms.map((m) => m.titulo).join(', ')}` : undefined}
              data-fecha={f}
              sx={{
                width: '100%',
                maxWidth: tam,
                aspectRatio: '1',
                borderRadius: enSombra ? 1 : '50%',
                flexDirection: 'column',
                position: 'relative',
                bgcolor: enSombra ? 'rgba(144,164,174,0.3)' : undefined,
              }}
            >
              <Box
                sx={{
                  width: 'calc(100% - 6px)',
                  height: 'calc(100% - 6px)',
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: compacto ? '0.75rem' : '0.875rem',
                  fontWeight: f === hoy ? 800 : 400,
                  bgcolor: principal?.relleno ? principal.color : 'transparent',
                  color: principal?.relleno ? 'white' : 'text.primary',
                  border: principal && !principal.relleno ? '2px solid' : f === hoy ? '2px solid' : 'none',
                  borderColor: principal && !principal.relleno ? principal.color : 'text.primary',
                  outline: f === hoy && principal ? '2px solid' : 'none',
                  outlineColor: 'text.primary',
                  outlineOffset: 1,
                  position: 'relative',
                }}
              >
                {principal?.nota && <PuntoObservacion />}
                {Number(f.slice(8))}
              </Box>
              {ms.length > 1 && (
                <Stack direction="row" spacing={0.25} sx={{ position: 'absolute', bottom: -2 }}>
                  {ms.slice(1, 4).map((m, j) => (
                    <Box key={j} sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: m.color }} />
                  ))}
                </Stack>
              )}
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

/** Punto chico arriba del número, del mismo color que el número (blanco sobre relleno). */
export function PuntoObservacion({ sx }: { sx?: object }) {
  return (
    <Box
      component="span"
      data-testid="punto-observacion"
      sx={{
        position: 'absolute',
        top: '16%',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '0.25rem',
        height: '0.25rem',
        borderRadius: '50%',
        bgcolor: 'currentColor',
        ...sx,
      }}
    />
  );
}
