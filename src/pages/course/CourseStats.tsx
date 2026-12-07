import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Link,
  List,
  ListItem,
  ListItemText,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined';
import TableViewOutlined from '@mui/icons-material/TableViewOutlined';
import TuneOutlined from '@mui/icons-material/TuneOutlined';
import { useNavigate, useOutletContext } from 'react-router';
import YearCalendar from '../../components/YearCalendar';
import TabsDeslizables from '../../components/TabsDeslizables';
import DeslizableHorizontal from '../../components/DeslizableHorizontal';
import { marcaDeClase, mesDe } from '../../components/marcas';
import type { MarcaDia } from '../../components/MonthCalendar';
import { plural } from '../../components/format';
import { useData, useUid } from '../../data/contexts';
import { updateCourse } from '../../data/writes';
import { cantidadDeCambios, normalizarOpcionesPdf, type OpcionesPdf } from '../../domain/pdfOptions';
import OpcionesPdfDialog from './OpcionesPdfDialog';
import Leyenda from '../../components/Leyenda';
import { useClasesDeCurso } from '../../data/useClases';
import { useStudents } from '../../data/useStudents';
import { formatFecha, todayISO } from '../../domain/dates';
import { columnasDelCurso, formatNota, hayPromedio } from '../../domain/grades';
import { CAUSAS_AUSENCIA_DOCENTE, MOTIVOS_SUSPENSION } from '../../domain/labels';
import { NOMBRES_PERIODO, clasesDelPeriodo, rangoPeriodo, type Periodo } from '../../domain/periods';
import { formatPorcentaje, planillaAlumnos, type FilaAlumno } from '../../domain/report';
import { enReceso } from '../../domain/schedule';
import { estadisticasCurso } from '../../domain/stats';
import { nombreCompleto } from '../../domain/students';
import type { ISODate } from '../../domain/types';
import { descargarCsv } from '../../export/csv';
import type { ReporteCurso } from '../../export/report';
import type { CourseOutletContext } from './CourseLayout';

export default function CourseStats() {
  const { course, schedule } = useOutletContext<CourseOutletContext>();
  const { recesos } = useData();
  const todas = useClasesDeCurso(course, schedule);
  const { students } = useStudents(course.id, course.ordenAlumnos);
  const navigate = useNavigate();
  const hoy = todayISO();
  const [periodo, setPeriodo] = useState<Periodo>('anio');
  const [vista, setVista] = useState<'curso' | 'alumnos'>('curso');
  const [detalle, setDetalle] = useState<FilaAlumno | null>(null);
  const [generando, setGenerando] = useState(false);
  const [modificarPdf, setModificarPdf] = useState(false);
  const uid = useUid();
  const opcionesPdf = normalizarOpcionesPdf(course.opcionesPdf);
  const cambiosPdf = cantidadDeCambios(opcionesPdf);

  const rango = useMemo(() => rangoPeriodo(course, periodo), [course, periodo]);
  const clases = useMemo(() => clasesDelPeriodo(todas, course, periodo), [todas, course, periodo]);
  const stats = useMemo(() => estadisticasCurso(clases, course.modoConteo, hoy), [clases, course.modoConteo, hoy]);
  const columnas = columnasDelCurso(course);
  const filas = useMemo(
    () => planillaAlumnos(students, clases, columnas, course.modoConteo, rango),
    [students, clases, columnas, course.modoConteo, rango],
  );

  const marcas = useMemo(() => {
    const m: Record<ISODate, MarcaDia[]> = {};
    for (const c of clases) (m[c.fecha] ??= []).push({ ...marcaDeClase(c, hoy, course.color), nota: false }); // las observaciones no van en estadísticas
    return m;
  }, [clases, hoy, course.color]);

  const reporte = (): ReporteCurso => ({
    course,
    periodoNombre: NOMBRES_PERIODO[String(periodo)],
    desde: rango.desde,
    hasta: rango.hasta,
    stats,
    filas,
    columnas,
    clases,
    enReceso: (f) => enReceso(f, recesos),
  });

  async function pdf(opciones: OpcionesPdf = opcionesPdf) {
    setGenerando(true);
    try {
      const { descargarPdf } = await import('../../export/pdf');
      await descargarPdf(reporte(), opciones);
    } finally {
      setGenerando(false);
    }
  }

  const cifras = [
    { label: 'Clases previstas', valor: stats.previstas, ayuda: `${stats.previstasHastaHoy} hasta hoy` },
    { label: 'Clases dadas', valor: stats.reales },
    { label: 'Inasistencias del docente', valor: stats.docenteAusente.total },
    { label: 'Paros y feriados', valor: stats.suspendidas.total },
    { label: 'Sin registrar', valor: stats.sinRegistrar },
  ];

  const conPromedio = hayPromedio(columnas);

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, maxWidth: 1200, mx: 'auto' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 1.5, mb: 2, alignItems: { sm: 'center' } }}>
        <ToggleButtonGroup size="small" exclusive value={periodo} onChange={(_, v: Periodo | null) => v && setPeriodo(v)} sx={{ flexGrow: 1 }}>
          <ToggleButton value="anio">Todo el año</ToggleButton>
          <ToggleButton value={1}>1.er cuatr.</ToggleButton>
          <ToggleButton value={2}>2.º cuatr.</ToggleButton>
        </ToggleButtonGroup>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button variant="contained" startIcon={<PictureAsPdfOutlined />} onClick={() => pdf()} disabled={generando}>
            {generando ? 'Generando…' : 'Descargar PDF'}
          </Button>
          <Button variant="outlined" startIcon={<TuneOutlined />} onClick={() => setModificarPdf(true)}>
            Modificar PDF{cambiosPdf > 0 && ` (${cambiosPdf})`}
          </Button>
          <Button variant="outlined" startIcon={<TableViewOutlined />} onClick={() => descargarCsv(reporte())}>
            Planilla
          </Button>
        </Stack>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Del {formatFecha(rango.desde)} al {formatFecha(rango.hasta)}
        {periodo !== 'anio' && ' · el fin del 1.er cuatrimestre se cambia en Configuración'}
      </Typography>

      <TabsDeslizables value={vista} onChange={(_, v) => setVista(v)} sx={{ mb: 2 }}>
        <Tab value="curso" label="Del curso" />
        <Tab value="alumnos" label="Por alumno" />
      </TabsDeslizables>

      {vista === 'curso' && (
        <>
          <Grid container spacing={1.5} sx={{ mb: 2 }} data-testid="cifras-curso">
            {cifras.map((c) => (
              <Grid key={c.label} size={{ xs: 6, sm: 4, md: 2.4 }}>
                <Card sx={{ height: '100%' }}>
                  <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="h4" sx={{ fontWeight: 700 }}>
                      {c.valor}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {c.label}
                    </Typography>
                    {c.ayuda && (
                      <Typography variant="caption" color="text.secondary">
                        {c.ayuda}
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Inasistencias del docente
                  </Typography>
                  <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 1 }}>
                    {Object.entries(stats.docenteAusente.porCausa).map(([k, n]) => (
                      <Chip key={k} size="small" variant={n ? 'filled' : 'outlined'} label={`${CAUSAS_AUSENCIA_DOCENTE[k as keyof typeof CAUSAS_AUSENCIA_DOCENTE]}: ${n}`} />
                    ))}
                  </Stack>
                  <ListaFechas
                    vacio="Sin inasistencias."
                    items={stats.docenteAusente.fechas.map((f) => ({ fecha: f.fecha, texto: CAUSAS_AUSENCIA_DOCENTE[f.detalle], unidades: f.unidades }))}
                  />
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Paros y feriados
                  </Typography>
                  <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 1 }}>
                    {Object.entries(stats.suspendidas.porMotivo).map(([k, n]) => (
                      <Chip key={k} size="small" variant={n ? 'filled' : 'outlined'} label={`${MOTIVOS_SUSPENSION[k as keyof typeof MOTIVOS_SUSPENSION]}: ${n}`} />
                    ))}
                  </Stack>
                  <ListaFechas
                    vacio="Ninguna clase suspendida."
                    items={stats.suspendidas.fechas.map((f) => ({ fecha: f.fecha, texto: MOTIVOS_SUSPENSION[f.detalle], unidades: f.unidades }))}
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Calendario
              </Typography>
              <YearCalendar
                desde={mesDe(rango.desde)}
                hasta={mesDe(rango.hasta)}
                marcas={marcas}
                hoy={hoy}
                sombreado={(f) => enReceso(f, recesos)}
                onDia={(f) => {
                  const c = clases.find((x) => x.fecha === f);
                  if (c) navigate(`../asistencia?clase=${encodeURIComponent(c.key)}`);
                }}
              />
              <Leyenda color={course.color} />
            </CardContent>
          </Card>
        </>
      )}

      {vista === 'alumnos' && (
        <Card>
          <DeslizableHorizontal ocultarBarra={false}>
            <Table size="small" data-testid="planilla-alumnos">
              <TableHead>
                <TableRow>
                  <TableCell>Alumno</TableCell>
                  <TableCell align="center">Asist.</TableCell>
                  <TableCell align="center">Inasist.</TableCell>
                  <TableCell align="center">%</TableCell>
                  {columnas.map((c) => (
                    <TableCell key={c.id} align="center" sx={{ minWidth: 80 }}>
                      {c.nombre}
                    </TableCell>
                  ))}
                  {conPromedio && (
                    <TableCell align="center" sx={{ fontWeight: 700 }}>
                      Promedio
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {filas.map((f) => (
                  <TableRow key={f.student.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{nombreCompleto(f.student, course.formatoNombre)}</TableCell>
                    <TableCell align="center">{f.asistencias}</TableCell>
                    <TableCell align="center">
                      {f.inasistencias > 0 ? (
                        <Link component="button" onClick={() => setDetalle(f)} aria-label={`Ver fechas de inasistencia de ${nombreCompleto(f.student, course.formatoNombre)}`}>
                          {f.inasistencias}
                        </Link>
                      ) : (
                        0
                      )}
                    </TableCell>
                    <TableCell align="center" sx={{ color: f.porcentajeAsistencia !== null && f.porcentajeAsistencia < 75 ? 'error.main' : undefined }}>
                      {formatPorcentaje(f.porcentajeAsistencia)}
                    </TableCell>
                    {columnas.map((c) => (
                      <TableCell key={c.id} align="center">
                        {formatNota(f.notas[c.id])}
                      </TableCell>
                    ))}
                    {conPromedio && (
                      <TableCell align="center" sx={{ fontWeight: 700 }}>
                        {f.promedio === null ? '—' : formatNota(Math.round(f.promedio * 100) / 100)}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DeslizableHorizontal>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', p: 1.5 }}>
            El porcentaje se calcula sobre las clases dadas mientras el alumno estaba inscripto. Una falta en un día que vale 2 clases
            cuenta como 2 inasistencias. Tocá el número de inasistencias para ver las fechas.
          </Typography>
        </Card>
      )}

      <Dialog open={!!detalle} onClose={() => setDetalle(null)} fullWidth maxWidth="xs">
        <DialogTitle>Inasistencias de {detalle && nombreCompleto(detalle.student, course.formatoNombre)}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            {detalle && `${plural(detalle.inasistencias, 'inasistencia')} sobre ${plural(detalle.clasesDadas, 'clase dada', 'clases dadas')}`}
          </Typography>
          <ListaFechas vacio="" items={(detalle?.fechasInasistencia ?? []).map((f) => ({ fecha: f.fecha, texto: '', unidades: f.unidades }))} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetalle(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
      {modificarPdf && (
        <OpcionesPdfDialog
          inicial={opcionesPdf}
          columnas={columnas}
          onClose={() => setModificarPdf(false)}
          onGuardar={(o) => {
            updateCourse(uid, course.id, { opcionesPdf: o });
            setModificarPdf(false);
          }}
          onDescargar={(o) => {
            updateCourse(uid, course.id, { opcionesPdf: o });
            setModificarPdf(false);
            void pdf(o);
          }}
        />
      )}
    </Box>
  );
}

function ListaFechas({ items, vacio }: { items: { fecha: ISODate; texto: string; unidades: number }[]; vacio: string }) {
  if (items.length === 0)
    return (
      <Typography variant="body2" color="text.secondary">
        {vacio}
      </Typography>
    );
  return (
    <List dense disablePadding>
      {items.map((it) => (
        <ListItem key={it.fecha} disableGutters divider>
          <ListItemText
            primary={formatFecha(it.fecha, "EEEE d 'de' MMMM")}
            secondary={[it.texto, it.unidades > 1 ? `${it.unidades} clases` : ''].filter(Boolean).join(' · ') || undefined}
            slotProps={{ primary: { sx: { '&::first-letter': { textTransform: 'uppercase' } } } }}
          />
        </ListItem>
      ))}
    </List>
  );
}
