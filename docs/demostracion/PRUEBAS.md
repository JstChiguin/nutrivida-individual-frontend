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

Observación: en una ejecución con cobertura falló una vez la prueba de la ruta `/servicios` y no se reprodujo después. Queda registrada como intermitente.

## Sobre lo publicado

| Destino | Resultado |
|---|---|
| Vista previa de Cloudflare Pages | 30 superadas, 1 fallida en Firefox, 2 omitidas |
| Producción `nutrivida-demo.pages.dev` | 31 superadas, 2 omitidas |

La falla en la vista previa fue la barrera de errores capturando un error de visualización en las áreas privadas a 768 px. No se reprodujo en 52 repeticiones posteriores en Firefox y su causa no está confirmada.

No verificado: dispositivos físicos, lectores de pantalla y pruebas del backend (el backend no cambió en esta etapa).
