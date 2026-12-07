import { describe, expect, it } from 'vitest';
import { feriadoDe, pascua, trasladar } from './feriados';

describe('feriados', () => {
  it('calcula la Pascua', () => {
    expect(pascua(2025)).toBe('2025-04-20');
    expect(pascua(2026)).toBe('2026-04-05');
    expect(pascua(2027)).toBe('2027-03-28');
  });

  it('reconoce inamovibles, Carnaval y Viernes Santo', () => {
    expect(feriadoDe('2026-07-09')?.nombre).toBe('Día de la Independencia');
    expect(feriadoDe('2026-02-16')?.nombre).toBe('Carnaval');
    expect(feriadoDe('2026-02-17')?.nombre).toBe('Carnaval');
    expect(feriadoDe('2026-04-03')?.nombre).toBe('Viernes Santo');
    expect(feriadoDe('2027-02-08')?.nombre).toBe('Carnaval');
    expect(feriadoDe('2027-03-26')?.nombre).toBe('Viernes Santo');
    expect(feriadoDe('2026-07-08')).toBeNull();
  });

  it('usa las fechas oficiales de 2026 (traslados, puentes y la visita del papa)', () => {
    expect(feriadoDe('2026-06-15')?.nombre).toMatch(/Güemes/);
    expect(feriadoDe('2026-06-17')).toBeNull();
    expect(feriadoDe('2026-11-23')?.nombre).toBe('Día de la Soberanía Nacional');
    expect(feriadoDe('2026-11-20')).toBeNull();
    expect(feriadoDe('2026-03-23')?.nombre).toBe('Día no laborable con fines turísticos');
    expect(feriadoDe('2026-12-07')?.nombre).toBe('Día no laborable con fines turísticos');
    expect(feriadoDe('2026-11-09')?.nombre).toMatch(/papa/);
  });

  it('aplica la regla de traslado de la ley en los años sin decreto', () => {
    expect(trasladar('2027-06-17')).toBe('2027-06-21'); // jueves → lunes siguiente
    expect(trasladar('2027-08-17')).toBe('2027-08-16'); // martes → lunes anterior
    expect(trasladar('2027-11-20')).toBe('2027-11-20'); // sábado: queda
    expect(feriadoDe('2027-10-11')?.nombre).toBe('Día del Respeto a la Diversidad Cultural');
  });
});
