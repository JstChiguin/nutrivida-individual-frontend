import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Inicio from '../src/components/paginas/Inicio.jsx';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn() },
}));

function enlaces(contenedor) {
  return within(contenedor).getAllByRole('link').map((enlace) => enlace.getAttribute('href'));
}

describe('Página de inicio simplificada', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('presenta el hero con el título, la descripción, la ilustración local y los dos accesos', () => {
    renderizarEn(<Inicio />);

    expect(screen.getByRole('heading', { level: 1, name: 'Tu bienestar comienza aquí' })).toBeTruthy();
    expect(screen.getByText(/Atención nutricional personalizada, profesionales especializados/)).toBeTruthy();
    const imagen = screen.getByRole('img', { name: /ensalada saludable/ });
    expect(imagen.getAttribute('src')).not.toMatch(/^https?:/);
    expect(imagen.getAttribute('srcset')).toMatch(/480w.*768w.*1200w/);
    expect(imagen.getAttribute('width')).toBe('1402');
    expect(imagen.getAttribute('height')).toBe('1122');
    expect(screen.getByRole('link', { name: 'Crear mi cuenta' }).getAttribute('href')).toBe('/registro');
    expect(screen.getByRole('link', { name: 'Ver servicios' }).getAttribute('href')).toBe('/servicios');
  });

  it('no consulta el backend ni muestra listados que pertenecen a otras páginas', () => {
    renderizarEn(<Inicio />);

    expect(clinicoApi.listarServicios).not.toHaveBeenCalled();
    expect(clinicoApi.listarNutricionistas).not.toHaveBeenCalled();
    expect(screen.queryByText(/minutos ·/)).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Aprende a comer mejor' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Reserva en línea' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Da el primer paso hacia una vida saludable' })).toBeNull();
  });

  it('ofrece tres accesos directos compactos a servicios, nutricionistas y contacto', () => {
    renderizarEn(<Inicio />);

    const seccion = screen.getByRole('heading', { name: '¿Cómo podemos ayudarte?' }).closest('section');
    const titulos = within(seccion).getAllByRole('heading', { level: 3 }).map((titulo) => titulo.textContent);
    expect(titulos).toEqual(['Servicios', 'Nutricionistas', 'Contacto']);
    expect(enlaces(seccion)).toEqual(['/servicios', '/nutricionistas', '/contacto']);
  });

  it('presenta el recorrido numerado con sus cuatro pasos y los enlaces para visitantes', () => {
    renderizarEn(<Inicio />);

    const pasos = screen.getByRole('heading', { name: 'Tu atención, paso a paso' }).closest('section');
    const titulos = within(pasos).getAllByRole('heading', { level: 3 }).map((titulo) => titulo.textContent);
    expect(titulos).toEqual([
      'Conoce nuestros servicios',
      'Selecciona tu nutricionista',
      'Reserva tu atención',
      'Realiza tu seguimiento nutricional',
    ]);
    expect(enlaces(pasos)).toEqual(['/servicios', '/nutricionistas', '/registro', '/iniciar-sesion']);
  });

  it.each([
    ['PACIENTE', ['/servicios', '/nutricionistas', '/mis-citas/nueva', '/seguimiento']],
    ['NUTRICIONISTA', ['/servicios', '/nutricionistas', '/servicios', '/pacientes']],
    ['ADMINISTRADOR', ['/servicios', '/nutricionistas', '/servicios', '/administracion']],
  ])('adapta los enlaces del recorrido al rol %s', (rol, esperados) => {
    guardarSesionDePrueba(rol);
    renderizarEn(<Inicio />);

    const pasos = screen.getByRole('heading', { name: 'Tu atención, paso a paso' }).closest('section');
    expect(enlaces(pasos)).toEqual(esperados);
  });

  it.each([
    ['PACIENTE', 'Reservar una cita', '/mis-citas/nueva'],
    ['NUTRICIONISTA', 'Ir a mi agenda', '/agenda'],
    ['ADMINISTRADOR', 'Ir a administración', '/administracion'],
  ])('el botón principal del hero respeta el rol %s', (rol, texto, ruta) => {
    guardarSesionDePrueba(rol);
    renderizarEn(<Inicio />);

    expect(screen.getByRole('link', { name: texto }).getAttribute('href')).toBe(ruta);
  });

  it('conserva las tres preguntas frecuentes y su apertura', async () => {
    renderizarEn(<Inicio />);

    ['¿Cómo puedo solicitar una cita?', '¿Puedo ver los servicios antes de registrarme?', '¿Dónde reviso mis citas y mi seguimiento?']
      .forEach((pregunta) => expect(screen.getByText(pregunta)).toBeTruthy());
    const detalle = screen.getByText('¿Cómo puedo solicitar una cita?').closest('details');
    expect(detalle.open).toBe(false);

    await userEvent.click(screen.getByText('¿Cómo puedo solicitar una cita?'));

    expect(detalle.open).toBe(true);
  });

  it('no inventa cifras, testimonios ni certificaciones', () => {
    const { container } = renderizarEn(<Inicio />);

    expect(container.textContent).not.toMatch(/\d+\s*(\+|%)|pacientes atendidos|testimonio|certificad|acreditad|valoraci/i);
  });
});

describe('Aparición suave de las secciones', () => {
  let observadores;

  class ObservadorFalso {
    constructor(devolucion) {
      this.devolucion = devolucion;
      this.observados = [];
      this.desconectado = false;
      observadores.push(this);
    }

    observe(elemento) { this.observados.push(elemento); }

    unobserve() {}

    disconnect() { this.desconectado = true; }
  }

  beforeEach(() => {
    sessionStorage.clear();
    observadores = [];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('oculta las secciones fuera de pantalla y las muestra al entrar en el área visible', () => {
    vi.stubGlobal('IntersectionObserver', ObservadorFalso);
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5000, bottom: 5400, left: 0, right: 100, width: 100, height: 400 });
    const { container } = renderizarEn(<Inicio />);

    const secciones = container.querySelectorAll('[data-aparicion]');
    expect(secciones.length).toBe(3);
    secciones.forEach((seccion) => expect(seccion.classList.contains('inicio-oculto')).toBe(true));

    act(() => observadores[0].devolucion([{ isIntersecting: true, target: secciones[0] }]));

    expect(secciones[0].classList.contains('inicio-visible')).toBe(true);
    expect(secciones[1].classList.contains('inicio-visible')).toBe(false);
  });

  it('no oculta lo que ya está en pantalla al cargar', () => {
    vi.stubGlobal('IntersectionObserver', ObservadorFalso);
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 10, bottom: 300, left: 0, right: 100, width: 100, height: 290 });
    const { container } = renderizarEn(<Inicio />);

    expect(container.querySelectorAll('.inicio-oculto').length).toBe(0);
  });

  it('con preferencia de reducir el movimiento no ejecuta ninguna animación de aparición', () => {
    vi.stubGlobal('IntersectionObserver', ObservadorFalso);
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })));
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5000, bottom: 5400, left: 0, right: 100, width: 100, height: 400 });
    const { container } = renderizarEn(<Inicio />);

    expect(observadores).toHaveLength(0);
    expect(container.querySelectorAll('.inicio-oculto').length).toBe(0);
  });

  it('libera el observador al salir de la página', () => {
    vi.stubGlobal('IntersectionObserver', ObservadorFalso);
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5000, bottom: 5400, left: 0, right: 100, width: 100, height: 400 });
    const { unmount } = renderizarEn(<Inicio />);

    unmount();

    expect(observadores[0].desconectado).toBe(true);
  });
});
