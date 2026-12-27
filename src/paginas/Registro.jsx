import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Boton } from '../components/ui/Boton.jsx';
import { CampoTexto } from '../components/ui/Campo.jsx';
import { CampoContrasena } from '../components/ui/CampoContrasena.jsx';
import ModalBienvenidaRegistro from '../components/paginas/ModalBienvenidaRegistro.jsx';
import { Mensaje } from '../components/ui/EstadoConsulta.jsx';
import { useAutenticacion } from '../hooks/useAutenticacion.js';
import { describirError } from '../servicios/clienteApi.js';
import {
  normalizarRut,
  validarConfirmacionContrasena,
  validarContrasena,
  validarCorreo,
  validarNombre,
  validarRutObligatorio,
  validarTelefono,
} from '../utils/validadores.js';
import { AVISO_RESERVA, esDestinoDeReserva } from '../utils/reserva.js';
import '../estilos/acceso.css';

const ESTADO_INICIAL = {
  nombreCompleto: '', correo: '', contrasena: '', confirmacion: '', rut: '', telefono: '', fechaNacimiento: '',
};

function validarFormulario(valores) {
  return {
    nombreCompleto: validarNombre(valores.nombreCompleto),
    correo: validarCorreo(valores.correo),
    contrasena: validarContrasena(valores.contrasena),
    confirmacion: validarConfirmacionContrasena(valores.contrasena, valores.confirmacion),
    rut: validarRutObligatorio(valores.rut),
    telefono: validarTelefono(valores.telefono),
  };
}

export default function Registro() {
  const { registrarPaciente, autenticado } = useAutenticacion();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const destinoReserva = esDestinoDeReserva(ubicacion.state?.desde) ? ubicacion.state.desde : null;
  const [valores, setValores] = useState(ESTADO_INICIAL);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mostrarBienvenida, setMostrarBienvenida] = useState(false);

  if (autenticado && !enviando && !mostrarBienvenida) {
    return <Navigate to={destinoReserva ?? '/mis-citas'} replace />;
  }

  const manejarCambio = (evento) => setValores({ ...valores, [evento.target.name]: evento.target.value });

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    const nuevosErrores = validarFormulario(valores);
    setErrores(nuevosErrores);
    if (Object.values(nuevosErrores).some(Boolean)) {
      return;
    }
    setEnviando(true);
    setErrorGeneral('');
    try {
      await registrarPaciente({
        nombreCompleto: valores.nombreCompleto.trim(),
        correo: valores.correo.trim(),
        contrasena: valores.contrasena,
        rut: normalizarRut(valores.rut),
        telefono: valores.telefono.replace(/\D/g, '') || null,
        fechaNacimiento: valores.fechaNacimiento || null,
      });
      setMostrarBienvenida(true);
    } catch (error) {
      setErrorGeneral(describirError(error));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="acceso-pagina">
      {mostrarBienvenida && (
        <ModalBienvenidaRegistro
          alSolicitarCita={() => navegar(destinoReserva ?? '/mis-citas/nueva', { replace: true })}
          alExplorarCuenta={() => navegar('/mis-citas', { replace: true })} />
      )}
      <div className="acceso-tarjeta acceso-tarjeta-registro">
        <div className="acceso-contenido">
          <header className="acceso-cabecera">
            <h1>Crear cuenta de paciente</h1>
            <p>Usa datos ficticios en el entorno de demostración. Los campos con * son obligatorios.</p>
          </header>
          {destinoReserva && <Mensaje tipo="exito">{AVISO_RESERVA}</Mensaje>}
          <Mensaje>{errorGeneral}</Mensaje>
          <form onSubmit={manejarEnvio} noValidate className="acceso-formulario-doble">
            <fieldset className="acceso-grupo">
              <legend>Datos personales</legend>
              <CampoTexto etiqueta="Nombre completo" id="nombreCompleto" obligatorio autoComplete="name"
                value={valores.nombreCompleto} onChange={manejarCambio} error={errores.nombreCompleto} />
              <CampoTexto etiqueta="RUT" id="rut" obligatorio autoComplete="off" placeholder="12345678-5"
                ayuda="Puedes escribirlo con o sin puntos y guion."
                value={valores.rut} onChange={manejarCambio} error={errores.rut} />
              <CampoTexto etiqueta="Fecha de nacimiento" id="fechaNacimiento" type="date" autoComplete="bday"
                ayuda="Opcional." value={valores.fechaNacimiento} onChange={manejarCambio} />
              <CampoTexto etiqueta="Teléfono celular" id="telefono" type="tel" autoComplete="tel" placeholder="9 1234 5678"
                ayuda="Opcional." value={valores.telefono} onChange={manejarCambio} error={errores.telefono} />
            </fieldset>
            <fieldset className="acceso-grupo">
              <legend>Datos de acceso</legend>
              <CampoTexto etiqueta="Correo electrónico" id="correo" type="email" obligatorio autoComplete="email"
                value={valores.correo} onChange={manejarCambio} error={errores.correo} />
              <CampoContrasena etiqueta="Contraseña" id="contrasena" obligatorio autoComplete="new-password"
                ayuda="Mínimo 8 caracteres con letras y números." value={valores.contrasena}
                onChange={manejarCambio} error={errores.contrasena} />
              <CampoContrasena etiqueta="Confirmar contraseña" id="confirmacion" obligatorio autoComplete="new-password"
                nombreAccesible="confirmación de contraseña"
                value={valores.confirmacion} onChange={manejarCambio} error={errores.confirmacion} />
            </fieldset>
            <div className="acceso-acciones">
              <Boton type="submit" className="acceso-boton" cargando={enviando}>
                {enviando ? 'Creando cuenta…' : 'Registrarme'}
              </Boton>
              <p className="acceso-alternativa">
                ¿Ya tienes cuenta? <Link to="/iniciar-sesion" state={ubicacion.state}>Inicia sesión</Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
