import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#1f6f5c' },
    secondary: { main: '#ef6c00' },
    background: { default: '#f6f8f7' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiTextField: { defaultProps: { fullWidth: true } },
    // Los ítems de menú con explicación se parten en varias líneas en vez de cortarse en pantallas angostas.
    MuiMenuItem: { styleOverrides: { root: { whiteSpace: 'normal' } } },
    MuiMenu: { styleOverrides: { paper: { maxWidth: 'calc(100vw - 32px)' } } },
  },
});
