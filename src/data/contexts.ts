import { createContext, useContext } from 'react';
import type { User } from 'firebase/auth';
import type { ClaseExtra, Course, Profile, Receso, SessionDoc, Slot } from '../domain/types';

export interface AuthState {
  user: User | null;
  loading: boolean;
}
export const AuthContext = createContext<AuthState>({ user: null, loading: true });
export const useAuth = () => useContext(AuthContext);

/** UID del usuario con sesión iniciada (sólo usar dentro de rutas protegidas). */
export function useUid(): string {
  const { user } = useAuth();
  if (!user) throw new Error('useUid fuera de una ruta protegida');
  return user.uid;
}

export interface CourseSchedule {
  slots: Slot[];
  sessions: SessionDoc[];
  extras: ClaseExtra[];
  loaded: boolean;
}

export interface DataState {
  profile: Profile | null;
  courses: Course[];
  coursesLoaded: boolean;
  schedules: Record<string, CourseSchedule>;
  /** Recesos del docente: valen para todos sus cursos. */
  recesos: Receso[];
}

export const DataContext = createContext<DataState>({
  profile: null,
  courses: [],
  coursesLoaded: false,
  schedules: {},
  recesos: [],
});

export const useData = () => useContext(DataContext);

const VACIO: CourseSchedule = { slots: [], sessions: [], extras: [], loaded: false };

export function useCourse(courseId: string | undefined) {
  const { courses, coursesLoaded, schedules } = useData();
  const course = courses.find((c) => c.id === courseId) ?? null;
  return { course, loaded: coursesLoaded, schedule: (courseId && schedules[courseId]) || VACIO };
}
