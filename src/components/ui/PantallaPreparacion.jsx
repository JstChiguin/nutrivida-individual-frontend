import { Link } from 'react-router-dom';
import { SERVICIOS_DEL_ENTORNO } from '../../servicios/estadoServiciosApi.js';
import '../../estilos/preparacion.css';

const ETIQUETAS_ESTADO = {
  pendiente: 'En espera',
  iniciando: 'Iniciando',
  sin_respuesta: 'Aún sin respuesta',
  disponible: 'Disponible',
  pausada: 'En pausa',
  cuota_agotada: 'Cuota agotada',
};

const TEXTOS_DETENIDOS = {
  pausada: {
    titulo: 'La demostración está temporalmente suspendida',
    texto: 'La demostración se encuentra en pausa para cuidar su cuota gratuita. No necesitas hacer nada: vuelve a intentarlo más tarde.',
  },
  cuota: {
    titulo: 'La cuota gratuita de hoy se agotó',
    texto: 'Se usó toda la capacidad gratuita disponible para este período. La demostración volverá a estar disponible cuando se renueve la cuota.',
  },
};

function formatearEspera(segundos) {
  const minutos = Math.floor(segundos / 60);
  return `${minutos}:${String(segundos % 60).padStart(2, '0')}`;
}

export default function PantallaPreparacion({ estados, fase, segundos, alReintentar }) {
  const agotado = fase === 'agotado';
  const detenido = TEXTOS_DETENIDOS[fase];
  const disponibles = SERVICIOS_DEL_ENTORNO.filter((servicio) => estados[servicio.clave] === 'disponible').length;
  const resumenParaLectores = `${disponibles} de ${SERVICIOS_DEL_ENTORNO.length} servicios disponibles.`;
  return (
    <section className="preparacion" aria-labelledby="preparacion-titulo">
      <div className="preparacion-tarjeta">
        <p className="preparacion-etiqueta">Entorno de demostración</p>
        <h1 id="preparacion-titulo">
          {detenido ? detenido.titulo : agotado ? 'El entorno todavía no responde' : 'Estamos preparando NutriVida para ti'}
        </h1>
        <p className="preparacion-texto">
          NutriVida es una demostración profesional con datos ficticios. Para funcionar sin costo, sus servicios se
          apagan cuando nadie los usa y se encienden con tu visita. El primer acceso puede tardar algunos minutos.
        </p>
        <ul className="preparacion-servicios" aria-label="Estado de los servicios">
          {SERVICIOS_DEL_ENTORNO.map((servicio) => (
            <li key={servicio.clave} className={`preparacion-servicio preparacion-servicio-${estados[servicio.clave]}`}>
              <span className="preparacion-indicador" aria-hidden="true" />
              <span className="preparacion-nombre">{servicio.nombre}</span>
              <span className="preparacion-estado">{ETIQUETAS_ESTADO[estados[servicio.clave]]}</span>
            </li>
          ))}
        </ul>
        {detenido ? (
          <div role="alert" className="preparacion-aviso">
            <p>{detenido.texto}</p>
          </div>
        ) : agotado ? (
          <div role="alert" className="preparacion-aviso">
            <p>
              No pudimos confirmar que todos los servicios estén disponibles. Puedes volver a intentarlo ahora o regresar
              en unos minutos.
            </p>
            <button type="button" className="btn btn-success" onClick={alReintentar}>Reintentar</button>
          </div>
        ) : (
          <>
            <p className="preparacion-espera">
              Esperando desde hace {formatearEspera(segundos)}. Esta pantalla se actualiza sola y te llevará a la página
              solicitada cuando todo esté listo.
            </p>
            <p role="status" className="visually-hidden">{resumenParaLectores}</p>
          </>
        )}
        <Link className="preparacion-volver" to="/">Mientras tanto, volver al inicio</Link>
      </div>
    </section>
  );
}
