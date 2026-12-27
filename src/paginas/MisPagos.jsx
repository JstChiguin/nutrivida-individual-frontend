import { useState } from 'react';
import Comprobante from '../components/citas/Comprobante.jsx';
import Contenedor from '../components/layout/Contenedor.jsx';
import { Boton, EnlaceBoton } from '../components/ui/Boton.jsx';
import { EstadoConsulta } from '../components/ui/EstadoConsulta.jsx';
import { Paginador } from '../components/ui/Paginador.jsx';
import { VentanaModal } from '../components/ui/VentanaModal.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { agendaApi } from '../servicios/agendaApi.js';
import { ETIQUETAS_ESTADO_PAGO, ETIQUETAS_METODO_PAGO, formatearFechaHora, formatearPrecio } from '../utils/formatos.js';
import '../estilos/pagoSimulado.css';
import '../estilos/misPagos.css';

function ModalComprobanteDePago({ pago, onCerrar }) {
  const { datos: cita, cargando, error, recargar } = useConsulta(() => agendaApi.consultarCita(pago.citaId), { citaId: pago.citaId });
  return (
    <VentanaModal etiqueta="Comprobante de pago" idTitulo={cita ? 'comprobante-titulo' : undefined}
      alCerrar={onCerrar} className="pago-modal-comprobante">
      <EstadoConsulta cargando={cargando} error={error} onReintentar={recargar}>
        {cita && <Comprobante cita={cita} pago={pago} idTitulo="comprobante-titulo" />}
      </EstadoConsulta>
      <div className="comprobante-acciones no-imprimir">
        <Boton variante="contorno" disabled={!cita} onClick={() => window.print()}>Imprimir comprobante</Boton>
        <Boton data-enfoque-inicial onClick={onCerrar}>Cerrar</Boton>
      </div>
    </VentanaModal>
  );
}

export default function MisPagos() {
  const [pagina, setPagina] = useState(0);
  const [estado, setEstado] = useState('');
  const [pagoElegido, setPagoElegido] = useState(null);
  const { datos, cargando, error, recargar } = useConsulta(
    () => agendaApi.listarPagosPropios({ pagina, tamano: 10, estado: estado || undefined }),
    { pagina, estado },
  );

  const filtrar = (evento) => {
    setEstado(evento.target.value);
    setPagina(0);
  };

  return (
    <Contenedor titulo="Mis pagos" descripcion="Historial de pagos simulados y sus comprobantes. No se realizan cobros reales."
      acciones={<EnlaceBoton to="/mis-citas">Ir a mis citas</EnlaceBoton>}>
      <div className="pagos-filtro">
        <label htmlFor="filtro-estado-pago">Estado</label>
        <select id="filtro-estado-pago" className="form-select" value={estado} onChange={filtrar}>
          <option value="">Todos</option>
          {Object.entries(ETIQUETAS_ESTADO_PAGO).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>{etiqueta}</option>
          ))}
        </select>
      </div>
      <EstadoConsulta cargando={cargando} error={error} onReintentar={recargar}
        vacio={datos?.contenido.length === 0} mensajeVacio="No hay pagos para mostrar.">
        <ul className="pagos-lista" role="list">
          {datos?.contenido.map((pago) => (
            <li key={pago.id} className="pagos-tarjeta">
              <div>
                <p className="pagos-monto">{formatearPrecio(pago.monto)}</p>
                <p>{formatearFechaHora(pago.creadoEn)} · {ETIQUETAS_METODO_PAGO[pago.metodo] ?? pago.metodo}</p>
                <p>{pago.comprobante ? `Comprobante ${pago.comprobante.numero}` : 'Sin comprobante'}</p>
              </div>
              <div className="pagos-acciones">
                <span className={`pagos-estado pagos-estado-${pago.estado.toLowerCase()}`}>
                  {ETIQUETAS_ESTADO_PAGO[pago.estado] ?? pago.estado}
                </span>
                {pago.comprobante && (
                  <Boton variante="contorno" onClick={() => setPagoElegido(pago)}>Ver comprobante</Boton>
                )}
              </div>
            </li>
          ))}
        </ul>
        <Paginador pagina={pagina} totalPaginas={datos?.totalPaginas} onCambiar={setPagina} />
      </EstadoConsulta>
      {pagoElegido && <ModalComprobanteDePago pago={pagoElegido} onCerrar={() => setPagoElegido(null)} />}
    </Contenedor>
  );
}
