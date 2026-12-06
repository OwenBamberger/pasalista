import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import CheckCircle from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { Link as RouterLink, useOutletContext, useSearchParams } from 'react-router';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import ConfirmDialog from '../../components/ConfirmDialog';
import { plural } from '../../components/format';
import { useUid } from '../../data/contexts';
import { useClasesDeCurso } from '../../data/useClases';
import { useStudents } from '../../data/useStudents';
import { deleteSession, saveSession } from '../../data/writes';
import { useSyncState } from '../../lib/sync';
import { formatDuracion, formatFechaLarga, todayISO } from '../../domain/dates';
import { CAUSAS_AUSENCIA_DOCENTE, ESTADOS_CLASE, MOTIVOS_SUSPENSION } from '../../domain/labels';
import { claseSugerida } from '../../domain/pending';
import { alumnoActivoEn } from '../../domain/stats';
import { nombreCompleto } from '../../domain/students';
import { unidadesDeClase } from '../../domain/units';
import type { CausaAusenciaDocente, Clase, EstadoClase, MotivoSuspension, SessionDoc } from '../../domain/types';
import type { CourseOutletContext } from './CourseLayout';

export default function Attendance() {
  const { course, schedule } = useOutletContext<CourseOutletContext>();
  const clases = useClasesDeCurso(course, schedule);
  const [params, setParams] = useSearchParams();
  const [aviso, setAviso] = useState<string | null>(null);
  const hoy = todayISO();

  const clave = params.get('clase');
  const fecha = params.get('fecha');
  const indice = useMemo(() => {
    let c: Clase | null | undefined = null;
    if (clave) c = clases.find((x) => x.key === clave);
    if (!c && fecha) c = clases.find((x) => x.fecha === fecha) ?? clases.find((x) => x.fecha > fecha);
    if (!c) c = claseSugerida(clases, hoy);
    return c ? clases.indexOf(c) : -1;
  }, [clases, clave, fecha, hoy]);

  if (!schedule.loaded) return null;

  if (clases.length === 0) {
    return (
      <Box sx={{ p: 3, maxWidth: 960, mx: 'auto' }}>
        <Alert
          severity="info"
          action={
            <Button component={RouterLink} to="../configuracion" color="inherit">
              Configurar
            </Button>
          }
        >
          Este curso todavía no tiene clases. Agregá sus horarios en Configuración.
        </Alert>
      </Box>
    );
  }

  const clase = clases[indice];
  const ir = (i: number) => setParams({ clase: clases[i].key }, { replace: true });
  const pendientes = clases.filter((c) => c.key !== clase.key && c.fecha <= hoy && !c.doc);
  const siguientePendiente = [...pendientes].reverse().find((c) => c.fecha < clase.fecha) ?? pendientes[0];

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, pb: 12, maxWidth: 960, mx: 'auto' }}>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 2 }}>
        <IconButton aria-label="Clase anterior" disabled={indice <= 0} onClick={() => ir(indice - 1)}>
          <ChevronLeft />
        </IconButton>
        <Box sx={{ flexGrow: 1, textAlign: 'center', minWidth: 0 }}>
          <Typography variant="h6" sx={{ lineHeight: 1.3, '&::first-letter': { textTransform: 'uppercase' } }} data-testid="fecha-clase">
            {formatFechaLarga(clase.fecha)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {clase.horaInicio} · {formatDuracion(clase.duracionMin)} · vale {plural(unidadesDeClase(clase.duracionMin, course.modoConteo), 'clase')}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', mt: 0.5 }}>
            {clase.fecha === hoy && <Chip size="small" color="primary" label="Hoy" />}
            {clase.doc ? (
              <Chip size="small" color="success" label="Registrada" />
            ) : clase.fecha <= hoy ? (
              <Chip size="small" color="warning" label="Sin registrar" />
            ) : (
              <Chip size="small" variant="outlined" label="Próxima" />
            )}
          </Stack>
        </Box>
        <IconButton aria-label="Clase siguiente" disabled={indice >= clases.length - 1} onClick={() => ir(indice + 1)}>
          <ChevronRight />
        </IconButton>
      </Stack>
      <EditorAsistencia key={`${clase.key}|${clase.doc?.tomadaEn ?? ''}`} clase={clase} onGuardado={setAviso} />
      <Snackbar
        open={!!aviso}
        autoHideDuration={6000}
        onClose={() => setAviso(null)}
        message={aviso}
        sx={{ bottom: { xs: 90 } }}
        action={
          siguientePendiente && (
            <Button
              color="secondary"
              size="small"
              onClick={() => {
                setAviso(null);
                setParams({ clase: siguientePendiente.key }, { replace: true });
              }}
            >
              Siguiente pendiente
            </Button>
          )
        }
      />
    </Box>
  );
}

function EditorAsistencia({ clase, onGuardado }: { clase: Clase; onGuardado: (mensaje: string) => void }) {
  const uid = useUid();
  const { course } = useOutletContext<CourseOutletContext>();
  const { students, loaded } = useStudents(course.id, course.ordenAlumnos);
  const { online } = useSyncState();
  const theme = useTheme();
  const angosto = useMediaQuery(theme.breakpoints.down('sm'));
  const hoy = todayISO();
  const futura = clase.fecha > hoy;
  const doc = clase.doc;

  const [estado, setEstado] = useState<EstadoClase | null>(doc?.estado ?? (futura ? null : 'dada'));
  const [causa, setCausa] = useState<CausaAusenciaDocente | ''>(doc?.causaAusenciaDocente ?? '');
  const [motivo, setMotivo] = useState<MotivoSuspension | ''>(doc?.motivoSuspension ?? '');
  const [ausentes, setAusentes] = useState<Set<string>>(() => new Set(Object.keys(doc?.ausencias ?? {})));
  const [dirty, setDirty] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  const activos = students.filter((s) => alumnoActivoEn(s, clase.fecha));
  const ausentesActivos = activos.filter((s) => ausentes.has(s.id));

  const valido =
    estado !== null &&
    (estado !== 'docenteAusente' || causa !== '') &&
    (estado !== 'suspendida' || motivo !== '') &&
    !(estado === 'dada' && futura);

  function cambiar<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setDirty(true);
    };
  }

  function alternar(id: string) {
    const nuevo = new Set(ausentes);
    if (nuevo.has(id)) nuevo.delete(id);
    else nuevo.add(id);
    setAusentes(nuevo);
    setDirty(true);
  }

  function guardar() {
    if (!valido || !estado) return;
    const registro: SessionDoc = {
      id: clase.key,
      fecha: clase.fecha,
      horaInicio: clase.horaInicio,
      duracionMin: clase.duracionMin,
      origen: clase.origen,
      slotId: clase.slotId,
      estado,
      causaAusenciaDocente: estado === 'docenteAusente' ? (causa as CausaAusenciaDocente) : null,
      motivoSuspension: estado === 'suspendida' ? (motivo as MotivoSuspension) : null,
      ausencias:
        estado === 'dada' ? Object.fromEntries(ausentesActivos.map((s) => [s.id, 'ausente' as const])) : {},
      tomadaEn: new Date().toISOString(),
    };
    saveSession(uid, course.id, registro);
    onGuardado(online ? 'Asistencia guardada.' : 'Guardada en este dispositivo. Se enviará al volver la conexión.');
  }

  return (
    <>
      {doc && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => setConfirmarBorrado(true)}>
              Deshacer registro
            </Button>
          }
        >
          {ESTADOS_CLASE[doc.estado]}
          {doc.estado === 'docenteAusente' && doc.causaAusenciaDocente && ` (${CAUSAS_AUSENCIA_DOCENTE[doc.causaAusenciaDocente].toLowerCase()})`}
          {doc.estado === 'suspendida' && doc.motivoSuspension && ` (${MOTIVOS_SUSPENSION[doc.motivoSuspension].toLowerCase()})`}
          {' · registrada el '}
          {format(new Date(doc.tomadaEn), "d/MM 'a las' HH:mm", { locale: es })}
        </Alert>
      )}

      <Card sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          ¿Qué pasó en esta clase?
        </Typography>
        <ToggleButtonGroup
          exclusive
          fullWidth
          color="primary"
          orientation={angosto ? 'vertical' : 'horizontal'}
          value={estado}
          onChange={(_, v: EstadoClase | null) => v && cambiar(setEstado)(v)}
        >
          <ToggleButton value="dada" disabled={futura}>
            Clase dada
          </ToggleButton>
          <ToggleButton value="docenteAusente">Docente ausente</ToggleButton>
          <ToggleButton value="suspendida">Paro / feriado</ToggleButton>
        </ToggleButtonGroup>
        {futura && estado === null && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            Esta clase todavía no ocurrió. Si ya sabés que no se va a dar, podés registrarlo ahora.
          </Typography>
        )}
        {estado === 'docenteAusente' && (
          <TextField
            select
            label="Causa"
            value={causa}
            onChange={(e) => cambiar(setCausa)(e.target.value as CausaAusenciaDocente)}
            sx={{ mt: 2 }}
            required
          >
            {Object.entries(CAUSAS_AUSENCIA_DOCENTE).map(([k, v]) => (
              <MenuItem key={k} value={k}>
                {v}
              </MenuItem>
            ))}
          </TextField>
        )}
        {estado === 'suspendida' && (
          <TextField
            select
            label="Motivo"
            value={motivo}
            onChange={(e) => cambiar(setMotivo)(e.target.value as MotivoSuspension)}
            sx={{ mt: 2 }}
            required
            helperText="Cuenta en las clases previstas, pero no en las clases dadas."
          >
            {Object.entries(MOTIVOS_SUSPENSION).map(([k, v]) => (
              <MenuItem key={k} value={k}>
                {v}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Card>

      {estado === 'dada' && (
        <Card>
          <Stack direction="row" sx={{ px: 2, py: 1.5, alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, flexGrow: 1 }}>
              Alumnos
            </Typography>
            <Typography variant="body2" color="text.secondary" data-testid="resumen-asistencia">
              {plural(activos.length - ausentesActivos.length, 'presente')} · {plural(ausentesActivos.length, 'ausente')}
            </Typography>
          </Stack>
          {loaded && activos.length === 0 && (
            <Box sx={{ p: 2 }}>
              <Alert
                severity="info"
                action={
                  <Button component={RouterLink} to="../alumnos" color="inherit">
                    Agregar
                  </Button>
                }
              >
                Este curso no tiene alumnos todavía.
              </Alert>
            </Box>
          )}
          <List disablePadding>
            {activos.map((s, i) => {
              const ausente = ausentes.has(s.id);
              return (
                <ListItemButton
                  key={s.id}
                  onClick={() => alternar(s.id)}
                  divider
                  aria-pressed={ausente}
                  sx={{ bgcolor: ausente ? 'rgba(198,40,40,0.08)' : undefined, py: 1.25 }}
                >
                  <Typography variant="body2" color="text.secondary" sx={{ width: 28, flexShrink: 0 }}>
                    {i + 1}
                  </Typography>
                  <ListItemText primary={nombreCompleto(s)} />
                  {ausente ? (
                    <Chip icon={<CancelIcon />} label="Ausente" color="error" size="small" />
                  ) : (
                    <Chip icon={<CheckCircle />} label="Presente" color="success" variant="outlined" size="small" />
                  )}
                </ListItemButton>
              );
            })}
          </List>
          {activos.length > 0 && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', p: 1.5, textAlign: 'center' }}>
              Tocá a un alumno para marcarlo ausente.
            </Typography>
          )}
        </Card>
      )}

      <Paper
        elevation={6}
        sx={{ position: 'fixed', bottom: 0, left: { xs: 0, md: 264 }, right: 0, p: 1.5, zIndex: (t) => t.zIndex.appBar - 1 }}
      >
        <Box sx={{ maxWidth: 960, mx: 'auto' }}>
          <Button
            fullWidth
            size="large"
            variant="contained"
            disabled={!valido || (!!doc && !dirty)}
            onClick={guardar}
          >
            {doc ? (dirty ? 'Guardar cambios' : 'Registrada') : estado === 'dada' ? 'Confirmar asistencia' : 'Guardar'}
          </Button>
        </Box>
      </Paper>

      <ConfirmDialog
        open={confirmarBorrado}
        titulo="¿Deshacer el registro de esta clase?"
        confirmar="Deshacer"
        peligro
        onClose={() => setConfirmarBorrado(false)}
        onConfirm={() => deleteSession(uid, course.id, clase.key)}
      >
        La clase vuelve a quedar sin registrar y se borran las inasistencias cargadas ese día.
      </ConfirmDialog>
    </>
  );
}
