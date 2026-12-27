import { Boton } from '../ui/Boton.jsx';
import { IconoAdvertencia } from '../ui/IconoAdvertencia.jsx';
import { VentanaModal } from '../ui/VentanaModal.jsx';
import '../../estilos/pagoSimulado.css';

export default function ModalPagoRechazado({ alReintentar, alVolver }) {
  return (
    <VentanaModal idTitulo="pago-rechazado-titulo" idDescripcion="pago-rechazado-descripcion" alCerrar={alReintentar}
      tono="error" className="ventana-modal-compacta">
      <IconoAdvertencia />
      <h2 id="pago-rechazado-titulo" className="ventana-modal-titulo">Pago rechazado</h2>
      <p id="pago-rechazado-descripcion" className="ventana-modal-texto">
        El pago fue rechazado. No se realizó ningún cobro y tu cita sigue sin pago registrado.
        Puedes reintentar y cambiar el método de pago o la opción de simular un rechazo.
      </p>
      <div className="ventana-modal-acciones">
        <Boton className="ventana-modal-boton" data-enfoque-inicial onClick={alReintentar}>Reintentar pago</Boton>
        <Boton variante="contorno" className="ventana-modal-boton" onClick={alVolver}>Volver a Mis citas</Boton>
      </div>
    </VentanaModal>
  );
}
