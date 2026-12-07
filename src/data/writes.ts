/**
 * Escrituras a Firestore. Ninguna se espera con await en la UI: con la caché persistente
 * el cambio se ve al instante y, si no hay conexión, queda encolado hasta que vuelva.
 */
import { deleteDoc, deleteField, doc, getDocs, getDocsFromServer, setDoc, updateDoc, writeBatch, type DocumentReference } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { track } from '../lib/sync';
import { dividirFranja, extraKey } from '../domain/schedule';
import type { ColumnaNota, ValorNota } from '../domain/grades';
import type { Clase, ClaseExtra, Course, ISODate, MotivoSuspension, Profile, Receso, SessionDoc, Slot, Student } from '../domain/types';
import { courseRef, coursesCol, extrasCol, recesosCol, sessionsCol, slotsCol, studentsCol, userRef } from './refs';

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
  for (const col of [studentsCol(uid, courseId), slotsCol(uid, courseId), sessionsCol(uid, courseId), extrasCol(uid, courseId)]) {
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

// ---------- Notas ----------

export function saveColumnas(uid: string, courseId: string, columnas: ColumnaNota[]) {
  updateCourse(uid, courseId, { columnasNota: columnas });
}

export function saveNota(uid: string, courseId: string, studentId: string, columnaId: string, valor: ValorNota | null) {
  track(updateDoc(doc(studentsCol(uid, courseId), studentId), { [`notas.${columnaId}`]: valor === null ? deleteField() : valor }));
}

// ---------- Clases extra y movidas ----------

export function addExtra(uid: string, courseId: string, extra: Omit<ClaseExtra, 'id'>): string {
  const ref = doc(extrasCol(uid, courseId));
  track(setDoc(ref, extra));
  return extraKey({ id: ref.id, fecha: extra.fecha });
}

/** Borra una clase extra y, si estaba registrada, su registro. Si reemplazaba a una clase movida, la restaura. */
export function deleteExtra(uid: string, courseId: string, extra: ClaseExtra, sessions: SessionDoc[]) {
  const batch = writeBatch(db);
  batch.delete(doc(extrasCol(uid, courseId), extra.id));
  batch.delete(doc(sessionsCol(uid, courseId), extraKey(extra)));
  if (extra.reemplazaA) {
    const movida = extra.reemplazaClave
      ? sessions.find((s) => s.id === extra.reemplazaClave && s.estado === 'movida')
      : sessions.find((s) => s.estado === 'movida' && s.fecha === extra.reemplazaA && s.movidaA === extra.fecha);
    if (movida) batch.delete(doc(sessionsCol(uid, courseId), movida.id));
  }
  track(batch.commit());
}

/** Mueve una clase a otro día: la original queda como "movida" y se crea una clase extra que la reemplaza. */
export function moveClase(
  uid: string,
  courseId: string,
  clase: Clase,
  destino: Pick<ClaseExtra, 'fecha' | 'horaInicio' | 'duracionMin'>,
): string {
  const extraRef = doc(extrasCol(uid, courseId));
  const batch = writeBatch(db);
  batch.set(extraRef, { ...destino, reemplazaA: clase.fecha, reemplazaClave: clase.key });
  const movida: Omit<SessionDoc, 'id'> = {
    fecha: clase.fecha,
    horaInicio: clase.horaInicio,
    duracionMin: clase.duracionMin,
    origen: clase.origen,
    slotId: clase.slotId,
    estado: 'movida',
    motivoSuspension: null,
    causaAusenciaDocente: null,
    ausencias: {},
    tomadaEn: new Date().toISOString(),
    movidaA: destino.fecha,
    ...(clase.doc?.observaciones ? { observaciones: clase.doc.observaciones } : {}),
  };
  batch.set(doc(sessionsCol(uid, courseId), clase.key), movida);
  track(batch.commit());
  return extraKey({ id: extraRef.id, fecha: destino.fecha });
}

/** Registra varias clases (de cualquier curso) como suspendidas, en una sola escritura. */
export function suspenderClases(uid: string, clases: { courseId: string; clase: Clase }[], motivo: MotivoSuspension) {
  const batch = writeBatch(db);
  const ahora = new Date().toISOString();
  for (const { courseId, clase } of clases) {
    const registro: Omit<SessionDoc, 'id'> = {
      fecha: clase.fecha,
      horaInicio: clase.horaInicio,
      duracionMin: clase.duracionMin,
      origen: clase.origen,
      slotId: clase.slotId,
      estado: 'suspendida',
      motivoSuspension: motivo,
      causaAusenciaDocente: null,
      ausencias: {},
      tomadaEn: ahora,
    };
    batch.set(doc(sessionsCol(uid, courseId), clase.key), registro);
  }
  track(batch.commit());
}

// ---------- Recesos ----------

export function addReceso(uid: string, receso: Omit<Receso, 'id'>) {
  track(setDoc(doc(recesosCol(uid)), receso));
}

export function deleteReceso(uid: string, id: string) {
  track(deleteDoc(doc(recesosCol(uid), id)));
}

// ---------- Duplicar curso ----------

export function duplicateCourse(
  uid: string,
  origen: Course,
  datos: Pick<Course, 'nombre' | 'fechaInicio' | 'fechaFin' | 'color' | 'finPrimerCuatrimestre'>,
  franjas: Omit<Slot, 'id'>[],
  alumnos: Omit<Student, 'id'>[],
): string {
  const ref = doc(coursesCol(uid));
  const batch = writeBatch(db);
  const curso: Omit<Course, 'id'> = {
    nombre: datos.nombre,
    materia: origen.materia,
    escuela: origen.escuela,
    cicloLectivo: Number(datos.fechaInicio.slice(0, 4)),
    color: datos.color,
    fechaInicio: datos.fechaInicio,
    fechaFin: datos.fechaFin,
    modoConteo: origen.modoConteo,
    ordenAlumnos: origen.ordenAlumnos,
    archivadoEn: null,
    creadoEn: new Date().toISOString(),
    ...(origen.columnasNota ? { columnasNota: origen.columnasNota } : {}),
    ...(datos.finPrimerCuatrimestre ? { finPrimerCuatrimestre: datos.finPrimerCuatrimestre } : {}),
  };
  batch.set(ref, curso);
  for (const f of franjas) batch.set(doc(slotsCol(uid, ref.id)), f);
  for (const a of alumnos) batch.set(doc(studentsCol(uid, ref.id)), a);
  track(batch.commit());
  return ref.id;
}

// ---------- Cuenta ----------

/**
 * Borra todos los datos de la docente (cursos con sus alumnos, horarios, clases y clases extra; vacaciones; perfil).
 * Necesita conexión: lee del servidor para no dejar nada que no esté en la caché. Se puede repetir sin problema.
 */
export async function deleteAccountData(uid: string): Promise<void> {
  const refs: DocumentReference[] = [];
  const cursos = await getDocsFromServer(coursesCol(uid));
  for (const c of cursos.docs) {
    for (const col of [studentsCol, slotsCol, sessionsCol, extrasCol]) {
      const snap = await getDocsFromServer(col(uid, c.id));
      refs.push(...snap.docs.map((d) => d.ref));
    }
    refs.push(c.ref);
  }
  refs.push(...(await getDocsFromServer(recesosCol(uid))).docs.map((d) => d.ref));
  refs.push(userRef(uid));
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    for (const r of refs.slice(i, i + 450)) batch.delete(r);
    await batch.commit();
  }
}
