import { lazy } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import MarcoAplicacion from '../src/components/layout/MarcoAplicacion.jsx';
import LimiteDeErrores from '../src/components/ui/LimiteDeErrores.jsx';
import { ErrorDeAplicacion } from '../src/components/ui/ErrorDePagina.jsx';
import { ProveedorAutenticacion } from '../src/contexto/ProveedorAutenticacion.jsx';

function PaginaQueFalla() {
  throw new Error('Fallo de renderizado ficticio');
}

const PaginaDiferidaRota = lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module')));

function Aplicacion({ inicial }) {
  return (
    <MemoryRouter initialEntries={[inicial]}>
      <ProveedorAutenticacion>
        <Routes>
          <Route element={<MarcoAplicacion />}>
            <Route index element={<h1>Página sana de inicio</h1>} />
            <Route path="rota" element={<PaginaQueFalla />} />
            <Route path="diferida-rota" element={<PaginaDiferidaRota />} />
          </Route>
        </Routes>
      </ProveedorAutenticacion>
    </MemoryRouter>
  );
}

function verificarMarcoIntacto() {
  expect(document.querySelectorAll('header.encabezado-principal')).toHaveLength(1);
  expect(document.querySelectorAll('footer.pie-pagina')).toHaveLength(1);
  expect(document.querySelectorAll('[data-firma-programa]')).toHaveLength(1);
}

describe('Contención de errores de visualización', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    ['un componente que falla al renderizar', '/rota'],
    ['un módulo diferido que no se puede descargar', '/diferida-rota'],
  ])('ante %s muestra un aviso y conserva encabezado, pie de página y firma', async (descripcion, ruta) => {
    render(<Aplicacion inicial={ruta} />);

    const aviso = await screen.findByRole('alert');
    expect(aviso.textContent).toContain('No pudimos cargar esta página');
    expect(screen.getByRole('button', { name: 'Recargar la página' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toBeTruthy();
    verificarMarcoIntacto();
  });

  it('la navegación a otra página se recupera del aviso sin recargar', async () => {
    render(<Aplicacion inicial="/rota" />);
    await screen.findByRole('alert');

    await userEvent.click(screen.getByRole('link', { name: 'Ir al inicio' }));

    expect(await screen.findByRole('heading', { name: 'Página sana de inicio' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    verificarMarcoIntacto();
  });

  it('el botón Recargar la página vuelve a pedir la aplicación al navegador', async () => {
    const recargar = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload: recargar });
    render(<Aplicacion inicial="/rota" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Recargar la página' }));

    expect(recargar).toHaveBeenCalledTimes(1);
  });

  it('el límite de la raíz muestra un aviso mínimo si falla toda la aplicación', () => {
    render(
      <LimiteDeErrores fallback={<ErrorDeAplicacion />}>
        <PaginaQueFalla />
      </LimiteDeErrores>,
    );

    expect(screen.getByRole('alert').textContent).toContain('NutriVida no pudo iniciarse');
    expect(screen.getByRole('button', { name: 'Recargar la página' })).toBeTruthy();
  });

  it('el límite deja pasar a los hijos sanos sin alterarlos', () => {
    render(<LimiteDeErrores fallback={<p>fallo</p>}><p>contenido sano</p></LimiteDeErrores>);

    expect(screen.getByText('contenido sano')).toBeTruthy();
    expect(screen.queryByText('fallo')).toBeNull();
  });
});
