import { signOut } from 'firebase/auth';
import { auth } from './firebase';

export { esSesionInvalida } from './authErrors';

const CLAVE_AVISO = 'pasalista:avisoIngreso';

/** Mensaje para mostrar en la pantalla de ingreso (sesión vencida, cuenta borrada). */
export function guardarAvisoIngreso(texto: string) {
  try {
    sessionStorage.setItem(CLAVE_AVISO, texto);
  } catch {
    // sin almacenamiento disponible
  }
  window.dispatchEvent(new Event(CLAVE_AVISO));
}

/** Llama a `cb` con el aviso pendiente, ahora y cada vez que se guarde uno nuevo. Devuelve la función para dejar de escuchar. */
export function escucharAvisoIngreso(cb: (texto: string) => void): () => void {
  const tomar = () => {
    const t = tomarAvisoIngreso();
    if (t) cb(t);
  };
  tomar();
  window.addEventListener(CLAVE_AVISO, tomar);
  return () => window.removeEventListener(CLAVE_AVISO, tomar);
}

export function tomarAvisoIngreso(): string | null {
  try {
    const t = sessionStorage.getItem(CLAVE_AVISO);
    sessionStorage.removeItem(CLAVE_AVISO);
    return t;
  } catch {
    return null;
  }
}

/**
 * Marca de "hay una sesión abierta en este dispositivo". Si Auth la descarta sola (cuenta borrada,
 * emulador reiniciado) la marca sigue ahí y se avisa; al cerrar sesión a propósito se borra antes.
 */
const CLAVE_SESION = 'pasalista:sesionAbierta';

function leerMarca(): string | null {
  try {
    return localStorage.getItem(CLAVE_SESION);
  } catch {
    return null;
  }
}

function escribirMarca(uid: string | null) {
  try {
    if (uid) localStorage.setItem(CLAVE_SESION, uid);
    else localStorage.removeItem(CLAVE_SESION);
  } catch {
    // sin almacenamiento disponible
  }
}

/** Llamar en cada cambio de usuario: avisa si la sesión se cerró sin que la docente la cerrara. */
export function registrarCambioDeSesion(uid: string | null) {
  if (!uid && leerMarca()) guardarAvisoIngreso('Tu sesión venció. Volvé a ingresar.');
  escribirMarca(uid);
}

/** Cerrar sesión a propósito (sin aviso de "sesión vencida"). */
export function cerrarSesion(): Promise<void> {
  escribirMarca(null);
  return signOut(auth);
}

/** Cerrar una sesión que ya no sirve: la próxima pantalla de ingreso lo avisa. */
export function cerrarSesionVencida(): Promise<void> {
  return signOut(auth);
}
