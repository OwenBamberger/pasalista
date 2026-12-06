import { Box, CircularProgress } from '@mui/material';
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './data/contexts';
import { DataProvider } from './data/Providers';
import AppShell from './components/AppShell';
import AuthPage from './pages/AuthPage';
import Home from './pages/Home';
import Courses from './pages/Courses';
import NewCourse from './pages/NewCourse';
import CourseLayout from './pages/course/CourseLayout';
import Attendance from './pages/course/Attendance';
import CourseCalendar from './pages/course/CourseCalendar';
import Students from './pages/course/Students';
import CourseSettings from './pages/course/CourseSettings';
import Profile from './pages/Profile';
import ComingSoon from './pages/ComingSoon';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', height: '100dvh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage modo="login" />} />
        <Route path="/registro" element={<AuthPage modo="registro" />} />
        <Route path="/recuperar" element={<AuthPage modo="recuperar" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <DataProvider uid={user.uid}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="cursos" element={<Courses archivados={false} />} />
          <Route path="cursos/nuevo" element={<NewCourse />} />
          <Route path="cursos/:courseId" element={<CourseLayout />}>
            <Route index element={<Navigate to="asistencia" replace />} />
            <Route path="asistencia" element={<Attendance />} />
            <Route path="calendario" element={<CourseCalendar />} />
            <Route path="alumnos" element={<Students />} />
            <Route path="configuracion" element={<CourseSettings />} />
            <Route
              path="estadisticas"
              element={<ComingSoon titulo="Estadísticas del curso" detalle="Llegan en la próxima etapa, junto con las notas y el PDF." />}
            />
          </Route>
          <Route path="archivados" element={<Courses archivados />} />
          <Route
            path="estadisticas"
            element={<ComingSoon titulo="Estadísticas" detalle="Llegan en la próxima etapa, junto con las notas y el PDF." />}
          />
          <Route
            path="calendario"
            element={<ComingSoon titulo="Calendario" detalle="El calendario anual con todos tus cursos llega en una próxima etapa." />}
          />
          <Route path="perfil" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  );
}
