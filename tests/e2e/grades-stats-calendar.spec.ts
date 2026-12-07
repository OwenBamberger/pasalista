import { expect, test, type Page } from '@playwright/test';
import { llenarFecha, llenarHora } from './helpers';

/** Fechas calculadas en el navegador, con su zona horaria. */
async function fechas(page: Page) {
  return page.evaluate(() => {
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hoy = new Date();
    const mas = (n: number) => iso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n));
    const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    return { hoy: iso(hoy), haceUnaSemana: mas(-7), manana: mas(1), inicio: mas(-21), fin: mas(60), diaHoy: dias[hoy.getDay()] };
  });
}

async function crearCuentaYCurso(page: Page) {
  await page.goto('/registro');
  await page.getByLabel('Tu nombre').fill('Marta');
  await page.getByLabel('Email').fill(`docente${Date.now()}n@ejemplo.com`);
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
  await page.getByLabel('Duración (minutos)').fill('120');
  await page.getByRole('button', { name: 'Crear curso' }).click();

  await page.getByRole('button', { name: 'Pegar lista' }).click();
  await page.getByRole('textbox', { name: 'Lista de alumnos' }).fill('Pérez, Juan\nLópez, María');
  await page.getByRole('button', { name: 'Agregar 2 alumnos' }).click();
  await expect(page.getByTestId('lista-alumnos').getByRole('listitem')).toHaveCount(2);
  return f;
}

test('notas, estadísticas, receso, clases movidas y extra, duplicar curso', async ({ page }) => {
  const f = await crearCuentaYCurso(page);
  const olvidadas = page.getByTestId('clases-olvidadas').getByRole('link');

  // --- Pasar lista hoy: María falta (la clase vale 2) ---
  await page.goto('/');
  await page.getByTestId('clases-hoy').getByRole('link').first().click();
  await page.getByRole('button', { name: /López, María/ }).click();
  await page.getByRole('button', { name: 'Confirmar asistencia' }).click();
  await expect(page.getByRole('button', { name: 'Registrada' })).toBeDisabled();

  // --- Notas: escala libre en pre-notas, numéricas con promedio ---
  await page.getByRole('tab', { name: 'Notas' }).click();
  const planilla = page.getByTestId('planilla-notas');
  await planilla.getByRole('textbox', { name: 'Pre-nota 1.er cuatrimestre de López, María', exact: true }).fill('TAD');
  await planilla.getByRole('textbox', { name: 'Nota 1.er cuatrimestre de López, María', exact: true }).fill('7');
  const nota2 = planilla.getByRole('textbox', { name: 'Nota 2.º cuatrimestre de López, María', exact: true });
  await nota2.fill('8,5');
  await nota2.press('Enter');
  await expect(planilla.getByRole('row', { name: /López, María/ })).toContainText('7,75');
  // Un valor fuera de rango no se guarda.
  const notaJuan = planilla.getByRole('textbox', { name: 'Nota 1.er cuatrimestre de Pérez, Juan', exact: true });
  await notaJuan.fill('150');
  await notaJuan.press('Enter');
  await expect(page.getByRole('tooltip')).toBeVisible();
  await notaJuan.press('Escape');
  await page.reload();
  await expect(planilla.getByRole('textbox', { name: 'Pre-nota 1.er cuatrimestre de López, María', exact: true })).toHaveValue('TAD');
  await expect(planilla.getByRole('textbox', { name: 'Nota 1.er cuatrimestre de Pérez, Juan', exact: true })).toHaveValue('');

  // --- Estadísticas del curso ---
  await page.getByRole('link', { name: 'Estadísticas' }).click();
  await expect(page.getByTestId('cifras-curso')).toContainText('2Clases dadas');
  await expect(page.getByTestId('cifras-curso')).toContainText('6Sin registrar');
  await page.getByRole('tab', { name: 'Por alumno' }).click();
  const filaMaria = page.getByTestId('planilla-alumnos').getByRole('row', { name: /López, María/ });
  await expect(filaMaria).toContainText('0 %');
  await expect(filaMaria).toContainText('TAD');
  await expect(page.getByTestId('planilla-alumnos').getByRole('row', { name: /Pérez, Juan/ })).toContainText('100 %');
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar PDF' }).click();
  expect((await descarga).suggestedFilename()).toMatch(/^Estadisticas_3_B_\d{4}_Todo_el_ano\.pdf$/);

  // --- Receso invernal en el calendario general: la clase de hace una semana deja de contar ---
  await page.goto('/');
  await expect(olvidadas).toHaveCount(3);
  await page.goto('/calendario');
  await page.getByRole('button', { name: 'Marcar vacaciones' }).click();
  await llenarFecha(page, 'Desde', f.haceUnaSemana);
  await llenarFecha(page, 'Hasta', f.haceUnaSemana);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByTestId('lista-recesos')).toContainText('Vacaciones');
  await page.goto('/');
  await expect(olvidadas).toHaveCount(2);

  // --- Mover una clase olvidada a mañana, y deshacerlo ---
  await olvidadas.first().click();
  await page.getByRole('button', { name: 'Más opciones de la clase' }).click();
  await page.getByRole('menuitem', { name: /Mover a otro día/ }).click();
  await llenarFecha(page, 'Fecha', f.manana);
  await page.getByRole('button', { name: 'Mover', exact: true }).click();
  await expect(page.getByText(/Esta clase reemplaza a la del/)).toBeVisible();
  await page.goto('/');
  await expect(olvidadas).toHaveCount(1);
  await page.goto('/cursos');
  await page.getByRole('link', { name: /3° B/ }).first().click();
  await page.getByRole('tab', { name: 'Asistencia' }).click();
  await page.goto(page.url().replace(/asistencia.*/, `asistencia?fecha=${f.manana}`));
  await page.getByRole('button', { name: 'Más opciones de la clase' }).click();
  await page.getByRole('menuitem', { name: 'Deshacer el cambio de día' }).click();
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
  await expect(page.getByText('Sin registrar', { exact: true })).toBeVisible();
  await expect(page.getByText('Movida', { exact: true })).toHaveCount(0);
  await page.goto('/');
  await expect(olvidadas).toHaveCount(2);

  // --- Clase extra desde el calendario del curso ---
  await page.goto('/cursos');
  await page.getByRole('link', { name: /3° B/ }).first().click();
  await page.getByRole('tab', { name: 'Calendario' }).click();
  await page.getByRole('button', { name: 'Agregar clase extra' }).click();
  await llenarFecha(page, 'Fecha', f.hoy);
  await llenarHora(page, 'Hora', '09:00');
  await page.getByLabel('Duración (min)').fill('60');
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await expect(page.getByText('Clase extra', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar asistencia' }).click();
  await expect(page.getByRole('button', { name: 'Registrada' })).toBeDisabled();

  // --- Duplicar para otro año ---
  await page.getByRole('tab', { name: 'Configuración' }).click();
  await page.getByRole('button', { name: 'Duplicar curso' }).click();
  await page.getByLabel('Nombre del curso nuevo').fill('3° B siguiente');
  await expect(page.getByText('Copiar la lista de alumnos (2)')).toBeVisible();
  await page.getByRole('button', { name: 'Crear curso' }).click();
  await expect(page.getByRole('heading', { name: '3° B siguiente' })).toBeVisible();
  await page.getByRole('tab', { name: 'Alumnos' }).click();
  await expect(page.getByTestId('lista-alumnos').getByRole('listitem')).toHaveCount(2);

  // --- Estadísticas generales: 2 + 1 clases dadas, una fila por curso del ciclo ---
  await page.goto('/estadisticas');
  await expect(page.getByTestId('cifras-generales')).toContainText('3Clases dadas');
  await expect(page.getByTestId('tabla-cursos').getByRole('row', { name: /3° B/ })).not.toHaveCount(0);
});
