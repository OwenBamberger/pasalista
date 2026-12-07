import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, setDoc, terminate, type Firestore } from 'firebase/firestore';

const HOST = '127.0.0.1';

interface Docente {
  app: FirebaseApp;
  db: Firestore;
  uid: string;
}

/** Cada docente usa su propia instancia de la app, como si fuera otro dispositivo. */
async function docente(nombre: string): Promise<Docente> {
  const app = initializeApp({ apiKey: 'demo-key', projectId: 'demo-pasalista' }, nombre);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${HOST}:9099`, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, HOST, 8080);
  const cred = await createUserWithEmailAndPassword(auth, `${nombre}-${Date.now()}@ejemplo.com`, 'secreta123');
  return { app, db, uid: cred.user.uid };
}

let ana: Docente;
let beto: Docente;

beforeAll(async () => {
  ana = await docente('ana');
  beto = await docente('beto');
  await setDoc(doc(ana.db, 'users', ana.uid, 'courses', 'c1'), { nombre: '3° B' });
  await setDoc(doc(ana.db, 'users', ana.uid, 'courses', 'c1', 'students', 's1'), { apellido: 'Pérez' });
});

afterAll(async () => {
  for (const d of [ana, beto]) {
    await terminate(d.db);
    await deleteApp(d.app);
  }
});

describe('reglas de Firestore', () => {
  it('un docente lee y escribe sus propios datos', async () => {
    const snap = await getDoc(doc(ana.db, 'users', ana.uid, 'courses', 'c1', 'students', 's1'));
    expect(snap.data()).toEqual({ apellido: 'Pérez' });
    await expect(setDoc(doc(ana.db, 'users', ana.uid), { nombre: 'Ana' })).resolves.toBeUndefined();
  });

  it('otro docente no puede leer esos datos', async () => {
    await expect(getDoc(doc(beto.db, 'users', ana.uid, 'courses', 'c1'))).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(getDoc(doc(beto.db, 'users', ana.uid, 'courses', 'c1', 'students', 's1'))).rejects.toMatchObject({ code: 'permission-denied' });
  });

  it('otro docente no puede escribir esos datos', async () => {
    await expect(setDoc(doc(beto.db, 'users', ana.uid, 'courses', 'c2'), { nombre: 'intruso' })).rejects.toMatchObject({ code: 'permission-denied' });
  });

  it('otro docente no puede borrar esos datos, y el dueño sí (borrar la cuenta)', async () => {
    await expect(deleteDoc(doc(beto.db, 'users', ana.uid, 'courses', 'c1', 'students', 's1'))).rejects.toMatchObject({ code: 'permission-denied' });
    await setDoc(doc(ana.db, 'users', ana.uid, 'recesos', 'r1'), { nombre: 'Vacaciones' });
    await expect(deleteDoc(doc(ana.db, 'users', ana.uid, 'recesos', 'r1'))).resolves.toBeUndefined();
  });

  it('sin sesión no se puede leer nada', async () => {
    const app = initializeApp({ apiKey: 'demo-key', projectId: 'demo-pasalista' }, 'anonimo');
    const db = getFirestore(app);
    connectFirestoreEmulator(db, HOST, 8080);
    await expect(getDoc(doc(db, 'users', ana.uid))).rejects.toMatchObject({ code: 'permission-denied' });
    await terminate(db);
    await deleteApp(app);
  });
});
