import { Boton } from '../ui/Boton.jsx';
import { IconoConfirmacion } from '../ui/IconoConfirmacion.jsx';
import { VentanaModal } from '../ui/VentanaModal.jsx';
import { ETIQUETAS_ESTADO_CITA, formatearFechaHora, formatearHora, formatearPrecio } from '../../utils/formatos.js';
import EtiquetaEstadoCita from './EtiquetaEstadoCita.jsx';
import '../../estilos/confirmacionCita.css';

function Dato({ etiqueta, children }) {
  return (
    <div className="ventana-modal-dato">
      <dt>{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function ModalSolicitudExitosa({ datos, alVerCitas }) {
  const pendiente = !datos.estado || datos.estado === 'SOLICITADA';
  const estadoConocido = datos.estado && ETIQUETAS_ESTADO_CITA[datos.estado];
  return (
    <VentanaModal idTitulo="solicitud-titulo" idDescripcion="solicitud-descripcion" alCerrar={alVerCitas}
      tono="exito" className="ventana-modal-compacta confirmacion-solicitud">
      <IconoConfirmacion />
      <h2 id="solicitud-titulo" className="ventana-modal-titulo">¡Solicitud enviada con éxito!</h2>
      <p id="solicitud-descripcion" className="ventana-modal-texto">
        Tu solicitud de atención nutricional fue registrada correctamente.
        {pendiente && ' El nutricionista todavía debe confirmar la atención.'}
      </p>
      <dl className="ventana-modal-datos">
        {datos.nombreServicio && <Dato etiqueta="Servicio">{datos.nombreServicio}</Dato>}
        {datos.nombreNutricionista && <Dato etiqueta="Nutricionista">{datos.nombreNutricionista}</Dato>}
        {datos.inicio && <Dato etiqueta="Fecha">{formatearFechaHora(datos.inicio).split(', ')[0]}</Dato>}
        {datos.inicio && <Dato etiqueta="Hora">{formatearHora(datos.inicio)}</Dato>}
        {datos.duracionMinutos && <Dato etiqueta="Duración">{datos.duracionMinutos} min</Dato>}
        {datos.precioReferencial != null && <Dato etiqueta="Valor de la atención">{formatearPrecio(datos.precioReferencial)}</Dato>}
        {estadoConocido && (
          <Dato etiqueta="Estado">
            <EtiquetaEstadoCita estado={datos.estado} />
            {pendiente && <span className="confirmacion-pendiente">Pendiente de confirmación</span>}
          </Dato>
        )}
      </dl>
      <Boton className="ventana-modal-boton" data-enfoque-inicial onClick={alVerCitas}>Ver mis citas</Boton>
    </VentanaModal>
  );
}
