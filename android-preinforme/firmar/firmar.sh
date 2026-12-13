#!/usr/bin/env bash
# Baja el último APK sin firmar (release preinforme-sin-firmar), lo firma con la llave del dueño y lo deja en
# descargas/preinforme.apk (lo publica GitHub Pages: https://kylapse.github.io/kylapse/descargas/preinforme.apk).
# Variables: PREINFORME_FIRMA (carpeta con preinforme.jks, SECRETOS-PARA-GITHUB.txt y herramientas/jdk + apksig).
# La clave se lee de SECRETOS-PARA-GITHUB.txt y solo vive en el entorno del proceso de firma.
set -euo pipefail
DIR="${PREINFORME_FIRMA:?Falta PREINFORME_FIRMA: la carpeta de la llave}"
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
JAVA="$(ls -d "$DIR"/herramientas/jdk/*/bin/java* 2>/dev/null | grep -E 'java(\.exe)?$' | head -1)"
APKSIG="$(ls "$DIR"/herramientas/apksig-*.jar | tail -1)"
[ -x "$JAVA" ] || { echo "No está Java 17 en $DIR/herramientas/jdk" >&2; exit 2; }
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
curl -sSfL -o "$TMP/sin-firmar.apk" "https://github.com/Kylapse/kylapse/releases/download/preinforme-sin-firmar/preinforme-sin-firmar.apk"
export PREINFORME_CLAVE="$(sed -n 's/^ANDROID_KEYSTORE_PASSWORD = //p' "$DIR/SECRETOS-PARA-GITHUB.txt" | tr -d '\r')"
mkdir -p "$RAIZ/descargas"
"$JAVA" -cp "$APKSIG" "$RAIZ/android-preinforme/firmar/Firmar.java" "$TMP/sin-firmar.apk" "$RAIZ/descargas/preinforme.apk" "$DIR/preinforme.jks" preinforme
ls -l "$RAIZ/descargas/preinforme.apk"
