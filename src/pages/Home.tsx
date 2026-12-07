import { useMemo, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Grid,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckCircle from '@mui/icons-material/CheckCircle';
import { Link as RouterLink } from 'react-router';
import CourseAvatar from '../components/CourseAvatar';
import MonthCalendar, { type MarcaDia } from '../components/MonthCalendar';
import { mesDe } from '../components/marcas';
import { plural } from '../components/format';
import { useData, useUid } from '../data/contexts';
import { suspenderClases } from '../data/writes';
import { feriadoDe } from '../domain/feriados';
import { usePref } from '../lib/prefs';
import { useCursosOrdenados } from '../data/useCursosOrdenados';
import { useClasesActivas, type ClaseDeCurso } from '../data/useClases';
import { formatDuracion, formatFecha, formatFechaLarga, todayISO } from '../domain/dates';
import { CAUSAS_AUSENCIA_DOCENTE, MOTIVOS_SUSPENSION } from '../domain/labels';
import { clasesPendientes } from '../domain/pending';
import { enReceso } from '../domain/schedule';
import type { ISODate } from '../domain/types';

const enlace = (c: ClaseDeCurso) => `/cursos/${c.course.id}/asistencia?clase=${encodeURIComponent(c.key)}`;

function EstadoChip({ c }: { c: ClaseDeCurso }) {
  const doc = c.doc;
  if (!doc) return <Chip size="small" color="warning" label="Pendiente" />;
  if (doc.estado === 'dada') return <Chip size="small" color="success" icon={<CheckCircle />} label="Tomada" />;
  if (doc.estado === 'docenteAusente')
    return <Chip size="small" color="error" variant="outlined" label={`Ausente: ${CAUSAS_AUSENCIA_DOCENTE[doc.causaAusenciaDocente ?? 'otrasCausas'].toLowerCase()}`} />;
  if (doc.estado === 'movida')
    return <Chip size="small" variant="outlined" label={doc.movidaA ? `Movida al ${formatFecha(doc.movidaA, 'dd/MM')}` : 'Movida'} />;
  return <Chip size="small" variant="outlined" label={MOTIVOS_SUSPENSION[doc.motivoSuspension ?? 'otro']} />;
}

export default function Home() {
  const { profile, coursesLoaded, recesos } = useData();
  const { clases, loaded } = useClasesActivas();
  const hoy = todayISO();
  const [mes, setMes] = useState(mesDe(hoy));
  const [verTodas, setVerTodas] = useState(false);

  const { hoy: deHoy, olvidadas } = useMemo(() => clasesPendientes(clases, hoy), [clases, hoy]);
  const activos = useCursosOrdenados();

  const marcas = useMemo(() => {
    const m: Record<ISODate, MarcaDia[]> = {};
    for (const c of clases) {
      if (c.fecha.slice(0, 7) !== mes || c.doc?.estado === 'movida') continue;
      (m[c.fecha] ??= []).push({ color: c.course.color, relleno: true, titulo: `${c.horaInicio} ${c.course.nombre}` });
    }
    return m;
  }, [clases, mes]);

  const sinRegistrarHoy = deHoy.filter((c) => !c.doc);
  const pendientesHoy = sinRegistrarHoy.length;
  const uid = useUid();
  const feriado = feriadoDe(hoy);
  const [feriadoOmitido, setFeriadoOmitido] = usePref<boolean>(`feriado-omitido:${hoy}`, false);
  const visibles = verTodas ? olvidadas : olvidadas.slice(0, 8);

  if (coursesLoaded && activos.length === 0) {
    return (
      <Box sx={{ p: 3, maxWidth: 600, mx: 'auto', textAlign: 'center' }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mt: 4 }} gutterBottom>
          ¡Hola{profile?.nombre ? `, ${profile.nombre}` : ''}!
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Para empezar, creá tu primer curso con sus horarios. Después vas a poder agregar los alumnos y pasar lista todos los días.
        </Typography>
        <Button variant="contained" size="large" startIcon={<AddIcon />} component={RouterLink} to="/cursos/nuevo">
          Crear mi primer curso
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        Hola{profile?.nombre ? `, ${profile.nombre}` : ''}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3, '&::first-letter': { textTransform: 'uppercase' } }}>
        {formatFechaLarga(hoy)}
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          {loaded && feriado && pendientesHoy > 0 && !feriadoOmitido && (
            <Alert
              severity="info"
              sx={{ mb: 2, '& .MuiAlert-message': { flexGrow: 1 } }}
              data-testid="aviso-feriado"
            >
              <AlertTitle>
                Hoy es feriado: <i>{feriado.nombre}</i>.
              </AlertTitle>
              ¿Suspender todas las clases de hoy?
              <Stack direction="row" sx={{ gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="small"
                  onClick={() =>
                    suspenderClases(
                      uid,
                      sinRegistrarHoy.map((c) => ({ courseId: c.course.id, clase: c })),
                      'feriado',
                    )
                  }
                >
                  Suspender
                </Button>
                <Button size="small" onClick={() => setFeriadoOmitido(true)}>
                  Omitir
                </Button>
              </Stack>
            </Alert>
          )}
          <Typography component="h2" variant="h6" sx={{ mb: 1 }}>
            Hoy {loaded && deHoy.length > 0 && <Typography component="span" color="text.secondary">· {pendientesHoy === 0 ? 'todo al día' : `${plural(pendientesHoy, 'pendiente')}`}</Typography>}
          </Typography>
          {loaded && deHoy.length === 0 && (
            <Card sx={{ p: 2, mb: 3 }}>
              <Typography color="text.secondary">Hoy no tenés clases.</Typography>
            </Card>
          )}
          <Stack spacing={1.5} sx={{ mb: 3 }} data-testid="clases-hoy">
            {deHoy.map((c) => (
              <Card key={`${c.course.id}/${c.key}`} sx={{ borderLeft: 6, borderLeftColor: c.course.color }}>
                <CardActionArea component={RouterLink} to={enlace(c)}>
                  <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600 }} noWrap>
                        {c.course.nombre}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {c.horaInicio} · {formatDuracion(c.duracionMin)}
                        {c.course.materia && ` · ${c.course.materia}`}
                      </Typography>
                    </Box>
                    <EstadoChip c={c} />
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Stack>

          {olvidadas.length > 0 && (
            <>
              <Typography component="h2" variant="h6" sx={{ mb: 1 }}>
                Te olvidaste de pasar lista{' '}
                <Typography component="span" color="text.secondary">
                  · {olvidadas.length}
                </Typography>
              </Typography>
              <Card sx={{ mb: 3 }}>
                <List disablePadding data-testid="clases-olvidadas">
                  {visibles.map((c) => (
                    <ListItemButton key={`${c.course.id}/${c.key}`} component={RouterLink} to={enlace(c)} divider>
                      <ListItemIcon sx={{ minWidth: 44 }}>
                        <CourseAvatar course={c.course} size={30} />
                      </ListItemIcon>
                      <ListItemText
                        primary={c.course.nombre}
                        secondary={`${formatFecha(c.fecha, "EEEE d/MM")} · ${c.horaInicio}`}
                        slotProps={{ secondary: { sx: { '&::first-letter': { textTransform: 'uppercase' } } } }}
                      />
                      <Chip size="small" color="warning" variant="outlined" label="Completar" />
                    </ListItemButton>
                  ))}
                </List>
                {olvidadas.length > visibles.length && (
                  <Button fullWidth onClick={() => setVerTodas(true)}>
                    Ver las {olvidadas.length}
                  </Button>
                )}
              </Card>
            </>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <MonthCalendar mes={mes} onMes={setMes} marcas={marcas} hoy={hoy} compacto sombreado={(f) => enReceso(f, recesos)} />
            </CardContent>
          </Card>
          <Card>
            <CardContent sx={{ pb: 1 }}>
              <Stack direction="row" sx={{ alignItems: 'center' }}>
                <Typography component="h2" variant="h6" sx={{ flexGrow: 1 }}>
                  Mis cursos
                </Typography>
                <Button size="small" startIcon={<AddIcon />} component={RouterLink} to="/cursos/nuevo">
                  Nuevo
                </Button>
              </Stack>
            </CardContent>
            <List dense disablePadding>
              {activos.map((c) => (
                <ListItemButton key={c.id} component={RouterLink} to={`/cursos/${c.id}`}>
                  <ListItemIcon sx={{ minWidth: 44 }}>
                    <CourseAvatar course={c} size={30} />
                  </ListItemIcon>
                  <ListItemText primary={c.nombre} secondary={[c.materia, c.escuela].filter(Boolean).join(' · ') || undefined} />
                </ListItemButton>
              ))}
            </List>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
