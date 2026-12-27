import { describe, expect, it } from 'vitest';
import { crearServidorDemo } from '../src/demo/servidor.js';
import { partesLocales, instanteLocal } from '../src/demo/calendario.js';
import { rutValido } from '../src/demo/validaciones.js';

const AHORA = new Date('2027-03-10T14:00:00Z');
const BASE = '/api/v1';

function preparar(ahora = AHORA) {
  const servidor = crearServidorDemo({ reloj: () => ahora });
  const pedir = (rol, metodo, ruta, cuerpo, parametros) => servidor.atender({ metodo, ruta: `${BASE}${ruta}`, cuerpo, parametros, token: rol ? `demo-${rol}` : '' });
  return {
    paciente: (...argumentos) => pedir('PACIENTE', ...argumentos),
    profesional: (...argumentos) => pedir('NUTRICIONISTA', ...argumentos),
    administrador: (...argumentos) => pedir('ADMINISTRADOR', ...argumentos),
    anonimo: (...argumentos) => pedir(null, ...argumentos),
  };
}

function primerHorario(demo, dias = 5) {
  const fecha = partesLocales(new Date(AHORA.getTime() + dias * 86400000)).fecha;
  const semana = demo.anonimo('GET', '/agendas/nutricionista-daniela/disponibilidad', undefined, { servicioId: 'servicio-control', fecha, dias: '7' }).cuerpo;
  return semana.flatMap((dia) => dia.horarios)[0].inicio;
}

const reservar = (demo, inicio) => demo.paciente('POST', '/citas', {
  nutricionistaId: 'nutricionista-daniela', servicioId: 'servicio-control', inicio, motivoConsulta: 'Consulta ficticia',
});

describe('Adaptador de la demostración: datos y visitantes', () => {
  it('usa solo correos de un dominio reservado y RUT con formato válido', () => {
    const demo = preparar();
    const usuarios = demo.administrador('GET', '/usuarios', undefined, { tamano: '100' }).cuerpo.contenido;
    expect(usuarios.every((usuario) => usuario.correo.endsWith('@example.test'))).toBe(true);
    const pacientes = demo.administrador('GET', '/pacientes', undefined, { tamano: '100' }).cuerpo.contenido;
    expect(pacientes.every((paciente) => paciente.nombreCompleto.startsWith('Paciente Demo') && rutValido(paciente.rut))).toBe(true);
  });

  it('no comparte modificaciones entre dos visitantes', () => {
    const primero = preparar();
    const segundo = preparar();
    reservar(primero, primerHorario(primero));
    const contar = (demo) => demo.administrador('GET', '/citas', undefined, { tamano: '100' }).cuerpo.totalElementos;
    expect(contar(primero)).toBe(contar(segundo) + 1);
  });

  it('devuelve copias que no alteran los datos internos', () => {
    const demo = preparar();
    demo.anonimo('GET', '/servicios/servicio-control').cuerpo.nombre = 'Alterado';
    expect(demo.anonimo('GET', '/servicios/servicio-control').cuerpo.nombre).toBe('Control nutricional');
  });

  it('genera fechas relativas al momento de la visita', () => {
    const demo = preparar(new Date('2031-08-01T12:00:00Z'));
    const citas = demo.paciente('GET', '/citas', undefined, { estado: 'SOLICITADA' }).cuerpo.contenido;
    expect(citas.every((cita) => new Date(cita.inicio) > new Date('2031-08-01T12:00:00Z'))).toBe(true);
    expect(demo.paciente('GET', '/citas/recordatorios').cuerpo).toHaveLength(1);
  });
});

describe('Adaptador de la demostración: permisos y propiedad', () => {
  it('responde 401 sin sesión y 403 con un rol sin permiso', () => {
    const demo = preparar();
    expect(demo.anonimo('GET', '/citas').estado).toBe(401);
    expect(demo.paciente('GET', '/usuarios').estado).toBe(403);
    expect(demo.profesional('GET', '/reportes/pacientes').estado).toBe(403);
    expect(demo.administrador('GET', '/pacientes/paciente-aurora/ficha-clinica').estado).toBe(403);
  });

  it('impide ver registros de otra persona', () => {
    const demo = preparar();
    expect(demo.paciente('GET', '/pacientes/paciente-boreal').estado).toBe(403);
    expect(demo.paciente('GET', '/citas/cita-realizada-4').estado).toBe(403);
    expect(demo.profesional('GET', '/pacientes/paciente-dalia/mediciones').estado).toBe(403);
    expect(demo.profesional('GET', '/pacientes').cuerpo.contenido.map((paciente) => paciente.id)).not.toContain('paciente-dalia');
  });

  it('responde 404 para rutas y registros inexistentes', () => {
    const demo = preparar();
    expect(demo.anonimo('GET', '/inexistente').estado).toBe(404);
    expect(demo.anonimo('GET', '/servicios/nada').cuerpo.codigo).toBe('RECURSO_NO_ENCONTRADO');
  });

  it('no permite que el administrador se desactive ni cambie su rol', () => {
    const demo = preparar();
    expect(demo.administrador('PATCH', '/usuarios/usuario-admin/estado', { activo: false }).estado).toBe(400);
    expect(demo.administrador('PATCH', '/usuarios/usuario-admin/rol', { rol: 'PACIENTE' }).estado).toBe(400);
  });
});

describe('Adaptador de la demostración: flujo entre roles', () => {
  it('reserva, rechaza duplicados, paga una sola vez, confirma y refleja las estadísticas', () => {
    const demo = preparar();
    const eventos = () => Object.fromEntries(demo.administrador('GET', '/reportes/eventos-de-citas').cuerpo.map((fila) => [fila.evento, fila.cantidad]));
    const antes = eventos();
    const inicio = primerHorario(demo);
    const cita = reservar(demo, inicio);
    expect(cita.estado).toBe(201);
    expect(reservar(demo, inicio).estado).toBe(409);
    const rechazo = demo.paciente('POST', `/citas/${cita.cuerpo.id}/pagos`, { metodo: 'TARJETA_SIMULADA', simularRechazo: true });
    expect(rechazo.cuerpo.estado).toBe('RECHAZADO_SIMULADO');
    expect(rechazo.cuerpo.comprobante).toBeNull();
    const pago = demo.paciente('POST', `/citas/${cita.cuerpo.id}/pagos`, { metodo: 'TARJETA_SIMULADA' });
    expect(pago.cuerpo.monto).toBe(25000);
    expect(pago.cuerpo.comprobante.glosa).toContain('FICTICIO');
    expect(demo.paciente('POST', `/citas/${cita.cuerpo.id}/pagos`, { metodo: 'TARJETA_SIMULADA' }).estado).toBe(409);
    expect(demo.profesional('PATCH', `/citas/${cita.cuerpo.id}/confirmacion`).cuerpo).toMatchObject({ estado: 'CONFIRMADA', pagada: true });
    expect(eventos().SOLICITUD).toBe(antes.SOLICITUD + 1);
  });

  it('reprograma y cancela respetando la anticipación y los estados', () => {
    const demo = preparar();
    const cita = reservar(demo, primerHorario(demo)).cuerpo;
    const nuevo = primerHorario(demo, 9);
    const reprogramada = demo.paciente('PATCH', `/citas/${cita.id}/reprogramacion`, { nuevoInicio: nuevo, motivo: 'Cambio ficticio' });
    expect(reprogramada.cuerpo.inicio).toBe(nuevo);
    expect(demo.paciente('PATCH', `/citas/${cita.id}/cancelacion`, { motivo: 'Ficticio' }).cuerpo.estado).toBe('CANCELADA');
    expect(demo.paciente('PATCH', `/citas/${cita.id}/cancelacion`, { motivo: 'Ficticio' }).estado).toBe(409);
    expect(demo.profesional('PATCH', '/citas/cita-pendiente/atencion-realizada').estado).toBe(409);
  });

  it('impide reservar en el pasado, fuera de jornada o sin motivo', () => {
    const demo = preparar();
    expect(reservar(demo, '2027-03-01T12:00:00Z').estado).toBe(400);
    expect(reservar(demo, instanteLocal('2027-03-15', '14:00').toISOString()).estado).toBe(409);
    expect(demo.paciente('POST', '/citas', { inicio: primerHorario(demo) }).cuerpo.codigo).toBe('VALIDACION_FALLIDA');
  });

  it('registra mediciones que actualizan la evolución del paciente', () => {
    const demo = preparar();
    expect(demo.profesional('POST', '/pacientes/paciente-aurora/mediciones', { pesoKg: 77 }).cuerpo.imc).toBe(27.3);
    const { resumen } = demo.paciente('GET', '/pacientes/paciente-aurora/mediciones/evolucion').cuerpo;
    expect(resumen).toMatchObject({ cantidadMediciones: 4, pesoActualKg: 77, variacionPesoKg: -5.4 });
    expect(demo.profesional('POST', '/pacientes/paciente-aurora/mediciones', { pesoKg: 900 }).estado).toBe(400);
  });

  it('versiona planes y corrige evoluciones una sola vez', () => {
    const demo = preparar();
    const plan = { objetivos: ['Objetivo ficticio'], comidas: [{ nombre: 'Desayuno', alimentos: [] }] };
    expect(demo.profesional('POST', '/pacientes/paciente-aurora/planes-alimentarios', plan).estado).toBe(409);
    expect(demo.profesional('PUT', '/planes-alimentarios/plan-aurora-1', plan).cuerpo.numeroVersion).toBe(2);
    const correccion = { descripcion: 'Texto corregido', motivoCorreccion: 'Error ficticio' };
    const ruta = '/pacientes/paciente-aurora/ficha-clinica/evoluciones/evolucion-1/correcciones';
    expect(demo.profesional('POST', ruta, correccion).estado).toBe(201);
    expect(demo.profesional('POST', ruta, correccion).estado).toBe(409);
  });

  it('simula el contacto sin duplicarlo y lo deja en la bandeja del administrador', () => {
    const demo = preparar();
    const mensaje = { nombre: 'Visitante', correo: 'v@example.test', mensaje: 'Mensaje ficticio de prueba' };
    expect(demo.anonimo('POST', '/solicitudes-contacto', mensaje).estado).toBe(201);
    expect(demo.anonimo('POST', '/solicitudes-contacto', mensaje).estado).toBe(200);
    expect(demo.administrador('GET', '/solicitudes-contacto').cuerpo.totalElementos).toBe(2);
  });

  it('gestiona usuarios, prestaciones y agenda', () => {
    const demo = preparar();
    const usuario = demo.administrador('POST', '/usuarios', { nombreCompleto: 'Profesional Demo', correo: 'nuevo@example.test', rol: 'NUTRICIONISTA' });
    expect(usuario.estado).toBe(201);
    expect(demo.administrador('POST', '/nutricionistas', { usuarioId: usuario.cuerpo.id, nombreCompleto: 'Profesional Demo', especialidades: ['General'] }).estado).toBe(201);
    expect(demo.administrador('POST', '/servicios', { nombre: 'Control nutricional', descripcion: 'x', categoria: 'Control', duracionMinutos: 30, precioReferencial: 1 }).estado).toBe(409);
    const bloqueo = { inicio: '2027-04-01T12:00:00Z', fin: '2027-04-01T13:00:00Z', motivo: 'Capacitación ficticia', tipo: 'BLOQUEO' };
    expect(demo.profesional('POST', '/agendas/nutricionista-daniela/bloqueos', bloqueo).estado).toBe(201);
    expect(demo.profesional('GET', '/agendas/nutricionista-carolina').estado).toBe(403);
  });
});
