import { List, ListItem, ListItemText } from '@mui/material';
import ConfirmDialog from './ConfirmDialog';
import { formatFecha, nombreDia } from '../domain/dates';
import type { Superposicion } from '../domain/overlap';

/** Pide confirmación cuando un horario nuevo se pisa con el de otro curso (se puede guardar igual). */
export default function AvisoSuperposicion({
  superposiciones,
  confirmar,
  onConfirm,
  onClose,
}: {
  /** null = cerrado. */
  superposiciones: Superposicion[] | null;
  confirmar: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const lista = superposiciones ?? [];
  const cursos = [...new Set(lista.map((s) => s.course.nombre))];
  return (
    <ConfirmDialog
      open={!!superposiciones}
      titulo={cursos.length === 1 ? `Se superpone con ${cursos[0]}` : 'Se superpone con otros cursos'}
      confirmar={confirmar}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      Este horario coincide con:
      <List dense disablePadding data-testid="superposiciones">
        {lista.map((s, i) => (
          <ListItem key={i} disableGutters>
            <ListItemText
              primary={s.course.nombre}
              secondary={`${s.fecha ? formatFecha(s.fecha, "EEEE d 'de' MMMM") : nombreDia(s.diaSemana ?? 1)}, de ${s.horaInicio} a ${s.horaFin}`}
            />
          </ListItem>
        ))}
      </List>
      ¿Querés guardarlo igual?
    </ConfirmDialog>
  );
}
