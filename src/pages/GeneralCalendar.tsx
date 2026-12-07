import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import BeachAccessOutlined from '@mui/icons-material/BeachAccessOutlined';
import { Link as RouterLink } from 'react-router';
import Page from '../components/Page';
import YearCalendar from '../components/YearCalendar';
import ConfirmDialog from '../components/ConfirmDialog';
import CourseAvatar from '../components/CourseAvatar';
import type { MarcaDia } from '../components/MonthCalendar';
import { useData, useUid } from '../data/contexts';
import { useClasesActivas } from '../data/useClases';
import { addReceso, deleteReceso } from '../data/writes';
import { addDaysISO, formatFecha, formatFechaLarga, rangoHorario, todayISO } from '../domain/dates';
import { etiquetaMes, etiquetaSemana, lunesDe } from '../domain/calendarViews';
import { mesDe, moverMes } from '../components/marcas';
import MesDetallado from '../components/MesDetallado';
import SemanaDetallada from '../components/SemanaDetallada';
import { usePref } from '../lib/prefs';
import { ESTADOS_CLASE } from '../domain/labels';
import { enReceso } from '../domain/schedule';
import { compararNombres } from '../domain/courseOrder';
import type { ISODate, Receso } from '../domain/types';
import CampoFecha from '../components/CampoFecha';

type Vista = 'anio' | 'mes' | 'semana';
const ANTERIOR: Record<Vista, string> = { anio: 'Año anterior', mes: 'Mes anterior', semana: 'Semana anterior' };
const SIGUIENTE: Record<Vista, string> = { anio: 'Año siguiente', mes: 'Mes siguiente', semana: 'Semana siguiente' };

export default function GeneralCalendar() {
  const uid = useUid();
  const { recesos, courses } = useData();
  const { clases } = useClasesActivas();
  const hoy = todayISO();
  const [anio, setAnio] = useState(() => anioInicial(courses.filter((c) => !c.archivadoEn), hoy));
  const [vista, setVista] = usePref<Vista>('vistaCalendario', 'anio', true);
  const [mes, setMes] = useState(() => mesDe(hoy));
  const [lunes, setLunes] = useState(() => lunesDe(hoy));
  const [dia, setDia] = useState<ISODate | null>(null);
  const [nuevoReceso, setNuevoReceso] = useState(false);
  const [borrar, setBorrar] = useState<Receso | null>(null);

  const marcas = useMemo(() => {
    const m: Record<ISODate, MarcaDia[]> = {};
    for (const c of clases) {
      if (!c.fecha.startsWith(String(anio)) || c.doc?.estado === 'movida') continue;
      (m[c.fecha] ??= []).push({ color: c.course.color, relleno: c.fecha <= hoy, titulo: `${c.horaInicio} ${c.course.nombre}` });
    }
    return m;
  }, [clases, anio, hoy]);

  const delDia = dia
    ? clases.filter((c) => c.fecha === dia).sort((a, b) => a.horaInicio.localeCompare(b.horaInicio) || compararNombres(a.course.nombre, b.course.nombre))
    : [];
  const recesoDelDia = dia ? recesos.find((r) => r.desde <= dia && dia <= r.hasta) : undefined;
  const recesosDelAnio = recesos
    .filter((r) => r.desde.startsWith(String(anio)) || r.hasta.startsWith(String(anio)))
    .sort((a, b) => a.desde.localeCompare(b.desde));
  const activos = courses.filter((c) => !c.archivadoEn).sort((a, b) => compararNombres(a.nombre, b.nombre));
  const rango = mesesConCursos(activos, anio);

  function mover(n: number) {
    if (vista === 'anio') setAnio(anio + n);
    else if (vista === 'mes') setMes(moverMes(mes, n));
    else setLunes(addDaysISO(lunes, 7 * n));
  }
  function irAHoy() {
    setMes(mesDe(hoy));
    setLunes(lunesDe(hoy));
  }

  return (
    <Page titulo="Calendario" maxWidth={1200}>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction="row" sx={{ alignItems: 'center', mb: 1, gap: 1, flexWrap: 'wrap' }}>
            <BeachAccessOutlined color="action" />
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              Vacaciones
            </Typography>
            <Button startIcon={<AddIcon />} onClick={() => setNuevoReceso(true)} sx={{ flexShrink: 0, ml: 'auto' }}>
              Marcar vacaciones
            </Button>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Vale para todos tus cursos: las clases de esos días no cuentan ni como previstas ni como dadas.
          </Typography>
          {recesosDelAnio.length > 0 && (
            <List dense data-testid="lista-recesos">
              {recesosDelAnio.map((r) => (
                <ListItem
                  key={r.id}
                  divider
                  secondaryAction={
                    <IconButton edge="end" aria-label={`Eliminar ${r.nombre}`} onClick={() => setBorrar(r)}>
                      <DeleteOutlined />
                    </IconButton>
                  }
                >
                  <ListItemText primary={r.nombre} secondary={`Del ${formatFecha(r.desde)} al ${formatFecha(r.hasta)}`} />
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'center', columnGap: 2, rowGap: 1, mb: 2 }}>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={vista}
              onChange={(_, v: Vista | null) => v && setVista(v)}
              aria-label="Vista del calendario"
            >
              <ToggleButton value="anio">Año</ToggleButton>
              <ToggleButton value="mes">Mes</ToggleButton>
              <ToggleButton value="semana">Semana</ToggleButton>
            </ToggleButtonGroup>
            <Stack direction="row" sx={{ alignItems: 'center', flexGrow: 1, justifyContent: 'flex-end', minWidth: 0 }}>
              <IconButton aria-label={ANTERIOR[vista]} onClick={() => mover(-1)}>
                <ChevronLeft />
              </IconButton>
              <Typography
                sx={{ fontWeight: 600, textAlign: 'center', minWidth: 0, flexShrink: 1, '&::first-letter': { textTransform: 'uppercase' } }}
                data-testid={vista === 'anio' ? 'anio-calendario' : 'periodo-calendario'}
              >
                {vista === 'anio' ? anio : vista === 'mes' ? etiquetaMes(mes) : etiquetaSemana(lunes)}
              </Typography>
              <IconButton aria-label={SIGUIENTE[vista]} onClick={() => mover(1)}>
                <ChevronRight />
              </IconButton>
              {vista !== 'anio' && (
                <Button size="small" onClick={irAHoy} disabled={vista === 'mes' ? mes === mesDe(hoy) : lunes === lunesDe(hoy)}>
                  Hoy
                </Button>
              )}
            </Stack>
          </Stack>
          {activos.length > 0 && (
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 2 }}>
              {activos.map((c) => (
                <Chip key={c.id} size="small" label={c.nombre} sx={{ bgcolor: c.color, color: 'white' }} component={RouterLink} to={`/cursos/${c.id}`} clickable />
              ))}
            </Stack>
          )}
          {vista === 'anio' && (
            <YearCalendar
              desde={rango.desde}
              hasta={rango.hasta}
              marcas={marcas}
              hoy={hoy}
              onDia={setDia}
              todosClickables
              sombreado={(f) => enReceso(f, recesos)}
            />
          )}
          {vista === 'mes' && <MesDetallado mes={mes} clases={clases} hoy={hoy} sombreado={(f) => enReceso(f, recesos)} onDia={setDia} />}
          {vista === 'semana' && <SemanaDetallada lunes={lunes} clases={clases} hoy={hoy} recesos={recesos} />}
        </CardContent>
      </Card>

      <Dialog open={!!dia} onClose={() => setDia(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>{dia && formatFechaLarga(dia)}</DialogTitle>
        <DialogContent>
          {recesoDelDia && (
            <Alert severity="info" icon={<BeachAccessOutlined />} sx={{ mb: 1 }}>
              {recesoDelDia.nombre}: no hay clases.
            </Alert>
          )}
          {!recesoDelDia && delDia.length === 0 && <Typography color="text.secondary">No tenés clases este día.</Typography>}
          <List dense>
            {delDia.map((c) => (
              <ListItemButton key={`${c.course.id}/${c.key}`} component={RouterLink} to={`/cursos/${c.course.id}/asistencia?clase=${encodeURIComponent(c.key)}`}>
                <ListItemIcon sx={{ minWidth: 44 }}>
                  <CourseAvatar course={c.course} size={30} />
                </ListItemIcon>
                <ListItemText
                  primary={c.course.nombre}
                  secondary={`${rangoHorario(c.horaInicio, c.duracionMin)}${c.origen === 'extra' ? ' · clase extra' : ''} · ${
                    c.doc ? ESTADOS_CLASE[c.doc.estado] : c.fecha <= hoy ? 'sin registrar' : 'próxima'
                  }`}
                />
              </ListItemButton>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          {dia && !recesoDelDia && (
            <Button
              onClick={() => {
                setNuevoReceso(true);
              }}
            >
              Marcar vacaciones desde este día
            </Button>
          )}
          <Button onClick={() => setDia(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {nuevoReceso && (
        <RecesoDialog
          desdeInicial={dia ?? `${anio}-07-13`}
          onClose={() => setNuevoReceso(false)}
          onSave={(r) => {
            addReceso(uid, r);
            setNuevoReceso(false);
            setDia(null);
          }}
        />
      )}
      <ConfirmDialog
        open={!!borrar}
        titulo={`¿Eliminar "${borrar?.nombre}"?`}
        confirmar="Eliminar"
        peligro
        onClose={() => setBorrar(null)}
        onConfirm={() => borrar && deleteReceso(uid, borrar.id)}
      >
        Las clases de esos días vuelven a contar en todos los cursos, con lo que se haya registrado.
      </ConfirmDialog>
    </Page>
  );
}

/** El año en curso, o el próximo ciclo si ya terminaron las clases de este año y hay cursos armados para el siguiente. */
function anioInicial(activos: { fechaInicio: ISODate; fechaFin: ISODate }[], hoy: ISODate): number {
  const actual = Number(hoy.slice(0, 4));
  if (activos.some((c) => c.fechaInicio <= hoy && hoy <= c.fechaFin)) return actual;
  const futuros = activos.filter((c) => c.fechaInicio > hoy).map((c) => Number(c.fechaInicio.slice(0, 4)));
  return futuros.length ? Math.min(...futuros) : actual;
}

/** Los meses del año en que hay algún curso activo (todo el año si no hay ninguno). */
function mesesConCursos(activos: { fechaInicio: ISODate; fechaFin: ISODate }[], anio: number): { desde: string; hasta: string } {
  const del = activos.filter((c) => c.fechaInicio <= `${anio}-12-31` && c.fechaFin >= `${anio}-01-01`);
  if (!del.length) return { desde: `${anio}-01`, hasta: `${anio}-12` };
  const desde = del.reduce((m, c) => (c.fechaInicio < m ? c.fechaInicio : m), `${anio}-12-31`);
  const hasta = del.reduce((m, c) => (c.fechaFin > m ? c.fechaFin : m), `${anio}-01-01`);
  return { desde: (desde < `${anio}-01-01` ? `${anio}-01-01` : desde).slice(0, 7), hasta: (hasta > `${anio}-12-31` ? `${anio}-12-31` : hasta).slice(0, 7) };
}

function RecesoDialog({
  desdeInicial,
  onClose,
  onSave,
}: {
  desdeInicial: ISODate;
  onClose: () => void;
  onSave: (r: Omit<Receso, 'id'>) => void;
}) {
  const [nombre, setNombre] = useState('Vacaciones');
  const [desde, setDesde] = useState(desdeInicial);
  const [hasta, setHasta] = useState('');
  const valido = nombre.trim() && desde && hasta && desde <= hasta;
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Marcar vacaciones</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <CampoFecha label="Desde" value={desde} onChange={(v) => setDesde(v)} />
          <CampoFecha
            label="Hasta"
            value={hasta}
            onChange={(v) => setHasta(v)}
            error={!!hasta && hasta < desde}
            helperText={hasta && hasta < desde ? 'Tiene que ser posterior a "Desde"' : 'Último día sin clases (inclusive).'}
          />
          <Box>
            <Typography variant="body2" color="text.secondary">
              Aplica a todos tus cursos. Lo que hayas registrado en esos días no se borra: si eliminás las vacaciones, vuelve a aparecer.
            </Typography>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!valido} onClick={() => onSave({ nombre: nombre.trim(), desde, hasta })}>
          Guardar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
