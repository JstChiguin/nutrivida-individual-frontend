import { DIAS_SEMANA, instanteLocal, partesLocales, sumarDias, sumarMinutos } from './calendario.js';

const PROFESIONALES = [
  { clave: 'daniela', nombre: 'Daniela Morales C.', especialidades: ['Alimentación vegetariana y vegana'], dias: DIAS_SEMANA, foto: 'img/daniela-morales.png' },
  { clave: 'carolina', nombre: 'Carolina Fuentes M.', especialidades: ['Obesidad y síndrome metabólico'], dias: ['MONDAY', 'WEDNESDAY', 'FRIDAY'], foto: 'img/carolina-fuentes.png' },
  { clave: 'rodrigo', nombre: 'Rodrigo Sepúlveda A.', especialidades: ['Nutrición deportiva y rendimiento'], dias: ['TUESDAY', 'THURSDAY', 'SATURDAY'], foto: 'img/rodrigo-sepulveda.png' },
  { clave: 'felipe', nombre: 'Felipe Araya R.', especialidades: ['Nutrición pediátrica y familiar'], dias: DIAS_SEMANA.slice(2, 6), foto: 'img/felipe-araya.png' },
];

const SERVICIOS = [
  ['primera', 'Primera consulta nutricional', 'Evaluación inicial, historia alimentaria y objetivos.', 'Consulta', 60, 35000],
  ['control', 'Control nutricional', 'Seguimiento de avances y ajuste del plan alimentario.', 'Control', 30, 25000],
  ['deportiva', 'Nutrición deportiva', 'Planificación alimentaria para rendimiento y composición corporal.', 'Deportiva', 45, 40000],
  ['metabolicas', 'Enfermedades metabólicas', 'Abordaje nutricional con fines demostrativos.', 'Clínica', 45, 38000],
];

const PACIENTES = [
  ['aurora', 'Paciente Demo Aurora', '11111111-1', 'FEMENINO', '1992-04-12'],
  ['boreal', 'Paciente Demo Boreal', '22222222-2', 'MASCULINO', '1987-09-03'],
  ['cobalto', 'Paciente Demo Cobalto', '33333333-3', 'NO_INFORMA', '1999-01-25'],
  ['dalia', 'Paciente Demo Dalia', '44444444-4', 'FEMENINO', '1979-06-30'],
  ['ambar', 'Paciente Demo Ámbar', '55555555-5', 'OTRO', '2001-11-18'],
];

export function crearDatosIniciales(ahora = new Date()) {
  const hoy = partesLocales(ahora).fecha;
  const hace = (dias, hora = '10:00') => instanteLocal(sumarDias(hoy, -dias), hora).toISOString();
  const enDias = (dias, hora) => {
    let dia = sumarDias(hoy, dias);
    if (new Date(`${dia}T00:00:00Z`).getUTCDay() % 6 === 0) {
      dia = sumarDias(dia, 2);
    }
    return instanteLocal(dia, hora).toISOString();
  };

  const usuario = (id, correo, nombreCompleto, rol, dias, activo = true) => ({
    id, correo, nombreCompleto, rol, activo, creadoEn: hace(dias), ultimoAcceso: activo ? hace(1) : null,
  });

  const usuarios = [
    usuario('usuario-admin', 'administracion@example.test', 'Administración Demo', 'ADMINISTRADOR', 240),
    ...PROFESIONALES.map((profesional, indice) => usuario(`usuario-${profesional.clave}`, `${profesional.clave}@example.test`, profesional.nombre, 'NUTRICIONISTA', 200 - indice)),
    ...PACIENTES.map(([clave, nombre], indice) => usuario(`usuario-${clave}`, `${clave}@example.test`, nombre, 'PACIENTE', 150 - indice * 30, clave !== 'ambar')),
  ];

  const servicios = SERVICIOS.map(([clave, nombre, descripcion, categoria, duracionMinutos, precioReferencial]) => ({
    id: `servicio-${clave}`, nombre, descripcion, categoria, duracionMinutos, precioReferencial, activo: true,
    dirigidoA: 'Personas adultas ficticias que exploran esta demostración.',
    incluye: ['Entrevista alimentaria', 'Registro de mediciones', 'Indicaciones por escrito'],
    desarrollo: 'Atención individual con revisión de hábitos y acuerdo de objetivos.',
    preparacion: 'No se requiere preparación especial.',
  }));

  const nutricionistas = PROFESIONALES.map((profesional) => ({
    id: `nutricionista-${profesional.clave}`, usuarioId: `usuario-${profesional.clave}`, nombreCompleto: profesional.nombre,
    titulo: 'Nutricionista', especialidades: profesional.especialidades, biografia: 'Perfil profesional ficticio de demostración.',
    fotoUrl: profesional.foto, serviciosIds: servicios.map((servicio) => servicio.id), activo: true,
  }));

  const agendas = PROFESIONALES.map((profesional) => ({
    nutricionistaId: `nutricionista-${profesional.clave}`,
    horariosSemanales: profesional.dias.flatMap((dia) => [{ dia, horaInicio: '09:00', horaFin: '13:00' }, { dia, horaInicio: '15:00', horaFin: '18:00' }]),
    bloqueos: [],
    activa: true,
  }));

  const pacientes = PACIENTES.map(([clave, nombreCompleto, rut, sexo, fechaNacimiento], indice) => ({
    id: `paciente-${clave}`, usuarioId: `usuario-${clave}`, nombreCompleto, rut, correo: `${clave}@example.test`,
    telefono: `5690000000${indice + 1}`, fechaNacimiento, sexo, direccion: `Dirección ficticia ${indice + 1}`,
    activo: clave !== 'ambar',
    nutricionistasAutorizados: indice < 3 ? ['nutricionista-daniela'] : ['nutricionista-carolina'],
    creadoEn: hace(150 - indice * 30),
  }));

  const citas = [];
  const pagos = [];
  const agregarCita = (id, paciente, profesional, servicio, inicio, estado, motivoConsulta) => {
    const datosPaciente = pacientes.find((elemento) => elemento.id === `paciente-${paciente}`);
    const datosProfesional = nutricionistas.find((elemento) => elemento.id === `nutricionista-${profesional}`);
    const datosServicio = servicios.find((elemento) => elemento.id === `servicio-${servicio}`);
    const solicitada = new Date(Math.min(new Date(inicio).getTime() - 3 * 86400000, ahora.getTime() - 3600000)).toISOString();
    const evento = { CONFIRMADA: 'CONFIRMACION', REALIZADA: 'ATENCION_REALIZADA', CANCELADA: 'CANCELACION', RECHAZADA: 'RECHAZO', INASISTENCIA: 'INASISTENCIA' }[estado];
    const historialEstados = [{ evento: 'SOLICITUD', estado: 'SOLICITADA', fecha: solicitada, usuarioId: datosPaciente.usuarioId, detalle: motivoConsulta }];
    if (evento) {
      historialEstados.push({ evento, estado, fecha: solicitada, usuarioId: datosProfesional.usuarioId, detalle: ['CANCELADA', 'RECHAZADA'].includes(estado) ? 'Motivo ficticio de demostración' : null });
    }
    citas.push({
      id, pacienteId: datosPaciente.id, nombrePaciente: datosPaciente.nombreCompleto, nutricionistaId: datosProfesional.id,
      nombreNutricionista: datosProfesional.nombreCompleto, servicioId: datosServicio.id, nombreServicio: datosServicio.nombre,
      duracionMinutos: datosServicio.duracionMinutos, precioReferencial: datosServicio.precioReferencial, inicio,
      fin: sumarMinutos(new Date(inicio), datosServicio.duracionMinutos).toISOString(), motivoConsulta, estado, historialEstados,
    });
  };
  const agregarPago = (citaId, numero, estado = 'APROBADO_SIMULADO') => {
    const cita = citas.find((elemento) => elemento.id === citaId);
    const creadoEn = cita.historialEstados[0].fecha;
    pagos.push({
      id: `pago-inicial-${numero}`, citaId, pacienteId: cita.pacienteId, monto: cita.precioReferencial, estado, metodo: 'TARJETA_SIMULADA',
      comprobante: estado === 'RECHAZADO_SIMULADO' ? null : { numero: `NV-DEMO-${String(numero).padStart(6, '0')}`, emitidoEn: creadoEn, glosa: 'COMPROBANTE FICTICIO - PAGO SIMULADO SIN VALOR TRIBUTARIO' },
      creadoEn, simulado: true,
    });
  };

  const recordatorio = instanteLocal(hoy, '09:00') > ahora ? instanteLocal(hoy, '09:00') : instanteLocal(sumarDias(hoy, 1), '09:00');
  const enCurso = new Date(Math.floor(ahora.getTime() / 900000) * 900000 - 3600000).toISOString();

  agregarCita('cita-recordatorio', 'aurora', 'daniela', 'control', recordatorio.toISOString(), 'CONFIRMADA', 'Control de hábitos alimentarios');
  agregarCita('cita-pendiente', 'aurora', 'daniela', 'control', enDias(6, '11:00'), 'SOLICITADA', 'Revisión del plan alimentario');
  agregarCita('cita-por-registrar', 'boreal', 'daniela', 'control', enCurso, 'CONFIRMADA', 'Seguimiento mensual');
  agregarCita('cita-nueva', 'cobalto', 'daniela', 'primera', enDias(4, '15:00'), 'SOLICITADA', 'Primera evaluación');
  agregarCita('cita-realizada-1', 'aurora', 'daniela', 'primera', hace(70), 'REALIZADA', 'Evaluación inicial');
  agregarCita('cita-realizada-2', 'aurora', 'daniela', 'control', hace(35), 'REALIZADA', 'Control mensual');
  agregarCita('cita-realizada-3', 'boreal', 'daniela', 'deportiva', hace(20), 'REALIZADA', 'Objetivos deportivos');
  agregarCita('cita-realizada-4', 'dalia', 'carolina', 'metabolicas', hace(14), 'REALIZADA', 'Control periódico');
  agregarCita('cita-cancelada', 'aurora', 'carolina', 'control', hace(10, '16:00'), 'CANCELADA', 'Consulta de control');
  agregarCita('cita-inasistencia', 'cobalto', 'daniela', 'control', hace(7), 'INASISTENCIA', 'Control de peso');
  agregarCita('cita-rechazada', 'dalia', 'carolina', 'primera', hace(3), 'RECHAZADA', 'Primera consulta');

  ['cita-recordatorio', 'cita-realizada-1', 'cita-realizada-2', 'cita-realizada-3', 'cita-realizada-4'].forEach((citaId, indice) => agregarPago(citaId, indice + 1));
  agregarPago('cita-pendiente', 6, 'RECHAZADO_SIMULADO');

  const medicion = (id, paciente, dias, pesoKg, estaturaCm, cinturaCm) => ({
    id, pacienteId: `paciente-${paciente}`, nutricionistaId: 'nutricionista-daniela', fecha: hace(dias, '11:00'), pesoKg, estaturaCm,
    imc: Math.round((pesoKg / (estaturaCm / 100) ** 2) * 10) / 10, cinturaCm, otrasMediciones: {}, observaciones: 'Medición ficticia.', estado: 'VIGENTE', motivoAnulacion: null,
  });
  const mediciones = [
    medicion('medicion-1', 'aurora', 70, 82.4, 168, 96),
    medicion('medicion-2', 'aurora', 35, 80.1, 168, 94),
    medicion('medicion-3', 'aurora', 2, 78.3, 168, 92),
    medicion('medicion-4', 'boreal', 50, 90.5, 180, 98),
    medicion('medicion-5', 'boreal', 20, 88.9, 180, 95),
  ];

  const fichas = [{
    id: 'ficha-aurora', pacienteId: 'paciente-aurora', nutricionistaResponsableId: 'nutricionista-daniela', fechaApertura: hace(70),
    motivoConsulta: 'Mejorar hábitos alimentarios', antecedentes: { morbidos: [], quirurgicos: [], familiares: ['Antecedente familiar ficticio'], farmacos: [] },
    alergias: ['Maní'], intolerancias: [], habitosAlimentarios: 'Almuerza fuera de casa en días hábiles.',
    actividadFisica: { nivel: 'LIGERO', descripcion: 'Caminatas', sesionesPorSemana: 3 }, objetivosNutricionales: ['Aumentar el consumo de verduras'],
    evaluacion: 'Evaluación ficticia de demostración.', diagnosticoNutricional: 'Texto demostrativo, sin valor clínico.', planIntervencion: 'Plan alimentario gradual.',
    indicaciones: 'Mantener hidratación.', estado: 'ABIERTA',
    evoluciones: [{ identificador: 'evolucion-1', fecha: hace(35), nutricionistaId: 'nutricionista-daniela', citaId: 'cita-realizada-2', descripcion: 'Buena adherencia al plan inicial.', indicaciones: 'Continuar.', corrigeA: null, motivoCorreccion: null, corregida: false }],
    correcciones: [], actualizadoEn: hace(35),
  }];

  const planes = [{
    id: 'plan-aurora-1', pacienteId: 'paciente-aurora', nutricionistaId: 'nutricionista-daniela', numeroVersion: 1, estado: 'VIGENTE',
    vigenteDesde: sumarDias(hoy, -35), vigenteHasta: null, objetivos: ['Alimentación equilibrada'],
    comidas: [
      { nombre: 'Desayuno', horario: '08:00', recomendaciones: 'Incluir una fruta.', alimentos: [{ alimento: 'Avena', cantidad: 40, unidad: 'g' }, { alimento: 'Leche descremada', cantidad: 200, unidad: 'ml' }] },
      { nombre: 'Almuerzo', horario: '13:00', recomendaciones: 'Priorizar verduras.', alimentos: [{ alimento: 'Legumbres', cantidad: 150, unidad: 'g' }, { alimento: 'Ensalada surtida', cantidad: 200, unidad: 'g' }] },
    ],
    recomendacionesGenerales: 'Contenido ficticio, sin valor como indicación médica.', planAnteriorId: null, creadoEn: hace(35),
  }];

  const solicitudes = [{
    id: 'solicitud-1', nombre: 'Visitante Demo', correo: 'visitante@example.test', telefono: null,
    mensaje: 'Consulta ficticia sobre horarios de atención.', estado: 'PENDIENTE', creadoEn: hace(2),
  }];

  const auditorias = [{
    id: 'auditoria-1', servicioOrigen: 'servicio-autenticacion', entidad: 'sesiones', entidadId: 'usuario-admin', operacion: 'INICIO_SESION',
    usuarioId: 'usuario-admin', rol: 'ADMINISTRADOR', detalle: {}, fecha: hace(1),
  }];

  return { usuarios, servicios, nutricionistas, agendas, pacientes, citas, pagos, mediciones, fichas, planes, solicitudes, auditorias };
}
