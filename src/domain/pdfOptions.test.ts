import { describe, expect, it } from 'vitest';
import { alternarOculta, cantidadDeCambios, normalizarOpcionesPdf, opcionesPorDefecto } from './pdfOptions';

describe('opciones del PDF', () => {
  it('por defecto muestra todo', () => {
    expect(cantidadDeCambios(opcionesPorDefecto())).toBe(0);
    expect(normalizarOpcionesPdf(undefined)).toEqual(opcionesPorDefecto());
  });

  it('completa lo que falta en opciones viejas y descarta valores inválidos', () => {
    const o = normalizarOpcionesPdf({ resumen: { mostrar: false }, alumnos: { ocultas: ['promedio', 3] }, calendario: { leyenda: 'no' } });
    expect(o.resumen).toEqual({ mostrar: false, ocultas: [] });
    expect(o.alumnos).toEqual({ mostrar: true, ocultas: ['promedio'] });
    expect(o.calendario).toEqual({ mostrar: true, leyenda: true });
    expect(o.docente.mostrar).toBe(true);
    expect(cantidadDeCambios(o)).toBe(2);
  });

  it('alterna elementos ocultos sin duplicarlos', () => {
    expect(alternarOculta(['a'], 'b', false)).toEqual(['a', 'b']);
    expect(alternarOculta(['a', 'b'], 'b', false)).toEqual(['a', 'b']);
    expect(alternarOculta(['a', 'b'], 'a', true)).toEqual(['b']);
  });
});
