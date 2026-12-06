import { describe, expect, it } from 'vitest';
import {
  COLUMNAS_POR_DEFECTO,
  columnasDelCurso,
  formatNota,
  moverColumna,
  nuevaColumna,
  parsearNota,
  promedioNotas,
} from './grades';

describe('parsearNota', () => {
  it('acepta coma o punto decimal en las numéricas', () => {
    expect(parsearNota('7', 'numerica')).toEqual({ ok: true, valor: 7 });
    expect(parsearNota(' 7,5 ', 'numerica')).toEqual({ ok: true, valor: 7.5 });
    expect(parsearNota('8.25', 'numerica')).toEqual({ ok: true, valor: 8.25 });
  });

  it('vacío borra la nota', () => {
    expect(parsearNota('  ', 'numerica')).toEqual({ ok: true, valor: null });
    expect(parsearNota('', 'texto')).toEqual({ ok: true, valor: null });
  });

  it('rechaza texto en una columna numérica', () => {
    expect(parsearNota('TAD', 'numerica').ok).toBe(false);
    expect(parsearNota('7,5,1', 'numerica').ok).toBe(false);
    expect(parsearNota('-3', 'numerica').ok).toBe(false);
    expect(parsearNota('101', 'numerica').ok).toBe(false);
  });

  it('las pre-notas son texto libre, sin escala fija', () => {
    expect(parsearNota('TAD', 'texto')).toEqual({ ok: true, valor: 'TAD' });
    expect(parsearNota('  A  ', 'texto')).toEqual({ ok: true, valor: 'A' });
  });
});

describe('promedioNotas', () => {
  const cols = COLUMNAS_POR_DEFECTO;

  it('promedia sólo las numéricas que cuentan e ignora las vacías', () => {
    expect(promedioNotas({ pre1: 'TAD', nota1: 7, nota2: 8 }, cols)).toBe(7.5);
    expect(promedioNotas({ nota1: 6 }, cols)).toBe(6);
    expect(promedioNotas({ pre1: 'TAD' }, cols)).toBeNull();
    expect(promedioNotas(undefined, cols)).toBeNull();
  });

  it('respeta columnas que no cuentan para el promedio', () => {
    const extra = [...cols, { id: 'x', nombre: 'TP', tipo: 'numerica' as const, cuatrimestre: null, cuentaPromedio: false }];
    expect(promedioNotas({ nota1: 6, nota2: 8, x: 1 }, extra)).toBe(7);
  });
});

describe('columnas', () => {
  it('un curso sin configurar usa las 4 por defecto', () => {
    expect(columnasDelCurso({}).map((c) => c.id)).toEqual(['pre1', 'nota1', 'pre2', 'nota2']);
    expect(columnasDelCurso({ columnasNota: [] })).toEqual([]);
  });

  it('nuevaColumna genera un id libre', () => {
    const c = nuevaColumna([{ ...COLUMNAS_POR_DEFECTO[0], id: 'col2' }]);
    expect(c.id).toBe('col3');
  });

  it('moverColumna intercambia con la vecina y no se sale de los bordes', () => {
    expect(moverColumna(COLUMNAS_POR_DEFECTO, 'nota1', -1).map((c) => c.id)).toEqual(['nota1', 'pre1', 'pre2', 'nota2']);
    expect(moverColumna(COLUMNAS_POR_DEFECTO, 'pre1', -1)).toBe(COLUMNAS_POR_DEFECTO);
  });

  it('formatNota usa coma decimal', () => {
    expect(formatNota(7.5)).toBe('7,5');
    expect(formatNota(20 / 3)).toBe('6,67');
    expect(formatNota('TMD')).toBe('TMD');
    expect(formatNota(undefined)).toBe('');
  });
});
