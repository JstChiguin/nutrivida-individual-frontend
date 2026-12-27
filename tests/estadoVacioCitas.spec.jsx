import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MisCitas from '../src/paginas/MisCitas.jsx';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { ErrorApi } from '../src/servicios/clienteApi.js';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/agendaApi.js', () => ({
  agendaApi: {
    listarCitas: vi.fn(), cancelarCita: vi.fn(), reprogramarCita: vi.fn(), listarRecordatorios: vi.fn(), listarPagosDeCita: vi.fn(),
  },
}));

const CITA = {
  id: 'c1', pacienteId: 'p1', nombrePaciente: 'Pedro Ficticio', nutricionistaId: 'n1', nombreNutricionista: 'Ana Ficticia',
  servicioId: 's1', nombreServicio: 'Control nutricional', duracionMinutos: 30, precioReferencial: 25000,
  inicio: '2026-11-03T12:00:00Z', fin: '2026-11-03T12:30:00Z', motivoConsulta: 'Control de peso', estado: 'SOLICITADA', pagada: false,
};

const TITULO_VACIO = '¡Comienza tu bienestar hoy!';

describe('Estado vacío de Mis citas', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    agendaApi.listarRecordatorios.mockResolvedValue([]);
    guardarSesionDePrueba('PACIENTE');
  });

  it('muestra la tarjeta de bienvenida cuando la consulta es exitosa y no hay citas', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [], totalPaginas: 0 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByRole('heading', { name: TITULO_VACIO })).toBeTruthy();
    expect(screen.getByText(
      'Todavía no tienes citas agendadas. Da el primer paso hacia una alimentación más saludable con nuestros profesionales',
    )).toBeTruthy();
    expect(screen.getByRole('img', { name: /agenda/i })).toBeTruthy();
    expect(screen.queryByText('Aún no tienes citas. ¡Solicita la primera!')).toBeNull();
  });

  it('enlaza el botón principal con la reserva y el secundario con los servicios', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [], totalPaginas: 0 });
    renderizarEn(<MisCitas />);

    const principal = await screen.findByRole('link', { name: 'Solicitar mi primera cita' });
    const secundario = screen.getByRole('link', { name: 'Conocer los servicios disponibles' });

    expect(principal.getAttribute('href')).toBe('/mis-citas/nueva');
    expect(secundario.getAttribute('href')).toBe('/servicios');
  });

  it('no duplica el botón de solicitar cita mientras se muestra el estado vacío', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [], totalPaginas: 0 });
    renderizarEn(<MisCitas />);

    await screen.findByRole('heading', { name: TITULO_VACIO });

    expect(screen.queryByRole('link', { name: 'Solicitar nueva cita' })).toBeNull();
    expect(screen.getAllByRole('link', { name: /Solicitar/ })).toHaveLength(1);
  });

  it('no muestra el estado vacío durante la carga y conserva el esqueleto', () => {
    agendaApi.listarCitas.mockReturnValue(new Promise(() => undefined));
    renderizarEn(<MisCitas />);

    expect(screen.queryByRole('heading', { name: TITULO_VACIO })).toBeNull();
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
  });

  it('no muestra el estado vacío cuando ocurre un error y permite reintentar', async () => {
    agendaApi.listarCitas.mockRejectedValueOnce(new ErrorApi(500, 'ERROR_INTERNO', 'No pudimos cargar tus citas'));
    agendaApi.listarCitas.mockResolvedValueOnce({ contenido: [], totalPaginas: 0 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('No pudimos cargar tus citas')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: TITULO_VACIO })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: TITULO_VACIO })).toBeTruthy();
    expect(agendaApi.listarCitas).toHaveBeenCalledTimes(2);
  });

  it('con citas existentes no muestra la tarjeta de bienvenida y conserva la gestión de reservas', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('Control nutricional')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: TITULO_VACIO })).toBeNull();
    expect(screen.getByRole('link', { name: 'Solicitar nueva cita' }).getAttribute('href')).toBe('/mis-citas/nueva');
    ['Pagar', 'Reprogramar', 'Cancelar cita'].forEach((nombre) => {
      expect(screen.getByRole('button', { name: nombre })).toBeTruthy();
    });
  });
});
