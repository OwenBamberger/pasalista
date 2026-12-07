import { MenuItem, Stack, TextField } from '@mui/material';
import { DIAS_SEMANA, formatDuracion } from '../domain/dates';
import { unidadesDeClase } from '../domain/units';
import type { ModoConteo } from '../domain/types';

import type { CamposFranja } from './format';
import CampoHora from './CampoHora';

export default function SlotFields({
  value,
  onChange,
  modo,
}: {
  value: CamposFranja;
  onChange: (v: CamposFranja) => void;
  modo: ModoConteo;
}) {
  const u = unidadesDeClase(value.duracionMin || 0, modo);
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flexGrow: 1, minWidth: 0 }}>
      <TextField
        select
        label="Día"
        value={value.diaSemana}
        onChange={(e) => onChange({ ...value, diaSemana: Number(e.target.value) })}
        sx={{ minWidth: { sm: 140 } }}
      >
        {DIAS_SEMANA.map((d, i) => (
          <MenuItem key={d} value={i + 1} sx={{ textTransform: 'capitalize' }}>
            <span style={{ textTransform: 'capitalize' }}>{d}</span>
          </MenuItem>
        ))}
      </TextField>
      <CampoHora label="Hora" value={value.horaInicio} onChange={(h) => onChange({ ...value, horaInicio: h })} sx={{ minWidth: { sm: 120 } }} />
      <TextField
        label="Duración (minutos)"
        type="number"
        value={Number.isFinite(value.duracionMin) ? value.duracionMin : ''}
        onChange={(e) => onChange({ ...value, duracionMin: parseInt(e.target.value, 10) })}
        slotProps={{ htmlInput: { min: 1, max: 600, step: 1, inputMode: 'numeric' } }}
        helperText={value.duracionMin > 0 ? `${formatDuracion(value.duracionMin)} · vale ${u} clase${u === 1 ? '' : 's'}` : ' '}
        sx={{ minWidth: { sm: 170 } }}
      />
    </Stack>
  );
}
