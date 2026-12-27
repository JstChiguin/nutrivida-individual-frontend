import { Boton } from '../ui/Boton.jsx';
import { EstadoConsulta } from '../ui/EstadoConsulta.jsx';
import { VentanaModal } from '../ui/VentanaModal.jsx';
import { useConsulta } from '../../hooks/useConsulta.js';
import { agendaApi } from '../../servicios/agendaApi.js';
import Comprobante from './Comprobante.jsx';
import '../../estilos/pagoSimulado.css';

export default function ModalComprobante({ cita, onCerrar }) {
  const { datos, cargando, error, recargar } = useConsulta(() => agendaApi.listarPagosDeCita(cita.id), { citaId: cita.id });
  const aprobado = datos?.find((pago) => pago.estado === 'APROBADO_SIMULADO');
  return (
    <VentanaModal etiqueta="Comprobante de pago" idTitulo={aprobado ? 'comprobante-titulo' : undefined}
      alCerrar={onCerrar} className="pago-modal-comprobante">
      <EstadoConsulta cargando={cargando} error={error} onReintentar={recargar} vacio={!aprobado}
        mensajeVacio="No se encontró un comprobante para esta cita.">
        {aprobado && <Comprobante cita={cita} pago={aprobado} idTitulo="comprobante-titulo" />}
      </EstadoConsulta>
      <div className="comprobante-acciones no-imprimir">
        <Boton variante="contorno" disabled={!aprobado} onClick={() => window.print()}>Imprimir comprobante</Boton>
        <Boton data-enfoque-inicial onClick={onCerrar}>Cerrar</Boton>
      </div>
    </VentanaModal>
  );
}
