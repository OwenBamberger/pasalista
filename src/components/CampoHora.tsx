import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { isValid } from 'date-fns';
import type { HoraLocal } from '../domain/types';

function aFecha(hora: HoraLocal): Date | null {
  if (!/^\d\d:\d\d$/.test(hora)) return null;
  const d = new Date(2000, 0, 1);
  d.setHours(Number(hora.slice(0, 2)), Number(hora.slice(3)), 0, 0);
  return d;
}

/** Campo de hora en formato de 24 h ('HH:mm', '' = vacío), sin importar el idioma del navegador. */
export default function CampoHora({
  label,
  value,
  onChange,
  sx,
}: {
  label: string;
  value: HoraLocal;
  onChange: (v: HoraLocal) => void;
  sx?: object;
}) {
  return (
    <TimePicker
      label={label}
      value={aFecha(value)}
      onChange={(d) =>
        onChange(d && isValid(d) ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '')
      }
      ampm={false}
      format="HH:mm"
      sx={sx}
      slotProps={{ textField: { fullWidth: true } }}
    />
  );
}
