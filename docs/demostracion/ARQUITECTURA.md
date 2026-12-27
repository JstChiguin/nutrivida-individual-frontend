# NutriVida · Modalidad de demostración: arquitectura

Versión 3.1.0 · Actualizado el 27-12-2026 · by Chiguin

## Dos modalidades, una sola interfaz

| | Completa | Demostración |
|---|---|---|
| Compilación | `npm run build` → `dist/` | `npm run build:demo` → `dist-demo/` |
| Interfaz | React | La misma |
| Operaciones | API REST de tres microservicios Java/Spring Boot | Adaptador local `src/demo/` en el navegador |
| Datos | PostgreSQL | Ficticios, solo en la memoria de la pestaña |
| Autenticación | JWT y BCrypt | Selección de rol, sin credenciales |
| Red | Llamadas a las API configuradas | Ninguna (`connect-src 'none'`) |

```mermaid
flowchart LR
  subgraph Completa
    A[Interfaz React] --> B[servicios/transporte.js] --> C[API REST Spring Boot] --> D[(PostgreSQL)]
  end
  subgraph Demostración
    E[Interfaz React] --> F[demo/transporteDemo.js] --> G[demo/servidor.js] --> H[(Memoria de la pestaña)]
  end
```

## Cómo se separan

Toda petición pasa por `src/servicios/transporte.js`. Solo en `vite build --mode demo`, `vite.config.js` sustituye ese módulo y cuatro componentes (aviso de entorno, acceso, mapa y video) por sus versiones de `src/demo/`. La compilación completa no importa nada de `src/demo/`, por lo que no puede caer en el adaptador sin que se note. `tests/demoSeparacion.spec.js` lo comprueba y `scripts/verificar-demo.js` detiene la compilación de demostración si el resultado menciona una API o un proveedor externo.

## Flujo de datos de una operación

```mermaid
sequenceDiagram
  participant V as Vista
  participant C as clienteApi
  participant T as transporteDemo
  participant S as servidor de demostración
  V->>C: agendaApi.solicitarCita(datos)
  C->>T: enviar(url, opciones)
  T->>S: método, ruta, parámetros, cuerpo, rol
  S->>S: permisos, validación, reglas de agenda
  S-->>T: estado y copia de los datos
  T-->>C: Response
  C-->>V: datos o ErrorApi
```

## Qué es real y qué es simulado

Simulado: autenticación, autorización, persistencia, pagos, comprobantes, envío del formulario de contacto, recordatorios, auditoría y reportes (calculados sobre las operaciones de la sesión). El mapa es un esquema estático y el video es un enlace externo.

Las restricciones de rol y propiedad de la demostración ilustran el comportamiento del sistema, pero **no son un control de seguridad**: todo el código se ejecuta en el equipo del visitante. La seguridad del sistema completo reside en el backend.

## Límites conocidos

- Recargar la página o abrir otra pestaña restaura los datos iniciales.
- No hay registro de cuentas ni cambio de contraseña.
- El adaptador reproduce los contratos que usa la interfaz; no es el backend y no sustituye sus pruebas.
- El mapa no permite calcular rutas y no se solicita la ubicación.
