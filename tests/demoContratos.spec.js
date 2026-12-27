import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { autenticacionApi } from '../src/servicios/autenticacionApi.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { configurarSesionApi } from '../src/servicios/clienteApi.js';
import { enviar, reiniciarServidorDemo } from '../src/demo/transporteDemo.js';

vi.mock('../src/servicios/transporte.js', async () => ({ enviar: (await import('../src/demo/transporteDemo.js')).enviar }));

const EXCLUIDAS = ['iniciarSesion', 'registrarPaciente', 'cambiarContrasena', 'estadoDemostracion'];

describe('Contratos del cliente atendidos por la demostración', () => {
  const red = vi.fn();

  beforeEach(() => {
    reiniciarServidorDemo();
    vi.stubGlobal('fetch', red);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    configurarSesionApi({ obtenerToken: () => null, alInvalidarSesion: () => {} });
    red.mockReset();
  });

  it('tiene una ruta para cada operación de las tres API', async () => {
    const operaciones = [autenticacionApi, clinicoApi, agendaApi]
      .flatMap((api) => Object.entries(api))
      .filter(([nombre]) => !EXCLUIDAS.includes(nombre));
    for (const rol of ['PACIENTE', 'NUTRICIONISTA', 'ADMINISTRADOR']) {
      configurarSesionApi({ obtenerToken: () => `demo-${rol}`, alInvalidarSesion: () => {} });
      for (const [nombre, operacion] of operaciones) {
        const error = await operacion('identificador', {}, 'motivo').then(() => null, (falla) => falla);
        expect(error?.codigo, `${rol} ${nombre}`).not.toBe('RUTA_NO_ENCONTRADA');
        expect(error?.codigo, `${rol} ${nombre}`).not.toBe('ERROR_DESCONOCIDO');
      }
    }
    expect(red).not.toHaveBeenCalled();
  });

  it('reproduce el contrato de error del backend', async () => {
    configurarSesionApi({ obtenerToken: () => 'demo-PACIENTE', alInvalidarSesion: () => {} });
    await expect(clinicoApi.listarPacientes()).rejects.toMatchObject({ estado: 403, codigo: 'PERMISO_DENEGADO' });
    await expect(clinicoApi.consultarServicio('nada')).rejects.toMatchObject({ estado: 404 });
  });

  it('responde sin cuerpo como el backend', async () => {
    const respuesta = await enviar('https://demostracion.invalid/api/v1/demostracion/sesiones/actual', { method: 'DELETE' });
    expect(respuesta.status).toBe(204);
  });
});
