const RUTA_INTERNA = /^\/api\/(v1\/)?internos(\/|$)/;
const CABECERAS_A_RETIRAR = ['x-nutrivida-pasarela', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-forwarded-prefix', 'x-real-ip', 'cf-connecting-ip'];
const ESPERA_ESTADO_MS = 12000;
const ESPERA_SOLICITUD_MS = 55000;

const CABECERAS_RESPUESTA = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  'Cache-Control': 'no-store',
};

function respuestaJson(estado, cuerpo, extras = {}) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json', ...CABECERAS_RESPUESTA, ...extras },
  });
}

function servicioNoDisponible() {
  return respuestaJson(503, {
    estado: 503,
    codigo: 'SERVICIO_NO_DISPONIBLE',
    mensaje: 'El servicio no está disponible temporalmente. Intente nuevamente.',
  }, { 'Retry-After': '10' });
}

function esRutaInterna(ruta) {
  try {
    return RUTA_INTERNA.test(decodeURIComponent(ruta).replace(/\/{2,}/g, '/').toLowerCase());
  } catch {
    return true;
  }
}

function falloDelProveedor(respuesta) {
  const esJson = (respuesta.headers.get('content-type') ?? '').includes('json');
  return !esJson && (respuesta.status === 429 || respuesta.status >= 502);
}

function cuotaAgotada(entorno) {
  return String(entorno.DEMOSTRACION_CUOTA_AGOTADA ?? '').toLowerCase() === 'true';
}

function demostracionPausada(entorno) {
  return String(entorno.DEMOSTRACION_PAUSADA ?? '').toLowerCase() === 'true';
}

function origenDelServicio(entorno, servicio) {
  const direccion = entorno[`URL_${servicio.toUpperCase()}`];
  if (!direccion || !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(direccion)) {
    return null;
  }
  return direccion;
}

export function crearPasarela(servicio) {
  return async function atender(contexto) {
    const { request: solicitud, env: entorno } = contexto;
    const entrada = new URL(solicitud.url);
    const prefijo = `/${servicio}`;
    const ruta = entrada.pathname.slice(prefijo.length) || '/';

    if (entrada.pathname === prefijo || entrada.pathname === `${prefijo}/`) {
      return contexto.next();
    }
    if (esRutaInterna(ruta)) {
      return respuestaJson(404, { estado: 404, codigo: 'NO_ENCONTRADO', mensaje: 'Recurso no encontrado' });
    }
    if (cuotaAgotada(entorno)) {
      return respuestaJson(503, ruta === '/api/v1/estado'
        ? { estado: 'cuota_agotada' }
        : { estado: 503, codigo: 'CUOTA_AGOTADA', mensaje: 'La cuota gratuita de la demostración se agotó. Vuelve a intentarlo más tarde.' },
      { 'Retry-After': '3600' });
    }
    if (demostracionPausada(entorno)) {
      const esEstadoPausado = ruta === '/api/v1/estado';
      return respuestaJson(503, esEstadoPausado
        ? { estado: 'pausada' }
        : { estado: 503, codigo: 'DEMOSTRACION_PAUSADA', mensaje: 'La demostración está en pausa. Vuelve a intentarlo más tarde.' },
      { 'Retry-After': '3600' });
    }
    const origen = origenDelServicio(entorno, servicio);
    const secreto = entorno.SECRETO_PASARELA;
    if (!origen || !secreto) {
      return servicioNoDisponible();
    }

    const cabeceras = new Headers(solicitud.headers);
    CABECERAS_A_RETIRAR.forEach((nombre) => cabeceras.delete(nombre));
    cabeceras.set('X-Nutrivida-Pasarela', secreto);
    cabeceras.set('X-Forwarded-For', solicitud.headers.get('cf-connecting-ip') ?? '');
    cabeceras.set('X-Forwarded-Proto', 'https');
    cabeceras.set('X-Forwarded-Host', entrada.host);
    cabeceras.set('X-Forwarded-Prefix', prefijo);

    const conCuerpo = !['GET', 'HEAD'].includes(solicitud.method);
    const esEstado = ruta === '/api/v1/estado';
    try {
      const respuesta = await fetch(`${origen}${ruta}${entrada.search}`, {
        method: solicitud.method,
        headers: cabeceras,
        body: conCuerpo ? solicitud.body : undefined,
        redirect: 'manual',
        signal: AbortSignal.timeout(esEstado ? ESPERA_ESTADO_MS : ESPERA_SOLICITUD_MS),
      });
      if (falloDelProveedor(respuesta)) {
        return esEstado ? respuestaJson(503, { estado: 'iniciando' }, { 'Retry-After': '10' }) : servicioNoDisponible();
      }
      const resultado = new Response(respuesta.body, respuesta);
      Object.entries(CABECERAS_RESPUESTA).forEach(([nombre, valor]) => resultado.headers.set(nombre, valor));
      return resultado;
    } catch {
      return esEstado ? respuestaJson(503, { estado: 'iniciando' }, { 'Retry-After': '10' }) : servicioNoDisponible();
    }
  };
}
