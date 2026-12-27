import { crearPasarela } from '../../despliegue/cloudflare/pasarela.js';

export const onRequest = crearPasarela('autenticacion');
