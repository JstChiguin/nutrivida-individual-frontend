import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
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

const BASE = {
  pacienteId: 'p1', nutricionistaId: 'n1', nombreNutricionista: 'Ana Ficticia', servicioId: 's1', nombreServicio: 'Control nutricional',
  duracionMinutos: 30, precioReferencial: 25000, inicio: '2026-11-03T12:00:00Z', fin: '2026-11-03T12:30:00Z',
  motivoConsulta: 'Control de peso', pagada: false,
};
const ESTADOS = [
  ['SOLICITADA', 'Solicitada'], ['CONFIRMADA', 'Confirmada'], ['RECHAZADA', 'Rechazada'],
  ['CANCELADA', 'Cancelada'], ['REALIZADA', 'Realizada'], ['INASISTENCIA', 'Inasistencia'],
];

const citas = (...estados) => ({
  contenido: estados.map((estado, indice) => ({ ...BASE, id: `c${indice}`, estado })), totalPaginas: 1,
});

describe('Presentación de las citas existentes', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    agendaApi.listarRecordatorios.mockResolvedValue([]);
    guardarSesionDePrueba('PACIENTE');
  });

  it('conserva la semántica de lista sin viñetas visibles y muestra cada cita como elemento', async () => {
    agendaApi.listarCitas.mockResolvedValue(citas('SOLICITADA', 'CONFIRMADA'));
    renderizarEn(<MisCitas />);

    const lista = await screen.findByRole('list');
    expect(lista.className).toContain('cita-lista');
    expect(lista.getAttribute('role')).toBe('list');
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2);
  });

  it('muestra el servicio destacado y los datos de la cita sin información inventada', async () => {
    agendaApi.listarCitas.mockResolvedValue(citas('SOLICITADA'));
    renderizarEn(<MisCitas />);

    const tarjeta = (await screen.findByRole('heading', { name: 'Control nutricional' })).closest('li');
    const dato = (etiqueta) => within(tarjeta).getByText(etiqueta, { selector: 'dt' }).closest('div').textContent;
    expect(dato('Nutricionista')).toContain('Ana Ficticia');
    expect(dato('Fecha')).toContain('03-11-2026');
    expect(dato('Hora')).toContain('09:00');
    expect(dato('Duración')).toContain('30 min');
    expect(dato('Valor')).toContain('25.000');
    expect(tarjeta.querySelector('.cita-icono svg')).toBeTruthy();
  });

  it.each(ESTADOS)('muestra el estado %s con etiqueta de texto, símbolo decorativo y clase propia', async (estado, etiqueta) => {
    agendaApi.listarCitas.mockResolvedValue(citas(estado));
    renderizarEn(<MisCitas />);

    const texto = await screen.findByText(etiqueta);
    const chip = texto.closest('.etiqueta-estado');
    expect(chip.className).toContain(`etiqueta-estado-${estado.toLowerCase()}`);
    expect(chip.querySelector('.etiqueta-estado-simbolo').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('listitem').className).toContain(`cita-tarjeta-${estado.toLowerCase()}`);
  });

  it.each([['SOLICITADA'], ['CONFIRMADA']])('ofrece pagar, reprogramar y cancelar en una cita %s', async (estado) => {
    agendaApi.listarCitas.mockResolvedValue(citas(estado));
    renderizarEn(<MisCitas />);

    await screen.findByRole('heading', { name: 'Control nutricional' });
    ['Pagar', 'Reprogramar', 'Cancelar cita'].forEach((nombre) => {
      expect(screen.getByRole('button', { name: nombre })).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: 'Ver comprobante' })).toBeNull();
  });

  it.each([['RECHAZADA'], ['CANCELADA'], ['REALIZADA'], ['INASISTENCIA']])(
    'no muestra acciones en una cita %s',
    async (estado) => {
      agendaApi.listarCitas.mockResolvedValue(citas(estado));
      renderizarEn(<MisCitas />);

      await screen.findByRole('heading', { name: 'Control nutricional' });
      expect(screen.queryByRole('button', { name: /Pagar|Reprogramar|Cancelar|comprobante/ })).toBeNull();
    },
  );

  it('en una cita pagada ofrece ver el comprobante en lugar de pagar y muestra la insignia', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...BASE, id: 'cp', estado: 'CONFIRMADA', pagada: true }], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('Pagada')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver comprobante' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pagar' })).toBeNull();
  });

  it('conserva la cancelación con el mismo motivo y recarga el listado', async () => {
    agendaApi.listarCitas.mockResolvedValue(citas('SOLICITADA'));
    agendaApi.cancelarCita.mockResolvedValue({});
    renderizarEn(<MisCitas />);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar cita' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Sí, cancelar la cita' }));

    expect(agendaApi.cancelarCita).toHaveBeenCalledWith('c0', 'Cancelada por el paciente');
    expect(await screen.findByText('Cita cancelada')).toBeTruthy();
    expect(agendaApi.listarCitas).toHaveBeenCalledTimes(2);
  });

  it('no muestra la tarjeta de bienvenida cuando hay citas ni durante la carga o el error', async () => {
    agendaApi.listarCitas.mockResolvedValueOnce(citas('SOLICITADA'));
    const { unmount } = renderizarEn(<MisCitas />);
    await screen.findByRole('heading', { name: 'Control nutricional' });
    expect(screen.queryByRole('heading', { name: '¡Comienza tu bienestar hoy!' })).toBeNull();
    unmount();

    agendaApi.listarCitas.mockReturnValueOnce(new Promise(() => undefined));
    renderizarEn(<MisCitas />);
    expect(screen.queryByRole('heading', { name: '¡Comienza tu bienestar hoy!' })).toBeNull();
  });

  it('conserva el error con reintento', async () => {
    agendaApi.listarCitas.mockRejectedValueOnce(new ErrorApi(500, 'ERROR_INTERNO', 'No pudimos cargar tus citas'));
    agendaApi.listarCitas.mockResolvedValueOnce(citas('SOLICITADA'));
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('No pudimos cargar tus citas')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Control nutricional' })).toBeTruthy();
  });
});
