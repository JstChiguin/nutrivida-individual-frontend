import { useRef, useState } from 'react';
import { Boton } from '../ui/Boton.jsx';
import { CampoSeleccion } from '../ui/Campo.jsx';
import { Mensaje } from '../ui/EstadoConsulta.jsx';
import { agendaApi } from '../../servicios/agendaApi.js';
import { describirError } from '../../servicios/clienteApi.js';
import { ETIQUETAS_METODO_PAGO, formatearFechaHora, formatearHora, formatearPrecio } from '../../utils/formatos.js';
import ModalPagoRechazado from './ModalPagoRechazado.jsx';
import '../../estilos/pagoSimulado.css';

const METODOS = Object.entries(ETIQUETAS_METODO_PAGO).map(([valor, etiqueta]) => ({ valor, etiqueta }));

export default function PanelPago({ cita, onPagoAprobado, onPagoDuplicado, onCerrar }) {
  const [metodo, setMetodo] = useState('TARJETA_SIMULADA');
  const [simularRechazo, setSimularRechazo] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [rechazoVisible, setRechazoVisible] = useState(false);
  const enCurso = useRef(false);

  const confirmar = async () => {
    if (enCurso.current) {
      return;
    }
    enCurso.current = true;
    setProcesando(true);
    setAviso(null);
    try {
      const pago = await agendaApi.pagarCita(cita.id, metodo, simularRechazo);
      if (pago.estado === 'APROBADO_SIMULADO') {
        onPagoAprobado(pago);
        return;
      }
      setAviso({ tipo: 'rechazado' });
      setRechazoVisible(true);
    } catch (falla) {
      setAviso({ tipo: 'error', texto: describirError(falla) });
      if (falla.estado === 409) {
        onPagoDuplicado?.();
      }
    } finally {
      enCurso.current = false;
      setProcesando(false);
    }
  };

  const reintentando = aviso?.tipo === 'rechazado';
  const [fecha] = formatearFechaHora(cita.inicio).split(', ');

  return (
    <section className="pago-panel" aria-label="Pago de la cita">
      <h3 className="pago-titulo">Resumen de pago</h3>
      <dl className="pago-resumen">
        <div><dt>Servicio</dt><dd>{cita.nombreServicio}</dd></div>
        <div><dt>Profesional</dt><dd>{cita.nombreNutricionista}</dd></div>
        <div><dt>Fecha</dt><dd>{fecha}</dd></div>
        <div><dt>Hora</dt><dd>{formatearHora(cita.inicio)}</dd></div>
        <div><dt>Duración</dt><dd>{cita.duracionMinutos} min</dd></div>
      </dl>
      <p className="pago-total"><span>Total a pagar</span><strong>{formatearPrecio(cita.precioReferencial)}</strong></p>
      <p className="pago-simulacion" role="note">
        <span className="pago-simulacion-marca" aria-hidden="true">i</span>
        <span>
          <strong>Modo demostración:</strong> esta operación es una simulación académica. No se realizará ningún cobro real.
        </span>
      </p>
      <CampoSeleccion etiqueta="Método de pago" id={`metodo-${cita.id}`} value={metodo}
        opciones={METODOS} onChange={(evento) => setMetodo(evento.target.value)} />
      <div className="pago-rechazo">
        <input id={`rechazo-${cita.id}`} type="checkbox" checked={simularRechazo}
          onChange={(evento) => setSimularRechazo(evento.target.checked)} />
        <label htmlFor={`rechazo-${cita.id}`}>Simular un pago rechazado (demostración)</label>
      </div>
      {reintentando && !rechazoVisible && (
        <Mensaje tipo="error">El pago fue rechazado. No se realizó ningún cobro; puedes reintentar.</Mensaje>
      )}
      {aviso?.tipo === 'error' && <Mensaje tipo="error">{aviso.texto}</Mensaje>}
      <div className="pago-acciones">
        <Boton cargando={procesando} onClick={confirmar}>
          {reintentando ? 'Reintentar pago' : 'Confirmar pago'}
        </Boton>
        <Boton variante="contorno" onClick={onCerrar}>Cerrar</Boton>
      </div>
      {rechazoVisible && (
        <ModalPagoRechazado alReintentar={() => setRechazoVisible(false)} alVolver={onCerrar} />
      )}
    </section>
  );
}
