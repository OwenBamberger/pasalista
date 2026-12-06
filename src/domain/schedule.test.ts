import { describe, expect, it } from 'vitest';
import { dividirFranja, expandirClases, sessionKey } from './schedule';
import type { SessionDoc, Slot } from './types';

const course = { fechaInicio: '2027-03-10', fechaFin: '2027-12-05' };

const martes: Slot = {
  id: 'mar',
  diaSemana: 2,
  horaInicio: '17:00',
  duracionMin: 60,
  vigenteDesde: null,
  vigenteHasta: null,
};

function registro(fecha: string, slotId: string, extra: Partial<SessionDoc> = {}): SessionDoc {
  return {
    id: sessionKey(fecha, slotId),
    fecha,
    horaInicio: '17:00',
    duracionMin: 60,
    origen: 'regla',
    slotId,
    estado: 'dada',
    motivoSuspension: null,
    causaAusenciaDocente: null,
    ausencias: {},
    tomadaEn: '2027-01-01T00:00:00.000Z',
    ...extra,
  };
}

describe('expandirClases', () => {
  it('genera todos los martes dentro de las fechas del curso', () => {
    const clases = expandirClases({ course, slots: [martes], sessions: [] });
    // 10/03/2027 es miércoles: el primer martes es el 16/03; el último antes del 05/12 es el 30/11.
    expect(clases[0].fecha).toBe('2027-03-16');
    expect(clases[clases.length - 1].fecha).toBe('2027-11-30');
    expect(clases).toHaveLength(38);
    expect(clases.every((c) => c.doc === null)).toBe(true);
  });

  it('incluye el primer y último día si coinciden con la franja', () => {
    const clases = expandirClases({
      course: { fechaInicio: '2027-03-16', fechaFin: '2027-03-30' },
      slots: [martes],
      sessions: [],
    });
    expect(clases.map((c) => c.fecha)).toEqual(['2027-03-16', '2027-03-23', '2027-03-30']);
  });

  it('respeta la vigencia de la franja y los límites desde/hasta', () => {
    const slot = { ...martes, vigenteDesde: '2027-04-01', vigenteHasta: '2027-04-30' };
    const clases = expandirClases({ course, slots: [slot], sessions: [] });
    expect(clases.map((c) => c.fecha)).toEqual(['2027-04-06', '2027-04-13', '2027-04-20', '2027-04-27']);

    const recortadas = expandirClases({ course, slots: [slot], sessions: [], desde: '2027-04-10', hasta: '2027-04-21' });
    expect(recortadas.map((c) => c.fecha)).toEqual(['2027-04-13', '2027-04-20']);
  });

  it('une los registros existentes y usa su duración guardada', () => {
    const doc = registro('2027-03-23', 'mar', { duracionMin: 120 });
    const clases = expandirClases({ course, slots: [martes], sessions: [doc] });
    const c = clases.find((x) => x.fecha === '2027-03-23')!;
    expect(c.doc).toBe(doc);
    expect(c.duracionMin).toBe(120);
    expect(clases).toHaveLength(38);
  });

  it('un cambio de horario a mitad de año no altera las clases pasadas', () => {
    const docs = [registro('2027-03-16', 'mar'), registro('2027-03-23', 'mar')];
    const { anterior, nueva } = dividirFranja(martes, '2027-07-01', {
      diaSemana: 4,
      horaInicio: '18:00',
      duracionMin: 120,
    });
    const slots: Slot[] = [anterior, { ...nueva, id: 'jue' }];
    const clases = expandirClases({ course, slots, sessions: docs });

    const antes = clases.filter((c) => c.fecha < '2027-07-01');
    const despues = clases.filter((c) => c.fecha >= '2027-07-01');
    expect(antes.every((c) => c.slotId === 'mar' && c.duracionMin === 60 && c.horaInicio === '17:00')).toBe(true);
    expect(despues.every((c) => c.slotId === 'jue' && c.duracionMin === 120 && c.horaInicio === '18:00')).toBe(true);
    expect(antes.filter((c) => c.doc)).toHaveLength(2);
    expect(anterior.vigenteHasta).toBe('2027-06-30');
    expect(despues[0].fecha).toBe('2027-07-01'); // jueves
  });

  it('editar la hora de una franja no duplica los días ya registrados', () => {
    const doc = registro('2027-03-16', 'mar');
    const editada = { ...martes, horaInicio: '18:30' };
    const clases = expandirClases({ course, slots: [editada], sessions: [doc] });
    const del16 = clases.filter((c) => c.fecha === '2027-03-16');
    expect(del16).toHaveLength(1);
    expect(del16[0].horaInicio).toBe('17:00'); // lo registrado manda
    expect(clases.find((c) => c.fecha === '2027-03-23')!.horaInicio).toBe('18:30');
  });

  it('conserva registros de franjas borradas y clases extra', () => {
    const huerfano = registro('2027-03-16', 'borrada');
    const extra = registro('2027-03-20', 'x', { id: '2027-03-20__extra_1', origen: 'extra', slotId: null });
    const clases = expandirClases({ course, slots: [], sessions: [huerfano, extra] });
    expect(clases.map((c) => c.key)).toEqual([huerfano.id, extra.id]);
  });

  it('ordena por fecha y hora con varias franjas', () => {
    const temprano = { ...martes, id: 'a', horaInicio: '08:00' };
    const viernes = { ...martes, id: 'v', diaSemana: 5, horaInicio: '10:00' };
    const clases = expandirClases({
      course: { fechaInicio: '2027-03-15', fechaFin: '2027-03-21' },
      slots: [viernes, martes, temprano],
      sessions: [],
    });
    expect(clases.map((c) => `${c.fecha} ${c.horaInicio}`)).toEqual([
      '2027-03-16 08:00',
      '2027-03-16 17:00',
      '2027-03-19 10:00',
    ]);
  });
});
