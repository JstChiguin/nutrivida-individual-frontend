export class ErrorDemo extends Error {
  constructor(estado, codigo, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

export const solicitudInvalida = (mensaje) => new ErrorDemo(400, 'SOLICITUD_INVALIDA', mensaje);
export const noAutenticado = () => new ErrorDemo(401, 'NO_AUTENTICADO', 'Debe iniciar sesión para acceder');
export const permisoDenegado = (mensaje = 'No tiene permisos para realizar esta operación') => new ErrorDemo(403, 'PERMISO_DENEGADO', mensaje);
export const noEncontrado = (mensaje) => new ErrorDemo(404, 'RECURSO_NO_ENCONTRADO', mensaje);
export const conflicto = (mensaje) => new ErrorDemo(409, 'CONFLICTO_DE_NEGOCIO', mensaje);
