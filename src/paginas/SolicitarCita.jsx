import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import IndicadorPasos from '../components/citas/IndicadorPasos.jsx';
import ListaNutricionistas, { ResumenProfesional } from '../components/citas/ListaNutricionistas.jsx';
import RevisionReserva from '../components/citas/RevisionReserva.jsx';
import FotografiaProfesional from '../components/ui/FotografiaProfesional.jsx';
import ModalSolicitudExitosa from '../components/citas/ModalSolicitudExitosa.jsx';
import ResumenReserva from '../components/citas/ResumenReserva.jsx';
import SelectorHorario from '../components/citas/SelectorHorario.jsx';
import { Boton } from '../components/ui/Boton.jsx';
import { CampoAreaTexto, CampoSeleccion } from '../components/ui/Campo.jsx';
import { EstadoConsulta, Mensaje } from '../components/ui/EstadoConsulta.jsx';
import { Tarjeta } from '../components/ui/Tarjeta.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { useAccionProtegida } from '../hooks/useAccionProtegida.js';
import { agendaApi } from '../servicios/agendaApi.js';
import { clinicoApi } from '../servicios/clinicoApi.js';
import { describirError } from '../servicios/clienteApi.js';
import { consultarTodasLasPaginas } from '../utils/paginacion.js';
import '../estilos/solicitudCita.css';

export default function SolicitarCita() {
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const nutricionistaIdInicial = parametros.get('nutricionistaId') ?? '';
  const [servicioId, setServicioId] = useState(parametros.get('servicioId') ?? '');
  const [nutricionistaId, setNutricionistaId] = useState(nutricionistaIdInicial);
  const [profesionalFijado, setProfesionalFijado] = useState(Boolean(nutricionistaIdInicial));
  const [profesionalElegido, setProfesionalElegido] = useState(null);
  const [inicio, setInicio] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');
  const [errorEnvio, setErrorEnvio] = useState('');
  const [revisando, setRevisando] = useState(false);
  const [confirmacion, setConfirmacion] = useState(null);

  const servicios = useConsulta(() => consultarTodasLasPaginas(clinicoApi.listarServicios));
  const profesionalInicial = useConsulta(
    () => (nutricionistaIdInicial ? clinicoApi.consultarNutricionista(nutricionistaIdInicial) : Promise.resolve(null)),
    { nutricionistaIdInicial },
  );
  const profesionalesDelServicio = useConsulta(
    () => (servicioId ? consultarTodasLasPaginas(clinicoApi.listarNutricionistas, { servicioId }) : Promise.resolve([])),
    { servicioId },
  );

  const servicio = servicios.datos?.find((candidato) => candidato.id === servicioId);
  const listaDelServicio = profesionalesDelServicio.datos ?? [];
  const profesionalEnServicio = listaDelServicio.some((candidato) => candidato.id === nutricionistaId);

  const preseleccionValida = Boolean(profesionalInicial.datos) && profesionalInicial.datos.activo !== false;
  const preseleccionInvalida = profesionalFijado && !profesionalInicial.cargando && !preseleccionValida;
  const fijadoVigente = profesionalFijado && preseleccionValida;
  const servicioIncompatible = fijadoVigente && Boolean(servicioId) && !profesionalesDelServicio.cargando
    && !profesionalesDelServicio.error && !profesionalEnServicio;

  const nutricionistaParaReserva = servicioId && profesionalEnServicio && !preseleccionInvalida ? nutricionistaId : '';
  const nombreProfesional = fijadoVigente
    ? profesionalInicial.datos.nombreCompleto
    : listaDelServicio.find((candidato) => candidato.id === nutricionistaId)?.nombreCompleto
      ?? (profesionalElegido?.id === nutricionistaId ? profesionalElegido.nombreCompleto : undefined);
  const mostrarProfesional = fijadoVigente || (Boolean(nutricionistaId) && !preseleccionInvalida
    && (!servicioId || profesionalesDelServicio.cargando || profesionalEnServicio));

  const seleccionarServicio = (evento) => {
    setServicioId(evento.target.value);
    setInicio('');
  };

  const seleccionarProfesional = (identificador) => {
    const elegido = listaDelServicio.find((candidato) => candidato.id === identificador);
    setNutricionistaId(identificador);
    setProfesionalElegido(elegido ?? null);
    setProfesionalFijado(false);
    setInicio('');
  };

  const cambiarProfesional = () => {
    setProfesionalElegido(profesionalInicial.datos ?? null);
    setProfesionalFijado(false);
    setInicio('');
  };

  const elegirOtroServicio = () => {
    setServicioId('');
    setInicio('');
  };

  const quitarDelResumen = (clave) => {
    if (clave === 'profesional') {
      setNutricionistaId('');
      setProfesionalElegido(null);
      setProfesionalFijado(false);
    }
    if (clave === 'servicio') {
      setServicioId('');
    }
    setInicio('');
  };

  const revisar = (evento) => {
    evento.preventDefault();
    if (motivo.trim().length < 5) {
      setErrorMotivo('Describe brevemente el motivo de tu consulta (mínimo 5 caracteres)');
      return;
    }
    setErrorMotivo('');
    setErrorEnvio('');
    setRevisando(true);
  };

  const [confirmar, enviando] = useAccionProtegida(async () => {
    try {
      const cita = await agendaApi.solicitarCita({
        nutricionistaId: nutricionistaParaReserva, servicioId, inicio, motivoConsulta: motivo.trim(),
      });
      setConfirmacion({
        nombreServicio: cita?.nombreServicio ?? servicio?.nombre,
        nombreNutricionista: cita?.nombreNutricionista ?? nombreProfesional,
        inicio: cita?.inicio ?? inicio,
        duracionMinutos: cita?.duracionMinutos ?? servicio?.duracionMinutos,
        precioReferencial: cita?.precioReferencial ?? servicio?.precioReferencial,
        estado: cita?.estado,
      });
    } catch (falla) {
      setErrorEnvio(describirError(falla));
      setRevisando(false);
    }
  });

  const horarioElegido = Boolean(inicio && nutricionistaParaReserva);
  const nombreResumenProfesional = nombreProfesional && mostrarProfesional ? nombreProfesional : '';
  const pasos = [
    { nombre: 'Servicio', completo: Boolean(servicio) },
    { nombre: 'Nutricionista', completo: Boolean(nutricionistaParaReserva) },
    { nombre: 'Fecha y hora', completo: horarioElegido },
    { nombre: 'Motivo', completo: horarioElegido && motivo.trim().length >= 5 },
    { nombre: 'Revisión', completo: Boolean(confirmacion) },
  ];

  return (
    <div className="solicitud-pagina">
      <h1 className="solicitud-titulo">Solicitar una cita</h1>
      <IndicadorPasos pasos={pasos} />
      <Mensaje>{errorEnvio}</Mensaje>
      {preseleccionInvalida && (
        <Mensaje>El profesional seleccionado no está disponible. Elige un servicio y un profesional.</Mensaje>
      )}
      {revisando && (
        <RevisionReserva enviando={enviando || Boolean(confirmacion)} onVolver={() => setRevisando(false)} onConfirmar={confirmar}
          datos={{ servicio, nombreProfesional, inicio, motivo: motivo.trim() }} />
      )}
      <form onSubmit={revisar} noValidate className="solicitud-columnas" hidden={revisando}>
        <div className="solicitud-pasos">
          <Tarjeta titulo="1. Servicio">
            <EstadoConsulta cargando={servicios.cargando} error={servicios.error} onReintentar={servicios.recargar}>
              <CampoSeleccion etiqueta="Servicio" id="servicio" marcador="Selecciona un servicio" value={servicioId}
                onChange={seleccionarServicio}
                opciones={(servicios.datos ?? []).map((candidato) => ({ valor: candidato.id, etiqueta: candidato.nombre }))} />
            </EstadoConsulta>
          </Tarjeta>

          {profesionalFijado && !preseleccionInvalida && (
            <Tarjeta titulo="2. Nutricionista">
              <EstadoConsulta cargando={profesionalInicial.cargando} error={profesionalInicial.error}
                onReintentar={profesionalInicial.recargar}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {profesionalInicial.datos && (
                    <div className="profesional-opcion profesional-opcion-elegida">
                      <FotografiaProfesional profesional={profesionalInicial.datos} decorativa />
                      <ResumenProfesional profesional={profesionalInicial.datos} />
                    </div>
                  )}
                  <Boton variante="contorno" onClick={cambiarProfesional}>Cambiar profesional</Boton>
                </div>
                {servicioId && profesionalesDelServicio.cargando && (
                  <p role="status" className="mt-3 text-sm text-gray-500">Verificando disponibilidad del servicio…</p>
                )}
                {servicioId && profesionalesDelServicio.error && (
                  <div className="mt-3">
                    <Mensaje>{profesionalesDelServicio.error.mensaje}</Mensaje>
                    <Boton variante="contorno" onClick={profesionalesDelServicio.recargar}>Reintentar</Boton>
                  </div>
                )}
                {servicioIncompatible && (
                  <div className="mt-3">
                    <Mensaje>
                      {nombreProfesional} no ofrece «{servicio?.nombre ?? 'el servicio seleccionado'}». Elige otro servicio o cambia de profesional.
                    </Mensaje>
                    <div className="flex flex-wrap gap-2">
                      <Boton variante="contorno" onClick={elegirOtroServicio}>Elegir otro servicio</Boton>
                      <Boton variante="contorno" onClick={cambiarProfesional}>Cambiar profesional</Boton>
                    </div>
                  </div>
                )}
              </EstadoConsulta>
            </Tarjeta>
          )}

          {(!profesionalFijado || preseleccionInvalida) && servicioId && (
            <Tarjeta titulo="2. Nutricionista">
              <EstadoConsulta cargando={profesionalesDelServicio.cargando} error={profesionalesDelServicio.error}
                onReintentar={profesionalesDelServicio.recargar}
                vacio={listaDelServicio.length === 0} mensajeVacio="No hay profesionales disponibles para este servicio.">
                <ListaNutricionistas profesionales={listaDelServicio} elegido={profesionalEnServicio ? nutricionistaId : ''}
                  onElegir={seleccionarProfesional} />
              </EstadoConsulta>
            </Tarjeta>
          )}

          {servicioId && nutricionistaParaReserva && (
            <Tarjeta titulo="3. Fecha y hora">
              <SelectorHorario key={`${nutricionistaParaReserva}-${servicioId}`} nutricionistaId={nutricionistaParaReserva}
                servicioId={servicioId} seleccionado={inicio} onSeleccionar={setInicio} />
            </Tarjeta>
          )}

          {inicio && nutricionistaParaReserva && (
            <Tarjeta titulo="4. Motivo de la consulta">
              <CampoAreaTexto etiqueta="Motivo" id="motivo" maxLength="500" value={motivo} error={errorMotivo}
                onChange={(evento) => setMotivo(evento.target.value)} />
            </Tarjeta>
          )}
        </div>
        <ResumenReserva servicio={servicio} nombreProfesional={nombreResumenProfesional}
          inicio={horarioElegido ? inicio : ''} completa={horarioElegido} onQuitar={quitarDelResumen} />
      </form>
      {confirmacion && (
        <ModalSolicitudExitosa datos={confirmacion} alVerCitas={() => navegar('/mis-citas', { replace: true })} />
      )}
    </div>
  );
}
