import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import MisCitas from '../src/paginas/MisCitas.jsx';
import SolicitarCita from '../src/paginas/SolicitarCita.jsx';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { ErrorApi } from '../src/servicios/clienteApi.js';
import { guardarSesionDePrueba, renderizarEn, crearUsuario, revisarYConfirmar, elegirProfesional, pulsar } from './ayudas.jsx';

vi.mock('../src/servicios/agendaApi.js', () => ({
  agendaApi: {
    consultarDisponibilidad: vi.fn(), solicitarCita: vi.fn(), listarRecordatorios: vi.fn(), listarCitas: vi.fn(),
  },
}));
vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn(), consultarNutricionista: vi.fn() },
}));

const SERVICIO = { id: 's-control', nombre: 'Control ficticio', duracionMinutos: 30, precioReferencial: 20000 };
const PROFESIONAL = { id: 'n-ficticio', nombreCompleto: 'Profesional Ficticio Uno', activo: true, serviciosIds: ['s-control'] };
const HORARIOS = [{ inicio: '2026-11-20T12:00:00.000Z', fin: '2026-11-20T12:30:00.000Z' }];
const CITA_CREADA = {
  id: 'c-nueva', nombreServicio: 'Control ficticio', nombreNutricionista: 'Profesional Ficticio Uno', duracionMinutos: 30,
  precioReferencial: 20000, inicio: '2026-11-20T12:00:00Z', estado: 'SOLICITADA',
};

function renderizar(ruta = '/mis-citas/nueva') {
  return renderizarEn(
    <Routes>
      <Route path="/mis-citas/nueva" element={<SolicitarCita />} />
      <Route path="/mis-citas" element={<MisCitas />} />
    </Routes>,
    ruta,
  );
}

async function completarYEnviar() {
  await crearUsuario().selectOptions(await screen.findByLabelText('Servicio'), 's-control');
  await elegirProfesional('Profesional Ficticio Uno');
  const horarios = await screen.findByRole('list', { name: 'Horarios disponibles' });
  await crearUsuario().click(within(horarios).getAllByRole('button')[0]);
  await crearUsuario().type(screen.getByLabelText('Motivo'), 'Control mensual');
  await revisarYConfirmar();
}

const dato = (dialogo, etiqueta) => within(dialogo).getByText(etiqueta, { selector: 'dt' }).closest('div').textContent;

describe('Confirmación de solicitud de cita exitosa', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    guardarSesionDePrueba('PACIENTE');
    clinicoApi.listarServicios.mockResolvedValue({ contenido: [SERVICIO], pagina: 0, tamano: 100, totalElementos: 1, totalPaginas: 1 });
    clinicoApi.listarNutricionistas.mockResolvedValue({ contenido: [PROFESIONAL], pagina: 0, tamano: 100, totalElementos: 1, totalPaginas: 1 });
    agendaApi.consultarDisponibilidad.mockResolvedValue([{ fecha: '2026-11-20', horarios: HORARIOS }]);
    agendaApi.solicitarCita.mockResolvedValue(CITA_CREADA);
    agendaApi.listarRecordatorios.mockResolvedValue([]);
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA_CREADA, pacienteId: 'p1', pagada: false }], totalPaginas: 1 });
  });

  it('no muestra la ventana mientras el backend responde ni antes de enviar', async () => {
    let resolver;
    agendaApi.solicitarCita.mockReturnValue(new Promise((resolverPromesa) => { resolver = resolverPromesa; }));
    renderizar();
    expect(screen.queryByRole('dialog')).toBeNull();

    await completarYEnviar();
    expect(screen.getByRole('button', { name: 'Enviando…' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();

    resolver(CITA_CREADA);
    expect(await screen.findByRole('dialog', { name: '¡Solicitud enviada con éxito!' })).toBeTruthy();
  });

  it('muestra el resumen con los datos reales devueltos por el backend y el estado Solicitada', async () => {
    renderizar();

    await completarYEnviar();

    const dialogo = await screen.findByRole('dialog', { name: '¡Solicitud enviada con éxito!' });
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    expect(dialogo.textContent).toContain('Tu solicitud de atención nutricional fue registrada correctamente.');
    expect(dialogo.textContent).toContain('El nutricionista todavía debe confirmar la atención.');
    expect(dato(dialogo, 'Servicio')).toContain('Control ficticio');
    expect(dato(dialogo, 'Nutricionista')).toContain('Profesional Ficticio Uno');
    expect(dato(dialogo, 'Fecha')).toContain('20-11-2026');
    expect(dato(dialogo, 'Hora')).toContain('09:00');
    expect(dato(dialogo, 'Duración')).toContain('30 min');
    expect(dato(dialogo, 'Valor de la atención')).toContain('20.000');
    expect(dato(dialogo, 'Estado')).toContain('Solicitada');
    expect(dato(dialogo, 'Estado')).toContain('Pendiente de confirmación');
    expect(dialogo.textContent).not.toMatch(/confirmad[ao]/i);
    expect(dialogo.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
  });

  it('usa las selecciones existentes cuando la respuesta no trae todos los datos y no inventa el estado', async () => {
    agendaApi.solicitarCita.mockResolvedValue({ id: 'c-minima' });
    renderizar();

    await completarYEnviar();

    const dialogo = await screen.findByRole('dialog');
    expect(dato(dialogo, 'Servicio')).toContain('Control ficticio');
    expect(dato(dialogo, 'Nutricionista')).toContain('Profesional Ficticio Uno');
    expect(dato(dialogo, 'Hora')).toContain('09:00');
    expect(dato(dialogo, 'Duración')).toContain('30 min');
    expect(dato(dialogo, 'Valor de la atención')).toContain('20.000');
    expect(within(dialogo).queryByText('Estado', { selector: 'dt' })).toBeNull();
  });

  it('no afirma que está pendiente cuando el estado real es otro', async () => {
    agendaApi.solicitarCita.mockResolvedValue({ ...CITA_CREADA, estado: 'CONFIRMADA' });
    renderizar();

    await completarYEnviar();

    const dialogo = await screen.findByRole('dialog');
    expect(dato(dialogo, 'Estado')).toContain('Confirmada');
    expect(dialogo.textContent).not.toContain('Pendiente de confirmación');
    expect(dialogo.textContent).not.toContain('todavía debe confirmar');
  });

  it('no muestra la ventana cuando el backend rechaza la solicitud', async () => {
    agendaApi.solicitarCita.mockRejectedValueOnce(new ErrorApi(409, 'CONFLICTO_DE_NEGOCIO', 'El horario seleccionado ya no está disponible'));
    renderizar();

    await completarYEnviar();

    expect(await screen.findByText('El horario seleccionado ya no está disponible')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Revisar solicitud' }).disabled).toBe(false);
  });

  it('no muestra la ventana si falla la validación del motivo', async () => {
    renderizar();
    await crearUsuario().selectOptions(await screen.findByLabelText('Servicio'), 's-control');
    await elegirProfesional('Profesional Ficticio Uno');
    const horarios = await screen.findByRole('list', { name: 'Horarios disponibles' });
    await crearUsuario().click(within(horarios).getAllByRole('button')[0]);

    await pulsar('Revisar solicitud');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(agendaApi.solicitarCita).not.toHaveBeenCalled();
  });

  it('lleva a Mis citas con el botón, sin duplicar el aviso verde anterior', async () => {
    renderizar();
    await completarYEnviar();

    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver mis citas' }));

    expect(await screen.findByRole('heading', { name: 'Mis citas' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText(/Solicitud enviada\. Recibirás/)).toBeNull();
    expect(screen.getByText('Solicitada')).toBeTruthy();
  });

  it('permite continuar hacia Mis citas con la tecla Escape', async () => {
    renderizar();
    await completarYEnviar();
    await screen.findByRole('dialog');

    await crearUsuario().keyboard('{Escape}');

    expect(await screen.findByRole('heading', { name: 'Mis citas' })).toBeTruthy();
  });

  it('coloca el foco en el botón y lo mantiene dentro de la ventana', async () => {
    renderizar();
    await completarYEnviar();

    const boton = await screen.findByRole('button', { name: 'Ver mis citas' });
    expect(document.activeElement).toBe(boton);
    await crearUsuario().tab();
    expect(document.activeElement).toBe(boton);
    await crearUsuario().tab({ shift: true });
    expect(document.activeElement).toBe(boton);
  });

  it('no repite la confirmación al volver a abrir la solicitud ni al recargar la página', async () => {
    renderizar();
    await completarYEnviar();
    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver mis citas' }));
    await screen.findByRole('heading', { name: 'Mis citas' });

    renderizar('/mis-citas/nueva');

    expect(await screen.findAllByLabelText('Servicio')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
