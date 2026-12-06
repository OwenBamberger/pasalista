import { formatFecha } from '../domain/dates';
import type { EstadisticasGenerales } from '../domain/globalStats';
import {
  causaTexto,
  descargar,
  encabezadoAlumnos,
  fechasInasistencia,
  filaAlumno,
  motivoTexto,
  nombreArchivo,
  resumenFilas,
  subtitulo,
  type ReporteCurso,
} from './report';

function celda(v: string): string {
  return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/**
 * Planilla en CSV para abrir con Excel o Google Sheets.
 * Usa ";" como separador y coma decimal, como Excel en español, y BOM para que respete las tildes.
 */
export function generarCsv(r: ReporteCurso): string {
  const filas: string[][] = [
    [`Estadísticas de ${r.course.nombre}`],
    [subtitulo(r)],
    [`Del ${formatFecha(r.desde)} al ${formatFecha(r.hasta)}`],
    [],
    ...resumenFilas(r),
    [],
    [...encabezadoAlumnos(r), 'Fechas de inasistencia'],
    ...r.filas.map((f, i) => [...filaAlumno(r, f, i), fechasInasistencia(f)]),
  ];
  if (r.stats.docenteAusente.fechas.length) {
    filas.push([], ['Inasistencias del docente'], ['Fecha', 'Causa', 'Clases']);
    for (const f of r.stats.docenteAusente.fechas) filas.push([formatFecha(f.fecha), causaTexto(f.detalle), String(f.unidades)]);
  }
  if (r.stats.suspendidas.fechas.length) {
    filas.push([], ['Clases suspendidas'], ['Fecha', 'Motivo', 'Clases']);
    for (const f of r.stats.suspendidas.fechas) filas.push([formatFecha(f.fecha), motivoTexto(f.detalle), String(f.unidades)]);
  }
  return filas.map((f) => f.map(celda).join(';')).join('\r\n');
}

export function descargarCsv(r: ReporteCurso) {
  descargar(new Blob(['﻿' + generarCsv(r)], { type: 'text/csv;charset=utf-8' }), nombreArchivo(r, 'csv'));
}

/** Planilla con el resumen de todos los cursos y las inasistencias del docente. */
export function generarCsvGeneral(r: EstadisticasGenerales, periodo: string): string {
  const fila = (nombre: string, s: { previstas: number; reales: number; docente: number; suspendidas: number; sinRegistrar: number }) => [
    nombre,
    String(s.previstas),
    String(s.reales),
    String(s.docente),
    String(s.suspendidas),
    String(s.sinRegistrar),
  ];
  const filas: string[][] = [
    [`Estadísticas generales — ${periodo}`],
    [],
    ['Curso', 'Previstas', 'Dadas', 'Docente ausente', 'Paros y feriados', 'Sin registrar'],
    ...r.filas.map(({ course, stats: s }) =>
      fila(course.nombre, { previstas: s.previstas, reales: s.reales, docente: s.docenteAusente.total, suspendidas: s.suspendidas.total, sinRegistrar: s.sinRegistrar }),
    ),
    fila('Total', { previstas: r.totales.previstas, reales: r.totales.reales, docente: r.totales.docenteAusente, suspendidas: r.totales.suspendidas, sinRegistrar: r.totales.sinRegistrar }),
  ];
  if (r.diasAusente.length) {
    filas.push([], ['Inasistencias del docente'], ['Fecha', 'Curso', 'Causa', 'Clases']);
    for (const d of r.diasAusente)
      for (const c of d.cursos) filas.push([formatFecha(d.fecha), c.course.nombre, causaTexto(c.causa), String(c.unidades)]);
  }
  return filas.map((f) => f.map(celda).join(';')).join('\r\n');
}

export function descargarCsvGeneral(r: EstadisticasGenerales, periodo: string) {
  const archivo = `Estadisticas_generales_${periodo}`.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^\w-]+/g, '_') + '.csv';
  descargar(new Blob(['﻿' + generarCsvGeneral(r, periodo)], { type: 'text/csv;charset=utf-8' }), archivo);
}
