import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const iniciar = vi.fn();
const reiniciar = vi.fn();

vi.mock('../src/configuracion/entorno.js', async (original) => ({
  ...(await original()),
  TURNSTILE_CLAVE_SITIO: '1x00000000000000000000AA',
}));
vi.mock('../src/hooks/useAutenticacion.js', () => ({
  useAutenticacion: () => ({ iniciarSesionDemostracion: iniciar }),
}));
vi.mock('../src/servicios/autenticacionApi.js', () => ({
  autenticacionApi: { estadoDemostracion: () => Promise.resolve({ capacidad: 3, disponibles: 2, vigenciaMinutos: 30 }) },
}));
vi.mock('../src/components/paginas/DesafioTurnstile.jsx', async () => {
  const React = await import('react');
  return {
    default: React.forwardRef(function Falso({ claveSitio, alCambiar }, referencia) {
      React.useImperativeHandle(referencia, () => ({ reiniciar }));
      return <button type="button" data-clave={claveSitio} onClick={() => alCambiar('token-de-laboratorio')}>Resolver desafío</button>;
    }),
  };
});

import AccesoDemostracion from '../src/components/paginas/AccesoDemostracion.jsx';

describe('Acceso a la demostración con verificación de Turnstile', () => {
  beforeEach(() => {
    iniciar.mockReset();
    reiniciar.mockReset();
  });

  it('mantiene los botones deshabilitados hasta resolver el desafío y envía el token', async () => {
    iniciar.mockResolvedValue({ rol: 'PACIENTE' });
    render(<MemoryRouter><AccesoDemostracion /></MemoryRouter>);
    const boton = screen.getByRole('button', { name: 'Probar como paciente' });
    expect(boton.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Resolver desafío' }).dataset.clave).toBe('1x00000000000000000000AA');
    await userEvent.click(screen.getByRole('button', { name: 'Resolver desafío' }));
    expect(boton.disabled).toBe(false);
    await userEvent.click(boton);
    await waitFor(() => expect(iniciar).toHaveBeenCalledWith('PACIENTE', 'token-de-laboratorio'));
    expect(reiniciar).toHaveBeenCalled();
  });
});
