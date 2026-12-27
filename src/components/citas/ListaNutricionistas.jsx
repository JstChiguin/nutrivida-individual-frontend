import FotografiaProfesional from '../ui/FotografiaProfesional.jsx';

export function ResumenProfesional({ profesional }) {
  return (
    <span className="profesional-opcion-detalle">
      <span className="profesional-opcion-nombre">{profesional.nombreCompleto}</span>
      {profesional.titulo && <span className="profesional-opcion-titulo">{profesional.titulo}</span>}
      {profesional.especialidades?.length > 0 && (
        <span className="profesional-opcion-especialidades">{profesional.especialidades.join(' · ')}</span>
      )}
      {profesional.biografia && <span className="profesional-opcion-biografia">{profesional.biografia}</span>}
    </span>
  );
}

export default function ListaNutricionistas({ profesionales, elegido, onElegir }) {
  return (
    <fieldset className="profesional-opciones">
      <legend className="visually-hidden">Nutricionista</legend>
      {profesionales.map((profesional) => (
        <label key={profesional.id}
          className={`profesional-opcion${elegido === profesional.id ? ' profesional-opcion-elegida' : ''}`}>
          <input type="radio" name="nutricionista" value={profesional.id} checked={elegido === profesional.id}
            aria-label={profesional.nombreCompleto} onChange={() => onElegir(profesional.id)} />
          <FotografiaProfesional profesional={profesional} decorativa />
          <ResumenProfesional profesional={profesional} />
        </label>
      ))}
    </fieldset>
  );
}
