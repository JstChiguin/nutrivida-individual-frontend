import { URLS_SERVICIOS } from '../configuracion/entorno.js';

export const SERVICIOS_DEL_ENTORNO = [
  { clave: 'autenticacion', nombre: 'Cuentas y sesiones', url: URLS_SERVICIOS.autenticacion },
  { clave: 'clinico', nombre: 'Fichas y servicios clínicos', url: URLS_SERVICIOS.clinico },
  { clave: 'agenda', nombre: 'Agenda y citas', url: URLS_SERVICIOS.agenda },
];

export async function consultarEstadoServicio(url, esperaMs, senal) {
  try {
    const respuesta = await fetch(`${url}/api/v1/estado`, {
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.any([AbortSignal.timeout(esperaMs), ...(senal ? [senal] : [])]),
    });
    const cuerpo = await respuesta.json().catch(() => null);
    if (cuerpo?.estado === 'pausada' || cuerpo?.estado === 'cuota_agotada') {
      return cuerpo.estado;
    }
    if (!respuesta.ok) {
      return 'iniciando';
    }
    return cuerpo?.estado === 'disponible' ? 'disponible' : 'iniciando';
  } catch {
    return 'sin_respuesta';
  }
}
