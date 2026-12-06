import { formatFecha, todayISO } from '../domain/dates';
import { formatNota, hayPromedio, type ColumnaNota } from '../domain/grades';
import { CAUSAS_AUSENCIA_DOCENTE, MOTIVOS_SUSPENSION } from '../domain/labels';
import { formatPorcentaje, type FilaAlumno } from '../domain/report';
import { nombreCompleto } from '../domain/students';
import type { EstadisticasCurso } from '../domain/stats';
import type { Clase, Course, ISODate } from '../domain/types';

/** Todo lo necesario para exportar las estadísticas de un curso. */
export interface ReporteCurso {
  course: Course;
  periodoNombre: string;
  desde: ISODate;
  hasta: ISODate;
  stats: EstadisticasCurso;
  filas: FilaAlumno[];
  columnas: ColumnaNota[];
  clases: Clase[];
  enReceso: (fecha: ISODate) => boolean;
}

export function nombreArchivo(r: ReporteCurso, extension: string): string {
  const base = `${r.course.nombre} ${r.course.cicloLectivo} ${r.periodoNombre}`
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^\w-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return `Estadisticas_${base}.${extension}`;
}

export function resumenFilas(r: ReporteCurso): [string, string][] {
  const s = r.stats;
  return [
    ['Clases previstas', String(s.previstas)],
    ['Clases previstas hasta hoy', String(s.previstasHastaHoy)],
    ['Clases dadas (reales)', String(s.reales)],
    ['Inasistencias del docente', String(s.docenteAusente.total)],
    ['Clases suspendidas (paro, feriado u otro)', String(s.suspendidas.total)],
    ['Clases sin registrar', String(s.sinRegistrar)],
  ];
}

export function encabezadoAlumnos(r: ReporteCurso): string[] {
  return [
    'N°',
    'Alumno',
    'Asistencias',
    'Inasistencias',
    '% asistencia',
    ...r.columnas.map((c) => c.nombre),
    ...(hayPromedio(r.columnas) ? ['Promedio'] : []),
  ];
}

export function filaAlumno(r: ReporteCurso, f: FilaAlumno, i: number): string[] {
  return [
    String(i + 1),
    nombreCompleto(f.student) + (f.student.fechaBaja ? ` (baja ${formatFecha(f.student.fechaBaja, 'dd/MM')})` : ''),
    String(f.asistencias),
    String(f.inasistencias),
    formatPorcentaje(f.porcentajeAsistencia),
    ...r.columnas.map((c) => formatNota(f.notas[c.id])),
    ...(hayPromedio(r.columnas) ? [f.promedio === null ? '—' : formatNota(Math.round(f.promedio * 100) / 100)] : []),
  ];
}

export function fechasInasistencia(f: FilaAlumno): string {
  return f.fechasInasistencia.map((x) => formatFecha(x.fecha, 'dd/MM') + (x.unidades > 1 ? ` (×${x.unidades})` : '')).join(', ');
}

export function causaTexto(causa: keyof typeof CAUSAS_AUSENCIA_DOCENTE): string {
  return CAUSAS_AUSENCIA_DOCENTE[causa];
}

export function motivoTexto(motivo: keyof typeof MOTIVOS_SUSPENSION): string {
  return MOTIVOS_SUSPENSION[motivo];
}

export function subtitulo(r: ReporteCurso): string {
  return [r.course.materia, r.course.escuela, `Ciclo ${r.course.cicloLectivo}`, r.periodoNombre].filter(Boolean).join(' · ');
}

export function generadoEl(): string {
  return `Generado el ${formatFecha(todayISO())} con Pasalista`;
}

export function descargar(contenido: Blob, archivo: string) {
  const url = URL.createObjectURL(contenido);
  const a = document.createElement('a');
  a.href = url;
  a.download = archivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
