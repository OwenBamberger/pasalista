import { Tabs, type TabsProps, type TabScrollButtonProps } from '@mui/material';
import { Flecha } from './DeslizableHorizontal';

/** Flecha superpuesta y semitransparente: sólo aparece si hay más pestañas hacia ese lado. */
function FlechaPestanas({ direction, disabled, onClick }: TabScrollButtonProps) {
  if (disabled) return null;
  return <Flecha lado={direction === 'left' ? 'izq' : 'der'} onClick={() => onClick?.({} as never)} />;
}

/** Pestañas con desplazamiento horizontal y flechas cuando no entran todas (también en el celular). */
export default function TabsDeslizables(props: TabsProps) {
  return (
    <Tabs
      variant="scrollable"
      scrollButtons="auto"
      allowScrollButtonsMobile
      {...props}
      slots={{ scrollButtons: FlechaPestanas, ...props.slots }}
      sx={{ position: 'relative', ...props.sx }}
    />
  );
}
