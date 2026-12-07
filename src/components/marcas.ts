import { addMonths, format } from 'date-fns';
import type { MarcaDia } from './MonthCalendar';
import { formatFecha, parseDate } from '../domain/dates';
import { CAUSAS_AUSENCIA_DOCENTE, COLOR_ESTADO, MOTIVOS_SUSPENSION } from '../domain/labels';
import type { Clase, ISODate } from '../domain/types';

/** Mes como 'yyyy-MM'. */
export type Mes = string;

export const mesDe = (fecha: ISODate): Mes => fecha.slice(0, 7);
export const moverMes = (mes: Mes, n: number): Mes => format(addMonths(parseDate(`${mes}-01`), n), 'yyyy-MM');

/** Cómo se pinta una clase en un calendario según su estado. */
export function marcaDeClase(c: Clase, hoy: ISODate, colorFutura: string): MarcaDia {
  const m = marcaSinNota(c, hoy, colorFutura);
  return c.doc?.observaciones ? { ...m, nota: true, titulo: `${m.titulo} · con observación` } : m;
}

function marcaSinNota(c: Clase, hoy: ISODate, colorFutura: string): MarcaDia {
  const doc = c.doc;
  const extra = c.origen === 'extra' ? ' (clase extra)' : '';
  if (doc?.estado === 'movida')
    return {
      color: COLOR_ESTADO.suspendida,
      relleno: false,
      titulo: `${c.horaInicio} movida${doc.movidaA ? ` al ${formatFecha(doc.movidaA, 'dd/MM')}` : ''}`,
    };
  if (doc?.estado === 'dada') return { color: COLOR_ESTADO.dada, relleno: true, titulo: `${c.horaInicio} clase dada${extra}` };
  if (doc?.estado === 'docenteAusente')
    return {
      color: COLOR_ESTADO.docenteAusente,
      relleno: true,
      titulo: `${c.horaInicio} docente ausente${doc.causaAusenciaDocente ? ` (${CAUSAS_AUSENCIA_DOCENTE[doc.causaAusenciaDocente].toLowerCase()})` : ''}`,
    };
  if (doc?.estado === 'suspendida')
    return {
      color: COLOR_ESTADO.suspendida,
      relleno: true,
      titulo: `${c.horaInicio} ${doc.motivoSuspension ? MOTIVOS_SUSPENSION[doc.motivoSuspension].toLowerCase() : 'suspendida'}`,
    };
  if (c.fecha <= hoy) return { color: COLOR_ESTADO.pendiente, relleno: true, titulo: `${c.horaInicio} sin registrar${extra}` };
  return { color: colorFutura, relleno: false, titulo: `${c.horaInicio} próxima clase${extra}` };
}
