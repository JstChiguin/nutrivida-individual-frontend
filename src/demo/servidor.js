import { crearDatosIniciales } from './datos.js';
import { ErrorDemo, noAutenticado, permisoDenegado } from './errores.js';
import { crearGeneradorIdentificadores } from './utilidades.js';
import { PREFIJO_TOKEN, USUARIOS_DEMOSTRACION } from './sesiones.js';
import { rutasAutenticacion } from './rutas/autenticacion.js';
import { rutasClinico } from './rutas/clinico.js';
import { rutasAgenda } from './rutas/agenda.js';

const RUTAS = [...rutasAutenticacion, ...rutasClinico, ...rutasAgenda].map(([metodo, patron, roles, manejar]) => ({
  metodo,
  expresion: new RegExp(`^${patron.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`),
  roles,
  manejar,
}));

function identificarUsuario(datos, token) {
  if (!token?.startsWith(PREFIJO_TOKEN)) {
    return null;
  }
  const usuario = datos.usuarios.find((elemento) => elemento.id === USUARIOS_DEMOSTRACION[token.slice(PREFIJO_TOKEN.length)]);
  return usuario?.activo ? usuario : null;
}

export function crearServidorDemo({ reloj = () => new Date() } = {}) {
  const datos = crearDatosIniciales(reloj());
  const nuevoId = crearGeneradorIdentificadores();

  const auditar = (servicioOrigen, entidad, entidadId, operacion, usuario, detalle = {}) => {
    datos.auditorias.push({
      id: nuevoId('auditoria'), servicioOrigen, entidad, entidadId, operacion,
      usuarioId: usuario?.id ?? null, rol: usuario?.rol ?? null, detalle, fecha: reloj().toISOString(),
    });
  };

  function atender({ metodo, ruta, parametros = {}, cuerpo, token }) {
    const coincidencia = RUTAS.find((candidata) => candidata.metodo === metodo && candidata.expresion.test(ruta));
    if (!coincidencia) {
      throw new ErrorDemo(404, 'RUTA_NO_ENCONTRADA', 'La ruta solicitada no existe');
    }
    const usuario = identificarUsuario(datos, token);
    if (coincidencia.roles) {
      if (!usuario) {
        throw noAutenticado();
      }
      if (coincidencia.roles.length > 0 && !coincidencia.roles.includes(usuario.rol)) {
        throw permisoDenegado();
      }
    }
    const respuesta = coincidencia.manejar({
      datos, usuario, cuerpo: cuerpo ?? {}, parametros, variables: coincidencia.expresion.exec(ruta).groups ?? {},
      nuevoId, reloj, auditar,
    });
    return respuesta ?? { estado: 204, cuerpo: null };
  }

  return {
    atender(solicitud) {
      try {
        const { estado = 200, cuerpo } = atender(solicitud);
        return { estado, cuerpo: cuerpo === null ? null : structuredClone(cuerpo) };
      } catch (error) {
        if (!(error instanceof ErrorDemo)) {
          throw error;
        }
        return {
          estado: error.estado,
          cuerpo: { fecha: reloj().toISOString(), estado: error.estado, codigo: error.codigo, mensaje: error.message, ruta: solicitud.ruta, detalles: error.detalles },
        };
      }
    },
  };
}
