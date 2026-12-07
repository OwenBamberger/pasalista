import type { TamanoLetra } from '../domain/types';
import { usePref } from './prefs';

/** Porcentaje del tamaño de letra base del navegador. La tipografía de la app está en rem, así que escala sola. */
export const ESCALA_LETRA: Record<TamanoLetra, number> = {
  chica: 87.5,
  normal: 100,
  grande: 112.5,
  muyGrande: 125,
};

export const NOMBRES_TAMANO: Record<TamanoLetra, string> = {
  chica: 'Chica',
  normal: 'Normal',
  grande: 'Grande',
  muyGrande: 'Muy grande',
};

/** El tamaño elegido en este dispositivo (se guarda también en el perfil). */
export function useTamanoLetra(): [TamanoLetra, (t: TamanoLetra) => void] {
  const [valor, guardar] = usePref<TamanoLetra>('tamanoLetra', 'normal');
  return [valor in ESCALA_LETRA ? valor : 'normal', guardar];
}
