import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const iniciar = vi.fn();
const estado = vi.fn();

vi.mock('../src/hooks/useAutenticacion.js', () => ({
  useAutenticacion: () => ({ iniciarSesionDemostracion: iniciar }),
}));
vi.mock('../src/servicios/autenticacionApi.js', () => ({
  autenticacionApi: { estadoDemostracion: (...argumentos) => estado(...argumentos) },
}));

import { ErrorApi } from '../src/servicios/clienteApi.js';
import AccesoDemostracion from '../src/components/paginas/AccesoDemostracion.jsx';

function dibujar() {
  return render(<MemoryRouter><AccesoDemostracion /></MemoryRouter>);
}

describe('Acceso a la demostración aislada', () => {
  beforeEach(() => {
    iniciar.mockReset();
    estado.mockReset();
  });

  it('ofrece los tres botones y muestra los entornos disponibles', async () => {
    estado.mockResolvedValue({ capacidad: 8, disponibles: 5, vigenciaMinutos: 30 });
    dibujar();
    expect(screen.getByRole('button', { name: 'Probar como paciente' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Probar como nutricionista' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Probar como administrador' })).toBeTruthy();
    expect(await screen.findByText(/disponibles ahora: 5 de 8/)).toBeTruthy();
  });

  it('inicia la sesión del rol elegido', async () => {
    estado.mockResolvedValue({ capacidad: 8, disponibles: 5, vigenciaMinutos: 30 });
    iniciar.mockResolvedValue({ rol: 'PACIENTE' });
    dibujar();
    await userEvent.click(screen.getByRole('button', { name: 'Probar como paciente' }));
    await waitFor(() => expect(iniciar).toHaveBeenCalledWith('PACIENTE', undefined));
  });

  it('con la capacidad agotada deshabilita los botones y lo informa con claridad', async () => {
    estado.mockResolvedValue({ capacidad: 8, disponibles: 0, vigenciaMinutos: 30 });
    dibujar();
    expect(await screen.findByText(/capacidad de la demostración está temporalmente agotada/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Probar como paciente' }).disabled).toBe(true);
  });

  it('muestra el mensaje del servidor si no se pudo preparar el entorno', async () => {
    estado.mockResolvedValue({ capacidad: 8, disponibles: 3, vigenciaMinutos: 30 });
    iniciar.mockRejectedValue(new ErrorApi(503, 'DEMOSTRACION_NO_DISPONIBLE', 'No fue posible preparar el entorno de demostración'));
    dibujar();
    await userEvent.click(screen.getByRole('button', { name: 'Probar como administrador' }));
    expect(await screen.findByText(/No fue posible preparar el entorno/)).toBeTruthy();
  });
});
