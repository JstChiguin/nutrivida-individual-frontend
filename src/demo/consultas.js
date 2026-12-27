import { noEncontrado, permisoDenegado } from './errores.js';

export function buscar(lista, id, mensaje) {
  const elemento = lista.find((candidato) => candidato.id === id);
  if (!elemento) {
    throw noEncontrado(mensaje);
  }
  return elemento;
}

export function pacienteDelUsuario(datos, usuario) {
  const paciente = datos.pacientes.find((candidato) => candidato.usuarioId === usuario.id);
  if (!paciente) {
    throw noEncontrado('El usuario no tiene un perfil de paciente');
  }
  return paciente;
}

export function nutricionistaDelUsuario(datos, usuario) {
  const nutricionista = datos.nutricionistas.find((candidato) => candidato.usuarioId === usuario.id);
  if (!nutricionista) {
    throw noEncontrado('El usuario no tiene un perfil de nutricionista');
  }
  return nutricionista;
}

export const buscarPaciente = (datos, id) => buscar(datos.pacientes, id, 'No existe el paciente solicitado');

export function validarLecturaClinica(datos, usuario, pacienteId) {
  const paciente = buscarPaciente(datos, pacienteId);
  const esPropio = usuario.rol === 'PACIENTE' && paciente.usuarioId === usuario.id;
  const profesional = usuario.rol === 'NUTRICIONISTA' ? datos.nutricionistas.find((candidato) => candidato.usuarioId === usuario.id) : null;
  if (esPropio || (profesional?.activo && paciente.nutricionistasAutorizados.includes(profesional.id))) {
    return paciente;
  }
  throw permisoDenegado('No tiene autorización para acceder a la información de este paciente');
}

export function validarEscrituraClinica(datos, usuario, pacienteId) {
  const paciente = buscarPaciente(datos, pacienteId);
  if (usuario.rol !== 'NUTRICIONISTA') {
    throw permisoDenegado('Solo un nutricionista puede registrar información clínica');
  }
  const nutricionista = nutricionistaDelUsuario(datos, usuario);
  if (!nutricionista.activo || !paciente.nutricionistasAutorizados.includes(nutricionista.id)) {
    throw permisoDenegado('No tiene autorización para registrar información de este paciente');
  }
  return { paciente, nutricionista };
}
