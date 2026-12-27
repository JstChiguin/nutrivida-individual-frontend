import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boton } from '../ui/Boton.jsx';
import { Mensaje } from '../ui/EstadoConsulta.jsx';
import DesafioTurnstile from './DesafioTurnstile.jsx';
import { TURNSTILE_CLAVE_SITIO } from '../../configuracion/entorno.js';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';
import { autenticacionApi } from '../../servicios/autenticacionApi.js';
import { describirError } from '../../servicios/clienteApi.js';

const ROLES = [
  { rol: 'PACIENTE', etiqueta: 'Probar como paciente', ruta: '/mis-citas' },
  { rol: 'NUTRICIONISTA', etiqueta: 'Probar como nutricionista', ruta: '/agenda' },
  { rol: 'ADMINISTRADOR', etiqueta: 'Probar como administrador', ruta: '/administracion' },
];

export default function AccesoDemostracion() {
  const { iniciarSesionDemostracion } = useAutenticacion();
  const navegar = useNavigate();
  const [estado, setEstado] = useState(null);
  const [rolEnCurso, setRolEnCurso] = useState(null);
  const [error, setError] = useState('');
  const [tokenVerificacion, setTokenVerificacion] = useState('');
  const [falloDesafio, setFalloDesafio] = useState(false);
  const desafio = useRef(null);
  const exigeVerificacion = TURNSTILE_CLAVE_SITIO !== '';
  const alFallarDesafio = useCallback(() => setFalloDesafio(true), []);

  useEffect(() => {
    let cancelado = false;
    autenticacionApi.estadoDemostracion().then((datos) => {
      if (!cancelado) {
        setEstado(datos);
      }
    }).catch(() => null);
    return () => {
      cancelado = true;
    };
  }, []);

  const entrar = async (opcion) => {
    setRolEnCurso(opcion.rol);
    setError('');
    try {
      await iniciarSesionDemostracion(opcion.rol, exigeVerificacion ? tokenVerificacion : undefined);
      navegar(opcion.ruta, { replace: true });
    } catch (fallo) {
      setError(describirError(fallo));
    } finally {
      desafio.current?.reiniciar();
      setRolEnCurso(null);
    }
  };

  const agotada = estado !== null && estado.disponibles === 0;

  return (
    <section className="acceso-demostracion" aria-labelledby="acceso-demostracion-titulo">
      <h2 id="acceso-demostracion-titulo">Explora NutriVida en un entorno de demostración</h2>
      <p>
        Cada visita recibe su propio entorno temporal con datos ficticios. Dura hasta {estado?.vigenciaMinutos ?? 30} minutos,
        no pide datos personales y puedes cambiar de rol dentro de él.
      </p>
      <Mensaje>{error}</Mensaje>
      {agotada && (
        <Mensaje>La capacidad de la demostración está temporalmente agotada. Intenta de nuevo en unos minutos.</Mensaje>
      )}
      {exigeVerificacion && (
        <DesafioTurnstile ref={desafio} claveSitio={TURNSTILE_CLAVE_SITIO} alCambiar={setTokenVerificacion} alFallar={alFallarDesafio} />
      )}
      {falloDesafio && (
        <Mensaje>No se pudo cargar la verificación de seguridad. Revisa tu conexión o bloqueadores e intenta de nuevo.</Mensaje>
      )}
      <div className="acceso-demostracion-botones">
        {ROLES.map((opcion) => (
          <Boton key={opcion.rol} type="button" className="acceso-boton" disabled={agotada || rolEnCurso !== null || (exigeVerificacion && tokenVerificacion === '')}
            cargando={rolEnCurso === opcion.rol} onClick={() => entrar(opcion)}>
            {rolEnCurso === opcion.rol ? 'Preparando tu entorno…' : opcion.etiqueta}
          </Boton>
        ))}
      </div>
      {estado && !agotada && (
        <p className="acceso-demostracion-cupos" role="status">
          Entornos disponibles ahora: {estado.disponibles} de {estado.capacidad}.
        </p>
      )}
    </section>
  );
}
