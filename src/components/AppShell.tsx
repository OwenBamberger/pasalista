import { useEffect, useState } from 'react';
import {
  AppBar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import SchoolOutlined from '@mui/icons-material/SchoolOutlined';
import BarChartOutlined from '@mui/icons-material/BarChartOutlined';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined';
import PersonOutline from '@mui/icons-material/PersonOutlined';
import { Link as RouterLink, Outlet, useLocation } from 'react-router';
import { useCursosOrdenados } from '../data/useCursosOrdenados';
import { usePref } from '../lib/prefs';
import { useTamanoLetra } from '../lib/tamanoLetra';
import { useData } from '../data/contexts';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ExpandLess from '@mui/icons-material/ExpandLess';
import CourseAvatar from './CourseAvatar';
import SyncIndicator from './SyncIndicator';

const ANCHO = 264;

const ITEMS = [
  { to: '/', label: 'Página principal', icon: <HomeOutlined /> },
  { to: '/cursos', label: 'Mis cursos', icon: <SchoolOutlined /> },
  { to: '/estadisticas', label: 'Estadísticas', icon: <BarChartOutlined /> },
  { to: '/calendario', label: 'Calendario', icon: <CalendarMonthOutlined /> },
  { to: '/archivados', label: 'Cursos archivados', icon: <ArchiveOutlined /> },
  { to: '/perfil', label: 'Perfil', icon: <PersonOutline /> },
];

const MAX_CURSOS_MENU = 8;

export default function AppShell() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  // El tamaño de letra sigue a la cuenta: si se cambió en otro dispositivo, se aplica acá también.
  const { profile } = useData();
  const [tamanoLetra, setTamanoLetra] = useTamanoLetra();
  useEffect(() => {
    if (profile?.tamanoLetra && profile.tamanoLetra !== tamanoLetra) setTamanoLetra(profile.tamanoLetra);
    // Sólo cuando cambia el perfil: el cambio local ya se guarda en los dos lados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.tamanoLetra]);
  const activos = useCursosOrdenados();
  const [todos, setTodos] = usePref<boolean>('menuTodosLosCursos', false, true);
  // A partir de 8 cursos se ocultan los demás; el curso abierto se muestra siempre.
  const visibles = todos || activos.length <= MAX_CURSOS_MENU
    ? activos
    : activos.filter((c, i) => i < MAX_CURSOS_MENU || pathname.startsWith(`/cursos/${c.id}`));
  const ocultos = activos.length - visibles.length;

  const seleccionado = (to: string) => (to === '/' ? pathname === '/' : pathname === to);
  const cerrar = () => setAbierto(false);

  const contenido = (
    <Box sx={{ overflowY: 'auto' }}>
      <Toolbar />
      <List component="nav" aria-label="Menú principal">
        {ITEMS.slice(0, 2).map((it) => (
          <ListItemButton key={it.to} component={RouterLink} to={it.to} selected={seleccionado(it.to)} onClick={cerrar}>
            <ListItemIcon>{it.icon}</ListItemIcon>
            <ListItemText primary={it.label} />
          </ListItemButton>
        ))}
        {activos.length > 0 && (
          <List dense disablePadding subheader={<ListSubheader sx={{ lineHeight: '32px' }}>Cursos</ListSubheader>}>
            {visibles.map((c) => (
              <ListItemButton
                key={c.id}
                component={RouterLink}
                to={`/cursos/${c.id}`}
                selected={pathname.startsWith(`/cursos/${c.id}`)}
                onClick={cerrar}
                sx={{ pl: 3 }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <CourseAvatar course={c} size={26} />
                </ListItemIcon>
                <ListItemText primary={c.nombre} slotProps={{ primary: { noWrap: true } }} />
              </ListItemButton>
            ))}
            {ocultos > 0 && (
              <ListItemButton onClick={() => setTodos(true)} sx={{ pl: 3 }}>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <ExpandMore />
                </ListItemIcon>
                <ListItemText primary={`Mostrar más (${ocultos})`} slotProps={{ primary: { color: 'primary' } }} />
              </ListItemButton>
            )}
            {todos && activos.length > MAX_CURSOS_MENU && (
              <ListItemButton onClick={() => setTodos(false)} sx={{ pl: 3 }}>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <ExpandLess />
                </ListItemIcon>
                <ListItemText primary="Mostrar menos" slotProps={{ primary: { color: 'primary' } }} />
              </ListItemButton>
            )}
          </List>
        )}
        <Divider sx={{ my: 1 }} />
        {ITEMS.slice(2).map((it) => (
          <ListItemButton key={it.to} component={RouterLink} to={it.to} selected={seleccionado(it.to)} onClick={cerrar}>
            <ListItemIcon>{it.icon}</ListItemIcon>
            <ListItemText primary={it.label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ zIndex: (t) => t.zIndex.drawer + 1, borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar>
          {!desktop && (
            <IconButton
              edge="start"
              aria-label="Abrir menú"
              onClick={(e) => {
                // El menú oculta el resto de la página a los lectores de pantalla: el foco no puede quedar en el botón.
                e.currentTarget.blur();
                setAbierto(true);
              }}
              sx={{ mr: 1 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Typography
            component={RouterLink}
            to="/"
            variant="h6"
            sx={{ flexGrow: 1, fontWeight: 700, color: 'primary.main', textDecoration: 'none' }}
          >
            Pasalista
          </Typography>
          <SyncIndicator />
        </Toolbar>
      </AppBar>

      {desktop ? (
        <Drawer variant="permanent" sx={{ width: ANCHO, flexShrink: 0, '& .MuiDrawer-paper': { width: ANCHO, boxSizing: 'border-box' } }}>
          {contenido}
        </Drawer>
      ) : (
        <Drawer variant="temporary" open={abierto} onClose={cerrar} ModalProps={{ keepMounted: true }} sx={{ '& .MuiDrawer-paper': { width: ANCHO } }}>
          {contenido}
        </Drawer>
      )}

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
