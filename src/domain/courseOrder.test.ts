import { describe, expect, it } from 'vitest';
import { compararNombres, ordenarCursos, primerHorario } from './courseOrder';
import type { Slot } from './types';

const slot = (diaSemana: number, horaInicio: string, extra: Partial<Slot> = {}): Slot => ({
  id: `${diaSemana}${horaInicio}`,
  diaSemana,
  horaInicio,
  duracionMin: 60,
  vigenteDesde: null,
  vigenteHasta: null,
  ...extra,
});
const hoy = '2027-05-01';

describe('orden de cursos', () => {
  it('ordena nombres con números en forma natural', () => {
    expect(['10° A', '3° B', '2° a', 'Inglés'].sort(compararNombres)).toEqual(['2° a', '3° B', '10° A', 'Inglés']);
  });

  it('toma el primer horario vigente de la semana', () => {
    expect(primerHorario([slot(3, '08:00'), slot(1, '14:00'), slot(1, '09:00', { vigenteHasta: '2027-04-01' })], hoy)).toBe('1|14:00');
    expect(primerHorario([], hoy)).toBeNull();
  });

  const slots: Record<string, Slot[]> = { a: [slot(2, '08:00')], b: [slot(1, '10:00')], c: [slot(1, '08:00')], d: [] };
  const cursos = [
    { id: 'a', nombre: '3° B' },
    { id: 'b', nombre: '3° B' },
    { id: 'c', nombre: '5° A' },
    { id: 'd', nombre: '1° C' },
  ];

  it('por nombre, y si se llaman igual, por horario', () => {
    expect(ordenarCursos(cursos, 'nombre', (id) => slots[id], hoy).map((c) => c.id)).toEqual(['d', 'b', 'a', 'c']);
  });

  it('por horario, con los cursos sin horario al final', () => {
    expect(ordenarCursos(cursos, 'horario', (id) => slots[id], hoy).map((c) => c.id)).toEqual(['c', 'b', 'a', 'd']);
  });
});
