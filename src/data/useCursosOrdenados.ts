import { useMemo } from 'react';
import { ordenarCursos, type OrdenCursos } from '../domain/courseOrder';
import { todayISO } from '../domain/dates';
import type { Course } from '../domain/types';
import { usePref } from '../lib/prefs';
import { useData } from './contexts';

export function useOrdenCursos() {
  return usePref<OrdenCursos>('ordenCursos', 'nombre');
}

/** Cursos activos o archivados, en el orden que eligió el usuario en "Mis cursos". */
export function useCursosOrdenados(archivados = false): Course[] {
  const { courses, schedules } = useData();
  const [orden] = useOrdenCursos();
  return useMemo(
    () =>
      ordenarCursos(
        courses.filter((c) => !!c.archivadoEn === archivados),
        orden,
        (id) => schedules[id]?.slots ?? [],
        todayISO(),
      ),
    [courses, schedules, orden, archivados],
  );
}
