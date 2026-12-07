import { endOfMonth, format, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { addDaysISO, formatFecha, isoWeekday, parseDate, toISODate } from '../domain/dates';
import { COLOR_ESTADO } from '../domain/labels';
import { moverMes, mesDe, marcaDeClase } from '../components/marcas';
import type { ISODate } from '../domain/types';
import { opcionesPorDefecto, type OpcionesPdf } from '../domain/pdfOptions';
import {
  causaTexto,
  columnasAlumnos,
  descargar,
  fechaConDia,
  fechasInasistencia,
  generadoEl,
  motivoTexto,
  nombreArchivo,
  resumenConClaves,
  subtitulo,
  type ReporteCurso,
} from './report';

const VERDE: [number, number, number] = [31, 111, 92];

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Genera y descarga el PDF de estadísticas. jsPDF se carga sólo al usarlo. */
export async function descargarPdf(r: ReporteCurso, opciones: OpcionesPdf = opcionesPorDefecto()) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const ancho = pdf.internal.pageSize.getWidth();
  const margen = 14;
  type ConFinal = { lastAutoTable?: { finalY: number } };
  let hayTablas = false;
  const finalY = () => (hayTablas ? ((pdf as unknown as ConFinal).lastAutoTable?.finalY ?? 30) + 8 : 38);

  // --- Encabezado ---
  pdf.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...VERDE);
  pdf.text(`Estadísticas — ${r.course.nombre}`, margen, 20);
  pdf.setFont('helvetica', 'normal').setFontSize(10).setTextColor(80);
  pdf.text(subtitulo(r), margen, 27);
  pdf.text(`Del ${formatFecha(r.desde)} al ${formatFecha(r.hasta)}`, margen, 32);

  const estilo = {
    theme: 'grid' as const,
    styles: { fontSize: 9, cellPadding: 1.6 },
    headStyles: { fillColor: VERDE, textColor: 255 },
    margin: { left: margen, right: margen },
  };
  const tabla = (o: Parameters<typeof autoTable>[1]) => {
    autoTable(pdf, { ...estilo, startY: finalY(), ...o });
    hayTablas = true;
  };

  // --- Resumen ---
  const resumen = resumenConClaves(r).filter((x) => !opciones.resumen.ocultas.includes(x.clave));
  if (opciones.resumen.mostrar && resumen.length) {
    tabla({ head: [['Resumen del curso', 'Clases']], body: resumen.map((x) => x.fila), columnStyles: { 1: { halign: 'center', cellWidth: 30 } }, tableWidth: 130 });
  }

  // --- Docente y suspensiones ---
  const docente = r.stats.docenteAusente.fechas.filter((f) => !opciones.docente.ocultas.includes(f.detalle));
  if (opciones.docente.mostrar && docente.length) {
    const porCausa = new Map<string, number>();
    for (const f of docente) porCausa.set(f.detalle, (porCausa.get(f.detalle) ?? 0) + f.unidades);
    const total = docente.reduce((t, f) => t + f.unidades, 0);
    tabla({
      head: [['Inasistencias del docente', 'Causa', 'Clases']],
      body: docente.map((f) => [fechaConDia(f.fecha), causaTexto(f.detalle), String(f.unidades)]),
      ...(opciones.docente.ocultas.includes('totales')
        ? {}
        : {
            foot: [[`Total: ${total}`, [...porCausa].map(([c, n]) => `${causaTexto(c as never)}: ${n}`).join(' · '), '']],
            footStyles: { fillColor: [235, 240, 238] as [number, number, number], textColor: 40, fontStyle: 'normal' as const },
          }),
      columnStyles: { 2: { halign: 'center', cellWidth: 18 } },
    });
  }
  const suspendidas = r.stats.suspendidas.fechas.filter((f) => !opciones.suspendidas.ocultas.includes(f.detalle));
  if (opciones.suspendidas.mostrar && suspendidas.length) {
    tabla({
      head: [['Clases suspendidas', 'Motivo', 'Clases']],
      body: suspendidas.map((f) => [fechaConDia(f.fecha), motivoTexto(f.detalle), String(f.unidades)]),
      columnStyles: { 2: { halign: 'center', cellWidth: 18 } },
    });
  }

  // --- Alumnos ---
  const columnas = columnasAlumnos(r);
  const visibles = columnas.filter((c) => !c.clave || !opciones.alumnos.ocultas.includes(c.clave));
  if (opciones.alumnos.mostrar && r.filas.length) {
    tabla({
      head: [visibles.map((c) => c.titulo)],
      body: r.filas.map((f, i) => visibles.map((c) => c.valor(f, i))),
      styles: { fontSize: visibles.length > 9 ? 7 : 8, cellPadding: 1.4, halign: 'center' },
      columnStyles: { 1: { halign: 'left' } },
    });
  }

  if (opciones.fechasInasistencia.mostrar && r.filas.some((f) => f.fechasInasistencia.length)) {
    const nombre = columnas[1];
    tabla({
      head: [['Alumno', 'Fechas de inasistencia']],
      body: r.filas.map((f, i) => ({ f, i })).filter(({ f }) => f.fechasInasistencia.length).map(({ f, i }) => [nombre.valor(f, i), fechasInasistencia(f)]),
      columnStyles: { 0: { cellWidth: 55 } },
    });
  }

  // --- Calendario coloreado ---
  if (opciones.calendario.mostrar) {
    if (hayTablas) pdf.addPage();
    const y = hayTablas ? 18 : 44;
    pdf.setFont('helvetica', 'bold').setFontSize(14).setTextColor(...VERDE);
    pdf.text(`Calendario — ${r.course.nombre}`, margen, y);
    dibujarCalendario(pdf, r, margen, y + 8, ancho - margen * 2, opciones.calendario.leyenda);
  }

  // --- Pie de página ---
  const paginas = pdf.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    pdf.setPage(p);
    pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor(130);
    pdf.text(`${generadoEl()} · Página ${p} de ${paginas}`, margen, pdf.internal.pageSize.getHeight() - 8);
  }

  descargar(pdf.output('blob'), nombreArchivo(r, 'pdf'));
}

type Pdf = InstanceType<typeof import('jspdf').jsPDF>;

function dibujarCalendario(pdf: Pdf, r: ReporteCurso, x0: number, y0: number, anchoTotal: number, conLeyenda: boolean) {
  const hoy = toISODate(new Date());
  const marcas = new Map<ISODate, string>();
  for (const c of r.clases) {
    if (c.doc?.estado === 'movida' || marcas.has(c.fecha)) continue;
    const m = marcaDeClase(c, hoy, r.course.color);
    marcas.set(c.fecha, m.relleno ? m.color : 'futura');
  }

  const columnas = 3;
  const sep = 6;
  const anchoMes = (anchoTotal - sep * (columnas - 1)) / columnas;
  const celda = anchoMes / 7;
  const altoMes = celda * 0.8 * 7 + 10;
  const meses: string[] = [];
  for (let m = mesDe(r.desde); m <= mesDe(r.hasta) && meses.length < 12; m = moverMes(m, 1)) meses.push(m);

  meses.forEach((mes, i) => {
    const x = x0 + (i % columnas) * (anchoMes + sep);
    const y = y0 + Math.floor(i / columnas) * (altoMes + 4);
    const primero = toISODate(startOfMonth(parseDate(`${mes}-01`)));
    const ultimo = toISODate(endOfMonth(parseDate(primero)));
    pdf.setFont('helvetica', 'bold').setFontSize(9).setTextColor(40);
    const titulo = format(parseDate(primero), 'MMMM yyyy', { locale: es });
    pdf.text(titulo.charAt(0).toUpperCase() + titulo.slice(1), x + anchoMes / 2, y + 3, { align: 'center' });
    pdf.setFont('helvetica', 'normal').setFontSize(6.5).setTextColor(120);
    ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach((d, j) => pdf.text(d, x + celda * j + celda / 2, y + 8, { align: 'center' }));

    let fila = 0;
    for (let f = primero; f <= ultimo; f = addDaysISO(f, 1)) {
      const col = isoWeekday(f) - 1;
      if (col === 0 && f !== primero) fila++;
      const cx = x + celda * col;
      const cy = y + 10 + fila * celda * 0.8;
      const alto = celda * 0.8 - 0.6;
      const marca = marcas.get(f);
      if (r.enReceso(f)) {
        pdf.setFillColor(...rgb(COLOR_ESTADO.receso));
        pdf.rect(cx + 0.3, cy, celda - 0.6, alto, 'F');
      }
      if (marca && marca !== 'futura') {
        pdf.setFillColor(...rgb(marca));
        pdf.roundedRect(cx + 0.5, cy + 0.2, celda - 1, alto - 0.4, 1, 1, 'F');
        pdf.setTextColor(255);
      } else if (marca === 'futura') {
        pdf.setDrawColor(...rgb(r.course.color));
        pdf.roundedRect(cx + 0.5, cy + 0.2, celda - 1, alto - 0.4, 1, 1, 'S');
        pdf.setTextColor(40);
      } else {
        pdf.setTextColor(r.enReceso(f) ? 60 : 150);
      }
      pdf.setFontSize(7);
      pdf.text(String(Number(f.slice(8))), cx + celda / 2, cy + alto / 2 + 1, { align: 'center' });
    }
  });

  if (!conLeyenda) return;
  // Leyenda (salta de renglón si no entra)
  const filas = Math.ceil(meses.length / columnas);
  let ly = y0 + filas * (altoMes + 4) + 4;
  const items: [string, string, boolean][] = [
    [COLOR_ESTADO.dada, 'Clase dada', true],
    [COLOR_ESTADO.pendiente, 'Sin registrar', true],
    [COLOR_ESTADO.docenteAusente, 'Docente ausente', true],
    [COLOR_ESTADO.suspendida, 'Paro / feriado', true],
    [r.course.color, 'Próxima', false],
    [COLOR_ESTADO.receso, 'Vacaciones', true],
  ];
  let lx = x0;
  pdf.setFontSize(8).setTextColor(60);
  for (const [color, texto, relleno] of items) {
    const anchoItem = pdf.getTextWidth(texto) + 14;
    if (lx + anchoItem - 8 > x0 + anchoTotal) {
      lx = x0;
      ly += 7;
    }
    if (relleno) {
      pdf.setFillColor(...rgb(color));
      pdf.roundedRect(lx, ly - 3, 4, 4, 1, 1, 'F');
    } else {
      pdf.setDrawColor(...rgb(color));
      pdf.roundedRect(lx, ly - 3, 4, 4, 1, 1, 'S');
    }
    pdf.text(texto, lx + 6, ly);
    lx += anchoItem;
  }
}
