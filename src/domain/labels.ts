import type { CausaAusenciaDocente, EstadoClase, ModoConteo, MotivoSuspension } from './types';

export const CAUSAS_AUSENCIA_DOCENTE: Record<CausaAusenciaDocente, string> = {
  enfermedad: 'Por enfermedad',
  causasPrivadas: 'Por causas privadas',
  otrasCausas: 'Por otras causas',
  injustificada: 'Injustificada',
};

export const MOTIVOS_SUSPENSION: Record<MotivoSuspension, string> = {
  paro: 'Paro',
  feriado: 'Feriado',
  otro: 'Otro motivo',
};

export const ESTADOS_CLASE: Record<EstadoClase, string> = {
  dada: 'Clase dada',
  docenteAusente: 'Docente ausente',
  suspendida: 'Clase suspendida',
  movida: 'Clase movida',
};

export const MODOS_CONTEO: Record<ModoConteo, { titulo: string; detalle: string }> = {
  porHora: {
    titulo: 'Cada hora cuenta como una clase',
    detalle: 'Hasta 1 hora = 1 clase; de 1 h 1 min a 2 h = 2 clases; y así sucesivamente.',
  },
  porDia: {
    titulo: 'Cada día cuenta como una clase',
    detalle: 'Una clase de un día vale 1, dure lo que dure.',
  },
};

/** Colores por defecto para los cursos, asignados en rotación. */
export const COLORES_CURSO = [
  '#1e88e5',
  '#43a047',
  '#e53935',
  '#8e24aa',
  '#fb8c00',
  '#00897b',
  '#3949ab',
  '#d81b60',
  '#6d4c41',
  '#546e7a',
  '#00838f',
  '#558b2f',
  '#9e9d24',
  '#f57f17',
  '#5c6bc0',
  '#ad1457',
  '#8d6e63',
  '#4527a0',
  '#ab47bc',
  '#d84315',
];

/** Colores de estado para calendarios y chips. */
export const COLOR_ESTADO = {
  dada: '#2e7d32',
  docenteAusente: '#c62828',
  suspendida: '#757575',
  pendiente: '#ef6c00',
  receso: '#90a4ae',
} as const;
