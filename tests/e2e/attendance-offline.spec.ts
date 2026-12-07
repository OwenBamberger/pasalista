import { expect, test, type Page } from '@playwright/test';
import { llenarFecha, llenarHora } from './helpers';

const EMU_AUTH = 'http://127.0.0.1:9099';
const EMU_FIRESTORE = 'http://127.0.0.1:8080';
const PROYECTO = 'demo-pasalista';

/** Fechas calculadas en el navegador, con su zona horaria. */
async function fechas(page: Page) {
  return page.evaluate(() => {
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hoy = new Date();
    const mas = (n: number) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
    const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    return { hoy: iso(hoy), inicio: iso(mas(-21)), fin: iso(mas(60)), diaHoy: dias[hoy.getDay()] };
  });
}

async function uidDe(email: string, password: string): Promise<string> {
  const r = await fetch(`${EMU_AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  return (await r.json()).localId;
}

/** Lee del emulador (como administrador, sin reglas) los registros de clases de un usuario. */
async function registrosDelServidor(uid: string) {
  const r = await fetch(`${EMU_FIRESTORE}/v1/projects/${PROYECTO}/databases/(default)/documents/users/${uid}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'sessions', allDescendants: true }] } }),
  });
  const filas = (await r.json()) as { document?: { fields: Record<string, { stringValue?: string; mapValue?: { fields?: Record<string, unknown> } }> } }[];
  return filas
    .filter((f) => f.document)
    .map((f) => ({
      fecha: f.document!.fields.fecha.stringValue,
      estado: f.document!.fields.estado.stringValue,
      ausentes: Object.keys(f.document!.fields.ausencias.mapValue?.fields ?? {}).length,
    }));
}

test('registro, curso, lista pegada y asistencia sin conexión que se sincroniza al volver', async ({ page, context }) => {
  const email = `docente${Date.now()}@ejemplo.com`;
  const password = 'secreta123';

  // --- Crear cuenta ---
  await page.goto('/registro');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.getByLabel('Tu nombre').fill('Marta');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Contraseña/).fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('¡Hola, Marta!')).toBeVisible();

  // --- Crear un curso con clase hoy (y tres semanas anteriores) ---
  const f = await fechas(page);
  await page.getByRole('link', { name: 'Crear mi primer curso' }).click();
  await page.getByLabel('Nombre del curso').fill('3° B');
  await page.getByLabel('Materia').fill('Inglés');
  await llenarFecha(page, 'Primer día de clases', f.inicio);
  await llenarFecha(page, 'Último día de clases', f.fin);
  await page.getByRole('combobox', { name: 'Día' }).click();
  await page.getByRole('option', { name: f.diaHoy, exact: true }).click();
  await llenarHora(page, 'Hora', '17:00');
  await page.getByLabel('Duración (minutos)').fill('120');
  await expect(page.getByTestId('resumen-previstas')).toContainText('cuentan como');
  await page.getByRole('button', { name: 'Crear curso' }).click();

  // --- Pegar la lista de alumnos ---
  await page.getByRole('button', { name: 'Pegar lista' }).click();
  await page.getByRole('textbox', { name: 'Lista de alumnos' }).fill('Pérez, Juan\nMaría López\nana.gomez@escuela.edu.ar\nAna Gómez');
  await expect(page.getByTestId('vista-previa').getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: 'Agregar 3 alumnos' }).click();
  await expect(page.getByTestId('lista-alumnos').getByRole('listitem')).toHaveCount(3);
  await expect(page.getByTestId('lista-alumnos')).toContainText('Gómez, Ana');

  // --- Página principal: clase de hoy pendiente y 3 olvidadas ---
  await page.goto('/');
  await expect(page.getByTestId('clases-hoy')).toContainText('Pendiente');
  await expect(page.getByTestId('clases-olvidadas').getByRole('link')).toHaveCount(3);
  await expect(page.getByTestId('sync-status')).toHaveAttribute('data-state', 'synced');

  // --- Sin conexión: pasar lista ---
  await context.setOffline(true);
  await expect(page.getByTestId('sync-status')).toHaveAttribute('data-state', 'offline');
  await page.getByTestId('clases-hoy').getByRole('link').first().click();
  await page.getByRole('button', { name: /López, María/ }).click();
  await expect(page.getByTestId('resumen-asistencia')).toHaveText('2 presentes · 1 ausente');
  await page.getByRole('button', { name: 'Confirmar asistencia' }).click();
  await expect(page.getByText('Guardada en este dispositivo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Registrada' })).toBeDisabled();

  // Recargar sin conexión: la app abre desde el service worker y los datos siguen ahí.
  await page.reload();
  await expect(page.getByTestId('fecha-clase')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Registrada' })).toBeDisabled();
  await expect(page.getByTestId('resumen-asistencia')).toHaveText('2 presentes · 1 ausente');

  const uid = await uidDe(email, password);
  expect(await registrosDelServidor(uid)).toEqual([]); // todavía no llegó al servidor

  // --- Vuelve la conexión: se sincroniza solo ---
  await context.setOffline(false);
  await expect(page.getByTestId('sync-status')).toHaveAttribute('data-state', 'synced', { timeout: 30_000 });
  await expect.poll(() => registrosDelServidor(uid), { timeout: 30_000 }).toEqual([
    { fecha: f.hoy, estado: 'dada', ausentes: 1 },
  ]);

  await page.goto('/');
  await expect(page.getByTestId('clases-hoy')).toContainText('Tomada');
});

test('docente ausente y paro desde las clases olvidadas', async ({ page }) => {
  const email = `docente${Date.now()}b@ejemplo.com`;
  await page.goto('/registro');
  await page.getByLabel('Tu nombre').fill('Laura');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Contraseña/).fill('secreta123');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  const f = await fechas(page);
  await page.getByRole('link', { name: 'Crear mi primer curso' }).click();
  await page.getByLabel('Nombre del curso').fill('5° A');
  await llenarFecha(page, 'Primer día de clases', f.inicio);
  await llenarFecha(page, 'Último día de clases', f.fin);
  await page.getByRole('combobox', { name: 'Día' }).click();
  await page.getByRole('option', { name: f.diaHoy, exact: true }).click();
  await page.getByRole('button', { name: 'Crear curso' }).click();
  await expect(page.getByRole('button', { name: 'Pegar lista' })).toBeVisible();

  await page.goto('/');
  const olvidadas = page.getByTestId('clases-olvidadas').getByRole('link');
  await expect(olvidadas).toHaveCount(3);

  // Docente ausente por enfermedad.
  await olvidadas.first().click();
  await page.getByRole('button', { name: 'Docente ausente' }).click();
  await page.getByRole('combobox', { name: 'Causa' }).click();
  await page.getByRole('option', { name: 'Por enfermedad' }).click();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText(/Docente ausente \(por enfermedad\)/)).toBeVisible();

  // Paro, desde el botón "Siguiente pendiente".
  await page.getByRole('button', { name: 'Siguiente pendiente' }).click();
  await page.getByRole('button', { name: 'Paro / feriado' }).click();
  await page.getByRole('combobox', { name: 'Motivo' }).click();
  await page.getByRole('option', { name: 'Paro' }).click();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText(/Clase suspendida \(paro\)/)).toBeVisible();

  await page.goto('/');
  await expect(page.getByTestId('clases-olvidadas').getByRole('link')).toHaveCount(1);
});
