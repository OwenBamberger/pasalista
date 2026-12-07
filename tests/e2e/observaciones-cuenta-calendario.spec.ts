import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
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

async function crearCuentaYCurso(page: Page, email: string) {
  await page.goto('/registro');
  await page.getByLabel('Tu nombre').fill('Marta');
  await page.getByLabel('Email').fill(email);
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

test('horarios con hora de fin, observaciones y vistas del calendario', async ({ page }) => {
  const f = await crearCuentaYCurso(page, `docente${Date.now()}d@ejemplo.com`);
  const cursoUrl = page.url().replace(/\/alumnos$/, '');

  // --- Horario "17:00 a 19:00" en Mis cursos e Inicio ---
  await page.goto('/cursos');
  await expect(page.getByTestId('grilla-cursos')).toContainText('17:00 a 19:00');
  await page.goto('/');
  await expect(page.getByTestId('clases-hoy')).toContainText('17:00 a 19:00');

  // --- Asistencia: horario con "vale 2 clases" sólo al pasar el puntero ---
  await page.getByTestId('clases-hoy').getByRole('link').first().click();
  const horario = page.getByTestId('horario-clase');
  await expect(horario).toHaveText('17:00 a 19:00');
  await expect(page.getByText('Vale 2 clases')).toBeHidden();
  await horario.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Vale 2 clases');

  // --- Observación: se guarda al confirmar y se ve al volver ---
  await page.getByLabel('Observaciones (opcional)').fill('Vinieron a sacar fotos para el acto.');
  await page.getByRole('button', { name: 'Confirmar asistencia' }).click();
  await expect(page.getByRole('button', { name: 'Registrada' })).toBeDisabled();
  await page.reload();
  await expect(page.getByLabel('Observaciones (opcional)')).toHaveValue('Vinieron a sacar fotos para el acto.');

  // En el calendario del curso, el día tiene el punto de observación (y no se ve en Estadísticas).
  await page.goto(`${cursoUrl}/calendario`);
  const dia = page.locator(`[data-fecha="${f.hoy}"]`);
  await expect(dia).toHaveAttribute('aria-label', /con observación/);
  await expect(dia.getByTestId('punto-observacion')).toBeVisible();
  await expect(page.getByText('Con observación')).toBeVisible();
  await page.goto(`${cursoUrl}/estadisticas`);
  await expect(page.getByTestId('punto-observacion')).toHaveCount(0);

  // --- Calendario general: Mes y Semana, y la vista se recuerda en la sesión ---
  await page.goto('/calendario');
  await page.getByRole('button', { name: 'Semana', exact: true }).click();
  const semana = page.getByTestId('vista-semana');
  await expect(semana.locator(`[data-fecha="${f.hoy}"]`)).toContainText('17:00 a 19:00');
  await expect(semana.locator(`[data-fecha="${f.hoy}"]`)).toContainText('Tomada');
  await page.goto('/');
  await page.goto('/calendario');
  await expect(page.getByTestId('vista-semana')).toBeVisible();
  await page.getByRole('button', { name: 'Semana siguiente' }).click();
  await page.getByRole('button', { name: 'Hoy', exact: true }).click();
  await expect(semana.locator(`[data-fecha="${f.hoy}"]`)).toBeVisible();

  await page.getByRole('button', { name: 'Mes', exact: true }).click();
  const mes = page.getByTestId('vista-mes');
  await expect(mes.locator(`[data-fecha="${f.hoy}"]`)).toHaveAttribute('aria-label', /17:00 3° B/);
  await mes.locator(`[data-fecha="${f.hoy}"]`).click();
  await expect(page.getByRole('dialog')).toContainText('17:00 a 19:00');
});

const FS = 'http://127.0.0.1:8080/v1/projects/demo-pasalista/databases/(default)/documents';
const DUENO = { Authorization: 'Bearer owner' };

async function uidDe(request: APIRequestContext, email: string): Promise<string> {
  const r = await request.post(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-pasalista/accounts:lookup',
    { headers: DUENO, data: { email: [email] } },
  );
  return (await r.json()).users[0].localId;
}

async function coleccionesDe(request: APIRequestContext, ruta: string): Promise<string[]> {
  const r = await request.post(`${FS}/${ruta}:listCollectionIds`, { headers: DUENO, data: {} });
  return (await r.json()).collectionIds ?? [];
}

test('cambiar la contraseña y borrar la cuenta', async ({ page, request }) => {
  const email = `docente${Date.now()}c@ejemplo.com`;
  await crearCuentaYCurso(page, email);

  // --- Cambiar la contraseña ---
  await page.goto('/perfil');
  await page.getByLabel('Contraseña actual').fill('equivocada');
  await page.getByLabel('Contraseña nueva').fill('nueva4567');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByText('La contraseña actual no es correcta.')).toBeVisible();
  await page.getByLabel('Contraseña actual').fill('secreta123');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByText('Listo: la próxima vez entrá con la contraseña nueva.')).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión en este dispositivo' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Contraseña/).fill('nueva4567');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Hola, Marta')).toBeVisible();
  await expect(page.getByText('Tu sesión venció')).toBeHidden();

  // --- Borrar la cuenta ---
  const uid = await uidDe(request, email);
  expect(await coleccionesDe(request, `users/${uid}`)).toContain('courses');
  const antes = await (await request.get(`${FS}/users/${uid}/courses`, { headers: DUENO })).json();
  const rutaCurso = (antes.documents[0].name as string).split('/documents/')[1];
  expect(await coleccionesDe(request, rutaCurso)).toEqual(expect.arrayContaining(['students', 'slots']));
  await page.goto('/perfil');
  await page.getByRole('button', { name: 'Borrar mi cuenta' }).click();
  const dialogo = page.getByRole('dialog', { name: '¿Borrar tu cuenta?' });
  await dialogo.getByLabel('Tu contraseña').fill('nueva4567');
  await dialogo.getByRole('button', { name: 'Borrar todo' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Tu cuenta y todos tus datos se borraron.')).toBeVisible();

  // En la base no queda nada del usuario.
  expect((await request.get(`${FS}/users/${uid}`, { headers: DUENO })).status()).toBe(404);
  const cursos = await (await request.get(`${FS}/users/${uid}/courses`, { headers: DUENO })).json();
  expect(cursos.documents ?? []).toHaveLength(0);
  expect(await coleccionesDe(request, rutaCurso)).toEqual([]);

  // Ya no se puede entrar.
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Contraseña/).fill('nueva4567');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('El email o la contraseña no son correctos.')).toBeVisible();
});
