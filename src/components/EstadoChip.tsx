import { Chip } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import { formatFecha } from '../domain/dates';
import { CAUSAS_AUSENCIA_DOCENTE, MOTIVOS_SUSPENSION } from '../domain/labels';
import type { Clase, ISODate } from '../domain/types';

/** Estado de una clase en una lista (Inicio, semana del calendario). */
export default function EstadoChip({ c, hoy }: { c: Pick<Clase, 'doc' | 'fecha'>; hoy?: ISODate }) {
  const doc = c.doc;
  if (!doc) {
    if (hoy && c.fecha > hoy) return <Chip size="small" variant="outlined" label="Próxima" />;
    return <Chip size="small" color="warning" label="Pendiente" />;
  }
  if (doc.estado === 'dada') return <Chip size="small" color="success" icon={<CheckCircle />} label="Tomada" />;
  if (doc.estado === 'docenteAusente')
    return <Chip size="small" color="error" variant="outlined" label={`Ausente: ${CAUSAS_AUSENCIA_DOCENTE[doc.causaAusenciaDocente ?? 'otrasCausas'].toLowerCase()}`} />;
  if (doc.estado === 'movida')
    return <Chip size="small" variant="outlined" label={doc.movidaA ? `Movida al ${formatFecha(doc.movidaA, 'dd/MM')}` : 'Movida'} />;
  return <Chip size="small" variant="outlined" label={MOTIVOS_SUSPENSION[doc.motivoSuspension ?? 'otro']} />;
}
