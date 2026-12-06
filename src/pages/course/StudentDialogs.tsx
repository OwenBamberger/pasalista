import { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { parsearLista, type FormatoLista } from '../../domain/students';
import type { Student } from '../../domain/types';

export type DatosAlumno = Pick<Student, 'apellido' | 'nombre' | 'fechaAlta' | 'fechaBaja'>;

export function StudentDialog({
  open,
  inicial,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  inicial: DatosAlumno | null;
  onClose: () => void;
  onSave: (d: DatosAlumno) => void;
  onDelete?: () => void;
}) {
  const [d, setD] = useState<DatosAlumno>(inicial ?? { apellido: '', nombre: '', fechaAlta: null, fechaBaja: null });
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const valido = d.apellido.trim() !== '' && (!d.fechaAlta || !d.fechaBaja || d.fechaAlta <= d.fechaBaja);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{onDelete ? 'Editar alumno' : 'Agregar alumno'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Apellido" value={d.apellido} onChange={(e) => setD({ ...d, apellido: e.target.value })} required autoFocus />
          <TextField label="Nombre" value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} />
          <TextField
            label="Se incorporó el"
            type="date"
            value={d.fechaAlta ?? ''}
            onChange={(e) => setD({ ...d, fechaAlta: e.target.value || null })}
            helperText="Dejalo vacío si está desde el principio del año."
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Dejó el curso el"
            type="date"
            value={d.fechaBaja ?? ''}
            onChange={(e) => setD({ ...d, fechaBaja: e.target.value || null })}
            helperText="Sólo si se fue del curso. Sus datos anteriores se conservan."
            error={!!d.fechaAlta && !!d.fechaBaja && d.fechaAlta > d.fechaBaja}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {confirmarBorrado && (
            <Alert
              severity="warning"
              action={
                <Button color="error" onClick={onDelete}>
                  Eliminar
                </Button>
              }
            >
              Se borra el alumno y sus inasistencias. Si se fue del curso, mejor cargá la fecha en "Dejó el curso el".
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        {onDelete && !confirmarBorrado && (
          <Button color="error" onClick={() => setConfirmarBorrado(true)} sx={{ mr: 'auto' }}>
            Eliminar
          </Button>
        )}
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="contained"
          disabled={!valido}
          onClick={() => onSave({ ...d, apellido: d.apellido.trim(), nombre: d.nombre.trim() })}
        >
          Guardar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function PasteListDialog({
  open,
  existentes,
  onClose,
  onAdd,
}: {
  open: boolean;
  existentes: Student[];
  onClose: () => void;
  onAdd: (alumnos: { apellido: string; nombre: string }[], fechaAlta: string | null) => void;
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [texto, setTexto] = useState('');
  const [formato, setFormato] = useState<FormatoLista>('nombreApellido');
  const [fechaAlta, setFechaAlta] = useState('');
  const [excluidos, setExcluidos] = useState<Set<number> | null>(null);

  const parseados = useMemo(() => parsearLista(texto, formato, existentes), [texto, formato, existentes]);
  // Por defecto se excluyen los duplicados; el usuario puede cambiarlo.
  const excl = excluidos ?? new Set(parseados.flatMap((p, i) => (p.duplicado ? [i] : [])));
  const elegidos = parseados.filter((_, i) => !excl.has(i));

  const alternar = (i: number) => {
    const n = new Set(excl);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    setExcluidos(n);
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
      <DialogTitle>Pegar lista de alumnos</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Un alumno por línea. Podés copiar la lista desde la pestaña "Personas" de Google Classroom, una planilla o un documento.
          Se ignoran los emails, la numeración y las líneas vacías.
        </Typography>
        <TextField
          multiline
          minRows={5}
          maxRows={12}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setExcluidos(null);
          }}
          placeholder={'Pérez, Juan\nMaría López\n…'}
          slotProps={{ htmlInput: { 'aria-label': 'Lista de alumnos' } }}
          sx={{ mt: 1 }}
        />
        <Typography variant="body2" sx={{ mt: 2 }}>
          Las líneas sin coma están escritas como:
        </Typography>
        <RadioGroup row value={formato} onChange={(e) => setFormato(e.target.value as FormatoLista)}>
          <FormControlLabel value="nombreApellido" control={<Radio size="small" />} label="Nombre Apellido" />
          <FormControlLabel value="apellidoNombre" control={<Radio size="small" />} label="Apellido Nombre" />
        </RadioGroup>
        <TextField
          label="Se incorporan el (opcional)"
          type="date"
          value={fechaAlta}
          onChange={(e) => setFechaAlta(e.target.value)}
          helperText="Dejalo vacío si están desde el principio del año."
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ mt: 1 }}
        />
        {parseados.length > 0 && (
          <>
            <Typography variant="subtitle2" sx={{ mt: 2 }}>
              Vista previa ({elegidos.length} de {parseados.length})
            </Typography>
            <List dense data-testid="vista-previa">
              {parseados.map((p, i) => (
                <ListItem key={i} disablePadding onClick={() => alternar(i)} sx={{ cursor: 'pointer' }}>
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <Checkbox edge="start" size="small" checked={!excl.has(i)} tabIndex={-1} />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <>
                        <b>{p.apellido}</b>
                        {p.nombre && `, ${p.nombre}`}
                      </>
                    }
                    secondary={p.duplicado ? 'Ya está en la lista' : undefined}
                    slotProps={{ secondary: { color: 'warning.main' } }}
                  />
                </ListItem>
              ))}
            </List>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="contained"
          disabled={elegidos.length === 0}
          onClick={() => onAdd(elegidos.map(({ apellido, nombre }) => ({ apellido, nombre })), fechaAlta || null)}
        >
          Agregar {elegidos.length > 0 ? elegidos.length : ''} alumno{elegidos.length === 1 ? '' : 's'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
