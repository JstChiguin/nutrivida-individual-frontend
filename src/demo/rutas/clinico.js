import { conflicto, noEncontrado, permisoDenegado, solicitudInvalida } from '../errores.js';
import { buscar, buscarPaciente, nutricionistaDelUsuario, pacienteDelUsuario, validarEscrituraClinica, validarLecturaClinica } from '../consultas.js';
import { contieneTexto, dentroDelRango, leerBooleano, paginar } from '../utilidades.js';
import {
  correo, fechaPasada, instante, listaDeTextos, listaOpcionalDeTextos, numeroEntre, numeroOpcionalEntre, rutValido, telefono, texto,
  textoOpcional, validar,
} from '../validaciones.js';
import { BLOQUE_MINUTOS, partesLocales } from '../calendario.js';

const BASE = '/api/v1';
const PUBLICO = null;
const ADMINISTRADOR = ['ADMINISTRADOR'];
const NUTRICIONISTA = ['NUTRICIONISTA'];
const PACIENTE = ['PACIENTE'];
const CLINICOS = ['NUTRICIONISTA', 'PACIENTE'];
const ORIGEN = 'servicio-clinico';

const servicioSolicitado = ({ datos, variables }) => buscar(datos.servicios, variables.servicioId, 'No existe el servicio solicitado');
const profesionalSolicitado = ({ datos, variables }) => buscar(datos.nutricionistas, variables.nutricionistaId, 'No existe el nutricionista solicitado');

function exigirEstado(cuerpo) {
  validar([['activo', typeof cuerpo.activo === 'boolean', 'no debe ser nulo']]);
  return cuerpo.activo;
}

const limpiar = (valor) => (valor?.trim() ? valor.trim() : null);

function leerServicio({ datos, cuerpo }, propio) {
  validar([
    ['nombre', texto(cuerpo.nombre, 100, 3), 'El nombre debe tener entre 3 y 100 caracteres'],
    ['descripcion', texto(cuerpo.descripcion, 500), 'La descripción es obligatoria'],
    ['categoria', texto(cuerpo.categoria, 60), 'La categoría es obligatoria'],
    ['duracionMinutos', numeroEntre(cuerpo.duracionMinutos, 15, 180), 'Debe estar entre 15 y 180 minutos'],
    ['precioReferencial', numeroEntre(cuerpo.precioReferencial, 0, 1000000), 'Debe estar entre 0 y 1000000'],
    ['dirigidoA', textoOpcional(cuerpo.dirigidoA, 600), 'Máximo 600 caracteres'],
    ['incluye', listaOpcionalDeTextos(cuerpo.incluye, 160) && (cuerpo.incluye?.length ?? 0) <= 12, 'Máximo 12 elementos'],
    ['desarrollo', textoOpcional(cuerpo.desarrollo, 1000), 'Máximo 1000 caracteres'],
    ['preparacion', textoOpcional(cuerpo.preparacion, 600), 'Máximo 600 caracteres'],
  ]);
  if (cuerpo.duracionMinutos % BLOQUE_MINUTOS !== 0) {
    throw solicitudInvalida(`La duración debe ser múltiplo de ${BLOQUE_MINUTOS} minutos`);
  }
  const nombre = cuerpo.nombre.trim();
  if (datos.servicios.some((servicio) => servicio.id !== propio && servicio.nombre.toLowerCase() === nombre.toLowerCase())) {
    throw conflicto('Ya existe un servicio con ese nombre');
  }
  const ficha = {};
  ['dirigidoA', 'desarrollo', 'preparacion'].forEach((campo) => {
    if (cuerpo[campo] !== undefined && cuerpo[campo] !== null) {
      ficha[campo] = limpiar(cuerpo[campo]);
    }
  });
  if (cuerpo.incluye) {
    ficha.incluye = cuerpo.incluye.map((elemento) => elemento.trim());
  }
  return {
    nombre, descripcion: cuerpo.descripcion, categoria: cuerpo.categoria, duracionMinutos: cuerpo.duracionMinutos,
    precioReferencial: cuerpo.precioReferencial, ...ficha,
  };
}

function listarServicios({ datos, parametros }) {
  const soloActivos = leerBooleano(parametros.soloActivos, true);
  const filtrados = datos.servicios.filter((servicio) => contieneTexto(servicio, parametros.texto, ['nombre', 'descripcion'])
    && (!parametros.categoria || servicio.categoria === parametros.categoria)
    && (!soloActivos || servicio.activo));
  const campo = ['categoria', 'duracionMinutos', 'precioReferencial'].includes(parametros.ordenarPor) ? parametros.ordenarPor : 'nombre';
  return { cuerpo: paginar(filtrados, parametros, campo, leerBooleano(parametros.descendente, false)) };
}

function crearServicio(contexto) {
  const { datos, usuario, nuevoId, auditar } = contexto;
  const nuevo = { id: nuevoId('servicio'), dirigidoA: null, incluye: [], desarrollo: null, preparacion: null, ...leerServicio(contexto), activo: true };
  datos.servicios.push(nuevo);
  auditar(ORIGEN, 'servicios', nuevo.id, 'CREAR_SERVICIO', usuario);
  return { estado: 201, cuerpo: nuevo };
}

function actualizarServicio(contexto) {
  const existente = servicioSolicitado(contexto);
  Object.assign(existente, leerServicio(contexto, existente.id));
  contexto.auditar(ORIGEN, 'servicios', existente.id, 'ACTUALIZAR_SERVICIO', contexto.usuario);
  return { cuerpo: existente };
}

function estadoServicio(contexto, activo) {
  const existente = servicioSolicitado(contexto);
  existente.activo = activo;
  contexto.auditar(ORIGEN, 'servicios', existente.id, activo ? 'ACTIVAR_SERVICIO' : 'DESACTIVAR_SERVICIO', contexto.usuario);
  return existente;
}

function leerProfesional({ datos, cuerpo }) {
  validar([
    ['nombreCompleto', texto(cuerpo.nombreCompleto, 120, 3), 'El nombre debe tener entre 3 y 120 caracteres'],
    ['titulo', textoOpcional(cuerpo.titulo, 120), 'Máximo 120 caracteres'],
    ['especialidades', listaDeTextos(cuerpo.especialidades, 120) && cuerpo.especialidades.length > 0, 'Indique al menos una especialidad'],
    ['biografia', textoOpcional(cuerpo.biografia, 1000), 'Máximo 1000 caracteres'],
    ['fotoUrl', !cuerpo.fotoUrl || /^img\/[\w-]+\.(png|webp)$/.test(cuerpo.fotoUrl), 'En la demostración solo se admiten las imágenes incluidas'],
  ]);
  const serviciosIds = cuerpo.serviciosIds ?? [];
  serviciosIds.forEach((id) => {
    if (!datos.servicios.some((servicio) => servicio.id === id)) {
      throw solicitudInvalida(`El servicio ${id} no existe`);
    }
  });
  return {
    nombreCompleto: cuerpo.nombreCompleto.trim(), titulo: cuerpo.titulo ?? null, especialidades: cuerpo.especialidades,
    biografia: cuerpo.biografia ?? null, fotoUrl: cuerpo.fotoUrl || null, serviciosIds,
  };
}

function listarNutricionistas({ datos, parametros }) {
  const soloActivos = leerBooleano(parametros.soloActivos, true);
  const filtrados = datos.nutricionistas.filter((profesional) => contieneTexto(profesional, parametros.texto, ['nombreCompleto', 'especialidades'])
    && (!soloActivos || profesional.activo)
    && (!parametros.especialidad || profesional.especialidades.includes(parametros.especialidad))
    && (!parametros.servicioId || profesional.serviciosIds.includes(parametros.servicioId)));
  return { cuerpo: paginar(filtrados, parametros, 'nombreCompleto') };
}

function crearNutricionista(contexto) {
  const { datos, cuerpo, usuario, nuevoId, auditar } = contexto;
  const perfil = leerProfesional(contexto);
  if (!cuerpo.usuarioId?.trim()) {
    throw solicitudInvalida('Debe indicar el usuario asociado al nutricionista');
  }
  if (datos.nutricionistas.some((profesional) => profesional.usuarioId === cuerpo.usuarioId)) {
    throw conflicto('El usuario ya tiene un perfil de nutricionista');
  }
  const nuevo = { id: nuevoId('nutricionista'), usuarioId: cuerpo.usuarioId, ...perfil, activo: true };
  datos.nutricionistas.push(nuevo);
  auditar(ORIGEN, 'nutricionistas', nuevo.id, 'CREAR_NUTRICIONISTA', usuario);
  return { estado: 201, cuerpo: nuevo };
}

function actualizarPerfil(contexto, existente) {
  Object.assign(existente, leerProfesional(contexto));
  contexto.auditar(ORIGEN, 'nutricionistas', existente.id, 'ACTUALIZAR_NUTRICIONISTA', contexto.usuario);
  return { cuerpo: existente };
}

function estadoNutricionista(contexto, activo) {
  const existente = profesionalSolicitado(contexto);
  existente.activo = activo;
  contexto.auditar(ORIGEN, 'nutricionistas', existente.id, activo ? 'ACTIVAR_NUTRICIONISTA' : 'DESACTIVAR_NUTRICIONISTA', contexto.usuario);
  return existente;
}

function actualizarDatosPaciente({ datos, cuerpo, usuario, reloj, auditar }, paciente) {
  validar([
    ['nombreCompleto', texto(cuerpo.nombreCompleto, 120, 3), 'El nombre debe tener entre 3 y 120 caracteres'],
    ['rut', rutValido(cuerpo.rut), 'El RUT no es válido (formato 12345678-5)'],
    ['telefono', telefono(cuerpo.telefono), 'El teléfono debe tener entre 8 y 12 dígitos'],
    ['fechaNacimiento', fechaPasada(cuerpo.fechaNacimiento, reloj()), 'Debe ser una fecha pasada'],
    ['sexo', !cuerpo.sexo || ['FEMENINO', 'MASCULINO', 'OTRO', 'NO_INFORMA'].includes(cuerpo.sexo), 'Sexo no válido'],
    ['direccion', textoOpcional(cuerpo.direccion, 200), 'Máximo 200 caracteres'],
  ]);
  const rut = cuerpo.rut?.trim().toUpperCase() || null;
  if (rut && rut !== paciente.rut && datos.pacientes.some((otro) => otro.rut === rut)) {
    throw conflicto('Ya existe un paciente registrado con ese RUT');
  }
  Object.assign(paciente, {
    nombreCompleto: cuerpo.nombreCompleto.trim(), rut, telefono: cuerpo.telefono ?? null,
    fechaNacimiento: cuerpo.fechaNacimiento ?? null, sexo: cuerpo.sexo ?? null, direccion: cuerpo.direccion ?? null,
  });
  auditar(ORIGEN, 'pacientes', paciente.id, 'ACTUALIZAR_PACIENTE', usuario);
  return { cuerpo: paciente };
}

function listarPacientes({ datos, usuario, parametros }) {
  const profesional = usuario.rol === 'NUTRICIONISTA' ? nutricionistaDelUsuario(datos, usuario) : null;
  const filtrados = datos.pacientes.filter((paciente) => contieneTexto(paciente, parametros.texto, ['nombreCompleto', 'correo', 'rut'])
    && (parametros.activo === undefined || paciente.activo === leerBooleano(parametros.activo))
    && (!profesional || paciente.nutricionistasAutorizados.includes(profesional.id)));
  const campo = ['correo', 'creadoEn', 'activo'].includes(parametros.ordenarPor) ? parametros.ordenarPor : 'nombreCompleto';
  return { cuerpo: paginar(filtrados, parametros, campo, leerBooleano(parametros.descendente, false)) };
}

function consultarPaciente({ datos, usuario, variables }) {
  return {
    cuerpo: usuario.rol === 'ADMINISTRADOR'
      ? buscarPaciente(datos, variables.pacienteId)
      : validarLecturaClinica(datos, usuario, variables.pacienteId),
  };
}

function estadoPaciente({ datos, variables, usuario, auditar }, activo) {
  const paciente = buscarPaciente(datos, variables.pacienteId);
  paciente.activo = activo;
  auditar(ORIGEN, 'pacientes', paciente.id, activo ? 'ACTIVAR_PACIENTE' : 'DESACTIVAR_PACIENTE', usuario);
  return paciente;
}

function autorizar({ datos, variables, usuario, auditar }, permitir) {
  if (permitir) {
    buscar(datos.nutricionistas, variables.nutricionistaId, 'No existe el nutricionista indicado');
  }
  const paciente = buscarPaciente(datos, variables.pacienteId);
  const otros = paciente.nutricionistasAutorizados.filter((id) => id !== variables.nutricionistaId);
  paciente.nutricionistasAutorizados = permitir ? [...otros, variables.nutricionistaId] : otros;
  auditar(ORIGEN, 'pacientes', paciente.id, permitir ? 'AUTORIZAR_NUTRICIONISTA' : 'RETIRAR_AUTORIZACION_NUTRICIONISTA', usuario, { nutricionistaId: variables.nutricionistaId });
  return { cuerpo: paciente };
}

function leerFicha(entrada) {
  validar([
    ['motivoConsulta', texto(entrada?.motivoConsulta, 1000), 'El motivo de consulta es obligatorio'],
    ['alergias', listaOpcionalDeTextos(entrada?.alergias, 120), 'Máximo 120 caracteres por elemento'],
    ['intolerancias', listaOpcionalDeTextos(entrada?.intolerancias, 120), 'Máximo 120 caracteres por elemento'],
    ['objetivosNutricionales', listaOpcionalDeTextos(entrada?.objetivosNutricionales, 300), 'Máximo 300 caracteres por elemento'],
    ['habitosAlimentarios', textoOpcional(entrada?.habitosAlimentarios, 2000), 'Máximo 2000 caracteres'],
    ['evaluacion', textoOpcional(entrada?.evaluacion, 3000), 'Máximo 3000 caracteres'],
    ['diagnosticoNutricional', textoOpcional(entrada?.diagnosticoNutricional, 1000), 'Máximo 1000 caracteres'],
    ['planIntervencion', textoOpcional(entrada?.planIntervencion, 3000), 'Máximo 3000 caracteres'],
    ['indicaciones', textoOpcional(entrada?.indicaciones, 3000), 'Máximo 3000 caracteres'],
  ]);
  return {
    motivoConsulta: entrada.motivoConsulta, antecedentes: entrada.antecedentes ?? null, alergias: entrada.alergias ?? [],
    intolerancias: entrada.intolerancias ?? [], habitosAlimentarios: entrada.habitosAlimentarios ?? null,
    actividadFisica: entrada.actividadFisica ?? null, objetivosNutricionales: entrada.objetivosNutricionales ?? [],
    evaluacion: entrada.evaluacion ?? null, diagnosticoNutricional: entrada.diagnosticoNutricional ?? null,
    planIntervencion: entrada.planIntervencion ?? null, indicaciones: entrada.indicaciones ?? null,
  };
}

function fichaDe(datos, pacienteId) {
  const ficha = datos.fichas.find((candidata) => candidata.pacienteId === pacienteId);
  if (!ficha) {
    throw noEncontrado('El paciente aún no tiene ficha clínica');
  }
  return ficha;
}

function fichaAbierta(datos, pacienteId) {
  const ficha = fichaDe(datos, pacienteId);
  if (ficha.estado === 'CERRADA') {
    throw conflicto('La ficha clínica está cerrada');
  }
  return ficha;
}

function abrirFicha({ datos, usuario, variables, cuerpo, nuevoId, reloj, auditar }) {
  const { paciente, nutricionista } = validarEscrituraClinica(datos, usuario, variables.pacienteId);
  const campos = leerFicha(cuerpo);
  if (datos.fichas.some((ficha) => ficha.pacienteId === paciente.id)) {
    throw conflicto('El paciente ya tiene una ficha clínica abierta');
  }
  const ahora = reloj().toISOString();
  const ficha = {
    id: nuevoId('ficha'), pacienteId: paciente.id, nutricionistaResponsableId: nutricionista.id, fechaApertura: ahora, ...campos,
    estado: 'ABIERTA', evoluciones: [], correcciones: [], actualizadoEn: ahora,
  };
  datos.fichas.push(ficha);
  auditar(ORIGEN, 'fichas_clinicas', ficha.id, 'ABRIR_FICHA', usuario, { pacienteId: paciente.id });
  return { estado: 201, cuerpo: ficha };
}

function actualizarFicha({ datos, usuario, variables, cuerpo, reloj, auditar }) {
  validarEscrituraClinica(datos, usuario, variables.pacienteId);
  validar([['motivoCambio', texto(cuerpo.motivoCambio, 500), 'El motivo del cambio es obligatorio']]);
  const campos = leerFicha(cuerpo.datos);
  const ficha = fichaAbierta(datos, variables.pacienteId);
  const ahora = reloj().toISOString();
  const valorAnterior = JSON.stringify({ ...ficha, correcciones: [] });
  Object.assign(ficha, campos, { actualizadoEn: ahora });
  ficha.correcciones.push({ fecha: ahora, usuarioId: usuario.id, motivo: cuerpo.motivoCambio, valorAnterior });
  auditar(ORIGEN, 'fichas_clinicas', ficha.id, 'ACTUALIZAR_FICHA', usuario, { motivo: cuerpo.motivoCambio });
  return { cuerpo: ficha };
}

function agregarEvolucion(ficha, evolucion, ahora) {
  ficha.evoluciones.push(evolucion);
  ficha.actualizadoEn = ahora;
}

function registrarEvolucion({ datos, usuario, variables, cuerpo, nuevoId, reloj, auditar }) {
  const { nutricionista } = validarEscrituraClinica(datos, usuario, variables.pacienteId);
  validar([
    ['descripcion', texto(cuerpo.descripcion, 3000), 'La descripción es obligatoria'],
    ['indicaciones', textoOpcional(cuerpo.indicaciones, 3000), 'Máximo 3000 caracteres'],
  ]);
  const ficha = fichaAbierta(datos, variables.pacienteId);
  const ahora = reloj().toISOString();
  const evolucion = {
    identificador: nuevoId('evolucion'), fecha: ahora, nutricionistaId: nutricionista.id, citaId: cuerpo.citaId ?? null,
    descripcion: cuerpo.descripcion, indicaciones: cuerpo.indicaciones ?? null, corrigeA: null, motivoCorreccion: null, corregida: false,
  };
  agregarEvolucion(ficha, evolucion, ahora);
  auditar(ORIGEN, 'fichas_clinicas', ficha.id, 'REGISTRAR_EVOLUCION', usuario, { evolucionId: evolucion.identificador });
  return { estado: 201, cuerpo: ficha };
}

function corregirEvolucion({ datos, usuario, variables, cuerpo, nuevoId, reloj, auditar }) {
  const { nutricionista } = validarEscrituraClinica(datos, usuario, variables.pacienteId);
  validar([
    ['descripcion', texto(cuerpo.descripcion, 3000), 'La descripción es obligatoria'],
    ['indicaciones', textoOpcional(cuerpo.indicaciones, 3000), 'Máximo 3000 caracteres'],
    ['motivoCorreccion', texto(cuerpo.motivoCorreccion, 500), 'El motivo de la corrección es obligatorio'],
  ]);
  const ficha = fichaAbierta(datos, variables.pacienteId);
  const original = ficha.evoluciones.find((evolucion) => evolucion.identificador === variables.evolucionId);
  if (!original) {
    throw noEncontrado('No existe la evolución indicada');
  }
  if (original.nutricionistaId !== nutricionista.id) {
    throw permisoDenegado('Solo el profesional que registró la evolución puede corregirla');
  }
  if (original.corregida) {
    throw conflicto('La evolución ya fue corregida anteriormente');
  }
  const ahora = reloj().toISOString();
  original.corregida = true;
  agregarEvolucion(ficha, {
    identificador: nuevoId('evolucion'), fecha: ahora, nutricionistaId: nutricionista.id, citaId: original.citaId,
    descripcion: cuerpo.descripcion, indicaciones: cuerpo.indicaciones ?? null, corrigeA: original.identificador,
    motivoCorreccion: cuerpo.motivoCorreccion, corregida: false,
  }, ahora);
  auditar(ORIGEN, 'fichas_clinicas', ficha.id, 'CORREGIR_EVOLUCION', usuario, { motivo: cuerpo.motivoCorreccion });
  return { estado: 201, cuerpo: ficha };
}

function estadoFicha({ datos, usuario, variables, parametros, auditar }) {
  validarEscrituraClinica(datos, usuario, variables.pacienteId);
  validar([['estado', ['ABIERTA', 'CERRADA'].includes(parametros.estado), 'Estado no válido']]);
  const ficha = fichaDe(datos, variables.pacienteId);
  ficha.estado = parametros.estado;
  auditar(ORIGEN, 'fichas_clinicas', ficha.id, 'CAMBIAR_ESTADO_FICHA', usuario, { estado: parametros.estado });
  return { cuerpo: ficha };
}

function registrarMedicion({ datos, usuario, variables, cuerpo, nuevoId, reloj, auditar }) {
  const { paciente, nutricionista } = validarEscrituraClinica(datos, usuario, variables.pacienteId);
  validar([
    ['pesoKg', numeroEntre(cuerpo.pesoKg, 2, 400), 'El peso debe estar entre 2 y 400 kg'],
    ['estaturaCm', numeroOpcionalEntre(cuerpo.estaturaCm, 40, 250), 'La estatura debe estar entre 40 y 250 cm'],
    ['cinturaCm', numeroOpcionalEntre(cuerpo.cinturaCm, 20, 250), 'La cintura debe estar entre 20 y 250 cm'],
    ['observaciones', textoOpcional(cuerpo.observaciones, 1000), 'Máximo 1000 caracteres'],
  ]);
  const fecha = cuerpo.fecha ? instante(cuerpo.fecha) : reloj();
  if (fecha.getTime() > reloj().getTime() + 300000) {
    throw solicitudInvalida('La fecha de la medición no puede ser futura');
  }
  const anterior = datos.mediciones
    .filter((medicion) => medicion.pacienteId === paciente.id && medicion.estado === 'VIGENTE')
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const estaturaCm = cuerpo.estaturaCm ?? anterior?.estaturaCm;
  if (!estaturaCm) {
    throw solicitudInvalida('Debe indicar la estatura en la primera medición');
  }
  const medicion = {
    id: nuevoId('medicion'), pacienteId: paciente.id, nutricionistaId: nutricionista.id, fecha: fecha.toISOString(), pesoKg: cuerpo.pesoKg,
    estaturaCm, imc: Math.round((cuerpo.pesoKg / (estaturaCm / 100) ** 2) * 10) / 10, cinturaCm: cuerpo.cinturaCm ?? null,
    otrasMediciones: cuerpo.otrasMediciones ?? {}, observaciones: cuerpo.observaciones ?? null, estado: 'VIGENTE', motivoAnulacion: null,
  };
  datos.mediciones.push(medicion);
  auditar(ORIGEN, 'mediciones', medicion.id, 'REGISTRAR_MEDICION', usuario, { pacienteId: paciente.id });
  return { estado: 201, cuerpo: medicion };
}

function listarMediciones({ datos, usuario, variables, parametros }) {
  validarLecturaClinica(datos, usuario, variables.pacienteId);
  const filtradas = datos.mediciones.filter((medicion) => medicion.pacienteId === variables.pacienteId
    && dentroDelRango(medicion.fecha, parametros.desde, parametros.hasta));
  return { cuerpo: paginar(filtradas, parametros, 'fecha', true) };
}

function evolucionMediciones({ datos, usuario, variables }) {
  validarLecturaClinica(datos, usuario, variables.pacienteId);
  const vigentes = datos.mediciones
    .filter((medicion) => medicion.pacienteId === variables.pacienteId && medicion.estado === 'VIGENTE')
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const primera = vigentes[0];
  const ultima = vigentes.at(-1);
  return {
    cuerpo: {
      pacienteId: variables.pacienteId,
      puntos: vigentes.map(({ fecha, pesoKg, imc, cinturaCm }) => ({ fecha, pesoKg, imc, cinturaCm })),
      resumen: {
        cantidadMediciones: vigentes.length,
        pesoInicialKg: primera?.pesoKg ?? null,
        pesoActualKg: ultima?.pesoKg ?? null,
        variacionPesoKg: ultima ? Math.round((ultima.pesoKg - primera.pesoKg) * 10) / 10 : null,
        imcActual: ultima?.imc ?? null,
      },
    },
  };
}

function anularMedicion({ datos, usuario, variables, cuerpo, auditar }) {
  validarEscrituraClinica(datos, usuario, variables.pacienteId);
  validar([['motivo', texto(cuerpo.motivo, 500), 'El motivo es obligatorio']]);
  const medicion = datos.mediciones.find((candidata) => candidata.id === variables.medicionId && candidata.pacienteId === variables.pacienteId);
  if (!medicion) {
    throw noEncontrado('No existe la medición indicada para el paciente');
  }
  if (medicion.estado === 'ANULADA') {
    throw conflicto('La medición ya fue anulada');
  }
  Object.assign(medicion, { estado: 'ANULADA', motivoAnulacion: cuerpo.motivo });
  auditar(ORIGEN, 'mediciones', medicion.id, 'ANULAR_MEDICION', usuario, { motivo: cuerpo.motivo });
  return { cuerpo: medicion };
}

function construirPlan({ cuerpo, nuevoId, reloj }, contexto, numeroVersion, planAnteriorId) {
  const comidasValidas = Array.isArray(cuerpo.comidas) && cuerpo.comidas.length > 0
    && cuerpo.comidas.every((comida) => texto(comida?.nombre, 120));
  validar([
    ['objetivos', listaDeTextos(cuerpo.objetivos, 300) && cuerpo.objetivos.length > 0, 'Indique al menos un objetivo'],
    ['comidas', comidasValidas, 'Indique al menos una comida con nombre'],
    ['recomendacionesGenerales', textoOpcional(cuerpo.recomendacionesGenerales, 3000), 'Máximo 3000 caracteres'],
  ]);
  if (cuerpo.vigenteDesde && cuerpo.vigenteHasta && cuerpo.vigenteHasta < cuerpo.vigenteDesde) {
    throw solicitudInvalida('La fecha de término no puede ser anterior a la fecha de inicio');
  }
  return {
    id: nuevoId('plan'), pacienteId: contexto.paciente.id, nutricionistaId: contexto.nutricionista.id, numeroVersion, estado: 'VIGENTE',
    vigenteDesde: cuerpo.vigenteDesde || partesLocales(reloj()).fecha, vigenteHasta: cuerpo.vigenteHasta || null,
    objetivos: cuerpo.objetivos, comidas: cuerpo.comidas, recomendacionesGenerales: cuerpo.recomendacionesGenerales ?? null,
    planAnteriorId, creadoEn: reloj().toISOString(),
  };
}

const planesDe = (datos, pacienteId) => datos.planes.filter((plan) => plan.pacienteId === pacienteId);
const planSolicitado = ({ datos, variables }) => buscar(datos.planes, variables.planId, 'No existe el plan alimentario solicitado');

function crearPlan(entorno) {
  const { datos, usuario, variables, auditar } = entorno;
  const contexto = validarEscrituraClinica(datos, usuario, variables.pacienteId);
  const anteriores = planesDe(datos, variables.pacienteId);
  if (anteriores.some((plan) => plan.estado === 'VIGENTE')) {
    throw conflicto('El paciente ya tiene un plan vigente; utilice la actualización para versionarlo');
  }
  const plan = construirPlan(entorno, contexto, Math.max(0, ...anteriores.map((elemento) => elemento.numeroVersion)) + 1, null);
  datos.planes.push(plan);
  auditar(ORIGEN, 'planes_alimentarios', plan.id, 'CREAR_PLAN', usuario, { pacienteId: plan.pacienteId });
  return { estado: 201, cuerpo: plan };
}

function exigirVigente(plan) {
  if (plan.estado !== 'VIGENTE') {
    throw conflicto('El plan ya no se encuentra en el estado esperado');
  }
}

function actualizarPlan(entorno) {
  const { datos, usuario, auditar } = entorno;
  const actual = planSolicitado(entorno);
  const contexto = validarEscrituraClinica(datos, usuario, actual.pacienteId);
  exigirVigente(actual);
  const nuevo = construirPlan(entorno, contexto, actual.numeroVersion + 1, actual.id);
  actual.estado = 'REEMPLAZADO';
  datos.planes.push(nuevo);
  auditar(ORIGEN, 'planes_alimentarios', nuevo.id, 'ACTUALIZAR_PLAN', usuario, { planAnteriorId: actual.id });
  return { cuerpo: nuevo };
}

function finalizarPlan(entorno) {
  const { datos, usuario, auditar } = entorno;
  const actual = planSolicitado(entorno);
  validarEscrituraClinica(datos, usuario, actual.pacienteId);
  exigirVigente(actual);
  actual.estado = 'FINALIZADO';
  auditar(ORIGEN, 'planes_alimentarios', actual.id, 'FINALIZAR_PLAN', usuario);
  return { cuerpo: actual };
}

function planVigente({ datos, usuario, variables }) {
  validarLecturaClinica(datos, usuario, variables.pacienteId);
  const plan = planesDe(datos, variables.pacienteId).find((candidato) => candidato.estado === 'VIGENTE');
  if (!plan) {
    throw noEncontrado('El paciente no tiene un plan alimentario vigente');
  }
  return { cuerpo: plan };
}

function registrarContacto({ datos, cuerpo, nuevoId, reloj }) {
  validar([
    ['nombre', texto(cuerpo.nombre, 120, 3), 'El nombre debe tener entre 3 y 120 caracteres'],
    ['correo', correo(cuerpo.correo), 'Correo no válido'],
    ['telefono', telefono(cuerpo.telefono), 'El teléfono debe tener entre 8 y 12 dígitos'],
    ['mensaje', texto(cuerpo.mensaje, 500, 15), 'El mensaje debe tener entre 15 y 500 caracteres'],
  ]);
  const direccion = cuerpo.correo.trim().toLowerCase();
  const mensaje = cuerpo.mensaje.trim();
  const dia = reloj().toISOString().slice(0, 10);
  const existente = datos.solicitudes.find((solicitud) => solicitud.correo === direccion
    && solicitud.mensaje.toLowerCase() === mensaje.toLowerCase() && solicitud.creadoEn.startsWith(dia));
  if (existente) {
    return { cuerpo: existente };
  }
  const solicitud = {
    id: nuevoId('solicitud'), nombre: cuerpo.nombre.trim(), correo: direccion, telefono: cuerpo.telefono ?? null, mensaje,
    estado: 'PENDIENTE', creadoEn: reloj().toISOString(),
  };
  datos.solicitudes.push(solicitud);
  return { estado: 201, cuerpo: solicitud };
}

function listarContactos({ datos, parametros }) {
  const filtradas = datos.solicitudes.filter((solicitud) => contieneTexto(solicitud, parametros.texto, ['nombre', 'correo', 'mensaje'])
    && (!parametros.estado || solicitud.estado === parametros.estado));
  return { cuerpo: paginar(filtradas, parametros, 'creadoEn', true) };
}

function estadoContacto({ datos, variables, cuerpo, usuario, auditar }) {
  validar([['estado', ['PENDIENTE', 'EN_REVISION', 'RESUELTA'].includes(cuerpo.estado), 'Estado no válido']]);
  const solicitud = buscar(datos.solicitudes, variables.solicitudId, 'No existe la solicitud indicada');
  solicitud.estado = cuerpo.estado;
  auditar(ORIGEN, 'solicitudes_contacto', solicitud.id, 'CAMBIAR_ESTADO_SOLICITUD', usuario, { estado: cuerpo.estado });
  return { cuerpo: solicitud };
}

function listarAuditorias({ datos, parametros }) {
  const filtradas = datos.auditorias.filter((registro) => ['entidad', 'entidadId', 'operacion', 'usuarioId']
    .every((campo) => !parametros[campo] || registro[campo] === parametros[campo])
    && dentroDelRango(registro.fecha, parametros.desde, parametros.hasta));
  return { cuerpo: paginar(filtradas, parametros, 'fecha', true) };
}

function resumirPacientes({ datos, parametros }) {
  const meses = new Map();
  datos.pacientes.filter((paciente) => dentroDelRango(paciente.creadoEn, parametros.desde, parametros.hasta)).forEach((paciente) => {
    const mes = paciente.creadoEn.slice(0, 7);
    meses.set(mes, (meses.get(mes) ?? 0) + 1);
  });
  const activos = datos.pacientes.filter((paciente) => paciente.activo).length;
  return {
    cuerpo: {
      totalRegistrados: datos.pacientes.length,
      activos,
      inactivos: datos.pacientes.length - activos,
      registradosPorMes: [...meses].sort(([a], [b]) => a.localeCompare(b)).map(([mes, cantidad]) => ({ mes, cantidad })),
    },
  };
}

const SIN_CONTENIDO = { estado: 204, cuerpo: null };

export const rutasClinico = [
  ['GET', `${BASE}/servicios`, PUBLICO, listarServicios],
  ['GET', `${BASE}/servicios/:servicioId`, PUBLICO, (contexto) => ({ cuerpo: servicioSolicitado(contexto) })],
  ['POST', `${BASE}/servicios`, ADMINISTRADOR, crearServicio],
  ['PUT', `${BASE}/servicios/:servicioId`, ADMINISTRADOR, actualizarServicio],
  ['PATCH', `${BASE}/servicios/:servicioId/estado`, ADMINISTRADOR, (contexto) => ({ cuerpo: estadoServicio(contexto, exigirEstado(contexto.cuerpo)) })],
  ['DELETE', `${BASE}/servicios/:servicioId`, ADMINISTRADOR, (contexto) => {
    estadoServicio(contexto, false);
    return SIN_CONTENIDO;
  }],
  ['GET', `${BASE}/nutricionistas`, PUBLICO, listarNutricionistas],
  ['GET', `${BASE}/nutricionistas/yo`, NUTRICIONISTA, ({ datos, usuario }) => ({ cuerpo: nutricionistaDelUsuario(datos, usuario) })],
  ['PUT', `${BASE}/nutricionistas/yo`, NUTRICIONISTA, (contexto) => actualizarPerfil(contexto, nutricionistaDelUsuario(contexto.datos, contexto.usuario))],
  ['GET', `${BASE}/nutricionistas/:nutricionistaId`, PUBLICO, (contexto) => ({ cuerpo: profesionalSolicitado(contexto) })],
  ['POST', `${BASE}/nutricionistas`, ADMINISTRADOR, crearNutricionista],
  ['PUT', `${BASE}/nutricionistas/:nutricionistaId`, ADMINISTRADOR, (contexto) => actualizarPerfil(contexto, profesionalSolicitado(contexto))],
  ['PATCH', `${BASE}/nutricionistas/:nutricionistaId/estado`, ADMINISTRADOR, (contexto) => ({ cuerpo: estadoNutricionista(contexto, exigirEstado(contexto.cuerpo)) })],
  ['DELETE', `${BASE}/nutricionistas/:nutricionistaId`, ADMINISTRADOR, (contexto) => {
    estadoNutricionista(contexto, false);
    return SIN_CONTENIDO;
  }],
  ['GET', `${BASE}/pacientes/yo`, PACIENTE, ({ datos, usuario }) => ({ cuerpo: pacienteDelUsuario(datos, usuario) })],
  ['PUT', `${BASE}/pacientes/yo`, PACIENTE, (contexto) => actualizarDatosPaciente(contexto, pacienteDelUsuario(contexto.datos, contexto.usuario))],
  ['GET', `${BASE}/pacientes`, ['ADMINISTRADOR', 'NUTRICIONISTA'], listarPacientes],
  ['GET', `${BASE}/pacientes/:pacienteId`, [], consultarPaciente],
  ['PUT', `${BASE}/pacientes/:pacienteId`, ADMINISTRADOR, (contexto) => actualizarDatosPaciente(contexto, buscarPaciente(contexto.datos, contexto.variables.pacienteId))],
  ['PATCH', `${BASE}/pacientes/:pacienteId/estado`, ADMINISTRADOR, (contexto) => ({ cuerpo: estadoPaciente(contexto, exigirEstado(contexto.cuerpo)) })],
  ['DELETE', `${BASE}/pacientes/:pacienteId`, ADMINISTRADOR, (contexto) => {
    estadoPaciente(contexto, false);
    return SIN_CONTENIDO;
  }],
  ['PUT', `${BASE}/pacientes/:pacienteId/nutricionistas/:nutricionistaId`, ADMINISTRADOR, (contexto) => autorizar(contexto, true)],
  ['DELETE', `${BASE}/pacientes/:pacienteId/nutricionistas/:nutricionistaId`, ADMINISTRADOR, (contexto) => autorizar(contexto, false)],
  ['POST', `${BASE}/pacientes/:pacienteId/ficha-clinica`, NUTRICIONISTA, abrirFicha],
  ['GET', `${BASE}/pacientes/:pacienteId/ficha-clinica`, CLINICOS, ({ datos, usuario, variables }) => {
    validarLecturaClinica(datos, usuario, variables.pacienteId);
    return { cuerpo: fichaDe(datos, variables.pacienteId) };
  }],
  ['PUT', `${BASE}/pacientes/:pacienteId/ficha-clinica`, NUTRICIONISTA, actualizarFicha],
  ['POST', `${BASE}/pacientes/:pacienteId/ficha-clinica/evoluciones`, NUTRICIONISTA, registrarEvolucion],
  ['POST', `${BASE}/pacientes/:pacienteId/ficha-clinica/evoluciones/:evolucionId/correcciones`, NUTRICIONISTA, corregirEvolucion],
  ['PATCH', `${BASE}/pacientes/:pacienteId/ficha-clinica/estado`, NUTRICIONISTA, estadoFicha],
  ['POST', `${BASE}/pacientes/:pacienteId/mediciones`, NUTRICIONISTA, registrarMedicion],
  ['GET', `${BASE}/pacientes/:pacienteId/mediciones`, CLINICOS, listarMediciones],
  ['GET', `${BASE}/pacientes/:pacienteId/mediciones/evolucion`, CLINICOS, evolucionMediciones],
  ['PATCH', `${BASE}/pacientes/:pacienteId/mediciones/:medicionId/anulacion`, NUTRICIONISTA, anularMedicion],
  ['POST', `${BASE}/pacientes/:pacienteId/planes-alimentarios`, NUTRICIONISTA, crearPlan],
  ['GET', `${BASE}/pacientes/:pacienteId/planes-alimentarios/vigente`, CLINICOS, planVigente],
  ['GET', `${BASE}/pacientes/:pacienteId/planes-alimentarios`, CLINICOS, ({ datos, usuario, variables, parametros }) => {
    validarLecturaClinica(datos, usuario, variables.pacienteId);
    return { cuerpo: paginar(planesDe(datos, variables.pacienteId), parametros, 'numeroVersion', true) };
  }],
  ['GET', `${BASE}/planes-alimentarios/:planId`, CLINICOS, (contexto) => {
    const plan = planSolicitado(contexto);
    validarLecturaClinica(contexto.datos, contexto.usuario, plan.pacienteId);
    return { cuerpo: plan };
  }],
  ['PUT', `${BASE}/planes-alimentarios/:planId`, NUTRICIONISTA, actualizarPlan],
  ['PATCH', `${BASE}/planes-alimentarios/:planId/finalizacion`, NUTRICIONISTA, finalizarPlan],
  ['POST', `${BASE}/solicitudes-contacto`, PUBLICO, registrarContacto],
  ['GET', `${BASE}/solicitudes-contacto`, ADMINISTRADOR, listarContactos],
  ['PATCH', `${BASE}/solicitudes-contacto/:solicitudId/estado`, ADMINISTRADOR, estadoContacto],
  ['GET', `${BASE}/auditorias`, ADMINISTRADOR, listarAuditorias],
  ['GET', `${BASE}/reportes/pacientes`, ADMINISTRADOR, resumirPacientes],
];
