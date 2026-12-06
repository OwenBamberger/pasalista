/**
 * Escrituras a Firestore. Ninguna se espera con await en la UI: con la caché persistente
 * el cambio se ve al instante y, si no hay conexión, queda encolado hasta que vuelva.
 */
import { deleteDoc, doc, getDocs, setDoc, updateDoc, writeBatch, type DocumentReference } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { track } from '../lib/sync';
import { dividirFranja } from '../domain/schedule';
import type { Course, ISODate, Profile, SessionDoc, Slot, Student } from '../domain/types';
import { courseRef, coursesCol, sessionsCol, slotsCol, studentsCol, userRef } from './refs';

function sinId<T extends { id: string }>(obj: T): Omit<T, 'id'> {
  const { id: _id, ...resto } = obj;
  return resto;
}

// ---------- Perfil ----------

export function saveProfile(uid: string, profile: Partial<Profile>) {
  track(setDoc(userRef(uid), profile, { merge: true }));
}

// ---------- Cursos ----------

export type NuevoCurso = Omit<Course, 'id' | 'creadoEn' | 'archivadoEn'>;

export function createCourse(uid: string, data: NuevoCurso, franjas: Omit<Slot, 'id'>[]): string {
  const ref = doc(coursesCol(uid));
  const batch = writeBatch(db);
  batch.set(ref, { ...data, archivadoEn: null, creadoEn: new Date().toISOString() });
  for (const f of franjas) batch.set(doc(slotsCol(uid, ref.id)), f);
  track(batch.commit());
  return ref.id;
}

export function updateCourse(uid: string, courseId: string, patch: Partial<Omit<Course, 'id'>>) {
  track(updateDoc(courseRef(uid, courseId), patch));
}

export function setArchived(uid: string, courseId: string, archivado: boolean) {
  updateCourse(uid, courseId, { archivadoEn: archivado ? new Date().toISOString() : null });
}

export async function deleteCourse(uid: string, courseId: string) {
  const refs: DocumentReference[] = [];
  for (const col of [studentsCol(uid, courseId), slotsCol(uid, courseId), sessionsCol(uid, courseId)]) {
    const snap = await getDocs(col);
    snap.forEach((d) => refs.push(d.ref));
  }
  refs.push(courseRef(uid, courseId));
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach((r) => batch.delete(r));
    track(batch.commit());
  }
}

// ---------- Alumnos ----------

export function addStudents(uid: string, courseId: string, nuevos: Omit<Student, 'id'>[]) {
  for (let i = 0; i < nuevos.length; i += 450) {
    const batch = writeBatch(db);
    for (const s of nuevos.slice(i, i + 450)) batch.set(doc(studentsCol(uid, courseId)), s);
    track(batch.commit());
  }
}

export function updateStudent(uid: string, courseId: string, id: string, patch: Partial<Omit<Student, 'id'>>) {
  track(updateDoc(doc(studentsCol(uid, courseId), id), patch));
}

export function deleteStudent(uid: string, courseId: string, id: string) {
  track(deleteDoc(doc(studentsCol(uid, courseId), id)));
}

/** Guarda el orden manual: la posición de cada alumno es su índice en la lista. */
export function saveStudentOrder(uid: string, courseId: string, idsEnOrden: string[]) {
  const batch = writeBatch(db);
  idsEnOrden.forEach((id, posicion) => batch.update(doc(studentsCol(uid, courseId), id), { posicion }));
  track(batch.commit());
}

// ---------- Franjas horarias ----------

export function addSlot(uid: string, courseId: string, slot: Omit<Slot, 'id'>) {
  track(setDoc(doc(slotsCol(uid, courseId)), slot));
}

/** Corrige una franja en todo su período. Los días ya registrados conservan su hora y duración. */
export function updateSlot(uid: string, courseId: string, slot: Slot) {
  track(setDoc(doc(slotsCol(uid, courseId), slot.id), sinId(slot)));
}

/** Cambia el horario a partir de una fecha, sin tocar las clases anteriores. */
export function changeSlotFrom(
  uid: string,
  courseId: string,
  slot: Slot,
  desde: ISODate,
  cambios: Pick<Slot, 'diaSemana' | 'horaInicio' | 'duracionMin'>,
) {
  const { anterior, nueva } = dividirFranja(slot, desde, cambios);
  const batch = writeBatch(db);
  batch.set(doc(slotsCol(uid, courseId), slot.id), sinId(anterior));
  batch.set(doc(slotsCol(uid, courseId)), nueva);
  track(batch.commit());
}

export function deleteSlot(uid: string, courseId: string, slotId: string) {
  track(deleteDoc(doc(slotsCol(uid, courseId), slotId)));
}

// ---------- Clases ----------

export function saveSession(uid: string, courseId: string, session: SessionDoc) {
  track(setDoc(doc(sessionsCol(uid, courseId), session.id), sinId(session)));
}

/** Vuelve la clase a "sin registrar". */
export function deleteSession(uid: string, courseId: string, sessionId: string) {
  track(deleteDoc(doc(sessionsCol(uid, courseId), sessionId)));
}
