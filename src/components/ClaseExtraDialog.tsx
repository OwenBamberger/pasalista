import { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useData } from '../data/contexts';
import { formatDuracion, formatFecha } from '../domain/dates';
import { enReceso } from '../domain/schedule';
import { unidadesDeClase } from '../domain/units';
import type { ClaseExtra, Course, ISODate } from '../domain/types';

export type DatosClaseExtra = Pick<ClaseExtra, 'fecha' | 'horaInicio' | 'duracionMin'>;

/**
 * Formulario de fecha, hora y duración para una clase fuera del horario semanal.
 * Sirve tanto para agregar una clase extra como para mover una clase a otro día.
 */
export default function ClaseExtraDialog({
  course,
  titulo,
  descripcion,
  inicial,
  confirmar,
  ocupadas = [],
  onClose,
  onSave,
}: {
  course: Course;
  titulo: string;
  descripcion?: string;
  inicial: DatosClaseExtra;
  confirmar: string;
  /** Fecha y hora de las clases que ya existen, para avisar si se superponen. */
  ocupadas?: { fecha: ISODate; horaInicio: string }[];
  onClose: () => void;
  onSave: (datos: DatosClaseExtra) => void;
}) {
  const { recesos } = useData();
  const [d, setD] = useState(inicial);
  const receso = d.fecha ? recesos.find((r) => enReceso(d.fecha, [r])) : undefined;
  const fueraDelCurso = !!d.fecha && (d.fecha < course.fechaInicio || d.fecha > course.fechaFin);
  const repetida = ocupadas.some((o) => o.fecha === d.fecha && o.horaInicio === d.horaInicio);
  const valido = !!d.fecha && /^\d\d:\d\d$/.test(d.horaInicio) && d.duracionMin > 0 && !receso && !repetida;
  const u = unidadesDeClase(d.duracionMin || 0, course.modoConteo);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent>
        {descripcion && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {descripcion}
          </Typography>
        )}
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label="Fecha"
            type="date"
            value={d.fecha}
            onChange={(e) => setD({ ...d, fecha: e.target.value })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Stack direction="row" spacing={1.5}>
            <TextField
              label="Hora"
              type="time"
              value={d.horaInicio}
              onChange={(e) => setD({ ...d, horaInicio: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ flex: 1 }}
            />
            <TextField
              label="Duración (min)"
              type="number"
              value={Number.isFinite(d.duracionMin) ? d.duracionMin : ''}
              onChange={(e) => setD({ ...d, duracionMin: parseInt(e.target.value, 10) })}
              slotProps={{ htmlInput: { min: 1, max: 600, step: 1, inputMode: 'numeric' } }}
              sx={{ flex: 1 }}
            />
          </Stack>
          {d.duracionMin > 0 && (
            <Typography variant="caption" color="text.secondary">
              {formatDuracion(d.duracionMin)} · vale {u} clase{u === 1 ? '' : 's'}
            </Typography>
          )}
          {receso && (
            <Alert severity="error">
              Ese día está dentro de "{receso.nombre}" ({formatFecha(receso.desde, 'dd/MM')} al {formatFecha(receso.hasta, 'dd/MM')}).
            </Alert>
          )}
          {repetida && <Alert severity="error">Ya hay una clase ese día a esa hora.</Alert>}
          {fueraDelCurso && !receso && <Alert severity="warning">La fecha queda fuera del período del curso, pero igual se va a contar.</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!valido} onClick={() => onSave(d)}>
          {confirmar}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
