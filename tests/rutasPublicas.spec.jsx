import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';
import paquete from '../package.json';
import { ARTICULOS_BLOG } from '../src/datos/contenidoBlog.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn(), consultarServicio: vi.fn(), enviarSolicitudContacto: vi.fn() },
}));

const SERVICIOS = {
  contenido: [
    { id: 's1', nombre: 'Control nutricional', descripcion: 'Seguimiento ficticio.', categoria: 'Control', duracionMinutos: 30, precioReferencial: 25000 },
  ],
};
const NUTRICIONISTAS = {
  contenido: [
    { id: 'n1', nombreCompleto: 'Profesional Ficticia', especialidad: 'Nutrición clínica', descripcion: 'Perfil ficticio.', fotoUrl: null },
  ],
};

const RUTAS_PUBLICAS = [
  { ruta: '/', nivel: 1, titulo: 'Tu bienestar comienza aquí' },
  { ruta: '/servicios', nivel: 1, titulo: 'Nuestros servicios', contenido: 'Control nutricional' },
  { ruta: '/servicios/s1', nivel: 1, titulo: 'Control nutricional', contenido: 'Seguimiento ficticio.' },
  { ruta: '/nutricionistas', nivel: 1, titulo: 'Nuestros nutricionistas' },
  { ruta: '/blog', nivel: 1, titulo: 'Blog de nutrición', contenido: ARTICULOS_BLOG[0].titulo },
  ...ARTICULOS_BLOG.map((articulo) => ({
    ruta: `/blog/${articulo.slug}`, nivel: 1, titulo: articulo.titulo, contenido: articulo.parrafos[0],
  })),
  { ruta: '/nosotros', nivel: 1, titulo: 'Sobre NutriVida' },
  { ruta: '/contacto', nivel: 1, titulo: 'Contáctanos', contenido: 'Formulario de Consulta' },
  { ruta: '/iniciar-sesion', nivel: 1, titulo: 'Iniciar sesión', contenido: 'Ingresar' },
  { ruta: '/registro', nivel: 1, titulo: 'Crear cuenta de paciente' },
  { ruta: '/ruta-que-no-existe', nivel: 1, titulo: 'Página no encontrada', contenido: 'Volver al inicio' },
];

async function verificarPagina({ nivel, titulo, contenido }) {
  expect(await screen.findByRole('heading', { level: nivel, name: titulo })).toBeTruthy();
  if (contenido) {
    expect((await screen.findAllByText(contenido, { exact: false })).length).toBeGreaterThan(0);
  }
}

function verificarMarco() {
  expect(document.querySelectorAll('header.encabezado-principal')).toHaveLength(1);
  expect(within(screen.getByRole('navigation', { name: 'Secciones', hidden: true })).getAllByRole('link', { hidden: true }).length).toBeGreaterThanOrEqual(6);
  expect(document.querySelectorAll('footer.pie-pagina')).toHaveLength(1);
  const firmas = document.querySelectorAll('[data-firma-programa]');
  expect(firmas).toHaveLength(1);
  expect(firmas[0].textContent).toBe(`by Chiguin${`v${paquete.version}`}`);
  expect(paquete.version).toBe('3.1.0');
}

beforeAll(async () => {
  await Promise.all([
    import('../src/components/paginas/Servicios.jsx'),
    import('../src/components/paginas/DetalleServicio.jsx'),
    import('../src/components/paginas/Nutricionistas.jsx'),
    import('../src/components/paginas/Contacto.jsx'),
    import('../src/paginas/Blog.jsx'),
    import('../src/paginas/ArticuloBlog.jsx'),
    import('../src/paginas/Nosotros.jsx'),
    import('../src/paginas/IniciarSesion.jsx'),
    import('../src/paginas/Registro.jsx'),
    import('../src/paginas/PaginasDeError.jsx'),
  ]);
});

describe('Rutas públicas: acceso directo', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    clinicoApi.listarServicios.mockResolvedValue(SERVICIOS);
    clinicoApi.consultarServicio.mockResolvedValue(SERVICIOS.contenido[0]);
    clinicoApi.listarNutricionistas.mockResolvedValue(NUTRICIONISTAS);
  });

  it.each(RUTAS_PUBLICAS)('$ruta muestra su contenido con encabezado, pie de página y firma', async (pagina) => {
    renderizarEn(<App />, pagina.ruta);

    await verificarPagina(pagina);
    verificarMarco();
    expect(document.querySelector('[role="alert"].nv-error-pagina')).toBeNull();
  });

  it.each(RUTAS_PUBLICAS)('$ruta vuelve a mostrarse completa tras una recarga del navegador', async (pagina) => {
    const primera = renderizarEn(<App />, pagina.ruta);
    await verificarPagina(pagina);
    primera.unmount();
    cleanup();

    renderizarEn(<App />, pagina.ruta);

    await verificarPagina(pagina);
    verificarMarco();
  });

  it('cada ruta pública declarada en App.jsx tiene una prueba de contenido', () => {
    const fuente = readFileSync(resolve(import.meta.dirname, '../src/App.jsx'), 'utf8');
    const publicas = fuente
      .slice(0, fuente.indexOf('<Route element={<RutaProtegida'))
      .match(/<Route (?:index|path="[^"]+")/g)
      .map((coincidencia) => (coincidencia.includes('index') ? '/' : `/${coincidencia.match(/path="([^"]+)"/)[1]}`))
      .filter((ruta) => ruta !== '/*' && ruta !== '/sin-permiso');
    const cubiertas = RUTAS_PUBLICAS.map((pagina) => pagina.ruta
      .replace(/^\/blog\/.+/, '/blog/:slug')
      .replace(/^\/servicios\/.+/, '/servicios/:servicioId'));
    for (const ruta of publicas) {
      expect(cubiertas, ruta).toContain(ruta);
    }
  });
});

describe('Rutas públicas: navegación interna', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    clinicoApi.listarServicios.mockResolvedValue(SERVICIOS);
    clinicoApi.consultarServicio.mockResolvedValue(SERVICIOS.contenido[0]);
    clinicoApi.listarNutricionistas.mockResolvedValue(NUTRICIONISTAS);
  });

  it('recorre todas las secciones del menú sin perder encabezado, pie de página ni firma', async () => {
    renderizarEn(<App />, '/');
    await verificarPagina(RUTAS_PUBLICAS[0]);

    const recorrido = [
      ['Servicios', RUTAS_PUBLICAS[1]],
      ['Nutricionistas', RUTAS_PUBLICAS[3]],
      ['Blog', RUTAS_PUBLICAS[4]],
      ['Nosotros', RUTAS_PUBLICAS.find((pagina) => pagina.ruta === '/nosotros')],
      ['Contacto', RUTAS_PUBLICAS.find((pagina) => pagina.ruta === '/contacto')],
      ['Iniciar sesión', RUTAS_PUBLICAS.find((pagina) => pagina.ruta === '/iniciar-sesion')],
      ['Registrarse', RUTAS_PUBLICAS.find((pagina) => pagina.ruta === '/registro')],
      ['Inicio', RUTAS_PUBLICAS[0]],
    ];
    for (const [etiqueta, pagina] of recorrido) {
      await userEvent.click(screen.getAllByRole('link', { name: etiqueta, hidden: true })[0]);
      await verificarPagina(pagina);
      verificarMarco();
    }
  });

  it('abre cada artículo del blog desde el listado y vuelve al blog', async () => {
    renderizarEn(<App />, '/blog');

    for (const articulo of ARTICULOS_BLOG) {
      const enlaces = await screen.findAllByRole('link', { name: 'Leer artículo' });
      await userEvent.click(enlaces[ARTICULOS_BLOG.indexOf(articulo)]);
      await verificarPagina({ nivel: 1, titulo: articulo.titulo, contenido: articulo.parrafos[0] });
      verificarMarco();
      await userEvent.click(screen.getByRole('link', { name: /Volver al blog/ }));
      await verificarPagina({ nivel: 1, titulo: 'Blog de nutrición' });
    }
  });

  it('el botón Reservar avisa que se necesita cuenta antes de ir al inicio de sesión', async () => {
    renderizarEn(<App />, '/servicios');

    await userEvent.click(await screen.findByRole('link', { name: 'Reservar' }));
    expect(screen.getByRole('dialog', { name: 'Para reservar necesitas una cuenta' })).toBeTruthy();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Iniciar sesión' }));

    await verificarPagina({ nivel: 1, titulo: 'Iniciar sesión' });
    verificarMarco();
  });
});

describe('Foco por teclado del botón Registrarse', () => {
  it('el enlace conserva sus clases y la hoja de estilos define un anillo de foco blanco visible', () => {
    renderizarEn(<App />, '/');
    const enlace = screen.getAllByRole('link', { name: 'Registrarse', hidden: true })[0];
    expect(enlace.className).toContain('btn btn-light btn-sm fw-semibold text-success');
    expect(enlace.className).toContain('nv-boton-registro');

    const css = readFileSync(resolve(import.meta.dirname, '../src/estilos-integracion.css'), 'utf8');
    const regla = css.match(/\.nv-boton-registro:focus-visible\s*\{([^}]*)\}/);
    expect(regla).not.toBeNull();
    expect(regla[1]).toMatch(/outline:\s*3px solid #fff/);
    expect(regla[1]).toMatch(/outline-offset:\s*3px/);
    expect(regla[1]).not.toMatch(/outline:\s*none/);
  });
});
