import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProveedorAutenticacion } from '../src/contexto/ProveedorAutenticacion.jsx';

export function guardarSesionDePrueba(rol = 'PACIENTE', nombreCompleto = 'Ana Prueba Demo') {
  sessionStorage.setItem('nutrivida.sesion', JSON.stringify({
    token: 'token-de-prueba',
    usuario: { id: 'usuario-1', correo: 'ana@nutrivida.test', nombreCompleto, rol, activo: true },
  }));
}

export function renderizarEn(interfaz, ruta = '/') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ProveedorAutenticacion>{interfaz}</ProveedorAutenticacion>
    </MemoryRouter>,
  );
}

export function crearUsuario() {
  return userEvent.setup({ delay: null });
}

export async function revisarYConfirmar() {
  const usuario = crearUsuario();
  await usuario.click(screen.getByRole('button', { name: 'Revisar solicitud' }));
  await usuario.click(await screen.findByRole('button', { name: 'Confirmar solicitud' }));
}

export async function elegirProfesional(nombre) {
  await crearUsuario().click(await screen.findByRole('radio', { name: nombre }));
}

export async function pulsar(nombre) {
  await crearUsuario().click(await screen.findByRole('button', { name: nombre }));
}
