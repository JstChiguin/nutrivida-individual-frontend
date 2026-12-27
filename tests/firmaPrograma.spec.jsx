import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import App from '../src/App.jsx';
import MarcoAplicacion from '../src/components/layout/MarcoAplicacion.jsx';
import { FIRMA_PROGRAMA, VERSION_PROGRAMA } from '../src/configuracion/programa.js';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import paquete from '../package.json';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/agendaApi.js', () => ({ agendaApi: { listarRecordatorios: vi.fn() } }));
vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn(), enviarSolicitudContacto: vi.fn() },
}));

const rutaDelProyecto = (relativa) => path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', relativa);
const leerTexto = (relativa) => fs.readFileSync(rutaDelProyecto(relativa), 'utf8');

function listarArchivos(carpeta, extensiones) {
  return fs.readdirSync(rutaDelProyecto(carpeta), { withFileTypes: true }).flatMap((entrada) => {
    const relativa = `${carpeta}/${entrada.name}`;
    if (entrada.isDirectory()) {
      return listarArchivos(relativa, extensiones);
    }
    return extensiones.some((extension) => entrada.name.endsWith(extension)) ? [relativa] : [];
  });
}

function bloqueDeReglaBase(css, selector) {
  const coincidencia = css.match(new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`));
  return coincidencia ? coincidencia[1].replace(/\s+/g, ' ') : null;
}

function renderizarMarco(rol) {
  if (rol) {
    guardarSesionDePrueba(rol);
  }
  return renderizarEn(
    <Routes>
      <Route element={<MarcoAplicacion />}>
        <Route path="*" element={<p>Contenido de la página</p>} />
      </Route>
    </Routes>,
    '/',
  );
}

describe('Integridad de la firma del programa', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    agendaApi.listarRecordatorios.mockResolvedValue([]);
    clinicoApi.listarServicios.mockResolvedValue({ contenido: [] });
    clinicoApi.listarNutricionistas.mockResolvedValue({ contenido: [] });
  });

  it('el texto de la firma es exactamente «by Chiguin»', () => {
    expect(FIRMA_PROGRAMA).toBe('by Chiguin');
  });

  it('la versión proviene de la configuración centralizada y es la declarada por el proyecto', () => {
    expect(VERSION_PROGRAMA).toBe(paquete.version);
    expect(VERSION_PROGRAMA).toMatch(/^\d+\.\d+\.\d+/);
    expect(leerTexto('src/configuracion/programa.js')).toContain("from '../../package.json'");
    expect(leerTexto('src/components/ui/FirmaPrograma.jsx')).not.toMatch(/\d+\.\d+\.\d+/);
  });

  it.each([
    ['visitante sin sesión', null],
    ['paciente', 'PACIENTE'],
    ['nutricionista', 'NUTRICIONISTA'],
    ['administrador', 'ADMINISTRADOR'],
  ])('aparece una única vez, con su texto exacto y la versión debajo, en la interfaz del %s', async (nombre, rol) => {
    const { container } = renderizarMarco(rol);
    await screen.findByText('Contenido de la página');

    const firmas = document.querySelectorAll('[data-firma-programa]');
    expect(firmas).toHaveLength(1);
    const firma = firmas[0];
    const autor = firma.querySelector('.firma-programa-autor');
    const version = firma.querySelector('.firma-programa-version');
    expect(autor.textContent).toBe('by Chiguin');
    expect(version.textContent).toBe(`v${paquete.version}`);
    expect(autor.compareDocumentPosition(version) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getAllByText('by Chiguin')).toHaveLength(1);
    expect(firma.parentElement).toBe(container.firstChild);
    expect(container.firstChild.lastElementChild).toBe(firma);
  });

  it('no está oculta mediante atributos ni estilos en línea', async () => {
    renderizarMarco('PACIENTE');
    await screen.findByText('Contenido de la página');

    const firma = document.querySelector('[data-firma-programa]');
    expect(firma.closest('[hidden], [aria-hidden="true"], [inert]')).toBeNull();
    expect(firma.hasAttribute('style')).toBe(false);
    expect(firma.querySelector('[hidden], [aria-hidden], [style]')).toBeNull();
  });

  it('aparece también en las páginas públicas de la aplicación completa', async () => {
    for (const ruta of ['/', '/nosotros', '/iniciar-sesion', '/ruta-inexistente']) {
      const { unmount } = renderizarEn(<App />, ruta);
      await screen.findAllByRole('heading');
      expect(document.querySelectorAll('[data-firma-programa]')).toHaveLength(1);
      expect(screen.getAllByText('by Chiguin')).toHaveLength(1);
      unmount();
    }
  });

  it('los estilos la mantienen fija en la esquina inferior derecha, visible, translúcida y sin capturar clics', () => {
    const css = leerTexto('src/estilos/firmaPrograma.css');
    const regla = bloqueDeReglaBase(css, '.firma-programa');

    expect(regla).toMatch(/position: fixed/);
    expect(regla).toMatch(/right: [\d.]+rem/);
    expect(regla).toMatch(/bottom: [\d.]+rem/);
    expect(regla).not.toMatch(/(^|[;\s])(left|top)\s*:/);
    expect(regla).not.toMatch(/display: none|visibility: hidden/);
    const opacidad = Number(regla.match(/opacity: ([\d.]+)/)[1]);
    expect(opacidad).toBeGreaterThanOrEqual(0.5);
    expect(opacidad).toBeLessThan(1);
    expect(regla).toMatch(/pointer-events: none/);
    const capa = Number(regla.match(/z-index: (\d+)/)[1]);
    expect(capa).toBeGreaterThanOrEqual(1000);
    expect(capa).toBeLessThan(2000);
    expect(regla).not.toMatch(/border: [^;]*solid|cursor: pointer/);
  });

  it('en pantallas pequeñas conserva su posición fija y solo reduce su tamaño', () => {
    const css = leerTexto('src/estilos/firmaPrograma.css');
    const movil = css.match(/@media \(max-width: 575\.98px\) \{([\s\S]*?)\n\}/)[1];

    expect(movil).toMatch(/\.firma-programa \{[^}]*right: [\d.]+rem; bottom: [\d.]+rem/);
    expect(movil).not.toMatch(/position|left:|top:|display: none/);
  });

  it('se excluye de la impresión de comprobantes y otros documentos', () => {
    const css = leerTexto('src/estilos/firmaPrograma.css');

    expect(css).toMatch(/@media print \{\s*\.firma-programa \{ display: none !important; \}\s*\}/);
  });

  it('existe un único componente, una única hoja de estilos y una única aparición del texto en el código fuente', () => {
    const fuentes = listarArchivos('src', ['.js', '.jsx']);
    const conTexto = fuentes.filter((ruta) => leerTexto(ruta).includes('by Chiguin'));
    expect(conTexto).toEqual(['src/configuracion/programa.js']);

    const usos = fuentes.filter((ruta) => /<FirmaPrograma\b/.test(leerTexto(ruta)));
    expect(usos).toEqual(['src/components/layout/MarcoAplicacion.jsx']);
    expect(leerTexto('src/components/layout/MarcoAplicacion.jsx').match(/<FirmaPrograma\s*\/>/g)).toHaveLength(1);

    const hojas = listarArchivos('src', ['.css']).filter((ruta) => /\.firma-programa\b/.test(leerTexto(ruta)));
    expect(hojas).toEqual(['src/estilos/firmaPrograma.css']);
    expect(leerTexto('src/components/ui/FirmaPrograma.jsx')).toContain("import '../../estilos/firmaPrograma.css'");
  });
});

describe('Verificación de la firma durante la compilación', () => {
  const FIRMA_VALIDA_JS = 'console.log("by Chiguin");';
  const ESTILOS_VALIDOS = '.firma-programa{position:fixed;bottom:.6rem;right:.75rem;opacity:.82}@media print{.firma-programa{display:none!important}}';

  function ejecutarGuarda({ js, css }) {
    const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-firma-'));
    fs.mkdirSync(path.join(carpeta, 'assets'));
    if (js !== undefined) fs.writeFileSync(path.join(carpeta, 'assets', 'index.js'), js);
    if (css !== undefined) fs.writeFileSync(path.join(carpeta, 'assets', 'index.css'), css);
    const resultado = spawnSync(process.execPath, [rutaDelProyecto('scripts/verificar-firma.js')], {
      env: { ...process.env, DIST_FIRMA: carpeta }, encoding: 'utf8',
    });
    fs.rmSync(carpeta, { recursive: true, force: true });
    return resultado;
  }

  it('aprueba una compilación con la firma correcta', () => {
    const resultado = ejecutarGuarda({ js: FIRMA_VALIDA_JS, css: ESTILOS_VALIDOS });

    expect(resultado.status).toBe(0);
  });

  it.each([
    ['cambia el texto', { js: 'console.log("by Otra Persona");', css: ESTILOS_VALIDOS }],
    ['desaparece la firma', { js: 'console.log("sin firma");', css: ESTILOS_VALIDOS }],
    ['se duplica el texto', { js: 'a("by Chiguin");b("by Chiguin");', css: ESTILOS_VALIDOS }],
    ['se oculta', { js: FIRMA_VALIDA_JS, css: ESTILOS_VALIDOS.replace('opacity:.82', 'display:none') }],
    ['cambia su posición a la izquierda', { js: FIRMA_VALIDA_JS, css: ESTILOS_VALIDOS.replace('right:.75rem', 'left:.75rem') }],
    ['deja de ser fija', { js: FIRMA_VALIDA_JS, css: ESTILOS_VALIDOS.replace('position:fixed', 'position:static') }],
    ['se imprime', { js: FIRMA_VALIDA_JS, css: '.firma-programa{position:fixed;bottom:.6rem;right:.75rem}' }],
    ['falta la regla de estilos', { js: FIRMA_VALIDA_JS, css: 'a{color:red}' }],
  ])('rechaza una compilación en la que %s', (descripcion, archivos) => {
    const resultado = ejecutarGuarda(archivos);

    expect(resultado.status).toBe(1);
    expect(resultado.stderr).toContain('Verificación de la firma');
  });
});
