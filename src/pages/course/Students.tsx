import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PersonAddOutlined from '@mui/icons-material/PersonAddOutlined';
import ContentPasteOutlined from '@mui/icons-material/ContentPasteOutlined';
import DragIndicator from '@mui/icons-material/DragIndicator';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { useOutletContext } from 'react-router';
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useUid } from '../../data/contexts';
import { useStudents } from '../../data/useStudents';
import { addStudents, deleteStudent, saveStudentOrder, updateCourse, updateStudent } from '../../data/writes';
import { formatFecha } from '../../domain/dates';
import { capitalizarNombre, nombreCompleto, ordenarAlumnos } from '../../domain/students';
import type { FormatoNombre, OrdenAlumnos, Student } from '../../domain/types';
import type { CourseOutletContext } from './CourseLayout';
import { PasteListDialog, StudentDialog, type DatosAlumno } from './StudentDialogs';

export default function Students() {
  const uid = useUid();
  const { course } = useOutletContext<CourseOutletContext>();
  const { students, loaded } = useStudents(course.id, course.ordenAlumnos);
  const [dialogo, setDialogo] = useState<{ tipo: 'nuevo' } | { tipo: 'editar'; alumno: Student } | { tipo: 'pegar' } | null>(null);
  const manual = course.ordenAlumnos === 'manual';

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const siguientePosicion = () => students.reduce((m, s) => Math.max(m, s.posicion), -1) + 1;

  function cambiarOrden(orden: OrdenAlumnos) {
    if (orden === 'manual') {
      // El orden manual arranca desde el orden alfabético actual.
      saveStudentOrder(uid, course.id, ordenarAlumnos(students, 'alfabetico').map((s) => s.id));
    }
    updateCourse(uid, course.id, { ordenAlumnos: orden });
  }

  function alSoltar(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = students.map((s) => s.id);
    const nuevo = arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)));
    saveStudentOrder(uid, course.id, nuevo);
  }

  function guardarNuevo(d: DatosAlumno) {
    addStudents(uid, course.id, [{ ...d, apellido: capitalizarNombre(d.apellido), nombre: capitalizarNombre(d.nombre), posicion: siguientePosicion() }]);
    setDialogo(null);
  }

  function agregarLista(lista: { apellido: string; nombre: string }[], fechaAlta: string | null) {
    const base = siguientePosicion();
    addStudents(
      uid,
      course.id,
      lista.map((a, i) => ({ ...a, posicion: base + i, fechaAlta, fechaBaja: null })),
    );
    setDialogo(null);
  }

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, maxWidth: 960, mx: 'auto' }}>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 2, alignItems: 'center' }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          {loaded ? `${students.length} alumno${students.length === 1 ? '' : 's'}` : 'Alumnos'}
        </Typography>
        <Button variant="outlined" startIcon={<ContentPasteOutlined />} onClick={() => setDialogo({ tipo: 'pegar' })}>
          Pegar lista
        </Button>
        <Button variant="contained" startIcon={<PersonAddOutlined />} onClick={() => setDialogo({ tipo: 'nuevo' })}>
          Agregar alumno
        </Button>
      </Stack>

      {students.length > 0 && (
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ columnGap: 3, rowGap: 1, mb: 1.5, alignItems: { xs: 'flex-start', sm: 'center' }, flexWrap: 'wrap' }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="body2" color="text.secondary">
              Mostrar como:
            </Typography>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={course.formatoNombre ?? 'apellidoNombre'}
              onChange={(_, v: FormatoNombre | null) => v && updateCourse(uid, course.id, { formatoNombre: v })}
              aria-label="Mostrar como"
            >
              <ToggleButton value="apellidoNombre">Apellido, Nombre</ToggleButton>
              <ToggleButton value="nombreApellido">Nombre Apellido</ToggleButton>
            </ToggleButtonGroup>
          </Stack>
          {students.length > 1 && (
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" color="text.secondary">
                Orden:
              </Typography>
              <ToggleButtonGroup size="small" exclusive value={course.ordenAlumnos} onChange={(_, v: OrdenAlumnos | null) => v && cambiarOrden(v)}>
                <ToggleButton value="alfabetico">Alfabético</ToggleButton>
                <ToggleButton value="manual">Manual</ToggleButton>
              </ToggleButtonGroup>
              {manual && (
                <Typography variant="caption" color="text.secondary">
                  Arrastrá desde el ícono ⋮⋮ para reordenar.
                </Typography>
              )}
            </Stack>
          )}
        </Stack>
      )}

      {loaded && students.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">
            Todavía no hay alumnos. Agregalos de a uno o pegá la lista completa (en Google Classroom, copiala desde la pestaña Personas).
          </Typography>
        </Card>
      ) : (
        <Card>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={alSoltar}>
            <SortableContext items={students.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              <List disablePadding data-testid="lista-alumnos">
                {students.map((s, i) => (
                  <FilaAlumno key={s.id} alumno={s} numero={i + 1} arrastrable={manual} formato={course.formatoNombre} onEditar={() => setDialogo({ tipo: 'editar', alumno: s })} />
                ))}
              </List>
            </SortableContext>
          </DndContext>
        </Card>
      )}

      {dialogo?.tipo === 'nuevo' && <StudentDialog open inicial={null} onClose={() => setDialogo(null)} onSave={guardarNuevo} />}
      {dialogo?.tipo === 'editar' && (
        <StudentDialog
          open
          inicial={dialogo.alumno}
          onClose={() => setDialogo(null)}
          onSave={(d) => {
            updateStudent(uid, course.id, dialogo.alumno.id, d);
            setDialogo(null);
          }}
          onDelete={() => {
            deleteStudent(uid, course.id, dialogo.alumno.id);
            setDialogo(null);
          }}
        />
      )}
      {dialogo?.tipo === 'pegar' && <PasteListDialog open existentes={students} onClose={() => setDialogo(null)} onAdd={agregarLista} />}
    </Box>
  );
}

function FilaAlumno({
  alumno,
  numero,
  arrastrable,
  formato,
  onEditar,
}: {
  alumno: Student;
  numero: number;
  arrastrable: boolean;
  formato?: FormatoNombre;
  onEditar: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: alumno.id,
    disabled: !arrastrable,
  });
  return (
    <ListItem
      ref={setNodeRef}
      divider
      style={{ transform: CSS.Transform.toString(transform), transition }}
      sx={{ bgcolor: isDragging ? 'action.selected' : 'background.paper', position: 'relative', zIndex: isDragging ? 1 : 0 }}
      secondaryAction={
        <IconButton edge="end" aria-label={`Editar ${nombreCompleto(alumno, formato)}`} onClick={onEditar}>
          <EditOutlined />
        </IconButton>
      }
    >
      {arrastrable && (
        <IconButton
          ref={setActivatorNodeRef}
          size="small"
          aria-label={`Mover ${nombreCompleto(alumno, formato)}`}
          sx={{ mr: 1, cursor: 'grab', touchAction: 'none' }}
          {...attributes}
          {...listeners}
        >
          <DragIndicator />
        </IconButton>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ width: 28, flexShrink: 0 }}>
        {numero}
      </Typography>
      <ListItemText primary={nombreCompleto(alumno, formato)} />
      <Stack direction="row" spacing={0.5} sx={{ mr: 1 }}>
        {alumno.fechaAlta && <Chip size="small" variant="outlined" label={`Desde ${formatFecha(alumno.fechaAlta, 'dd/MM')}`} />}
        {alumno.fechaBaja && <Chip size="small" color="default" label={`Baja ${formatFecha(alumno.fechaBaja, 'dd/MM')}`} />}
      </Stack>
    </ListItem>
  );
}
