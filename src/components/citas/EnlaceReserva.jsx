import { DEMOSTRACION_LOCAL } from '../../configuracion/entorno.js';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Boton, EnlaceBoton } from '../ui/Boton.jsx';
import { VentanaModal } from '../ui/VentanaModal.jsx';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';

export default function EnlaceReserva({ destino, children = 'Reservar', ...propiedades }) {
  const { autenticado } = useAutenticacion();
  const [avisando, setAvisando] = useState(false);

  const avisar = (evento) => {
    if (!autenticado) {
      evento.preventDefault();
      setAvisando(true);
    }
  };

  return (
    <>
      <EnlaceBoton to={destino} onClick={avisar} {...propiedades}>{children}</EnlaceBoton>
      {avisando && (
        <VentanaModal idTitulo="reserva-acceso-titulo" idDescripcion="reserva-acceso-descripcion"
          className="ventana-modal-compacta" alCerrar={() => setAvisando(false)}>
          <h2 id="reserva-acceso-titulo" className="ventana-modal-titulo">Para reservar necesitas una cuenta</h2>
          <p id="reserva-acceso-descripcion" className="ventana-modal-texto">
            Inicia sesión o crea tu cuenta de paciente. Guardaremos tu selección para que continúes la reserva.
          </p>
          <div className="ventana-modal-acciones">
            <Link className="boton boton-primario ventana-modal-boton" data-enfoque-inicial to="/iniciar-sesion"
              state={{ desde: destino }}>
              Iniciar sesión
            </Link>
            {!DEMOSTRACION_LOCAL && (<Link className="boton boton-contorno ventana-modal-boton" to="/registro" state={{ desde: destino }}>
              Crear cuenta
            </Link>)}
            <Boton variante="contorno" className="ventana-modal-boton" onClick={() => setAvisando(false)}>Seguir mirando</Boton>
          </div>
        </VentanaModal>
      )}
    </>
  );
}
