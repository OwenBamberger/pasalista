import type { Course } from './types';

export type TipoColumna = 'numerica' | 'texto';
export type Cuatrimestre = 1 | 2;

/** Una columna de la planilla de notas de un curso. */
export interface ColumnaNota {
  id: string;
  nombre: string;
  /** numerica: se promedia; texto: letras libres (TAD, TMD, A, D…), sin escala fija. */
  tipo: TipoColumna;
  cuatrimestre: Cuatrimestre | null;
  /** Sólo para columnas numéricas: entra en el promedio. */
  cuentaPromedio: boolean;
}

export type ValorNota = number | string;

export const COLUMNAS_POR_DEFECTO: ColumnaNota[] = [
  { id: 'pre1', nombre: 'Pre-nota 1.er cuatrimestre', tipo: 'texto', cuatrimestre: 1, cuentaPromedio: false },
  { id: 'nota1', nombre: 'Nota 1.er cuatrimestre', tipo: 'numerica', cuatrimestre: 1, cuentaPromedio: true },
  { id: 'pre2', nombre: 'Pre-nota 2.º cuatrimestre', tipo: 'texto', cuatrimestre: 2, cuentaPromedio: false },
  { id: 'nota2', nombre: 'Nota 2.º cuatrimestre', tipo: 'numerica', cuatrimestre: 2, cuentaPromedio: true },
];

/** Columnas del curso. Los cursos que nunca configuraron columnas usan las 4 por defecto. */
export function columnasDelCurso(course: Pick<Course, 'columnasNota'>): ColumnaNota[] {
  return course.columnasNota ?? COLUMNAS_POR_DEFECTO;
}

export type ResultadoNota = { ok: true; valor: ValorNota | null } | { ok: false; error: string };

/**
 * Interpreta lo que escribió el docente. Vacío = sin nota.
 * Numéricas: acepta coma o punto decimal ("7,5" o "7.5"), entre 0 y 100.
 * Texto: se guarda tal cual (sin espacios de más).
 */
export function parsearNota(texto: string, tipo: TipoColumna): ResultadoNota {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  if (limpio === '') return { ok: true, valor: null };
  if (tipo === 'texto') return { ok: true, valor: limpio };
  if (!/^\d+([.,]\d+)?$/.test(limpio)) return { ok: false, error: 'Tiene que ser un número' };
  const n = Number(limpio.replace(',', '.'));
  if (n > 100) return { ok: false, error: 'Número demasiado grande' };
  return { ok: true, valor: n };
}

const formato = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

export function formatNota(v: ValorNota | null | undefined): string {
  if (v === null || v === undefined) return '';
  return typeof v === 'number' ? formato.format(v) : v;
}

/** Promedio de las columnas numéricas marcadas, ignorando las vacías. null si no hay ninguna nota. */
export function promedioNotas(notas: Record<string, ValorNota> | undefined, columnas: ColumnaNota[]): number | null {
  const valores = columnas
    .filter((c) => c.tipo === 'numerica' && c.cuentaPromedio)
    .map((c) => notas?.[c.id])
    .filter((v): v is number => typeof v === 'number');
  if (valores.length === 0) return null;
  return valores.reduce((a, b) => a + b, 0) / valores.length;
}

export function hayPromedio(columnas: ColumnaNota[]): boolean {
  return columnas.some((c) => c.tipo === 'numerica' && c.cuentaPromedio);
}

export function nuevaColumna(columnas: ColumnaNota[]): ColumnaNota {
  let i = columnas.length + 1;
  const ids = new Set(columnas.map((c) => c.id));
  let id = `col${i}`;
  while (ids.has(id)) id = `col${++i}`;
  return { id, nombre: `Nota ${columnas.length + 1}`, tipo: 'numerica', cuatrimestre: null, cuentaPromedio: false };
}

export function moverColumna(columnas: ColumnaNota[], id: string, delta: -1 | 1): ColumnaNota[] {
  const i = columnas.findIndex((c) => c.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= columnas.length) return columnas;
  const copia = [...columnas];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}
