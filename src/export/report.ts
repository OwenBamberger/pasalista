import { capitalizar, formatFecha, todayISO } from '../domain/dates';
import { formatNota, hayPromedio, type ColumnaNota } from '../domain/grades';
import { CAUSAS_AUSENCIA_DOCENTE, MOTIVOS_SUSPENSION } from '../domain/labels';
import { formatPorcentaje, type FilaAlumno } from '../domain/report';
import { nombreCompleto } from '../domain/students';
import type { ColumnaAlumnosPdf, FilaResumen } from '../domain/pdfOptions';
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

/** Filas del resumen, con su clave para poder quitarlas del PDF. */
export function resumenConClaves(r: ReporteCurso): { clave: FilaResumen; fila: [string, string] }[] {
  const s = r.stats;
  return [
    { clave: 'previstas', fila: ['Clases previstas', String(s.previstas)] },
    { clave: 'previstasHastaHoy', fila: [`Clases previstas hasta hoy (${formatFecha(todayISO())})`, String(s.previstasHastaHoy)] },
    { clave: 'reales', fila: ['Clases dadas (reales)', String(s.reales)] },
    { clave: 'docente', fila: ['Inasistencias del docente', String(s.docenteAusente.total)] },
    { clave: 'suspendidas', fila: ['Clases suspendidas (paro, feriado u otro)', String(s.suspendidas.total)] },
    { clave: 'sinRegistrar', fila: ['Clases sin registrar', String(s.sinRegistrar)] },
  ];
}

export function resumenFilas(r: ReporteCurso): [string, string][] {
  return resumenConClaves(r).map((x) => x.fila);
}

/** Columnas de la tabla de alumnos. Las que tienen clave se pueden quitar del PDF. */
export function columnasAlumnos(r: ReporteCurso): { clave: ColumnaAlumnosPdf | null; titulo: string; valor: (f: FilaAlumno, i: number) => string }[] {
  return [
    { clave: null, titulo: 'N°', valor: (_f, i) => String(i + 1) },
    {
      clave: null,
      titulo: 'Alumno',
      valor: (f) => nombreCompleto(f.student, r.course.formatoNombre) + (f.student.fechaBaja ? ` (baja ${formatFecha(f.student.fechaBaja, 'dd/MM')})` : ''),
    },
    { clave: 'asistencias', titulo: 'Asistencias', valor: (f) => String(f.asistencias) },
    { clave: 'inasistencias', titulo: 'Inasistencias', valor: (f) => String(f.inasistencias) },
    { clave: 'porcentaje', titulo: '% asistencia', valor: (f) => formatPorcentaje(f.porcentajeAsistencia) },
    ...r.columnas.map((c) => ({ clave: `nota:${c.id}` as const, titulo: c.nombre, valor: (f: FilaAlumno) => formatNota(f.notas[c.id]) })),
    ...(hayPromedio(r.columnas)
      ? [{ clave: 'promedio' as const, titulo: 'Promedio', valor: (f: FilaAlumno) => (f.promedio === null ? '—' : formatNota(Math.round(f.promedio * 100) / 100)) }]
      : []),
  ];
}

export function encabezadoAlumnos(r: ReporteCurso): string[] {
  return columnasAlumnos(r).map((c) => c.titulo);
}

export function filaAlumno(r: ReporteCurso, f: FilaAlumno, i: number): string[] {
  return columnasAlumnos(r).map((c) => c.valor(f, i));
}

/** "Martes 03/11/2026" */
export function fechaConDia(fecha: ISODate): string {
  return capitalizar(formatFecha(fecha, 'EEEE dd/MM/yyyy'));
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
