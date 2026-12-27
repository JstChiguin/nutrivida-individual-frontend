import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import App from '../src/App.jsx';
import paquete from '../package.json';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { renderizarEn, crearUsuario } from './ayudas.jsx';

vi.mock('../src/components/paginas/MapaReferencial.jsx', () => {
  throw new Error('Failed to fetch dynamically imported module: MapaReferencial');
});
vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn(), enviarSolicitudContacto: vi.fn() },
}));

describe('Contacto cuando el mapa no puede cargarse', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    clinicoApi.enviarSolicitudContacto.mockResolvedValue({ id: 'solicitud-ficticia' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mantiene encabezado, formulario, dirección, pie de página y firma, e informa que el mapa no está disponible', async () => {
    renderizarEn(<App />, '/contacto');

    expect(await screen.findByRole('heading', { level: 1, name: 'Contáctanos' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Formulario de Consulta' })).toBeTruthy();
    expect(await screen.findByText(/El mapa no está disponible en este momento/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: '¿Dónde estamos?' })).toBeTruthy();
    expect(screen.getAllByText('Plaza Sotomayor, Valparaíso').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('header.encabezado-principal')).toHaveLength(1);
    expect(document.querySelectorAll('footer.pie-pagina')).toHaveLength(1);
    expect(document.querySelector('[data-firma-programa]').textContent).toBe(`by Chiguinv${paquete.version}`);
    expect(document.querySelector('[role="alert"].nv-error-pagina')).toBeNull();
  });

  it('el formulario sigue validando y enviando sin el mapa', async () => {
    const usuario = crearUsuario();
    renderizarEn(<App />, '/contacto');
    await screen.findByText(/El mapa no está disponible en este momento/);

    await usuario.click(screen.getByRole('button', { name: /Enviar Mensaje/i }));
    expect(screen.getByText('El nombre es obligatorio')).toBeTruthy();
    expect(clinicoApi.enviarSolicitudContacto).not.toHaveBeenCalled();

    await usuario.type(screen.getByLabelText(/Nombre completo/), 'Consulta Prueba Demo');
    await usuario.type(screen.getByLabelText(/Correo electrónico/), 'evidencia.contacto@example.com');
    await usuario.selectOptions(screen.getByLabelText(/Motivo de consulta/), 'metabolica');
    await usuario.type(screen.getByLabelText(/^Mensaje/), 'Consulta ficticia para comprobar el envío.');
    await usuario.click(screen.getByLabelText(/Acepto el uso y tratamiento confidencial/));
    await usuario.click(screen.getByRole('button', { name: /Enviar Mensaje/i }));

    expect(await screen.findByText('¡Mensaje recibido con éxito!')).toBeTruthy();
    expect(clinicoApi.enviarSolicitudContacto).toHaveBeenCalledTimes(1);
  });
});
