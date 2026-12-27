import { conflicto, permisoDenegado, solicitudInvalida } from '../errores.js';
import { buscar } from '../consultas.js';
import { contieneTexto, leerBooleano, paginar } from '../utilidades.js';
import { correo, fechaPasada, rutValido, telefono, texto, validar } from '../validaciones.js';
import { PREFIJO_TOKEN, USUARIOS_DEMOSTRACION } from '../sesiones.js';

const ADMINISTRADOR = ['ADMINISTRADOR'];
const ROLES_ASIGNABLES = ['PACIENTE', 'NUTRICIONISTA', 'ADMINISTRADOR'];
const BASE = '/api/v1';

const usuarioSolicitado = ({ datos, variables }) => buscar(datos.usuarios, variables.usuarioId, 'No existe el usuario solicitado');

function exigirCorreoLibre(datos, direccion, propio) {
  if (datos.usuarios.some((usuario) => usuario.correo === direccion && usuario.id !== propio)) {
    throw conflicto('Ya existe un usuario registrado con ese correo');
  }
}

function iniciarDemostracion({ datos, cuerpo, reloj, auditar }) {
  validar([['rol', ROLES_ASIGNABLES.includes(cuerpo.rol), 'Rol no válido']]);
  const usuario = buscar(datos.usuarios, USUARIOS_DEMOSTRACION[cuerpo.rol], 'No existe el usuario solicitado');
  if (!usuario.activo) {
    throw permisoDenegado('La cuenta se encuentra desactivada');
  }
  usuario.ultimoAcceso = reloj().toISOString();
  auditar('servicio-autenticacion', 'sesiones', usuario.id, 'INICIO_SESION', usuario, { rol: usuario.rol });
  return { estado: 201, cuerpo: { token: `${PREFIJO_TOKEN}${cuerpo.rol}`, tipo: 'Bearer', expiraEnSegundos: 3600, usuario } };
}

function listarUsuarios({ datos, parametros }) {
  const filtrados = datos.usuarios.filter((usuario) => contieneTexto(usuario, parametros.texto, ['nombreCompleto', 'correo'])
    && (!parametros.rol || usuario.rol === parametros.rol)
    && (parametros.activo === undefined || usuario.activo === leerBooleano(parametros.activo)));
  const campo = ['correo', 'nombreCompleto', 'rol', 'activo', 'ultimoAcceso'].includes(parametros.ordenarPor) ? parametros.ordenarPor : 'creadoEn';
  return { cuerpo: paginar(filtrados, parametros, campo, leerBooleano(parametros.descendente, true)) };
}

function crearUsuario({ datos, usuario: responsable, cuerpo, nuevoId, reloj, auditar }) {
  validar([
    ['nombreCompleto', texto(cuerpo.nombreCompleto, 120, 3), 'El nombre debe tener entre 3 y 120 caracteres'],
    ['correo', correo(cuerpo.correo), 'Correo no válido'],
    ['rol', ROLES_ASIGNABLES.includes(cuerpo.rol), 'Rol no válido'],
    ['rut', rutValido(cuerpo.rut), 'El RUT no es válido (formato 12345678-5)'],
    ['telefono', telefono(cuerpo.telefono), 'El teléfono debe tener entre 8 y 12 dígitos'],
    ['fechaNacimiento', fechaPasada(cuerpo.fechaNacimiento, reloj()), 'Debe ser una fecha pasada'],
  ]);
  const traeDatosDePaciente = Boolean(cuerpo.rut?.trim() || cuerpo.telefono || cuerpo.fechaNacimiento);
  if (traeDatosDePaciente && cuerpo.rol !== 'PACIENTE') {
    throw solicitudInvalida('Los datos de paciente solo se admiten al crear usuarios con rol PACIENTE');
  }
  if (traeDatosDePaciente && !cuerpo.rut?.trim()) {
    throw solicitudInvalida('El RUT es obligatorio para crear el perfil de un paciente');
  }
  const direccion = cuerpo.correo.trim().toLowerCase();
  exigirCorreoLibre(datos, direccion);
  const rut = cuerpo.rut?.trim().toUpperCase() || null;
  if (rut && datos.pacientes.some((paciente) => paciente.rut === rut)) {
    throw conflicto('Ya existe un paciente registrado con ese RUT');
  }
  const nuevo = {
    id: nuevoId('usuario'), correo: direccion, nombreCompleto: cuerpo.nombreCompleto.trim(), rol: cuerpo.rol,
    activo: cuerpo.activo ?? true, creadoEn: reloj().toISOString(), ultimoAcceso: null,
  };
  datos.usuarios.push(nuevo);
  if (rut) {
    datos.pacientes.push({
      id: nuevoId('paciente'), usuarioId: nuevo.id, nombreCompleto: nuevo.nombreCompleto, rut, correo: nuevo.correo,
      telefono: cuerpo.telefono ?? null, fechaNacimiento: cuerpo.fechaNacimiento ?? null, sexo: null, direccion: null,
      activo: true, nutricionistasAutorizados: [], creadoEn: nuevo.creadoEn,
    });
  }
  auditar('servicio-autenticacion', 'usuarios', nuevo.id, 'CREAR_USUARIO', responsable, { rol: nuevo.rol });
  return { estado: 201, cuerpo: nuevo };
}

function actualizarUsuario(contexto) {
  const { datos, cuerpo, usuario: responsable, auditar } = contexto;
  validar([
    ['nombreCompleto', texto(cuerpo.nombreCompleto, 120, 3), 'El nombre debe tener entre 3 y 120 caracteres'],
    ['correo', correo(cuerpo.correo), 'Correo no válido'],
  ]);
  const existente = usuarioSolicitado(contexto);
  const direccion = cuerpo.correo.trim().toLowerCase();
  exigirCorreoLibre(datos, direccion, existente.id);
  Object.assign(existente, { nombreCompleto: cuerpo.nombreCompleto.trim(), correo: direccion });
  auditar('servicio-autenticacion', 'usuarios', existente.id, 'ACTUALIZAR_USUARIO', responsable);
  return { cuerpo: existente };
}

function aplicarEstado(contexto, activo) {
  const { variables, usuario: responsable, auditar } = contexto;
  validar([['activo', typeof activo === 'boolean', 'no debe ser nulo']]);
  if (!activo && variables.usuarioId === responsable.id) {
    throw solicitudInvalida('No puede desactivar su propia cuenta');
  }
  const existente = usuarioSolicitado(contexto);
  existente.activo = activo;
  auditar('servicio-autenticacion', 'usuarios', existente.id, activo ? 'ACTIVAR_USUARIO' : 'DESACTIVAR_USUARIO', responsable);
  return existente;
}

function cambiarRol(contexto) {
  const { cuerpo, variables, usuario: responsable, auditar } = contexto;
  validar([['rol', ROLES_ASIGNABLES.includes(cuerpo.rol), 'Rol no válido']]);
  if (variables.usuarioId === responsable.id) {
    throw solicitudInvalida('No puede modificar su propio rol');
  }
  const existente = usuarioSolicitado(contexto);
  const rolAnterior = existente.rol;
  existente.rol = cuerpo.rol;
  auditar('servicio-autenticacion', 'usuarios', existente.id, 'CAMBIAR_ROL', responsable, { rolAnterior, rolNuevo: cuerpo.rol });
  return { cuerpo: existente };
}

export const rutasAutenticacion = [
  ['POST', `${BASE}/demostracion/sesiones`, null, iniciarDemostracion],
  ['DELETE', `${BASE}/demostracion/sesiones/actual`, null, () => ({ estado: 204, cuerpo: null })],
  ['POST', `${BASE}/autenticacion/cerrar-sesion`, null, () => ({ estado: 204, cuerpo: null })],
  ['GET', `${BASE}/usuarios`, ADMINISTRADOR, listarUsuarios],
  ['GET', `${BASE}/usuarios/:usuarioId`, ADMINISTRADOR, (contexto) => ({ cuerpo: usuarioSolicitado(contexto) })],
  ['POST', `${BASE}/usuarios`, ADMINISTRADOR, crearUsuario],
  ['PUT', `${BASE}/usuarios/:usuarioId`, ADMINISTRADOR, actualizarUsuario],
  ['PATCH', `${BASE}/usuarios/:usuarioId/estado`, ADMINISTRADOR, (contexto) => ({ cuerpo: aplicarEstado(contexto, contexto.cuerpo.activo) })],
  ['PATCH', `${BASE}/usuarios/:usuarioId/rol`, ADMINISTRADOR, cambiarRol],
  ['DELETE', `${BASE}/usuarios/:usuarioId`, ADMINISTRADOR, (contexto) => {
    aplicarEstado(contexto, false);
    return { estado: 204, cuerpo: null };
  }],
];
