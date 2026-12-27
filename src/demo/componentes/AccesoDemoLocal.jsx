import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Boton } from '../../components/ui/Boton.jsx';
import { Mensaje } from '../../components/ui/EstadoConsulta.jsx';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';
import { describirError } from '../../servicios/clienteApi.js';
import './demostracion.css';

const TARJETAS = [
  { rol: 'PACIENTE', etiqueta: 'Entrar como Paciente', ruta: '/mis-citas', descripcion: 'Reservar y reprogramar citas, simular pagos, ver comprobantes, ficha, mediciones y plan alimentario.' },
  { rol: 'NUTRICIONISTA', etiqueta: 'Entrar como Nutricionista', ruta: '/agenda', descripcion: 'Gestionar la agenda, confirmar citas, registrar fichas, mediciones y planes de pacientes ficticios.' },
  { rol: 'ADMINISTRADOR', etiqueta: 'Entrar como Administrador', ruta: '/administracion', descripcion: 'Administrar usuarios, profesionales y prestaciones, revisar pagos, auditoría y reportes.' },
];

export default function AccesoDemoLocal() {
  const { iniciarSesionDemostracion } = useAutenticacion();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [rolEnCurso, setRolEnCurso] = useState(null);
  const [error, setError] = useState('');

  const entrar = async (tarjeta) => {
    setRolEnCurso(tarjeta.rol);
    setError('');
    try {
      await iniciarSesionDemostracion(tarjeta.rol);
      const destino = tarjeta.rol === 'PACIENTE' ? ubicacion.state?.desde : null;
      navegar(destino ?? tarjeta.ruta, { replace: true });
    } catch (fallo) {
      setError(describirError(fallo));
      setRolEnCurso(null);
    }
  };

  return (
    <section className="acceso-demostracion" aria-labelledby="acceso-demostracion-titulo">
      <h2 id="acceso-demostracion-titulo">Elige cómo explorar NutriVida</h2>
      <p>No necesitas registrarte ni entregar datos. Puedes cambiar de rol y los cambios ficticios se conservan.</p>
      <Mensaje>{error}</Mensaje>
      <ul className="tarjetas-demostracion">
        {TARJETAS.map((tarjeta) => (
          <li key={tarjeta.rol} className="tarjeta-demostracion">
            <p id={`descripcion-${tarjeta.rol}`}>{tarjeta.descripcion}</p>
            <Boton className="acceso-boton" aria-describedby={`descripcion-${tarjeta.rol}`} disabled={rolEnCurso !== null}
              cargando={rolEnCurso === tarjeta.rol} onClick={() => entrar(tarjeta)}>
              {tarjeta.etiqueta}
            </Boton>
          </li>
        ))}
      </ul>
    </section>
  );
}
