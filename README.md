# Kylapse

Synapse PACS del Hospital San Juan de Dios desde el celular: búsqueda por RUT, informes y visor con presets de ventana, series y 1 o 2 cuadros.

Instalación: abre https://kylapse.github.io/kylapse/ en el celular y sigue los pasos.

- `sm.js`: programa que carga el marcador (versión minificada de `sm.src.js`).
- `loader.js`: código del marcador.
- Publicar un cambio: sube `VERSION` al comienzo de `sm.src.js` y genera `sm.js` con `npx terser sm.src.js -c -m -o sm.js`. El marcador pide `sm.js` siempre con la misma dirección (el navegador lo guarda y GitHub Pages lo revalida cada 10 minutos); la app guarda `sm.js` con su versión y baja la nueva en segundo plano para la próxima vez que se abra.
- Abrir un estudio por número de acceso: en la app, `kylapse://estudio?acceso=N`; con el marcador, la URL de Synapse con `#kylapse-acceso=N` y luego el marcador. En el buscador, `#N`.
- No guarda ni envía datos de pacientes: corre dentro de la sesión de Synapse de cada usuario.
- Examen anterior al abrir uno nuevo: desde Chrome 155 el navegador no ejecuta el evento `unload`, con el que Synapse cierra el examen que deja (el parche de TIMED lo reactiva en los PC con una política del registro). Kylapse corre esos handlers en `pagehide` (`unloadBridge` en `sm.src.js`); la app además pide `unload` con la cabecera `Permissions-Policy` y pone el puente antes que Synapse. Lo de la app llega solo con el APK nuevo (hay que instalarlo encima); mientras, si el WebView bloquea `unload`, el buscador de la app vieja avisa que lo bajen. Si igual se abre otro examen, el visor lo avisa y ofrece abrir el elegido. Cinco toques en «Eje» muestran el estado (`unload: …` y `estudio: …`).
- Al abrir el visor (1 imagen, serie venosa en TC, selector de series cerrado) Kylapse no supone cómo parte el selector: con `unload` funcionando, Synapse puede recordar al salir que quedó cerrado. Lo abre si hace falta para elegir la serie, lo cierra al final revisando que quede cerrado y lo vuelve a cerrar si Synapse lo reabre en los primeros 30 s. El panel de tiempos muestra `inicio: …` (los pasos) y `al salir de …` (claves que Synapse guardó o borró y rutas que llamó al salir de la página anterior, sin valores).
- Pruebas: `python pruebas/arranque.py` (Playwright) abre el visor de Kylapse sobre un visor de Synapse simulado con el selector partiendo abierto, cerrado, con miniaturas tardías o reabierto por Synapse, y con el estado recordado al salir. `python pruebas/mejoras.py` revisa el cierre de avisos (y que no recorra todos los botones a cada rato), que con ROI o Regla el borde derecho mida en vez de pasar cortes, y la precarga con el tope de memoria y más de 250 pedidos.
