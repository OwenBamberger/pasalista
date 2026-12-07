import { compararNombres } from './courseOrder';
import { clasesDelPeriodo, type Periodo } from './periods';
import { estadisticasCurso, type EstadisticasCurso } from './stats';
import type { CausaAusenciaDocente, Clase, Course, ISODate } from './types';

export interface FilaCurso {
  course: Course;
  stats: EstadisticasCurso;
}

export interface DiaAusenciaDocente {
  fecha: ISODate;
  cursos: { course: Course; causa: CausaAusenciaDocente; unidades: number }[];
}

export interface EstadisticasGenerales {
  filas: FilaCurso[];
  totales: {
    previstas: number;
    previstasHastaHoy: number;
    reales: number;
    sinRegistrar: number;
    docenteAusente: number;
    suspendidas: number;
    porCausa: Record<CausaAusenciaDocente, number>;
  };
  /** Días en que el docente faltó a al menos un curso, con el detalle por curso. */
  diasAusente: DiaAusenciaDocente[];
}

/**
 * Suma las estadísticas de varios cursos. Cada curso usa su propio modo de conteo y su propio
 * fin de 1.er cuatrimestre, así que "clases" quiere decir lo mismo que en la pantalla de cada curso.
 */
export function estadisticasGenerales(
  cursos: { course: Course; clases: Clase[] }[],
  periodo: Periodo,
  hoy: ISODate,
): EstadisticasGenerales {
  const totales: EstadisticasGenerales['totales'] = {
    previstas: 0,
    previstasHastaHoy: 0,
    reales: 0,
    sinRegistrar: 0,
    docenteAusente: 0,
    suspendidas: 0,
    porCausa: { enfermedad: 0, causasPrivadas: 0, otrasCausas: 0, injustificada: 0 },
  };
  const dias = new Map<ISODate, DiaAusenciaDocente>();
  const filas: FilaCurso[] = [];

  for (const { course, clases } of cursos) {
    const stats = estadisticasCurso(clasesDelPeriodo(clases, course, periodo), course.modoConteo, hoy);
    filas.push({ course, stats });
    totales.previstas += stats.previstas;
    totales.previstasHastaHoy += stats.previstasHastaHoy;
    totales.reales += stats.reales;
    totales.sinRegistrar += stats.sinRegistrar;
    totales.docenteAusente += stats.docenteAusente.total;
    totales.suspendidas += stats.suspendidas.total;
    for (const [causa, n] of Object.entries(stats.docenteAusente.porCausa)) totales.porCausa[causa as CausaAusenciaDocente] += n;
    for (const f of stats.docenteAusente.fechas) {
      let d = dias.get(f.fecha);
      if (!d) dias.set(f.fecha, (d = { fecha: f.fecha, cursos: [] }));
      d.cursos.push({ course, causa: f.detalle, unidades: f.unidades });
    }
  }

  filas.sort((a, b) => compararNombres(a.course.nombre, b.course.nombre));
  const diasAusente = [...dias.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  return { filas, totales, diasAusente };
}

/** Porcentaje de clases dadas sobre las previstas hasta hoy, o null si todavía no hubo ninguna. */
export function porcentajeDadas(reales: number, previstasHastaHoy: number): number | null {
  return previstasHastaHoy > 0 ? (reales / previstasHastaHoy) * 100 : null;
}
