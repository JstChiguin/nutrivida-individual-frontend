# NutriVida · Seguridad y privacidad de la demostración

Versión 3.1.0 · Actualizado el 27-12-2026 · by Chiguin

- Datos inventados: pacientes «Paciente Demo», correos `@example.test`, RUT y teléfonos de relleno.
- Sin credenciales, JWT real, analítica, geolocalización, fuentes externas, iframes ni teselas de mapa.
- Sin almacenamiento persistente de datos clínicos. La sesión ficticia usa `sessionStorage`; los datos viven en memoria.
- `demo/_headers`: CSP con `connect-src 'none'`, `frame-ancestors 'none'`, HSTS, `nosniff`, `Referrer-Policy: no-referrer` y `Permissions-Policy` restrictiva.
- Las pruebas de navegador fallan ante cualquier petición a otro origen, a `/api/`, de tipo fetch, XHR o WebSocket, o con método distinto de GET.

Alcance: estas medidas reducen riesgos conocidos. No constituyen una auditoría ni una certificación.
