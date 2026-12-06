import { addDaysISO } from './dates';
import type { Clase, Course, ISODate } from './types';

export type Periodo = 'anio' | 1 | 2;

export const NOMBRES_PERIODO: Record<string, string> = {
  anio: 'Todo el año',
  1: '1.er cuatrimestre',
  2: '2.º cuatrimestre',
};

export function finPrimerCuatrimestre(course: Pick<Course, 'finPrimerCuatrimestre' | 'cicloLectivo'>): ISODate {
  return course.finPrimerCuatrimestre ?? `${course.cicloLectivo}-07-31`;
}

export function rangoPeriodo(
  course: Pick<Course, 'finPrimerCuatrimestre' | 'cicloLectivo' | 'fechaInicio' | 'fechaFin'>,
  periodo: Periodo,
): { desde: ISODate; hasta: ISODate } {
  const fin1 = finPrimerCuatrimestre(course);
  if (periodo === 1) return { desde: course.fechaInicio, hasta: fin1 };
  if (periodo === 2) return { desde: addDaysISO(fin1, 1), hasta: course.fechaFin };
  return { desde: course.fechaInicio, hasta: course.fechaFin };
}

export function clasesDelPeriodo<T extends Clase>(
  clases: T[],
  course: Parameters<typeof rangoPeriodo>[0],
  periodo: Periodo,
): T[] {
  if (periodo === 'anio') return clases;
  const { desde, hasta } = rangoPeriodo(course, periodo);
  return clases.filter((c) => c.fecha >= desde && c.fecha <= hasta);
}
