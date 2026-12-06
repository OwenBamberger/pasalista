import type { ModoConteo } from './types';

/**
 * Cuántas "clases" vale una clase de un día para los totales.
 * - porHora (por defecto): cada hora iniciada cuenta como 1 → hasta 60 min = 1, 61–120 = 2, 121–180 = 3…
 *   Una clase de menos de 15 minutos también cuenta como 1 (nunca vale 0).
 * - porDia: cada día cuenta como 1, dure lo que dure.
 */
export function unidadesDeClase(duracionMin: number, modo: ModoConteo): number {
  if (modo === 'porDia') return 1;
  return Math.max(1, Math.ceil(duracionMin / 60));
}
