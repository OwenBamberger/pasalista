import { useCallback, useSyncExternalStore } from 'react';

/**
 * Preferencias de visualización guardadas en este dispositivo, compartidas por todos los componentes
 * que las usan (cambiar el orden en "Mis cursos" también reordena el menú lateral).
 * `sesion` usa sessionStorage (se olvida al cerrar la app); si no, localStorage.
 */
const oyentes = new Set<() => void>();

function almacen(sesion: boolean): Storage | null {
  try {
    return sesion ? sessionStorage : localStorage;
  } catch {
    return null;
  }
}

function leer(clave: string, sesion: boolean): string | null {
  try {
    return almacen(sesion)?.getItem(`pasalista:${clave}`) ?? null;
  } catch {
    return null;
  }
}

export function usePref<T extends string | number | boolean>(clave: string, porDefecto: T, sesion = false): [T, (v: T) => void] {
  const crudo = useSyncExternalStore(
    (cb) => {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
    () => leer(clave, sesion),
  );
  let valor = porDefecto;
  if (crudo !== null) {
    try {
      valor = JSON.parse(crudo) as T;
    } catch {
      // valor guardado inválido: se usa el de por defecto
    }
  }
  const guardar = useCallback(
    (v: T) => {
      try {
        almacen(sesion)?.setItem(`pasalista:${clave}`, JSON.stringify(v));
      } catch {
        // sin almacenamiento disponible
      }
      oyentes.forEach((cb) => cb());
    },
    [clave, sesion],
  );
  return [valor, guardar];
}
