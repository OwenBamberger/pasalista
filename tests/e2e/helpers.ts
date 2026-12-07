import type { Page } from '@playwright/test';

/** Completa un campo de fecha (día/mes/año) escribiendo los dígitos, como en el celular. */
export async function llenarFecha(page: Page, label: string, iso: string) {
  const [a, m, d] = iso.split('-');
  const campo = page.getByRole('group', { name: new RegExp(`^${label}`) });
  await campo.getByRole('spinbutton').first().click();
  await page.keyboard.type(`${d}${m}${a}`);
}

/** Completa un campo de hora (24 h). */
export async function llenarHora(page: Page, label: string, hora: string) {
  const campo = page.getByRole('group', { name: new RegExp(`^${label}`) });
  await campo.getByRole('spinbutton').first().click();
  await page.keyboard.type(hora.replace(':', ''));
}
