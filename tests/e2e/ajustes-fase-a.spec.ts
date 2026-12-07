import { expect, test, type Page } from '@playwright/test';
import { llenarFecha, llenarHora } from './helpers';

const EMU_AUTH = 'http://127.0.0.1:9099';
const EMU_FIRESTORE = 'http://127.0.0.1:8080';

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

async function uidDe(email: string, password: string): Promise<string> {
  const r = await fetch(`${EMU_AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  return (await r.json()).localId;
}

/** Crea un curso sin horarios directo en el emulador (más rápido que por la interfaz). */
async function crearCursoDirecto(uid: string, nombre: string, inicio: string, fin: string) {
  const s = (v: string) => ({ stringValue: v });
  await fetch(`${EMU_FIRESTORE}/v1/projects/demo-pasalista/databases/(default)/documents/users/${uid}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({
      fields: {
        nombre: s(nombre),
        materia: s('Inglés'),
        escuela: s(''),
        cicloLectivo: { integerValue: inicio.slice(0, 4) },
        color: s('#546e7a'),
        fechaInicio: s(inicio),
        fechaFin: s(fin),
        modoConteo: s('porHora'),
        ordenAlumnos: s('alfabetico'),
        archivadoEn: { nullValue: null },
        creadoEn: s('2020-01-01T00:00:00.000Z'),
      },
    }),
  });
}

async function crearCurso(page: Page, f: Awaited<ReturnType<typeof fechas>>, nombre: string, hora: string) {
  await page.goto('/cursos/nuevo');
  await page.getByLabel('Nombre del curso').fill(nombre);
  await llenarFecha(page, 'Primer día de clases', f.inicio);
  await llenarFecha(page, 'Último día de clases', f.fin);
  await page.getByRole('combobox', { name: 'Día' }).click();
  await page.getByRole('option', { name: f.diaHoy, exact: true }).click();
  await llenarHora(page, 'Hora', hora);
  await page.getByLabel('Duración (minutos)').fill('120');
}

test('materia, superposiciones, mayúsculas, contraseña, orden y grilla, menú con muchos cursos', async ({ page }) => {
  const email = `docente${Date.now()}a@ejemplo.com`;
  await page.goto('/registro');
  await page.getByLabel('Tu nombre').fill('Marta');
  await page.getByLabel('Email').fill(email);
  const password = page.getByLabel(/^Contraseña/);
  await password.fill('secreta123');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Mostrar contraseña' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('¡Hola, Marta!')).toBeVisible();

  // --- Primer curso, con alumnos pegados en minúscula ---
  const f = await fechas(page);
  await crearCurso(page, f, '3° B', '17:00');
  await page.getByLabel('Materia').fill('Inglés');
  await page.getByRole('button', { name: 'Crear curso' }).click();
  await page.getByRole('button', { name: 'Pegar lista' }).click();
  await page.getByRole('textbox', { name: 'Lista de alumnos' }).fill('pérez, juan\nlópez, maría de los ángeles');
  await page.getByRole('button', { name: 'Agregar 2 alumnos' }).click();
  await expect(page.getByTestId('lista-alumnos')).toContainText('Pérez, Juan');
  await expect(page.getByTestId('lista-alumnos')).toContainText('López, María de los Ángeles');

  // --- Segundo curso: hereda la materia y avisa que se superpone ---
  await crearCurso(page, f, '10° A', '18:00');
  await expect(page.getByLabel('Materia')).toHaveValue('Inglés');
  await page.getByRole('button', { name: 'Crear curso' }).click();
  await expect(page.getByRole('dialog', { name: 'Se superpone con 3° B' })).toBeVisible();
  await expect(page.getByTestId('superposiciones')).toContainText('de 17:00 a 19:00');
  await page.getByRole('button', { name: 'Crear igual' }).click();
  await expect(page.getByRole('button', { name: 'Pegar lista' })).toBeVisible();

  // --- Clase extra que se pisa con otro curso ---
  await page.getByRole('tab', { name: 'Calendario' }).click();
  await page.getByRole('button', { name: 'Agregar clase extra' }).click();
  await llenarFecha(page, 'Fecha', f.hoy);
  await llenarHora(page, 'Hora', '16:30');
  await page.getByLabel('Duración (min)').fill('60');
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await expect(page.getByTestId('superposiciones')).toContainText('3° B');
  await page.getByRole('button', { name: 'Agregar igual' }).click();
  await expect(page.getByText('Clase extra', { exact: true })).toBeVisible();

  // --- Mis cursos: orden natural, por horario y grilla compacta ---
  await page.goto('/cursos');
  const nombres = page.getByTestId('grilla-cursos').locator('h6, .MuiTypography-subtitle1');
  await expect(nombres).toHaveText(['3° B', '10° A']);
  await page.getByRole('button', { name: 'Horario' }).click();
  await expect(nombres).toHaveText(['3° B', '10° A']); // 17:00 antes que 18:00
  await page.getByRole('button', { name: 'Tarjetas compactas' }).click();
  await expect(page.getByTestId('grilla-cursos')).toHaveAttribute('data-vista', 'compacta');
  await page.reload();
  await expect(page.getByTestId('grilla-cursos')).toHaveAttribute('data-vista', 'compacta');
  await expect(page.getByRole('button', { name: 'Archivar 3° B' })).toContainText('Archivar');

  // --- Menú lateral con 10 cursos: muestra 8 y "Mostrar más" ---
  const uid = await uidDe(email, 'secreta123');
  for (let i = 1; i <= 8; i++) await crearCursoDirecto(uid, `Curso ${String.fromCharCode(64 + i)}`, f.inicio, f.fin);
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  const menu = page.getByRole('navigation', { name: 'Menú principal' });
  await expect(menu.getByRole('button', { name: 'Mostrar más (2)' })).toBeVisible();
  await menu.getByRole('button', { name: 'Mostrar más (2)' }).click();
  await expect(menu.getByRole('link', { name: 'Curso H' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Mostrar menos' })).toBeVisible();
  await menu.getByRole('button', { name: 'Mostrar menos' }).click();
  await expect(menu.getByRole('button', { name: 'Mostrar más (2)' })).toBeVisible();
});
