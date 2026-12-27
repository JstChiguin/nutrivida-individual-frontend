export function esCitaVencida(cita, ahora = new Date()) {
  const activa = cita.estado === 'SOLICITADA' || cita.estado === 'CONFIRMADA';
  return activa && new Date(cita.inicio).getTime() < ahora.getTime();
}
