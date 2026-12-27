import { convertirFechaAInstante, fechaLocalISO } from './formatos.js';

export const PERIODO_SIN_LIMITES = { desde: '', hasta: '' };

function sumarDias(fechaIso, dias) {
  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  return fechaLocalISO(new Date(anio, mes - 1, dia + dias));
}

export function periodoRapido(clave, hoy) {
  if (clave === 'hoy') {
    return { desde: hoy, hasta: hoy };
  }
  if (clave === 'semana') {
    return { desde: hoy, hasta: sumarDias(hoy, 6) };
  }
  if (clave === 'anteriores') {
    return { desde: '', hasta: sumarDias(hoy, -1) };
  }
  return PERIODO_SIN_LIMITES;
}

export function parametrosDePeriodo({ desde, hasta }) {
  if (desde && hasta && desde > hasta) {
    return {};
  }
  return {
    ...(desde ? { desde: convertirFechaAInstante(desde) } : {}),
    ...(hasta ? { hasta: convertirFechaAInstante(hasta, true) } : {}),
  };
}
