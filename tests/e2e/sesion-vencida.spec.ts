import { expect, test } from '@playwright/test';

test('una sesión que ya no existe en el servidor se cierra y pide volver a ingresar', async ({ page }) => {
  await page.goto('/registro');
  await page.getByLabel('Tu nombre').fill('Marta');
  await page.getByLabel('Email').fill(`docente${Date.now()}v@ejemplo.com`);
  await page.getByLabel(/^Contraseña/).fill('secreta123');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('¡Hola, Marta!')).toBeVisible();

  // Como cuando se reinician los emuladores (o se borra la cuenta desde la consola de Firebase).
  const r = await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-pasalista/accounts', { method: 'DELETE' });
  expect(r.ok).toBe(true);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page.getByText('Tu sesión venció. Volvé a ingresar.')).toBeVisible();
});

test('si el token ya no se puede renovar con la app abierta, también se cierra la sesión', async ({ page }) => {
  await page.goto('/registro');
  await page.getByLabel('Tu nombre').fill('Marta');
  await page.getByLabel('Email').fill(`docente${Date.now()}w@ejemplo.com`);
  await page.getByLabel(/^Contraseña/).fill('secreta123');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('¡Hola, Marta!')).toBeVisible();

  await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-pasalista/accounts', { method: 'DELETE' });
  // La app vuelve a revisar la sesión cada vez que vuelve la conexión.
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByText('Tu sesión venció. Volvé a ingresar.')).toBeVisible();
  await expect(page.getByTestId('sync-status')).toBeHidden();
});
