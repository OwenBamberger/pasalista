import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { isValid } from 'date-fns';
import { parseDate, toISODate } from '../domain/dates';
import type { ISODate } from '../domain/types';

/**
 * Campo de fecha en formato día/mes/año, sin importar el idioma del navegador.
 * Trabaja con fechas locales como texto `yyyy-MM-dd` ('' = vacío).
 */
export default function CampoFecha({
  label,
  value,
  onChange,
  min,
  max,
  error,
  helperText,
  required,
  sx,
}: {
  label: string;
  value: ISODate | null | '';
  onChange: (v: ISODate) => void;
  min?: ISODate;
  max?: ISODate;
  error?: boolean;
  helperText?: string;
  required?: boolean;
  sx?: object;
}) {
  return (
    <DatePicker
      label={label}
      value={value ? parseDate(value) : null}
      onChange={(d) => onChange(d && isValid(d) ? toISODate(d) : '')}
      format="dd/MM/yyyy"
      minDate={min ? parseDate(min) : undefined}
      maxDate={max ? parseDate(max) : undefined}
      sx={sx}
      slotProps={{
        textField: { error, helperText, required, fullWidth: true },
      }}
    />
  );
}
