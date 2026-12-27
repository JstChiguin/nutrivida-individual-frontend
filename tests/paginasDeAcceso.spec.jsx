import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import IniciarSesion from '../src/paginas/IniciarSesion.jsx';
import Registro from '../src/paginas/Registro.jsx';
import { ErrorApi } from '../src/servicios/clienteApi.js';
import { autenticacionApi } from '../src/servicios/autenticacionApi.js';
import { renderizarEn, crearUsuario } from './ayudas.jsx';

vi.mock('../src/servicios/autenticacionApi.js', () => ({
  autenticacionApi: { iniciarSesion: vi.fn(), registrarPaciente: vi.fn(), cerrarSesion: vi.fn() },
}));

function Rutas() {
  return (
    <Routes>
      <Route path="/iniciar-sesion" element={<IniciarSesion />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/mis-citas" element={<p>Pantalla de mis citas</p>} />
    </Routes>
  );
}

async function completarRegistro(rut) {
  await crearUsuario().type(screen.getByLabelText(/Nombre completo/), 'Paciente Sintético Demo');
  if (rut !== undefined) {
    await crearUsuario().type(screen.getByLabelText(/^RUT/), rut);
  }
  await crearUsuario().type(screen.getByLabelText(/Correo electrónico/), 'sintetico@nutrivida.test');
  await crearUsuario().type(screen.getByLabelText(/^Contraseña/), 'Clave1234');
  await crearUsuario().type(screen.getByLabelText(/Confirmar contraseña/), 'Clave1234');
}

describe('Página Iniciar sesión rediseñada', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('presenta título, descripción, campos obligatorios, botón destacado y acceso a registrarse', () => {
    renderizarEn(<Rutas />, '/iniciar-sesion');

    expect(screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeTruthy();
    expect(screen.getByText('Ingresa con tu cuenta de NutriVida.')).toBeTruthy();
    expect(screen.getByLabelText(/Correo electrónico/).getAttribute('autocomplete')).toBe('email');
    expect(screen.getByLabelText(/^Contraseña/).getAttribute('autocomplete')).toBe('current-password');
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Regístrate' }).getAttribute('href')).toBe('/registro');
  });

  it('permite mostrar y ocultar la contraseña sin alterar lo escrito', async () => {
    renderizarEn(<Rutas />, '/iniciar-sesion');
    const campo = screen.getByLabelText(/^Contraseña/);
    await crearUsuario().type(campo, 'Clave1234');

    expect(campo.getAttribute('type')).toBe('password');
    await crearUsuario().click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(campo.getAttribute('type')).toBe('text');
    expect(campo.value).toBe('Clave1234');
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' }).getAttribute('aria-pressed')).toBe('true');

    await crearUsuario().click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(campo.getAttribute('type')).toBe('password');
  });

  it('marca el campo inválido y asocia el mensaje de error accesible', async () => {
    renderizarEn(<Rutas />, '/iniciar-sesion');

    await crearUsuario().click(screen.getByRole('button', { name: 'Ingresar' }));

    const campo = screen.getByLabelText(/^Contraseña/);
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(campo.getAttribute('aria-describedby')).toContain('error-contrasena');
    expect(document.getElementById('error-contrasena').textContent).toBe('La contraseña es obligatoria');
  });

  it('bloquea el botón con un indicador mientras procesa y evita solicitudes duplicadas', async () => {
    let resolver;
    autenticacionApi.iniciarSesion.mockReturnValue(new Promise((exito) => { resolver = exito; }));
    renderizarEn(<Rutas />, '/iniciar-sesion');
    await crearUsuario().type(screen.getByLabelText(/Correo electrónico/), 'paciente@nutrivida.test');
    await crearUsuario().type(screen.getByLabelText(/^Contraseña/), 'Clave1234');

    await crearUsuario().click(screen.getByRole('button', { name: 'Ingresar' }));
    const boton = screen.getByRole('button', { name: 'Ingresando…' });
    await crearUsuario().click(boton);

    expect(boton.disabled).toBe(true);
    expect(boton.querySelector('.nv-spinner')).toBeTruthy();
    expect(autenticacionApi.iniciarSesion).toHaveBeenCalledTimes(1);

    resolver({ token: 't', usuario: { id: '1', nombreCompleto: 'Paciente', rol: 'PACIENTE' } });
    expect(await screen.findByText('Pantalla de mis citas')).toBeTruthy();
  });

  it('muestra el error del servidor comprensible y deja de procesar', async () => {
    autenticacionApi.iniciarSesion.mockRejectedValue(new ErrorApi(401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos'));
    renderizarEn(<Rutas />, '/iniciar-sesion');
    await crearUsuario().type(screen.getByLabelText(/Correo electrónico/), 'paciente@nutrivida.test');
    await crearUsuario().type(screen.getByLabelText(/^Contraseña/), 'Incorrecta1');

    await crearUsuario().click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Correo o contraseña incorrectos')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ingresar' }).disabled).toBe(false);
  });

  it('no ofrece acciones sin funcionalidad real: recuperación de contraseña ni inicio con redes sociales', () => {
    renderizarEn(<Rutas />, '/iniciar-sesion');

    expect(screen.queryByText(/olvid|recuperar|restablecer|google|facebook|microsoft|apple/i)).toBeNull();
  });
});

describe('Página Registrarse rediseñada con RUT obligatorio', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    autenticacionApi.registrarPaciente.mockResolvedValue({
      token: 't', usuario: { id: '2', nombreCompleto: 'Paciente Sintético Demo', rol: 'PACIENTE' },
    });
  });

  it('separa los campos en datos personales y datos de acceso', () => {
    renderizarEn(<Rutas />, '/registro');

    const personales = screen.getByRole('group', { name: 'Datos personales' });
    const acceso = screen.getByRole('group', { name: 'Datos de acceso' });
    ['Nombre completo', 'RUT', 'Fecha de nacimiento', 'Teléfono celular'].forEach((etiqueta) => {
      expect(within(personales).getByLabelText(new RegExp(`^${etiqueta}`))).toBeTruthy();
    });
    ['Correo electrónico', 'Contraseña', 'Confirmar contraseña'].forEach((etiqueta) => {
      expect(within(acceso).getByLabelText(new RegExp(`^${etiqueta}`))).toBeTruthy();
    });
  });

  it('marca el RUT como obligatorio y conserva opcionales la fecha de nacimiento y el teléfono', () => {
    renderizarEn(<Rutas />, '/registro');

    const etiquetaRut = screen.getByText('RUT', { selector: 'label' });
    expect(etiquetaRut.textContent).toContain('*');
    expect(screen.getByText('Puedes escribirlo con o sin puntos y guion.')).toBeTruthy();
    expect(screen.getByLabelText(/Teléfono celular/).required).toBe(false);
    expect(screen.getAllByText('Opcional.')).toHaveLength(2);
  });

  it('no registra sin RUT y muestra el mensaje de campo obligatorio', async () => {
    renderizarEn(<Rutas />, '/registro');
    await completarRegistro();

    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));

    expect(screen.getByText('El RUT es obligatorio')).toBeTruthy();
    expect(autenticacionApi.registrarPaciente).not.toHaveBeenCalled();
  });

  it('no registra con un dígito verificador incorrecto ni con un formato inválido', async () => {
    renderizarEn(<Rutas />, '/registro');
    await completarRegistro('12345678-9');
    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));
    expect(screen.getByText('El dígito verificador del RUT no es válido')).toBeTruthy();

    await crearUsuario().clear(screen.getByLabelText(/^RUT/));
    await crearUsuario().type(screen.getByLabelText(/^RUT/), '1234');
    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));

    expect(screen.getByText('El RUT debe tener el formato 12345678-5')).toBeTruthy();
    expect(autenticacionApi.registrarPaciente).not.toHaveBeenCalled();
  });

  it.each([
    ['12.345.678-5', '12345678-5'],
    ['123456785', '12345678-5'],
    ['12345678-5', '12345678-5'],
    ['10.000.013-k', '10000013-K'],
  ])('envía el RUT %s normalizado como %s', async (escrito, esperado) => {
    renderizarEn(<Rutas />, '/registro');
    await completarRegistro(escrito);

    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));

    await crearUsuario().click(await screen.findByRole('button', { name: 'Explorar mi cuenta' }));
    expect(await screen.findByText('Pantalla de mis citas')).toBeTruthy();
    expect(autenticacionApi.registrarPaciente.mock.calls[0][0].rut).toBe(esperado);
  });

  it('muestra el rechazo de la API cuando el RUT ya está registrado y permite corregir', async () => {
    autenticacionApi.registrarPaciente.mockRejectedValueOnce(
      new ErrorApi(409, 'CONFLICTO_DE_NEGOCIO', 'Ya existe un paciente registrado con ese RUT'),
    );
    renderizarEn(<Rutas />, '/registro');
    await completarRegistro('12345678-5');

    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));

    expect(await screen.findByText('Ya existe un paciente registrado con ese RUT')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Registrarme' }).disabled).toBe(false);
    expect(screen.queryByText('Pantalla de mis citas')).toBeNull();
  });

  it('muestra el detalle de validación que devuelve el backend para el RUT', async () => {
    autenticacionApi.registrarPaciente.mockRejectedValueOnce(
      new ErrorApi(400, 'VALIDACION_FALLIDA', 'La solicitud no es válida', ['rut: El RUT es obligatorio']),
    );
    renderizarEn(<Rutas />, '/registro');
    await completarRegistro('12345678-5');

    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));

    expect(await screen.findByText(/rut: El RUT es obligatorio/)).toBeTruthy();
  });

  it('permite mostrar y ocultar la contraseña y su confirmación de forma independiente', async () => {
    renderizarEn(<Rutas />, '/registro');
    const contrasena = screen.getByLabelText(/^Contraseña/);
    const confirmacion = screen.getByLabelText(/Confirmar contraseña/);

    await crearUsuario().click(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(contrasena.getAttribute('type')).toBe('text');
    expect(confirmacion.getAttribute('type')).toBe('password');
    await crearUsuario().click(screen.getByRole('button', { name: 'Mostrar confirmación de contraseña' }));
    expect(confirmacion.getAttribute('type')).toBe('text');
  });

  it('mantiene la ayuda de requisitos y el autocompletado adecuado de cada campo', () => {
    renderizarEn(<Rutas />, '/registro');

    expect(screen.getByText('Mínimo 8 caracteres con letras y números.')).toBeTruthy();
    expect(screen.getByLabelText(/Nombre completo/).getAttribute('autocomplete')).toBe('name');
    expect(screen.getByLabelText(/Correo electrónico/).getAttribute('autocomplete')).toBe('email');
    expect(screen.getByLabelText(/^Contraseña/).getAttribute('autocomplete')).toBe('new-password');
    expect(screen.getByLabelText(/Confirmar contraseña/).getAttribute('autocomplete')).toBe('new-password');
    expect(screen.getByLabelText(/Teléfono celular/).getAttribute('autocomplete')).toBe('tel');
  });

  it('bloquea el envío duplicado mientras se crea la cuenta y mantiene el acceso a iniciar sesión', async () => {
    let resolver;
    autenticacionApi.registrarPaciente.mockReturnValue(new Promise((exito) => { resolver = exito; }));
    renderizarEn(<Rutas />, '/registro');
    await completarRegistro('12345678-5');

    await crearUsuario().click(screen.getByRole('button', { name: 'Registrarme' }));
    const boton = screen.getByRole('button', { name: 'Creando cuenta…' });
    await crearUsuario().click(boton);

    expect(boton.disabled).toBe(true);
    expect(boton.querySelector('.nv-spinner')).toBeTruthy();
    expect(autenticacionApi.registrarPaciente).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Inicia sesión' }).getAttribute('href')).toBe('/iniciar-sesion');

    resolver({ token: 't', usuario: { id: '2', nombreCompleto: 'Paciente', rol: 'PACIENTE' } });
    await crearUsuario().click(await screen.findByRole('button', { name: 'Explorar mi cuenta' }));
    expect(await screen.findByText('Pantalla de mis citas')).toBeTruthy();
  });
});
