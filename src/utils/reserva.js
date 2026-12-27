export const AVISO_RESERVA = 'Para reservar tu hora necesitas una cuenta de paciente. Al ingresar continuarás con la reserva que elegiste.';

export function esDestinoDeReserva(ruta) {
  return typeof ruta === 'string' && ruta.startsWith('/mis-citas/nueva');
}
