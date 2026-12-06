import { addDaysISO, isoWeekday, maxDate, minDate } from './dates';
import type { Clase, ClaseExtra, Course, ISODate, Receso, SessionDoc, Slot } from './types';

export function sessionKey(fecha: ISODate, slotId: string): string {
  return `${fecha}__${slotId}`;
}

export function extraKey(extra: Pick<ClaseExtra, 'fecha' | 'id'>): string {
  return `${extra.fecha}__extra_${extra.id}`;
}

export function enReceso(fecha: ISODate, recesos: Pick<Receso, 'desde' | 'hasta'>[]): boolean {
  return recesos.some((r) => r.desde <= fecha && fecha <= r.hasta);
}

interface ExpandirParams {
  course: Pick<Course, 'fechaInicio' | 'fechaFin'>;
  slots: Slot[];
  sessions: SessionDoc[];
  /** Clases puntuales fuera del horario semanal. */
  extras?: ClaseExtra[];
  /** Recesos (para todos los cursos): sus clases no existen, ni previstas ni dadas. */
  recesos?: Pick<Receso, 'desde' | 'hasta'>[];
  /** Límite inferior opcional (inclusive). */
  desde?: ISODate;
  /** Límite superior opcional (inclusive). */
  hasta?: ISODate;
}

/**
 * Calcula las clases de un curso: expande cada franja horaria dentro de su vigencia
 * (recortada a las fechas del curso) y le une el registro de cada día si existe.
 * Los registros guardan su propia hora y duración, que tienen prioridad sobre la regla.
 * Los registros que ya no corresponden a ninguna regla (franjas modificadas o borradas)
 * se conservan igual: nunca se pierde lo registrado.
 * Las clases que caen en un receso se excluyen (sus registros quedan guardados por si se borra el receso).
 */
export function expandirClases({ course, slots, sessions, extras = [], recesos = [], desde, hasta }: ExpandirParams): Clase[] {
  const inicio = desde ? maxDate(course.fechaInicio, desde) : course.fechaInicio;
  const fin = hasta ? minDate(course.fechaFin, hasta) : course.fechaFin;

  const porKey = new Map<string, Clase>();

  for (const slot of slots) {
    const s = slot.vigenteDesde ? maxDate(inicio, slot.vigenteDesde) : inicio;
    const e = slot.vigenteHasta ? minDate(fin, slot.vigenteHasta) : fin;
    if (s > e) continue;
    const offset = (slot.diaSemana - isoWeekday(s) + 7) % 7;
    for (let fecha = addDaysISO(s, offset); fecha <= e; fecha = addDaysISO(fecha, 7)) {
      const key = sessionKey(fecha, slot.id);
      porKey.set(key, {
        key,
        fecha,
        horaInicio: slot.horaInicio,
        duracionMin: slot.duracionMin,
        origen: 'regla',
        slotId: slot.id,
        doc: null,
      });
    }
  }

  for (const extra of extras) {
    if (desde && extra.fecha < desde) continue;
    if (hasta && extra.fecha > hasta) continue;
    const key = extraKey(extra);
    porKey.set(key, {
      key,
      fecha: extra.fecha,
      horaInicio: extra.horaInicio,
      duracionMin: extra.duracionMin,
      origen: 'extra',
      slotId: null,
      doc: null,
    });
  }

  for (const doc of sessions) {
    if (desde && doc.fecha < desde) continue;
    if (hasta && doc.fecha > hasta) continue;
    porKey.set(doc.id, {
      key: doc.id,
      fecha: doc.fecha,
      horaInicio: doc.horaInicio,
      duracionMin: doc.duracionMin,
      origen: doc.origen,
      slotId: doc.slotId,
      doc,
    });
  }

  const clases = [...porKey.values()];
  return (recesos.length ? clases.filter((c) => !enReceso(c.fecha, recesos)) : clases).sort(compararClases);
}

export function compararClases(a: Clase, b: Clase): number {
  if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1;
  if (a.horaInicio !== b.horaInicio) return a.horaInicio < b.horaInicio ? -1 : 1;
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

/**
 * Divide una franja para cambiar el horario a partir de una fecha sin tocar el pasado:
 * la franja vieja termina el día anterior y la nueva empieza en `desde`.
 */
export function dividirFranja(
  slot: Slot,
  desde: ISODate,
  cambios: Pick<Slot, 'diaSemana' | 'horaInicio' | 'duracionMin'>,
): { anterior: Slot; nueva: Omit<Slot, 'id'> } {
  return {
    anterior: { ...slot, vigenteHasta: addDaysISO(desde, -1) },
    nueva: { ...cambios, vigenteDesde: desde, vigenteHasta: slot.vigenteHasta },
  };
}

/** La franja ya no genera clases a partir de `hoy`. */
export function franjaTerminada(slot: Slot, hoy: ISODate): boolean {
  return slot.vigenteHasta !== null && slot.vigenteHasta < hoy;
}
