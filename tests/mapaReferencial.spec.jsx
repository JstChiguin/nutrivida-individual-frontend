import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const registro = vi.hoisted(() => ({
  mapa: null,
  capa: null,
  marcadores: [],
  polilineas: [],
}));

vi.mock('leaflet/dist/leaflet.css', () => ({}));
vi.mock('leaflet', () => {
  const crearMapa = () => {
    const manejadores = {};
    const mapa = {
      manejadores,
      contenedor: document.createElement('div'),
      setView: vi.fn(() => mapa),
      fitBounds: vi.fn(),
      getContainer: () => mapa.contenedor,
      on: vi.fn((evento, funcion) => { manejadores[evento] = funcion; }),
      off: vi.fn((evento) => { delete manejadores[evento]; }),
      remove: vi.fn(),
    };
    registro.mapa = mapa;
    return mapa;
  };
  const L = {
    map: vi.fn(crearMapa),
    tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
    divIcon: vi.fn((opciones) => opciones),
    marker: vi.fn((posicion, opciones) => {
      const marcador = { posicion, opciones, addTo: vi.fn(() => marcador), bindPopup: vi.fn(() => marcador) };
      registro.marcadores.push(marcador);
      return marcador;
    }),
    layerGroup: vi.fn(() => {
      const capa = { addTo: vi.fn(() => capa), clearLayers: vi.fn() };
      registro.capa = capa;
      return capa;
    }),
    polyline: vi.fn((coordenadas, opciones) => {
      const linea = { coordenadas, opciones, addTo: vi.fn(() => linea), getBounds: vi.fn(() => ({ de: 'ruta' })) };
      registro.polilineas.push(linea);
      return linea;
    }),
    latLngBounds: vi.fn((a, b) => ({ a, b })),
  };
  return { default: L };
});

const { default: MapaReferencial } = await import('../src/components/paginas/MapaReferencial.jsx');

const RUTA_POR_CALLES = {
  code: 'Ok',
  routes: [{
    distance: 760,
    duration: 610,
    geometry: { coordinates: [[-71.62, -33.05], [-71.618, -33.05], [-71.618, -33.047], [-71.6155, -33.0445]] },
  }],
};

function clicEnMapa(latitud, longitud) {
  act(() => registro.mapa.manejadores.click({ latlng: { lat: latitud, lng: longitud } }));
}

describe('Mapa referencial con recorrido real', () => {
  beforeEach(() => {
    registro.marcadores.length = 0;
    registro.polilineas.length = 0;
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(RUTA_POR_CALLES) })));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('mantiene la clínica en Plaza Sotomayor con sus coordenadas referenciales', () => {
    render(<MapaReferencial />);

    expect(screen.getByText('Plaza Sotomayor, Valparaíso')).toBeTruthy();
    expect(registro.mapa.setView).toHaveBeenCalledWith([-33.038352, -71.628823], 16);
    expect(registro.marcadores).toHaveLength(1);
  });

  it('al marcar la partida en el mapa dibuja el origen y ajusta la vista a ambos puntos sin trazar ruta aún', async () => {
    render(<MapaReferencial />);

    await userEvent.click(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' }));
    expect(registro.mapa.contenedor.classList.contains('mapa-marcando')).toBe(true);
    clicEnMapa(-33.05, -71.62);

    expect(registro.mapa.contenedor.classList.contains('mapa-marcando')).toBe(false);
    expect(registro.marcadores).toHaveLength(2);
    expect(registro.marcadores[1].posicion).toEqual([-33.05, -71.62]);
    expect(registro.polilineas).toHaveLength(0);
    expect(registro.mapa.fitBounds).toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('dibuja la geometría devuelta por el proveedor, con tramos por calles y no una recta entre dos puntos', async () => {
    render(<MapaReferencial />);
    await userEvent.click(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' }));
    clicEnMapa(-33.05, -71.62);

    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));
    await screen.findByText(/tiempo estimado/);

    const linea = registro.polilineas.at(-1);
    expect(linea.coordenadas).toEqual([[-33.05, -71.62], [-33.05, -71.618], [-33.047, -71.618], [-33.0445, -71.6155]]);
    expect(linea.coordenadas.length).toBeGreaterThan(2);
    expect(linea.opciones.color).toBe('#1d4ed8');
    expect(registro.mapa.fitBounds).toHaveBeenLastCalledWith({ de: 'ruta' }, { padding: [40, 40] });
    expect(fetch.mock.calls[0][0]).toContain('/route/v1/driving/-71.62,-33.05;-71.628823,-33.038352');
  });

  it('un nuevo punto de partida descarta la ruta anterior', async () => {
    render(<MapaReferencial />);
    await userEvent.click(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' }));
    clicEnMapa(-33.05, -71.62);
    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));
    await screen.findByText(/tiempo estimado/);
    const trazadas = registro.polilineas.length;

    await userEvent.click(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' }));
    clicEnMapa(-33.046, -71.617);

    expect(screen.queryByText(/tiempo estimado/)).toBeNull();
    expect(registro.polilineas).toHaveLength(trazadas);
    expect(screen.getByRole('button', { name: 'Calcular recorrido' })).toBeTruthy();
  });

  it('limpiar el recorrido borra marcador y línea y devuelve la vista a la clínica', async () => {
    render(<MapaReferencial />);
    await userEvent.click(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' }));
    clicEnMapa(-33.05, -71.62);
    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));
    await screen.findByText(/tiempo estimado/);

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar recorrido' }));

    expect(registro.capa.clearLayers).toHaveBeenCalled();
    expect(registro.mapa.setView).toHaveBeenLastCalledWith([-33.038352, -71.628823], 16);
    expect(screen.queryByRole('radio', { name: 'A pie' })).toBeNull();
  });

  it('si el proveedor falla no dibuja ninguna línea y mantiene el origen', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('sin red'))));
    render(<MapaReferencial />);
    await userEvent.click(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' }));
    clicEnMapa(-33.05, -71.62);

    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));

    expect(await screen.findByText(/servicio de rutas no está disponible/)).toBeTruthy();
    expect(registro.polilineas).toHaveLength(0);
    expect(registro.marcadores).toHaveLength(2);
  });

  it('libera el mapa al desmontar', () => {
    const { unmount } = render(<MapaReferencial />);
    const mapa = registro.mapa;

    unmount();

    expect(mapa.remove).toHaveBeenCalled();
  });
});
