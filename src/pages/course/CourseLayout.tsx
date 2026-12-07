import { Box, Button, CircularProgress, Tab, Typography } from '@mui/material';
import TabsDeslizables from '../../components/TabsDeslizables';
import BarChartOutlined from '@mui/icons-material/BarChartOutlined';
import { Link as RouterLink, Outlet, useLocation, useParams } from 'react-router';
import { useCourse } from '../../data/contexts';
import type { Course } from '../../domain/types';
import type { CourseSchedule } from '../../data/contexts';

export interface CourseOutletContext {
  course: Course;
  schedule: CourseSchedule;
}

const TABS = [
  { path: 'asistencia', label: 'Asistencia' },
  { path: 'calendario', label: 'Calendario' },
  { path: 'alumnos', label: 'Alumnos' },
  { path: 'notas', label: 'Notas' },
  { path: 'configuracion', label: 'Configuración' },
];

export default function CourseLayout() {
  const { courseId } = useParams();
  const { pathname } = useLocation();
  const { course, loaded, schedule } = useCourse(courseId);

  if (!loaded) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!course) {
    // Un curso recién creado puede tardar un instante en aparecer: no redirigimos.
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary" gutterBottom>
          Este curso no existe o fue eliminado.
        </Typography>
        <Button component={RouterLink} to="/cursos">
          Ver mis cursos
        </Button>
      </Box>
    );
  }

  const actual = TABS.find((t) => pathname.includes(`/${t.path}`))?.path ?? false;

  return (
    <Box>
      <Box sx={{ bgcolor: course.color, color: 'white', px: { xs: 2, sm: 3 }, pt: 2, pb: 1.5 }}>
        <Box sx={{ maxWidth: 960, mx: 'auto', display: 'flex', alignItems: 'flex-end', gap: 1 }}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              component="h1"
              variant="h5"
              sx={{ fontWeight: 700, lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' }}
            >
              {course.nombre}
              {course.archivadoEn && ' (archivado)'}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.9 }} noWrap>
              {[course.materia, course.escuela, course.cicloLectivo].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
          <Button
            component={RouterLink}
            to="estadisticas"
            aria-label="Estadísticas"
            sx={{
              color: 'white',
              borderColor: 'rgba(255,255,255,.7)',
              flexShrink: 0,
              minWidth: 0,
              // En el celular sólo el ícono, para dejarle lugar al nombre del curso.
              '& .MuiButton-startIcon': { mr: { xs: 0, sm: 1 }, ml: { xs: 0, sm: -0.5 } },
            }}
            variant="outlined"
            size="small"
            startIcon={<BarChartOutlined />}
          >
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              Estadísticas
            </Box>
          </Button>
        </Box>
      </Box>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <TabsDeslizables value={actual} sx={{ maxWidth: 960, mx: 'auto' }}>
          {TABS.map((t) => (
            <Tab key={t.path} value={t.path} label={t.label} component={RouterLink} to={t.path} />
          ))}
        </TabsDeslizables>
      </Box>
      <Outlet context={{ course, schedule } satisfies CourseOutletContext} />
    </Box>
  );
}
