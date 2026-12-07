import { useState } from 'react';
import { Box, Button, Card, CardContent, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import Page from '../components/Page';
import CountingModeField from '../components/CountingModeField';
import ConfirmDialog from '../components/ConfirmDialog';
import { cerrarSesion } from '../lib/session';
import { useSyncState } from '../lib/sync';
import { useAuth, useData, useUid } from '../data/contexts';
import { saveProfile } from '../data/writes';
import { ESCALA_LETRA, NOMBRES_TAMANO, useTamanoLetra } from '../lib/tamanoLetra';
import type { TamanoLetra } from '../domain/types';
import { BorrarCuenta, CambiarPassword } from './ProfileAccount';

export default function Profile() {
  const uid = useUid();
  const { user } = useAuth();
  const { profile } = useData();
  const { pendientes } = useSyncState();
  const [nombre, setNombre] = useState<string | null>(null);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const valorNombre = nombre ?? profile?.nombre ?? '';
  const [tamanoLetra, setTamanoLetra] = useTamanoLetra();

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
            <Typography variant="h6" gutterBottom>
              Tamaño de letra
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              value={tamanoLetra}
              onChange={(_, t: TamanoLetra | null) => {
                if (!t) return;
                setTamanoLetra(t);
                saveProfile(uid, { tamanoLetra: t });
              }}
              aria-label="Tamaño de letra"
              data-testid="tamano-letra"
            >
              {(Object.keys(ESCALA_LETRA) as TamanoLetra[]).map((t) => (
                <ToggleButton key={t} value={t} aria-label={NOMBRES_TAMANO[t]} sx={{ flexDirection: 'column', py: 1, px: 0.5, minWidth: 0 }}>
                  <Box component="span" sx={{ fontSize: `${(ESCALA_LETRA[t] / 100) * 1.25}rem`, fontWeight: 700, lineHeight: 1.2 }} aria-hidden>
                    Aa
                  </Box>
                  <Box component="span" sx={{ fontSize: '0.75rem', lineHeight: 1.3 }}>
                    {NOMBRES_TAMANO[t]}
                  </Box>
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              Cambia el tamaño de todos los textos de la app en este y en tus otros dispositivos.
            </Typography>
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
        {user && <CambiarPassword user={user} />}
        <Button
          variant="outlined"
          color="error"
          startIcon={<LogoutIcon />}
          onClick={() => (pendientes > 0 ? setConfirmarSalida(true) : void cerrarSesion())}
        >
          Cerrar sesión en este dispositivo
        </Button>
        {user && <BorrarCuenta user={user} />}
      </Stack>
      <ConfirmDialog
        open={confirmarSalida}
        titulo="Hay cambios sin enviar"
        confirmar="Cerrar sesión igual"
        peligro
        onClose={() => setConfirmarSalida(false)}
        onConfirm={() => void cerrarSesion()}
      >
        Algunos cambios todavía no llegaron a la nube (por ejemplo, porque no hay conexión). Si cerrás sesión ahora se pueden perder.
        Esperá a que el indicador diga "Guardado".
      </ConfirmDialog>
    </Page>
  );
}
