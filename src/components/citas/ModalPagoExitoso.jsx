import { Boton } from '../ui/Boton.jsx';
import { IconoConfirmacion } from '../ui/IconoConfirmacion.jsx';
import { VentanaModal } from '../ui/VentanaModal.jsx';
import { ETIQUETAS_ESTADO_PAGO, formatearPrecio } from '../../utils/formatos.js';
import '../../estilos/confirmacionCita.css';
import '../../estilos/pagoSimulado.css';

export default function ModalPagoExitoso({ cita, pago, alVerComprobante, alVolver }) {
  return (
    <VentanaModal idTitulo="pago-exitoso-titulo" idDescripcion="pago-exitoso-descripcion" alCerrar={alVolver}
      tono="exito" className="ventana-modal-compacta">
      <IconoConfirmacion />
      <h2 id="pago-exitoso-titulo" className="ventana-modal-titulo">¡Pago exitoso!</h2>
      <p id="pago-exitoso-descripcion" className="ventana-modal-texto">
        Tu pago fue aprobado correctamente
      </p>
      <dl className="ventana-modal-datos">
        <div className="ventana-modal-dato"><dt>Servicio</dt><dd>{cita.nombreServicio}</dd></div>
        <div className="ventana-modal-dato"><dt>Monto pagado</dt><dd>{formatearPrecio(pago.monto)}</dd></div>
        <div className="ventana-modal-dato">
          <dt>Estado del pago</dt>
          <dd>{ETIQUETAS_ESTADO_PAGO[pago.estado] ?? pago.estado}</dd>
        </div>
      </dl>
      <div className="ventana-modal-acciones">
        <Boton className="ventana-modal-boton" data-enfoque-inicial onClick={alVerComprobante}>Ver comprobante</Boton>
        <Boton variante="contorno" className="ventana-modal-boton" onClick={alVolver}>Volver a Mis citas</Boton>
      </div>
    </VentanaModal>
  );
}
