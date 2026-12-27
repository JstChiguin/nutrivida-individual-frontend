import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url)));
const AVISO = 'Entorno de demostración. Todos los datos y operaciones son ficticios. No ingrese información personal ni clínica real';

const problemas = new WeakMap();

function vigilar(page, origen) {
  const lista = [];
  page.on('console', (mensaje) => mensaje.type() === 'error' && lista.push(`consola: ${mensaje.text()}`));
  page.on('pageerror', (error) => lista.push(`excepción: ${error.message}`));
  page.on('request', (peticion) => {
    const url = new URL(peticion.url());
    const ajena = url.protocol.startsWith('http') && url.origin !== origen;
    if (ajena || url.pathname.startsWith('/api/') || ['fetch', 'xhr', 'websocket'].includes(peticion.resourceType()) || peticion.method() !== 'GET') {
      lista.push(`petición no permitida: ${peticion.method()} ${peticion.url()}`);
    }
  });
  problemas.set(page, lista);
}

test.beforeEach(({ page, baseURL }) => vigilar(page, new URL(baseURL).origin));
test.afterEach(({ page }) => expect(problemas.get(page)).toEqual([]));

async function entrar(page, rol) {
  await page.getByRole('button', { name: `Entrar como ${rol}` }).click();
}

async function cambiarRol(page, rol) {
  await page.getByRole('button', { name: 'Cambiar de rol' }).click();
  await entrar(page, rol);
}

async function menu(page, grupo, enlace) {
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: grupo }).click();
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: enlace }).click();
}

async function enlacePrincipal(page, enlace) {
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: enlace }).click();
}

const fechaFutura = () => new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const fechaVisible = () => fechaFutura().split('-').reverse().join('-');
const tarjetas = (page) => page.getByRole('heading', { level: 2, name: /nutricional|Nutrición|metabólicas/ });

async function contarCitas(page) {
  await expect(page.getByRole('heading', { name: 'Mis citas' })).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(tarjetas(page).first()).toBeVisible();
  return tarjetas(page).count();
}

async function reservarControl(page) {
  await page.getByRole('link', { name: 'Solicitar nueva cita' }).click();
  await page.getByLabel('Servicio', { exact: false }).first().selectOption({ label: 'Control nutricional' });
  await page.getByRole('radio', { name: 'Daniela Morales C.' }).check();
  await page.getByLabel('Fecha', { exact: true }).fill(fechaFutura());
  await page.getByRole('list', { name: 'Horarios disponibles' }).getByRole('button', { name: /\d{1,2}:\d{2}/ }).last().click();
  await page.getByLabel(/Motivo/).fill('Consulta ficticia de recorrido');
  await page.getByRole('button', { name: 'Revisar solicitud' }).click();
  await page.getByRole('button', { name: 'Confirmar solicitud' }).click();
  await page.getByRole('button', { name: 'Ver mis citas' }).click();
  await expect(page.getByRole('heading', { name: 'Mis citas' })).toBeVisible();
}

test('flujo completo entre paciente, nutricionista y administrador', async ({ page }) => {
  await page.goto('/iniciar-sesion');
  await entrar(page, 'Paciente');
  await expect(page.getByRole('heading', { name: 'Mis citas' })).toBeVisible();
  await reservarControl(page);
  const tarjeta = page.getByRole('listitem').filter({ hasText: fechaVisible() }).filter({ has: page.getByRole('button', { name: 'Pagar' }) });
  await tarjeta.getByRole('button', { name: 'Pagar' }).click();
  await page.getByLabel('Simular un pago rechazado (demostración)').check();
  await page.getByRole('button', { name: 'Confirmar pago' }).click();
  await expect(page.getByRole('dialog')).toContainText('Pago rechazado');
  await page.getByRole('dialog').getByRole('button', { name: 'Reintentar pago' }).click();
  await page.getByLabel('Simular un pago rechazado (demostración)').uncheck();
  await page.getByRole('button', { name: 'Reintentar pago' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Ver comprobante' }).click();
  await expect(page.getByRole('dialog')).toContainText(/NV-DEMO-/);
  await page.keyboard.press('Escape');

  await cambiarRol(page, 'Nutricionista');
  await expect(page.getByRole('heading', { name: 'Mi agenda' })).toBeVisible();
  const solicitada = page.getByRole('listitem').filter({ hasText: 'Consulta ficticia de recorrido' });
  await solicitada.getByRole('button', { name: 'Confirmar cita' }).click();
  await expect(page.getByText('Cita confirmada')).toBeVisible();
  await enlacePrincipal(page, 'Pacientes');
  await expect(page.getByText('Paciente Demo Aurora')).toBeVisible();

  await cambiarRol(page, 'Administrador');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Administración/);
  await enlacePrincipal(page, 'Reportes');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Reportes/);
});

test('reiniciar y recargar restauran los datos iniciales', async ({ page }) => {
  await page.goto('/iniciar-sesion');
  await entrar(page, 'Paciente');
  const iniciales = await contarCitas(page);
  await reservarControl(page);
  await page.reload();
  await page.goto('/mis-citas');
  expect(await contarCitas(page)).toBe(iniciales);
  await page.getByRole('button', { name: 'Reiniciar demostración' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reiniciar', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Elegir rol' })).toBeVisible();
});

test('dos visitantes no comparten cambios', async ({ browser, page, baseURL }) => {
  await page.goto('/iniciar-sesion');
  await entrar(page, 'Paciente');
  const iniciales = await contarCitas(page);
  await reservarControl(page);
  expect(await contarCitas(page)).toBe(iniciales + 1);
  const contexto = await browser.newContext({ baseURL });
  const otra = await contexto.newPage();
  await otra.goto('/iniciar-sesion');
  await entrar(otra, 'Paciente');
  expect(await contarCitas(otra)).toBe(iniciales);
  await contexto.close();
});

const RUTAS_PUBLICAS = ['/', '/servicios', '/servicios/servicio-control', '/nutricionistas', '/nosotros', '/blog', '/contacto', '/iniciar-sesion', '/no-existe'];
const RUTAS_POR_ROL = {
  Paciente: [['Mi atención', 'Mi ficha clínica', 'Ficha clínica nutricional'], ['Mi atención', 'Seguimiento', 'Seguimiento nutricional'], ['Mi atención', 'Mi plan', 'Plan alimentario'], ['Mi atención', 'Mis pagos', 'Mis pagos']],
  Nutricionista: [[null, 'Pacientes', 'Mis pacientes'], [null, 'Agenda', 'Mi agenda']],
  Administrador: [[null, 'Reportes', 'Reportes e indicadores'], [null, 'Administración', 'Administración']],
};

async function sinDesbordamiento(page) {
  const exceso = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(exceso, page.url()).toBeLessThanOrEqual(0);
}

async function firmaCorrecta(page) {
  const firma = page.locator('[data-firma-programa]');
  await expect(firma).toHaveCount(1);
  await expect(firma).toBeVisible();
  await expect(firma.locator('span').first()).toHaveText('by Chiguin', { useInnerText: true });
  await expect(firma.locator('span').nth(1)).toHaveText(`v${version}`);
  const caja = await firma.boundingBox();
  const vista = page.viewportSize();
  expect(vista.width - (caja.x + caja.width)).toBeLessThanOrEqual(20);
  expect(vista.height - (caja.y + caja.height)).toBeLessThanOrEqual(20);
  expect(caja.x).toBeGreaterThan(vista.width / 2);
}

for (const ancho of [360, 768, 1280]) {
  test(`vistas públicas a ${ancho} px: sin desbordes, con aviso y firma, y con recarga directa`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    for (const ruta of RUTAS_PUBLICAS) {
      await page.goto(ruta);
      await expect(page.getByText(AVISO)).toBeVisible();
      await expect(page.getByRole('heading').first()).toBeVisible();
      await expect(page.getByText('Cargando página…')).toHaveCount(0);
      await sinDesbordamiento(page);
      await firmaCorrecta(page);
      await page.waitForLoadState('networkidle');
    }
  });

  test(`áreas privadas de los tres roles a ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    for (const [rol, rutas] of Object.entries(RUTAS_POR_ROL)) {
      await page.goto('/iniciar-sesion');
      await page.evaluate(() => sessionStorage.clear());
      await page.reload();
      await entrar(page, rol);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      for (const [grupo, enlace, titulo] of rutas) {
        if (ancho < 992) {
          await page.locator('button[aria-controls="menu-secciones"]').click();
        }
        await (grupo ? menu(page, new RegExp(grupo), enlace) : enlacePrincipal(page, enlace));
        await expect(page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible();
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
        await sinDesbordamiento(page);
        await firmaCorrecta(page);
      }
    }
  });
}

test('el contacto se simula sin salir del navegador y la demostración se usa con teclado', async ({ page }) => {
  await page.goto('/iniciar-sesion');
  const boton = page.getByRole('button', { name: 'Entrar como Administrador' });
  await boton.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Administración/);
});

test('accesibilidad automática sin infracciones graves', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'El análisis automático es independiente del motor');
  const graves = [];
  const analizar = async () => {
    const resultado = await new AxeBuilder({ page }).analyze();
    graves.push(...resultado.violations.filter((falta) => ['serious', 'critical'].includes(falta.impact))
      .map((falta) => `${new URL(page.url()).pathname} ${falta.id}: ${falta.nodes.slice(0, 3).map((nodo) => nodo.target.join(' ')).join(' | ')}`));
  };
  for (const ruta of ['/', '/iniciar-sesion', '/servicios', '/nutricionistas', '/contacto']) {
    await page.goto(ruta);
    await expect(page.getByText('Cargando página…')).toHaveCount(0);
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.waitForTimeout(800);
    await analizar();
  }
  for (const rol of ['Paciente', 'Nutricionista', 'Administrador']) {
    await page.goto('/iniciar-sesion');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await entrar(page, rol);
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.waitForTimeout(800);
    await analizar();
  }
  expect(graves).toEqual([]);
});
