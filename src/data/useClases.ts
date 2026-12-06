import { useMemo } from 'react';
import { expandirClases } from '../domain/schedule';
import type { Clase, Course } from '../domain/types';
import { useData, type CourseSchedule } from './contexts';

export function useClasesDeCurso(course: Course | null, schedule: CourseSchedule): Clase[] {
  return useMemo(
    () => (course ? expandirClases({ course, slots: schedule.slots, sessions: schedule.sessions }) : []),
    [course, schedule.slots, schedule.sessions],
  );
}

export interface ClaseDeCurso extends Clase {
  course: Course;
}

/** Clases de todos los cursos activos (no archivados), en orden cronológico. */
export function useClasesActivas(): { clases: ClaseDeCurso[]; loaded: boolean } {
  const { courses, coursesLoaded, schedules } = useData();
  return useMemo(() => {
    const activos = courses.filter((c) => !c.archivadoEn);
    const clases: ClaseDeCurso[] = [];
    let loaded = coursesLoaded;
    for (const course of activos) {
      const sch = schedules[course.id];
      if (!sch?.loaded) {
        loaded = false;
        continue;
      }
      for (const c of expandirClases({ course, slots: sch.slots, sessions: sch.sessions })) {
        clases.push({ ...c, course });
      }
    }
    clases.sort((a, b) =>
      a.fecha !== b.fecha ? (a.fecha < b.fecha ? -1 : 1) : a.horaInicio < b.horaInicio ? -1 : a.horaInicio > b.horaInicio ? 1 : 0,
    );
    return { clases, loaded };
  }, [courses, coursesLoaded, schedules]);
}
