import { unidadesDeClase } from './units';
import type {
  CausaAusenciaDocente,
  Clase,
  ISODate,
  ModoConteo,
  MotivoSuspension,
  Student,
} from './types';

export interface FechaConUnidades<T = undefined> {
  fecha: ISODate;
  unidades: number;
  detalle: T;
}

export interface EstadisticasCurso {
  /** Σ unidades de todas las clases del curso (incluye paros, feriados y faltas docentes). */
  previstas: number;
  /** Σ unidades de las clases previstas hasta hoy inclusive. */
  previstasHastaHoy: number;
  /** Σ unidades de las clases efectivamente dadas. */
  reales: number;
  /** Σ unidades de clases pasadas o de hoy todavía sin registrar. */
  sinRegistrar: number;
  docenteAusente: {
    total: number;
    porCausa: Record<CausaAusenciaDocente, number>;
    fechas: FechaConUnidades<CausaAusenciaDocente>[];
  };
  suspendidas: {
    total: number;
    porMotivo: Record<MotivoSuspension, number>;
    fechas: FechaConUnidades<MotivoSuspension>[];
  };
}

export function estadisticasCurso(clases: Clase[], modo: ModoConteo, hoy: ISODate): EstadisticasCurso {
  const r: EstadisticasCurso = {
    previstas: 0,
    previstasHastaHoy: 0,
    reales: 0,
    sinRegistrar: 0,
    docenteAusente: {
      total: 0,
      porCausa: { enfermedad: 0, causasPrivadas: 0, otrasCausas: 0, injustificada: 0 },
      fechas: [],
    },
    suspendidas: { total: 0, porMotivo: { paro: 0, feriado: 0, otro: 0 }, fechas: [] },
  };

  for (const c of clases) {
    // Una clase movida a otro día no cuenta: la reemplaza la clase extra.
    if (c.doc?.estado === 'movida') continue;
    const u = unidadesDeClase(c.duracionMin, modo);
    r.previstas += u;
    if (c.fecha <= hoy) r.previstasHastaHoy += u;
    const doc = c.doc;
    if (!doc) {
      if (c.fecha <= hoy) r.sinRegistrar += u;
      continue;
    }
    if (doc.estado === 'dada') {
      r.reales += u;
    } else if (doc.estado === 'docenteAusente') {
      const causa = doc.causaAusenciaDocente ?? 'otrasCausas';
      r.docenteAusente.total += u;
      r.docenteAusente.porCausa[causa] += u;
      r.docenteAusente.fechas.push({ fecha: c.fecha, unidades: u, detalle: causa });
    } else if (doc.estado === 'suspendida') {
      const motivo = doc.motivoSuspension ?? 'otro';
      r.suspendidas.total += u;
      r.suspendidas.porMotivo[motivo] += u;
      r.suspendidas.fechas.push({ fecha: c.fecha, unidades: u, detalle: motivo });
    }
  }
  return r;
}

/** El alumno estaba inscripto en esa fecha. */
export function alumnoActivoEn(s: Pick<Student, 'fechaAlta' | 'fechaBaja'>, fecha: ISODate): boolean {
  if (s.fechaAlta && fecha < s.fechaAlta) return false;
  if (s.fechaBaja && fecha > s.fechaBaja) return false;
  return true;
}

export interface EstadisticasAlumno {
  /** Σ unidades de las clases dadas mientras el alumno estaba inscripto. */
  clasesDadas: number;
  asistencias: number;
  /** Una falta en un día que vale N clases cuenta como N inasistencias. */
  inasistencias: number;
  fechasInasistencia: FechaConUnidades[];
  /** Porcentaje 0–100, o null si todavía no hubo clases dadas. */
  porcentajeAsistencia: number | null;
}

export function estadisticasAlumno(student: Student, clases: Clase[], modo: ModoConteo): EstadisticasAlumno {
  let clasesDadas = 0;
  let inasistencias = 0;
  const fechasInasistencia: FechaConUnidades[] = [];

  for (const c of clases) {
    if (c.doc?.estado !== 'dada' || !alumnoActivoEn(student, c.fecha)) continue;
    const u = unidadesDeClase(c.duracionMin, modo);
    clasesDadas += u;
    if (c.doc.ausencias[student.id]) {
      inasistencias += u;
      fechasInasistencia.push({ fecha: c.fecha, unidades: u, detalle: undefined });
    }
  }

  return {
    clasesDadas,
    asistencias: clasesDadas - inasistencias,
    inasistencias,
    fechasInasistencia,
    porcentajeAsistencia: clasesDadas === 0 ? null : ((clasesDadas - inasistencias) / clasesDadas) * 100,
  };
}
