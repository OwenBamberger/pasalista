import { describe, expect, it } from 'vitest';
import { unidadesDeClase } from './units';

describe('unidadesDeClase', () => {
  it.each([
    [14, 1],
    [15, 1],
    [45, 1],
    [60, 1],
    [61, 2],
    [80, 2],
    [120, 2],
    [121, 3],
    [180, 3],
  ])('porHora: %i min = %i clase(s)', (min, esperado) => {
    expect(unidadesDeClase(min, 'porHora')).toBe(esperado);
  });

  it.each([14, 60, 61, 120, 240])('porDia: %i min = 1 clase', (min) => {
    expect(unidadesDeClase(min, 'porDia')).toBe(1);
  });
});
