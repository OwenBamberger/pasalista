/** Fecha local en formato `yyyy-MM-dd`. Nunca se guardan timestamps para fechas de clase. */
export type ISODate = string;
/** Hora local en formato `HH:mm`. */
export type HoraLocal = string;

export type ModoConteo = 'porHora' | 'porDia';
export type OrdenAlumnos = 'alfabetico' | 'manual';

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

export type EstadoClase = 'dada' | 'docenteAusente' | 'suspendida';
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
}
