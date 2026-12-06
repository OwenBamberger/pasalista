import { describe, expect, it } from 'vitest';
import { clasesDelPeriodo, rangoPeriodo } from './periods';
import { expandirClases, extraKey, sessionKey } from './schedule';
import { estadisticasCurso } from './stats';
import { clasesPendientes } from './pending';
import type { SessionDoc, Slot } from './types';

// Martes de julio 2027: 6, 13, 20, 27. Clase de 1 hora.
const course = { fechaInicio: '2027-07-01', fechaFin: '2027-07-31' };
const slot: Slot = { id: 's', diaSemana: 2, horaInicio: '10:00', duracionMin: 60, vigenteDesde: null, vigenteHasta: null };

function doc(fecha: string, extra: Partial<SessionDoc> = {}): SessionDoc {
  return {
    id: sessionKey(fecha, 's'),
    fecha,
    horaInicio: '10:00',
    duracionMin: 60,
    origen: 'regla',
    slotId: 's',
    estado: 'dada',
    motivoSuspension: null,
    causaAusenciaDocente: null,
    ausencias: {},
    tomadaEn: '2027-01-01T00:00:00.000Z',
    ...extra,
  };
}

describe('receso invernal', () => {
  const receso = { desde: '2027-07-12', hasta: '2027-07-23' };

  it('las clases del receso no existen: restan de previstas y de reales', () => {
    const sessions = [doc('2027-07-06'), doc('2027-07-13'), doc('2027-07-20')];
    const clases = expandirClases({ course, slots: [slot], sessions, recesos: [receso] });
    expect(clases.map((c) => c.fecha)).toEqual(['2027-07-06', '2027-07-27']);
    const s = estadisticasCurso(clases, 'porHora', '2027-07-31');
    expect(s.previstas).toBe(2);
    expect(s.reales).toBe(1);
  });

  it('las clases del receso no aparecen como olvidadas', () => {
    const clases = expandirClases({ course, slots: [slot], sessions: [], recesos: [receso] });
    expect(clasesPendientes(clases, '2027-07-31').olvidadas.map((c) => c.fecha)).toEqual(['2027-07-27', '2027-07-06']);
  });

  it('al borrar el receso vuelven las clases y sus registros', () => {
    const clases = expandirClases({ course, slots: [slot], sessions: [doc('2027-07-13')] });
    expect(clases).toHaveLength(4);
    expect(clases[1].doc?.fecha).toBe('2027-07-13');
  });

  it('incluye los bordes del receso', () => {
    const clases = expandirClases({ course, slots: [slot], sessions: [], recesos: [{ desde: '2027-07-06', hasta: '2027-07-06' }] });
    expect(clases.map((c) => c.fecha)).toEqual(['2027-07-13', '2027-07-20', '2027-07-27']);
  });
});

describe('clases extra y movidas', () => {
  const extra = { id: 'e1', fecha: '2027-07-08', horaInicio: '14:00', duracionMin: 90 };

  it('una clase extra aparece como clase pendiente y suma a las previstas', () => {
    const clases = expandirClases({ course, slots: [slot], sessions: [], extras: [extra] });
    const c = clases.find((x) => x.origen === 'extra')!;
    expect(c.key).toBe(extraKey(extra));
    expect(c.fecha).toBe('2027-07-08');
    expect(clases).toHaveLength(5);
    expect(estadisticasCurso(clases, 'porHora', '2027-07-31').previstas).toBe(6); // 4×1 + 2
  });

  it('una clase movida no cuenta y no queda pendiente; la extra que la reemplaza sí', () => {
    const movida = doc('2027-07-06', { estado: 'movida', movidaA: '2027-07-08' });
    const clases = expandirClases({
      course,
      slots: [slot],
      sessions: [movida],
      extras: [{ ...extra, duracionMin: 60, reemplazaA: '2027-07-06' }],
    });
    const s = estadisticasCurso(clases, 'porHora', '2027-07-31');
    expect(s.previstas).toBe(4);
    expect(s.sinRegistrar).toBe(4);
    expect(clasesPendientes(clases, '2027-07-31').olvidadas.map((c) => c.fecha)).not.toContain('2027-07-06');
  });
});

describe('cuatrimestres', () => {
  const curso = { fechaInicio: '2027-03-01', fechaFin: '2027-12-10', cicloLectivo: 2027 };

  it('por defecto el 1.er cuatrimestre termina el 31 de julio', () => {
    expect(rangoPeriodo(curso, 1)).toEqual({ desde: '2027-03-01', hasta: '2027-07-31' });
    expect(rangoPeriodo(curso, 2)).toEqual({ desde: '2027-08-01', hasta: '2027-12-10' });
    expect(rangoPeriodo(curso, 'anio')).toEqual({ desde: '2027-03-01', hasta: '2027-12-10' });
  });

  it('respeta el fin configurado y filtra las clases', () => {
    const c = { ...curso, finPrimerCuatrimestre: '2027-07-09' };
    const clases = expandirClases({ course: c, slots: [slot], sessions: [] });
    const primero = clasesDelPeriodo(clases, c, 1);
    const segundo = clasesDelPeriodo(clases, c, 2);
    expect(primero[primero.length - 1].fecha).toBe('2027-07-06');
    expect(segundo[0].fecha).toBe('2027-07-13');
    expect(primero.length + segundo.length).toBe(clases.length);
  });
});
