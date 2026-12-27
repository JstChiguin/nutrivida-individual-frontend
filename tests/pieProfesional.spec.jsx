import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PiePagina from '../src/components/paginas/PiePagina.jsx';
import { crearUsuario, renderizarEn } from './ayudas.jsx';

describe('Pie de página profesional', () => {
  afterEach(() => vi.useRealTimers());

  it('muestra una sola autoría con el año del sistema', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2031-03-10T12:00:00'));
    render(<PiePagina />);

    const texto = document.querySelector('footer').textContent;
    expect(texto).toContain('© 2031 · NutriVida');
    expect(texto.match(/©/g)).toHaveLength(1);
    expect(screen.getByText('¿Necesitas una aplicación?')).toBeTruthy();
  });

  it('enlaza el correo y abre el portafolio de forma segura', () => {
    renderizarEn(<PiePagina />);

    expect(screen.getByRole('link', { name: 'contacto@chiguin.com' }).getAttribute('href'))
      .toBe('mailto:contacto@chiguin.com');
    const portafolio = screen.getByRole('link', { name: /Ver portafolio/ });
    expect(portafolio.getAttribute('href')).toBe('https://chiguin.com');
    expect(portafolio.getAttribute('target')).toBe('_blank');
    expect(portafolio.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('copia el correo y lo confirma', async () => {
    const usuario = crearUsuario();
    const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    renderizarEn(<PiePagina />);

    await usuario.click(screen.getByRole('button', { name: 'Copiar correo' }));

    expect(copiar).toHaveBeenCalledWith('contacto@chiguin.com');
    expect((await screen.findByText('Correo copiado')).getAttribute('role')).toBe('status');
  });

  it('avisa cuando el navegador no permite copiar', async () => {
    const usuario = crearUsuario();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('sin permiso'));
    renderizarEn(<PiePagina />);

    await usuario.click(screen.getByRole('button', { name: 'Copiar correo' }));

    expect(await screen.findByText('No se pudo copiar el correo')).toBeTruthy();
  });
});
