import { useState } from 'react';
import { Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import { signOut } from 'firebase/auth';
import Page from '../components/Page';
import CountingModeField from '../components/CountingModeField';
import ConfirmDialog from '../components/ConfirmDialog';
import { auth } from '../lib/firebase';
import { useSyncState } from '../lib/sync';
import { useAuth, useData, useUid } from '../data/contexts';
import { saveProfile } from '../data/writes';

export default function Profile() {
  const uid = useUid();
  const { user } = useAuth();
  const { profile } = useData();
  const { pendientes } = useSyncState();
  const [nombre, setNombre] = useState<string | null>(null);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const valorNombre = nombre ?? profile?.nombre ?? '';

  return (
    <Page titulo="Perfil" maxWidth={640}>
      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <TextField label="Tu nombre" value={valorNombre} onChange={(e) => setNombre(e.target.value)} />
              {nombre !== null && nombre.trim() !== (profile?.nombre ?? '') && (
                <Button
                  variant="contained"
                  sx={{ alignSelf: 'flex-end' }}
                  onClick={() => {
                    saveProfile(uid, { nombre: nombre.trim() });
                    setNombre(null);
                  }}
                >
                  Guardar
                </Button>
              )}
              <TextField label="Email" value={user?.email ?? ''} disabled />
            </Stack>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Valor por defecto para los cursos nuevos
            </Typography>
            <CountingModeField
              value={profile?.modoConteoDefault ?? 'porHora'}
              onChange={(m) => saveProfile(uid, { modoConteoDefault: m })}
            />
          </CardContent>
        </Card>
        <Button
          variant="outlined"
          color="error"
          startIcon={<LogoutIcon />}
          onClick={() => (pendientes > 0 ? setConfirmarSalida(true) : void signOut(auth))}
        >
          Cerrar sesión en este dispositivo
        </Button>
      </Stack>
      <ConfirmDialog
        open={confirmarSalida}
        titulo="Hay cambios sin enviar"
        confirmar="Cerrar sesión igual"
        peligro
        onClose={() => setConfirmarSalida(false)}
        onConfirm={() => void signOut(auth)}
      >
        Algunos cambios todavía no llegaron a la nube (por ejemplo, porque no hay conexión). Si cerrás sesión ahora se pueden perder.
        Esperá a que el indicador diga "Guardado".
      </ConfirmDialog>
    </Page>
  );
}
