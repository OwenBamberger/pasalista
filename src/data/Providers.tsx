import { useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { onSnapshot, type QuerySnapshot } from 'firebase/firestore';
import { auth } from '../lib/firebase';
import { trackStartupPendingWrites } from '../lib/sync';
import { cerrarSesionVencida, esSesionInvalida, registrarCambioDeSesion } from '../lib/session';
import type { ClaseExtra, Course, Profile, Receso, SessionDoc, Slot } from '../domain/types';
import { AuthContext, DataContext, type CourseSchedule, type DataState } from './contexts';
import { coursesCol, extrasCol, recesosCol, sessionsCol, slotsCol, userRef } from './refs';

function docsDe<T>(snap: QuerySnapshot): T[] {
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        if (user) trackStartupPendingWrites();
        registrarCambioDeSesion(user?.uid ?? null);
        setState({ user, loading: false });
      }),
    [],
  );
  // Si la sesión guardada ya no sirve (cuenta borrada, emulador reiniciado), se cierra en vez de quedarse
  // trabada en "Sincronizando…". Sin conexión no se revisa: la app tiene que seguir andando.
  const user = state.user;
  useEffect(() => {
    if (!user) return;
    const revisar = () => {
      if (!navigator.onLine) return;
      user.getIdToken(true).catch((e: { code?: string }) => {
        if (!esSesionInvalida(e?.code)) return;
        void cerrarSesionVencida();
      });
    };
    revisar();
    window.addEventListener('online', revisar);
    return () => window.removeEventListener('online', revisar);
  }, [user]);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

/**
 * Escucha en vivo el perfil, los recesos, los cursos y las franjas, clases y clases extra de cada curso.
 * Los datos de un docente son pocos, así que se cargan todos y todo se calcula en el cliente.
 */
export function DataProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoaded, setCoursesLoaded] = useState(false);
  const [schedules, setSchedules] = useState<Record<string, CourseSchedule>>({});
  const [recesos, setRecesos] = useState<Receso[]>([]);
  const listeners = useRef(new Map<string, () => void>());

  useEffect(() => {
    const offProfile = onSnapshot(userRef(uid), (snap) => setProfile((snap.data() as Profile) ?? null));
    const offRecesos = onSnapshot(recesosCol(uid), (snap) => setRecesos(docsDe<Receso>(snap)));
    const offCourses = onSnapshot(coursesCol(uid), (snap) => {
      setCourses(docsDe<Course>(snap));
      setCoursesLoaded(true);
    });
    const activos = listeners.current;
    return () => {
      offProfile();
      offRecesos();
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
      const parcial = { slots: false, sessions: false, extras: false };
      const actualizar = (patch: Partial<CourseSchedule>, cual: keyof typeof parcial) => {
        parcial[cual] = true;
        setSchedules((prev) => {
          const previo = prev[id] ?? { slots: [], sessions: [], extras: [], loaded: false };
          return { ...prev, [id]: { ...previo, ...patch, loaded: parcial.slots && parcial.sessions && parcial.extras } };
        });
      };
      const offSlots = onSnapshot(slotsCol(uid, id), (s) => actualizar({ slots: docsDe<Slot>(s) }, 'slots'));
      const offSessions = onSnapshot(sessionsCol(uid, id), (s) =>
        actualizar({ sessions: docsDe<SessionDoc>(s) }, 'sessions'),
      );
      const offExtras = onSnapshot(extrasCol(uid, id), (s) => actualizar({ extras: docsDe<ClaseExtra>(s) }, 'extras'));
      activos.set(id, () => {
        offSlots();
        offSessions();
        offExtras();
      });
    }
  }, [uid, ids]);

  const value: DataState = { profile, courses, coursesLoaded, schedules, recesos };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
