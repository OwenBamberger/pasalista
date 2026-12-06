import { formatDuracion, nombreDia } from '../domain/dates';
import { franjaTerminada } from '../domain/schedule';
import type { ISODate, Slot } from '../domain/types';

export function describirFranja(s: Pick<Slot, 'diaSemana' | 'horaInicio' | 'duracionMin'>): string {
  const dia = nombreDia(s.diaSemana);
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${s.horaInicio} (${formatDuracion(s.duracionMin)})`;
}

/** Franjas vigentes hoy o futuras, en orden de semana. */
export function franjasActuales(slots: Slot[], hoy: ISODate): Slot[] {
  return slots
    .filter((s) => !franjaTerminada(s, hoy))
    .sort((a, b) => a.diaSemana - b.diaSemana || a.horaInicio.localeCompare(b.horaInicio));
}

export function resumenHorarios(slots: Slot[], hoy: ISODate): string {
  const actuales = franjasActuales(slots, hoy);
  if (actuales.length === 0) return 'Sin horarios';
  return actuales.map(describirFranja).join(' · ');
}

export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

export type CamposFranja = Pick<Slot, 'diaSemana' | 'horaInicio' | 'duracionMin'>;

export function franjaValida(f: CamposFranja): boolean {
  return /^\d{2}:\d{2}$/.test(f.horaInicio) && Number.isFinite(f.duracionMin) && f.duracionMin >= 1 && f.duracionMin <= 600;
}
