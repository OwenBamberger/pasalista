import { describe, expect, it } from 'vitest';
import { horaFin, horariosSeCruzan, superposicionClase, superposicionFranjas } from './overlap';
import type { Slot } from './types';

const slot = (extra: Partial<Slot> = {}): Slot => ({
  id: 's',
  diaSemana: 2,
  horaInicio: '17:00',
  duracionMin: 120,
  vigenteDesde: null,
  vigenteHasta: null,
  ...extra,
});
const curso = { id: 'a', nombre: '3° B', fechaInicio: '2027-03-01', fechaFin: '2027-12-15' };
const anio = { desde: '2027-03-01', hasta: '2027-12-15' };

describe('superposición de horarios', () => {
  it('compara horarios sin contar los bordes', () => {
    expect(horariosSeCruzan({ horaInicio: '17:00', duracionMin: 60 }, { horaInicio: '17:30', duracionMin: 60 })).toBe(true);
    expect(horariosSeCruzan({ horaInicio: '17:00', duracionMin: 60 }, { horaInicio: '18:00', duracionMin: 60 })).toBe(false);
    expect(horaFin({ horaInicio: '17:00', duracionMin: 120 })).toBe('19:00');
  });

  it('detecta franjas del mismo día que se pisan', () => {
    const r = superposicionFranjas([{ diaSemana: 2, horaInicio: '18:00', duracionMin: 60 }], anio, [{ course: curso, slots: [slot()] }]);
    expect(r).toEqual([{ course: { id: 'a', nombre: '3° B' }, diaSemana: 2, horaInicio: '17:00', horaFin: '19:00' }]);
  });

  it('ignora otro día, otro horario o fechas que no se cruzan', () => {
    const otros = [{ course: curso, slots: [slot()] }];
    expect(superposicionFranjas([{ diaSemana: 3, horaInicio: '17:00', duracionMin: 60 }], anio, otros)).toEqual([]);
    expect(superposicionFranjas([{ diaSemana: 2, horaInicio: '19:00', duracionMin: 60 }], anio, otros)).toEqual([]);
    expect(superposicionFranjas([{ diaSemana: 2, horaInicio: '17:00', duracionMin: 60 }], { desde: '2028-03-01', hasta: '2028-12-15' }, otros)).toEqual([]);
  });

  it('respeta la vigencia de las franjas', () => {
    const otros = [{ course: curso, slots: [slot({ vigenteHasta: '2027-06-30' })] }];
    expect(superposicionFranjas([{ diaSemana: 2, horaInicio: '17:00', duracionMin: 60, vigenteDesde: '2027-07-01' }], anio, otros)).toEqual([]);
    expect(superposicionFranjas([{ diaSemana: 2, horaInicio: '17:00', duracionMin: 60 }], anio, otros)).toHaveLength(1);
  });

  it('un rango de pocos días cuenta sólo si incluye ese día de la semana', () => {
    // 2027-03-03 es miércoles; el martes siguiente es 2027-03-09.
    const otros = [{ course: curso, slots: [slot()] }];
    expect(superposicionFranjas([{ diaSemana: 2, horaInicio: '17:00', duracionMin: 60 }], { desde: '2027-03-03', hasta: '2027-03-08' }, otros)).toEqual([]);
    expect(superposicionFranjas([{ diaSemana: 2, horaInicio: '17:00', duracionMin: 60 }], { desde: '2027-03-03', hasta: '2027-03-09' }, otros)).toHaveLength(1);
  });

  it('detecta clases puntuales que se pisan, sin contar las movidas', () => {
    const clases = [
      { fecha: '2027-03-09', horaInicio: '17:00', duracionMin: 120, course: curso, doc: null },
      { fecha: '2027-03-09', horaInicio: '08:00', duracionMin: 60, course: { id: 'b', nombre: '5° A' }, doc: { estado: 'movida' } },
    ];
    expect(superposicionClase({ fecha: '2027-03-09', horaInicio: '18:30', duracionMin: 60 }, clases).map((s) => s.course.nombre)).toEqual(['3° B']);
    expect(superposicionClase({ fecha: '2027-03-09', horaInicio: '08:00', duracionMin: 60 }, clases)).toEqual([]);
  });
});

describe('rangoHorario', () => {
  it('muestra inicio y fin', async () => {
    const { rangoHorario } = await import('./dates');
    expect(rangoHorario('08:00', 60)).toBe('08:00 a 09:00');
    expect(rangoHorario('17:30', 90)).toBe('17:30 a 19:00');
    expect(rangoHorario('23:30', 60)).toBe('23:30 a 00:30');
  });
});
