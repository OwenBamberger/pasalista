import { addDaysISO, isoWeekday, maxDate, minDate } from './dates';
import type { Course, HoraLocal, ISODate, Slot } from './types';

export interface Superposicion {
  course: Pick<Course, 'id' | 'nombre'>;
  /** Día de la semana ISO (franjas) o fecha (clases puntuales). */
  diaSemana?: number;
  fecha?: ISODate;
  horaInicio: HoraLocal;
  horaFin: HoraLocal;
}

type Horario = Pick<Slot, 'horaInicio' | 'duracionMin'>;

function minutos(h: HoraLocal): number {
  return Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
}

export function horaFin(h: Horario): HoraLocal {
  const m = minutos(h.horaInicio) + h.duracionMin;
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Los dos horarios se pisan (compartir sólo el borde, 17:00–18:00 y 18:00–19:00, no cuenta). */
export function horariosSeCruzan(a: Horario, b: Horario): boolean {
  const ia = minutos(a.horaInicio);
  const ib = minutos(b.horaInicio);
  return ia < ib + b.duracionMin && ib < ia + a.duracionMin;
}

/** Hay al menos un día con ese día de la semana entre las dos fechas (inclusive). */
function tieneDiaSemana(desde: ISODate, hasta: ISODate, diaSemana: number): boolean {
  if (desde > hasta) return false;
  const primero = addDaysISO(desde, (diaSemana - isoWeekday(desde) + 7) % 7);
  return primero <= hasta;
}

/**
 * Franjas semanales nuevas que se pisan con las de otros cursos: mismo día de la semana,
 * horarios que se cruzan y algún día en común entre las fechas de ambos.
 */
export function superposicionFranjas(
  nuevas: (Pick<Slot, 'diaSemana' | 'horaInicio' | 'duracionMin'> & Partial<Pick<Slot, 'vigenteDesde' | 'vigenteHasta'>>)[],
  rango: { desde: ISODate; hasta: ISODate },
  otros: { course: Pick<Course, 'id' | 'nombre' | 'fechaInicio' | 'fechaFin'>; slots: Slot[] }[],
): Superposicion[] {
  const r: Superposicion[] = [];
  const vistas = new Set<string>();
  for (const n of nuevas) {
    if (!/^\d\d:\d\d$/.test(n.horaInicio) || !(n.duracionMin > 0)) continue;
    const nDesde = n.vigenteDesde ? maxDate(rango.desde, n.vigenteDesde) : rango.desde;
    const nHasta = n.vigenteHasta ? minDate(rango.hasta, n.vigenteHasta) : rango.hasta;
    for (const { course, slots } of otros) {
      for (const s of slots) {
        if (s.diaSemana !== n.diaSemana || !horariosSeCruzan(n, s)) continue;
        let desde = maxDate(nDesde, course.fechaInicio);
        let hasta = minDate(nHasta, course.fechaFin);
        if (s.vigenteDesde) desde = maxDate(desde, s.vigenteDesde);
        if (s.vigenteHasta) hasta = minDate(hasta, s.vigenteHasta);
        if (!tieneDiaSemana(desde, hasta, n.diaSemana)) continue;
        const clave = `${course.id}|${s.diaSemana}|${s.horaInicio}`;
        if (vistas.has(clave)) continue;
        vistas.add(clave);
        r.push({ course: { id: course.id, nombre: course.nombre }, diaSemana: s.diaSemana, horaInicio: s.horaInicio, horaFin: horaFin(s) });
      }
    }
  }
  return r;
}

/** Clases de otros cursos que se pisan con una clase puntual (clase extra o clase movida). */
export function superposicionClase(
  nueva: { fecha: ISODate; horaInicio: HoraLocal; duracionMin: number },
  clases: { fecha: ISODate; horaInicio: HoraLocal; duracionMin: number; key?: string; course: Pick<Course, 'id' | 'nombre'>; doc?: { estado: string } | null }[],
): Superposicion[] {
  if (!nueva.fecha || !/^\d\d:\d\d$/.test(nueva.horaInicio) || !(nueva.duracionMin > 0)) return [];
  return clases
    .filter((c) => c.fecha === nueva.fecha && c.doc?.estado !== 'movida' && horariosSeCruzan(nueva, c))
    .map((c) => ({ course: { id: c.course.id, nombre: c.course.nombre }, fecha: c.fecha, horaInicio: c.horaInicio, horaFin: horaFin(c) }));
}
