import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import IniciarSesion from '../src/paginas/IniciarSesion.jsx';
import Registro from '../src/paginas/Registro.jsx';
import { ErrorApi } from '../src/servicios/clienteApi.js';
import { autenticacionApi } from '../src/servicios/autenticacionApi.js';
import { guardarSesionDePrueba, renderizarEn, crearUsuario } from './ayudas.jsx';

vi.mock('../src/servicios/autenticacionApi.js', () => ({
  autenticacionApi: { iniciarSesion: vi.fn(), registrarPaciente: vi.fn(), cerrarSesion: vi.fn() },
}));

function Rutas() {
  return (
    <Routes>
      <Route path="/iniciar-sesion" element={<IniciarSesion />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/mis-citas" element={<p>Pantalla de mis citas</p>} />
      <Route path="/mis-citas/nueva" element={<p>Pantalla de reserva</p>} />
    </Routes>
  );
}

const RESPUESTA_REGISTRO = { token: 't', usuario: { id: '2', nombreCompleto: 'Paciente Sintético Demo', rol: 'PACIENTE' } };

async function enviarRegistro() {
  await crearUsuario().type(screen.getByLabelText(/Nombre completo/), 'Paciente Sintético Demo');
  await crearUsuario().type(screen.getByLabelText(/^RUT/), '12345678-5');
  await crearUsuario().type(screen.getByLabelText(/Correo electrónico/), 'sintetico@nutrivida.test');
  await crearUsuario().type(screen.getByLabelText(/^Contraseña/), 'Clave1234');
  await crearUsuario().type(screen.getByLabelText(/Confirmar contraseña/), 'Clave1234');
  await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));
}

describe('Confirmación de registro exitoso', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    autenticacionApi.registrarPaciente.mockResolvedValue(RESPUESTA_REGISTRO);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('no muestra la confirmación mientras el formulario no se envía ni mientras el backend responde', async () => {
    let resolver;
    autenticacionApi.registrarPaciente.mockReturnValue(new Promise((resolverPromesa) => { resolver = resolverPromesa; }));
    renderizarEn(<Rutas />, '/registro');
    expect(screen.queryByRole('dialog')).toBeNull();

    await enviarRegistro();
    expect(screen.getByRole('button', { name: 'Creando cuenta…' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();

    resolver(RESPUESTA_REGISTRO);
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('muestra la ventana de bienvenida con su contenido solo tras la respuesta exitosa', async () => {
    renderizarEn(<Rutas />, '/registro');

    await enviarRegistro();

    const dialogo = await screen.findByRole('dialog', { name: '¡Registro exitoso!' });
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    expect(dialogo.textContent).toContain('¡Bienvenido a NutriVida!');
    expect(dialogo.textContent).toContain(
      'Tu cuenta ha sido creada correctamente. Estás a un paso de comenzar tu camino hacia una vida más saludable',
    );
    expect(dialogo.getAttribute('aria-describedby')).toBeTruthy();
    expect(dialogo.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Solicitar mi primera cita' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Explorar mi cuenta' })).toBeTruthy();
    expect(screen.queryByText('Pantalla de mis citas')).toBeNull();
  });

  it('conserva el inicio de sesión automático al confirmar el registro', async () => {
    renderizarEn(<Rutas />, '/registro');

    await enviarRegistro();
    await screen.findByRole('dialog');

    expect(JSON.parse(sessionStorage.getItem('nutrivida.sesion')).token).toBe('t');
  });

  it('coloca el foco inicial en el botón principal', async () => {
    renderizarEn(<Rutas />, '/registro');

    await enviarRegistro();

    const principal = await screen.findByRole('button', { name: 'Solicitar mi primera cita' });
    expect(document.activeElement).toBe(principal);
  });

  it('lleva al flujo de reserva con el botón principal', async () => {
    renderizarEn(<Rutas />, '/registro');
    await enviarRegistro();

    await crearUsuario().click(await screen.findByRole('button', { name: 'Solicitar mi primera cita' }));

    expect(await screen.findByText('Pantalla de reserva')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('lleva a Mis citas con el botón secundario', async () => {
    renderizarEn(<Rutas />, '/registro');
    await enviarRegistro();

    await crearUsuario().click(await screen.findByRole('button', { name: 'Explorar mi cuenta' }));

    expect(await screen.findByText('Pantalla de mis citas')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('permite continuar hacia Mis citas con la tecla Escape', async () => {
    renderizarEn(<Rutas />, '/registro');
    await enviarRegistro();
    await screen.findByRole('dialog');

    await crearUsuario().keyboard('{Escape}');

    expect(await screen.findByText('Pantalla de mis citas')).toBeTruthy();
  });

  it('mantiene el foco dentro de la ventana al navegar con Tab y Mayús+Tab', async () => {
    renderizarEn(<Rutas />, '/registro');
    await enviarRegistro();
    const principal = await screen.findByRole('button', { name: 'Solicitar mi primera cita' });
    const secundario = screen.getByRole('button', { name: 'Explorar mi cuenta' });

    await crearUsuario().tab();
    expect(document.activeElement).toBe(secundario);
    await crearUsuario().tab();
    expect(document.activeElement).toBe(principal);
    await crearUsuario().tab({ shift: true });
    expect(document.activeElement).toBe(secundario);
  });

  it('bloquea el contenido de fondo mientras la ventana está abierta y lo libera al cerrarla', async () => {
    const raiz = document.createElement('div');
    raiz.id = 'root';
    document.body.appendChild(raiz);
    renderizarEn(<Rutas />, '/registro');
    await enviarRegistro();
    await screen.findByRole('dialog');

    expect(raiz.hasAttribute('inert')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    await crearUsuario().click(screen.getByRole('button', { name: 'Explorar mi cuenta' }));
    await screen.findByText('Pantalla de mis citas');

    expect(raiz.hasAttribute('inert')).toBe(false);
    expect(document.body.style.overflow).not.toBe('hidden');
    raiz.remove();
  });

  it('no usa alertas tradicionales del navegador', async () => {
    const alerta = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    const confirmacion = vi.spyOn(window, 'confirm').mockImplementation(() => true);
    renderizarEn(<Rutas />, '/registro');

    await enviarRegistro();
    await screen.findByRole('dialog');

    expect(alerta).not.toHaveBeenCalled();
    expect(confirmacion).not.toHaveBeenCalled();
  });

  it('no muestra la confirmación cuando el backend rechaza el registro', async () => {
    autenticacionApi.registrarPaciente.mockRejectedValueOnce(
      new ErrorApi(409, 'CONFLICTO_DE_NEGOCIO', 'Ya existe un paciente registrado con ese RUT'),
    );
    renderizarEn(<Rutas />, '/registro');

    await enviarRegistro();

    expect(await screen.findByText('Ya existe un paciente registrado con ese RUT')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sessionStorage.getItem('nutrivida.sesion')).toBeNull();
  });

  it('no muestra la confirmación cuando falla la validación del formulario', async () => {
    renderizarEn(<Rutas />, '/registro');

    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(autenticacionApi.registrarPaciente).not.toHaveBeenCalled();
  });

  it('no repite la bienvenida al recargar la página con la sesión iniciada', () => {
    guardarSesionDePrueba('PACIENTE');

    renderizarEn(<Rutas />, '/registro');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Pantalla de mis citas')).toBeTruthy();
  });

  it('no muestra la bienvenida al iniciar sesión posteriormente', async () => {
    autenticacionApi.iniciarSesion.mockResolvedValue(RESPUESTA_REGISTRO);
    renderizarEn(<Rutas />, '/iniciar-sesion');

    await crearUsuario().type(screen.getByLabelText(/Correo electrónico/), 'sintetico@nutrivida.test');
    await crearUsuario().type(screen.getByLabelText(/Contraseña/), 'Clave1234');
    await crearUsuario().click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Pantalla de mis citas')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
