import { describe, expect, it } from 'vitest';
import { estadisticasGenerales, porcentajeDadas } from './globalStats';
import { expandirClases, sessionKey } from './schedule';
import type { Course, SessionDoc, Slot } from './types';

const curso = (id: string, nombre: string, extra: Partial<Course> = {}): Course => ({
  id,
  nombre,
  materia: '',
  escuela: '',
  cicloLectivo: 2027,
  color: '#000',
  fechaInicio: '2027-07-01',
  fechaFin: '2027-08-31',
  modoConteo: 'porHora',
  ordenAlumnos: 'alfabetico',
  archivadoEn: null,
  creadoEn: '',
  ...extra,
});
const slot: Slot = { id: 's', diaSemana: 2, horaInicio: '08:00', duracionMin: 120, vigenteDesde: null, vigenteHasta: null };
const doc = (fecha: string, estado: SessionDoc['estado'], causa: SessionDoc['causaAusenciaDocente'] = null): SessionDoc => ({
  id: sessionKey(fecha, 's'),
  fecha,
  horaInicio: '08:00',
  duracionMin: 120,
  origen: 'regla',
  slotId: 's',
  estado,
  motivoSuspension: estado === 'suspendida' ? 'paro' : null,
  causaAusenciaDocente: causa,
  ausencias: {},
  tomadaEn: '2027-01-01T00:00:00.000Z',
});

describe('estadisticasGenerales', () => {
  const a = curso('a', 'Zeta', { modoConteo: 'porHora' });
  const b = curso('b', 'Alfa', { modoConteo: 'porDia' });
  const sesiones = [doc('2027-07-06', 'docenteAusente', 'enfermedad'), doc('2027-08-03', 'dada'), doc('2027-08-10', 'suspendida')];
  const entrada = [a, b].map((course) => ({ course, clases: expandirClases({ course, slots: [slot], sessions: sesiones }) }));

  it('suma cada curso con su propio modo de conteo y ordena por nombre', () => {
    const r = estadisticasGenerales(entrada, 'anio', '2027-08-10');
    expect(r.filas.map((f) => f.course.nombre)).toEqual(['Alfa', 'Zeta']);
    expect(r.filas[1].stats.reales).toBe(2);
    expect(r.filas[0].stats.reales).toBe(1);
    expect(r.totales.reales).toBe(3);
    expect(r.totales.docenteAusente).toBe(3);
    expect(r.totales.porCausa.enfermedad).toBe(3);
    expect(r.totales.suspendidas).toBe(3);
  });

  it('agrupa las faltas del docente por día', () => {
    const r = estadisticasGenerales(entrada, 'anio', '2027-08-10');
    expect(r.diasAusente).toHaveLength(1);
    expect(r.diasAusente[0].fecha).toBe('2027-07-06');
    expect(r.diasAusente[0].cursos.map((c) => c.unidades)).toEqual([2, 1]);
  });

  it('respeta el fin de cuatrimestre de cada curso', () => {
    const r = estadisticasGenerales(entrada, 2, '2027-08-10');
    expect(r.totales.docenteAusente).toBe(0);
    expect(r.totales.reales).toBe(3);
  });

  it('calcula el porcentaje de clases dadas', () => {
    expect(porcentajeDadas(3, 4)).toBe(75);
    expect(porcentajeDadas(0, 0)).toBeNull();
  });
});
