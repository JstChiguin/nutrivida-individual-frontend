# NutriVida · Trazabilidad de requisitos de la demostración

Versión 3.1.0 · Actualizado el 27-12-2026 · by Chiguin

| Requisito | Implementación | Verificación |
|---|---|---|
| Acceso por tres roles sin credenciales | `AccesoDemoLocal.jsx` | `e2e/demo.e2e.js` (flujo) |
| Aviso permanente | `AvisoDemostracion.jsx` | navegador, vistas públicas |
| Reserva sin duplicados | `demo/rutas/agenda.js` | `demoServidor.spec.js` |
| Pago aprobado y rechazado, comprobante | `demo/rutas/agenda.js` | unitarias y flujo |
| Cancelación y reprogramación | `demo/rutas/agenda.js` | `demoServidor.spec.js` |
| Fichas, mediciones y planes | `demo/rutas/clinico.js` | `demoServidor.spec.js` |
| Usuarios, prestaciones y reportes | `demo/rutas/` | `demoServidor.spec.js` |
| Roles y propiedad (401, 403, 404) | `demo/consultas.js`, `demo/servidor.js` | `demoServidor.spec.js`, `demoContratos.spec.js` |
| Aislamiento y restauración | memoria por pestaña | unitarias y navegador |
| Sin conexiones a API | alias de Vite y CSP | `demoSeparacion.spec.js`, navegador |
| Diseño a 360, 768 y 1280 px | estilos existentes | navegador |
| Firma y versión | `FirmaPrograma.jsx` | `firmaPrograma.spec.jsx`, `verificar-firma.js`, navegador |
