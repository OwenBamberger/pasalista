import type { OrdenAlumnos, Student } from './types';

const collator = new Intl.Collator('es', { sensitivity: 'base' });

export function compararAlfabetico(a: Pick<Student, 'apellido' | 'nombre'>, b: Pick<Student, 'apellido' | 'nombre'>) {
  return collator.compare(a.apellido, b.apellido) || collator.compare(a.nombre, b.nombre);
}

export function ordenarAlumnos<T extends Student>(students: T[], orden: OrdenAlumnos): T[] {
  const copia = [...students];
  if (orden === 'manual') {
    return copia.sort((a, b) => a.posicion - b.posicion || compararAlfabetico(a, b));
  }
  return copia.sort(compararAlfabetico);
}

export function nombreCompleto(s: Pick<Student, 'apellido' | 'nombre'>): string {
  if (!s.apellido) return s.nombre;
  if (!s.nombre) return s.apellido;
  return `${s.apellido}, ${s.nombre}`;
}

/** Clave para detectar duplicados: sin tildes, mayúsculas ni espacios extra. */
export function claveNombre(s: Pick<Student, 'apellido' | 'nombre'>): string {
  return `${s.apellido} ${s.nombre}`
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cómo interpretar las líneas sin coma. */
export type FormatoLista = 'nombreApellido' | 'apellidoNombre';

export interface AlumnoParseado {
  apellido: string;
  nombre: string;
  duplicado: boolean;
}

const RUIDO = /^(alumnos?|estudiantes?|profesor(es|as)?|docentes?|\d+\s+(alumnos?|estudiantes?))$/i;

/**
 * Convierte una lista pegada (por ejemplo, copiada de la pestaña "Personas" de Google Classroom)
 * en alumnos. Una persona por línea. "Apellido, Nombre" siempre se respeta; sin coma se usa `formato`
 * (la última palabra como apellido, o la primera). Ignora líneas vacías, emails, numeración y encabezados.
 */
export function parsearLista(
  texto: string,
  formato: FormatoLista,
  existentes: Pick<Student, 'apellido' | 'nombre'>[] = [],
): AlumnoParseado[] {
  const vistos = new Set(existentes.map(claveNombre));
  const resultado: AlumnoParseado[] = [];

  for (const linea of texto.split(/\r?\n/)) {
    const limpia = linea
      .replace(/^\s*(\d+[.)-]?|[-•*·])\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!limpia || limpia.includes('@') || RUIDO.test(limpia)) continue;

    let apellido: string;
    let nombre: string;
    if (limpia.includes(',')) {
      const i = limpia.indexOf(',');
      apellido = limpia.slice(0, i).trim();
      nombre = limpia.slice(i + 1).trim();
    } else {
      const partes = limpia.split(' ');
      if (partes.length === 1) {
        apellido = partes[0];
        nombre = '';
      } else if (formato === 'nombreApellido') {
        apellido = partes[partes.length - 1];
        nombre = partes.slice(0, -1).join(' ');
      } else {
        apellido = partes[0];
        nombre = partes.slice(1).join(' ');
      }
    }

    const clave = claveNombre({ apellido, nombre });
    resultado.push({ apellido, nombre, duplicado: vistos.has(clave) });
    vistos.add(clave);
  }
  return resultado;
}
