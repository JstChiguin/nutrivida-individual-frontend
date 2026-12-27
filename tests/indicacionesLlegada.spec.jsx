import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import IndicacionesLlegada from '../src/components/paginas/IndicacionesLlegada.jsx';
import { consultarRuta, formatearDuracion, urlDeRuta } from '../src/utils/rutas.js';
import { calcularDistanciaKm, enlaceIndicaciones, formatearDistancia } from '../src/utils/geografia.js';

const CLINICA = { latitud: -33.044541, longitud: -71.615485 };

function simularGeolocalizacion(implementacion) {
  Object.defineProperty(window.navigator, 'geolocation', { value: implementacion, configurable: true });
}

describe('Utilidades geográficas', () => {
  it('calcula la distancia entre dos puntos de Valparaíso y Viña del Mar', () => {
    const kilometros = calcularDistanciaKm(CLINICA, { latitud: -33.0245, longitud: -71.5518 });
    expect(kilometros).toBeGreaterThan(5);
    expect(kilometros).toBeLessThan(7);
  });

  it('la distancia entre un punto y sí mismo es cero', () => {
    expect(calcularDistanciaKm(CLINICA, CLINICA)).toBeCloseTo(0, 5);
  });

  it('formatea metros y kilómetros en español', () => {
    expect(formatearDistancia(0.35)).toBe('350 m');
    expect(formatearDistancia(6.24)).toBe('6,2 km');
  });

  it('genera el enlace de indicaciones con y sin origen', () => {
    expect(enlaceIndicaciones(CLINICA)).toBe('https://www.openstreetmap.org/directions?route=%3B-33.044541%2C-71.615485');
    expect(enlaceIndicaciones(CLINICA, { latitud: 1, longitud: 2 })).toContain('route=1%2C2%3B-33.044541%2C-71.615485');
  });
});

const RESPUESTA_RUTA = {
  code: 'Ok',
  routes: [{ distance: 1234, duration: 900, geometry: { coordinates: [[-71.62, -33.05], [-71.6155, -33.0445]] } }],
};

function respuestaJson(datos, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(datos) });
}

function Contenedor({ alRuta = () => {} }) {
  const [origen, setOrigen] = useState(null);
  const [marcando, setMarcando] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOrigen({ latitud: -33.05, longitud: -71.62, fuente: 'mapa' })}>simular clic en el mapa</button>
      <IndicacionesLlegada destino={CLINICA} origen={origen} onOrigen={setOrigen} marcando={marcando} onMarcando={setMarcando} onRuta={alRuta} />
    </>
  );
}

describe('Cliente de rutas', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('construye la URL con longitud antes que latitud y el perfil elegido', () => {
    const origen = { latitud: -33.05, longitud: -71.62 };
    expect(urlDeRuta(origen, CLINICA, 'pie')).toBe('https://routing.openstreetmap.de/routed-foot/route/v1/driving/-71.62,-33.05;-71.615485,-33.044541?overview=full&geometries=geojson');
    expect(urlDeRuta(origen, CLINICA, 'auto')).toContain('/routed-car/');
    expect(() => urlDeRuta(origen, CLINICA, 'vuelo')).toThrow();
  });

  it('convierte la geometría a latitud y longitud y entrega distancia y duración', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuestaJson(RESPUESTA_RUTA)));
    const ruta = await consultarRuta({ latitud: -33.05, longitud: -71.62 }, CLINICA, 'pie');
    expect(ruta.distanciaMetros).toBe(1234);
    expect(ruta.duracionSegundos).toBe(900);
    expect(ruta.coordenadas[0]).toEqual([-33.05, -71.62]);
  });

  it('distingue la ausencia de recorrido de la indisponibilidad del servicio', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuestaJson({ code: 'NoRoute' })));
    await expect(consultarRuta({ latitud: 0, longitud: 0 }, CLINICA, 'auto')).rejects.toMatchObject({ codigo: 'SIN_RUTA' });
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('red'))));
    await expect(consultarRuta({ latitud: 0, longitud: 0 }, CLINICA, 'auto')).rejects.toMatchObject({ codigo: 'NO_DISPONIBLE' });
    vi.stubGlobal('fetch', vi.fn(() => respuestaJson({}, false)));
    await expect(consultarRuta({ latitud: 0, longitud: 0 }, CLINICA, 'auto')).rejects.toMatchObject({ codigo: 'NO_DISPONIBLE' });
  });

  it('un tiempo de espera agotado se informa como servicio no disponible y aborta la consulta', async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal('fetch', vi.fn((_url, opciones) => new Promise((_exito, fallo) => {
        opciones.signal.addEventListener('abort', () => fallo(new DOMException('abortado', 'AbortError')));
      })));
      const resultado = consultarRuta({ latitud: -33.05, longitud: -71.62 }, CLINICA, 'pie').catch((error) => error);

      await vi.advanceTimersByTimeAsync(10001);

      expect(await resultado).toMatchObject({ codigo: 'NO_DISPONIBLE' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('una cancelación solicitada por quien consulta no se trata como error del servicio', async () => {
    const controlador = new AbortController();
    vi.stubGlobal('fetch', vi.fn((_url, opciones) => new Promise((_exito, fallo) => {
      opciones.signal.addEventListener('abort', () => fallo(new DOMException('abortado', 'AbortError')));
    })));
    const resultado = consultarRuta({ latitud: -33.05, longitud: -71.62 }, CLINICA, 'auto', { senal: controlador.signal }).catch((error) => error);

    controlador.abort();

    expect(await resultado).toMatchObject({ codigo: 'CANCELADA' });
  });

  it('formatea la duración en minutos y horas', () => {
    expect(formatearDuracion(20)).toBe('menos de 1 min');
    expect(formatearDuracion(900)).toBe('15 min');
    expect(formatearDuracion(3600)).toBe('1 h');
    expect(formatearDuracion(3900)).toBe('1 h 5 min');
  });
});

describe('Indicaciones para llegar', () => {
  afterEach(() => {
    delete window.navigator.geolocation;
    vi.unstubAllGlobals();
  });

  it('no solicita la ubicación hasta que la persona pulsa el botón y ofrece siempre la alternativa', () => {
    const obtener = vi.fn();
    simularGeolocalizacion({ getCurrentPosition: obtener });
    render(<Contenedor />);

    expect(obtener).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Ver indicaciones en OpenStreetMap' }).getAttribute('rel')).toContain('noopener');
  });

  it('con permiso concedido avisa del envío externo y solo consulta tras pulsar calcular', async () => {
    const consulta = vi.fn(() => respuestaJson(RESPUESTA_RUTA));
    vi.stubGlobal('fetch', consulta);
    const alRuta = vi.fn();
    simularGeolocalizacion({ getCurrentPosition: (exito) => exito({ coords: { latitude: -33.0245, longitude: -71.5518 } }) });
    render(<Contenedor alRuta={alRuta} />);

    await userEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));

    expect(await screen.findByText(/en línea recta de la clínica/)).toBeTruthy();
    expect(screen.getByText(/se envían a routing\.openstreetmap\.de/)).toBeTruthy();
    expect(consulta).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));

    expect(await screen.findByText(/tiempo estimado/)).toBeTruthy();
    expect(screen.getByText(/1,2 km/)).toBeTruthy();
    expect(consulta).toHaveBeenCalledTimes(1);
    expect(alRuta).toHaveBeenLastCalledWith(expect.objectContaining({ distanciaMetros: 1234 }));
  });

  it('permite cambiar entre recorrido a pie y en automóvil y recalcula', async () => {
    const consulta = vi.fn(() => respuestaJson(RESPUESTA_RUTA));
    vi.stubGlobal('fetch', consulta);
    render(<Contenedor />);

    await userEvent.click(screen.getByRole('button', { name: 'simular clic en el mapa' }));
    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));
    await screen.findByText(/tiempo estimado/);
    await userEvent.click(screen.getByRole('radio', { name: 'En automóvil' }));

    await waitFor(() => expect(consulta).toHaveBeenCalledTimes(2));
    expect(consulta.mock.calls[0][0]).toContain('routed-foot');
    expect(consulta.mock.calls[1][0]).toContain('routed-car');
  });

  it('muestra carga, luego el error del proveedor y conserva la alternativa externa y el reintento', async () => {
    let rechazar;
    vi.stubGlobal('fetch', vi.fn(() => new Promise((_resolver, rechazo) => { rechazar = rechazo; })));
    render(<Contenedor />);

    await userEvent.click(screen.getByRole('button', { name: 'simular clic en el mapa' }));
    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));
    expect(screen.getByText('Calculando recorrido…')).toBeTruthy();

    rechazar(new TypeError('sin red'));

    expect(await screen.findByText(/servicio de rutas no está disponible/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Abrir ruta en OpenStreetMap' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver indicaciones en OpenStreetMap' })).toBeTruthy();
  });

  it('limpiar el recorrido quita el origen y la ruta', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuestaJson(RESPUESTA_RUTA)));
    const alRuta = vi.fn();
    render(<Contenedor alRuta={alRuta} />);

    await userEvent.click(screen.getByRole('button', { name: 'simular clic en el mapa' }));
    await userEvent.click(screen.getByRole('button', { name: 'Calcular recorrido' }));
    await screen.findByText(/tiempo estimado/);
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar recorrido' }));

    expect(screen.queryByText(/tiempo estimado/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Calcular recorrido' })).toBeNull();
    expect(alRuta).toHaveBeenLastCalledWith(null);
  });

  it('con permiso denegado no usa la ubicación y ofrece marcar la partida en el mapa', async () => {
    simularGeolocalizacion({ getCurrentPosition: (_exito, error) => error({ code: 1 }) });
    render(<Contenedor />);

    await userEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));

    expect(await screen.findByText(/porque no diste permiso/)).toBeTruthy();
    expect(screen.queryByText(/en línea recta/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' }));
    expect(screen.getByText(/Haz clic en el mapa/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver indicaciones en OpenStreetMap' })).toBeTruthy();
  });

  it('si el dispositivo no ofrece geolocalización informa y mantiene las alternativas', async () => {
    simularGeolocalizacion(undefined);
    render(<Contenedor />);

    await userEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));

    expect(await screen.findByText(/No fue posible obtener tu ubicación/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Marcar mi partida en el mapa' })).toBeTruthy();
  });

  it('un error de posición distinto de la denegación se informa como no disponible', async () => {
    simularGeolocalizacion({ getCurrentPosition: (_exito, error) => error({ code: 2 }) });
    render(<Contenedor />);

    await userEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));

    expect(await screen.findByText(/No fue posible obtener tu ubicación/)).toBeTruthy();
  });
});
