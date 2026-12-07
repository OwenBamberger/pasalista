import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Box, Button, Card, CardContent, IconButton, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material';
import Visibility from '@mui/icons-material/VisibilityOutlined';
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined';
import { Link as RouterLink } from 'react-router';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from '../lib/firebase';
import { saveProfile } from '../data/writes';
import { escucharAvisoIngreso } from '../lib/session';

type Modo = 'login' | 'registro' | 'recuperar';

function mensajeError(e: unknown): string {
  const code = e instanceof FirebaseError ? e.code : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'El email o la contraseña no son correctos.';
    case 'auth/invalid-email':
      return 'El email no es válido.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta con ese email.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/network-request-failed':
      return 'No hay conexión. Para iniciar sesión por primera vez en un dispositivo necesitás internet.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Esperá unos minutos y probá de nuevo.';
    default:
      return 'Ocurrió un error. Probá de nuevo.';
  }
}

const TITULOS: Record<Modo, string> = {
  login: 'Iniciar sesión',
  registro: 'Crear cuenta',
  recuperar: 'Recuperar contraseña',
};

export default function AuthPage({ modo }: { modo: Modo }) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [avisoIngreso, setAvisoIngreso] = useState<string | null>(null);
  useEffect(() => escucharAvisoIngreso(setAvisoIngreso), []);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    setEnviando(true);
    try {
      if (modo === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (modo === 'registro') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: nombre.trim() });
        saveProfile(cred.user.uid, { nombre: nombre.trim(), modoConteoDefault: 'porHora' });
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setAviso('Te enviamos un email con un enlace para elegir una contraseña nueva.');
      }
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2, bgcolor: 'background.default' }}>
      <Card sx={{ width: '100%', maxWidth: 400 }}>
        <CardContent component="form" onSubmit={enviar} sx={{ p: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.main', textAlign: 'center' }}>
            Pasalista
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 3 }}>
            Asistencia y notas de tus cursos
          </Typography>
          <Typography component="h1" variant="h6" sx={{ mb: 2 }}>
            {TITULOS[modo]}
          </Typography>
          <Stack spacing={2}>
            {modo === 'registro' && (
              <TextField label="Tu nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="name" />
            )}
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            {modo !== 'recuperar' && (
              <TextField
                label="Contraseña"
                type={verPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={modo === 'login' ? 'current-password' : 'new-password'}
                helperText={modo === 'registro' ? 'Al menos 6 caracteres' : undefined}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          onClick={() => setVerPassword(!verPassword)}
                          onMouseDown={(e) => e.preventDefault()}
                          edge="end"
                        >
                          {verPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}
            {avisoIngreso && <Alert severity="info">{avisoIngreso}</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
            {aviso && <Alert severity="success">{aviso}</Alert>}
            <Button type="submit" variant="contained" size="large" disabled={enviando}>
              {modo === 'login' ? 'Entrar' : modo === 'registro' ? 'Crear cuenta' : 'Enviar enlace'}
            </Button>
          </Stack>
          <Stack spacing={1} sx={{ mt: 3, textAlign: 'center' }}>
            {modo === 'login' && (
              <>
                <Link component={RouterLink} to="/recuperar">¿Olvidaste tu contraseña?</Link>
                <Typography variant="body2">
                  ¿No tenés cuenta? <Link component={RouterLink} to="/registro">Creá una</Link>
                </Typography>
              </>
            )}
            {modo !== 'login' && (
              <Link component={RouterLink} to="/login">Volver a iniciar sesión</Link>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
