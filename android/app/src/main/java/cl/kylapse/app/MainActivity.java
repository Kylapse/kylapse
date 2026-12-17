package cl.kylapse.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.net.http.SslError;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;
import android.webkit.CookieManager;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceError;
import android.webkit.WebResourceResponse;
import android.widget.FrameLayout;
import android.widget.Button;
import android.widget.LinearLayout;
import android.content.SharedPreferences;
import android.widget.TextView;
import android.widget.Toast;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Collections;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Kylapse: abre Synapse (HSJD) dentro de la app y carga el programa Kylapse
 * (https://kylapse.github.io/kylapse/sm.js) en la lista de trabajo y en el visor.
 * La app no envía datos a ningún otro lugar: el inicio de sesión y las imágenes van directo a Synapse.
 * Si el usuario inicia sesión, su usuario y contraseña quedan guardados solo en este teléfono, cifrados con el
 * almacén de llaves de Android, para rellenar el formulario la próxima vez.
 * sm.js (solo código, nunca datos de pacientes) se guarda en el almacenamiento interno de la app con su versión:
 * se abre con lo guardado y la versión nueva se descarga en segundo plano para la próxima vez que se abra la app.
 * Enlace para abrir un estudio: kylapse://estudio?acceso=N (N: solo letras y dígitos, hasta 32). El número de
 * acceso queda solo en memoria hasta que Kylapse lo busca; no se guarda.
 */
public class MainActivity extends Activity {
    private static final String[][] HOSPITALS = {
        {"Hospital San Juan de Dios", "sjdpacs.synapsetimed.cl"},
        {"Servicio de Salud Metropolitano Norte", "smnpacs5.synapsetimed.cl"},
    };
    private volatile String host = "";

    private String start() { return "https://" + host + "/WorkflowUI/"; }
    private static boolean isSynapse(String h) { return h != null && h.endsWith(".synapsetimed.cl"); }
    /** La pantalla de inicio de sesión de Synapse se ve muy chica en el teléfono: se acerca a su tarjeta central. */
    private static final String ZOOM_LOGIN =
        "(function(){var m=document.querySelector('meta[name=viewport]');if(!m){m=document.createElement('meta');m.name='viewport';document.head.appendChild(m)}" +
        "m.content='width=560';})();";
    private static final String SM_URL = "https://kylapse.github.io/kylapse/sm.js";
    private static final int SM_MAX = 2 * 1024 * 1024;
    private static final Pattern SM_VER = Pattern.compile("__KYL_VER\\s*=\\s*[\"']([A-Za-z0-9._-]{1,40})[\"']");
    private static final Pattern ACC = Pattern.compile("^[A-Za-z0-9]{1,32}$");
    private static final String LOADER_HEAD =
        "(function(){window.__KYL_APP=1;if(window.__SM||window.__SMV||window.__KYL_LOADING)return;window.__KYL_LOADING=1;";
    /** Sin copia guardada: el navegador pide sm.js con dirección fija y lo guarda en su caché (GitHub Pages: 10 min y ETag). */
    private static final String LOADER_NET = LOADER_HEAD +
        "var s=document.createElement('script');s.src='" + SM_URL + "';" +
        "s.onerror=function(){window.__KYL_LOADING=0};" +
        "(document.body||document.documentElement).appendChild(s)})();";
    /** sm.js guardado en el teléfono (se lee una vez al abrir la app; lo descargado en segundo plano se usa la próxima vez). */
    private volatile String smCode = null;
    /** Número de acceso de un enlace kylapse://estudio, solo en memoria, hasta que Kylapse lo busca. */
    private volatile String pendingAcc = null;

    /** En la pantalla de inicio de sesión: rellena con lo guardado y guarda lo que el usuario escribe al entrar. */
    private static final String CRED_JS =
        "(function(){if(window.__KYL_CRED||!window.KylCred)return;window.__KYL_CRED=1;" +
        "var u=document.querySelector('#username,input[name=username]'),p=document.querySelector('input[type=password]');if(!u||!p)return;" +
        "var setv=function(el,v){var d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');d.set.call(el,v);" +
        "el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};" +
        "try{var c=JSON.parse(KylCred.get()||'null');if(c&&c.u&&!u.value&&!p.value){setv(u,c.u);setv(p,c.p||'')}}catch(e){}" +
        "var save=function(){try{if(u.value&&p.value)KylCred.save(u.value,p.value)}catch(e){}};" +
        "document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('#login-btn,button[type=submit],input[type=submit]'))save()},true);" +
        "document.addEventListener('keydown',function(e){if(e.key==='Enter')save()},true);" +
        "document.addEventListener('submit',save,true);})();";
    private volatile String pageHost = "";
    /**
     * Copia minificada de unloadBridge() de sm.src.js (npx terser con -c -m --keep-fnames). Va al inicio de cada página
     * de Synapse, antes que sus scripts: si este WebView bloquea el evento unload (Chrome ya lo hace desde la versión 155),
     * corre en pagehide los handlers con los que Synapse cierra el examen que deja. Si unload funciona, no hace nada.
     */
    private static final String UNLOAD_BRIDGE =
        "(function unloadBridge(){const e=window,t=document;if(e.__KYL_UL)return e.__KYL_UL;const n={on:!1,temprano:\"l" +
        "oading\"==t.readyState,jq:0,attr:0,ran:0,hecho:!1,err:\"\"};e.__KYL_UL=n;try{const e=t.permissionsPolicy||t.fe" +
        "aturePolicy;n.on=!(!e||\"function\"!=typeof e.allowsFeature||e.allowsFeature(\"unload\"))}catch(e){}if(n.info=" +
        "()=>{if(!n.on)return[\"unload: el navegador lo ejecuta (no hace falta el puente)\"];let e=[];try{e=n.firmas()}" +
        "catch(e){}return[\"unload: bloqueado por el navegador · puente \"+(n.temprano?\"puesto mientras la página carg" +
        "aba\":\"puesto después de cargar (recupera jQuery y los posteriores)\")+\" · \"+e.length+\" handler(s) de Syna" +
        "pse\"+(n.err?\" · error: \"+n.err:\"\"),...e.slice(0,5).map(e=>\"  · \"+e)]},!n.on)return n;const r=new Set,a=" +
        "EventTarget.prototype,o=a.addEventListener,l=a.removeEventListener,esU=(t,n)=>t===e&&\"unload\"==String(n).toL" +
        "owerCase();a.addEventListener=function(e,t){return t&&esU(this,e)&&r.add(t),o.apply(this,arguments)},a.removeE" +
        "ventListener=function(e,t){return t&&esU(this,e)&&r.delete(t),l.apply(this,arguments)};let c=null;try{const t=" +
        "Object.getOwnPropertyDescriptor(e,\"onunload\");t&&t.configurable&&t.set&&Object.defineProperty(e,\"onunload\"" +
        ",{configurable:!0,enumerable:t.enumerable,get:()=>c,set(n){c=\"function\"==typeof n?n:null;try{t.set.call(e,n)" +
        "}catch(e){}}})}catch(e){}const jqH=()=>{try{const t=e.jQuery,n=t&&t._data&&t._data(e),a=n&&n.events&&n.events." +
        "unload;return!a||!a.length||n.handle&&r.has(n.handle)?null:a}catch(e){return null}},firma=e=>{let t=\"\";try{c" +
        "onst n=\"function\"==typeof e?e:e&&e.handleEvent;t=(n&&n.name?n.name+\": \":\"\")+Function.prototype.toString." +
        "call(n).replace(/\\s+/g,\" \").slice(0,70)}catch(e){}return t.replace(/\\d{3,}/g,\"#\")};n.firmas=()=>{const t" +
        "=[];let n=null;try{n=e.jQuery&&e.jQuery._data&&e.jQuery._data(e)}catch(e){}r.forEach(e=>{n&&e===n.handle?(n.ev" +
        "ents&&n.events.unload||[]).forEach(e=>t.push(\"jQuery \"+firma(e.handler))):t.push(firma(e))});const a=jqH();r" +
        "eturn a&&a.forEach(e=>t.push(\"jQuery \"+firma(e.handler))),c&&t.push(\"onunload \"+firma(c)),t};const run=()=" +
        ">{if(n.hecho)return;n.hecho=!0;const t=new Event(\"unload\"),call=r=>{try{\"function\"==typeof r?r.call(e,t):r" +
        ".handleEvent(t),n.ran++}catch(e){n.err=String(e&&e.message||e).slice(0,80)}};[...r].forEach(call);let a=!1;con" +
        "st o=jqH();if(o){n.jq=o.length;try{e.jQuery(e).triggerHandler(\"unload\"),a=!0}catch(e){n.err=String(e&&e.mess" +
        "age||e).slice(0,80)}}!a&&c&&(n.attr=1,call(c))};return n.run=run,o.call(e,\"pagehide\",run),o.call(e,\"pagesho" +
        "w\",e=>{e.persisted&&n.hecho&&location.reload()}),n})();";

    private WebView web;
    private SharedPreferences prefs;
    private LinearLayout chooser;
    private TextView status;
    private boolean failed = false;
    private final ArrayDeque<String> console = new ArrayDeque<>();
    private final Runnable check = this::checkBlank;
    private String authInfo = "";
    private String mobileUA, desktopUA;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable slow = () -> {
        if (status.getVisibility() == View.VISIBLE && !failed)
            status.setText("Synapse está tardando en responder…\n\nSi no carga, revisa que tengas conexión a la red desde donde normalmente abres Synapse (WiFi del hospital o VPN).");
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.parseColor("#0D1A19"));
        getWindow().setNavigationBarColor(Color.parseColor("#0D1A19"));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#122221"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#122221"));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        status = new TextView(this);
        status.setTextColor(Color.parseColor("#E6EEEC"));
        status.setTextSize(17);
        status.setGravity(Gravity.CENTER);
        status.setPadding(60, 60, 60, 60);
        status.setBackgroundColor(Color.parseColor("#122221"));
        status.setText("KYLAPSE\n\nAbriendo Synapse…");
        status.setOnClickListener(v -> { if (failed) retry(); });
        root.addView(status, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        // Para iniciar sesión la app se presenta como Chrome de teléfono (igual que el Chrome que sí funciona);
        // ya dentro de Synapse cambia a modo escritorio para el visor.
        String defUA = s.getUserAgentString();
        mobileUA = chromeMobileUserAgent(defUA);
        desktopUA = desktopUserAgent(defUA);
        s.setUserAgentString(mobileUA);
        currentUA = mobileUA;
        try {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.REQUESTED_WITH_HEADER_ALLOW_LIST))
                WebSettingsCompat.setRequestedWithHeaderOriginAllowList(s, Collections.emptySet());
        } catch (Throwable ignored) { }

        web.addJavascriptInterface(new CredBridge(), "KylCred");
        web.addJavascriptInterface(new AppBridge(), "KylApp");
        try {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT))
                WebViewCompat.addDocumentStartJavaScript(web, UNLOAD_BRIDGE, Collections.singleton("https://*.synapsetimed.cl"));
        } catch (Throwable ignored) { }

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR || m.messageLevel() == ConsoleMessage.MessageLevel.WARNING) {
                    String src = m.sourceId() == null ? "" : m.sourceId().replaceAll("^https?://[^/]+", "").replaceAll("\\?.*$", "");
                    String line = m.message() + "  [" + src + ":" + m.lineNumber() + "]";
                    if (line.length() > 160) line = line.substring(0, 160) + "…";
                    console.addLast(line);
                    while (console.size() > 6) console.removeFirst();
                }
                return false;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("kylapse".equals(u.getScheme())) {
                    if ("estudio".equals(u.getHost())) openDeepLink(new Intent(Intent.ACTION_VIEW, u));
                    else showChooser();
                    return true;
                }
                noteAuth(u);
                String h = u.getHost();
                if (isSynapse(h)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return fetchWithoutAppHeader(req);
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                if (url != null) { Uri pu = Uri.parse(url); pageHost = pu.getHost() == null ? "" : pu.getHost(); noteAuth(pu); }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (!failed) status.setVisibility(View.GONE);
                switchToDesktopIfInside(url);
                inject(url);
                handler.removeCallbacks(check);
                handler.postDelayed(check, 5000);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame())
                    fail("No se pudo conectar con Synapse.\n\n" + err.getDescription() + " (" + err.getErrorCode() + ")\n\n"
                        + "Synapse solo abre desde ciertas redes. Prueba conectado al WiFi del hospital o con la VPN, o revisa que abra en Chrome.");
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest req, WebResourceResponse resp) {
                if (req.isForMainFrame() && resp.getStatusCode() >= 500) {
                    serverError = true;
                    String path = req.getUrl() == null ? "" : String.valueOf(req.getUrl().getPath());
                    fail("Synapse respondió con un error (" + resp.getStatusCode() + ") en " + path + ".\n\n"
                        + "Suele pasar cuando la sesión quedó vencida. Al reintentar se cierra la sesión y vuelves a entrar con tu usuario guardado.");
                }
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler h, SslError err) {
                h.cancel();
                fail("No se pudo verificar la conexión segura con Synapse (código " + err.getPrimaryError() + ").\n\n"
                    + "Por seguridad la app no continúa. Avísale a quien te compartió Kylapse.");
            }
        });

        prefs = getSharedPreferences("kylapse", MODE_PRIVATE);
        host = prefs.getString("host", "");
        smCode = readSavedScript();
        new Thread(this::refreshScript, "kylapse-sm").start();
        if (state == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0)
            takeDeepLink(getIntent());
        buildChooser(root);
        if (state != null && !host.isEmpty()) web.restoreState(state);
        else if (host.isEmpty()) showChooser();
        else web.loadUrl(start());
        handler.postDelayed(slow, 15000);
    }

    /** Si la página quedó vacía (pantalla negra), muestra en pantalla qué pasó para poder diagnosticarlo. */
    private void checkBlank() {
        if (failed) return;
        web.evaluateJavascript("(function(){var b=document.body;var f=document.forms[0],fa='';try{fa=f?new URL(f.action,location.href).pathname:''}catch(e){};var hid=Array.prototype.map.call(document.querySelectorAll('input'),function(i){return i.name+(/^(error|error_description|error_uri)$/.test(i.name)?'='+i.value:'')}).join(',');return [location.pathname,document.title,b?b.innerText.trim().length:-1,b?b.innerHTML.length:-1,document.querySelectorAll('iframe').length,innerWidth+'x'+innerHeight,(/^\\s*Error/m.test(b?b.innerText:'')&&!document.querySelector('input[type=password]'))?'ERRPAGE:'+(b.innerText.replace(/\\s+/g,' ').slice(0,160)):'','form:'+fa,'campos:'+hid].join(' | ')})()", r -> {
            if (r == null) return;
            String v = r.replace("\"", "");
            String[] p = v.split(" \\| ");
            int n = -1;
            try { n = Integer.parseInt(p[2].trim()); } catch (Exception ignored) { }
            boolean viewer = v.toLowerCase().contains("/imageviewer/");
            boolean ssoError = v.toLowerCase().contains("/synapsesignon/") && v.contains("ERRPAGE");
            if ((n >= 0 && n < 5 && !viewer) || ssoError) {
                StringBuilder sb = new StringBuilder("Synapse no dejó entrar.\n\nDatos para Alberto:\n").append(v).append("\n");
                for (String c : console) sb.append("\n• ").append(c);
                if (console.isEmpty()) sb.append("\n(sin errores en consola)");
                if (!authInfo.isEmpty()) sb.append("\n\nSolicitud:\n").append(authInfo);
                sb.append("\n\nIdioma: ").append(java.util.Locale.getDefault().toLanguageTag()).append("\nNavegador: ").append(web.getSettings().getUserAgentString());
                fail(sb.toString());
            }
        });
    }

    private volatile String currentUA = "";

    /**
     * Android agrega a cada página la cabecera "X-Requested-With: cl.kylapse.app". Al verla, Synapse arma
     * mal el inicio de sesión (sin nonce) y falla. Aquí la app pide ella misma las páginas principales de
     * Synapse, con las mismas cookies y cabeceras pero sin esa marca. Si algo falla, deja que WebView siga normal.
     */
    private WebResourceResponse fetchWithoutAppHeader(WebResourceRequest req) {
        try {
            if (!req.isForMainFrame() || !"GET".equalsIgnoreCase(req.getMethod())) return null;
            Uri u = req.getUrl();
            if (!isSynapse(u.getHost())) return null;
            String path = u.getPath() == null ? "" : u.getPath().toLowerCase();
            if (!(path.startsWith("/workflowui") || path.startsWith("/imageviewer"))) return null;

            String url = u.toString();
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(20000);
            c.setReadTimeout(30000);
            for (Map.Entry<String, String> h : req.getRequestHeaders().entrySet()) {
                String k = h.getKey();
                if (k == null || k.equalsIgnoreCase("X-Requested-With") || k.equalsIgnoreCase("Accept-Encoding")
                        || k.equalsIgnoreCase("Cookie") || k.equalsIgnoreCase("User-Agent")) continue;
                c.setRequestProperty(k, h.getValue());
            }
            c.setRequestProperty("User-Agent", currentUA);
            CookieManager cm = CookieManager.getInstance();
            String ck = cm.getCookie(url);
            if (ck != null && !ck.isEmpty()) c.setRequestProperty("Cookie", ck);

            int code = c.getResponseCode();
            Map<String, List<String>> hf = c.getHeaderFields();
            for (Map.Entry<String, List<String>> e : hf.entrySet()) {
                if (e.getKey() != null && e.getKey().equalsIgnoreCase("Set-Cookie"))
                    for (String v : e.getValue()) cm.setCookie(url, v);
            }
            cm.flush();

            Map<String, String> noCache = new HashMap<>();
            noCache.put("Cache-Control", "no-store");
            if (code >= 300 && code < 400) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) return null;
                String abs = new URL(new URL(url), loc).toString();
                noteAuth(Uri.parse(abs));
                String html = "<!DOCTYPE html><html><head><meta name=\"viewport\" content=\"width=device-width\"></head>"
                    + "<body style=\"background:#122221\"><script>location.replace(" + jsString(abs) + ");</script></body></html>";
                return new WebResourceResponse("text/html", "utf-8", 200, "OK", noCache,
                    new ByteArrayInputStream(html.getBytes("UTF-8")));
            }

            String ct = c.getContentType();
            String mime = "text/html", charset = "utf-8";
            if (ct != null) {
                String[] parts = ct.split(";");
                mime = parts[0].trim();
                for (String p : parts) {
                    p = p.trim();
                    if (p.toLowerCase().startsWith("charset=")) charset = p.substring(8).replace("\"", "").trim();
                }
            }
            Map<String, String> rh = new HashMap<>();
            for (Map.Entry<String, List<String>> e : hf.entrySet()) {
                String k = e.getKey();
                if (k == null || e.getValue().isEmpty()) continue;
                String kl = k.toLowerCase();
                if (kl.equals("set-cookie") || kl.equals("content-length") || kl.equals("content-encoding")
                        || kl.equals("transfer-encoding") || kl.equals("connection")) continue;
                rh.put(k, e.getValue().get(0));
            }
            allowUnload(rh);
            InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
            if (is == null) is = new ByteArrayInputStream(new byte[0]);
            String reason = c.getResponseMessage();
            if (reason == null || reason.trim().isEmpty()) reason = "OK";
            return new WebResourceResponse(mime, charset, code, reason, rh, is);
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Pide que la página pueda usar el evento unload (lo mismo que hacía el parche de TIMED en los PC, pero solo para
     * Synapse): Synapse cierra ahí el examen que deja y, sin eso, el visor siguiente puede abrir el anterior. Si Synapse
     * ya manda Permissions-Policy, se agrega al final; si ya dice algo de unload, se respeta.
     */
    private static void allowUnload(Map<String, String> headers) {
        String key = "Permissions-Policy";
        for (String k : headers.keySet()) if (k.equalsIgnoreCase(key)) { key = k; break; }
        String v = headers.get(key);
        if (v == null || v.trim().isEmpty()) headers.put(key, "unload=(self)");
        else if (!v.toLowerCase().contains("unload")) headers.put(key, v + ", unload=(self)");
    }

    private static String jsString(String v) {
        StringBuilder sb = new StringBuilder("\"");
        for (char ch : v.toCharArray()) {
            if (ch == '"' || ch == '\\') sb.append('\\').append(ch);
            else if (ch < 0x20 || ch == '<' || ch == '>') sb.append(String.format("\\u%04x", (int) ch));
            else sb.append(ch);
        }
        return sb.append('"').toString();
    }

    /** Guarda los parámetros de la solicitud de inicio de sesión (sin claves ni tokens) para el diagnóstico. */
    private void noteAuth(Uri u) {
        String p = u.getPath();
        if (p == null || !p.toLowerCase().contains("/connect/authorize")) return;
        StringBuilder sb = new StringBuilder();
        for (String k : u.getQueryParameterNames()) {
            String v = u.getQueryParameter(k);
            if (v == null) v = "";
            boolean show = k.matches("client_id|response_type|response_mode|scope|redirect_uri|prompt|ui_locales|acr_values|max_age|display");
            sb.append(k).append(show ? "=" + v : "(" + v.length() + ")").append("  ");
        }
        authInfo = (authInfo.isEmpty() ? "" : authInfo + "\n→ ") + sb.toString().trim() + "  [largo URL " + u.toString().length() + "]";
        if (authInfo.length() > 3000) authInfo = authInfo.substring(authInfo.length() - 3000);
    }

    /**
     * Sin sesión iniciada, Synapse puede pedir un ingreso "silencioso" (prompt=none) que dentro de la app
     * termina en error en vez de mostrar la pantalla de usuario y contraseña. Aquí se quita esa opción para
     * que Synapse muestre siempre su pantalla de inicio de sesión. Devuelve null si no hay nada que cambiar.
     */
    private Uri fixAuth(Uri u) {
        String p = u.getPath();
        if (p == null || !p.toLowerCase().contains("/connect/authorize")) return null;
        String rt = u.getQueryParameter("response_type");
        if (rt == null || !rt.contains("id_token") || u.getQueryParameter("nonce") != null) return null;
        // Se agrega el nonce al final del texto original, sin reconstruir el resto de la solicitud.
        String raw = u.toString();
        String nonce = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        authInfo += "\n(app: agregó nonce)";
        return Uri.parse(raw + (raw.contains("?") ? "&" : "?") + "nonce=" + nonce);
    }

    /** Pantalla para elegir el hospital (se recuerda; se puede cambiar desde el botón Hospital de Kylapse). */
    private void buildChooser(FrameLayout root) {
        chooser = new LinearLayout(this);
        chooser.setOrientation(LinearLayout.VERTICAL);
        chooser.setGravity(Gravity.CENTER);
        chooser.setPadding(70, 70, 70, 70);
        chooser.setBackgroundColor(Color.parseColor("#122221"));
        chooser.setClickable(true);
        TextView t = new TextView(this);
        t.setText("KYLAPSE\n\nElige tu Synapse");
        t.setTextColor(Color.parseColor("#E6EEEC"));
        t.setTextSize(20);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, 0, 0, 50);
        chooser.addView(t);
        for (String[] h : HOSPITALS) {
            Button b = new Button(this);
            b.setText(h[0]);
            b.setAllCaps(false);
            b.setTextSize(17);
            b.setTextColor(Color.WHITE);
            b.setBackgroundColor(Color.parseColor("#38946D"));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
            lp.setMargins(0, 18, 0, 18);
            b.setPadding(30, 40, 30, 40);
            final String target = h[1];
            b.setOnClickListener(v -> chooseHospital(target));
            chooser.addView(b, lp);
        }
        Button forget = new Button(this);
        forget.setText("Olvidar usuario y contraseña guardados");
        forget.setAllCaps(false);
        forget.setTextSize(14);
        forget.setTextColor(Color.parseColor("#9AB0AB"));
        forget.setBackgroundColor(Color.TRANSPARENT);
        forget.setOnClickListener(v -> {
            SharedPreferences.Editor e = prefs.edit();
            for (String k : prefs.getAll().keySet()) if (k.startsWith("cred_")) e.remove(k);
            e.apply();
            forget.setText("Listo: ya no hay contraseñas guardadas");
        });
        LinearLayout.LayoutParams flp = new LinearLayout.LayoutParams(-1, -2);
        flp.setMargins(0, 50, 0, 0);
        chooser.addView(forget, flp);
        chooser.setVisibility(View.GONE);
        root.addView(chooser, new FrameLayout.LayoutParams(-1, -1));
    }

    private void showChooser() {
        chooser.setVisibility(View.VISIBLE);
        status.setVisibility(View.GONE);
    }

    private void chooseHospital(String h) {
        host = h;
        prefs.edit().putString("host", h).apply();
        chooser.setVisibility(View.GONE);
        status.setVisibility(View.VISIBLE);
        retry();
    }

    private void fail(String msg) {
        failed = true;
        status.setTextSize(13);
        status.setGravity(Gravity.TOP | Gravity.START);
        status.setMovementMethod(new android.text.method.ScrollingMovementMethod());
        status.setText(msg + "\n\nToca la pantalla para reintentar.");
        status.setVisibility(View.VISIBLE);
    }

    private boolean serverError = false;

    private void retry() {
        failed = false;
        if (serverError) {
            serverError = false;
            CookieManager.getInstance().removeAllCookies(null);
            CookieManager.getInstance().flush();
            web.clearCache(false);
        }
        status.setTextSize(17);
        status.setGravity(Gravity.CENTER);
        status.setText("KYLAPSE\n\nAbriendo Synapse…");
        web.loadUrl(start());
        handler.removeCallbacks(slow);
        handler.postDelayed(slow, 15000);
    }

    private void inject(String url) {
        if (url == null) return;
        Uri u = Uri.parse(url);
        String path = u.getPath() == null ? "" : u.getPath().toLowerCase();
        if (!isSynapse(u.getHost())) return;
        String p0 = u.getPath() == null ? "" : u.getPath().toLowerCase();
        if (p0.startsWith("/synapsesignon")) { web.evaluateJavascript(ZOOM_LOGIN, null); web.evaluateJavascript(CRED_JS, null); }
        boolean worklist = path.startsWith("/workflowui") && !path.contains("powerjacket");
        boolean viewer = path.startsWith("/imageviewer/");
        if (worklist || viewer) injectScript();
    }

    private void injectScript() {
        String code = smCode;
        if (code == null) { web.evaluateJavascript(LOADER_NET, null); return; }
        web.evaluateJavascript(LOADER_HEAD + "window.__KYL_CACHED=1;\n" + code + "\n})();", null);
        // Si la copia guardada no arrancó (archivo dañado), se descarta y se carga desde la red.
        handler.postDelayed(() -> web.evaluateJavascript(
            "(function(){return window.__KYL_CACHED&&!(window.__SM||window.__SMV)?'roto':'ok'})()", r -> {
                if (r == null || !r.contains("roto")) return;
                smCode = null;
                new File(getFilesDir(), "sm.js").delete();
                prefs.edit().remove("sm_ver").remove("sm_etag").apply();
                web.evaluateJavascript("window.__KYL_CACHED=0;window.__KYL_LOADING=0;", null);
                web.evaluateJavascript(LOADER_NET, null);
            }), 4000);
    }

    /** sm.js guardado, o null si no hay (o no parece sm.js). */
    private String readSavedScript() {
        File f = new File(getFilesDir(), "sm.js");
        if (!f.isFile() || f.length() > SM_MAX) return null;
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] b = readAll(in, SM_MAX);
            String js = b == null ? null : new String(b, "UTF-8");
            return js != null && js.startsWith("(") && SM_VER.matcher(js).find() ? js : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** En segundo plano: pide sm.js (con ETag, así sin cambios responde 304) y guarda la versión nueva para la próxima vez. */
    private void refreshScript() {
        HttpURLConnection c = null;
        try {
            File f = new File(getFilesDir(), "sm.js");
            c = (HttpURLConnection) new URL(SM_URL).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setUseCaches(false);
            String etag = prefs.getString("sm_etag", null);
            if (etag != null && f.isFile()) c.setRequestProperty("If-None-Match", etag);
            if (c.getResponseCode() != 200) return; // 304: lo guardado sigue vigente
            byte[] b = readAll(c.getInputStream(), SM_MAX);
            if (b == null) return;
            String js = new String(b, "UTF-8");
            Matcher m = SM_VER.matcher(js);
            if (!js.startsWith("(") || !m.find()) return;
            File tmp = new File(getFilesDir(), "sm.js.tmp");
            try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(b); out.getFD().sync(); }
            if (!tmp.renameTo(f)) { tmp.delete(); return; }
            prefs.edit().putString("sm_ver", m.group(1)).putString("sm_etag", c.getHeaderField("ETag")).apply();
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static byte[] readAll(InputStream in, int max) throws java.io.IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) {
            o.write(buf, 0, n);
            if (o.size() > max) return null;
        }
        return o.toByteArray();
    }

    /** kylapse://estudio?acceso=N → deja N pendiente (solo en memoria). Devuelve si era un enlace válido. */
    private boolean takeDeepLink(Intent i) {
        if (i == null || !Intent.ACTION_VIEW.equals(i.getAction())) return false;
        Uri u = i.getData();
        if (u == null || !"kylapse".equals(u.getScheme()) || !"estudio".equals(u.getHost())) return false;
        String a = null;
        try { a = u.getQueryParameter("acceso"); } catch (Exception ignored) { }
        a = a == null ? "" : a.trim();
        if (!ACC.matcher(a).matches()) {
            Toast.makeText(this, "Enlace de Kylapse no válido: el número de acceso lleva solo letras y dígitos (hasta 32).", Toast.LENGTH_LONG).show();
            return false;
        }
        pendingAcc = a;
        return true;
    }

    /** Con la app ya abierta: si el buscador está cargado lo busca ahí; si no, vuelve a la lista de trabajo (que lo busca al cargar). */
    private void openDeepLink(Intent i) {
        if (!takeDeepLink(i) || host.isEmpty() || failed) return; // si falta elegir hospital o entrar, se busca al llegar a Synapse
        chooser.setVisibility(View.GONE);
        web.evaluateJavascript("(function(){var p=location.pathname.toLowerCase();if(p.indexOf('/synapsesignon')==0)return 'login';" +
            "if(p.indexOf('/workflowui')==0&&window.__SM&&window.__SM.acc){window.__SM.acc();return 'ok'}return 'otra'})()",
            r -> { if (r == null || r.contains("otra")) web.loadUrl(start()); });
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        openDeepLink(i);
    }

    private void switchToDesktopIfInside(String url) {
        if (url == null) return;
        Uri u = Uri.parse(url);
        String path = u.getPath() == null ? "" : u.getPath().toLowerCase();
        if (isSynapse(u.getHost()) && path.startsWith("/workflowui")) {
            WebSettings s = web.getSettings();
            if (!desktopUA.equals(s.getUserAgentString())) { s.setUserAgentString(desktopUA); currentUA = desktopUA; }
        }
    }

    /** Como Chrome en un teléfono Android, sin las marcas de "app con navegador integrado". */
    private static String chromeMobileUserAgent(String ua) {
        Matcher m = Pattern.compile("Chrome/([0-9]+)").matcher(ua == null ? "" : ua);
        String major = m.find() ? m.group(1) : "120";
        return "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + major + ".0.0.0 Mobile Safari/537.36";
    }

    /** Igual que "Sitio de escritorio" de Chrome: Synapse se ve y funciona como en el computador. */
    private static String desktopUserAgent(String ua) {
        Matcher m = Pattern.compile("Chrome/([0-9.]+)").matcher(ua == null ? "" : ua);
        String ver = m.find() ? m.group(1) : "120.0.0.0";
        return "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + ver + " Safari/537.36";
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    /** Puente para la pantalla de inicio de sesión. Solo responde cuando la página abierta es un Synapse. */
    private class CredBridge {
        @JavascriptInterface
        public String get() {
            String h = pageHost;
            if (!isSynapse(h)) return "";
            String v = prefs.getString("cred_" + h, null);
            if (v == null) return "";
            try { return decrypt(v); } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public void save(String user, String pass) {
            String h = pageHost;
            if (!isSynapse(h) || user == null || pass == null || user.isEmpty() || pass.isEmpty()) return;
            try {
                JSONObject o = new JSONObject();
                o.put("u", user);
                o.put("p", pass);
                prefs.edit().putString("cred_" + h, encrypt(o.toString())).apply();
            } catch (Exception ignored) { }
        }
    }

    /** Puente del enlace kylapse://estudio. Solo responde cuando la página abierta es un Synapse. */
    private class AppBridge {
        @JavascriptInterface
        public String acc() {
            if (!isSynapse(pageHost)) return "";
            String a = pendingAcc;
            return a == null ? "" : a;
        }

        @JavascriptInterface
        public void accDone() {
            if (isSynapse(pageHost)) pendingAcc = null;
        }

        /** Versión de la app. Que exista le dice a Kylapse que esta app ya trae el arreglo del examen anterior. */
        @JavascriptInterface
        public String ver() {
            if (!isSynapse(pageHost)) return "";
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
        }
    }

    private static final String KEY_ALIAS = "kylapse_cred";

    private static SecretKey credKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(KEY_ALIAS)) return ((KeyStore.SecretKeyEntry) ks.getEntry(KEY_ALIAS, null)).getSecretKey();
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .build());
        return kg.generateKey();
    }

    private static String encrypt(String plain) throws Exception {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, credKey());
        byte[] ct = c.doFinal(plain.getBytes("UTF-8"));
        return Base64.encodeToString(c.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(ct, Base64.NO_WRAP);
    }

    private static String decrypt(String stored) throws Exception {
        String[] parts = stored.split(":");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, credKey(), new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
        return new String(c.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), "UTF-8");
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (chooser.getVisibility() == View.VISIBLE && !host.isEmpty()) chooser.setVisibility(View.GONE);
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
