import { cleanup } from '@testing-library/react';
import { configurarReintentos } from './servicios/clienteApi.js';

configurarReintentos({ retardoMs: 0 });

afterEach(() => {
  cleanup();
});

