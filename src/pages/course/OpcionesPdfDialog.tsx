import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { CAUSAS_AUSENCIA_DOCENTE, MOTIVOS_SUSPENSION } from '../../domain/labels';
import { alternarOculta, opcionesPorDefecto, type ColumnaAlumnosPdf, type FilaResumen, type OpcionesPdf } from '../../domain/pdfOptions';
import type { ColumnaNota } from '../../domain/grades';
import { hayPromedio } from '../../domain/grades';

const FILAS_RESUMEN: Record<FilaResumen, string> = {
  previstas: 'Clases previstas',
  previstasHastaHoy: 'Clases previstas hasta hoy',
  reales: 'Clases dadas',
  docente: 'Inasistencias del docente',
  suspendidas: 'Clases suspendidas',
  sinRegistrar: 'Clases sin registrar',
};

type Seccion = keyof OpcionesPdf;

/** Elegir qué tablas y qué líneas de cada tabla van en el PDF. Se guarda en el curso. */
export default function OpcionesPdfDialog({
  inicial,
  columnas,
  onClose,
  onGuardar,
  onDescargar,
}: {
  inicial: OpcionesPdf;
  columnas: ColumnaNota[];
  onClose: () => void;
  onGuardar: (o: OpcionesPdf) => void;
  onDescargar: (o: OpcionesPdf) => void;
}) {
  const [o, setO] = useState(inicial);
  const [abierta, setAbierta] = useState<Seccion | null>(null);

  const columnasAlumnos: [ColumnaAlumnosPdf, string][] = [
    ['asistencias', 'Asistencias'],
    ['inasistencias', 'Inasistencias'],
    ['porcentaje', '% asistencia'],
    ...columnas.map((c): [ColumnaAlumnosPdf, string] => [`nota:${c.id}`, c.nombre]),
    ...(hayPromedio(columnas) ? ([['promedio', 'Promedio']] as [ColumnaAlumnosPdf, string][]) : []),
  ];

  function lineas<T extends string>(seccion: 'resumen' | 'docente' | 'suspendidas' | 'alumnos', items: [T, string][]) {
    const actual = o[seccion] as { mostrar: boolean; ocultas: T[] };
    return items.map(([clave, texto]) => (
      <FormControlLabel
        key={clave}
        label={texto}
        disabled={!actual.mostrar}
        control={
          <Checkbox
            size="small"
            checked={!actual.ocultas.includes(clave)}
            onChange={(e) => setO({ ...o, [seccion]: { ...actual, ocultas: alternarOculta(actual.ocultas, clave, e.target.checked) } })}
          />
        }
      />
    ));
  }

  function tabla(seccion: Seccion, titulo: string, contenido?: ReactNode) {
    const s = o[seccion];
    return (
      <Box key={seccion} sx={{ borderBottom: 1, borderColor: 'divider', py: 0.5 }}>
        <Stack direction="row" sx={{ alignItems: 'center' }}>
          <FormControlLabel
            sx={{ flexGrow: 1, mr: 0 }}
            label={<Typography sx={{ fontWeight: 500 }}>{titulo}</Typography>}
            control={<Switch checked={s.mostrar} onChange={(e) => setO({ ...o, [seccion]: { ...s, mostrar: e.target.checked } })} />}
          />
          {contenido && (
            <IconButton
              aria-label={`Líneas de ${titulo}`}
              aria-expanded={abierta === seccion}
              onClick={() => setAbierta(abierta === seccion ? null : seccion)}
              sx={{ transform: abierta === seccion ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}
            >
              <ExpandMore />
            </IconButton>
          )}
        </Stack>
        {contenido && (
          <Collapse in={abierta === seccion} unmountOnExit>
            <Stack sx={{ pl: 4, pb: 1 }}>{contenido}</Stack>
          </Collapse>
        )}
      </Box>
    );
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Modificar PDF</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Elegí qué tablas incluir. Con la flecha podés quitar líneas de cada una. Queda guardado para este curso.
        </Typography>
        {tabla('resumen', 'Resumen del curso', lineas('resumen', Object.entries(FILAS_RESUMEN) as [FilaResumen, string][]))}
        {tabla(
          'docente',
          'Inasistencias del docente',
          <>
            {lineas('docente', Object.entries(CAUSAS_AUSENCIA_DOCENTE) as [keyof typeof CAUSAS_AUSENCIA_DOCENTE, string][])}
            {lineas('docente', [['totales', 'Totales (pie de la tabla)']])}
          </>,
        )}
        {tabla('suspendidas', 'Clases suspendidas', lineas('suspendidas', Object.entries(MOTIVOS_SUSPENSION) as [keyof typeof MOTIVOS_SUSPENSION, string][]))}
        {tabla('alumnos', 'Alumnos', lineas('alumnos', columnasAlumnos))}
        {tabla('fechasInasistencia', 'Fechas de inasistencia de los alumnos')}
        {tabla(
          'calendario',
          'Calendario',
          <FormControlLabel
            label="Leyenda de colores"
            disabled={!o.calendario.mostrar}
            control={<Checkbox size="small" checked={o.calendario.leyenda} onChange={(e) => setO({ ...o, calendario: { ...o.calendario, leyenda: e.target.checked } })} />}
          />,
        )}
        <Button size="small" onClick={() => setO(opcionesPorDefecto())} sx={{ mt: 1 }}>
          Restablecer todo
        </Button>
      </DialogContent>
      <DialogActions disableSpacing sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="outlined" onClick={() => onGuardar(o)}>
          Guardar
        </Button>
        <Button variant="contained" onClick={() => onDescargar(o)} disabled={!Object.values(o).some((t) => t.mostrar)}>
          Descargar PDF
        </Button>
      </DialogActions>
    </Dialog>
  );
}
