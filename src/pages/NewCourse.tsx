import { useMemo, useState, type FormEvent } from 'react';
import { Alert, Button, Card, CardContent, IconButton, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import { useNavigate } from 'react-router';
import Page from '../components/Page';
import SlotFields from '../components/SlotFields';
import { franjaValida, type CamposFranja } from '../components/format';
import ColorPicker from '../components/ColorPicker';
import CountingModeField from '../components/CountingModeField';
import { useData, useUid } from '../data/contexts';
import { createCourse } from '../data/writes';
import AvisoSuperposicion from '../components/AvisoSuperposicion';
import { superposicionFranjas, type Superposicion } from '../domain/overlap';
import { COLORES_CURSO } from '../domain/labels';
import { expandirClases } from '../domain/schedule';
import { estadisticasCurso } from '../domain/stats';
import { todayISO } from '../domain/dates';
import type { ModoConteo } from '../domain/types';
import CampoFecha from '../components/CampoFecha';

/** En noviembre y diciembre se suele armar el año siguiente. */
function cicloPorDefecto(hoy = new Date()): number {
  return hoy.getMonth() >= 10 ? hoy.getFullYear() + 1 : hoy.getFullYear();
}

export default function NewCourse() {
  const uid = useUid();
  const navigate = useNavigate();
  const { courses, profile, recesos, schedules } = useData();
  const ciclo = cicloPorDefecto();

  const [nombre, setNombre] = useState('');
  // Por defecto, la materia del último curso creado (se recalcula cuando cargan los cursos).
  const [materiaElegida, setMateria] = useState<string | null>(null);
  const ultimo = courses.reduce<(typeof courses)[number] | null>((m, c) => (!m || c.creadoEn > m.creadoEn ? c : m), null);
  const materia = materiaElegida ?? ultimo?.materia ?? '';
  const [superposiciones, setSuperposiciones] = useState<Superposicion[] | null>(null);
  const [escuela, setEscuela] = useState('');
  const [fechaInicio, setFechaInicio] = useState(`${ciclo}-03-01`);
  const [fechaFin, setFechaFin] = useState(`${ciclo}-12-15`);
  // Primer color de la paleta que no use otro curso activo (se recalcula cuando cargan los cursos).
  const [colorElegido, setColor] = useState<string | null>(null);
  const usados = new Set(courses.filter((c) => !c.archivadoEn).map((c) => c.color));
  const color = colorElegido ?? COLORES_CURSO.find((c) => !usados.has(c)) ?? COLORES_CURSO[courses.length % COLORES_CURSO.length];
  const [modoElegido, setModo] = useState<ModoConteo | null>(null);
  const modo = modoElegido ?? profile?.modoConteoDefault ?? 'porHora';
  const [franjas, setFranjas] = useState<CamposFranja[]>([{ diaSemana: 1, horaInicio: '08:00', duracionMin: 60 }]);

  const fechasOk = fechaInicio && fechaFin && fechaInicio <= fechaFin;
  const franjasOk = franjas.every(franjaValida);

  const resumen = useMemo(() => {
    if (!fechasOk || !franjasOk) return null;
    const slots = franjas.map((f, i) => ({ ...f, id: String(i), vigenteDesde: null, vigenteHasta: null }));
    const clases = expandirClases({ course: { fechaInicio, fechaFin }, slots, sessions: [], recesos });
    return { dias: clases.length, previstas: estadisticasCurso(clases, modo, todayISO()).previstas };
  }, [franjas, fechaInicio, fechaFin, modo, fechasOk, franjasOk, recesos]);

  function guardar(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || !fechasOk || !franjasOk) return;
    const otros = courses
      .filter((c) => !c.archivadoEn && schedules[c.id])
      .map((c) => ({ course: c, slots: schedules[c.id].slots }));
    const s = superposicionFranjas(franjas, { desde: fechaInicio, hasta: fechaFin }, otros);
    if (s.length) setSuperposiciones(s);
    else crear();
  }

  function crear() {
    const id = createCourse(
      uid,
      {
        nombre: nombre.trim(),
        materia: materia.trim(),
        escuela: escuela.trim(),
        cicloLectivo: Number(fechaInicio.slice(0, 4)),
        color,
        fechaInicio,
        fechaFin,
        modoConteo: modo,
        ordenAlumnos: 'alfabetico',
        // Los cursos nuevos copian la plantilla de notas del perfil, si hay una.
        ...(profile?.plantillaNotas ? { columnasNota: profile.plantillaNotas } : {}),
      },
      franjas.map((f) => ({ ...f, vigenteDesde: null, vigenteHasta: null })),
    );
    navigate(`/cursos/${id}/alumnos`, { replace: true });
  }

  return (
    <Page titulo="Nuevo curso" maxWidth={760}>
      <Stack component="form" spacing={2} onSubmit={guardar}>
        <Card>
          <CardContent>
            <Stack spacing={2}>
              <TextField label="Nombre del curso" placeholder="Ej.: 3° B" value={nombre} onChange={(e) => setNombre(e.target.value)} required autoFocus />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="Materia" placeholder="Ej.: Inglés" value={materia} onChange={(e) => setMateria(e.target.value)} />
                <TextField label="Escuela" value={escuela} onChange={(e) => setEscuela(e.target.value)} />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <CampoFecha label="Primer día de clases" value={fechaInicio} onChange={(v) => setFechaInicio(v)} required />
                <CampoFecha
                  label="Último día de clases"
                  value={fechaFin}
                  onChange={(v) => setFechaFin(v)}
                  required
                  error={!fechasOk}
                  helperText={!fechasOk ? 'Tiene que ser posterior al primer día' : ' '}
                />
              </Stack>
              <div>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Color
                </Typography>
                <ColorPicker value={color} onChange={setColor} />
              </div>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Horarios
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Los días y horas en que tenés este curso cada semana. Podés cambiarlos más adelante sin perder lo registrado.
            </Typography>
            <Stack spacing={2}>
              {franjas.map((f, i) => (
                <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <SlotFields value={f} modo={modo} onChange={(v) => setFranjas(franjas.map((x, j) => (j === i ? v : x)))} />
                  <IconButton aria-label="Quitar horario" onClick={() => setFranjas(franjas.filter((_, j) => j !== i))} disabled={franjas.length === 1} sx={{ mt: 1 }}>
                    <DeleteOutline />
                  </IconButton>
                </Stack>
              ))}
              <Button startIcon={<AddIcon />} onClick={() => setFranjas([...franjas, { ...franjas[franjas.length - 1] }])} sx={{ alignSelf: 'flex-start' }}>
                Agregar otro día
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <CountingModeField value={modo} onChange={setModo} />
          </CardContent>
        </Card>

        {resumen && (
          <Alert severity="info" data-testid="resumen-previstas">
            Este curso tiene <b>{resumen.dias}</b> días de clase en el año, que cuentan como <b>{resumen.previstas}</b> clases previstas.
          </Alert>
        )}

        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => navigate(-1)}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={!nombre.trim() || !fechasOk || !franjasOk}>
            Crear curso
          </Button>
        </Stack>
      </Stack>
      <AvisoSuperposicion superposiciones={superposiciones} confirmar="Crear igual" onConfirm={crear} onClose={() => setSuperposiciones(null)} />
    </Page>
  );
}
