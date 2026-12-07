import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Chip,
  Grid,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined';
import UnarchiveOutlined from '@mui/icons-material/UnarchiveOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import ViewAgendaOutlined from '@mui/icons-material/ViewAgendaOutlined';
import GridViewOutlined from '@mui/icons-material/GridViewOutlined';
import { Link as RouterLink } from 'react-router';
import Page from '../components/Page';
import ConfirmDialog from '../components/ConfirmDialog';
import { plural, resumenHorarios } from '../components/format';
import { useData, useUid } from '../data/contexts';
import { useCursosOrdenados, useOrdenCursos } from '../data/useCursosOrdenados';
import { deleteCourse, setArchived } from '../data/writes';
import { expandirClases } from '../domain/schedule';
import { clasesPendientes } from '../domain/pending';
import { todayISO } from '../domain/dates';
import type { OrdenCursos } from '../domain/courseOrder';
import type { Course } from '../domain/types';
import { usePref } from '../lib/prefs';

type Vista = 'grande' | 'compacta';

export default function Courses({ archivados }: { archivados: boolean }) {
  const uid = useUid();
  const { coursesLoaded, schedules, recesos } = useData();
  const [aBorrar, setABorrar] = useState<Course | null>(null);
  const [orden, setOrden] = useOrdenCursos();
  const [vista, setVista] = usePref<Vista>('vistaCursos', 'grande');
  const hoy = todayISO();
  const compacta = vista === 'compacta';

  const ordenados = useCursosOrdenados(archivados);
  // En archivados, primero los ciclos más recientes (el orden elegido se mantiene dentro de cada ciclo).
  const lista = archivados ? [...ordenados].sort((a, b) => b.cicloLectivo - a.cicloLectivo) : ordenados;

  return (
    <Page
      titulo={archivados ? 'Cursos archivados' : 'Mis cursos'}
      acciones={
        !archivados && (
          <Button variant="contained" startIcon={<AddIcon />} component={RouterLink} to="/cursos/nuevo">
            Nuevo curso
          </Button>
        )
      }
      maxWidth={1200}
    >
      {coursesLoaded && lista.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
          {archivados
            ? 'No tenés cursos archivados. Al terminar el año podés archivar un curso desde su configuración.'
            : 'Todavía no tenés cursos. Creá el primero con el botón "Nuevo curso".'}
        </Typography>
      )}
      {lista.length > 0 && (
        <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Ordenar por
          </Typography>
          <ToggleButtonGroup size="small" exclusive value={orden} onChange={(_, v: OrdenCursos | null) => v && setOrden(v)} aria-label="Ordenar cursos">
            <ToggleButton value="nombre">Nombre</ToggleButton>
            <ToggleButton value="horario">Horario</ToggleButton>
          </ToggleButtonGroup>
          <Box sx={{ flexGrow: 1 }} />
          <ToggleButtonGroup size="small" exclusive value={vista} onChange={(_, v: Vista | null) => v && setVista(v)} aria-label="Tamaño de las tarjetas">
            <ToggleButton value="grande" aria-label="Tarjetas grandes">
              <ViewAgendaOutlined fontSize="small" />
            </ToggleButton>
            <ToggleButton value="compacta" aria-label="Tarjetas compactas">
              <GridViewOutlined fontSize="small" />
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      )}
      <Grid container spacing={compacta ? 1.5 : 2} data-testid="grilla-cursos" data-vista={vista}>
        {lista.map((c) => {
          const sch = schedules[c.id];
          const olvidadas = sch?.loaded
            ? clasesPendientes(expandirClases({ course: c, slots: sch.slots, sessions: sch.sessions, extras: sch.extras, recesos }), hoy).olvidadas.length
            : 0;
          return (
            <Grid key={c.id} size={compacta ? { xs: 6, sm: 4, md: 3 } : { xs: 12, sm: 6, md: 4 }}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardActionArea component={RouterLink} to={`/cursos/${c.id}`} sx={{ flexGrow: 1, alignItems: 'stretch' }}>
                  <Box sx={{ bgcolor: c.color, color: 'white', p: compacta ? 1.25 : 2, minHeight: compacta ? 0 : 88 }}>
                    <Typography
                      variant={compacta ? 'subtitle1' : 'h6'}
                      sx={{
                        fontWeight: 700,
                        lineHeight: 1.25,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {c.nombre}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }} noWrap>
                      {(compacta ? c.materia : [c.materia, c.escuela].filter(Boolean).join(' · ')) || ' '}
                    </Typography>
                  </Box>
                  <CardContent sx={compacta ? { p: 1.25, '&:last-child': { pb: 1.25 } } : undefined}>
                    <Typography
                      variant={compacta ? 'caption' : 'body2'}
                      color="text.secondary"
                      sx={compacta ? { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : undefined}
                    >
                      {compacta ? '' : `${c.cicloLectivo} · `}
                      {sch ? resumenHorarios(sch.slots, hoy) : '…'}
                    </Typography>
                    {!archivados && olvidadas > 0 && (
                      <Chip
                        size="small"
                        color="warning"
                        sx={{ mt: 1, maxWidth: '100%' }}
                        label={compacta ? `${olvidadas} sin registrar` : `${plural(olvidadas, 'clase')} sin registrar`}
                      />
                    )}
                  </CardContent>
                </CardActionArea>
                <CardActions sx={{ p: 0.75, gap: 0.5, borderTop: 1, borderColor: 'divider' }}>
                  {archivados ? (
                    <>
                      <Button fullWidth size="small" startIcon={<UnarchiveOutlined />} onClick={() => setArchived(uid, c.id, false)} sx={{ py: 0.25 }}>
                        Restaurar
                      </Button>
                      <Button
                        fullWidth
                        size="small"
                        color="error"
                        startIcon={<DeleteOutline />}
                        onClick={() => setABorrar(c)}
                        aria-label={`Eliminar ${c.nombre}`}
                        sx={{ py: 0.25, m: '0 !important' }}
                      >
                        Eliminar
                      </Button>
                    </>
                  ) : (
                    <Button
                      fullWidth
                      size="small"
                      color="inherit"
                      startIcon={<ArchiveOutlined />}
                      onClick={() => setArchived(uid, c.id, true)}
                      aria-label={`Archivar ${c.nombre}`}
                      sx={{ py: 0.25, color: 'text.secondary' }}
                    >
                      Archivar
                    </Button>
                  )}
                </CardActions>
              </Card>
            </Grid>
          );
        })}
      </Grid>
      <ConfirmDialog
        open={!!aBorrar}
        titulo={`¿Eliminar "${aBorrar?.nombre}"?`}
        confirmar="Eliminar"
        peligro
        onClose={() => setABorrar(null)}
        onConfirm={() => aBorrar && void deleteCourse(uid, aBorrar.id)}
      >
        Se borran el curso, sus alumnos y toda la asistencia registrada. No se puede deshacer.
      </ConfirmDialog>
    </Page>
  );
}
