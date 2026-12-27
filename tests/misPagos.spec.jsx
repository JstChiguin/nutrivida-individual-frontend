import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import MisPagos from '../src/paginas/MisPagos.jsx';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { crearUsuario, guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/agendaApi.js', () => ({
  agendaApi: { listarPagosPropios: vi.fn(), consultarCita: vi.fn() },
}));

const APROBADO = {
  id: 'pg1', citaId: 'c1', monto: 25000, estado: 'APROBADO_SIMULADO', metodo: 'TARJETA_SIMULADA',
  creadoEn: '2026-11-01T12:00:00Z', comprobante: { numero: 'NV-20261101-AAAAAA', emitidoEn: '2026-11-01T12:00:00Z' },
};
const RECHAZADO = { id: 'pg2', citaId: 'c1', monto: 25000, estado: 'RECHAZADO_SIMULADO', metodo: 'TARJETA_SIMULADA', creadoEn: '2026-11-01T11:00:00Z' };

describe('Historial de pagos del paciente', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    guardarSesionDePrueba('PACIENTE');
    agendaApi.listarPagosPropios.mockResolvedValue({ contenido: [APROBADO, RECHAZADO], totalPaginas: 1 });
  });

  it('lista los pagos y ofrece comprobante solo cuando existe', async () => {
    renderizarEn(<MisPagos />);

    expect(await screen.findByText('Comprobante NV-20261101-AAAAAA')).toBeTruthy();
    expect(screen.getByText('Sin comprobante')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Ver comprobante' })).toHaveLength(1);
  });

  it('filtra por estado consultando nuevamente el servidor', async () => {
    const usuario = crearUsuario();
    renderizarEn(<MisPagos />);
    await screen.findByText('Sin comprobante');

    await usuario.selectOptions(screen.getByLabelText('Estado'), 'ANULADO');

    await waitFor(() => expect(agendaApi.listarPagosPropios).toHaveBeenLastCalledWith({ pagina: 0, tamano: 10, estado: 'ANULADO' }));
  });

  it('abre el comprobante con los datos de la cita', async () => {
    agendaApi.consultarCita.mockResolvedValue({ id: 'c1', nombreServicio: 'Control nutricional', nombreNutricionista: 'Ana Ficticia', inicio: '2026-11-03T12:00:00Z' });
    const usuario = crearUsuario();
    renderizarEn(<MisPagos />);

    await usuario.click(await screen.findByRole('button', { name: 'Ver comprobante' }));

    expect(await screen.findByText('Control nutricional')).toBeTruthy();
    expect(agendaApi.consultarCita).toHaveBeenCalledWith('c1');
  });

  it('mantiene el mapa en su propio contexto de apilamiento para no cubrir la navegación', () => {
    const estilos = readFileSync('src/estilos-integracion.css', 'utf8');

    expect(estilos).toMatch(/\.mapa-interactivo \{\s*position: relative;\s*isolation: isolate;/);
  });
});
