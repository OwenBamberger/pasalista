import { useEffect, useState } from 'react';
import { onSnapshot } from 'firebase/firestore';
import { ordenarAlumnos } from '../domain/students';
import type { OrdenAlumnos, Student } from '../domain/types';
import { useUid } from './contexts';
import { studentsCol } from './refs';

/** Alumnos de un curso, en vivo y ya ordenados según la preferencia del curso. */
export function useStudents(courseId: string, orden: OrdenAlumnos = 'alfabetico') {
  const uid = useUid();
  const [state, setState] = useState<{ courseId: string; students: Student[] } | null>(null);

  useEffect(
    () =>
      onSnapshot(studentsCol(uid, courseId), (snap) =>
        setState({ courseId, students: snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Student) }),
      ),
    [uid, courseId],
  );

  const vigente = state?.courseId === courseId ? state : null;
  return {
    students: vigente ? ordenarAlumnos(vigente.students, orden) : [],
    loaded: vigente !== null,
  };
}
