import { useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { onSnapshot, type QuerySnapshot } from 'firebase/firestore';
import { auth } from '../lib/firebase';
import { trackStartupPendingWrites } from '../lib/sync';
import type { Course, Profile, SessionDoc, Slot } from '../domain/types';
import { AuthContext, DataContext, type CourseSchedule, type DataState } from './contexts';
import { coursesCol, sessionsCol, slotsCol, userRef } from './refs';

function docsDe<T>(snap: QuerySnapshot): T[] {
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        if (user) trackStartupPendingWrites();
        setState({ user, loading: false });
      }),
    [],
  );
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

/**
 * Escucha en vivo el perfil, los cursos y las franjas y clases de cada curso.
 * Los datos de un docente son pocos, así que se cargan todos y todo se calcula en el cliente.
 */
export function DataProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoaded, setCoursesLoaded] = useState(false);
  const [schedules, setSchedules] = useState<Record<string, CourseSchedule>>({});
  const listeners = useRef(new Map<string, () => void>());

  useEffect(() => {
    const offProfile = onSnapshot(userRef(uid), (snap) => setProfile((snap.data() as Profile) ?? null));
    const offCourses = onSnapshot(coursesCol(uid), (snap) => {
      setCourses(docsDe<Course>(snap));
      setCoursesLoaded(true);
    });
    const activos = listeners.current;
    return () => {
      offProfile();
      offCourses();
      activos.forEach((off) => off());
      activos.clear();
    };
  }, [uid]);

  const ids = courses.map((c) => c.id).sort().join(',');
  useEffect(() => {
    const actuales = new Set(ids ? ids.split(',') : []);
    const activos = listeners.current;
    for (const [id, off] of activos) {
      if (!actuales.has(id)) {
        off();
        activos.delete(id);
        setSchedules((prev) => {
          const resto = { ...prev };
          delete resto[id];
          return resto;
        });
      }
    }
    for (const id of actuales) {
      if (activos.has(id)) continue;
      const parcial = { slots: false, sessions: false };
      const actualizar = (patch: Partial<CourseSchedule>, cual: 'slots' | 'sessions') => {
        parcial[cual] = true;
        setSchedules((prev) => {
          const previo = prev[id] ?? { slots: [], sessions: [], loaded: false };
          return { ...prev, [id]: { ...previo, ...patch, loaded: parcial.slots && parcial.sessions } };
        });
      };
      const offSlots = onSnapshot(slotsCol(uid, id), (s) => actualizar({ slots: docsDe<Slot>(s) }, 'slots'));
      const offSessions = onSnapshot(sessionsCol(uid, id), (s) =>
        actualizar({ sessions: docsDe<SessionDoc>(s) }, 'sessions'),
      );
      activos.set(id, () => {
        offSlots();
        offSessions();
      });
    }
  }, [uid, ids]);

  const value: DataState = { profile, courses, coursesLoaded, schedules };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
