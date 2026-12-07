import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputBase,
  ListItemIcon,
  Menu,
  MenuItem,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import DeslizableHorizontal from '../../components/DeslizableHorizontal';
import AddIcon from '@mui/icons-material/Add';
import MoreVert from '@mui/icons-material/MoreVert';
import EditOutlined from '@mui/icons-material/EditOutlined';
import ArrowBack from '@mui/icons-material/ArrowBack';
import ArrowForward from '@mui/icons-material/ArrowForward';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import BookmarkAddOutlined from '@mui/icons-material/BookmarkAddOutlined';
import { useOutletContext } from 'react-router';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useUid } from '../../data/contexts';
import { useStudents } from '../../data/useStudents';
import { saveColumnas, saveNota, saveProfile } from '../../data/writes';
import {
  columnasDelCurso,
  formatNota,
  hayPromedio,
  moverColumna,
  nuevaColumna,
  parsearNota,
  promedioNotas,
  type ColumnaNota,
  type ValorNota,
} from '../../domain/grades';
import { nombreCompleto } from '../../domain/students';
import type { CourseOutletContext } from './CourseLayout';

export default function Grades() {
  const uid = useUid();
  const { course } = useOutletContext<CourseOutletContext>();
  const { students, loaded } = useStudents(course.id, course.ordenAlumnos);
  const columnas = columnasDelCurso(course);
  const conPromedio = hayPromedio(columnas);
  const [menu, setMenu] = useState<{ el: HTMLElement; col: ColumnaNota } | null>(null);
  const [editando, setEditando] = useState<ColumnaNota | null>(null);
  const [borrando, setBorrando] = useState<ColumnaNota | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const guardarColumnas = (cols: ColumnaNota[]) => saveColumnas(uid, course.id, cols);

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, maxWidth: 1200, mx: 'auto' }}>
      <Stack direction="row" sx={{ alignItems: 'center', mb: 2, gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          Notas
        </Typography>
        <Tooltip title="Los cursos nuevos van a empezar con estas mismas columnas">
          <Button
            startIcon={<BookmarkAddOutlined />}
            onClick={() => {
              saveProfile(uid, { plantillaNotas: columnas });
              setAviso('Listo: los cursos nuevos van a usar estas columnas.');
            }}
          >
            Usar como plantilla
          </Button>
        </Tooltip>
        <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setEditando(nuevaColumna(columnas))}>
          Agregar columna
        </Button>
      </Stack>

      {loaded && students.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">Agregá alumnos al curso para cargar sus notas.</Typography>
        </Card>
      ) : (
        <Card>
          <DeslizableHorizontal ocultarBarra={false} contenedorSx={{ maxHeight: 'calc(100dvh - 260px)', overflowY: 'auto' }}>
            <Table stickyHeader size="small" data-testid="planilla-notas">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ position: 'sticky', left: 0, zIndex: 3, bgcolor: 'background.paper', minWidth: 150 }}>Alumno</TableCell>
                  {columnas.map((c) => (
                    <TableCell key={c.id} align="center" sx={{ minWidth: 104, maxWidth: 140, lineHeight: 1.2, px: 0.5 }}>
                      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'center' }}>
                        <span>{c.nombre}</span>
                        <IconButton size="small" aria-label={`Opciones de ${c.nombre}`} onClick={(e) => setMenu({ el: e.currentTarget, col: c })}>
                          <MoreVert fontSize="small" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  ))}
                  {conPromedio && (
                    <TableCell align="center" sx={{ fontWeight: 700, minWidth: 80 }}>
                      Promedio
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {students.map((s) => {
                  const promedio = promedioNotas(s.notas, columnas);
                  const baja = !!s.fechaBaja;
                  return (
                    <TableRow key={s.id} hover sx={{ opacity: baja ? 0.6 : 1 }}>
                      <TableCell sx={{ position: 'sticky', left: 0, zIndex: 1, bgcolor: 'background.paper', whiteSpace: 'nowrap' }}>
                        {nombreCompleto(s, course.formatoNombre)}
                        {baja && (
                          <Typography component="span" variant="caption" color="text.secondary">
                            {' '}
                            (baja)
                          </Typography>
                        )}
                      </TableCell>
                      {columnas.map((c) => (
                        <TableCell key={c.id} align="center" sx={{ p: 0.5 }}>
                          <CeldaNota
                            columna={c}
                            valor={s.notas?.[c.id] ?? null}
                            etiqueta={`${c.nombre} de ${nombreCompleto(s, course.formatoNombre)}`}
                            onGuardar={(v) => saveNota(uid, course.id, s.id, c.id, v)}
                          />
                        </TableCell>
                      ))}
                      {conPromedio && (
                        <TableCell align="center" sx={{ fontWeight: 700 }} data-testid={`promedio-${s.id}`}>
                          {promedio === null ? '—' : formatNota(Math.round(promedio * 100) / 100)}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DeslizableHorizontal>
        </Card>
      )}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
        Las pre-notas aceptan cualquier texto (por ejemplo TAD, TMD, A o D). Las notas numéricas aceptan decimales con coma.
        {conPromedio && ' El promedio usa las columnas numéricas marcadas para promediar.'}
      </Typography>

      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem
          onClick={() => {
            setEditando(menu!.col);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <EditOutlined fontSize="small" />
          </ListItemIcon>
          Editar columna
        </MenuItem>
        <MenuItem
          disabled={columnas[0]?.id === menu?.col.id}
          onClick={() => {
            guardarColumnas(moverColumna(columnas, menu!.col.id, -1));
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ArrowBack fontSize="small" />
          </ListItemIcon>
          Mover a la izquierda
        </MenuItem>
        <MenuItem
          disabled={columnas[columnas.length - 1]?.id === menu?.col.id}
          onClick={() => {
            guardarColumnas(moverColumna(columnas, menu!.col.id, 1));
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ArrowForward fontSize="small" />
          </ListItemIcon>
          Mover a la derecha
        </MenuItem>
        <MenuItem
          sx={{ color: 'error.main' }}
          onClick={() => {
            setBorrando(menu!.col);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <DeleteOutlined fontSize="small" color="error" />
          </ListItemIcon>
          Eliminar columna
        </MenuItem>
      </Menu>

      {editando && (
        <ColumnaDialog
          inicial={editando}
          nueva={!columnas.some((c) => c.id === editando.id)}
          onClose={() => setEditando(null)}
          onSave={(col) => {
            const existe = columnas.some((c) => c.id === col.id);
            guardarColumnas(existe ? columnas.map((c) => (c.id === col.id ? col : c)) : [...columnas, col]);
            setEditando(null);
          }}
        />
      )}
      <ConfirmDialog
        open={!!borrando}
        titulo={`¿Eliminar la columna "${borrando?.nombre}"?`}
        confirmar="Eliminar"
        peligro
        onClose={() => setBorrando(null)}
        onConfirm={() => borrando && guardarColumnas(columnas.filter((c) => c.id !== borrando.id))}
      >
        Deja de mostrarse en la planilla y en las estadísticas.
      </ConfirmDialog>
      <Snackbar open={!!aviso} autoHideDuration={4000} onClose={() => setAviso(null)} message={aviso} />
    </Box>
  );
}

function CeldaNota({
  columna,
  valor,
  etiqueta,
  onGuardar,
}: {
  columna: ColumnaNota;
  valor: ValorNota | null;
  etiqueta: string;
  onGuardar: (v: ValorNota | null) => void;
}) {
  const [texto, setTexto] = useState<string | null>(null);
  const mostrado = texto ?? formatNota(valor);
  const resultado = texto === null ? null : parsearNota(texto, columna.tipo);
  const error = resultado && !resultado.ok ? resultado.error : null;

  function confirmar() {
    if (texto === null) return;
    const r = parsearNota(texto, columna.tipo);
    if (!r.ok) return; // queda marcado en rojo hasta corregirlo
    if (r.valor !== valor) onGuardar(r.valor);
    setTexto(null);
  }

  return (
    <Tooltip title={error ?? ''} open={!!error} arrow>
      <InputBase
        value={mostrado}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') setTexto(null);
        }}
        inputProps={{
          'aria-label': etiqueta,
          inputMode: columna.tipo === 'numerica' ? 'decimal' : 'text',
          style: { textAlign: 'center' },
          maxLength: 20,
        }}
        sx={{
          width: '100%',
          minWidth: 64,
          px: 1,
          py: 0.25,
          borderRadius: 1,
          border: '1px solid',
          borderColor: error ? 'error.main' : 'transparent',
          bgcolor: error ? 'rgba(198,40,40,0.06)' : 'action.hover',
          '&.Mui-focused': { borderColor: error ? 'error.main' : 'primary.main', bgcolor: 'background.paper' },
        }}
      />
    </Tooltip>
  );
}

function ColumnaDialog({
  inicial,
  nueva,
  onClose,
  onSave,
}: {
  inicial: ColumnaNota;
  nueva: boolean;
  onClose: () => void;
  onSave: (c: ColumnaNota) => void;
}) {
  const [c, setC] = useState(inicial);
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{nueva ? 'Agregar columna' : 'Editar columna'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Nombre" value={c.nombre} onChange={(e) => setC({ ...c, nombre: e.target.value })} autoFocus required />
          <TextField
            select
            label="Tipo"
            value={c.tipo}
            onChange={(e) => {
              const tipo = e.target.value as ColumnaNota['tipo'];
              setC({ ...c, tipo, cuentaPromedio: tipo === 'numerica' ? c.cuentaPromedio : false });
            }}
            helperText={c.tipo === 'texto' ? 'Texto libre: cada curso puede usar su propia escala.' : 'Números, con decimales.'}
          >
            <MenuItem value="numerica">Numérica</MenuItem>
            <MenuItem value="texto">Texto (pre-nota, conceptual)</MenuItem>
          </TextField>
          <TextField
            select
            label="Cuatrimestre"
            value={c.cuatrimestre ?? ''}
            onChange={(e) => setC({ ...c, cuatrimestre: e.target.value === '' ? null : (Number(e.target.value) as 1 | 2) })}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">Ninguno</MenuItem>
            <MenuItem value={1}>1.er cuatrimestre</MenuItem>
            <MenuItem value={2}>2.º cuatrimestre</MenuItem>
          </TextField>
          {c.tipo === 'numerica' && (
            <FormControlLabel
              control={<Checkbox checked={c.cuentaPromedio} onChange={(e) => setC({ ...c, cuentaPromedio: e.target.checked })} />}
              label="Cuenta para el promedio"
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!c.nombre.trim()} onClick={() => onSave({ ...c, nombre: c.nombre.trim() })}>
          Guardar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
