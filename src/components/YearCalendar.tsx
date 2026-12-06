import { Box } from '@mui/material';
import MonthCalendar, { type MarcaDia } from './MonthCalendar';
import { moverMes, type Mes } from './marcas';
import type { ISODate } from '../domain/types';

/** Varios meses seguidos en grilla (vista anual). */
export default function YearCalendar({
  desde,
  hasta,
  marcas,
  hoy,
  onDia,
  sombreado,
  todosClickables,
}: {
  desde: Mes;
  hasta: Mes;
  marcas: Record<ISODate, MarcaDia[]>;
  hoy: ISODate;
  onDia?: (fecha: ISODate) => void;
  sombreado?: (fecha: ISODate) => boolean;
  todosClickables?: boolean;
}) {
  const meses: Mes[] = [];
  for (let m = desde; m <= hasta && meses.length < 24; m = moverMes(m, 1)) meses.push(m);
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 3 }}>
      {meses.map((m) => (
        <MonthCalendar
          key={m}
          mes={m}
          marcas={marcas}
          hoy={hoy}
          onDia={onDia}
          compacto
          sombreado={sombreado}
          todosClickables={todosClickables}
        />
      ))}
    </Box>
  );
}
