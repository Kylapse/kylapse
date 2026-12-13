// Firma el APK de la app Preinforme con la llave del dueño, fuera de GitHub, con la biblioteca oficial
// de firma de Android (apksig, la misma de apksigner): esquemas v1, v2 y v3, y lo verifica.
//
//   java -cp apksig-<versión>.jar Firmar.java <entrada-sin-firmar.apk> <salida.apk> <llave.p12> <alias>
//
// La clave de la llave se lee de la variable de entorno PREINFORME_CLAVE (nunca de la línea de comandos).
// Necesita Java 11 o más (corre el .java directamente, sin compilar).
import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

public class Firmar {
  public static void main(String[] a) throws Exception {
    if (a.length != 4) { System.err.println("Uso: Firmar <entrada.apk> <salida.apk> <llave.p12> <alias>"); System.exit(2); }
    String clave = System.getenv("PREINFORME_CLAVE");
    if (clave == null || clave.isEmpty()) { System.err.println("Falta PREINFORME_CLAVE"); System.exit(2); }
    KeyStore ks = KeyStore.getInstance("PKCS12");
    try (FileInputStream in = new FileInputStream(a[2])) { ks.load(in, clave.toCharArray()); }
    PrivateKey llave = (PrivateKey) ks.getKey(a[3], clave.toCharArray());
    X509Certificate cert = (X509Certificate) ks.getCertificate(a[3]);
    if (llave == null || cert == null) { System.err.println("No está el alias " + a[3] + " en la llave"); System.exit(2); }
    ApkSigner.SignerConfig sc = new ApkSigner.SignerConfig.Builder("PREINFOR", llave, List.of(cert)).build();
    File salida = new File(a[1]);
    new ApkSigner.Builder(List.of(sc))
        .setInputApk(new File(a[0])).setOutputApk(salida)
        .setV1SigningEnabled(true).setV2SigningEnabled(true).setV3SigningEnabled(true)
        .setMinSdkVersion(24)
        .build().sign();
    ApkVerifier.Result r = new ApkVerifier.Builder(salida).build().verify();
    if (!r.isVerified()) { System.err.println("La verificación falló: " + r.getErrors()); System.exit(1); }
    byte[] d = MessageDigest.getInstance("SHA-256").digest(r.getSignerCertificates().get(0).getEncoded());
    StringBuilder h = new StringBuilder();
    for (byte b : d) h.append(h.length() == 0 ? "" : ":").append(String.format("%02X", b));
    System.out.println("Firmado y verificado (v1 " + r.isVerifiedUsingV1Scheme() + ", v2 " + r.isVerifiedUsingV2Scheme() + ", v3 " + r.isVerifiedUsingV3Scheme() + ")");
    System.out.println("Huella SHA-256: " + h);
  }
}
