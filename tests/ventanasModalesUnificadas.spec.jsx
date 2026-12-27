import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ModalBienvenidaRegistro from '../src/components/paginas/ModalBienvenidaRegistro.jsx';
import ModalComprobante from '../src/components/citas/ModalComprobante.jsx';
import ModalPagoExitoso from '../src/components/citas/ModalPagoExitoso.jsx';
import ModalPagoRechazado from '../src/components/citas/ModalPagoRechazado.jsx';
import ModalSolicitudExitosa from '../src/components/citas/ModalSolicitudExitosa.jsx';
import { VentanaModal } from '../src/components/ui/VentanaModal.jsx';
import { agendaApi } from '../src/servicios/agendaApi.js';

vi.mock('../src/servicios/agendaApi.js', () => ({ agendaApi: { listarPagosDeCita: vi.fn() } }));

const CITA = {
  id: 'c1', nombreServicio: 'Control nutricional', nombreNutricionista: 'Ana Ficticia', inicio: '2026-11-03T12:00:00Z',
  duracionMinutos: 30, precioReferencial: 25000, estado: 'SOLICITADA',
};
const PAGO = {
  id: 'pg1', citaId: 'c1', monto: 25000, estado: 'APROBADO_SIMULADO', metodo: 'TARJETA_SIMULADA',
  comprobante: { numero: 'NV-20261102-ABC123', emitidoEn: '2026-11-02T12:00:00Z', glosa: 'x' },
};

const VENTANAS = [
  ['registro exitoso', 'exito', () => <ModalBienvenidaRegistro alSolicitarCita={vi.fn()} alExplorarCuenta={vi.fn()} />],
  ['solicitud exitosa', 'exito', () => <ModalSolicitudExitosa datos={{ ...CITA, estado: 'SOLICITADA' }} alVerCitas={vi.fn()} />],
  ['pago exitoso', 'exito', () => <ModalPagoExitoso cita={CITA} pago={PAGO} alVerComprobante={vi.fn()} alVolver={vi.fn()} />],
  ['pago rechazado', 'error', () => <ModalPagoRechazado alReintentar={vi.fn()} alVolver={vi.fn()} />],
  ['comprobante', 'informacion', () => <ModalComprobante cita={CITA} onCerrar={vi.fn()} />],
];

describe('Estándar compartido de ventanas modales', () => {
  it.each(VENTANAS)('la ventana de %s usa el fondo y el panel compartidos con el tono %s', async (nombre, tono, crear) => {
    agendaApi.listarPagosDeCita.mockResolvedValue([PAGO]);
    render(<MemoryRouter>{crear()}</MemoryRouter>);

    const dialogo = await screen.findByRole('dialog');
    expect(dialogo.className.split(' ')).toEqual(expect.arrayContaining(['ventana-modal', `ventana-modal-${tono}`]));
    expect(dialogo.parentElement.className).toBe('ventana-modal-fondo');
    expect(dialogo.parentElement.parentElement).toBe(document.body);
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    expect(dialogo.getAttribute('aria-labelledby') ?? dialogo.getAttribute('aria-label')).toBeTruthy();
    expect(dialogo.querySelector('[class*="bienvenida"], [class*="pago-modal "]')).toBeNull();
  });

  it.each(VENTANAS.slice(0, 4))('la ventana de %s reutiliza las clases compartidas de título y acciones', (nombre, tono, crear) => {
    render(<MemoryRouter>{crear()}</MemoryRouter>);

    const dialogo = screen.getByRole('dialog');
    expect(dialogo.querySelector('.ventana-modal-titulo')).toBeTruthy();
    expect(dialogo.querySelector('.ventana-modal-acciones, .ventana-modal-boton')).toBeTruthy();
    expect(dialogo.querySelector('svg.ventana-modal-icono')).toBeTruthy();
  });

  it('mantiene el foco inicial en la acción principal de cada ventana', async () => {
    agendaApi.listarPagosDeCita.mockResolvedValue([PAGO]);
    for (const [, , crear] of VENTANAS) {
      const { unmount } = render(<MemoryRouter>{crear()}</MemoryRouter>);
      await screen.findByRole('dialog');
      expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
      expect(document.activeElement.tagName).toBe('BUTTON');
      unmount();
    }
  });
});

describe('VentanaModal: tonos y comportamiento de cierre configurable', () => {
  it('aplica el tono de información cuando no se indica uno y cae en él ante un valor desconocido', () => {
    const { unmount } = render(<VentanaModal etiqueta="Aviso"><button type="button">Aceptar</button></VentanaModal>);
    expect(screen.getByRole('dialog').className).toContain('ventana-modal-informacion');
    unmount();

    render(<VentanaModal etiqueta="Aviso" tono="inexistente"><button type="button">Aceptar</button></VentanaModal>);
    expect(screen.getByRole('dialog').className).toContain('ventana-modal-informacion');
  });

  it.each(['exito', 'error', 'advertencia'])('aplica el tono %s', (tono) => {
    render(<VentanaModal etiqueta="Aviso" tono={tono}><button type="button">Aceptar</button></VentanaModal>);

    expect(screen.getByRole('dialog').className).toContain(`ventana-modal-${tono}`);
  });

  it('no cierra con Escape cuando la operación lo impide, pero sí con el valor predeterminado', async () => {
    const alCerrar = vi.fn();
    const { unmount } = render(
      <VentanaModal etiqueta="Eliminar" tono="error" cerrarConEscape={false} alCerrar={alCerrar}><button type="button">Eliminar</button></VentanaModal>,
    );

    await userEvent.keyboard('{Escape}');
    expect(alCerrar).not.toHaveBeenCalled();
    unmount();

    render(<VentanaModal etiqueta="Aviso" alCerrar={alCerrar}><button type="button">Aceptar</button></VentanaModal>);
    await userEvent.keyboard('{Escape}');
    expect(alCerrar).toHaveBeenCalledTimes(1);
  });

  it('no cierra al pulsar el fondo cuando la operación lo impide', () => {
    const alCerrar = vi.fn();
    render(
      <VentanaModal etiqueta="Eliminar" cerrarAlPulsarFondo={false} alCerrar={alCerrar}><button type="button">Eliminar</button></VentanaModal>,
    );

    const fondo = screen.getByRole('dialog').parentElement;
    fondo.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

    expect(alCerrar).not.toHaveBeenCalled();
  });
});
