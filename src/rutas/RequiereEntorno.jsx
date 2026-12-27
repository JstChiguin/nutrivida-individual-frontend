import { Outlet } from 'react-router-dom';
import { ENTORNO_DEMOSTRATIVO } from '../configuracion/entorno.js';
import { usePreparacionEntorno } from '../hooks/usePreparacionEntorno.js';
import PantallaPreparacion from '../components/ui/PantallaPreparacion.jsx';

function EntornoDemostrativo() {
  const { estados, fase, segundos, reintentar } = usePreparacionEntorno(true);
  if (fase === 'listo') {
    return <Outlet />;
  }
  return <PantallaPreparacion estados={estados} fase={fase} segundos={segundos} alReintentar={reintentar} />;
}

export default function RequiereEntorno() {
  return ENTORNO_DEMOSTRATIVO ? <EntornoDemostrativo /> : <Outlet />;
}
