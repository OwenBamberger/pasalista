import { useState } from 'react';
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import DeleteForeverOutlined from '@mui/icons-material/DeleteForeverOutlined';
import { FirebaseError } from 'firebase/app';
import { EmailAuthProvider, deleteUser, reauthenticateWithCredential, updatePassword, type User } from 'firebase/auth';
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore';
import CampoPassword from '../components/CampoPassword';
import { db } from '../lib/firebase';
import { guardarAvisoIngreso, olvidarSesion } from '../lib/session';
import { useSyncState } from '../lib/sync';
import { deleteAccountData } from '../data/writes';

function mensajeCuenta(e: unknown): string {
  const code = e instanceof FirebaseError ? e.code : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'La contraseña actual no es correcta.';
    case 'auth/weak-password':
      return 'La contraseña nueva debe tener al menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Esperá unos minutos y probá de nuevo.';
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'No hay conexión. Probá de nuevo cuando tengas internet.';
    default:
      return 'Ocurrió un error. Probá de nuevo.';
  }
}

async function reautenticar(user: User, password: string) {
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password));
}

export function CambiarPassword({ user }: { user: User }) {
  const { online } = useSyncState();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null);

  async function cambiar() {
    setEnviando(true);
    setResultado(null);
    try {
      await reautenticar(user, actual);
      await updatePassword(user, nueva);
      setActual('');
      setNueva('');
      setResultado({ ok: true, texto: 'Listo: la próxima vez entrá con la contraseña nueva.' });
    } catch (e) {
      setResultado({ ok: false, texto: mensajeCuenta(e) });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Cambiar contraseña
        </Typography>
        <Stack spacing={2}>
          <CampoPassword label="Contraseña actual" value={actual} onChange={(e) => setActual(e.target.value)} autoComplete="current-password" />
          <CampoPassword
            label="Contraseña nueva"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            autoComplete="new-password"
            helperText="Al menos 6 caracteres"
          />
          {resultado && <Alert severity={resultado.ok ? 'success' : 'error'}>{resultado.texto}</Alert>}
          {!online && <Alert severity="info">Para cambiar la contraseña necesitás conexión.</Alert>}
          <Button variant="contained" sx={{ alignSelf: 'flex-end' }} disabled={!online || enviando || !actual || nueva.length < 6} onClick={cambiar}>
            {enviando ? 'Cambiando…' : 'Cambiar contraseña'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function BorrarCuenta({ user }: { user: User }) {
  const { online } = useSyncState();
  const [abierto, setAbierto] = useState(false);
  const [password, setPassword] = useState('');
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function borrar() {
    setBorrando(true);
    setError(null);
    try {
      await reautenticar(user, password);
      await deleteAccountData(user.uid);
      olvidarSesion();
      await deleteUser(user);
    } catch (e) {
      setError(mensajeCuenta(e));
      setBorrando(false);
      return;
    }
    // La cuenta ya no existe: se limpia lo guardado en este dispositivo y se vuelve a la pantalla de ingreso.
    try {
      await terminate(db);
      await clearIndexedDbPersistence(db);
    } catch {
      // si no se puede limpiar la caché, igual se sigue
    }
    for (const almacen of [localStorage, sessionStorage]) {
      for (const k of Object.keys(almacen)) if (k.startsWith('pasalista:')) almacen.removeItem(k);
    }
    // La app ya pasó sola a la pantalla de ingreso; el aviso lo muestra la carga nueva.
    guardarAvisoIngreso('Tu cuenta y todos tus datos se borraron.', true);
    window.location.assign('/login');
  }

  return (
    <Card sx={{ borderColor: 'error.light' }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Borrar mi cuenta
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Borra la cuenta y todos sus datos: cursos, alumnos, asistencia, notas y vacaciones. No se puede deshacer.
        </Typography>
        <Button variant="outlined" color="error" startIcon={<DeleteForeverOutlined />} onClick={() => setAbierto(true)}>
          Borrar mi cuenta
        </Button>
      </CardContent>
      <Dialog open={abierto} onClose={() => !borrando && setAbierto(false)} fullWidth maxWidth="xs">
        <DialogTitle>¿Borrar tu cuenta?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Se borran para siempre tu cuenta y <b>todos</b> tus datos: cursos, alumnos, asistencia, notas y vacaciones. Si querés
            guardar algo, descargá antes los PDF o las planillas de cada curso.
          </Typography>
          <CampoPassword label="Tu contraseña" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" sx={{ mt: 1 }} />
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
          {!online && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Para borrar la cuenta necesitás conexión.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAbierto(false)} disabled={borrando}>
            Cancelar
          </Button>
          <Button variant="contained" color="error" onClick={borrar} disabled={!online || !password || borrando}>
            {borrando ? 'Borrando…' : 'Borrar todo'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
