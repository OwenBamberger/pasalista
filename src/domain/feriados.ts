import { addDaysISO, isoWeekday } from './dates';
import type { ISODate } from './types';

/**
 * Feriados nacionales de la Argentina (Ley 27.399), para sugerir suspender las clases.
 * No se muestran como lista: sólo se usan para el aviso "Hoy es feriado" en la página principal.
 */

/** Domingo de Pascua (algoritmo de Meeus/Jones/Butcher, calendario gregoriano). */
export function pascua(anio: number): ISODate {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

const INAMOVIBLES: [string, string][] = [
  ['01-01', 'Año Nuevo'],
  ['03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'],
  ['04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'],
  ['05-01', 'Día del Trabajador'],
  ['05-25', 'Día de la Revolución de Mayo'],
  ['06-20', 'Paso a la Inmortalidad del General Manuel Belgrano'],
  ['07-09', 'Día de la Independencia'],
  ['12-08', 'Inmaculada Concepción de María'],
  ['12-25', 'Navidad'],
];

const TRASLADABLES: [string, string][] = [
  ['06-17', 'Paso a la Inmortalidad del General Martín Miguel de Güemes'],
  ['08-17', 'Paso a la Inmortalidad del General José de San Martín'],
  ['10-12', 'Día del Respeto a la Diversidad Cultural'],
  ['11-20', 'Día de la Soberanía Nacional'],
];

const TURISTICO = 'Día no laborable con fines turísticos';

/**
 * Lo que fija cada año el Gobierno: fechas de los trasladables (cuando difieren de la regla de la ley),
 * días no laborables con fines turísticos y feriados extraordinarios.
 * 2026: Resolución 164/2025 (puentes), traslados oficiales y DNU 1103/2026 (visita del papa).
 * 2027: al 7/12/2026 todavía no se habían fijado; se usa la regla de la ley.
 */
const POR_ANIO: Record<number, { trasladados?: Record<string, ISODate>; extra?: [ISODate, string][] }> = {
  2026: {
    trasladados: { '06-17': '2026-06-15', '08-17': '2026-08-17', '10-12': '2026-10-12', '11-20': '2026-11-23' },
    extra: [
      ['2026-03-23', TURISTICO],
      ['2026-07-10', TURISTICO],
      ['2026-11-09', 'Feriado por la visita del papa León XIV'],
      ['2026-12-07', TURISTICO],
    ],
  },
};

/** Regla del art. 6 de la Ley 27.399: martes y miércoles pasan al lunes anterior; jueves y viernes, al lunes siguiente. */
export function trasladar(fecha: ISODate): ISODate {
  const d = isoWeekday(fecha);
  if (d === 2 || d === 3) return addDaysISO(fecha, 1 - d);
  if (d === 4 || d === 5) return addDaysISO(fecha, 8 - d);
  return fecha;
}

const cache = new Map<number, Map<ISODate, string>>();

export function feriadosDelAnio(anio: number): Map<ISODate, string> {
  const guardado = cache.get(anio);
  if (guardado) return guardado;
  const m = new Map<ISODate, string>();
  const agregar = (f: ISODate, nombre: string) => m.set(f, m.has(f) ? `${m.get(f)} y ${nombre}` : nombre);
  for (const [md, nombre] of INAMOVIBLES) agregar(`${anio}-${md}`, nombre);
  const p = pascua(anio);
  agregar(addDaysISO(p, -48), 'Carnaval');
  agregar(addDaysISO(p, -47), 'Carnaval');
  agregar(addDaysISO(p, -2), 'Viernes Santo');
  const datos = POR_ANIO[anio];
  for (const [md, nombre] of TRASLADABLES) agregar(datos?.trasladados?.[md] ?? trasladar(`${anio}-${md}`), nombre);
  for (const [f, nombre] of datos?.extra ?? []) agregar(f, nombre);
  cache.set(anio, m);
  return m;
}

/** El feriado nacional de ese día, si hay. */
export function feriadoDe(fecha: ISODate): { nombre: string } | null {
  const nombre = feriadosDelAnio(Number(fecha.slice(0, 4))).get(fecha);
  return nombre ? { nombre } : null;
}
