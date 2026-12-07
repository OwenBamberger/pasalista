import type { CausaAusenciaDocente, MotivoSuspension } from './types';

/** Filas del resumen del curso. */
export type FilaResumen = 'previstas' | 'previstasHastaHoy' | 'reales' | 'docente' | 'suspendidas' | 'sinRegistrar';

/** Columnas opcionales de la tabla de alumnos: `nota:<id>` para cada columna de notas. */
export type ColumnaAlumnosPdf = 'asistencias' | 'inasistencias' | 'porcentaje' | 'promedio' | `nota:${string}`;

/**
 * Qué se incluye en el PDF de estadísticas de un curso.
 * Se guarda lo que se quitó (no lo que se muestra): así una columna de notas nueva aparece sola.
 */
export interface OpcionesPdf {
  resumen: { mostrar: boolean; ocultas: FilaResumen[] };
  docente: { mostrar: boolean; ocultas: (CausaAusenciaDocente | 'totales')[] };
  suspendidas: { mostrar: boolean; ocultas: MotivoSuspension[] };
  alumnos: { mostrar: boolean; ocultas: ColumnaAlumnosPdf[] };
  fechasInasistencia: { mostrar: boolean };
  calendario: { mostrar: boolean; leyenda: boolean };
}

export function opcionesPorDefecto(): OpcionesPdf {
  return {
    resumen: { mostrar: true, ocultas: [] },
    docente: { mostrar: true, ocultas: [] },
    suspendidas: { mostrar: true, ocultas: [] },
    alumnos: { mostrar: true, ocultas: [] },
    fechasInasistencia: { mostrar: true },
    calendario: { mostrar: true, leyenda: true },
  };
}

/** Completa con los valores por defecto lo que falte (opciones guardadas antes de una versión nueva). */
export function normalizarOpcionesPdf(guardadas: unknown): OpcionesPdf {
  const base = opcionesPorDefecto();
  if (!guardadas || typeof guardadas !== 'object') return base;
  const g = guardadas as Record<string, Record<string, unknown> | undefined>;
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v.filter((x) => typeof x === 'string') as T[]) : []);
  return {
    resumen: { mostrar: bool(g.resumen?.mostrar, true), ocultas: lista(g.resumen?.ocultas) },
    docente: { mostrar: bool(g.docente?.mostrar, true), ocultas: lista(g.docente?.ocultas) },
    suspendidas: { mostrar: bool(g.suspendidas?.mostrar, true), ocultas: lista(g.suspendidas?.ocultas) },
    alumnos: { mostrar: bool(g.alumnos?.mostrar, true), ocultas: lista(g.alumnos?.ocultas) },
    fechasInasistencia: { mostrar: bool(g.fechasInasistencia?.mostrar, true) },
    calendario: { mostrar: bool(g.calendario?.mostrar, true), leyenda: bool(g.calendario?.leyenda, true) },
  };
}

/** Agrega o quita un elemento de la lista de ocultos. */
export function alternarOculta<T>(ocultas: T[], item: T, visible: boolean): T[] {
  const sin = ocultas.filter((x) => x !== item);
  return visible ? sin : [...sin, item];
}

/** Cuántas cosas se quitaron respecto del PDF completo (para mostrar "PDF modificado"). */
export function cantidadDeCambios(o: OpcionesPdf): number {
  return (
    [o.resumen, o.docente, o.suspendidas, o.alumnos, o.fechasInasistencia, o.calendario].filter((t) => !t.mostrar).length +
    o.resumen.ocultas.length +
    o.docente.ocultas.length +
    o.suspendidas.ocultas.length +
    o.alumnos.ocultas.length +
    (o.calendario.leyenda ? 0 : 1)
  );
}
