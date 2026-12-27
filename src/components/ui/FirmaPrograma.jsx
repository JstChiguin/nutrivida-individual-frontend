import { FIRMA_PROGRAMA, VERSION_PROGRAMA } from '../../configuracion/programa.js';
import '../../estilos/firmaPrograma.css';

export default function FirmaPrograma() {
  return (
    <aside className="firma-programa" data-firma-programa aria-label="Autoría">
      <span className="firma-programa-autor">{FIRMA_PROGRAMA}</span>
      <span className="firma-programa-version">v{VERSION_PROGRAMA}</span>
    </aside>
  );
}
