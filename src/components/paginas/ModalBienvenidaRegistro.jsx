import { Boton } from '../ui/Boton.jsx';
import { IconoConfirmacion } from '../ui/IconoConfirmacion.jsx';
import { VentanaModal } from '../ui/VentanaModal.jsx';

export default function ModalBienvenidaRegistro({ alSolicitarCita, alExplorarCuenta }) {
  return (
    <VentanaModal idTitulo="ventana-modal-titulo" idDescripcion="bienvenida-descripcion" alCerrar={alExplorarCuenta}
      tono="exito">
      <IconoConfirmacion />
      <h2 id="ventana-modal-titulo" className="ventana-modal-titulo">¡Registro exitoso!</h2>
      <p className="ventana-modal-saludo">¡Bienvenido a NutriVida!</p>
      <p id="bienvenida-descripcion" className="ventana-modal-texto">
        Tu cuenta ha sido creada correctamente. Estás a un paso de comenzar tu camino hacia una vida más saludable
      </p>
      <div className="ventana-modal-acciones">
        <Boton className="ventana-modal-boton" data-enfoque-inicial onClick={alSolicitarCita}>Solicitar mi primera cita</Boton>
        <Boton variante="contorno" className="ventana-modal-boton" onClick={alExplorarCuenta}>Explorar mi cuenta</Boton>
      </div>
    </VentanaModal>
  );
}
