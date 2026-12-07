import { describe, expect, it } from 'vitest';
import { celdasDelMes, diasDeSemana, etiquetaMes, etiquetaSemana, lunesDe } from './calendarViews';

describe('vistas del calendario', () => {
  it('encuentra el lunes de la semana', () => {
    expect(lunesDe('2026-12-07')).toBe('2026-12-07');
    expect(lunesDe('2026-12-13')).toBe('2026-12-07');
    expect(lunesDe('2027-01-01')).toBe('2026-12-28');
  });

  it('arma la semana de lunes a domingo', () => {
    expect(diasDeSemana('2026-12-28')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  });

  it('arma la grilla del mes empezando el lunes', () => {
    const c = celdasDelMes('2026-12'); // 1/12/2026 es martes
    expect(c[0]).toBeNull();
    expect(c[1]).toBe('2026-12-01');
    expect(c.length % 7).toBe(0);
    expect(c.filter(Boolean)).toHaveLength(31);
  });

  it('nombra la semana y el mes', () => {
    expect(etiquetaSemana('2026-12-07')).toBe('7 al 13 de diciembre de 2026');
    expect(etiquetaSemana('2026-11-30')).toBe('30 de noviembre al 6 de diciembre de 2026');
    expect(etiquetaSemana('2026-12-28')).toBe('28 de diciembre de 2026 al 3 de enero de 2027');
    expect(etiquetaMes('2026-12')).toBe('Diciembre 2026');
  });
});
