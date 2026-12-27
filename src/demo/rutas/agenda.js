import { conflicto, noEncontrado, permisoDenegado, solicitudInvalida } from '../errores.js';
import { buscar, buscarPaciente, nutricionistaDelUsuario, pacienteDelUsuario } from '../consultas.js';
import { dentroDelRango, leerBooleano, paginar } from '../utilidades.js';
import { instante, texto, validar } from '../validaciones.js';
import {
  BLOQUE_MINUTOS, DIAS_SEMANA, PASO_OFERTA_MINUTOS, diaDeSemana, instanteLocal, partesLocales, seSuperponen, sumarDias, sumarMinutos,
} from '../calendario.js';

const BASE = '/api/v1';
const PUBLICO = null;
const ADMINISTRADOR = ['ADMINISTRADOR'];
const PACIENTE = ['PACIENTE'];
const GESTORES = ['ADMINISTRADOR', 'NUTRICIONISTA'];
const PAGADORES = ['PACIENTE', 'ADMINISTRADOR'];
const TODOS = ['PACIENTE', 'NUTRICIONISTA', 'ADMINISTRADOR'];
const ORIGEN = 'servicio-agenda';
const ESTADOS_ACTIVOS = ['SOLICITADA', 'CONFIRMADA'];
const TRANSICIONES = { SOLICITADA: ['CONFIRMADA', 'RECHAZADA', 'CANCELADA'], CONFIRMADA: ['CANCELADA', 'REALIZADA', 'INASISTENCIA'] };
const METODOS = ['TARJETA_SIMULADA', 'TRANSFERENCIA_SIMULADA', 'EFECTIVO_SIMULADO'];
const ANTICIPACION_HORAS = 2;
const RECORDATORIO_HORAS = 24;
const MAXIMO_DIAS = 14;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

const citaRespuesta = (datos, cita) => ({
  ...cita,
  pagada: datos.pagos.some((pago) => pago.citaId === cita.id && pago.estado === 'APROBADO_SIMULADO'),
});

function identidad(datos, usuario) {
  return {
    pacienteId: usuario.rol === 'PACIENTE' ? pacienteDelUsuario(datos, usuario).id : null,
    nutricionistaId: usuario.rol === 'NUTRICIONISTA' ? nutricionistaDelUsuario(datos, usuario).id : null,
  };
}

function citaConAcceso(datos, usuario, citaId) {
  const { pacienteId, nutricionistaId } = identidad(datos, usuario);
  const cita = buscar(datos.citas, citaId, 'No existe la cita solicitada');
  if (usuario.rol !== 'ADMINISTRADOR' && cita.pacienteId !== pacienteId && cita.nutricionistaId !== nutricionistaId) {
    throw permisoDenegado('No tiene autorización para acceder a esta cita');
  }
  return cita;
}

function exigirGestion(datos, usuario, nutricionistaId) {
  if (usuario.rol !== 'ADMINISTRADOR' && identidad(datos, usuario).nutricionistaId !== nutricionistaId) {
    throw permisoDenegado('Solo el profesional o un administrador pueden gestionar esta agenda');
  }
}

const agendaDe = (datos, nutricionistaId) => datos.agendas.find((agenda) => agenda.nutricionistaId === nutricionistaId);

function agendaExistente(datos, nutricionistaId) {
  const agenda = agendaDe(datos, nutricionistaId);
  if (!agenda) {
    throw noEncontrado('El profesional aún no tiene agenda configurada');
  }
  return agenda;
}

const citasActivas = (datos, excepto) => datos.citas.filter((cita) => ESTADOS_ACTIVOS.includes(cita.estado) && cita.id !== excepto);

function chocaConAgenda(datos, agenda, inicio, fin, excepto) {
  return agenda.bloqueos.some((bloqueo) => seSuperponen(inicio, fin, bloqueo.inicio, bloqueo.fin))
    || citasActivas(datos, excepto).some((cita) => cita.nutricionistaId === agenda.nutricionistaId && seSuperponen(inicio, fin, cita.inicio, cita.fin));
}

function ventanas(agenda, dia) {
  return agenda.horariosSemanales
    .filter((ventana) => ventana.dia === diaDeSemana(dia))
    .map((ventana) => ({ inicio: instanteLocal(dia, ventana.horaInicio), fin: instanteLocal(dia, ventana.horaFin) }));
}

function exigirHorarioReservable(datos, ahora, nutricionistaId, inicio, duracion, excepto) {
  const fin = sumarMinutos(inicio, duracion);
  if (inicio <= ahora) {
    throw solicitudInvalida('No es posible reservar en una fecha y hora pasadas');
  }
  const { minuto, segundo } = partesLocales(inicio);
  if (minuto % BLOQUE_MINUTOS !== 0 || segundo !== 0) {
    throw solicitudInvalida(`La hora debe comenzar en múltiplos de ${BLOQUE_MINUTOS} minutos`);
  }
  const agenda = agendaDe(datos, nutricionistaId);
  if (!agenda?.activa) {
    throw conflicto('El profesional no tiene agenda disponible');
  }
  if (!ventanas(agenda, partesLocales(inicio).fecha).some((ventana) => inicio >= ventana.inicio && fin <= ventana.fin)) {
    throw conflicto('El horario está fuera de la jornada de atención del profesional');
  }
  if (agenda.bloqueos.some((bloqueo) => seSuperponen(inicio, fin, bloqueo.inicio, bloqueo.fin))) {
    throw conflicto('El profesional no atiende en ese horario por un bloqueo o ausencia');
  }
  if (chocaConAgenda(datos, agenda, inicio, fin, excepto)) {
    throw conflicto('El horario seleccionado ya no está disponible');
  }
  return fin;
}

function exigirPacienteLibre(datos, pacienteId, inicio, fin, excepto) {
  if (citasActivas(datos, excepto).some((cita) => cita.pacienteId === pacienteId && seSuperponen(inicio, fin, cita.inicio, cita.fin))) {
    throw conflicto('El paciente ya tiene una cita activa que coincide con ese horario');
  }
}

function disponibilidad({ datos, variables, parametros, reloj }) {
  const servicio = buscar(datos.servicios, parametros.servicioId, 'No existe el servicio solicitado');
  validar([['fecha', /^\d{4}-\d{2}-\d{2}$/.test(parametros.fecha), 'La fecha es obligatoria']]);
  const dias = Number(parametros.dias ?? 1);
  if (dias < 1 || dias > MAXIMO_DIAS) {
    throw solicitudInvalida(`La consulta admite entre 1 y ${MAXIMO_DIAS} días`);
  }
  const agenda = agendaDe(datos, variables.nutricionistaId);
  const horariosDe = (dia) => {
    if (!agenda?.activa) {
      return [];
    }
    const libres = [];
    ventanas(agenda, dia).forEach((ventana) => {
      for (let inicio = ventana.inicio; sumarMinutos(inicio, servicio.duracionMinutos) <= ventana.fin; inicio = sumarMinutos(inicio, PASO_OFERTA_MINUTOS)) {
        const fin = sumarMinutos(inicio, servicio.duracionMinutos);
        if (inicio > reloj() && !chocaConAgenda(datos, agenda, inicio, fin)) {
          libres.push({ inicio: inicio.toISOString(), fin: fin.toISOString() });
        }
      }
    });
    return libres.sort((a, b) => a.inicio.localeCompare(b.inicio));
  };
  return { cuerpo: Array.from({ length: dias }, (_, desplazamiento) => sumarDias(parametros.fecha, desplazamiento)).map((fecha) => ({ fecha, horarios: horariosDe(fecha) })) };
}

function definirHorarios({ datos, usuario, variables, cuerpo, auditar }) {
  exigirGestion(datos, usuario, variables.nutricionistaId);
  const horarios = cuerpo.horarios;
  validar([['horarios', Array.isArray(horarios) && horarios.every((horario) => DIAS_SEMANA.includes(horario.dia)
    && HORA.test(horario.horaInicio) && HORA.test(horario.horaFin)), 'Use el formato HH:mm']]);
  horarios.forEach((horario, posicion) => {
    if (horario.horaFin <= horario.horaInicio) {
      throw solicitudInvalida('La hora de término debe ser posterior a la de inicio');
    }
    if ([horario.horaInicio, horario.horaFin].some((hora) => Number(hora.slice(3)) % BLOQUE_MINUTOS !== 0)) {
      throw solicitudInvalida(`Los horarios deben ser múltiplos de ${BLOQUE_MINUTOS} minutos`);
    }
    if (horarios.slice(posicion + 1).some((otro) => otro.dia === horario.dia && horario.horaInicio < otro.horaFin && horario.horaFin > otro.horaInicio)) {
      throw solicitudInvalida('Existen bloques horarios superpuestos el mismo día');
    }
  });
  let agenda = agendaDe(datos, variables.nutricionistaId);
  if (!agenda) {
    buscar(datos.nutricionistas, variables.nutricionistaId, 'No existe el nutricionista solicitado');
    agenda = { nutricionistaId: variables.nutricionistaId, horariosSemanales: [], bloqueos: [], activa: true };
    datos.agendas.push(agenda);
  }
  agenda.horariosSemanales = horarios;
  auditar(ORIGEN, 'agendas', agenda.nutricionistaId, 'DEFINIR_HORARIOS', usuario);
  return { cuerpo: agenda };
}

function agregarBloqueo({ datos, usuario, variables, cuerpo, nuevoId, auditar }) {
  exigirGestion(datos, usuario, variables.nutricionistaId);
  validar([
    ['motivo', texto(cuerpo.motivo, 300), 'El motivo es obligatorio'],
    ['tipo', ['BLOQUEO', 'AUSENCIA'].includes(cuerpo.tipo), 'Tipo no válido'],
  ]);
  const inicio = instante(cuerpo.inicio);
  const fin = instante(cuerpo.fin);
  if (fin <= inicio) {
    throw solicitudInvalida('El bloqueo debe terminar después de su inicio');
  }
  const agenda = agendaExistente(datos, variables.nutricionistaId);
  const afectadas = citasActivas(datos).filter((cita) => cita.nutricionistaId === agenda.nutricionistaId && seSuperponen(inicio, fin, cita.inicio, cita.fin)).length;
  if (afectadas > 0) {
    throw conflicto(`El bloqueo afecta ${afectadas} cita(s) activa(s); reprográmelas antes`);
  }
  agenda.bloqueos.push({ identificador: nuevoId('bloqueo'), inicio: inicio.toISOString(), fin: fin.toISOString(), motivo: cuerpo.motivo, tipo: cuerpo.tipo });
  auditar(ORIGEN, 'agendas', agenda.nutricionistaId, 'AGREGAR_BLOQUEO', usuario, { tipo: cuerpo.tipo });
  return { estado: 201, cuerpo: agenda };
}

function quitarBloqueo({ datos, usuario, variables, auditar }) {
  exigirGestion(datos, usuario, variables.nutricionistaId);
  const agenda = agendaExistente(datos, variables.nutricionistaId);
  const restantes = agenda.bloqueos.filter((bloqueo) => bloqueo.identificador !== variables.bloqueoId);
  if (restantes.length === agenda.bloqueos.length) {
    throw noEncontrado('No existe el bloqueo indicado');
  }
  agenda.bloqueos = restantes;
  auditar(ORIGEN, 'agendas', agenda.nutricionistaId, 'QUITAR_BLOQUEO', usuario);
  return { cuerpo: agenda };
}

function pacienteDeLaSolicitud(datos, usuario, pacienteId) {
  if (usuario.rol === 'PACIENTE') {
    return pacienteDelUsuario(datos, usuario);
  }
  if (!pacienteId?.trim()) {
    throw solicitudInvalida('El administrador debe indicar el paciente de la cita');
  }
  return buscarPaciente(datos, pacienteId);
}

function solicitarCita({ datos, usuario, cuerpo, nuevoId, reloj, auditar }) {
  validar([['motivoConsulta', texto(cuerpo.motivoConsulta, 500), 'El motivo de consulta es obligatorio']]);
  const inicio = instante(cuerpo.inicio);
  const paciente = pacienteDeLaSolicitud(datos, usuario, cuerpo.pacienteId);
  const servicio = buscar(datos.servicios, cuerpo.servicioId, 'No existe el servicio solicitado');
  const profesional = buscar(datos.nutricionistas, cuerpo.nutricionistaId, 'No existe el nutricionista solicitado');
  if (!paciente.activo) {
    throw conflicto('El paciente se encuentra desactivado');
  }
  if (!servicio.activo) {
    throw conflicto('El servicio seleccionado no está disponible');
  }
  if (!profesional.activo) {
    throw conflicto('El profesional seleccionado no está disponible');
  }
  if (!profesional.serviciosIds.includes(servicio.id)) {
    throw solicitudInvalida('El profesional no ofrece el servicio seleccionado');
  }
  const fin = exigirHorarioReservable(datos, reloj(), profesional.id, inicio, servicio.duracionMinutos);
  exigirPacienteLibre(datos, paciente.id, inicio, fin);
  const cita = {
    id: nuevoId('cita'), pacienteId: paciente.id, nombrePaciente: paciente.nombreCompleto, nutricionistaId: profesional.id,
    nombreNutricionista: profesional.nombreCompleto, servicioId: servicio.id, nombreServicio: servicio.nombre,
    duracionMinutos: servicio.duracionMinutos, precioReferencial: servicio.precioReferencial, inicio: inicio.toISOString(),
    fin: fin.toISOString(), motivoConsulta: cuerpo.motivoConsulta.trim(), estado: 'SOLICITADA',
    historialEstados: [{ evento: 'SOLICITUD', estado: 'SOLICITADA', fecha: reloj().toISOString(), usuarioId: usuario.id, detalle: cuerpo.motivoConsulta }],
  };
  datos.citas.push(cita);
  auditar(ORIGEN, 'citas', cita.id, 'SOLICITAR_CITA', usuario);
  return { estado: 201, cuerpo: citaRespuesta(datos, cita) };
}

function listarCitas({ datos, usuario, parametros }) {
  const propio = identidad(datos, usuario);
  const filtros = {
    estado: parametros.estado,
    pacienteId: propio.pacienteId ?? parametros.pacienteId,
    nutricionistaId: propio.nutricionistaId ?? parametros.nutricionistaId,
    servicioId: parametros.servicioId,
  };
  const filtradas = datos.citas.filter((cita) => Object.entries(filtros).every(([campo, valor]) => !valor || cita[campo] === valor)
    && dentroDelRango(cita.inicio, parametros.desde, parametros.hasta));
  const pagina = paginar(filtradas, parametros, 'inicio', leerBooleano(parametros.descendente, false));
  return { cuerpo: { ...pagina, contenido: pagina.contenido.map((cita) => citaRespuesta(datos, cita)) } };
}

function recordatorios({ datos, usuario, reloj }) {
  const paciente = pacienteDelUsuario(datos, usuario);
  const ahora = reloj();
  const limite = sumarMinutos(ahora, RECORDATORIO_HORAS * 60);
  return {
    cuerpo: datos.citas
      .filter((cita) => cita.pacienteId === paciente.id && cita.estado === 'CONFIRMADA' && new Date(cita.inicio) > ahora && new Date(cita.inicio) <= limite)
      .sort((a, b) => a.inicio.localeCompare(b.inicio))
      .map((cita) => ({
        citaId: cita.id, nombreServicio: cita.nombreServicio, nombreNutricionista: cita.nombreNutricionista, inicio: cita.inicio,
        minutosRestantes: Math.floor((new Date(cita.inicio) - ahora) / 60000),
      })),
  };
}

function cambiarEstado(contexto, cita, destino, evento, detalle, operacion) {
  const { datos, usuario, reloj, auditar } = contexto;
  cita.estado = destino;
  cita.historialEstados.push({ evento, estado: destino, fecha: reloj().toISOString(), usuarioId: usuario.id, detalle });
  auditar(ORIGEN, 'citas', cita.id, operacion, usuario, detalle ? { detalle } : {});
  return { cuerpo: citaRespuesta(datos, cita) };
}

function exigirTransicion(cita, destino) {
  if (!TRANSICIONES[cita.estado]?.includes(destino)) {
    throw conflicto(`No es posible pasar una cita de ${cita.estado} a ${destino}`);
  }
}

function exigirAnticipacion(ahora, cita, accion) {
  if (new Date(cita.inicio) < sumarMinutos(ahora, ANTICIPACION_HORAS * 60)) {
    throw conflicto(`Solo es posible ${accion} con al menos ${ANTICIPACION_HORAS} horas de anticipación; contacte a la clínica`);
  }
}

function confirmar(contexto) {
  const cita = citaConAcceso(contexto.datos, contexto.usuario, contexto.variables.citaId);
  exigirTransicion(cita, 'CONFIRMADA');
  const paciente = buscarPaciente(contexto.datos, cita.pacienteId);
  if (!paciente.nutricionistasAutorizados.includes(cita.nutricionistaId)) {
    paciente.nutricionistasAutorizados.push(cita.nutricionistaId);
  }
  return cambiarEstado(contexto, cita, 'CONFIRMADA', 'CONFIRMACION', null, 'CONFIRMAR_CITA');
}

function conMotivo(contexto, destino, evento, operacion) {
  validar([['motivo', texto(contexto.cuerpo.motivo, 500), 'El motivo es obligatorio']]);
  const cita = citaConAcceso(contexto.datos, contexto.usuario, contexto.variables.citaId);
  exigirTransicion(cita, destino);
  if (destino === 'CANCELADA' && contexto.usuario.rol === 'PACIENTE') {
    exigirAnticipacion(contexto.reloj(), cita, 'cancelar');
  }
  return cambiarEstado(contexto, cita, destino, evento, contexto.cuerpo.motivo, operacion);
}

function reprogramar(contexto) {
  const { datos, usuario, variables, cuerpo, reloj } = contexto;
  validar([['motivo', texto(cuerpo.motivo, 500), 'El motivo es obligatorio']]);
  const nuevoInicio = instante(cuerpo.nuevoInicio);
  const cita = citaConAcceso(datos, usuario, variables.citaId);
  if (!ESTADOS_ACTIVOS.includes(cita.estado)) {
    throw conflicto('Solo se pueden reprogramar citas solicitadas o confirmadas');
  }
  if (usuario.rol === 'PACIENTE') {
    exigirAnticipacion(reloj(), cita, 'reprogramar');
  }
  const fin = exigirHorarioReservable(datos, reloj(), cita.nutricionistaId, nuevoInicio, cita.duracionMinutos, cita.id);
  exigirPacienteLibre(datos, cita.pacienteId, nuevoInicio, fin, cita.id);
  const detalle = `${cuerpo.motivo} (anterior: ${cita.inicio})`;
  cita.inicio = nuevoInicio.toISOString();
  cita.fin = fin.toISOString();
  return cambiarEstado(contexto, cita, usuario.rol === 'PACIENTE' ? 'SOLICITADA' : cita.estado, 'REPROGRAMACION', detalle, 'REPROGRAMAR_CITA');
}

function cerrarAtencion(contexto, destino, evento, operacion) {
  const cita = citaConAcceso(contexto.datos, contexto.usuario, contexto.variables.citaId);
  exigirTransicion(cita, destino);
  if (new Date(cita.inicio) > contexto.reloj()) {
    throw conflicto('La cita aún no ha comenzado');
  }
  return cambiarEstado(contexto, cita, destino, evento, null, operacion);
}

function pagar({ datos, usuario, variables, cuerpo, nuevoId, reloj, auditar }) {
  validar([['metodo', METODOS.includes(cuerpo.metodo), 'Método no válido']]);
  const cita = citaConAcceso(datos, usuario, variables.citaId);
  if (!ESTADOS_ACTIVOS.includes(cita.estado)) {
    throw conflicto('Solo se pueden pagar citas solicitadas o confirmadas');
  }
  if (citaRespuesta(datos, cita).pagada) {
    throw conflicto('La cita ya tiene un pago aprobado');
  }
  const ahora = reloj().toISOString();
  const aprobado = !cuerpo.simularRechazo;
  const id = nuevoId('pago');
  const pago = {
    id, citaId: cita.id, pacienteId: cita.pacienteId, monto: cita.precioReferencial,
    estado: aprobado ? 'APROBADO_SIMULADO' : 'RECHAZADO_SIMULADO', metodo: cuerpo.metodo,
    comprobante: aprobado ? { numero: `NV-DEMO-${id.slice(-4)}`, emitidoEn: ahora, glosa: 'COMPROBANTE FICTICIO - PAGO SIMULADO SIN VALOR TRIBUTARIO' } : null,
    creadoEn: ahora, simulado: true,
  };
  datos.pagos.push(pago);
  auditar(ORIGEN, 'pagos', pago.id, 'PAGO_SIMULADO', usuario, { citaId: cita.id, estado: pago.estado });
  return { estado: 201, cuerpo: pago };
}

const pagoSolicitado = (datos, pagoId) => buscar(datos.pagos, pagoId, 'No existe el pago solicitado');

function consultarPago({ datos, usuario, variables }) {
  const pago = pagoSolicitado(datos, variables.pagoId);
  if (usuario.rol !== 'ADMINISTRADOR' && pago.pacienteId !== pacienteDelUsuario(datos, usuario).id) {
    throw permisoDenegado('No tiene autorización para consultar este pago');
  }
  return { cuerpo: pago };
}

function listarPagos({ datos, parametros }, pacienteId) {
  const filtrados = datos.pagos.filter((pago) => (!pacienteId || pago.pacienteId === pacienteId)
    && (!parametros.estado || pago.estado === parametros.estado)
    && dentroDelRango(pago.creadoEn, parametros.desde, parametros.hasta));
  return { cuerpo: paginar(filtrados, parametros, 'creadoEn', true) };
}

function anularPago({ datos, usuario, variables, auditar }) {
  const pago = pagoSolicitado(datos, variables.pagoId);
  if (pago.estado !== 'APROBADO_SIMULADO') {
    throw conflicto('Solo se pueden anular pagos aprobados');
  }
  pago.estado = 'ANULADO';
  auditar(ORIGEN, 'pagos', pago.id, 'ANULAR_PAGO_SIMULADO', usuario);
  return { cuerpo: pago };
}

const citasDelReporte = ({ datos, parametros }) => datos.citas.filter((cita) => dentroDelRango(cita.inicio, parametros.desde, parametros.hasta)
  && (!parametros.nutricionistaId || cita.nutricionistaId === parametros.nutricionistaId));

function agrupar(elementos, clave) {
  const grupos = new Map();
  elementos.forEach((elemento) => grupos.set(clave(elemento), [...(grupos.get(clave(elemento)) ?? []), elemento]));
  return [...grupos];
}

const porCantidad = (campoCantidad, campoNombre) => (a, b) => b[campoCantidad] - a[campoCantidad] || a[campoNombre].localeCompare(b[campoNombre]);

function atencionesPorNutricionista(contexto) {
  const contar = (citas, estado) => citas.filter((cita) => cita.estado === estado).length;
  return {
    cuerpo: agrupar(citasDelReporte(contexto), (cita) => cita.nutricionistaId).map(([nutricionistaId, citas]) => ({
      nutricionistaId, nombreNutricionista: citas[0].nombreNutricionista, total: citas.length,
      realizadas: contar(citas, 'REALIZADA'), inasistencias: contar(citas, 'INASISTENCIA'), canceladas: contar(citas, 'CANCELADA'),
    })).sort(porCantidad('total', 'nombreNutricionista')),
  };
}

export const rutasAgenda = [
  ['GET', `${BASE}/agendas/:nutricionistaId`, GESTORES, ({ datos, usuario, variables }) => {
    exigirGestion(datos, usuario, variables.nutricionistaId);
    return { cuerpo: agendaExistente(datos, variables.nutricionistaId) };
  }],
  ['PUT', `${BASE}/agendas/:nutricionistaId/horarios`, GESTORES, definirHorarios],
  ['POST', `${BASE}/agendas/:nutricionistaId/bloqueos`, GESTORES, agregarBloqueo],
  ['DELETE', `${BASE}/agendas/:nutricionistaId/bloqueos/:bloqueoId`, GESTORES, quitarBloqueo],
  ['GET', `${BASE}/agendas/:nutricionistaId/disponibilidad`, PUBLICO, disponibilidad],
  ['POST', `${BASE}/citas`, PAGADORES, solicitarCita],
  ['GET', `${BASE}/citas`, TODOS, listarCitas],
  ['GET', `${BASE}/citas/recordatorios`, PACIENTE, recordatorios],
  ['GET', `${BASE}/citas/:citaId`, TODOS, ({ datos, usuario, variables }) => ({ cuerpo: citaRespuesta(datos, citaConAcceso(datos, usuario, variables.citaId)) })],
  ['PATCH', `${BASE}/citas/:citaId/confirmacion`, GESTORES, confirmar],
  ['PATCH', `${BASE}/citas/:citaId/rechazo`, GESTORES, (contexto) => conMotivo(contexto, 'RECHAZADA', 'RECHAZO', 'RECHAZAR_CITA')],
  ['PATCH', `${BASE}/citas/:citaId/cancelacion`, TODOS, (contexto) => conMotivo(contexto, 'CANCELADA', 'CANCELACION', 'CANCELAR_CITA')],
  ['PATCH', `${BASE}/citas/:citaId/reprogramacion`, TODOS, reprogramar],
  ['PATCH', `${BASE}/citas/:citaId/atencion-realizada`, GESTORES, (contexto) => cerrarAtencion(contexto, 'REALIZADA', 'ATENCION_REALIZADA', 'ATENCION_REALIZADA')],
  ['PATCH', `${BASE}/citas/:citaId/inasistencia`, GESTORES, (contexto) => cerrarAtencion(contexto, 'INASISTENCIA', 'INASISTENCIA', 'REGISTRAR_INASISTENCIA')],
  ['POST', `${BASE}/citas/:citaId/pagos`, PAGADORES, pagar],
  ['GET', `${BASE}/citas/:citaId/pagos`, PAGADORES, ({ datos, usuario, variables }) => {
    const cita = citaConAcceso(datos, usuario, variables.citaId);
    return { cuerpo: datos.pagos.filter((pago) => pago.citaId === cita.id).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)) };
  }],
  ['GET', `${BASE}/pagos`, ADMINISTRADOR, (contexto) => listarPagos(contexto)],
  ['GET', `${BASE}/pagos/propios`, PACIENTE, (contexto) => listarPagos(contexto, pacienteDelUsuario(contexto.datos, contexto.usuario).id)],
  ['GET', `${BASE}/pagos/:pagoId`, PAGADORES, consultarPago],
  ['PATCH', `${BASE}/pagos/:pagoId/anulacion`, ADMINISTRADOR, anularPago],
  ['GET', `${BASE}/reportes/citas-por-estado`, ADMINISTRADOR, (contexto) => ({
    cuerpo: agrupar(citasDelReporte(contexto), (cita) => cita.estado).map(([estado, citas]) => ({ estado, cantidad: citas.length })).sort((a, b) => a.estado.localeCompare(b.estado)),
  })],
  ['GET', `${BASE}/reportes/atenciones-por-nutricionista`, ADMINISTRADOR, atencionesPorNutricionista],
  ['GET', `${BASE}/reportes/servicios-mas-solicitados`, ADMINISTRADOR, (contexto) => ({
    cuerpo: agrupar(citasDelReporte(contexto), (cita) => cita.servicioId)
      .map(([servicioId, citas]) => ({ servicioId, nombreServicio: citas[0].nombreServicio, solicitudes: citas.length }))
      .sort(porCantidad('solicitudes', 'nombreServicio'))
      .slice(0, Math.max(1, Math.min(Number(contexto.parametros.limite ?? 5), 50))),
  })],
  ['GET', `${BASE}/reportes/actividad-agenda`, ADMINISTRADOR, (contexto) => ({
    cuerpo: agrupar(citasDelReporte(contexto), (cita) => partesLocales(new Date(cita.inicio)).fecha)
      .map(([fecha, citas]) => ({ fecha, citas: citas.length })).sort((a, b) => a.fecha.localeCompare(b.fecha)),
  })],
  ['GET', `${BASE}/reportes/eventos-de-citas`, ADMINISTRADOR, (contexto) => ({
    cuerpo: agrupar(citasDelReporte(contexto).flatMap((cita) => cita.historialEstados), (cambio) => cambio.evento)
      .map(([evento, cambios]) => ({ evento, cantidad: cambios.length })).sort(porCantidad('cantidad', 'evento')),
  })],
  ['GET', `${BASE}/reportes/pacientes-atendidos`, ADMINISTRADOR, (contexto) => {
    const realizadas = citasDelReporte(contexto).filter((cita) => cita.estado === 'REALIZADA');
    return { cuerpo: { pacientes: new Set(realizadas.map((cita) => cita.pacienteId)).size, atenciones: realizadas.length } };
  }],
];
