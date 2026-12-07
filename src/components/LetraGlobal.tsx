import { GlobalStyles } from '@mui/material';
import { ESCALA_LETRA, useTamanoLetra } from '../lib/tamanoLetra';

/** Aplica el tamaño de letra a toda la app cambiando el tamaño base del documento. */
export default function LetraGlobal() {
  const [tamano] = useTamanoLetra();
  return <GlobalStyles styles={{ html: { fontSize: `${ESCALA_LETRA[tamano]}%` } }} />;
}
