package cl.preinforme.app;

import android.content.Context;
import android.os.Bundle;

import cl.kylapse.app.MainActivity;

/**
 * El visor del PACS del HSJD dentro de la app Preinforme. Es la pantalla de la app Kylapse tal cual
 * (android/app/src/main/java/cl/kylapse/app/MainActivity.java, que se compila también aquí): WebView con Synapse,
 * sm.js inyectado con su caché y su refresco, inicio de sesión guardado y búsqueda del estudio por N.º de acceso
 * (kylapse://estudio?acceso=N, validado con ^[A-Za-z0-9]{1,32}$). Solo cambian dos cosas:
 *  - siempre abre el Synapse del HSJD (no pregunta el hospital);
 *  - «atrás» cierra el visor y vuelve a Preinforme donde estaba.
 */
public class VisorActivity extends MainActivity {
    /** Mismo host que acepta Preinforme para «Abrir en Kylapse» (HOST_PACS_KYLAPSE). */
    static final String PACS_HOST = "sjdpacs.synapsetimed.cl";

    @Override
    protected void onCreate(Bundle state) {
        // MainActivity lee el hospital elegido de sus preferencias "kylapse", clave "host": se fija antes de abrirla.
        getSharedPreferences("kylapse", Context.MODE_PRIVATE).edit().putString("host", PACS_HOST).apply();
        super.onCreate(state);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        finish();
    }
}
