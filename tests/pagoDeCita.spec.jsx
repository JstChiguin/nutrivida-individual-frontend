import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { render } from '@testing-library/react';
import MisCitas from '../src/paginas/MisCitas.jsx';
import { ProveedorAutenticacion } from '../src/contexto/ProveedorAutenticacion.jsx';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { ErrorApi } from '../src/servicios/clienteApi.js';
import { guardarSesionDePrueba, renderizarEn, crearUsuario } from './ayudas.jsx';

vi.mock('../src/servicios/agendaApi.js', () => ({
  agendaApi: {
    listarCitas: vi.fn(), cancelarCita: vi.fn(), reprogramarCita: vi.fn(), listarRecordatorios: vi.fn(),
    listarPagosDeCita: vi.fn(), pagarCita: vi.fn(),
  },
}));

const CITA = {
  id: 'c1', pacienteId: 'p1', nombrePaciente: 'Pedro Ficticio', nutricionistaId: 'n1', nombreNutricionista: 'Ana Ficticia',
  servicioId: 's1', nombreServicio: 'Control nutricional', duracionMinutos: 30, precioReferencial: 25000,
  inicio: '2026-11-03T12:00:00Z', fin: '2026-11-03T12:30:00Z', motivoConsulta: 'Control de peso', estado: 'SOLICITADA', pagada: false,
};
const PAGO_APROBADO = {
  id: 'pg1', citaId: 'c1', monto: 25000, estado: 'APROBADO_SIMULADO', metodo: 'TRANSFERENCIA_SIMULADA',
  comprobante: { numero: 'NV-20261102-ABC123', emitidoEn: '2026-11-02T15:30:00Z', glosa: 'COMPROBANTE FICTICIO - PAGO SIMULADO SIN VALOR TRIBUTARIO' },
};
const PAGO_RECHAZADO = { id: 'pg0', citaId: 'c1', monto: 25000, estado: 'RECHAZADO_SIMULADO', metodo: 'TARJETA_SIMULADA', comprobante: null };

async function abrirPago() {
  await crearUsuario().click(await screen.findByRole('button', { name: 'Pagar' }));
}

function prepararListadoQueSePaga() {
  agendaApi.listarCitas.mockResolvedValueOnce({ contenido: [CITA], totalPaginas: 1 });
  agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, pagada: true }], totalPaginas: 1 });
}

describe('Pago de una cita desde Mis citas', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    guardarSesionDePrueba('PACIENTE');
    agendaApi.listarRecordatorios.mockResolvedValue([]);
    agendaApi.listarPagosDeCita.mockResolvedValue([PAGO_APROBADO]);
  });

  it('presenta el resumen de pago con los datos reales de la cita y el aviso de modo demostración', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    await abrirPago();

    const panel = screen.getByRole('region', { name: 'Pago de la cita' });
    const dato = (etiqueta) => within(panel).getByText(etiqueta, { selector: 'dt' }).closest('div').textContent;
    expect(dato('Servicio')).toContain('Control nutricional');
    expect(dato('Profesional')).toContain('Ana Ficticia');
    expect(dato('Fecha')).toContain('03-11-2026');
    expect(dato('Hora')).toContain('09:00');
    expect(dato('Duración')).toContain('30 min');
    expect(within(panel).getByText('Total a pagar').closest('p').textContent).toContain('25.000');
    expect(within(panel).getByText(/esta operación es una simulación académica/)).toBeTruthy();
    expect(within(panel).getByText(/No se realizará ningún cobro real/)).toBeTruthy();
    expect(within(panel).getByLabelText('Método de pago')).toBeTruthy();
    expect(within(panel).getByLabelText('Simular un pago rechazado (demostración)')).toBeTruthy();
    expect(within(panel).queryByLabelText(/tarjeta|cvv|número/i)).toBeNull();
  });

  it('no utiliza la palabra simulado en los botones, títulos y etiquetas del proceso de pago', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    await abrirPago();

    const panel = screen.getByRole('region', { name: 'Pago de la cita' });
    const textos = [...panel.querySelectorAll('button, h3, label, option')].map((elemento) => elemento.textContent);
    expect(textos.filter((texto) => /simulad/i.test(texto))).toEqual([]);
    expect(within(panel).getByLabelText('Simular un pago rechazado (demostración)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pagar' })).toBeTruthy();
    expect(within(panel).getByRole('button', { name: 'Confirmar pago' })).toBeTruthy();
  });

  it('no muestra confirmaciones mientras el backend responde', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    let resolver;
    agendaApi.pagarCita.mockReturnValue(new Promise((resolverPromesa) => { resolver = resolverPromesa; }));
    renderizarEn(<MisCitas />);
    await abrirPago();

    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirmar pago' }).disabled).toBe(true);
    resolver(PAGO_RECHAZADO);
    expect(await screen.findByRole('dialog', { name: 'Pago rechazado' })).toBeTruthy();
  });

  it('protege contra envíos duplicados del pago', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    let resolver;
    agendaApi.pagarCita.mockReturnValue(new Promise((resolverPromesa) => { resolver = resolverPromesa; }));
    renderizarEn(<MisCitas />);
    await abrirPago();

    const confirmar = screen.getByRole('button', { name: 'Confirmar pago' });
    await crearUsuario().click(confirmar);
    await crearUsuario().click(confirmar);
    await crearUsuario().dblClick(confirmar);

    expect(agendaApi.pagarCita).toHaveBeenCalledTimes(1);
    resolver(PAGO_APROBADO);
    await screen.findByRole('dialog', { name: '¡Pago exitoso!' });
  });

  it('tras un pago aprobado actualiza la tarjeta: etiqueta Pagada, sin botón Pagar y con Ver comprobante', async () => {
    prepararListadoQueSePaga();
    agendaApi.pagarCita.mockResolvedValue(PAGO_APROBADO);
    renderizarEn(<MisCitas />);
    await abrirPago();

    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));
    const dialogo = await screen.findByRole('dialog', { name: '¡Pago exitoso!' });
    await crearUsuario().click(within(dialogo).getByRole('button', { name: 'Volver a Mis citas' }));

    expect(await screen.findByText('Pagada')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pagar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ver comprobante' })).toBeTruthy();
    expect(screen.getByText('Solicitada')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(agendaApi.pagarCita).toHaveBeenCalledTimes(1);
  });

  it('muestra en la confirmación de pago exitoso los datos reales devueltos por la API', async () => {
    prepararListadoQueSePaga();
    agendaApi.pagarCita.mockResolvedValue(PAGO_APROBADO);
    renderizarEn(<MisCitas />);
    await abrirPago();

    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));

    const dialogo = await screen.findByRole('dialog', { name: '¡Pago exitoso!' });
    const dato = (etiqueta) => within(dialogo).getByText(etiqueta, { selector: 'dt' }).closest('div').textContent;
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    expect(within(dialogo).getByText('Tu pago fue aprobado correctamente')).toBeTruthy();
    expect(dato('Servicio')).toContain('Control nutricional');
    expect(dato('Monto pagado')).toContain('25.000');
    expect(dato('Estado del pago')).toContain('Pagado');
    expect(dialogo.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    expect(document.activeElement).toBe(within(dialogo).getByRole('button', { name: 'Ver comprobante' }));
    expect(screen.queryByText(/aprobado\. La reserva quedó/)).toBeNull();
  });

  it('permite cerrar la confirmación con Escape y no la repite', async () => {
    prepararListadoQueSePaga();
    agendaApi.pagarCita.mockResolvedValue(PAGO_APROBADO);
    renderizarEn(<MisCitas />);
    await abrirPago();
    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));
    await screen.findByRole('dialog', { name: '¡Pago exitoso!' });

    await crearUsuario().keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Pagada')).toBeTruthy();
  });

  it('no repite la confirmación al volver a cargar la página y conserva el estado pagado', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, pagada: true }], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('Pagada')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pagar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ver comprobante' })).toBeTruthy();
  });

  it('un pago rechazado muestra su ventana, mantiene el panel y permite reintentar con otro método', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    agendaApi.pagarCita.mockResolvedValueOnce(PAGO_RECHAZADO);
    renderizarEn(<MisCitas />);
    await abrirPago();
    await crearUsuario().click(screen.getByLabelText('Simular un pago rechazado (demostración)'));
    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));

    const rechazo = await screen.findByRole('dialog', { name: 'Pago rechazado' });
    expect(within(rechazo).getByText(/El pago fue rechazado\. No se realizó ningún cobro/)).toBeTruthy();
    expect(document.activeElement).toBe(within(rechazo).getByRole('button', { name: 'Reintentar pago' }));
    expect(agendaApi.pagarCita).toHaveBeenCalledTimes(1);

    await crearUsuario().click(within(rechazo).getByRole('button', { name: 'Reintentar pago' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    const metodo = screen.getByLabelText('Método de pago');
    await crearUsuario().selectOptions(metodo, 'EFECTIVO_SIMULADO');
    expect(screen.getByLabelText('Simular un pago rechazado (demostración)').checked).toBe(true);
    expect(agendaApi.pagarCita).toHaveBeenCalledTimes(1);
  });

  it('el botón Volver a Mis citas de la ventana de rechazo cierra el panel sin cobrar', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    agendaApi.pagarCita.mockResolvedValue(PAGO_RECHAZADO);
    renderizarEn(<MisCitas />);
    await abrirPago();
    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));
    const rechazo = await screen.findByRole('dialog', { name: 'Pago rechazado' });

    await crearUsuario().click(within(rechazo).getByRole('button', { name: 'Volver a Mis citas' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Pago de la cita' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Pagar' })).toBeTruthy();
    expect(screen.queryByText('Pagada')).toBeNull();
  });

  it('distingue un error de conexión de un rechazo: sin ventana de rechazo y sin reintentos automáticos', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    agendaApi.pagarCita.mockRejectedValue(new ErrorApi(0, 'SIN_CONEXION', 'No fue posible comunicarse con el servidor. Intente nuevamente.'));
    renderizarEn(<MisCitas />);
    await abrirPago();

    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));

    expect(await screen.findByText(/No fue posible comunicarse con el servidor/)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText(/El pago fue rechazado/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirmar pago' }).disabled).toBe(false);
    expect(agendaApi.pagarCita).toHaveBeenCalledTimes(1);
  });

  it('ante un conflicto 409 informa el motivo, sin ventana de rechazo, y sincroniza el listado', async () => {
    prepararListadoQueSePaga();
    agendaApi.pagarCita.mockRejectedValue(new ErrorApi(409, 'CONFLICTO_DE_NEGOCIO', 'La cita ya tiene un pago aprobado'));
    renderizarEn(<MisCitas />);
    await abrirPago();

    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));

    await waitFor(() => expect(agendaApi.listarCitas).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Pagada')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pagar' })).toBeNull();
  });

  it('el comprobante muestra los datos reales y la leyenda ficticia, y se consulta de nuevo con el mismo número', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, estado: 'CONFIRMADA', pagada: true }], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver comprobante' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Comprobante de pago' });
    const dato = (etiqueta) => within(dialogo).getByText(etiqueta, { selector: 'dt' }).closest('div').textContent;
    expect(within(dialogo).getByRole('heading', { name: 'Comprobante de pago' })).toBeTruthy();
    expect(within(dialogo).getByRole('img', { name: 'Logo de NutriVida' })).toBeTruthy();
    expect(dato('N.º de comprobante')).toContain('NV-20261102-ABC123');
    expect(dato('Prestación')).toContain('Control nutricional');
    expect(dato('Profesional')).toContain('Ana Ficticia');
    expect(dato('Fecha y hora de la atención')).toContain('03-11-2026, 09:00');
    expect(dato('Método de pago')).toContain('Transferencia');
    expect(dato('Estado')).toContain('Pagado');
    expect(within(dialogo).getByText('Monto total').closest('p').textContent).toContain('25.000');
    expect(within(dialogo).getByText('Documento ficticio, sin valor tributario. No acredita un pago real.')).toBeTruthy();
    expect(within(dialogo).queryByText(/PAGO SIMULADO/)).toBeNull();

    await crearUsuario().click(within(dialogo).getByRole('button', { name: 'Cerrar' }));
    await crearUsuario().click(screen.getByRole('button', { name: 'Ver comprobante' }));
    expect((await screen.findByRole('dialog')).textContent).toContain('NV-20261102-ABC123');
    expect(agendaApi.listarPagosDeCita).toHaveBeenCalledTimes(2);
  });

  it('permite imprimir el comprobante y no imprime si no existe', async () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, pagada: true }], totalPaginas: 1 });
    renderizarEn(<MisCitas />);
    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver comprobante' }));
    await screen.findByRole('heading', { name: 'Comprobante de pago' });

    await crearUsuario().click(screen.getByRole('button', { name: 'Imprimir comprobante' }));

    expect(imprimir).toHaveBeenCalledTimes(1);
    imprimir.mockRestore();
  });

  it('informa cuando no se encuentra el comprobante y deshabilita la impresión', async () => {
    agendaApi.listarPagosDeCita.mockResolvedValue([PAGO_RECHAZADO]);
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, pagada: true }], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver comprobante' }));

    expect(await screen.findByText('No se encontró un comprobante para esta cita.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Imprimir comprobante' }).disabled).toBe(true);
  });

  it('muestra el error al consultar el comprobante y permite reintentar', async () => {
    agendaApi.listarPagosDeCita.mockRejectedValueOnce(new ErrorApi(500, 'ERROR_INTERNO', 'No pudimos cargar el comprobante'));
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, pagada: true }], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    await crearUsuario().click(await screen.findByRole('button', { name: 'Ver comprobante' }));
    expect(await screen.findByText('No pudimos cargar el comprobante')).toBeTruthy();

    await crearUsuario().click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Comprobante de pago' })).toBeTruthy();
  });

  it('no muestra avisos obsoletos de la navegación anterior al abrir Mis citas', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    render(
      <MemoryRouter initialEntries={[{ pathname: '/mis-citas', state: { mensaje: 'Solicitud enviada. Recibirás la confirmación del profesional.' } }]}>
        <ProveedorAutenticacion><MisCitas /></ProveedorAutenticacion>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Control nutricional' })).toBeTruthy();
    expect(screen.queryByText(/Solicitud enviada/)).toBeNull();
  });

  it('el pago no cambia el estado de la cita, que sigue Solicitada hasta que el profesional la confirme', async () => {
    prepararListadoQueSePaga();
    agendaApi.pagarCita.mockResolvedValue(PAGO_APROBADO);
    renderizarEn(<MisCitas />);
    await abrirPago();
    await crearUsuario().click(screen.getByRole('button', { name: 'Confirmar pago' }));
    await crearUsuario().click(await screen.findByRole('button', { name: 'Volver a Mis citas' }));

    const tarjeta = (await screen.findByRole('heading', { name: 'Control nutricional' })).closest('li');
    expect(within(tarjeta).getByText('Solicitada')).toBeTruthy();
    expect(within(tarjeta).getByText('Pagada')).toBeTruthy();
    expect(within(tarjeta).queryByText('Confirmada')).toBeNull();
  });
});
