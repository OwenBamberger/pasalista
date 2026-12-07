import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControlLabel,
  Grid,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import TableViewOutlined from '@mui/icons-material/TableViewOutlined';
import { Link as RouterLink } from 'react-router';
import Page from '../components/Page';
import DeslizableHorizontal from '../components/DeslizableHorizontal';
import CourseAvatar from '../components/CourseAvatar';
import { useData } from '../data/contexts';
import { useClasesActivas } from '../data/useClases';
import { formatFecha, todayISO } from '../domain/dates';
import { estadisticasGenerales, porcentajeDadas } from '../domain/globalStats';
import { CAUSAS_AUSENCIA_DOCENTE } from '../domain/labels';
import { NOMBRES_PERIODO, type Periodo } from '../domain/periods';
import { formatPorcentaje } from '../domain/report';
import type { CausaAusenciaDocente } from '../domain/types';
import { descargarCsvGeneral } from '../export/csv';

export default function GlobalStats() {
  const { courses } = useData();
  const hoy = todayISO();
  const [conArchivados, setConArchivados] = useState(false);
  const { clases, loaded } = useClasesActivas(conArchivados);
  const [periodo, setPeriodo] = useState<Periodo>('anio');

  const ciclos = useMemo(
    () => [...new Set(courses.filter((c) => conArchivados || !c.archivadoEn).map((c) => c.cicloLectivo))].sort((a, b) => b - a),
    [courses, conArchivados],
  );
  const [cicloElegido, setCiclo] = useState<number | null>(null);
  const actual = Number(hoy.slice(0, 4));
  const ciclo = cicloElegido !== null && ciclos.includes(cicloElegido) ? cicloElegido : ciclos.includes(actual) ? actual : ciclos[0];

  const r = useMemo(() => {
    const porCurso = new Map<string, { course: (typeof clases)[number]['course']; clases: typeof clases }>();
    for (const c of courses) {
      if (c.cicloLectivo !== ciclo || (!conArchivados && c.archivadoEn)) continue;
      porCurso.set(c.id, { course: c, clases: [] });
    }
    for (const c of clases) porCurso.get(c.course.id)?.clases.push(c);
    return estadisticasGenerales([...porCurso.values()], periodo, hoy);
  }, [courses, clases, ciclo, conArchivados, periodo, hoy]);

  const t = r.totales;
  const cifras = [
    { label: 'Clases previstas', valor: t.previstas, ayuda: `${t.previstasHastaHoy} hasta hoy` },
    { label: 'Clases dadas', valor: t.reales, ayuda: formatPorcentaje(porcentajeDadas(t.reales, t.previstasHastaHoy)) + ' de las previstas hasta hoy' },
    { label: 'Inasistencias del docente', valor: t.docenteAusente, ayuda: `en ${r.diasAusente.length} ${r.diasAusente.length === 1 ? 'día' : 'días'}` },
    { label: 'Paros y feriados', valor: t.suspendidas },
    { label: 'Sin registrar', valor: t.sinRegistrar },
  ];

  return (
    <Page
      titulo="Estadísticas"
      maxWidth={1200}
      acciones={
        r.filas.length > 0 && (
          <Button
            variant="outlined"
            startIcon={<TableViewOutlined />}
            onClick={() => descargarCsvGeneral(r, `${ciclo} ${NOMBRES_PERIODO[String(periodo)]}`)}
          >
            Planilla
          </Button>
        )
      }
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 1.5, mb: 2, alignItems: { sm: 'center' } }}>
        {ciclos.length > 1 && (
          <TextField select size="small" label="Ciclo lectivo" value={ciclo} onChange={(e) => setCiclo(Number(e.target.value))} sx={{ minWidth: 140 }}>
            {ciclos.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
        )}
        <ToggleButtonGroup size="small" exclusive value={periodo} onChange={(_, v: Periodo | null) => v && setPeriodo(v)}>
          <ToggleButton value="anio">Todo el año</ToggleButton>
          <ToggleButton value={1}>1.er cuatr.</ToggleButton>
          <ToggleButton value={2}>2.º cuatr.</ToggleButton>
        </ToggleButtonGroup>
        <Box sx={{ flexGrow: 1 }} />
        <FormControlLabel control={<Switch checked={conArchivados} onChange={(e) => setConArchivados(e.target.checked)} />} label="Incluir archivados" />
      </Stack>

      {loaded && r.filas.length === 0 ? (
        <Card>
          <CardContent>
            <Typography color="text.secondary">
              No hay cursos {ciclo ? `del ciclo ${ciclo}` : 'todavía'}. <RouterLink to="/cursos/nuevo">Creá uno</RouterLink> para empezar.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <>
          <Grid container spacing={1.5} sx={{ mb: 2 }} data-testid="cifras-generales">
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

          <Card sx={{ mb: 2 }}>
            <DeslizableHorizontal ocultarBarra={false}>
              <Table size="small" data-testid="tabla-cursos">
                <TableHead>
                  <TableRow>
                    <TableCell>Curso</TableCell>
                    <TableCell align="center">Previstas</TableCell>
                    <TableCell align="center">Dadas</TableCell>
                    <TableCell align="center">% dadas</TableCell>
                    <TableCell align="center">Docente ausente</TableCell>
                    <TableCell align="center">Paros y feriados</TableCell>
                    <TableCell align="center">Sin registrar</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {r.filas.map(({ course, stats }) => (
                    <TableRow key={course.id} hover>
                      <TableCell>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', whiteSpace: 'nowrap' }}>
                          <CourseAvatar course={course} size={26} />
                          <Box
                            component={RouterLink}
                            to={`/cursos/${course.id}/estadisticas`}
                            sx={{ color: 'inherit', fontWeight: 500, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                          >
                            {course.nombre}
                          </Box>
                          {course.archivadoEn && <Chip size="small" label="Archivado" variant="outlined" />}
                        </Stack>
                      </TableCell>
                      <TableCell align="center">{stats.previstas}</TableCell>
                      <TableCell align="center">{stats.reales}</TableCell>
                      <TableCell align="center">{formatPorcentaje(porcentajeDadas(stats.reales, stats.previstasHastaHoy))}</TableCell>
                      <TableCell align="center">{stats.docenteAusente.total}</TableCell>
                      <TableCell align="center">{stats.suspendidas.total}</TableCell>
                      <TableCell align="center" sx={{ color: stats.sinRegistrar ? 'warning.dark' : undefined }}>
                        {stats.sinRegistrar}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                {r.filas.length > 1 && (
                  <TableFooter>
                    <TableRow sx={{ '& td': { fontWeight: 700, color: 'text.primary', fontSize: '0.875rem' } }}>
                      <TableCell>Total</TableCell>
                      <TableCell align="center">{t.previstas}</TableCell>
                      <TableCell align="center">{t.reales}</TableCell>
                      <TableCell align="center">{formatPorcentaje(porcentajeDadas(t.reales, t.previstasHastaHoy))}</TableCell>
                      <TableCell align="center">{t.docenteAusente}</TableCell>
                      <TableCell align="center">{t.suspendidas}</TableCell>
                      <TableCell align="center">{t.sinRegistrar}</TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </DeslizableHorizontal>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', p: 1.5 }}>
              Cada curso cuenta las clases según su configuración (por hora o por día). El % de clases dadas es sobre las previstas hasta
              hoy.
            </Typography>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Mis inasistencias
              </Typography>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 1 }}>
                {(Object.keys(CAUSAS_AUSENCIA_DOCENTE) as CausaAusenciaDocente[]).map((k) => (
                  <Chip key={k} size="small" variant={t.porCausa[k] ? 'filled' : 'outlined'} label={`${CAUSAS_AUSENCIA_DOCENTE[k]}: ${t.porCausa[k]}`} />
                ))}
              </Stack>
              {r.diasAusente.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No registraste inasistencias en este período.
                </Typography>
              ) : (
                <List dense disablePadding data-testid="dias-ausente">
                  {r.diasAusente.map((d) => (
                    <ListItem key={d.fecha} disableGutters divider>
                      <ListItemText
                        primary={formatFecha(d.fecha, "EEEE d 'de' MMMM")}
                        secondary={d.cursos
                          .map((c) => `${c.course.nombre}: ${CAUSAS_AUSENCIA_DOCENTE[c.causa]}${c.unidades > 1 ? ` (${c.unidades} clases)` : ''}`)
                          .join(' · ')}
                        slotProps={{ primary: { sx: { '&::first-letter': { textTransform: 'uppercase' } } } }}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </Page>
  );
}
