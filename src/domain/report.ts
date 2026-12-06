import { promedioNotas, type ColumnaNota, type ValorNota } from './grades';
import { estadisticasAlumno, type EstadisticasAlumno } from './stats';
import type { Clase, ISODate, ModoConteo, Student } from './types';

export interface FilaAlumno extends EstadisticasAlumno {
  student: Student;
  notas: Record<string, ValorNota | undefined>;
  promedio: number | null;
}

/** Planilla de alumnos para estadísticas, PDF y CSV. Excluye a quienes no estuvieron inscriptos en el período. */
export function planillaAlumnos(
  students: Student[],
  clases: Clase[],
  columnas: ColumnaNota[],
  modo: ModoConteo,
  periodo?: { desde: ISODate; hasta: ISODate },
): FilaAlumno[] {
  return students
    .filter((s) => !periodo || cruzaPeriodo(s, periodo))
    .map((student) => ({
      student,
      ...estadisticasAlumno(student, clases, modo),
      notas: Object.fromEntries(columnas.map((c) => [c.id, student.notas?.[c.id]])),
      promedio: promedioNotas(student.notas, columnas),
    }));
}

function cruzaPeriodo(s: Student, p: { desde: ISODate; hasta: ISODate }): boolean {
  return (!s.fechaAlta || s.fechaAlta <= p.hasta) && (!s.fechaBaja || s.fechaBaja >= p.desde);
}

const pct = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

export function formatPorcentaje(p: number | null): string {
  return p === null ? '—' : `${pct.format(p)} %`;
}
