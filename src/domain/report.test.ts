import { describe, expect, it } from 'vitest';
import { COLUMNAS_POR_DEFECTO } from './grades';
import { formatPorcentaje, planillaAlumnos } from './report';
import { expandirClases, sessionKey } from './schedule';
import type { SessionDoc, Slot, Student } from './types';

const course = { fechaInicio: '2027-03-01', fechaFin: '2027-03-31' };
const slot: Slot = { id: 's', diaSemana: 2, horaInicio: '17:00', duracionMin: 60, vigenteDesde: null, vigenteHasta: null };
const dada = (fecha: string, ausencias: Record<string, 'ausente'> = {}): SessionDoc => ({
  id: sessionKey(fecha, 's'),
  fecha,
  horaInicio: '17:00',
  duracionMin: 60,
  origen: 'regla',
  slotId: 's',
  estado: 'dada',
  motivoSuspension: null,
  causaAusenciaDocente: null,
  ausencias,
  tomadaEn: '2027-01-01T00:00:00.000Z',
});

const alumno = (id: string, extra: Partial<Student> = {}): Student => ({
  id,
  apellido: id,
  nombre: '',
  posicion: 0,
  fechaAlta: null,
  fechaBaja: null,
  ...extra,
});

describe('planillaAlumnos', () => {
  const clases = expandirClases({
    course,
    slots: [slot],
    sessions: [dada('2027-03-02', { a: 'ausente' }), dada('2027-03-09'), dada('2027-03-16'), dada('2027-03-23')],
  });

  it('combina asistencia, notas y promedio', () => {
    const [fila] = planillaAlumnos([alumno('a', { notas: { pre1: 'TAD', nota1: 7, nota2: 9 } })], clases, COLUMNAS_POR_DEFECTO, 'porHora');
    expect(fila.asistencias).toBe(3);
    expect(fila.inasistencias).toBe(1);
    expect(fila.porcentajeAsistencia).toBe(75);
    expect(fila.notas).toEqual({ pre1: 'TAD', nota1: 7, pre2: undefined, nota2: 9 });
    expect(fila.promedio).toBe(8);
  });

  it('deja afuera a quien no estuvo inscripto en el período', () => {
    const filas = planillaAlumnos(
      [alumno('a'), alumno('b', { fechaBaja: '2027-02-15' }), alumno('c', { fechaAlta: '2027-03-20' })],
      clases,
      COLUMNAS_POR_DEFECTO,
      'porHora',
      { desde: '2027-03-01', hasta: '2027-03-31' },
    );
    expect(filas.map((f) => f.student.id)).toEqual(['a', 'c']);
  });

  it('formatea porcentajes con coma', () => {
    expect(formatPorcentaje(87.5)).toBe('87,5 %');
    expect(formatPorcentaje(null)).toBe('—');
  });
});
