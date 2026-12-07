import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, ButtonBase } from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';

/**
 * Contenedor con desplazamiento horizontal que muestra una flecha semitransparente
 * en cada lado donde hay más contenido. Tocar la flecha avanza casi una pantalla.
 */
export default function DeslizableHorizontal({
  children,
  sx,
  contenedorSx,
  ocultarBarra = true,
  fondo = '#ffffff',
  onRef,
}: {
  children: ReactNode;
  sx?: object;
  /** Estilos del elemento que se desplaza (por ejemplo, un alto máximo para tablas). */
  contenedorSx?: object;
  ocultarBarra?: boolean;
  /** Color del fondo sobre el que se dibuja el degradado de las flechas. */
  fondo?: string;
  onRef?: (el: HTMLDivElement | null) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [lados, setLados] = useState({ izq: false, der: false });

  const medir = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const izq = el.scrollLeft > 2;
    const der = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setLados((l) => (l.izq === izq && l.der === der ? l : { izq, der }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    medir();
    el.addEventListener('scroll', medir, { passive: true });
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    for (const hijo of Array.from(el.children)) ro.observe(hijo);
    return () => {
      el.removeEventListener('scroll', medir);
      ro.disconnect();
    };
  }, [medir, children]);

  const mover = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * Math.max(80, el.clientWidth * 0.8), behavior: 'smooth' });
  };

  return (
    <Box sx={{ position: 'relative', minWidth: 0, ...sx }}>
      <Box
        ref={(el: HTMLDivElement | null) => {
          ref.current = el;
          onRef?.(el);
        }}
        sx={{
          overflowX: 'auto',
          ...(ocultarBarra ? { scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } } : {}),
          ...contenedorSx,
        }}
      >
        {children}
      </Box>
      {lados.izq && <Flecha lado="izq" fondo={fondo} onClick={() => mover(-1)} />}
      {lados.der && <Flecha lado="der" fondo={fondo} onClick={() => mover(1)} />}
    </Box>
  );
}

export function Flecha({ lado, fondo = '#ffffff', onClick }: { lado: 'izq' | 'der'; fondo?: string; onClick: () => void }) {
  const izq = lado === 'izq';
  return (
    <ButtonBase
      aria-label={izq ? 'Ver más hacia la izquierda' : 'Ver más hacia la derecha'}
      onClick={onClick}
      sx={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        [izq ? 'left' : 'right']: 0,
        width: 36,
        zIndex: 3,
        justifyContent: izq ? 'flex-start' : 'flex-end',
        background: `linear-gradient(to ${izq ? 'right' : 'left'}, ${fondo} 30%, ${fondo}00)`,
        opacity: 0.9,
        color: 'text.secondary',
      }}
    >
      {izq ? <ChevronLeft /> : <ChevronRight />}
    </ButtonBase>
  );
}
