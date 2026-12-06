import { Box, ButtonBase, IconButton, Stack, Typography } from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { endOfMonth, format, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { addDaysISO, isoWeekday, parseDate, toISODate } from '../domain/dates';
import type { ISODate } from '../domain/types';

export interface MarcaDia {
  color: string;
  /** Relleno = clase pasada (registrada o pendiente); contorno = clase futura. */
  relleno: boolean;
  titulo: string;
}

import { moverMes, type Mes } from './marcas';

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
}: {
  mes: Mes;
  onMes: (m: Mes) => void;
  marcas: Record<ISODate, MarcaDia[]>;
  hoy: ISODate;
  onDia?: (fecha: ISODate) => void;
  compacto?: boolean;
  minMes?: Mes;
  maxMes?: Mes;
}) {
  const primero = toISODate(startOfMonth(parseDate(`${mes}-01`)));
  const ultimo = toISODate(endOfMonth(parseDate(primero)));
  const celdas: (ISODate | null)[] = Array(isoWeekday(primero) - 1).fill(null);
  for (let f = primero; f <= ultimo; f = addDaysISO(f, 1)) celdas.push(f);

  const tam = compacto ? 32 : 44;

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 1 }}>
        <IconButton size="small" aria-label="Mes anterior" disabled={!!minMes && mes <= minMes} onClick={() => onMes(moverMes(mes, -1))}>
          <ChevronLeft />
        </IconButton>
        <Typography sx={{ flexGrow: 1, textAlign: 'center', fontWeight: 600, textTransform: 'capitalize' }}>
          {format(parseDate(primero), 'MMMM yyyy', { locale: es })}
        </Typography>
        <IconButton size="small" aria-label="Mes siguiente" disabled={!!maxMes && mes >= maxMes} onClick={() => onMes(moverMes(mes, 1))}>
          <ChevronRight />
        </IconButton>
      </Stack>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', rowGap: 0.5, justifyItems: 'center' }}>
        {INICIALES.map((d, i) => (
          <Typography key={i} variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {d}
          </Typography>
        ))}
        {celdas.map((f, i) => {
          if (!f) return <Box key={`v${i}`} />;
          const ms = marcas[f] ?? [];
          const principal = ms[0];
          const clickable = !!onDia && ms.length > 0;
          return (
            <ButtonBase
              key={f}
              disabled={!clickable}
              onClick={() => onDia?.(f)}
              title={ms.map((m) => m.titulo).join('\n') || undefined}
              aria-label={ms.length ? `${f}: ${ms.map((m) => m.titulo).join(', ')}` : undefined}
              data-fecha={f}
              sx={{ width: tam, height: tam, borderRadius: '50%', flexDirection: 'column', position: 'relative' }}
            >
              <Box
                sx={{
                  width: tam - 6,
                  height: tam - 6,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: compacto ? 12 : 14,
                  fontWeight: f === hoy ? 800 : 400,
                  bgcolor: principal?.relleno ? principal.color : 'transparent',
                  color: principal?.relleno ? 'white' : 'text.primary',
                  border: principal && !principal.relleno ? '2px solid' : f === hoy ? '2px solid' : 'none',
                  borderColor: principal && !principal.relleno ? principal.color : 'text.primary',
                  outline: f === hoy && principal ? '2px solid' : 'none',
                  outlineColor: 'text.primary',
                  outlineOffset: 1,
                }}
              >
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
