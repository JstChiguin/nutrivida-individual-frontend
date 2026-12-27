import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AvisoEntorno from './AvisoEntorno.jsx';
import AvisoRecordatorios from '../citas/AvisoRecordatorios.jsx';
import Encabezado from '../paginas/Encabezado.jsx';
import PiePagina from '../paginas/PiePagina.jsx';
import ErrorDePagina from '../ui/ErrorDePagina.jsx';
import FirmaPrograma from '../ui/FirmaPrograma.jsx';
import LimiteDeErrores from '../ui/LimiteDeErrores.jsx';

export default function MarcoAplicacion() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Encabezado />
      <AvisoEntorno />
      <AvisoRecordatorios />
      <main className="flex-1">
        <LimiteDeErrores reiniciarCon={pathname} fallback={<ErrorDePagina />}>
          <Suspense fallback={<div role="status" aria-busy="true" className="nv-carga-pagina"><span className="nv-spinner" aria-hidden="true" />Cargando página…</div>}>
            <Outlet />
          </Suspense>
        </LimiteDeErrores>
      </main>
      <PiePagina />
      <FirmaPrograma />
    </div>
  );
}
