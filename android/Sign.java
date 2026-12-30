import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.nio.file.Files;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** java -cp apksig.jar Sign.java вход.apk выход.apk ключ.p12 файл-с-паролем */
class Sign {
    public static void main(String[] a) throws Exception {
        char[] password = new String(Files.readAllBytes(new File(a[3]).toPath())).trim().toCharArray();
        KeyStore store = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream(a[2])) { store.load(in, password); }
        PrivateKey key = (PrivateKey) store.getKey("soulhunting", password);
        X509Certificate cert = (X509Certificate) store.getCertificate("soulhunting");
        ApkSigner.SignerConfig signer = new ApkSigner.SignerConfig.Builder("soulhunting", key, List.of(cert)).build();
        new ApkSigner.Builder(List.of(signer)).setInputApk(new File(a[0])).setOutputApk(new File(a[1]))
                .setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true).build().sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[1])).build().verify();
        if (!r.isVerified()) throw new Exception("Подпись не проходит проверку: " + r.getErrors());
        int files = 0;
        try (ZipFile zip = new ZipFile(a[1])) {
            for (ZipEntry e : java.util.Collections.list(zip.entries())) {
                if (e.getName().contains("\\")) throw new Exception("Android не откроет файл " + e.getName());
                if (e.getName().startsWith("assets/")) files++;
            }
            for (String name : new String[]{"classes.dex", "resources.arsc", "assets/web-prototype/index.html",
                    "assets/web-prototype/game.js", "assets/art/scenes/lobby_decorated.png",
                    "assets/art/scenes/hall-garden.png", "assets/art/tiles/tileset.png"})
                if (zip.getEntry(name) == null) throw new Exception("Нет файла " + name);
        }
        System.out.println("game files: " + files);
        System.out.println("signature v2=" + r.isVerifiedUsingV2Scheme() + " v3=" + r.isVerifiedUsingV3Scheme());
    }
}
