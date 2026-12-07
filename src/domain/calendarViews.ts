import { endOfMonth, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { addDaysISO, isoWeekday, parseDate, toISODate } from './dates';
import type { ISODate } from './types';

/** Lunes de la semana de esa fecha. */
export function lunesDe(fecha: ISODate): ISODate {
  return addDaysISO(fecha, 1 - isoWeekday(fecha));
}

/** Los 7 días (lunes a domingo) de la semana que empieza en `lunes`. */
export function diasDeSemana(lunes: ISODate): ISODate[] {
  return Array.from({ length: 7 }, (_, i) => addDaysISO(lunes, i));
}

/** Celdas de un mes ('yyyy-MM') para una grilla que empieza el lunes: null en los huecos. */
export function celdasDelMes(mes: string): (ISODate | null)[] {
  const primero = `${mes}-01`;
  const ultimo = toISODate(endOfMonth(parseDate(primero)));
  const celdas: (ISODate | null)[] = Array.from({ length: isoWeekday(primero) - 1 }, () => null);
  for (let f = primero; f <= ultimo; f = addDaysISO(f, 1)) celdas.push(f);
  while (celdas.length % 7) celdas.push(null);
  return celdas;
}

/** "7 al 13 de diciembre de 2026" o "28 de diciembre de 2026 al 3 de enero de 2027". */
export function etiquetaSemana(lunes: ISODate): string {
  const domingo = addDaysISO(lunes, 6);
  const d = (f: ISODate, patron: string) => format(parseDate(f), patron, { locale: es });
  if (lunes.slice(0, 7) === domingo.slice(0, 7)) return `${d(lunes, 'd')} al ${d(domingo, "d 'de' MMMM 'de' yyyy")}`;
  if (lunes.slice(0, 4) === domingo.slice(0, 4)) return `${d(lunes, "d 'de' MMMM")} al ${d(domingo, "d 'de' MMMM 'de' yyyy")}`;
  return `${d(lunes, "d 'de' MMMM 'de' yyyy")} al ${d(domingo, "d 'de' MMMM 'de' yyyy")}`;
}

/** "Diciembre 2026" */
export function etiquetaMes(mes: string): string {
  const t = format(parseDate(`${mes}-01`), 'MMMM yyyy', { locale: es });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
