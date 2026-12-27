import process from 'node:process';
import { test } from '@playwright/test';

const carpeta = 'docs/capturas/demostracion';

test.skip(!process.env.CAPTURAS, 'Solo se ejecuta al generar las capturas de la documentación');

async function capturar(page, nombre) {
  await page.locator('[aria-busy="true"]').first().waitFor({ state: 'detached' });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${carpeta}/${nombre}.png` });
}

test('capturas de la demostración', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Un solo motor es suficiente');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await capturar(page, 'inicio');
  await page.goto('/iniciar-sesion');
  await capturar(page, 'seleccion-de-rol');
  for (const rol of ['Paciente', 'Nutricionista', 'Administrador']) {
    await page.goto('/iniciar-sesion');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await page.getByRole('button', { name: `Entrar como ${rol}` }).click();
    await capturar(page, rol.toLowerCase());
  }
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/iniciar-sesion');
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await capturar(page, 'seleccion-de-rol-movil');
});
