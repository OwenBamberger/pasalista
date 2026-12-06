import { useMemo, useState } from 'react';
import { Box, Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate, useOutletContext } from 'react-router';
import MonthCalendar, { type MarcaDia } from '../../components/MonthCalendar';
import { marcaDeClase, mesDe } from '../../components/marcas';
import ClaseExtraDialog from '../../components/ClaseExtraDialog';
import { useData, useUid } from '../../data/contexts';
import { useClasesDeCurso } from '../../data/useClases';
import { addExtra } from '../../data/writes';
import { enReceso } from '../../domain/schedule';
import { maxDate, minDate, todayISO } from '../../domain/dates';
import { COLOR_ESTADO } from '../../domain/labels';
import { estadisticasCurso } from '../../domain/stats';
import type { ISODate } from '../../domain/types';
import type { CourseOutletContext } from './CourseLayout';

const LEYENDA = [
  { color: COLOR_ESTADO.dada, label: 'Dada' },
  { color: COLOR_ESTADO.pendiente, label: 'Sin registrar' },
  { color: COLOR_ESTADO.docenteAusente, label: 'Docente ausente' },
  { color: COLOR_ESTADO.suspendida, label: 'Paro / feriado' },
];

export default function CourseCalendar() {
  const { course, schedule } = useOutletContext<CourseOutletContext>();
  const clases = useClasesDeCurso(course, schedule);
  const navigate = useNavigate();
  const uid = useUid();
  const { recesos } = useData();
  const hoy = todayISO();
  const [extraEn, setExtraEn] = useState<ISODate | null>(null);
  const [mes, setMes] = useState(mesDe(minDate(maxDate(hoy, course.fechaInicio), course.fechaFin)));

  const marcas = useMemo(() => {
    const m: Record<ISODate, MarcaDia[]> = {};
    for (const c of clases) (m[c.fecha] ??= []).push(marcaDeClase(c, hoy, course.color));
    return m;
  }, [clases, hoy, course.color]);

  const stats = useMemo(() => estadisticasCurso(clases, course.modoConteo, hoy), [clases, course.modoConteo, hoy]);

  const abrir = (fecha: ISODate) => {
    const delDia = clases.filter((c) => c.fecha === fecha);
    const elegida = delDia.find((c) => !c.doc && c.fecha <= hoy) ?? delDia[0];
    if (elegida) navigate(`../asistencia?clase=${encodeURIComponent(elegida.key)}`);
    else if (!enReceso(fecha, recesos)) setExtraEn(fecha);
  };
  const ultimaDuracion = clases.find((c) => c.origen === 'regla')?.duracionMin ?? 60;

  const cifras = [
    { label: 'Previstas en el año', valor: stats.previstas },
    { label: 'Previstas hasta hoy', valor: stats.previstasHastaHoy },
    { label: 'Dadas', valor: stats.reales },
    { label: 'Sin registrar', valor: stats.sinRegistrar },
  ];

  return (
    <Box sx={{ p: { xs: 1.5, sm: 3 }, maxWidth: 960, mx: 'auto' }}>
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {cifras.map((c) => (
          <Grid key={c.label} size={{ xs: 6, sm: 3 }}>
            <Card>
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {c.valor}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {c.label}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Card>
        <CardContent>
          <MonthCalendar
            mes={mes}
            onMes={setMes}
            marcas={marcas}
            hoy={hoy}
            onDia={abrir}
            minMes={mesDe(course.fechaInicio)}
            maxMes={mesDe(course.fechaFin)}
            todosClickables
            sombreado={(f) => enReceso(f, recesos)}
          />
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, mt: 2, justifyContent: 'center' }}>
            {LEYENDA.map((l) => (
              <Stack key={l.label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: l.color }} />
                <Typography variant="caption">{l.label}</Typography>
              </Stack>
            ))}
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 12, height: 12, borderRadius: '50%', border: '2px solid', borderColor: course.color }} />
              <Typography variant="caption">Próxima</Typography>
            </Stack>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
            Tocá un día para ver o corregir su asistencia, o un día sin clase para agregar una clase extra.
          </Typography>
          <Box sx={{ textAlign: 'center', mt: 1 }}>
            <Button startIcon={<AddIcon />} onClick={() => setExtraEn(hoy >= course.fechaInicio && hoy <= course.fechaFin ? hoy : course.fechaInicio)}>
              Agregar clase extra
            </Button>
          </Box>
        </CardContent>
      </Card>
      {extraEn && (
        <ClaseExtraDialog
          course={course}
          titulo="Agregar clase extra"
          descripcion="Cuenta como una clase prevista más, y se pasa lista como cualquier otra."
          inicial={{ fecha: extraEn, horaInicio: '', duracionMin: ultimaDuracion }}
          confirmar="Agregar"
          ocupadas={clases}
          onClose={() => setExtraEn(null)}
          onSave={(d) => {
            const key = addExtra(uid, course.id, d);
            setExtraEn(null);
            navigate(`../asistencia?clase=${encodeURIComponent(key)}`);
          }}
        />
      )}
    </Box>
  );
}
