import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  List,
  ListItemIcon,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import CheckCircle from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import MoreHoriz from '@mui/icons-material/MoreHoriz';
import EventRepeat from '@mui/icons-material/EventRepeat';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import { Link as RouterLink, useOutletContext, useSearchParams } from 'react-router';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import ConfirmDialog from '../../components/ConfirmDialog';
import ClaseExtraDialog from '../../components/ClaseExtraDialog';
import { plural } from '../../components/format';
import { useUid } from '../../data/contexts';
import { useClasesDeCurso } from '../../data/useClases';
import { useStudents } from '../../data/useStudents';
import { addExtra, deleteExtra, deleteSession, moveClase, saveSession } from '../../data/writes';
import { useSyncState } from '../../lib/sync';
import { formatFecha, formatFechaLarga, rangoHorario, todayISO } from '../../domain/dates';
import { CAUSAS_AUSENCIA_DOCENTE, ESTADOS_CLASE, MOTIVOS_SUSPENSION } from '../../domain/labels';
import { claseSugerida } from '../../domain/pending';
import { extraKey } from '../../domain/schedule';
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
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [dialogo, setDialogo] = useState<'mover' | 'extra' | 'borrarExtra' | null>(null);
  const uid = useUid();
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
  const irA = (key: string) => setParams({ clase: key }, { replace: true });
  const extra = clase.origen === 'extra' ? schedule.extras.find((e) => extraKey(e) === clase.key) : undefined;
  const movida = clase.doc?.estado === 'movida';
  const ocupadas = clases.filter((c) => c.doc?.estado !== 'movida');
  const pendientes = clases.filter((c) => c.key !== clase.key && c.fecha <= hoy && !c.doc);
  const horario = rangoHorario(clase.horaInicio, clase.duracionMin);
  const valeTexto = `Vale ${plural(unidadesDeClase(clase.duracionMin, course.modoConteo), 'clase')}`;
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
          <Tooltip title={valeTexto} enterTouchDelay={300} placement="bottom">
            <Typography variant="body2" color="text.secondary" aria-label={`${horario}, ${valeTexto.toLowerCase()}`} data-testid="horario-clase" sx={{ display: 'inline-block', cursor: 'default' }}>
              {horario}
            </Typography>
          </Tooltip>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', mt: 0.5 }}>
            {clase.fecha === hoy && <Chip size="small" color="primary" label="Hoy" />}
            {extra && <Chip size="small" color="secondary" variant="outlined" label={extra.reemplazaA ? 'Movida' : 'Clase extra'} />}
            {movida ? (
              <Chip size="small" variant="outlined" label="Movida a otro día" />
            ) : clase.doc ? (
              <Chip size="small" color="success" label="Registrada" />
            ) : clase.fecha <= hoy ? (
              <Chip size="small" color="warning" label="Sin registrar" />
            ) : (
              <Chip size="small" variant="outlined" label="Próxima" />
            )}
            <IconButton size="small" aria-label="Más opciones de la clase" onClick={(e) => setMenu(e.currentTarget)} sx={{ p: 0.25 }}>
              <MoreHoriz fontSize="small" />
            </IconButton>
          </Stack>
        </Box>
        <IconButton aria-label="Clase siguiente" disabled={indice >= clases.length - 1} onClick={() => ir(indice + 1)}>
          <ChevronRight />
        </IconButton>
      </Stack>
      {extra?.reemplazaA && !movida && (
        <Alert severity="info" icon={<EventRepeat />} sx={{ mb: 2 }}>
          Esta clase reemplaza a la del {formatFechaLarga(extra.reemplazaA)}.
        </Alert>
      )}
      {movida ? (
        <ClaseMovida clase={clase} onIr={irA} />
      ) : (
        <EditorAsistencia key={`${clase.key}|${clase.doc?.tomadaEn ?? ''}`} clase={clase} onGuardado={setAviso} />
      )}

      <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem
          disabled={!!clase.doc || !!extra}
          onClick={() => {
            setMenu(null);
            setDialogo('mover');
          }}
        >
          <ListItemIcon>
            <EventRepeat fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Mover a otro día"
            secondary={extra ? 'Las clases extra se cambian borrándolas y creando otra' : clase.doc ? 'Primero deshacé el registro' : undefined}
          />
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMenu(null);
            setDialogo('extra');
          }}
        >
          <ListItemIcon>
            <AddIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Agregar clase extra" secondary="Recuperación u otra clase fuera del horario" />
        </MenuItem>
        {extra && (
          <MenuItem
            onClick={() => {
              setMenu(null);
              setDialogo('borrarExtra');
            }}
          >
            <ListItemIcon>
              <DeleteOutlined fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={extra.reemplazaA ? 'Deshacer el cambio de día' : 'Eliminar clase extra'} />
          </MenuItem>
        )}
      </Menu>

      {dialogo === 'mover' && (
        <ClaseExtraDialog
          course={course}
          titulo="Mover clase a otro día"
          excluir={clase.key}
          descripcion={`La clase del ${formatFecha(clase.fecha, "EEEE d 'de' MMMM")} no va a contar; en su lugar cuenta la del día que elijas.`}
          inicial={{ fecha: '', horaInicio: clase.horaInicio, duracionMin: clase.duracionMin }}
          confirmar="Mover"
          ocupadas={ocupadas}
          onClose={() => setDialogo(null)}
          onSave={(d) => {
            const key = moveClase(uid, course.id, clase, d);
            setDialogo(null);
            irA(key);
            setAviso(`Clase movida al ${formatFecha(d.fecha, 'dd/MM')}.`);
          }}
        />
      )}
      {dialogo === 'extra' && (
        <ClaseExtraDialog
          course={course}
          titulo="Agregar clase extra"
          descripcion="Cuenta como una clase prevista más, y se pasa lista como cualquier otra."
          inicial={{ fecha: clase.fecha, horaInicio: '', duracionMin: clase.duracionMin }}
          confirmar="Agregar"
          ocupadas={ocupadas}
          onClose={() => setDialogo(null)}
          onSave={(d) => {
            const key = addExtra(uid, course.id, d);
            setDialogo(null);
            irA(key);
            setAviso('Clase extra agregada.');
          }}
        />
      )}
      <ConfirmDialog
        open={dialogo === 'borrarExtra'}
        titulo={extra?.reemplazaA ? '¿Deshacer el cambio de día?' : '¿Eliminar esta clase extra?'}
        confirmar={extra?.reemplazaA ? 'Deshacer' : 'Eliminar'}
        peligro
        onClose={() => setDialogo(null)}
        onConfirm={() => {
          if (!extra) return;
          deleteExtra(uid, course.id, extra, schedule.sessions);
          if (extra.reemplazaClave) irA(extra.reemplazaClave);
        }}
      >
        {extra?.reemplazaA
          ? `La clase vuelve al ${formatFecha(extra.reemplazaA, "EEEE d 'de' MMMM")}, sin registrar.`
          : 'Deja de contar como clase prevista.'}
        {clase.doc && ' Se borra también la asistencia que cargaste en esta clase.'}
      </ConfirmDialog>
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

/** Una clase que se pasó a otro día: no cuenta, la reemplaza una clase extra. */
function ClaseMovida({ clase, onIr }: { clase: Clase; onIr: (key: string) => void }) {
  const uid = useUid();
  const { course, schedule } = useOutletContext<CourseOutletContext>();
  const [deshacer, setDeshacer] = useState(false);
  const destino = clase.doc?.movidaA ?? null;
  const reemplazo = schedule.extras.find(
    (e) => e.reemplazaClave === clase.key || (!e.reemplazaClave && e.reemplazaA === clase.fecha && e.fecha === destino),
  );
  const registrada = reemplazo && schedule.sessions.some((s) => s.id === extraKey(reemplazo));
  return (
    <>
      <Alert
        severity="info"
        icon={<EventRepeat />}
        data-testid="clase-movida"
        action={
          reemplazo && (
            <Button color="inherit" size="small" onClick={() => onIr(extraKey(reemplazo))}>
              Ir
            </Button>
          )
        }
      >
        Esta clase se pasó al {destino ? formatFechaLarga(destino) : 'otro día'}
        {reemplazo ? ` a las ${reemplazo.horaInicio}` : ''}. No cuenta en las estadísticas: cuenta la nueva.
      </Alert>
      <Button sx={{ mt: 2 }} onClick={() => setDeshacer(true)}>
        Deshacer el cambio de día
      </Button>
      <ConfirmDialog
        open={deshacer}
        titulo="¿Deshacer el cambio de día?"
        confirmar="Deshacer"
        peligro
        onClose={() => setDeshacer(false)}
        onConfirm={() => {
          if (reemplazo) deleteExtra(uid, course.id, reemplazo, schedule.sessions);
          else deleteSession(uid, course.id, clase.key);
        }}
      >
        La clase vuelve a este día, sin registrar.
        {registrada && ' Se borra la asistencia que cargaste en la clase nueva.'}
      </ConfirmDialog>
    </>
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
  const [observaciones, setObservaciones] = useState(doc?.observaciones ?? '');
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
      ...(observaciones.trim() ? { observaciones: observaciones.trim() } : {}),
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

      <Card sx={{ p: 2, mb: 2 }}>
        <TextField
          label="Observaciones (opcional)"
          placeholder="Algo para recordar de esta clase"
          value={observaciones}
          onChange={(e) => cambiar(setObservaciones)(e.target.value)}
          multiline
          minRows={1}
          maxRows={6}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
          helperText={doc ? undefined : 'Se guarda al confirmar. No aparece en las estadísticas ni en el PDF.'}
        />
      </Card>

      {estado === 'dada' && (
        <Card>
          <Stack direction="row" sx={{ px: 2, py: 1.5, alignItems: 'center', flexWrap: 'wrap', columnGap: 1, borderBottom: 1, borderColor: 'divider' }}>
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
                  <ListItemText primary={nombreCompleto(s, course.formatoNombre)} />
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
        La clase vuelve a quedar sin registrar y se borran las inasistencias cargadas ese día
        {doc?.observaciones ? ' y la observación' : ''}.
      </ConfirmDialog>
    </>
  );
}
