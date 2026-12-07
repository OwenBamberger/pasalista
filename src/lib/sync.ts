import { useSyncExternalStore } from 'react';
import { waitForPendingWrites } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Estado de sincronización para el indicador de la barra superior.
 * Las escrituras de Firestore resuelven su promesa recién cuando el servidor las confirma,
 * así que contamos las que siguen en vuelo. Al abrir la app también esperamos las que
 * hayan quedado encoladas en el dispositivo de una sesión anterior sin conexión.
 */
interface SyncState {
  online: boolean;
  pendientes: number;
  error: string | null;
}

let state: SyncState = {
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  pendientes: 0,
  error: null,
};
const listeners = new Set<() => void>();

function set(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => set({ online: true }));
  window.addEventListener('offline', () => set({ online: false }));
}

/** Registra una escritura. No hay que esperarla: sin conexión la promesa queda pendiente. */
export function track(p: Promise<unknown>): void {
  set({ pendientes: state.pendientes + 1 });
  p.then(
    () => set({ pendientes: state.pendientes - 1 }),
    (e: unknown) => {
      console.error(e);
      set({ pendientes: state.pendientes - 1, error: e instanceof Error ? e.message : String(e) });
    },
  );
}

export function clearSyncError() {
  set({ error: null });
}

/** Al iniciar sesión: considera pendientes las escrituras encoladas de antes hasta que se confirmen. */
export function trackStartupPendingWrites() {
  // Si cambia el usuario (por ejemplo, al cerrar una sesión vencida) la espera se cancela: no es un error.
  track(waitForPendingWrites(db).catch((e: { code?: string }) => {
    if (e?.code !== 'cancelled') throw e;
  }));
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}
