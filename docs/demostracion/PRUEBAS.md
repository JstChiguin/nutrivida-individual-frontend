# NutriVida · Resultados de pruebas

Versión 3.1.0 · Ejecutadas en local el 27-12-2026 (Windows 11, Node 24) · by Chiguin

| Comprobación | Resultado |
|---|---|
| Línea base previa a los cambios | 664 de 664 |
| Unitarias y de integración (Vitest) | 685 de 685 en dos ejecuciones finales |
| Cobertura | sentencias 86,5 %, ramas 80,6 %, funciones 86,2 %, líneas 87,3 % |
| Navegadores (Chromium, Firefox, WebKit) | 31 superadas, 2 omitidas (accesibilidad solo en Chromium) |
| Accesibilidad automática (axe) | sin infracciones graves ni críticas en las vistas analizadas |
| ESLint | sin errores |
| `npm audit` | 0 vulnerabilidades |
| Compilación completa y de demostración | correctas, con verificación de la firma |

## Sobre lo publicado

| Destino | Resultado |
|---|---|
| Vista previa de Cloudflare Pages | 30 superadas, 1 fallida en Firefox, 2 omitidas |
| Producción `nutrivida-demo.pages.dev` | 31 superadas, 2 omitidas |

## Fallas intermitentes

| Falla | Estado | Comprobaciones |
|---|---|---|
| Prueba unitaria de rutas públicas con cobertura (encabezado no encontrado) | Reproducida 1 de 10 veces. Causa probable: la primera carga diferida de la página superaba la espera. Las páginas se cargan antes de la prueba, sin ampliar esperas | 15 de 15 repeticiones y batería completa correctas |
| Barrera de errores en Firefox, áreas privadas a 768 px, sobre la vista previa | **Pendiente, sin corregir.** Observada una vez; causa no confirmada. Hipótesis: una recarga interrumpe la carga diferida de una página | No reproducida en 52 repeticiones sobre la vista previa ni en 75 sobre la compilación local con registro detallado |

## Integración continua

GitHub Actions, 27-12-2026: frontend 685 unitarias y 31 de navegador (5 omitidas: accesibilidad fuera de Chromium y generación de capturas); backend 417 pruebas, 0 omitidas.

No verificado: dispositivos físicos, lectores de pantalla y despliegue del sistema completo.
