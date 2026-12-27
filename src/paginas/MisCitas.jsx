import { useState } from 'react';
import EstadoVacioCitas from '../components/citas/EstadoVacioCitas.jsx';
import EtiquetaEstadoCita from '../components/citas/EtiquetaEstadoCita.jsx';
import FiltroFechas from '../components/citas/FiltroFechas.jsx';
import ModalComprobante from '../components/citas/ModalComprobante.jsx';
import ModalPagoExitoso from '../components/citas/ModalPagoExitoso.jsx';
import PanelPago from '../components/citas/PanelPago.jsx';
import SelectorHorario from '../components/citas/SelectorHorario.jsx';
import Contenedor from '../components/layout/Contenedor.jsx';
import { Boton, EnlaceBoton } from '../components/ui/Boton.jsx';
import { EstadoConsulta, Mensaje } from '../components/ui/EstadoConsulta.jsx';
import { Paginador } from '../components/ui/Paginador.jsx';
import { useConfirmacion } from '../hooks/useConfirmacion.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { agendaApi } from '../servicios/agendaApi.js';
import { describirError } from '../servicios/clienteApi.js';
import { notificarCitasActualizadas } from '../utils/eventosCitas.js';
import { formatearFechaHora, formatearHora, formatearPrecio } from '../utils/formatos.js';
import { PERIODO_SIN_LIMITES, parametrosDePeriodo } from '../utils/periodos.js';
import { esCitaVencida } from '../utils/citas.js';
import '../estilos/citasExistentes.css';

function PanelReprogramacion({ cita, onConfirmar, onCancelar }) {
  const [inicio, setInicio] = useState('');
  return (
    <div className="mt-3 rounded-lg bg-gray-50 p-3">
      <p className="mb-2 text-sm font-semibold">Elige el nuevo horario</p>
      <SelectorHorario nutricionistaId={cita.nutricionistaId} servicioId={cita.servicioId}
        seleccionado={inicio} onSeleccionar={setInicio} />
      <div className="flex gap-2">
        <Boton disabled={!inicio} onClick={() => onConfirmar(inicio)}>Confirmar nuevo horario</Boton>
        <Boton variante="suave" onClick={onCancelar}>Cerrar</Boton>
      </div>
    </div>
  );
}

function Icono({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const ICONOS_CITA = {
  calendario: <Icono><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></Icono>,
  profesional: <Icono><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" /></Icono>,
  hora: <Icono><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Icono>,
  duracion: <Icono><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9" /></Icono>,
  valor: <Icono><circle cx="12" cy="12" r="8.5" /><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5" /></Icono>,
};

function DatoDeCita({ clave, etiqueta, children }) {
  return (
    <div className="cita-dato">
      <dt className="visually-hidden">{etiqueta}</dt>
      <dd>
        <span className="cita-dato-icono">{ICONOS_CITA[clave]}</span>
        <span>{children}</span>
      </dd>
    </div>
  );
}

function TarjetaCita({ cita, onAccion, onReprogramar, onPagoAprobado, onPagoDuplicado, onVerComprobante, pedirConfirmacion }) {
  const [reprogramando, setReprogramando] = useState(false);
  const [pagando, setPagando] = useState(false);
  const activa = cita.estado === 'SOLICITADA' || cita.estado === 'CONFIRMADA';
  const [fecha] = formatearFechaHora(cita.inicio).split(', ');

  return (
    <li className={`cita-tarjeta cita-tarjeta-${cita.estado.toLowerCase()}`}>
      <span className="cita-icono">{ICONOS_CITA.calendario}</span>
      <div className="cita-cuerpo">
        <div className="cita-cabecera">
          <h2 className="cita-servicio">{cita.nombreServicio}</h2>
          <div className="cita-etiquetas">
            <EtiquetaEstadoCita estado={cita.estado} />
            {esCitaVencida(cita) && <span className="etiqueta-vencida">Hora ya pasada</span>}
            {cita.pagada && (
              <span className="etiqueta-pago">
                <span className="etiqueta-estado-simbolo" aria-hidden="true">$</span>
                <span>Pagada</span>
              </span>
            )}
          </div>
        </div>
        <dl className="cita-datos">
          <DatoDeCita clave="profesional" etiqueta="Nutricionista">{cita.nombreNutricionista}</DatoDeCita>
          <DatoDeCita clave="calendario" etiqueta="Fecha">{fecha}</DatoDeCita>
          <DatoDeCita clave="hora" etiqueta="Hora">{formatearHora(cita.inicio)}</DatoDeCita>
          <DatoDeCita clave="duracion" etiqueta="Duración">{cita.duracionMinutos} min</DatoDeCita>
          <DatoDeCita clave="valor" etiqueta="Valor">{formatearPrecio(cita.precioReferencial)}</DatoDeCita>
        </dl>
        {activa && (
          <div className="cita-acciones">
            {!cita.pagada && (
              <Boton variante="contorno" onClick={() => setPagando(!pagando)}>Pagar</Boton>
            )}
            {cita.pagada && (
              <Boton variante="contorno" onClick={() => onVerComprobante(cita)}>Ver comprobante</Boton>
            )}
            <Boton variante="contorno" onClick={() => setReprogramando(!reprogramando)}>Reprogramar</Boton>
            <Boton variante="peligro" onClick={() => pedirConfirmacion({
              titulo: '¿Cancelar la cita?',
              descripcion: `Se cancelará ${cita.nombreServicio} del ${formatearFechaHora(cita.inicio)}.${cita.pagada ? ' El pago registrado no se anula automáticamente.' : ''}`,
              textoConfirmar: 'Sí, cancelar la cita',
              alConfirmar: () => onAccion(() => agendaApi.cancelarCita(cita.id, 'Cancelada por el paciente'), 'Cita cancelada'),
            })}>
              Cancelar cita
            </Boton>
          </div>
        )}
        {pagando && (
          <PanelPago cita={cita} onCerrar={() => setPagando(false)} onPagoDuplicado={onPagoDuplicado}
            onPagoAprobado={(pago) => {
              setPagando(false);
              onPagoAprobado(cita, pago);
            }} />
        )}
        {reprogramando && (
          <PanelReprogramacion cita={cita} onCancelar={() => setReprogramando(false)}
            onConfirmar={(inicio) => {
              onReprogramar(cita.id, inicio);
              setReprogramando(false);
            }} />
        )}
      </div>
    </li>
  );
}

export default function MisCitas() {
  const [pagina, setPagina] = useState(0);
  const [resultado, setResultado] = useState({ tipo: 'exito', texto: '' });
  const [pagoConfirmado, setPagoConfirmado] = useState(null);
  const [citaConComprobante, setCitaConComprobante] = useState(null);
  const [periodo, setPeriodo] = useState(PERIODO_SIN_LIMITES);
  const [pedirConfirmacion, dialogoConfirmacion] = useConfirmacion();
  const { datos, cargando, error, recargar } = useConsulta(
    () => agendaApi.listarCitas({ pagina, tamano: 10, descendente: true, ...parametrosDePeriodo(periodo) }),
    { pagina, ...periodo },
  );

  const filtrado = Boolean(periodo.desde || periodo.hasta);
  const sinCitas = !filtrado && !cargando && !error && datos?.contenido.length === 0;

  const ejecutar = async (accion, textoExito) => {
    try {
      await accion();
      setResultado({ tipo: 'exito', texto: textoExito });
      notificarCitasActualizadas();
      recargar();
    } catch (falla) {
      setResultado({ tipo: 'error', texto: describirError(falla) });
    }
  };

  const alPagoAprobado = (cita, pago) => {
    setResultado({ tipo: 'exito', texto: '' });
    setPagoConfirmado({ cita, pago });
    notificarCitasActualizadas();
    recargar();
  };

  const alPagoDuplicado = () => {
    notificarCitasActualizadas();
    recargar();
  };

  return (
    <Contenedor titulo="Mis citas" descripcion="Revisa, paga, reprograma o cancela tus atenciones."
      acciones={sinCitas ? undefined : <EnlaceBoton to="/mis-citas/nueva">Solicitar nueva cita</EnlaceBoton>}>
      <Mensaje tipo={resultado.tipo}>{resultado.texto}</Mensaje>
      {!sinCitas && (
        <FiltroFechas idBase="mis-citas" periodo={periodo} onCambiar={(nuevo) => { setPeriodo(nuevo); setPagina(0); }} />
      )}
      <EstadoConsulta cargando={cargando} error={error} onReintentar={recargar}
        vacio={datos?.contenido.length === 0} mensajeVacio="No tienes citas en las fechas elegidas."
        contenidoVacio={filtrado ? undefined : <EstadoVacioCitas />}>
        <ul className="cita-lista" role="list">
          {datos?.contenido.map((cita) => (
            <TarjetaCita key={cita.id} cita={cita} onAccion={ejecutar} onPagoAprobado={alPagoAprobado} onPagoDuplicado={alPagoDuplicado}
              onVerComprobante={setCitaConComprobante} pedirConfirmacion={pedirConfirmacion}
              onReprogramar={(citaId, inicio) =>
                ejecutar(() => agendaApi.reprogramarCita(citaId, inicio, 'Reprogramada por el paciente'), 'Cita reprogramada; queda pendiente de confirmación')} />
          ))}
        </ul>
        <Paginador pagina={pagina} totalPaginas={datos?.totalPaginas} onCambiar={setPagina} />
      </EstadoConsulta>
      {pagoConfirmado && (
        <ModalPagoExitoso cita={pagoConfirmado.cita} pago={pagoConfirmado.pago}
          alVolver={() => setPagoConfirmado(null)}
          alVerComprobante={() => {
            setCitaConComprobante({ ...pagoConfirmado.cita, pagada: true });
            setPagoConfirmado(null);
          }} />
      )}
      {dialogoConfirmacion}
      {citaConComprobante && <ModalComprobante cita={citaConComprobante} onCerrar={() => setCitaConComprobante(null)} />}
    </Contenedor>
  );
}
