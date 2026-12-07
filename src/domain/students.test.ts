import { describe, expect, it } from 'vitest';
import { capitalizarNombre, nombreCompleto, ordenarAlumnos, parsearLista } from './students';
import type { Student } from './types';

const s = (id: string, apellido: string, nombre: string, posicion: number): Student => ({
  id,
  apellido,
  nombre,
  posicion,
  fechaAlta: null,
  fechaBaja: null,
});

describe('ordenarAlumnos', () => {
  const lista = [s('1', 'Zapata', 'Ana', 0), s('2', 'Álvarez', 'Luis', 2), s('3', 'Álvarez', 'Carla', 1)];

  it('alfabético por apellido y nombre, ignorando tildes', () => {
    expect(ordenarAlumnos(lista, 'alfabetico').map((x) => x.id)).toEqual(['3', '2', '1']);
  });

  it('manual por posición', () => {
    expect(ordenarAlumnos(lista, 'manual').map((x) => x.id)).toEqual(['1', '3', '2']);
  });
});

describe('parsearLista', () => {
  it('respeta "Apellido, Nombre" y usa el formato elegido para el resto', () => {
    const texto = 'Pérez, Juan Pablo\nMaría López\n\n  3. Lucas Martín Díaz  \n';
    expect(parsearLista(texto, 'nombreApellido')).toEqual([
      { apellido: 'Pérez', nombre: 'Juan Pablo', duplicado: false },
      { apellido: 'López', nombre: 'María', duplicado: false },
      { apellido: 'Díaz', nombre: 'Lucas Martín', duplicado: false },
    ]);
    expect(parsearLista('López María', 'apellidoNombre')).toEqual([
      { apellido: 'López', nombre: 'María', duplicado: false },
    ]);
  });

  it('ignora emails y encabezados copiados de Classroom', () => {
    const texto = 'Alumnos\n25 alumnos\nAna Gómez\nana.gomez@escuela.edu.ar\n- Beto Ruiz';
    expect(parsearLista(texto, 'nombreApellido').map((x) => x.apellido)).toEqual(['Gómez', 'Ruiz']);
  });

  it('marca duplicados contra los existentes y dentro de la lista', () => {
    const texto = 'Ana Gomez\nBeto Ruiz\nbeto ruiz';
    const r = parsearLista(texto, 'nombreApellido', [{ apellido: 'Gómez', nombre: 'Ana' }]);
    expect(r.map((x) => x.duplicado)).toEqual([true, false, true]);
  });
});

describe('capitalizarNombre', () => {
  it('pone en mayúscula la primera letra de cada palabra', () => {
    expect(capitalizarNombre('juan pablo')).toBe('Juan Pablo');
    expect(capitalizarNombre('álvarez')).toBe('Álvarez');
    expect(capitalizarNombre('maría-josé')).toBe('María-José');
  });
  it('no toca lo que ya tiene mayúsculas y deja las partículas internas en minúscula', () => {
    expect(capitalizarNombre('McDonald')).toBe('McDonald');
    expect(capitalizarNombre('PÉREZ')).toBe('PÉREZ');
    expect(capitalizarNombre('maría de los ángeles')).toBe('María de los Ángeles');
  });
  it('se aplica al pegar una lista', () => {
    expect(parsearLista('pérez, juan\nlópez maría', 'apellidoNombre').map((a) => `${a.apellido}, ${a.nombre}`)).toEqual([
      'Pérez, Juan',
      'López, María',
    ]);
  });
});

describe('nombreCompleto con formato', () => {
  it('muestra "Apellido, Nombre" por defecto y "Nombre Apellido" si se pide', () => {
    const s = { apellido: 'Pérez', nombre: 'Juan' };
    expect(nombreCompleto(s)).toBe('Pérez, Juan');
    expect(nombreCompleto(s, 'nombreApellido')).toBe('Juan Pérez');
    expect(nombreCompleto({ apellido: '', nombre: 'Juan' }, 'nombreApellido')).toBe('Juan');
  });
});
