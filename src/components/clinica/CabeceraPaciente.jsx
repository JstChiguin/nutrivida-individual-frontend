import { Link, NavLink } from 'react-router-dom';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';
import '../../estilos/cabeceraPaciente.css';

const SECCIONES = [
  ['ficha-clinica', 'Ficha clínica'],
  ['seguimiento', 'Seguimiento'],
  ['planes-alimentarios', 'Plan alimentario'],
];

export default function CabeceraPaciente({ paciente }) {
  const { usuario } = useAutenticacion();
  const esNutricionista = usuario.rol === 'NUTRICIONISTA';
  if (!paciente) {
    return null;
  }
  const base = esNutricionista ? `/pacientes/${paciente.id}` : '';

  return (
    <div className="cabecera-paciente">
      {esNutricionista && <Link className="cabecera-paciente-volver" to="/pacientes">← Volver a mis pacientes</Link>}
      <nav aria-label="Información clínica del paciente">
        <ul className="cabecera-paciente-secciones">
          {SECCIONES.map(([ruta, etiqueta]) => (
            <li key={ruta}>
              <NavLink to={`${base}/${ruta}`}>{etiqueta}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
