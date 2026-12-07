import { franjaTerminada } from './schedule';
import type { Course, ISODate, Slot } from './types';

export type OrdenCursos = 'nombre' | 'horario';

const colator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

/** Orden alfanumérico natural: "3° B" antes que "10° A"; sin distinguir mayúsculas ni tildes. */
export function compararNombres(a: string, b: string): number {
  return colator.compare(a.trim(), b.trim());
}

/** Clave del primer horario de la semana (lunes primero) entre las franjas vigentes o futuras, o null si no hay. */
export function primerHorario(slots: Slot[], hoy: ISODate): string | null {
  const claves = slots.filter((s) => !franjaTerminada(s, hoy)).map((s) => `${s.diaSemana}|${s.horaInicio}`);
  if (claves.length === 0) return null;
  return claves.sort()[0];
}

function compararHorario(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1; // los cursos sin horario, al final
  if (b === null) return -1;
  return a < b ? -1 : 1;
}

/**
 * Ordena cursos por nombre (desempata por horario) o por horario (desempata por nombre).
 * `slotsDe` da las franjas de cada curso (vacío si todavía no cargaron).
 */
export function ordenarCursos<T extends Pick<Course, 'id' | 'nombre'>>(
  cursos: T[],
  orden: OrdenCursos,
  slotsDe: (id: string) => Slot[],
  hoy: ISODate,
): T[] {
  const horario = new Map(cursos.map((c) => [c.id, primerHorario(slotsDe(c.id), hoy)]));
  return [...cursos].sort((a, b) => {
    const porNombre = compararNombres(a.nombre, b.nombre);
    const porHorario = compararHorario(horario.get(a.id) ?? null, horario.get(b.id) ?? null);
    return orden === 'nombre' ? porNombre || porHorario : porHorario || porNombre;
  });
}
