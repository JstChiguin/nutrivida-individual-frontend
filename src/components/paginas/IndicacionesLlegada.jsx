import { useRef, useState } from 'react';
import { calcularDistanciaKm, enlaceIndicaciones, formatearDistancia } from '../../utils/geografia.js';
import { MODOS_RECORRIDO, PROVEEDOR_RUTAS, consultarRuta, formatearDuracion } from '../../utils/rutas.js';
import { Spinner } from '../ui/Esqueleto.jsx';

const RUTA_INACTIVA = { tipo: 'inactiva' };

export default function IndicacionesLlegada({
  destino,
  origen = null,
  onOrigen = () => {},
  marcando = false,
  onMarcando = () => {},
  onRuta = () => {},
}) {
  const [geolocalizacion, setGeolocalizacion] = useState({ tipo: 'inicial' });
  const [modo, setModo] = useState('pie');
  const [estadoRuta, setEstadoRuta] = useState(RUTA_INACTIVA);
  const solicitudActual = useRef(null);

  const ruta = estadoRuta.origen === origen ? estadoRuta : RUTA_INACTIVA;

  const cancelarSolicitud = () => {
    solicitudActual.current?.abort();
    solicitudActual.current = null;
  };

  const descartarRuta = () => {
    cancelarSolicitud();
    setEstadoRuta(RUTA_INACTIVA);
    onRuta(null);
  };

  const solicitarUbicacion = () => {
    if (!navigator.geolocation) {
      setGeolocalizacion({ tipo: 'no-disponible' });
      return;
    }
    onMarcando(false);
    setGeolocalizacion({ tipo: 'consultando' });
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setGeolocalizacion({ tipo: 'obtenida' });
        descartarRuta();
        onOrigen({ latitud: posicion.coords.latitude, longitud: posicion.coords.longitude, fuente: 'ubicacion' });
      },
      (error) => setGeolocalizacion({ tipo: error.code === 1 ? 'denegada' : 'no-disponible' }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const calcular = async (modoElegido = modo) => {
    cancelarSolicitud();
    const controlador = new AbortController();
    solicitudActual.current = controlador;
    setEstadoRuta({ tipo: 'cargando', origen });
    try {
      const resultado = await consultarRuta(origen, destino, modoElegido, { senal: controlador.signal });
      if (solicitudActual.current !== controlador) {
        return;
      }
      setEstadoRuta({ tipo: 'lista', origen, modo: modoElegido, ...resultado });
      onRuta(resultado);
    } catch (error) {
      if (solicitudActual.current !== controlador || error.codigo === 'CANCELADA') {
        return;
      }
      setEstadoRuta({ tipo: 'error', origen, codigo: error.codigo, mensaje: error.message });
      onRuta(null);
    }
  };

  const cambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    if (ruta.tipo === 'lista' || ruta.tipo === 'error') {
      calcular(nuevoModo);
    }
  };

  const limpiar = () => {
    descartarRuta();
    onOrigen(null);
    onMarcando(false);
    setGeolocalizacion({ tipo: 'inicial' });
  };

  const alternarMarcado = () => {
    descartarRuta();
    onMarcando(!marcando);
  };

  const consultando = geolocalizacion.tipo === 'consultando';
  const calculando = ruta.tipo === 'cargando';

  return (
    <div className="indicaciones-llegada mt-3" aria-live="polite">
      <h3 className="h6 fw-bold">Cómo llegar</h3>
      <p className="small mb-2">
        Elige tu punto de partida para ver el recorrido por calles hasta la clínica. Tu ubicación se lee solo en tu
        navegador y NutriVida no la almacena.
      </p>
      <div className="d-flex flex-wrap gap-2 align-items-center">
        <button type="button" className="boton boton-contorno" onClick={solicitarUbicacion} disabled={consultando}>
          {consultando && <Spinner />}
          {consultando ? 'Solicitando permiso…' : 'Usar mi ubicación'}
        </button>
        <button type="button" className="boton boton-contorno" onClick={alternarMarcado} aria-pressed={marcando}>
          {marcando ? 'Cancelar marcado en el mapa' : 'Marcar mi partida en el mapa'}
        </button>
        <a className="boton boton-contorno" href={enlaceIndicaciones(destino)} target="_blank" rel="noopener noreferrer">
          Ver indicaciones en OpenStreetMap
        </a>
      </div>

      {marcando && (
        <p className="mt-2 mb-0 small" role="status">Haz clic en el mapa para marcar tu punto de partida.</p>
      )}
      {geolocalizacion.tipo === 'denegada' && (
        <p className="mt-2 mb-0 small" role="status">
          No se usó tu ubicación porque no diste permiso. Puedes marcar tu partida directamente en el mapa o abrir las
          indicaciones en OpenStreetMap.
        </p>
      )}
      {geolocalizacion.tipo === 'no-disponible' && (
        <p className="mt-2 mb-0 small" role="status">
          No fue posible obtener tu ubicación en este dispositivo. Marca tu partida en el mapa o usa el enlace de
          indicaciones.
        </p>
      )}

      {origen && (
        <div className="mt-3 nv-panel-ruta">
          <p className="small mb-2">
            Punto de partida: {origen.fuente === 'mapa' ? 'marcado en el mapa' : 'tu ubicación'}. Estás a{' '}
            {formatearDistancia(calcularDistanciaKm(origen, destino))} en línea recta de la clínica.
          </p>
          <fieldset className="mb-2">
            <legend className="small fw-semibold mb-1">Tipo de recorrido</legend>
            <div className="d-flex gap-3">
              {Object.entries(MODOS_RECORRIDO).map(([clave, { etiqueta }]) => (
                <label key={clave} className="small d-flex align-items-center gap-1">
                  <input
                    type="radio"
                    name="modo-recorrido"
                    value={clave}
                    checked={modo === clave}
                    disabled={calculando}
                    onChange={() => cambiarModo(clave)}
                  />
                  {etiqueta}
                </label>
              ))}
            </div>
          </fieldset>

          {ruta.tipo === 'inactiva' && (
            <>
              <p className="small mb-2 nv-aviso-externo">
                Al calcular el recorrido, las coordenadas de tu punto de partida y las de la clínica se envían a{' '}
                {PROVEEDOR_RUTAS.nombre}, un servicio externo. NutriVida no las almacena.
              </p>
              <button type="button" className="boton boton-primario" onClick={() => calcular()}>
                Calcular recorrido
              </button>
            </>
          )}

          {calculando && (
            <p className="small mb-0" role="status">
              <Spinner />Calculando recorrido…
            </p>
          )}

          {ruta.tipo === 'lista' && (
            <p className="small mb-2" role="status">
              Recorrido {MODOS_RECORRIDO[ruta.modo].etiqueta.toLowerCase()}: <strong>{formatearDistancia(ruta.distanciaMetros / 1000)}</strong>
              {ruta.duracionSegundos !== null && <> · tiempo estimado <strong>{formatearDuracion(ruta.duracionSegundos)}</strong></>}.
              {' '}Rutas © OpenStreetMap contributors, {PROVEEDOR_RUTAS.nombre}.
            </p>
          )}

          {ruta.tipo === 'error' && (
            <p className="small mb-2 text-danger" role="alert">
              {ruta.mensaje} Puedes intentarlo nuevamente o abrir las indicaciones en OpenStreetMap.
            </p>
          )}

          {(ruta.tipo === 'lista' || ruta.tipo === 'error') && (
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="boton boton-contorno" onClick={() => calcular()}>
                {ruta.tipo === 'error' ? 'Reintentar' : 'Actualizar recorrido'}
              </button>
              <a className="boton boton-contorno" href={enlaceIndicaciones(destino, origen)} target="_blank" rel="noopener noreferrer">
                Abrir ruta en OpenStreetMap
              </a>
            </div>
          )}
          <button type="button" className="boton boton-contorno mt-2" onClick={limpiar} disabled={calculando}>
            Limpiar recorrido
          </button>
        </div>
      )}
    </div>
  );
}
