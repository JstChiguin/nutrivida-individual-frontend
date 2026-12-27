import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Boton } from '../src/components/ui/Boton.jsx';
import { EstadoConsulta } from '../src/components/ui/EstadoConsulta.jsx';
import Servicios from '../src/components/paginas/Servicios.jsx';
import Nutricionistas from '../src/components/paginas/Nutricionistas.jsx';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { solicitar } from '../src/servicios/clienteApi.js';
import { useAccionProtegida } from '../src/hooks/useAccionProtegida.js';
import { renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: {
    listarServicios: vi.fn(),
    listarNutricionistas: vi.fn(),
  },
}));

function respuesta(estado, cuerpo) {
  return Promise.resolve({ ok: estado < 400, status: estado, text: () => Promise.resolve(JSON.stringify(cuerpo)) });
}

describe('Estados de consulta diferenciados', () => {
  it('la carga muestra esqueleto accesible y no el contenido', () => {
    const { container } = render(
      <EstadoConsulta cargando esqueleto="tabla"><p>contenido</p></EstadoConsulta>,
    );

    const estado = screen.getByRole('status');
    expect(estado.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Cargando…')).toBeTruthy();
    expect(container.querySelectorAll('.nv-esqueleto').length).toBeGreaterThan(3);
    expect(screen.queryByText('contenido')).toBeNull();
  });

  it('el error ofrece reintentar y no se confunde con el estado vacío', async () => {
    const reintentar = vi.fn();
    render(<EstadoConsulta error={{ mensaje: 'Falló' }} vacio onReintentar={reintentar}>x</EstadoConsulta>);

    expect(screen.getByRole('alert').textContent).toContain('Falló');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reintentar).toHaveBeenCalledTimes(1);
  });

  it('la ausencia de registros usa un estado vacío propio', () => {
    const { container } = render(<EstadoConsulta vacio mensajeVacio="Sin registros">x</EstadoConsulta>);

    expect(screen.getByText('Sin registros')).toBeTruthy();
    expect(container.querySelector('.nv-estado-vacio')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('con datos muestra el contenido', () => {
    render(<EstadoConsulta><p>contenido</p></EstadoConsulta>);

    expect(screen.getByText('contenido')).toBeTruthy();
  });
});

describe('Esqueletos de servicios y nutricionistas', () => {
  it('Servicios muestra tarjetas esqueleto mientras carga y luego los datos reales', async () => {
    let resolver;
    clinicoApi.listarServicios.mockReturnValue(new Promise((exito) => { resolver = exito; }));
    const { container } = renderizarEn(<Servicios />, '/servicios');

    expect(container.querySelectorAll('.nv-esqueleto-tarjeta').length).toBe(4);

    resolver({ contenido: [{ id: '1', nombre: 'Control nutricional', descripcion: 'd', categoria: 'Control' }] });

    expect(await screen.findByText('Control nutricional')).toBeTruthy();
    expect(container.querySelectorAll('.nv-esqueleto').length).toBe(0);
  });

  it('Nutricionistas muestra tarjetas esqueleto y luego el estado vacío cuando no hay registros', async () => {
    let resolver;
    clinicoApi.listarNutricionistas.mockReturnValue(new Promise((exito) => { resolver = exito; }));
    const { container } = renderizarEn(<Nutricionistas />, '/nutricionistas');

    expect(container.querySelectorAll('.nv-esqueleto-tarjeta').length).toBe(4);

    resolver({ contenido: [] });

    expect(await screen.findByText('Aún no hay nutricionistas disponibles.')).toBeTruthy();
  });
});

describe('Botón con procesamiento', () => {
  it('se deshabilita y muestra el indicador mientras procesa', () => {
    render(<Boton cargando>Guardar</Boton>);

    const boton = screen.getByRole('button', { name: 'Guardar' });
    expect(boton.disabled).toBe(true);
    expect(boton.getAttribute('aria-busy')).toBe('true');
    expect(boton.querySelector('.nv-spinner')).toBeTruthy();
  });

  it('en reposo no muestra indicador', () => {
    render(<Boton>Guardar</Boton>);

    expect(screen.getByRole('button', { name: 'Guardar' }).querySelector('.nv-spinner')).toBeNull();
  });
});

describe('Protección contra doble envío', () => {
  function Formulario({ guardar }) {
    const [accion, procesando] = useAccionProtegida(guardar);
    return <Boton cargando={procesando} onClick={accion}>Guardar</Boton>;
  }

  it('ignora una segunda pulsación mientras la primera sigue en curso', async () => {
    let terminar;
    const guardar = vi.fn(() => new Promise((exito) => { terminar = exito; }));
    render(<Formulario guardar={guardar} />);

    const boton = screen.getByRole('button', { name: 'Guardar' });
    await userEvent.click(boton);
    await userEvent.click(boton);

    expect(guardar).toHaveBeenCalledTimes(1);
    expect(boton.disabled).toBe(true);

    terminar();
    await waitFor(() => expect(boton.disabled).toBe(false));
    await userEvent.click(boton);
    expect(guardar).toHaveBeenCalledTimes(2);
  });
});

describe('Protección contra doble envío ante errores', () => {
  function FormularioFallido({ guardar }) {
    const [accion, procesando] = useAccionProtegida(async () => {
      try {
        await guardar();
      } catch {
        return undefined;
      }
      return undefined;
    });
    return <Boton cargando={procesando} onClick={accion}>Guardar</Boton>;
  }

  it('tras un fallo vuelve a habilitar el botón para poder reintentar', async () => {
    const guardar = vi.fn().mockRejectedValueOnce(new Error('falló')).mockResolvedValueOnce(undefined);
    render(<FormularioFallido guardar={guardar} />);
    const boton = screen.getByRole('button', { name: 'Guardar' });

    await userEvent.click(boton);
    await waitFor(() => expect(boton.disabled).toBe(false));
    await userEvent.click(boton);

    expect(guardar).toHaveBeenCalledTimes(2);
  });

  it('si el manejador lanza el error, lo propaga y libera igualmente el bloqueo', async () => {
    let accionProtegida;
    function Sonda() {
      [accionProtegida] = useAccionProtegida(() => Promise.reject(new Error('sin capturar')));
      return null;
    }
    render(<Sonda />);

    await expect(accionProtegida()).rejects.toThrow('sin capturar');
    await expect(accionProtegida()).rejects.toThrow('sin capturar');
  });
});

describe('Reintentos HTTP', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('una consulta GET se reintenta ante un 503 y termina bien', async () => {
    const consulta = vi.fn()
      .mockImplementationOnce(() => respuesta(503, {}))
      .mockImplementationOnce(() => respuesta(200, { ok: true }));
    vi.stubGlobal('fetch', consulta);

    const datos = await solicitar('clinico', 'GET', '/api/v1/servicios');

    expect(datos).toEqual({ ok: true });
    expect(consulta).toHaveBeenCalledTimes(2);
  });

  it('una consulta GET se reintenta ante fallos de red y se rinde tras tres intentos', async () => {
    const consulta = vi.fn(() => Promise.reject(new TypeError('red')));
    vi.stubGlobal('fetch', consulta);

    await expect(solicitar('clinico', 'GET', '/api/v1/servicios')).rejects.toMatchObject({ codigo: 'SIN_CONEXION' });
    expect(consulta).toHaveBeenCalledTimes(3);
  });

  it('las escrituras nunca se reintentan automáticamente', async () => {
    const consulta = vi.fn(() => respuesta(503, {}));
    vi.stubGlobal('fetch', consulta);

    await expect(solicitar('clinico', 'POST', '/api/v1/servicios', { cuerpo: {} })).rejects.toMatchObject({ estado: 503 });
    expect(consulta).toHaveBeenCalledTimes(1);
  });

  it('un error de cliente como 404 no se reintenta', async () => {
    const consulta = vi.fn(() => respuesta(404, { codigo: 'NO_ENCONTRADO', mensaje: 'No existe' }));
    vi.stubGlobal('fetch', consulta);

    await expect(solicitar('clinico', 'GET', '/api/v1/servicios/1')).rejects.toMatchObject({ estado: 404 });
    expect(consulta).toHaveBeenCalledTimes(1);
  });
});
