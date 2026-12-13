package cl.preinforme.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Entrada de la app Preinforme. No dibuja nada propio: abre Preinforme en el Chrome del teléfono (Trusted Web
 * Activity, LauncherActivity de androidbrowserhelper, con la dirección de AndroidManifest.xml) y se cierra.
 *
 * Además consulta en segundo plano preinforme-app.json (GitHub Pages del repo Kylapse): si allí hay una versión
 * mayor que la de este APK, la próxima vez que se abra la app muestra un aviso (una vez al día) con el enlace
 * para bajar el APK nuevo. Si no hay conexión o el archivo no está, no pasa nada: nunca bloquea la entrada.
 */
public class EntradaActivity extends Activity {
    static final String VERSION_URL = "https://kylapse.github.io/kylapse/preinforme-app.json";
    private static final int VERSION_MAX = 16 * 1024;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        final Context app = getApplicationContext();
        new Thread(() -> revisarVersion(app), "preinforme-version").start();

        SharedPreferences p = getSharedPreferences("preinforme", MODE_PRIVATE);
        long nueva = p.getLong("version_nueva", 0);
        String apk = p.getString("apk", "");
        long hoy = System.currentTimeMillis() / 86400000L;
        if (state == null && nueva > miVersion(this) && apk.startsWith("https://") && p.getLong("aviso_dia", -1) != hoy) {
            p.edit().putLong("aviso_dia", hoy).apply();
            new AlertDialog.Builder(this, android.R.style.Theme_Material_Light_Dialog_Alert)
                .setTitle("Hay una app Preinforme nueva")
                .setMessage("Para tener los últimos cambios del visor, descarga e instala el APK nuevo encima del actual "
                    + "(no hace falta desinstalar). La página de Preinforme ya está al día igual.")
                .setPositiveButton("Descargar", (d, w) -> { abrirEnNavegador(apk); finish(); })
                .setNegativeButton("Ahora no", (d, w) -> abrirPreinforme())
                .setOnCancelListener(d -> abrirPreinforme())
                .show();
            return;
        }
        abrirPreinforme();
    }

    private void abrirPreinforme() {
        if (isFinishing()) return;
        // Con FLAG_ACTIVITY_NEW_TASK, LauncherActivity no se relanza a sí misma; queda en la tarea de la app.
        startActivity(new Intent(this, LauncherActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
        overridePendingTransition(0, 0);
    }

    private void abrirEnNavegador(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException ignored) { }
    }

    @SuppressWarnings("deprecation")
    static long miVersion(Context c) {
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) {
            return Long.MAX_VALUE; // sin saber la versión propia, no se avisa nada
        }
    }

    /** Lee { "version": N, "apk": "https://..." } y lo deja guardado para el próximo inicio. */
    static void revisarVersion(Context c) {
        HttpURLConnection con = null;
        try {
            con = (HttpURLConnection) new URL(VERSION_URL).openConnection();
            con.setConnectTimeout(10000);
            con.setReadTimeout(10000);
            con.setUseCaches(false);
            if (con.getResponseCode() != 200) return;
            byte[] b = leer(con.getInputStream());
            if (b == null) return;
            JSONObject o = new JSONObject(new String(b, "UTF-8"));
            long v = o.optLong("version", 0);
            String apk = o.optString("apk", "");
            if (v <= 0 || !apk.startsWith("https://")) return;
            c.getSharedPreferences("preinforme", MODE_PRIVATE).edit()
                .putLong("version_nueva", v).putString("apk", apk).apply();
        } catch (Exception ignored) {
        } finally {
            if (con != null) con.disconnect();
        }
    }

    private static byte[] leer(InputStream in) throws java.io.IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = in.read(buf)) > 0) {
            o.write(buf, 0, n);
            if (o.size() > VERSION_MAX) return null;
        }
        return o.toByteArray();
    }
}
