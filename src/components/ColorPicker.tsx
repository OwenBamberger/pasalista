import { useEffect, useRef } from 'react';
import { Box, ButtonBase, Stack } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { COLORES_CURSO } from '../domain/labels';
import DeslizableHorizontal from './DeslizableHorizontal';

/** Fila deslizable de colores; al abrirse muestra el color elegido. */
export default function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const contenedor = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = contenedor.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (el && contenedor.current) {
      contenedor.current.scrollLeft = el.offsetLeft - contenedor.current.clientWidth / 2 + el.clientWidth / 2;
    }
    // Sólo al montar: después lo mueve quien usa el selector.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <DeslizableHorizontal onRef={(el) => (contenedor.current = el)} contenedorSx={{ scrollSnapType: 'x proximity' }}>
      <Stack direction="row" sx={{ gap: 1, p: 0.75, width: 'max-content' }} role="radiogroup" aria-label="Color del curso">
        {COLORES_CURSO.map((c) => (
          <ButtonBase
            key={c}
            role="radio"
            aria-checked={value === c}
            aria-label={`Color ${c}`}
            onClick={() => onChange(c)}
            sx={{ borderRadius: '50%', scrollSnapAlign: 'center', flexShrink: 0 }}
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
    </DeslizableHorizontal>
  );
}
