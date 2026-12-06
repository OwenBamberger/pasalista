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
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined';
import UnarchiveOutlined from '@mui/icons-material/UnarchiveOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import { Link as RouterLink } from 'react-router';
import Page from '../components/Page';
import ConfirmDialog from '../components/ConfirmDialog';
import { plural, resumenHorarios } from '../components/format';
import { useData, useUid } from '../data/contexts';
import { deleteCourse, setArchived } from '../data/writes';
import { expandirClases } from '../domain/schedule';
import { clasesPendientes } from '../domain/pending';
import { todayISO } from '../domain/dates';
import type { Course } from '../domain/types';

export default function Courses({ archivados }: { archivados: boolean }) {
  const uid = useUid();
  const { courses, coursesLoaded, schedules, recesos } = useData();
  const [aBorrar, setABorrar] = useState<Course | null>(null);
  const hoy = todayISO();

  const lista = courses
    .filter((c) => !!c.archivadoEn === archivados)
    .sort((a, b) => b.cicloLectivo - a.cicloLectivo || a.nombre.localeCompare(b.nombre, 'es'));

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
      <Grid container spacing={2}>
        {lista.map((c) => {
          const sch = schedules[c.id];
          const olvidadas = sch?.loaded
            ? clasesPendientes(expandirClases({ course: c, slots: sch.slots, sessions: sch.sessions, extras: sch.extras, recesos }), hoy).olvidadas.length
            : 0;
          return (
            <Grid key={c.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardActionArea component={RouterLink} to={`/cursos/${c.id}`} sx={{ flexGrow: 1, alignItems: 'stretch' }}>
                  <Box sx={{ bgcolor: c.color, color: 'white', p: 2, minHeight: 88 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }} noWrap>
                      {c.nombre}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }} noWrap>
                      {[c.materia, c.escuela].filter(Boolean).join(' · ') || ' '}
                    </Typography>
                  </Box>
                  <CardContent>
                    <Typography variant="body2" color="text.secondary">
                      {c.cicloLectivo} · {sch ? resumenHorarios(sch.slots, hoy) : '…'}
                    </Typography>
                    {!archivados && olvidadas > 0 && (
                      <Chip size="small" color="warning" sx={{ mt: 1 }} label={`${plural(olvidadas, 'clase')} sin registrar`} />
                    )}
                  </CardContent>
                </CardActionArea>
                <CardActions sx={{ justifyContent: 'flex-end' }}>
                  {archivados ? (
                    <>
                      <Tooltip title="Eliminar definitivamente">
                        <IconButton aria-label={`Eliminar ${c.nombre}`} onClick={() => setABorrar(c)}>
                          <DeleteOutline />
                        </IconButton>
                      </Tooltip>
                      <Button startIcon={<UnarchiveOutlined />} onClick={() => setArchived(uid, c.id, false)}>
                        Restaurar
                      </Button>
                    </>
                  ) : (
                    <Tooltip title="Archivar">
                      <IconButton aria-label={`Archivar ${c.nombre}`} onClick={() => setArchived(uid, c.id, true)}>
                        <ArchiveOutlined />
                      </IconButton>
                    </Tooltip>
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
