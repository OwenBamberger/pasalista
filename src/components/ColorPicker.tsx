import { Box, ButtonBase, Stack } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { COLORES_CURSO } from '../domain/labels';

export default function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }} role="radiogroup" aria-label="Color del curso">
      {COLORES_CURSO.map((c) => (
        <ButtonBase
          key={c}
          role="radio"
          aria-checked={value === c}
          aria-label={`Color ${c}`}
          onClick={() => onChange(c)}
          sx={{ borderRadius: '50%' }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              bgcolor: c,
              display: 'grid',
              placeItems: 'center',
              color: 'white',
              outline: value === c ? '3px solid' : 'none',
              outlineColor: 'text.primary',
              outlineOffset: 2,
            }}
          >
            {value === c && <CheckIcon fontSize="small" />}
          </Box>
        </ButtonBase>
      ))}
    </Stack>
  );
}
