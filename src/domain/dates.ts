import { addDays, format, getISODay, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import type { ISODate } from './types';

export function toISODate(d: Date): ISODate {
  return format(d, 'yyyy-MM-dd');
}

/** Interpreta `yyyy-MM-dd` como medianoche local (no UTC). */
export function parseDate(s: ISODate): Date {
  return parseISO(s);
}

export function todayISO(now: Date = new Date()): ISODate {
  return toISODate(now);
}

export function addDaysISO(s: ISODate, n: number): ISODate {
  return toISODate(addDays(parseDate(s), n));
}

/** Día de la semana ISO (1 = lunes … 7 = domingo). */
export function isoWeekday(s: ISODate): number {
  return getISODay(parseDate(s));
}

export function maxDate(a: ISODate, b: ISODate): ISODate {
  return a > b ? a : b;
}

export function minDate(a: ISODate, b: ISODate): ISODate {
  return a < b ? a : b;
}

export function formatFecha(s: ISODate, pattern = 'dd/MM/yyyy'): string {
  return format(parseDate(s), pattern, { locale: es });
}

/** Primera letra en mayúscula ("martes 03/11" → "Martes 03/11"). */
export function capitalizar(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "martes 10 de marzo de 2027" */
export function formatFechaLarga(s: ISODate): string {
  return format(parseDate(s), "EEEE d 'de' MMMM 'de' yyyy", { locale: es });
}

export const DIAS_SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export function nombreDia(diaSemana: number): string {
  return DIAS_SEMANA[diaSemana - 1] ?? '';
}

/** Hora en que termina una clase ("08:00" + 60 min → "09:00"; pasada la medianoche vuelve a 00). */
export function horaFin(horaInicio: string, duracionMin: number): string {
  const m = Number(horaInicio.slice(0, 2)) * 60 + Number(horaInicio.slice(3, 5)) + duracionMin;
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** "08:00 a 09:00" */
export function rangoHorario(horaInicio: string, duracionMin: number): string {
  return `${horaInicio} a ${horaFin(horaInicio, duracionMin)}`;
}

export function formatDuracion(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}
