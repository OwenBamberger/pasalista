import { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useData } from '../data/contexts';
import { useClasesActivas } from '../data/useClases';
import { superposicionClase, type Superposicion } from '../domain/overlap';
import AvisoSuperposicion from './AvisoSuperposicion';
import { formatDuracion, formatFecha } from '../domain/dates';
import { enReceso } from '../domain/schedule';
import { unidadesDeClase } from '../domain/units';
import type { ClaseExtra, Course, ISODate } from '../domain/types';
import CampoFecha from './CampoFecha';
import CampoHora from './CampoHora';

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
  excluir,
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
  /** Clave de la clase que se está moviendo (no cuenta como superposición consigo misma). */
  excluir?: string;
  onClose: () => void;
  onSave: (datos: DatosClaseExtra) => void;
}) {
  const { recesos } = useData();
  const { clases: todas } = useClasesActivas();
  const [d, setD] = useState(inicial);
  const [superposiciones, setSuperposiciones] = useState<Superposicion[] | null>(null);
  function guardar() {
    const s = superposicionClase(
      d,
      todas.filter((c) => !(c.course.id === course.id && c.key === excluir)),
    );
    if (s.length) setSuperposiciones(s);
    else onSave(d);
  }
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
          <CampoFecha
            label="Fecha"
            value={d.fecha}
            onChange={(v) => setD({ ...d, fecha: v })}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 1.5 }}>
            <CampoHora label="Hora" value={d.horaInicio} onChange={(h) => setD({ ...d, horaInicio: h })} sx={{ flex: 1 }} />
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
        <Button variant="contained" disabled={!valido} onClick={guardar}>
          {confirmar}
        </Button>
      </DialogActions>
      <AvisoSuperposicion
        superposiciones={superposiciones}
        confirmar={`${confirmar} igual`}
        onConfirm={() => onSave(d)}
        onClose={() => setSuperposiciones(null)}
      />
    </Dialog>
  );
}
