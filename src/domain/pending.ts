import type { Clase, ISODate } from './types';

export interface Pendientes<T extends Clase = Clase> {
  /** Clases de hoy (registradas o no), en orden horario. */
  hoy: T[];
  /** Clases de días anteriores sin registrar, de la más reciente a la más vieja. */
  olvidadas: T[];
}

export function estaRegistrada(c: Clase): boolean {
  return c.doc !== null;
}

export function clasesPendientes<T extends Clase>(clases: T[], hoy: ISODate): Pendientes<T> {
  return {
    hoy: clases.filter((c) => c.fecha === hoy),
    olvidadas: clases.filter((c) => c.fecha < hoy && !estaRegistrada(c)).reverse(),
  };
}

/**
 * Qué clase mostrar por defecto al entrar a "Asistencia": la de hoy sin registrar,
 * si no la última olvidada, si no la de hoy, si no la próxima, si no la última.
 */
export function claseSugerida(clases: Clase[], hoy: ISODate): Clase | null {
  const deHoy = clases.filter((c) => c.fecha === hoy);
  const hoyPendiente = deHoy.find((c) => !estaRegistrada(c));
  if (hoyPendiente) return hoyPendiente;
  const olvidada = [...clases].reverse().find((c) => c.fecha < hoy && !estaRegistrada(c));
  if (olvidada) return olvidada;
  if (deHoy.length > 0) return deHoy[0];
  const proxima = clases.find((c) => c.fecha > hoy);
  return proxima ?? clases[clases.length - 1] ?? null;
}
