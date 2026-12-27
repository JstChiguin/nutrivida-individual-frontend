import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { PARAMETROS_PREPARACION } from '../src/configuracion/entorno.js';
import { olvidarDisponibilidad, usePreparacionEntorno } from '../src/hooks/usePreparacionEntorno.js';
import { consultarEstadoServicio } from '../src/servicios/estadoServiciosApi.js';
import PantallaPreparacion from '../src/components/ui/PantallaPreparacion.jsx';

function respuestaEstado(ok, estado) {
  return Promise.resolve({ ok, status: ok ? 200 : 503, json: () => Promise.resolve({ estado }) });
}

const parametrosOriginales = { ...PARAMETROS_PREPARACION };

describe('Preparación del entorno demostrativo', () => {
  beforeEach(() => {
    olvidarDisponibilidad();
    Object.assign(PARAMETROS_PREPARACION, { esperaConsultaMs: 200, tiempoTotalMs: 400, intervalosMs: [20] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.assign(PARAMETROS_PREPARACION, parametrosOriginales);
  });

  it('interpreta la respuesta real de cada servicio sin exponer detalles', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuestaEstado(true, 'disponible')));
    expect(await consultarEstadoServicio('http://servicio', 200)).toBe('disponible');
    vi.stubGlobal('fetch', vi.fn(() => respuestaEstado(false, 'iniciando')));
    expect(await consultarEstadoServicio('http://servicio', 200)).toBe('iniciando');
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('red'))));
    expect(await consultarEstadoServicio('http://servicio', 200)).toBe('sin_respuesta');
  });

  it('consulta sin credenciales ni caché el estado de los tres servicios', async () => {
    const peticion = vi.fn(() => respuestaEstado(true, 'disponible'));
    vi.stubGlobal('fetch', peticion);

    const { result } = renderHook(() => usePreparacionEntorno(true));
    await waitFor(() => expect(result.current.fase).toBe('listo'));

    expect(peticion).toHaveBeenCalledTimes(3);
    peticion.mock.calls.forEach(([direccion, opciones]) => {
      expect(direccion).toMatch(/\/api\/v1\/estado$/);
      expect(opciones.credentials).toBe('omit');
      expect(opciones.cache).toBe('no-store');
    });
    expect(Object.values(result.current.estados)).toEqual(['disponible', 'disponible', 'disponible']);
  });

  it('no repite la consulta de los servicios que ya están disponibles', async () => {
    let llamadasAutenticacion = 0;
    vi.stubGlobal('fetch', vi.fn((direccion) => {
      if (direccion.includes(':8081')) {
        llamadasAutenticacion += 1;
        return respuestaEstado(llamadasAutenticacion > 1, llamadasAutenticacion > 1 ? 'disponible' : 'iniciando');
      }
      return respuestaEstado(true, 'disponible');
    }));
    const { result } = renderHook(() => usePreparacionEntorno(true));

    await waitFor(() => expect(result.current.fase).toBe('listo'));

    expect(llamadasAutenticacion).toBe(2);
  });

  it('termina con tiempo agotado en lugar de consultar indefinidamente y permite reintentar', async () => {
    const peticion = vi.fn(() => respuestaEstado(false, 'iniciando'));
    vi.stubGlobal('fetch', peticion);
    const { result } = renderHook(() => usePreparacionEntorno(true));

    await waitFor(() => expect(result.current.fase).toBe('agotado'), { timeout: 3000 });
    const llamadasAlAgotar = peticion.mock.calls.length;
    await new Promise((continuar) => setTimeout(continuar, 150));
    expect(peticion.mock.calls.length).toBe(llamadasAlAgotar);

    act(() => result.current.reintentar());
    expect(result.current.fase).toBe('comprobando');
    await waitFor(() => expect(peticion.mock.calls.length).toBeGreaterThan(llamadasAlAgotar));
  });

  it('muestra el estado real de cada servicio, avisa que es una demostración y conserva el reintento accesible', async () => {
    const alReintentar = vi.fn();
    render(
      <MemoryRouter>
        <PantallaPreparacion
          estados={{ autenticacion: 'disponible', clinico: 'iniciando', agenda: 'sin_respuesta' }}
          fase="agotado"
          segundos={75}
          alReintentar={alReintentar}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('todavía no responde');
    expect(screen.getByText(/datos ficticios/)).toBeTruthy();
    const lista = screen.getByRole('list', { name: 'Estado de los servicios' });
    expect(lista.textContent).toContain('Cuentas y sesiones');
    expect(lista.textContent).toContain('Disponible');
    expect(lista.textContent).toContain('Iniciando');
    expect(lista.textContent).toContain('Aún sin respuesta');
    expect(screen.queryByText(/%/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(alReintentar).toHaveBeenCalledTimes(1);
  });

  it('informa el tiempo de espera real mientras se prepara y ofrece volver al inicio', () => {
    render(
      <MemoryRouter>
        <PantallaPreparacion
          estados={{ autenticacion: 'iniciando', clinico: 'pendiente', agenda: 'pendiente' }}
          fase="comprobando"
          segundos={75}
          alReintentar={() => {}}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Esperando desde hace 1:15/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('0 de 3 servicios disponibles.');
    expect(screen.getByRole('status').textContent).not.toContain('1:15');
    expect(screen.getByRole('link', { name: /volver al inicio/i }).getAttribute('href')).toBe('/');
  });
});

describe('Estados diferenciados de la demostración', () => {
  beforeEach(() => {
    olvidarDisponibilidad();
    Object.assign(PARAMETROS_PREPARACION, { esperaConsultaMs: 200, tiempoTotalMs: 400, intervalosMs: [20] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.assign(PARAMETROS_PREPARACION, parametrosOriginales);
  });

  it('reconoce la pausa y la cuota agotada aunque la respuesta sea 503', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuestaEstado(false, 'pausada')));
    expect(await consultarEstadoServicio('http://servicio', 200)).toBe('pausada');
    vi.stubGlobal('fetch', vi.fn(() => respuestaEstado(false, 'cuota_agotada')));
    expect(await consultarEstadoServicio('http://servicio', 200)).toBe('cuota_agotada');
  });

  it('detiene la espera y no sigue consultando cuando la demostración está en pausa', async () => {
    const peticion = vi.fn(() => respuestaEstado(false, 'pausada'));
    vi.stubGlobal('fetch', peticion);
    const { result } = renderHook(() => usePreparacionEntorno(true));
    await waitFor(() => expect(result.current.fase).toBe('pausada'));
    const llamadas = peticion.mock.calls.length;
    await new Promise((resolver) => setTimeout(resolver, 100));
    expect(peticion.mock.calls.length).toBe(llamadas);
  });

  it('detiene la espera cuando la cuota gratuita se agotó', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuestaEstado(false, 'cuota_agotada')));
    const { result } = renderHook(() => usePreparacionEntorno(true));
    await waitFor(() => expect(result.current.fase).toBe('cuota'));
  });

  it('muestra textos distintos para iniciando, suspendida, cuota agotada y no disponible', () => {
    const estados = { autenticacion: 'pausada', clinico: 'pausada', agenda: 'pausada' };
    const dibujar = (fase) => render(
      <MemoryRouter><PantallaPreparacion estados={estados} fase={fase} segundos={5} alReintentar={() => null} /></MemoryRouter>,
    );
    const vistas = {};
    for (const fase of ['comprobando', 'pausada', 'cuota', 'agotado']) {
      const { unmount } = dibujar(fase);
      vistas[fase] = screen.getByRole('heading', { level: 1 }).textContent;
      unmount();
    }
    expect(new Set(Object.values(vistas)).size).toBe(4);
    expect(vistas.pausada).toMatch(/suspendida/);
    expect(vistas.cuota).toMatch(/cuota/);
    expect(vistas.agotado).toMatch(/todavía no responde/);
  });
});
