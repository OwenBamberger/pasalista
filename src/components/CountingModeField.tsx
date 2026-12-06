import { FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Typography } from '@mui/material';
import { MODOS_CONTEO } from '../domain/labels';
import type { ModoConteo } from '../domain/types';

export default function CountingModeField({ value, onChange }: { value: ModoConteo; onChange: (m: ModoConteo) => void }) {
  return (
    <FormControl>
      <FormLabel>¿Cómo se cuentan las clases para los totales?</FormLabel>
      <RadioGroup value={value} onChange={(e) => onChange(e.target.value as ModoConteo)}>
        {(Object.keys(MODOS_CONTEO) as ModoConteo[]).map((m) => (
          <FormControlLabel
            key={m}
            value={m}
            control={<Radio />}
            sx={{ alignItems: 'flex-start', mt: 1, '& .MuiRadio-root': { pt: 0.25 } }}
            label={
              <>
                <Typography>{MODOS_CONTEO[m].titulo}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {MODOS_CONTEO[m].detalle}
                </Typography>
              </>
            }
          />
        ))}
      </RadioGroup>
    </FormControl>
  );
}
