import { Alert, Chip, Snackbar, Tooltip } from '@mui/material';
import CloudDoneOutlined from '@mui/icons-material/CloudDoneOutlined';
import CloudOffOutlined from '@mui/icons-material/CloudOffOutlined';
import CloudSyncOutlined from '@mui/icons-material/CloudSyncOutlined';
import { clearSyncError, useSyncState } from '../lib/sync';

export default function SyncIndicator() {
  const { online, pendientes, error } = useSyncState();

  let chip;
  if (!online) {
    chip = (
      <Tooltip title={pendientes > 0 ? 'Los cambios quedan guardados en este dispositivo y se envían al volver la conexión.' : 'Podés seguir usando la app; los cambios se guardan en el dispositivo.'}>
        <Chip
          icon={<CloudOffOutlined />}
          color="warning"
          variant="outlined"
          size="small"
          label={pendientes > 0 ? 'Sin conexión · cambios sin enviar' : 'Sin conexión'}
          data-testid="sync-status"
          data-state="offline"
        />
      </Tooltip>
    );
  } else if (pendientes > 0) {
    chip = <Chip icon={<CloudSyncOutlined />} size="small" variant="outlined" label="Sincronizando…" data-testid="sync-status" data-state="syncing" />;
  } else {
    chip = (
      <Tooltip title="Todo guardado en la nube">
        <Chip icon={<CloudDoneOutlined />} size="small" variant="outlined" color="success" label="Guardado" data-testid="sync-status" data-state="synced" />
      </Tooltip>
    );
  }

  return (
    <>
      {chip}
      <Snackbar open={!!error} autoHideDuration={8000} onClose={clearSyncError}>
        <Alert severity="error" onClose={clearSyncError} variant="filled">
          No se pudo guardar un cambio: {error}
        </Alert>
      </Snackbar>
    </>
  );
}
