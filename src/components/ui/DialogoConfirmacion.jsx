import { Boton } from './Boton.jsx';
import { IconoAdvertencia } from './IconoAdvertencia.jsx';
import { VentanaModal } from './VentanaModal.jsx';
import { useAccionProtegida } from '../../hooks/useAccionProtegida.js';

export function DialogoConfirmacion({ titulo, descripcion, textoConfirmar, alConfirmar, alCancelar }) {
  const [confirmar, procesando] = useAccionProtegida(async () => {
    await alConfirmar();
    alCancelar();
  });

  return (
    <VentanaModal idTitulo="confirmacion-titulo" idDescripcion="confirmacion-descripcion" tono="advertencia"
      className="ventana-modal-compacta" alCerrar={alCancelar}>
      <IconoAdvertencia />
      <h2 id="confirmacion-titulo" className="ventana-modal-titulo">{titulo}</h2>
      <p id="confirmacion-descripcion" className="ventana-modal-texto">{descripcion}</p>
      <div className="ventana-modal-acciones">
        <Boton variante="peligro" className="ventana-modal-boton" cargando={procesando} onClick={confirmar}>{textoConfirmar}</Boton>
        <Boton variante="contorno" className="ventana-modal-boton" data-enfoque-inicial onClick={alCancelar}>Volver sin cambios</Boton>
      </div>
    </VentanaModal>
  );
}
