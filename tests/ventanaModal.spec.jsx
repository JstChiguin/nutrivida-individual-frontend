import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VentanaModal } from '../src/components/ui/VentanaModal.jsx';

function Ejemplo({ alCerrar = () => undefined, conBotones = true }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)}>Abrir</button>
      <button type="button">Fuera de la ventana</button>
      {abierta && (
        <VentanaModal idTitulo="t" idDescripcion="d" alCerrar={() => { alCerrar(); setAbierta(false); }}>
          <h2 id="t">Título</h2>
          <p id="d">Descripción</p>
          {conBotones && <button type="button">Aceptar</button>}
        </VentanaModal>
      )}
    </>
  );
}

describe('Ventana modal accesible', () => {
  it('devuelve el foco al elemento que la abrió cuando se cierra', async () => {
    render(<Ejemplo />);
    const apertura = screen.getByRole('button', { name: 'Abrir' });
    await userEvent.click(apertura);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Aceptar' }));

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(apertura);
  });

  it('cierra al pulsar el fondo pero no al pulsar dentro de la ventana', async () => {
    const alCerrar = vi.fn();
    render(<Ejemplo alCerrar={alCerrar} />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));

    await userEvent.click(screen.getByRole('dialog'));
    expect(alCerrar).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByRole('dialog').parentElement);
    expect(alCerrar).toHaveBeenCalledTimes(1);
  });

  it('devuelve el foco a la ventana si Tab se pulsa con el foco fuera de ella', async () => {
    render(<Ejemplo />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    const exterior = screen.getByRole('button', { name: 'Fuera de la ventana' });
    exterior.focus();

    fireEvent.keyDown(document, { key: 'Tab' });

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Aceptar' }));
  });

  it('con un único elemento enfocable lo mantiene al pulsar Tab o Mayús+Tab', async () => {
    render(<Ejemplo />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    const aceptar = screen.getByRole('button', { name: 'Aceptar' });

    await userEvent.tab();
    expect(document.activeElement).toBe(aceptar);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(aceptar);
  });

  it('no desplaza el foco cuando no hay elementos enfocables', async () => {
    render(<Ejemplo conBotones={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));

    const evento = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true, bubbles: true });
    document.dispatchEvent(evento);

    expect(evento.defaultPrevented).toBe(true);
  });
});
