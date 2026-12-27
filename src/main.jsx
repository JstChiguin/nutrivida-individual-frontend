import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles.css';
import './estilos-integracion.css';
import App from './App.jsx';
import LimiteDeErrores from './components/ui/LimiteDeErrores.jsx';
import { ErrorDeAplicacion } from './components/ui/ErrorDePagina.jsx';
import { ProveedorAutenticacion } from './contexto/ProveedorAutenticacion.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LimiteDeErrores fallback={<ErrorDeAplicacion />}>
      <BrowserRouter>
        <ProveedorAutenticacion>
          <App />
        </ProveedorAutenticacion>
      </BrowserRouter>
    </LimiteDeErrores>
  </StrictMode>,
);
