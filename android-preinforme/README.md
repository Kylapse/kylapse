# App Android «Preinforme»

App para el teléfono que abre la plataforma **Preinforme** (https://preinfor.me) como una app, y que muestra
las imágenes de un estudio del PACS del HSJD **dentro de la app**, con el visor de Kylapse.

- **Preinforme** se abre en el Chrome del teléfono, a pantalla completa y con el ícono propio (una «Trusted Web
  Activity»). Por eso funciona igual que en el navegador: avisos push, subir imágenes al Atlas, descargar PDF,
  iniciar sesión con correo y clave. Comparte la sesión con Chrome: si ya entraste en Chrome, entras directo.
- **«Abrir en Kylapse»** (el botón de Preinforme en el teléfono) abre el estudio en el visor del PACS dentro de
  la app, con Kylapse cargado. Con el botón **atrás** vuelves a Preinforme donde estabas.
- Convive con la app Kylapse si ya la tienes: son apps distintas (paquete `cl.preinforme.app`).

## Instalar en el teléfono

1. En el teléfono abre
   https://kylapse.github.io/kylapse/descargas/preinforme.apk
   y descarga el archivo.
2. Ábrelo. Android pedirá permitir «instalar apps de origen desconocido» para Chrome (o para la app con la que lo
   abriste): actívalo, vuelve atrás y toca **Instalar**.
3. Abre **Preinforme** desde el ícono. La primera vez Android puede pedir permiso para mostrar notificaciones:
   acéptalo si quieres los avisos de Preinforme.
4. Si también tienes la app Kylapse, al tocar «Abrir en Kylapse» Android puede preguntar con qué app abrirlo:
   elige **Preinforme** y **Siempre**.

## Cómo se actualiza sola

- **La página de Preinforme**: la app no guarda copia; carga https://preinfor.me cada vez. Lo que cambies en
  Preinforme aparece en la app sin hacer nada.
- **El visor (Kylapse)**: el programa `sm.js` se baja de su dirección fija
  (https://kylapse.github.io/kylapse/sm.js). La app abre con la copia guardada y baja la nueva en segundo plano:
  un cambio de Kylapse se ve desde la segunda vez que se abre el visor.
- **Un APK nuevo solo hace falta** si cambia el código de la app misma: lo que está en `android-preinforme/` o la
  pantalla del visor (`android/app/src/main/java/cl/kylapse/app/MainActivity.java`), o la dirección de inicio.
  Para avisar a todos:
  1. Sube en 1 el número `version` de `preinforme-app.json` (raíz del repo) en el mismo cambio.
  2. Al subirlo a `main`, GitHub arma el APK nuevo (con ese número) y lo deja en el enlace de descarga de arriba.
  3. Las apps instaladas leen ese archivo al abrir y, si su número es menor, muestran un aviso (una vez al día)
     con el botón «Descargar». El APK nuevo se instala **encima** del anterior, sin desinstalar.

La dirección de inicio está en `android-preinforme/gradle.properties` (`preinformeUrlInicio`, hoy
`https://preinfor.me/?app=android`; el `?app=android` le permite a la web saber que la abrió la app).

## Cómo se publica hoy: firma fuera de GitHub

Mientras el repo no tenga los secretos de la llave, el workflow publica el APK **sin firmar** en la release
`preinforme-sin-firmar`. Se firma en el PC del dueño con `android-preinforme/firmar/firmar.sh` (Java 17 portátil
y la biblioteca oficial `apksig`, guardados junto a la llave en `PREINFORME_FIRMA/herramientas/`): baja ese APK,
lo firma con `preinforme.jks` (v1, v2 y v3), lo verifica y lo deja en `descargas/preinforme.apk`, que GitHub
Pages publica en el enlace fijo de arriba. La llave y su clave nunca salen del PC. Para un APK nuevo: subir
`version` en `preinforme-app.json`, esperar el workflow, correr `firmar.sh` y subir `descargas/preinforme.apk`.

## Compilar (sin instalar nada en el PC)

Lo hace GitHub Actions (`.github/workflows/preinforme.yml`) en cada push que toque la app: el APK queda como
artefacto de esa ejecución (pestaña **Actions**) y, si el push es a `main` o a una etiqueta `preinforme-v…`,
también en la release `preinforme-latest`.

### La llave de firma (se hace UNA vez)

Android solo deja actualizar una app si el APK nuevo viene firmado con **la misma llave**. Si la llave cambia o
se pierde, hay que desinstalar la app en cada teléfono. Por eso la llave se crea una sola vez, se guarda en un
lugar seguro (con respaldo) y **nunca se sube al repo**. El workflow se niega a compilar sin ella.

1. Necesitas `keytool`, que viene con Java. En PowerShell, para encontrarlo:

   ```powershell
   Get-ChildItem "C:\Program Files\Java","C:\Program Files\Eclipse Adoptium","C:\Program Files\Android" -Recurse -Filter keytool.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
   ```

   (Si no aparece, instala «Temurin JDK 17» desde https://adoptium.net.)

2. Crea la llave en una carpeta fuera del repo (cambia la ruta de keytool por la que salió arriba). Te pedirá una
   contraseña (usa una larga y anótala) y unos datos (nombre, organización; puedes poner lo que quieras):

   ```powershell
   cd $HOME\Documents
   & "C:\ruta\a\keytool.exe" -genkeypair -v -storetype PKCS12 -keystore preinforme.jks -alias preinforme -keyalg RSA -keysize 2048 -validity 10000
   ```

3. Copia la llave al portapapeles en base64:

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\Documents\preinforme.jks")) | Set-Clipboard
   ```

4. En GitHub: repo **Kylapse/kylapse → Settings → Secrets and variables → Actions → New repository secret**, crea
   estos cuatro:

   | Nombre | Valor |
   |---|---|
   | `ANDROID_KEYSTORE_BASE64` | lo que quedó en el portapapeles (paso 3) |
   | `ANDROID_KEYSTORE_PASSWORD` | la contraseña del paso 2 |
   | `ANDROID_KEY_ALIAS` | `preinforme` |
   | `ANDROID_KEY_PASSWORD` | la misma contraseña del paso 2 (con PKCS12 es la misma) |

5. En **Actions → App Android Preinforme → Run workflow** arma el primer APK.

## Quitar la barra con la dirección (Digital Asset Links)

Mientras preinfor.me no declare que confía en la app, Chrome muestra arriba una barra con la dirección (todo lo
demás funciona). Para quitarla, y para que los avisos push salgan como notificaciones de la app:

1. Saca la huella SHA-256 de la llave (o cópiala del resumen de cualquier ejecución del workflow, «Huella SHA-256»):

   ```powershell
   & "C:\ruta\a\keytool.exe" -list -v -keystore "$HOME\Documents\preinforme.jks" -alias preinforme
   ```

   Es la línea `SHA256: AA:BB:CC:…` (32 pares separados por «:»).

2. Publica en Preinforme, en `https://preinfor.me/.well-known/assetlinks.json` (tipo `application/json`, sin
   redirecciones), este contenido con tu huella:

   ```json
   [{
     "relation": ["delegate_permission/common.handle_all_urls"],
     "target": {
       "namespace": "android_app",
       "package_name": "cl.preinforme.app",
       "sha256_cert_fingerprints": ["PEGA:AQUI:LA:HUELLA:SHA256"]
     }
   }]
   ```

3. Cierra y abre la app (a veces hay que borrar los datos de la app o reinstalarla para que Chrome lo vuelva a
   revisar).

## Qué funciona y qué no

- Funciona como en Chrome: inicio de sesión, subida de archivos, descargas, avisos push (con el permiso de
  notificaciones), modo sin conexión de la web, botón atrás (vuelve en el historial; al principio cierra la app).
- La app **no puede** cambiar la página ni agregar nada al «User-Agent»: para reconocer la app, la web puede usar
  el `?app=android` de la dirección de inicio (o `document.referrer`, que la primera vez empieza con
  `android-app://cl.preinforme.app`).
- «Ver imágenes» (el enlace web a `sjdpacs.synapsetimed.cl`) se abre en una pestaña de Chrome, no en el visor:
  para el visor con Kylapse se usa «Abrir en Kylapse» (`kylapse://estudio?acceso=N`). No se agregó un enlace
  verificado para `https://sjdpacs.synapsetimed.cl/WorkflowUI/`: la verificación exige un archivo en el servidor
  del hospital (que no controlamos), y sin verificar, en Android 12 o más no se usaría nunca y en Android 11 o
  menos haría preguntar «¿abrir con…?» en cada enlace a Synapse, también desde Chrome.
- Si el teléfono no tiene Chrome (u otro navegador compatible), Preinforme se abre en una pestaña normal del
  navegador.
