import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import SolicitarCita from '../src/paginas/SolicitarCita.jsx';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { ErrorApi } from '../src/servicios/clienteApi.js';
import { guardarSesionDePrueba, renderizarEn, crearUsuario, revisarYConfirmar, elegirProfesional, pulsar } from './ayudas.jsx';

vi.mock('../src/servicios/agendaApi.js', () => ({
  agendaApi: { consultarDisponibilidad: vi.fn(), solicitarCita: vi.fn(), listarRecordatorios: vi.fn() },
}));
vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn(), consultarNutricionista: vi.fn() },
}));

const SERVICIOS = [
  { id: 's-control', nombre: 'Control ficticio', duracionMinutos: 30, precioReferencial: 20000 },
  { id: 's-deporte', nombre: 'Nutrición deportiva ficticia', duracionMinutos: 45, precioReferencial: 30000 },
];
const PROFESIONAL = { id: 'n-ficticio', nombreCompleto: 'Profesional Ficticio Uno', activo: true, serviciosIds: ['s-control', 's-deporte'] };
const HORARIOS = [
  { inicio: '2026-11-20T12:00:00.000Z', fin: '2026-11-20T12:30:00.000Z' },
  { inicio: '2026-11-20T12:30:00.000Z', fin: '2026-11-20T13:00:00.000Z' },
];

function renderizar(ruta = '/mis-citas/nueva') {
  return renderizarEn(
    <Routes>
      <Route path="/mis-citas/nueva" element={<SolicitarCita />} />
      <Route path="/mis-citas" element={<p>Listado de mis citas</p>} />
    </Routes>,
    ruta,
  );
}

const resumen = () => screen.getByRole('complementary', { name: 'Resumen de tu reserva' });
const fila = (etiqueta) => within(resumen()).getByText(etiqueta, { selector: '.resumen-reserva-etiqueta' }).closest('li');
const pasoDelIndicador = (nombre) => within(screen.getByRole('list', { name: 'Progreso de la solicitud' }))
  .getByText(nombre, { selector: '.indicador-paso-nombre' }).closest('li');

async function elegirServicioYProfesional() {
  await crearUsuario().selectOptions(await screen.findByLabelText('Servicio'), 's-control');
  await elegirProfesional('Profesional Ficticio Uno');
}

async function elegirHorario(indice = 0) {
  const horarios = await screen.findByRole('list', { name: 'Horarios disponibles' });
  const boton = within(horarios).getAllByRole('button')[indice];
  await crearUsuario().click(boton);
  return boton;
}

describe('Solicitud de cita con resumen dinámico', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    guardarSesionDePrueba('PACIENTE');
    clinicoApi.listarServicios.mockResolvedValue({ contenido: SERVICIOS, pagina: 0, tamano: 100, totalElementos: 2, totalPaginas: 1 });
    clinicoApi.listarNutricionistas.mockResolvedValue({ contenido: [PROFESIONAL], pagina: 0, tamano: 100, totalElementos: 1, totalPaginas: 1 });
    clinicoApi.consultarNutricionista.mockResolvedValue(PROFESIONAL);
    agendaApi.consultarDisponibilidad.mockResolvedValue([{ fecha: '2026-11-20', horarios: HORARIOS }]);
    agendaApi.solicitarCita.mockResolvedValue({ id: 'c-nueva' });
  });

  it('muestra desde el comienzo el resumen con los seis datos pendientes y el botón deshabilitado', async () => {
    renderizar();

    await screen.findByLabelText('Servicio');
    ['Servicio', 'Nutricionista', 'Fecha', 'Hora', 'Duración', 'Valor de la atención'].forEach((etiqueta) => {
      expect(fila(etiqueta).textContent).toContain('Pendiente');
    });
    expect(within(resumen()).queryByRole('button', { name: /^Quitar/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Revisar solicitud' })).toHaveLength(1);
    expect(within(resumen()).getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(true);
  });

  it('coloca el botón de confirmación después del resumen dentro del mismo formulario', async () => {
    renderizar();
    await screen.findByLabelText('Servicio');

    const boton = screen.getByRole('button', { name: 'Revisar solicitud' });
    const lista = within(resumen()).getAllByRole('listitem')[0];

    expect(boton.type).toBe('submit');
    expect(lista.compareDocumentPosition(boton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(boton.closest('form')).toBe(resumen().closest('form'));
  });

  it('completa el resumen y el indicador a medida que se hacen las selecciones', async () => {
    renderizar();

    expect(pasoDelIndicador('Servicio').getAttribute('aria-current')).toBe('step');
    await crearUsuario().selectOptions(await screen.findByLabelText('Servicio'), 's-control');
    expect(fila('Servicio').textContent).toContain('Control ficticio');
    expect(fila('Duración').textContent).toContain('30 min');
    expect(fila('Valor de la atención').textContent).toContain('20.000');
    expect(pasoDelIndicador('Servicio').textContent).toContain('completado');
    expect(pasoDelIndicador('Nutricionista').getAttribute('aria-current')).toBe('step');

    await elegirProfesional('Profesional Ficticio Uno');
    expect(fila('Nutricionista').textContent).toContain('Profesional Ficticio Uno');
    expect(pasoDelIndicador('Fecha y hora').getAttribute('aria-current')).toBe('step');

    await elegirHorario(0);
    expect(fila('Fecha').textContent).toContain('20-11-2026');
    expect(fila('Hora').textContent).toContain('09:00');
    expect(pasoDelIndicador('Motivo').getAttribute('aria-current')).toBe('step');
    expect(within(resumen()).getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(false);

    await crearUsuario().type(screen.getByLabelText('Motivo'), 'Control mensual');
    expect(pasoDelIndicador('Motivo').textContent).toContain('completado');
    expect(pasoDelIndicador('Revisión').getAttribute('aria-current')).toBe('step');
  });

  it('muestra los campos de forma progresiva según las selecciones', async () => {
    renderizar();

    await screen.findByLabelText('Servicio');
    expect(screen.queryByRole('group', { name: 'Nutricionista' })).toBeNull();
    expect(screen.queryByRole('list', { name: 'Horarios disponibles' })).toBeNull();
    expect(screen.queryByLabelText('Motivo')).toBeNull();

    await elegirServicioYProfesional();
    expect(await screen.findByRole('list', { name: 'Horarios disponibles' })).toBeTruthy();
    expect(screen.queryByLabelText('Motivo')).toBeNull();

    await elegirHorario(0);
    expect(screen.getByLabelText('Motivo')).toBeTruthy();
  });

  it('diferencia el horario seleccionado y permite cambiarlo o quitarlo', async () => {
    renderizar();
    await elegirServicioYProfesional();

    const primero = await elegirHorario(0);
    expect(primero.getAttribute('aria-pressed')).toBe('true');
    expect(primero.className).toContain('boton-primario');
    const segundo = within(screen.getByRole('list', { name: 'Horarios disponibles' })).getAllByRole('button')[1];
    expect(segundo.getAttribute('aria-pressed')).toBe('false');

    await crearUsuario().click(segundo);
    expect(segundo.getAttribute('aria-pressed')).toBe('true');
    expect(fila('Hora').textContent).toContain('09:30');

    await crearUsuario().click(within(resumen()).getByRole('button', { name: 'Quitar Fecha y hora' }));
    expect(fila('Hora').textContent).toContain('Pendiente');
    expect(screen.queryByLabelText('Motivo')).toBeNull();
    expect(within(resumen()).getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(true);
  });

  it('invalida el horario y el motivo al cambiar el servicio y conserva los datos reales', async () => {
    renderizar();
    await elegirServicioYProfesional();
    await elegirHorario(0);

    await crearUsuario().selectOptions(screen.getByLabelText('Servicio'), 's-deporte');

    expect(fila('Servicio').textContent).toContain('Nutrición deportiva ficticia');
    expect(fila('Duración').textContent).toContain('45 min');
    expect(fila('Valor de la atención').textContent).toContain('30.000');
    expect(fila('Hora').textContent).toContain('Pendiente');
    expect(fila('Fecha').textContent).toContain('Pendiente');
    expect(screen.queryByLabelText('Motivo')).toBeNull();
    expect(within(resumen()).getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(true);
  });

  it('al quitar el servicio se invalidan duración, valor y horario', async () => {
    renderizar();
    await elegirServicioYProfesional();
    await elegirHorario(0);

    await crearUsuario().click(within(resumen()).getByRole('button', { name: 'Quitar Servicio' }));

    ['Servicio', 'Hora', 'Duración', 'Valor de la atención'].forEach((etiqueta) => {
      expect(fila(etiqueta).textContent).toContain('Pendiente');
    });
    expect(screen.getByLabelText('Servicio').value).toBe('');
    expect(screen.queryByRole('list', { name: 'Horarios disponibles' })).toBeNull();
  });

  it('no permite reservar cuando no hay horarios disponibles y no inventa ninguno', async () => {
    agendaApi.consultarDisponibilidad.mockResolvedValue([{ fecha: '2026-11-20', horarios: [] }]);
    renderizar();

    await elegirServicioYProfesional();

    expect(await screen.findByText('No hay horarios disponibles para esta fecha.')).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Horarios disponibles' })).toBeNull();
    expect(within(resumen()).getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(true);
    expect(agendaApi.solicitarCita).not.toHaveBeenCalled();
  });

  it('muestra el error de disponibilidad y permite reintentar sin habilitar el envío', async () => {
    agendaApi.consultarDisponibilidad.mockRejectedValueOnce(new ErrorApi(500, 'ERROR_INTERNO', 'No pudimos consultar los horarios'));
    renderizar();

    await elegirServicioYProfesional();

    expect(await screen.findByText('No pudimos consultar los horarios')).toBeTruthy();
    expect(within(resumen()).getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(true);
    await crearUsuario().click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('list', { name: 'Horarios disponibles' })).toBeTruthy();
  });

  it('muestra el estado de carga de los servicios sin habilitar el envío', () => {
    clinicoApi.listarServicios.mockReturnValue(new Promise(() => undefined));
    renderizar();

    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
    expect(within(resumen()).getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(true);
  });

  it('muestra el estado vacío cuando el servicio no tiene profesionales', async () => {
    clinicoApi.listarNutricionistas.mockResolvedValue({ contenido: [], pagina: 0, tamano: 100, totalElementos: 0, totalPaginas: 0 });
    renderizar();

    await crearUsuario().selectOptions(await screen.findByLabelText('Servicio'), 's-control');

    expect(await screen.findByText('No hay profesionales disponibles para este servicio.')).toBeTruthy();
    expect(fila('Nutricionista').textContent).toContain('Pendiente');
  });

  it('mantiene la validación del motivo con mínimo de cinco caracteres', async () => {
    renderizar();
    await elegirServicioYProfesional();
    await elegirHorario(0);
    await crearUsuario().type(screen.getByLabelText('Motivo'), 'abcd');

    await pulsar('Revisar solicitud');

    expect(screen.getByText(/Describe brevemente el motivo/)).toBeTruthy();
    expect(agendaApi.solicitarCita).not.toHaveBeenCalled();

    await crearUsuario().type(screen.getByLabelText('Motivo'), 'e');
    await revisarYConfirmar();
    expect(agendaApi.solicitarCita).toHaveBeenCalledWith({
      nutricionistaId: 'n-ficticio', servicioId: 's-control', inicio: '2026-11-20T12:00:00.000Z', motivoConsulta: 'abcde',
    });
  });

  it('protege contra envíos duplicados mientras la solicitud está en curso', async () => {
    let resolver;
    agendaApi.solicitarCita.mockReturnValue(new Promise((resolverPromesa) => { resolver = resolverPromesa; }));
    renderizar();
    await elegirServicioYProfesional();
    await elegirHorario(0);
    await crearUsuario().type(screen.getByLabelText('Motivo'), 'Control mensual');

    await revisarYConfirmar();
    const enviando = screen.getByRole('button', { name: 'Enviando…' });
    await crearUsuario().click(enviando);
    await crearUsuario().keyboard('{Enter}');

    expect(enviando.disabled).toBe(true);
    expect(enviando.querySelector('.nv-spinner')).toBeTruthy();
    expect(agendaApi.solicitarCita).toHaveBeenCalledTimes(1);

    resolver({ id: 'c-nueva' });
    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver mis citas' }));
    expect(await screen.findByText('Listado de mis citas')).toBeTruthy();
  });

  it('permite confirmar con el teclado desde el botón del resumen', async () => {
    renderizar();
    await elegirServicioYProfesional();
    await elegirHorario(0);
    await crearUsuario().type(screen.getByLabelText('Motivo'), 'Control mensual');

    screen.getByRole('button', { name: 'Revisar solicitud' }).focus();
    await crearUsuario().keyboard('{Enter}');
    (await screen.findByRole('button', { name: 'Confirmar solicitud' })).focus();
    await crearUsuario().keyboard('{Enter}');

    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver mis citas' }));
    expect(await screen.findByText('Listado de mis citas')).toBeTruthy();
    expect(agendaApi.solicitarCita).toHaveBeenCalledTimes(1);
  });

  it('muestra el conflicto del backend y vuelve a habilitar el envío', async () => {
    agendaApi.solicitarCita.mockRejectedValueOnce(new ErrorApi(409, 'CONFLICTO_DE_NEGOCIO', 'El horario seleccionado ya no está disponible'));
    renderizar();
    await elegirServicioYProfesional();
    await elegirHorario(0);
    await crearUsuario().type(screen.getByLabelText('Motivo'), 'Control mensual');

    await revisarYConfirmar();

    expect(await screen.findByText('El horario seleccionado ya no está disponible')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(false);
  });
});
