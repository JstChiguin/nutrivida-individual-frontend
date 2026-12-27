export const PROVEEDOR_RUTAS = {
  nombre: 'routing.openstreetmap.de (FOSSGIS, OpenStreetMap)',
  base: 'https://routing.openstreetmap.de',
};

export const MODOS_RECORRIDO = {
  pie: { etiqueta: 'A pie', perfil: 'routed-foot' },
  auto: { etiqueta: 'En automóvil', perfil: 'routed-car' },
};

const TIEMPO_LIMITE_MS = 10000;

export class ErrorRuta extends Error {
  constructor(codigo, mensaje) {
    super(mensaje);
    this.codigo = codigo;
  }
}

export function urlDeRuta(origen, destino, modo) {
  const perfil = MODOS_RECORRIDO[modo]?.perfil;
  if (!perfil) {
    throw new ErrorRuta('MODO_INVALIDO', 'El modo de recorrido no es válido.');
  }
  const puntos = `${origen.longitud},${origen.latitud};${destino.longitud},${destino.latitud}`;
  return `${PROVEEDOR_RUTAS.base}/${perfil}/route/v1/driving/${puntos}?overview=full&geometries=geojson`;
}

export async function consultarRuta(origen, destino, modo, { senal } = {}) {
  const url = urlDeRuta(origen, destino, modo);
  const controlador = new AbortController();
  let agotado = false;
  const temporizador = setTimeout(() => {
    agotado = true;
    controlador.abort();
  }, TIEMPO_LIMITE_MS);
  const cancelar = () => controlador.abort();
  senal?.addEventListener('abort', cancelar);

  try {
    const respuesta = await fetch(url, {
      signal: controlador.signal,
      credentials: 'omit',
      referrerPolicy: 'strict-origin-when-cross-origin',
      headers: { Accept: 'application/json' },
    });
    const datos = await respuesta.json().catch(() => null);
    if (datos?.code === 'NoRoute') {
      throw new ErrorRuta('SIN_RUTA', 'No se encontró un recorrido entre ambos puntos.');
    }
    const ruta = datos?.routes?.[0];
    if (!respuesta.ok || datos?.code !== 'Ok' || !ruta?.geometry?.coordinates?.length) {
      throw new ErrorRuta('NO_DISPONIBLE', 'El servicio de rutas no está disponible en este momento.');
    }
    return {
      distanciaMetros: ruta.distance,
      duracionSegundos: Number.isFinite(ruta.duration) ? ruta.duration : null,
      coordenadas: ruta.geometry.coordinates.map(([longitud, latitud]) => [latitud, longitud]),
    };
  } catch (error) {
    if (error instanceof ErrorRuta) {
      throw error;
    }
    if (senal?.aborted && !agotado) {
      throw new ErrorRuta('CANCELADA', 'Solicitud cancelada.');
    }
    throw new ErrorRuta('NO_DISPONIBLE', 'El servicio de rutas no está disponible en este momento.');
  } finally {
    clearTimeout(temporizador);
    senal?.removeEventListener('abort', cancelar);
  }
}

export function formatearDuracion(segundos) {
  const minutos = Math.round(segundos / 60);
  if (minutos < 1) {
    return 'menos de 1 min';
  }
  if (minutos < 60) {
    return `${minutos} min`;
  }
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}
