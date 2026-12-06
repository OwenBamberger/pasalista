import { describe, expect, it } from 'vitest';
import { claseSugerida, clasesPendientes } from './pending';
import { expandirClases, sessionKey } from './schedule';
import { estadisticasAlumno, estadisticasCurso } from './stats';
import type { SessionDoc, Slot, Student } from './types';

// Marzo 2027: martes 2, 9, 16, 23, 30. Clase de 2 horas → vale 2 clases en modo porHora.
const course = { fechaInicio: '2027-03-01', fechaFin: '2027-03-31' };
const slot: Slot = { id: 's', diaSemana: 2, horaInicio: '17:00', duracionMin: 120, vigenteDesde: null, vigenteHasta: null };

function doc(fecha: string, extra: Partial<SessionDoc> = {}): SessionDoc {
  return {
    id: sessionKey(fecha, 's'),
    fecha,
    horaInicio: '17:00',
    duracionMin: 120,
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

const ana: Student = { id: 'ana', apellido: 'Gómez', nombre: 'Ana', posicion: 0, fechaAlta: null, fechaBaja: null };
const beto: Student = { id: 'beto', apellido: 'Pérez', nombre: 'Beto', posicion: 1, fechaAlta: '2027-03-15', fechaBaja: null };

const sessions = [
  doc('2027-03-02', { ausencias: { ana: 'ausente' } }),
  doc('2027-03-09', { estado: 'docenteAusente', causaAusenciaDocente: 'enfermedad' }),
  doc('2027-03-16', { ausencias: { ana: 'ausente', beto: 'ausente' } }),
  doc('2027-03-23', { estado: 'suspendida', motivoSuspension: 'paro' }),
  // 30/03 sin registrar
];
const clases = expandirClases({ course, slots: [slot], sessions });

describe('estadisticasCurso', () => {
  it('calcula previstas, reales, faltas docentes y suspensiones en unidades', () => {
    const s = estadisticasCurso(clases, 'porHora', '2027-03-31');
    expect(s.previstas).toBe(10); // 5 martes × 2
    expect(s.previstasHastaHoy).toBe(10);
    expect(s.reales).toBe(4); // 02 y 16
    expect(s.sinRegistrar).toBe(2); // 30
    expect(s.docenteAusente.total).toBe(2);
    expect(s.docenteAusente.porCausa.enfermedad).toBe(2);
    expect(s.docenteAusente.fechas).toEqual([{ fecha: '2027-03-09', unidades: 2, detalle: 'enfermedad' }]);
    expect(s.suspendidas.porMotivo.paro).toBe(2);
    expect(s.suspendidas.fechas.map((f) => f.fecha)).toEqual(['2027-03-23']);
  });

  it('en modo porDia cada clase vale 1', () => {
    const s = estadisticasCurso(clases, 'porDia', '2027-03-20');
    expect(s.previstas).toBe(5);
    expect(s.previstasHastaHoy).toBe(3);
    expect(s.reales).toBe(2);
    expect(s.sinRegistrar).toBe(0);
  });
});

describe('estadisticasAlumno', () => {
  it('una falta en un día de 2 clases cuenta como 2 inasistencias', () => {
    const s = estadisticasAlumno(ana, clases, 'porHora');
    expect(s.clasesDadas).toBe(4);
    expect(s.inasistencias).toBe(4);
    expect(s.asistencias).toBe(0);
    expect(s.porcentajeAsistencia).toBe(0);
    expect(s.fechasInasistencia.map((f) => f.fecha)).toEqual(['2027-03-02', '2027-03-16']);
  });

  it('sólo cuenta clases desde la fecha de alta del alumno', () => {
    const s = estadisticasAlumno(beto, clases, 'porHora');
    expect(s.clasesDadas).toBe(2); // sólo el 16
    expect(s.inasistencias).toBe(2);
    expect(s.porcentajeAsistencia).toBe(0);
  });

  it('respeta la fecha de baja y el modo porDia', () => {
    const conBaja = { ...ana, fechaBaja: '2027-03-10' };
    const s = estadisticasAlumno(conBaja, clases, 'porDia');
    expect(s.clasesDadas).toBe(1);
    expect(s.inasistencias).toBe(1);
  });

  it('porcentaje null si no hubo clases dadas', () => {
    const s = estadisticasAlumno({ ...ana, fechaAlta: '2027-03-25' }, clases, 'porHora');
    expect(s.porcentajeAsistencia).toBeNull();
  });

  it('calcula el porcentaje sobre las clases reales', () => {
    const s = estadisticasAlumno(beto, expandirClases({ course, slots: [slot], sessions: [doc('2027-03-16'), doc('2027-03-30', { ausencias: { beto: 'ausente' } })] }), 'porHora');
    expect(s.porcentajeAsistencia).toBe(50);
  });
});

describe('clasesPendientes', () => {
  it('separa las de hoy y las olvidadas en el límite del día', () => {
    const p = clasesPendientes(clases, '2027-03-30');
    expect(p.hoy.map((c) => c.fecha)).toEqual(['2027-03-30']);
    expect(p.olvidadas).toEqual([]);

    const despues = clasesPendientes(clases, '2027-03-31');
    expect(despues.hoy).toEqual([]);
    expect(despues.olvidadas.map((c) => c.fecha)).toEqual(['2027-03-30']);
  });

  it('las olvidadas van de la más reciente a la más vieja', () => {
    const sinNada = expandirClases({ course, slots: [slot], sessions: [] });
    const p = clasesPendientes(sinNada, '2027-03-17');
    expect(p.olvidadas.map((c) => c.fecha)).toEqual(['2027-03-16', '2027-03-09', '2027-03-02']);
  });
});

describe('claseSugerida', () => {
  it('prefiere la de hoy sin registrar, luego la última olvidada, luego la próxima', () => {
    const sinNada = expandirClases({ course, slots: [slot], sessions: [] });
    expect(claseSugerida(sinNada, '2027-03-16')!.fecha).toBe('2027-03-16');
    expect(claseSugerida(sinNada, '2027-03-17')!.fecha).toBe('2027-03-16');
    expect(claseSugerida(clases, '2027-03-25')!.fecha).toBe('2027-03-30');
    expect(claseSugerida(clases, '2027-03-30')!.fecha).toBe('2027-03-30');
    expect(claseSugerida([], '2027-03-30')).toBeNull();
  });
});
