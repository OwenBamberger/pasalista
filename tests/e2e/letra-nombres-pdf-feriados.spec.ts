import { expect, test, type Page } from '@playwright/test';
import { llenarFecha, llenarHora } from './helpers';

async function fechas(page: Page) {
  return page.evaluate(() => {
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hoy = new Date();
    const mas = (n: number) => iso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n));
    const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    return { hoy: iso(hoy), inicio: mas(-21), fin: mas(60), diaHoy: dias[hoy.getDay()] };
  });
}

async function crearCuentaYCurso(page: Page, sufijo: string) {
  await page.goto('/registro');
  await page.getByLabel('Tu nombre').fill('Marta');
  await page.getByLabel('Email').fill(`docente${Date.now()}${sufijo}@ejemplo.com`);
  await page.getByLabel(/^Contraseña/).fill('secreta123');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('¡Hola, Marta!')).toBeVisible();

  const f = await fechas(page);
  await page.getByRole('link', { name: 'Crear mi primer curso' }).click();
  await page.getByLabel('Nombre del curso').fill('3° B');
  await llenarFecha(page, 'Primer día de clases', f.inicio);
  await llenarFecha(page, 'Último día de clases', f.fin);
  await page.getByRole('combobox', { name: 'Día' }).click();
  await page.getByRole('option', { name: f.diaHoy, exact: true }).click();
  await llenarHora(page, 'Hora', '17:00');
  await page.getByLabel('Duración (minutos)').fill('60');
  await page.getByRole('button', { name: 'Crear curso' }).click();

  await page.getByRole('button', { name: 'Pegar lista' }).click();
  await page.getByRole('textbox', { name: 'Lista de alumnos' }).fill('Pérez, Juan\nLópez, María');
  await page.getByRole('button', { name: 'Agregar 2 alumnos' }).click();
  await expect(page.getByTestId('lista-alumnos').getByRole('listitem')).toHaveCount(2);
  return f;
}

test('letra muy grande, formato de nombres y PDF modificado', async ({ page }) => {
  await crearCuentaYCurso(page, 'b');
  const cursoUrl = page.url().replace(/\/alumnos$/, '');

  // --- Nombre Apellido, sin cambiar el orden (por apellido) ---
  await page.getByRole('button', { name: 'Nombre Apellido' }).click();
  const filas = page.getByTestId('lista-alumnos').getByRole('listitem');
  await expect(filas.nth(0)).toContainText('María López');
  await expect(filas.nth(1)).toContainText('Juan Pérez');

  // --- Letra muy grande: se aplica y se recuerda ---
  await page.goto('/perfil');
  await page.getByRole('button', { name: 'Muy grande' }).click();
  await expect(page.locator('html')).toHaveCSS('font-size', '20px');
  await page.reload();
  await expect(page.locator('html')).toHaveCSS('font-size', '20px');

  // Pasar lista sigue funcionando con la letra grande (y con el nuevo formato).
  await page.goto('/');
  await page.getByTestId('clases-hoy').getByRole('link').first().click();
  await expect(page.getByTestId('resumen-asistencia')).toContainText('2 presentes');
  await page.getByRole('button', { name: /María López/ }).click();
  await expect(page.getByTestId('resumen-asistencia')).toContainText('1 ausente');
  await page.getByRole('button', { name: 'Confirmar asistencia' }).click();
  await expect(page.getByRole('button', { name: 'Registrada' })).toBeDisabled();

  // --- Modificar PDF: sin calendario y sin la columna de porcentaje ---
  await page.goto(`${cursoUrl}/estadisticas`);
  await page.getByRole('button', { name: 'Modificar PDF' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Modificar PDF' });
  await dialogo.getByRole('switch', { name: 'Calendario' }).uncheck();
  await dialogo.getByRole('button', { name: 'Líneas de Alumnos' }).click();
  await dialogo.getByRole('checkbox', { name: '% asistencia' }).uncheck();
  const descarga = page.waitForEvent('download');
  await dialogo.getByRole('button', { name: 'Descargar PDF' }).click();
  expect((await descarga).suggestedFilename()).toMatch(/^Estadisticas_3_B_\d{4}_.*\.pdf$/);
  await expect(page.getByRole('button', { name: 'Modificar PDF (2)' })).toBeVisible();

  // Queda guardado en el curso.
  await page.reload();
  await page.getByRole('button', { name: 'Modificar PDF (2)' }).click();
  await expect(page.getByRole('dialog').getByRole('switch', { name: 'Calendario' })).not.toBeChecked();
  await page.getByRole('dialog').getByRole('button', { name: 'Restablecer todo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('button', { name: 'Modificar PDF', exact: true })).toBeVisible();
});

test('aviso de feriado: suspender todas las clases de hoy', async ({ page }) => {
  // Jueves 9 de julio de 2026, Día de la Independencia.
  await page.clock.setFixedTime(new Date('2026-07-09T10:00:00-03:00'));
  await crearCuentaYCurso(page, 'f');

  await page.goto('/');
  const aviso = page.getByTestId('aviso-feriado');
  await expect(aviso).toContainText('Hoy es feriado: Día de la Independencia.');
  await expect(aviso).toContainText('¿Suspender todas las clases de hoy?');
  await aviso.getByRole('button', { name: 'Suspender' }).click();
  await expect(aviso).toBeHidden();
  await expect(page.getByTestId('clases-hoy')).toContainText('Feriado');
});

test('aviso de feriado: omitir', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-07-09T10:00:00-03:00'));
  await crearCuentaYCurso(page, 'o');
  await page.goto('/');
  await page.getByTestId('aviso-feriado').getByRole('button', { name: 'Omitir' }).click();
  await expect(page.getByTestId('aviso-feriado')).toBeHidden();
  await page.reload();
  await expect(page.getByTestId('clases-hoy')).toContainText('Pendiente');
  await expect(page.getByTestId('aviso-feriado')).toBeHidden();
});
