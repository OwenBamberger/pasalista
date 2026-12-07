import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Checkbox,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MoreVert from '@mui/icons-material/MoreVert';
import ContentCopy from '@mui/icons-material/ContentCopy';
import { useNavigate, useOutletContext } from 'react-router';
import ColorPicker from '../../components/ColorPicker';
import ConfirmDialog from '../../components/ConfirmDialog';
import CountingModeField from '../../components/CountingModeField';
import SlotFields from '../../components/SlotFields';
import { describirFranja, franjaValida, type CamposFranja } from '../../components/format';
import { useData, useUid } from '../../data/contexts';
import AvisoSuperposicion from '../../components/AvisoSuperposicion';
import { superposicionFranjas, type Superposicion } from '../../domain/overlap';
import { useClasesDeCurso } from '../../data/useClases';
import { useStudents } from '../../data/useStudents';
import {
  addSlot,
  changeSlotFrom,
  deleteCourse,
  deleteSlot,
  duplicateCourse,
  setArchived,
  updateCourse,
  updateSlot,
} from '../../data/writes';
import { alumnosParaDuplicar, franjasParaDuplicar, nombreParaOtroAnio, sumarAnio } from '../../domain/duplicate';
import { formatFecha, todayISO } from '../../domain/dates';
import { franjaTerminada } from '../../domain/schedule';
import { estadisticasCurso } from '../../domain/stats';
import { finPrimerCuatrimestre } from '../../domain/periods';
import type { Course, Slot } from '../../domain/types';
import type { CourseOutletContext } from './CourseLayout';
import CampoFecha from '../../components/CampoFecha';

export default function CourseSettings() {
  const uid = useUid();
  const { course } = useOutletContext<CourseOutletContext>();
  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, maxWidth: 760, mx: 'auto' }}>
      <Stack spacing={2}>
        <DatosCurso key={course.id} course={course} />
        <Horarios />
        <Card>
          <CardContent>
            <CountingModeField value={course.modoConteo} onChange={(m) => updateCourse(uid, course.id, { modoConteo: m })} />
          </CardContent>
        </Card>
        <Duplicar />
        <Archivar />
      </Stack>
    </Box>
  );
}

function datosIniciales(course: Course) {
  return {
    nombre: course.nombre,
    materia: course.materia,
    escuela: course.escuela,
    fechaInicio: course.fechaInicio,
    fechaFin: course.fechaFin,
    finPrimerCuatrimestre: finPrimerCuatrimestre(course),
  };
}

function DatosCurso({ course }: { course: Course }) {
  const uid = useUid();
  const [d, setD] = useState(() => datosIniciales(course));
  const fechasOk = d.fechaInicio && d.fechaFin && d.fechaInicio <= d.fechaFin;
  const inicial = datosIniciales(course);
  const cambiado = (Object.keys(inicial) as (keyof typeof inicial)[]).some((k) => d[k] !== inicial[k]);

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Datos del curso
        </Typography>
        <Stack spacing={2}>
          <TextField label="Nombre del curso" value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} required />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Materia" value={d.materia} onChange={(e) => setD({ ...d, materia: e.target.value })} />
            <TextField label="Escuela" value={d.escuela} onChange={(e) => setD({ ...d, escuela: e.target.value })} />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <CampoFecha label="Primer día de clases" value={d.fechaInicio} onChange={(v) => setD({ ...d, fechaInicio: v })} />
            <CampoFecha
              label="Último día de clases"
              value={d.fechaFin}
              onChange={(v) => setD({ ...d, fechaFin: v })}
              error={!fechasOk}
            />
          </Stack>
          <CampoFecha
            label="Fin del 1.er cuatrimestre"
            value={d.finPrimerCuatrimestre}
            onChange={(v) => setD({ ...d, finPrimerCuatrimestre: v })}
            helperText="Separa las estadísticas del 1.er y del 2.º cuatrimestre."
          />
          {cambiado && (
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button
                onClick={() => setD(datosIniciales(course))}
              >
                Descartar
              </Button>
              <Button
                variant="contained"
                disabled={!d.nombre.trim() || !fechasOk}
                onClick={() =>
                  updateCourse(uid, course.id, {
                    ...d,
                    nombre: d.nombre.trim(),
                    materia: d.materia.trim(),
                    escuela: d.escuela.trim(),
                    cicloLectivo: Number(d.fechaInicio.slice(0, 4)),
                    finPrimerCuatrimestre: d.finPrimerCuatrimestre || finPrimerCuatrimestre({ cicloLectivo: Number(d.fechaInicio.slice(0, 4)) }),
                  })
                }
              >
                Guardar
              </Button>
            </Stack>
          )}
          <div>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Color
            </Typography>
            <ColorPicker value={course.color} onChange={(color) => updateCourse(uid, course.id, { color })} />
          </div>
        </Stack>
      </CardContent>
    </Card>
  );
}

type DialogoFranja =
  | { tipo: 'nueva' }
  | { tipo: 'editar'; slot: Slot }
  | { tipo: 'cambiar'; slot: Slot }
  | { tipo: 'borrar'; slot: Slot }
  | null;

function Horarios() {
  const uid = useUid();
  const { course, schedule } = useOutletContext<CourseOutletContext>();
  const clases = useClasesDeCurso(course, schedule);
  const hoy = todayISO();
  const [dialogo, setDialogo] = useState<DialogoFranja>(null);
  const [menu, setMenu] = useState<{ el: HTMLElement; slot: Slot } | null>(null);

  const previstas = useMemo(() => estadisticasCurso(clases, course.modoConteo, hoy).previstas, [clases, course.modoConteo, hoy]);
  const ordenar = (a: Slot, b: Slot) =>
    (a.vigenteDesde ?? '').localeCompare(b.vigenteDesde ?? '') || a.diaSemana - b.diaSemana || a.horaInicio.localeCompare(b.horaInicio);
  const actuales = schedule.slots.filter((s) => !franjaTerminada(s, hoy)).sort(ordenar);
  const anteriores = schedule.slots.filter((s) => franjaTerminada(s, hoy)).sort(ordenar);

  const vigencia = (s: Slot) => {
    if (!s.vigenteDesde && !s.vigenteHasta) return 'Todo el año';
    if (s.vigenteDesde && s.vigenteHasta) return `Del ${formatFecha(s.vigenteDesde)} al ${formatFecha(s.vigenteHasta)}`;
    if (s.vigenteDesde) return `Desde el ${formatFecha(s.vigenteDesde)}`;
    return `Hasta el ${formatFecha(s.vigenteHasta!)}`;
  };

  const fila = (s: Slot) => (
    <ListItem
      key={s.id}
      divider
      secondaryAction={
        <IconButton edge="end" aria-label={`Opciones de ${describirFranja(s)}`} onClick={(e) => setMenu({ el: e.currentTarget, slot: s })}>
          <MoreVert />
        </IconButton>
      }
    >
      <ListItemText primary={describirFranja(s)} secondary={vigencia(s)} />
    </ListItem>
  );

  return (
    <Card>
      <CardContent>
        <Stack direction="row" sx={{ alignItems: 'center', mb: 1 }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Horarios
          </Typography>
          <Button startIcon={<AddIcon />} onClick={() => setDialogo({ tipo: 'nueva' })}>
            Agregar
          </Button>
        </Stack>
        <Alert severity="info" sx={{ mb: 1 }} data-testid="previstas-config">
          {clases.length} días de clase en el año · {previstas} clases previstas
        </Alert>
        <List dense>{actuales.map(fila)}</List>
        {actuales.length === 0 && (
          <Typography color="text.secondary" variant="body2">
            No hay horarios vigentes.
          </Typography>
        )}
        {anteriores.length > 0 && (
          <>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2 }}>
              Horarios anteriores (historial)
            </Typography>
            <List dense>{anteriores.map(fila)}</List>
          </>
        )}
      </CardContent>

      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem
          onClick={() => {
            setDialogo({ tipo: 'cambiar', slot: menu!.slot });
            setMenu(null);
          }}
        >
          Cambiar a partir de una fecha…
        </MenuItem>
        <MenuItem
          onClick={() => {
            setDialogo({ tipo: 'editar', slot: menu!.slot });
            setMenu(null);
          }}
        >
          Corregir (todo el período)
        </MenuItem>
        <MenuItem
          onClick={() => {
            setDialogo({ tipo: 'borrar', slot: menu!.slot });
            setMenu(null);
          }}
          sx={{ color: 'error.main' }}
        >
          Eliminar
        </MenuItem>
      </Menu>

      {dialogo?.tipo === 'nueva' && (
        <FranjaDialog
          titulo="Agregar horario"
          inicial={{ diaSemana: 1, horaInicio: '08:00', duracionMin: 60 }}
          conDesde
          desdeInicial={hoy > course.fechaInicio ? hoy : ''}
          ayudaDesde="Dejalo vacío para que valga todo el año."
          modo={course.modoConteo}
          onClose={() => setDialogo(null)}
          onSave={(f, desde) => addSlot(uid, course.id, { ...f, vigenteDesde: desde || null, vigenteHasta: null })}
        />
      )}
      {dialogo?.tipo === 'editar' && (
        <FranjaDialog
          titulo="Corregir horario"
          aviso="Corrige el horario en todo su período. Las clases ya registradas conservan la hora y duración con que se registraron."
          inicial={dialogo.slot}
          vigencia={{ desde: dialogo.slot.vigenteDesde, hasta: dialogo.slot.vigenteHasta }}
          modo={course.modoConteo}
          onClose={() => setDialogo(null)}
          onSave={(f) => updateSlot(uid, course.id, { ...dialogo.slot, ...f })}
        />
      )}
      {dialogo?.tipo === 'cambiar' && (
        <FranjaDialog
          titulo="Cambiar horario a partir de una fecha"
          aviso={`Hasta el día anterior se mantiene ${describirFranja(dialogo.slot)}; desde la fecha elegida rige el nuevo horario. No se pierde nada del historial.`}
          inicial={dialogo.slot}
          conDesde
          desdeObligatorio
          desdeInicial={hoy}
          modo={course.modoConteo}
          onClose={() => setDialogo(null)}
          onSave={(f, desde) => changeSlotFrom(uid, course.id, dialogo.slot, desde, f)}
        />
      )}
      <ConfirmDialog
        open={dialogo?.tipo === 'borrar'}
        titulo="¿Eliminar este horario?"
        confirmar="Eliminar"
        peligro
        onClose={() => setDialogo(null)}
        onConfirm={() => dialogo?.tipo === 'borrar' && deleteSlot(uid, course.id, dialogo.slot.id)}
      >
        Dejan de aparecer sus clases futuras y las pasadas sin registrar. Las clases ya registradas se conservan. Si sólo cambió el
        horario, usá "Cambiar a partir de una fecha".
      </ConfirmDialog>
    </Card>
  );
}

function FranjaDialog({
  titulo,
  aviso,
  inicial,
  conDesde = false,
  desdeObligatorio = false,
  desdeInicial = '',
  ayudaDesde,
  modo,
  vigencia,
  onClose,
  onSave,
}: {
  titulo: string;
  aviso?: string;
  inicial: CamposFranja;
  /** Vigencia de la franja que se corrige (para avisar si se pisa con otro curso). */
  vigencia?: { desde: string | null; hasta: string | null };
  conDesde?: boolean;
  desdeObligatorio?: boolean;
  desdeInicial?: string;
  ayudaDesde?: string;
  modo: Course['modoConteo'];
  onClose: () => void;
  onSave: (f: CamposFranja, desde: string) => void;
}) {
  const [f, setF] = useState<CamposFranja>({ diaSemana: inicial.diaSemana, horaInicio: inicial.horaInicio, duracionMin: inicial.duracionMin });
  const [desde, setDesde] = useState(desdeInicial);
  const valido = franjaValida(f) && (!desdeObligatorio || !!desde);
  const { course } = useOutletContext<CourseOutletContext>();
  const { courses, schedules } = useData();
  const [superposiciones, setSuperposiciones] = useState<Superposicion[] | null>(null);
  const guardarYCerrar = () => {
    onSave(f, desde);
    onClose();
  };
  function guardar() {
    const otros = courses
      .filter((c) => c.id !== course.id && !c.archivadoEn && schedules[c.id])
      .map((c) => ({ course: c, slots: schedules[c.id].slots }));
    const s = superposicionFranjas(
      [{ ...f, vigenteDesde: desde || vigencia?.desde || null, vigenteHasta: vigencia?.hasta ?? null }],
      { desde: course.fechaInicio, hasta: course.fechaFin },
      otros,
    );
    if (s.length) setSuperposiciones(s);
    else guardarYCerrar();
  }
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {aviso && <Alert severity="info">{aviso}</Alert>}
          <SlotFields value={f} onChange={setF} modo={modo} />
          {conDesde && (
            <CampoFecha
              label="A partir del"
              value={desde}
              onChange={(v) => setDesde(v)}
              required={desdeObligatorio}
              helperText={ayudaDesde}
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!valido} onClick={guardar}>
          Guardar
        </Button>
      </DialogActions>
      <AvisoSuperposicion
        superposiciones={superposiciones}
        confirmar="Guardar igual"
        onConfirm={guardarYCerrar}
        onClose={() => setSuperposiciones(null)}
      />
    </Dialog>
  );
}

function Duplicar() {
  const { course } = useOutletContext<CourseOutletContext>();
  const [abierto, setAbierto] = useState(false);
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Duplicar para otro año
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Crea un curso nuevo con los mismos horarios, columnas de notas y, si querés, la misma lista de alumnos. La asistencia y las
          notas no se copian.
        </Typography>
        <Button variant="outlined" startIcon={<ContentCopy />} onClick={() => setAbierto(true)}>
          Duplicar curso
        </Button>
      </CardContent>
      {abierto && <DuplicarDialog course={course} onClose={() => setAbierto(false)} />}
    </Card>
  );
}

function DuplicarDialog({ course, onClose }: { course: Course; onClose: () => void }) {
  const uid = useUid();
  const navigate = useNavigate();
  const { schedule } = useOutletContext<CourseOutletContext>();
  const { students } = useStudents(course.id, course.ordenAlumnos);
  const [nombre, setNombre] = useState(() => nombreParaOtroAnio(course.nombre, course.cicloLectivo, course.cicloLectivo + 1));
  const [fechaInicio, setInicio] = useState(() => sumarAnio(course.fechaInicio));
  const [fechaFin, setFin] = useState(() => sumarAnio(course.fechaFin));
  const [color, setColor] = useState(course.color);
  const [conAlumnos, setConAlumnos] = useState(true);
  const franjas = useMemo(() => franjasParaDuplicar(schedule.slots, course), [schedule.slots, course]);
  const alumnos = alumnosParaDuplicar(students);
  const valido = nombre.trim() && fechaInicio && fechaFin && fechaInicio <= fechaFin;

  function crear() {
    if (!valido) return;
    const fin1 = course.finPrimerCuatrimestre ? sumarAnio(course.finPrimerCuatrimestre, Number(fechaInicio.slice(0, 4)) - course.cicloLectivo) : undefined;
    const id = duplicateCourse(
      uid,
      course,
      { nombre: nombre.trim(), fechaInicio, fechaFin, color, finPrimerCuatrimestre: fin1 },
      franjas,
      conAlumnos ? alumnos : [],
    );
    navigate(`/cursos/${id}/configuracion`);
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Duplicar "{course.nombre}"</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Nombre del curso nuevo" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 1.5 }}>
            <CampoFecha
              label="Inicio de clases"
              value={fechaInicio}
              onChange={(v) => setInicio(v)}
              sx={{ flex: 1 }}
            />
            <CampoFecha
              label="Fin de clases"
              value={fechaFin}
              onChange={(v) => setFin(v)}
              error={!!fechaFin && fechaFin < fechaInicio}
              sx={{ flex: 1 }}
            />
          </Stack>
          <ColorPicker value={color} onChange={setColor} />
          <Box>
            <Typography variant="subtitle2">Horarios</Typography>
            <Typography variant="body2" color="text.secondary">
              {franjas.length ? franjas.map(describirFranja).join(' · ') : 'Sin horarios: los podés agregar después.'}
            </Typography>
          </Box>
          <FormControlLabel
            control={<Checkbox checked={conAlumnos} onChange={(e) => setConAlumnos(e.target.checked)} />}
            label={`Copiar la lista de alumnos (${alumnos.length})`}
            disabled={alumnos.length === 0}
          />
          <Typography variant="caption" color="text.secondary">
            Después podés ajustar horarios y alumnos en el curso nuevo. Este curso queda igual; si ya terminó, archivalo.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!valido} onClick={crear}>
          Crear curso
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function Archivar() {
  const uid = useUid();
  const navigate = useNavigate();
  const { course } = useOutletContext<CourseOutletContext>();
  const [borrar, setBorrar] = useState(false);
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          {course.archivadoEn ? 'Curso archivado' : 'Archivar curso'}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {course.archivadoEn
            ? 'Este curso no aparece en la página principal. Podés restaurarlo cuando quieras.'
            : 'Al terminar el año, archivá el curso: deja de aparecer en la página principal pero conserva todos sus datos.'}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={() => setArchived(uid, course.id, !course.archivadoEn)}>
            {course.archivadoEn ? 'Restaurar' : 'Archivar'}
          </Button>
          <Button color="error" onClick={() => setBorrar(true)}>
            Eliminar curso
          </Button>
        </Stack>
      </CardContent>
      <ConfirmDialog
        open={borrar}
        titulo={`¿Eliminar "${course.nombre}"?`}
        confirmar="Eliminar"
        peligro
        onClose={() => setBorrar(false)}
        onConfirm={() => {
          void deleteCourse(uid, course.id);
          navigate('/cursos', { replace: true });
        }}
      >
        Se borran el curso, sus alumnos y toda la asistencia registrada. No se puede deshacer. Si sólo terminó el año, mejor archivalo.
      </ConfirmDialog>
    </Card>
  );
}
