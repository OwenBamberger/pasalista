import type { ColumnaNota, ValorNota } from './grades';

import type { OpcionesPdf } from './pdfOptions';

/** Fecha local en formato `yyyy-MM-dd`. Nunca se guardan timestamps para fechas de clase. */
export type ISODate = string;
/** Hora local en formato `HH:mm`. */
export type HoraLocal = string;

export type ModoConteo = 'porHora' | 'porDia';
export type OrdenAlumnos = 'alfabetico' | 'manual';
export type FormatoNombre = 'apellidoNombre' | 'nombreApellido';
export type TamanoLetra = 'chica' | 'normal' | 'grande' | 'muyGrande';

export interface Course {
  id: string;
  nombre: string;
  materia: string;
  escuela: string;
  cicloLectivo: number;
  color: string;
  fechaInicio: ISODate;
  fechaFin: ISODate;
  modoConteo: ModoConteo;
  ordenAlumnos: OrdenAlumnos;
  /** Timestamp ISO de cuándo se archivó, o null si está activo. */
  archivadoEn: string | null;
  creadoEn: string;
  /** Columnas de la planilla de notas. Si falta, se usan las 4 por defecto. */
  columnasNota?: ColumnaNota[];
  /** Último día del 1.er cuatrimestre (para separar estadísticas). Si falta, se usa el 31 de julio. */
  finPrimerCuatrimestre?: ISODate;
  /** Cómo se muestran los nombres de los alumnos. Si falta, "Apellido, Nombre". No cambia el orden. */
  formatoNombre?: FormatoNombre;
  /** Qué tablas y filas se incluyen en el PDF de estadísticas (ver `domain/pdfOptions.ts`). */
  opcionesPdf?: OpcionesPdf;
}

export interface Student {
  id: string;
  apellido: string;
  nombre: string;
  /** Posición para el orden manual. */
  posicion: number;
  /** Desde cuándo está inscripto (null = desde el inicio del curso). */
  fechaAlta: ISODate | null;
  /** Hasta cuándo estuvo inscripto (null = sigue en el curso). */
  fechaBaja: ISODate | null;
  /** Notas por id de columna. */
  notas?: Record<string, ValorNota>;
}

/**
 * Regla de recurrencia semanal ("martes 17:00, 60 min").
 * La vigencia es inclusiva; null significa "sigue las fechas del curso".
 */
export interface Slot {
  id: string;
  /** Día de la semana ISO: 1 = lunes … 7 = domingo. */
  diaSemana: number;
  horaInicio: HoraLocal;
  duracionMin: number;
  vigenteDesde: ISODate | null;
  vigenteHasta: ISODate | null;
}

/** `movida`: la clase se pasó a otro día (una clase extra); no cuenta en ningún total. */
export type EstadoClase = 'dada' | 'docenteAusente' | 'suspendida' | 'movida';
export type MotivoSuspension = 'paro' | 'feriado' | 'otro';
export type CausaAusenciaDocente = 'enfermedad' | 'causasPrivadas' | 'otrasCausas' | 'injustificada';
export type TipoAusencia = 'ausente';

/**
 * Registro de una clase concreta. Existe sólo cuando la clase fue registrada
 * (asistencia confirmada, docente ausente o clase suspendida). Copia fecha,
 * hora y duración de ese día, así un cambio de horario posterior no altera el historial.
 */
export interface SessionDoc {
  /** `${fecha}__${slotId}` para clases de una regla; `${fecha}__extra_${id}` para extras. */
  id: string;
  fecha: ISODate;
  horaInicio: HoraLocal;
  duracionMin: number;
  origen: 'regla' | 'extra';
  slotId: string | null;
  estado: EstadoClase;
  motivoSuspension: MotivoSuspension | null;
  causaAusenciaDocente: CausaAusenciaDocente | null;
  /** Sólo se guardan las excepciones: alumnos ausentes. */
  ausencias: Record<string, TipoAusencia>;
  /** Timestamp ISO de cuándo se registró. */
  tomadaEn: string;
  /** Si estado = movida: fecha de la clase extra que la reemplaza. */
  movidaA?: ISODate | null;
  /** Comentario libre de la docente sobre esa clase. No entra en estadísticas ni en el PDF. */
  observaciones?: string;
}

/** Una clase puntual fuera del horario semanal (recuperación, o una clase movida a otro día). */
export interface ClaseExtra {
  id: string;
  fecha: ISODate;
  horaInicio: HoraLocal;
  duracionMin: number;
  /** Si reemplaza a una clase movida: su fecha original. */
  reemplazaA?: ISODate | null;
  /** Clave del registro de la clase movida, para restaurarla si se borra esta. */
  reemplazaClave?: string | null;
}

/** Período sin clases para todos los cursos (receso invernal). Las clases en esas fechas no existen. */
export interface Receso {
  id: string;
  nombre: string;
  desde: ISODate;
  hasta: ISODate;
}

/** Una clase del curso: calculada desde una regla, con su registro si existe. */
export interface Clase {
  key: string;
  fecha: ISODate;
  horaInicio: HoraLocal;
  duracionMin: number;
  origen: 'regla' | 'extra';
  slotId: string | null;
  doc: SessionDoc | null;
}

export interface Profile {
  nombre: string;
  modoConteoDefault: ModoConteo;
  /** Columnas de notas que copian los cursos nuevos. */
  plantillaNotas?: ColumnaNota[];
  /** Tamaño de letra elegido; sigue a la cuenta en todos los dispositivos. */
  tamanoLetra?: TamanoLetra;
}
