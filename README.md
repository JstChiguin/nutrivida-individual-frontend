# NutriVida · Frontend (desarrollo individual)

**Versión 3.1.0** · by Chiguin · Actualizado el 27-12-2026

Aplicación React para **Clínica NutriVida**, una clínica ficticia de atención nutricional, con perfiles de visitante, paciente, nutricionista y administrador.

**Demostración:** https://nutrivida.chiguin.com · **Backend:** [nutrivida-individual-backend](https://github.com/JstChiguin/nutrivida-individual-backend)

La demostración funciona íntegramente en el navegador, con datos ficticios y un adaptador local que reproduce los contratos de la API. No usa servidor ni base de datos. El sistema completo usa Java, Spring Boot y PostgreSQL.

![Paciente en la demostración](docs/capturas/demostracion/paciente.png)

## Origen y autoría

NutriVida nació como un **proyecto académico colaborativo**. El código de esa etapa es de autoría compartida por el equipo original y su historial está en [JstChiguin/NutriVida_Grupal](https://github.com/JstChiguin/NutriVida_Grupal). Este repositorio contiene la **continuación individual** y parte de un historial nuevo, que no atribuye el código originalmente compartido a una sola persona.

Aportes de la continuación individual: rediseño y accesibilidad de la interfaz, sesión y control de acceso, flujo de reserva y pago simulado, pruebas automatizadas, adaptación a PostgreSQL, modalidad de demostración e integración continua.

No se incluye licencia de distribución: todos los derechos permanecen reservados y el código compartido conserva a sus autores. Procedencia de imágenes: [docs/PROCEDENCIA_DE_RECURSOS.md](docs/PROCEDENCIA_DE_RECURSOS.md).

## Reconocimientos

- **Proyecto académico grupal** (asignatura Desarrollo Fullstack II, Duoc UC): trabajo colaborativo de Arlette, Victoria y Chiguin.
- **Orientación académica:** el profesor de la asignatura.
- **Continuación individual:** desarrollada por Chiguin a partir de ese proyecto. Los aportes de esta etapa no atribuyen a una sola persona el código compartido.

## Funcionalidades

| Perfil | Qué puede hacer |
|---|---|
| Visitante | Servicios, profesionales, blog, contacto y ubicación |
| Paciente | Reservar, reprogramar y cancelar citas, pago simulado y comprobante, ficha, mediciones y plan |
| Nutricionista | Agenda, pacientes asignados, evoluciones, mediciones y planes |
| Administrador | Usuarios, profesionales, servicios, pagos, contactos, auditoría y reportes |

## Tecnologías

React 19, React Router 7, Bootstrap 5, Leaflet, Vite, Vitest, Testing Library, Playwright, ESLint, Nginx, Docker, GitHub Actions y Cloudflare Pages (demostración).

## Ejecutar

Requiere Node.js 24.

```bash
npm ci
npm run dev:demo
```

Sistema completo, con el backend en ejecución:

```bash
cp .env.example .env.local
npm run dev
```

## Pruebas

```bash
npm run lint
npm run test:cobertura
npm run build
npm run build:demo
npx playwright install
npm run e2e
```

## Documentación de la demostración

- [Arquitectura de ambas modalidades](docs/demostracion/ARQUITECTURA.md)
- [Manual por rol](docs/demostracion/MANUAL.md)
- [Ejecución, publicación y reversión](docs/demostracion/OPERACION.md)
- [Seguridad y privacidad](docs/demostracion/SEGURIDAD.md)
- [Trazabilidad](docs/demostracion/TRAZABILIDAD.md)
- [Pruebas y resultados](docs/demostracion/PRUEBAS.md)

## Alcance

Proyecto de portafolio con datos ficticios. No está auditado, certificado ni preparado para datos de pacientes reales. Los pagos son simulados.
