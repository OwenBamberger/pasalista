import type { Course, ISODate, Slot, Student } from './types';

/** La misma fecha un año después (el 29/2 pasa al 28/2). */
export function sumarAnio(fecha: ISODate, n = 1): ISODate {
  const anio = Number(fecha.slice(0, 4)) + n;
  const resto = fecha.slice(4);
  if (resto === '-02-29' && !(anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0))) return `${anio}-02-28`;
  return `${anio}${resto}`;
}

/** Cambia el año en el nombre ("Inglés 3.º A 2027" → "Inglés 3.º A 2028"); si no lo tiene, lo deja igual. */
export function nombreParaOtroAnio(nombre: string, cicloOrigen: number, cicloDestino: number): string {
  return nombre.replace(new RegExp(`\\b${cicloOrigen}\\b`), String(cicloDestino));
}

/**
 * Los horarios con los que terminó el curso (los vigentes en su último día), sin fechas de vigencia,
 * para empezar el año siguiente con el horario más reciente.
 */
export function franjasParaDuplicar(slots: Slot[], course: Pick<Course, 'fechaFin'>): Omit<Slot, 'id'>[] {
  const vistas = new Set<string>();
  const r: Omit<Slot, 'id'>[] = [];
  const finales = slots.filter((s) => !s.vigenteHasta || s.vigenteHasta >= course.fechaFin);
  // Si ninguna llega al final (p. ej. se cortaron todas antes), usa las últimas en terminar.
  const ultimoFin = slots.reduce<ISODate | null>((m, s) => (s.vigenteHasta && (!m || s.vigenteHasta > m) ? s.vigenteHasta : m), null);
  const base = finales.length ? finales : slots.filter((s) => s.vigenteHasta === ultimoFin);
  for (const s of [...base].sort((a, b) => a.diaSemana - b.diaSemana || a.horaInicio.localeCompare(b.horaInicio))) {
    const k = `${s.diaSemana}|${s.horaInicio}|${s.duracionMin}`;
    if (vistas.has(k)) continue;
    vistas.add(k);
    r.push({ diaSemana: s.diaSemana, horaInicio: s.horaInicio, duracionMin: s.duracionMin, vigenteDesde: null, vigenteHasta: null });
  }
  return r;
}

/** Los alumnos que siguen en el curso, sin notas ni fechas de alta/baja. */
export function alumnosParaDuplicar(students: Student[]): Omit<Student, 'id'>[] {
  return students
    .filter((s) => !s.fechaBaja)
    .map((s, i) => ({ apellido: s.apellido, nombre: s.nombre, posicion: i, fechaAlta: null, fechaBaja: null }));
}
