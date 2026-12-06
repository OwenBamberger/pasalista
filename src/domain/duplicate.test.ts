import { describe, expect, it } from 'vitest';
import { alumnosParaDuplicar, franjasParaDuplicar, nombreParaOtroAnio, sumarAnio } from './duplicate';
import type { Slot, Student } from './types';

const slot = (id: string, extra: Partial<Slot> = {}): Slot => ({
  id,
  diaSemana: 2,
  horaInicio: '17:00',
  duracionMin: 60,
  vigenteDesde: null,
  vigenteHasta: null,
  ...extra,
});

describe('duplicar curso', () => {
  it('corre las fechas un año', () => {
    expect(sumarAnio('2027-03-01')).toBe('2028-03-01');
    expect(sumarAnio('2028-02-29')).toBe('2029-02-28');
  });

  it('cambia el año del nombre si lo tiene', () => {
    expect(nombreParaOtroAnio('Inglés 3.º A 2027', 2027, 2028)).toBe('Inglés 3.º A 2028');
    expect(nombreParaOtroAnio('Inglés 3.º A', 2027, 2028)).toBe('Inglés 3.º A');
    expect(nombreParaOtroAnio('Aula 20270', 2027, 2028)).toBe('Aula 20270');
  });

  it('copia sólo los horarios vigentes al final, sin vigencia', () => {
    const r = franjasParaDuplicar(
      [
        slot('viejo', { vigenteHasta: '2027-06-30' }),
        slot('nuevo', { diaSemana: 4, vigenteDesde: '2027-07-01' }),
        slot('siempre', { diaSemana: 1, horaInicio: '08:00', duracionMin: 120 }),
      ],
      { fechaFin: '2027-12-15' },
    );
    expect(r).toEqual([
      { diaSemana: 1, horaInicio: '08:00', duracionMin: 120, vigenteDesde: null, vigenteHasta: null },
      { diaSemana: 4, horaInicio: '17:00', duracionMin: 60, vigenteDesde: null, vigenteHasta: null },
    ]);
  });

  it('si todos los horarios terminaron antes, usa los últimos', () => {
    const r = franjasParaDuplicar([slot('a', { vigenteHasta: '2027-06-30' }), slot('b', { diaSemana: 5, vigenteHasta: '2027-11-30' })], {
      fechaFin: '2027-12-15',
    });
    expect(r.map((s) => s.diaSemana)).toEqual([5]);
  });

  it('copia los alumnos que siguen, sin notas', () => {
    const alumnos: Student[] = [
      { id: '1', apellido: 'A', nombre: 'a', posicion: 3, fechaAlta: '2027-05-01', fechaBaja: null, notas: { nota1: 8 } },
      { id: '2', apellido: 'B', nombre: 'b', posicion: 1, fechaAlta: null, fechaBaja: '2027-06-01' },
    ];
    expect(alumnosParaDuplicar(alumnos)).toEqual([{ apellido: 'A', nombre: 'a', posicion: 0, fechaAlta: null, fechaBaja: null }]);
  });
});
