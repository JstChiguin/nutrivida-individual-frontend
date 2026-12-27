import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';
import { useConfirmacion } from '../../hooks/useConfirmacion.jsx';
import { Boton } from '../../components/ui/Boton.jsx';
import './demostracion.css';

const NOMBRES_ROL = { PACIENTE: 'paciente', NUTRICIONISTA: 'nutricionista', ADMINISTRADOR: 'administrador' };

const PASOS = [
  'Entra como paciente, reserva una cita y simula su pago.',
  'Cambia a nutricionista para confirmar la cita y registrar mediciones.',
  'Cambia a administrador para revisar usuarios, pagos, reportes y auditoría.',
  'Usa «Reiniciar demostración» para volver a los datos iniciales.',
];

export default function AvisoDemostracion() {
  const { autenticado, usuario, cerrarSesion } = useAutenticacion();
  const navegar = useNavigate();
  const [guiaVisible, setGuiaVisible] = useState(false);
  const [pedirConfirmacion, dialogo] = useConfirmacion();

  const cambiarRol = async () => {
    await navegar('/');
    await cerrarSesion();
    await navegar('/iniciar-sesion');
  };

  const reiniciar = () => pedirConfirmacion({
    titulo: 'Reiniciar demostración',
    descripcion: 'Se descartarán los cambios que hiciste en esta sesión y volverán los datos ficticios iniciales.',
    textoConfirmar: 'Reiniciar',
    alConfirmar: async () => {
      await cerrarSesion();
      window.location.assign('/');
    },
  });

  return (
    <section className="aviso-demostracion" aria-label="Demostración">
      <div className="aviso-demostracion-contenido">
        <p className="aviso-demostracion-texto">
          <strong>Entorno de demostración. Todos los datos y operaciones son ficticios. No ingrese información personal ni clínica real.</strong>
          {' '}Los cambios no se guardan en un servidor: se pierden al recargar la página.
          {autenticado && ` Estás como ${NOMBRES_ROL[usuario.rol]}.`}
        </p>
        <div className="aviso-demostracion-acciones">
          <Boton variante="contorno" onClick={cambiarRol}>{autenticado ? 'Cambiar de rol' : 'Elegir rol'}</Boton>
          <Boton variante="contorno" aria-expanded={guiaVisible} aria-controls="guia-demostracion" onClick={() => setGuiaVisible(!guiaVisible)}>
            {guiaVisible ? 'Ocultar guía' : 'Guía'}
          </Boton>
          <Boton variante="contorno" onClick={reiniciar}>Reiniciar demostración</Boton>
        </div>
      </div>
      {guiaVisible && (
        <ol id="guia-demostracion" className="aviso-demostracion-guia">
          {PASOS.map((paso) => <li key={paso}>{paso}</li>)}
        </ol>
      )}
      {dialogo}
    </section>
  );
}
