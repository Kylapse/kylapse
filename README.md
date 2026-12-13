# Kylapse

Synapse PACS del Hospital San Juan de Dios desde el celular: búsqueda por RUT, informes y visor con presets de ventana, series y 1 o 2 cuadros.

Instalación: abre https://kylapse.github.io/kylapse/ en el celular y sigue los pasos.

- `sm.js`: programa que carga el marcador (versión minificada de `sm.src.js`).
- `loader.js`: código del marcador.
- Publicar un cambio: sube `VERSION` al comienzo de `sm.src.js` y genera `sm.js` con `npx terser sm.src.js -c -m -o sm.js`. El marcador pide `sm.js` siempre con la misma dirección (el navegador lo guarda y GitHub Pages lo revalida cada 10 minutos); la app guarda `sm.js` con su versión y baja la nueva en segundo plano para la próxima vez que se abra.
- Abrir un estudio por número de acceso: en la app, `kylapse://estudio?acceso=N`; con el marcador, la URL de Synapse con `#kylapse-acceso=N` y luego el marcador. En el buscador, `#N`.
- App Android «Preinforme» (abre https://preinfor.me y muestra los estudios del PACS con el visor de Kylapse): ver `android-preinforme/README.md`.
- No guarda ni envía datos de pacientes: corre dentro de la sesión de Synapse de cada usuario.
