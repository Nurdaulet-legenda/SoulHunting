package legenda.nurdaulet.soulhunting;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Окно игры. Файлы игры лежат внутри приложения (assets), в сеть оно не ходит. */
public final class MainActivity extends Activity {
    // Тот же адрес, что и в версии для Windows. Домен .invalid в интернете существовать не может.
    private static final String ORIGIN = "https://game.soul-hunting.invalid/";
    private WebView view;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        view = new WebView(this);
        view.setBackgroundColor(0xff07060b);
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.setHapticFeedbackEnabled(false);
        view.setOnLongClickListener(v -> true); // без выделения текста и лупы при удержании кнопки
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true); // сохранение игры
        settings.setMediaPlaybackRequiresUserGesture(false); // музыка в меню с первой секунды
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100); // крупный шрифт в настройках телефона не ломает подписи
        view.setWebViewClient(new Client());
        setContentView(view);
        view.loadUrl(ORIGIN + "web-prototype/index.html");
    }

    private final class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest request) {
            String url = request.getUrl().toString();
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-store");
            if (url.startsWith(ORIGIN)) {
                String path = request.getUrl().getPath().substring(1);
                try {
                    return new WebResourceResponse(mime(path), path.endsWith(".png") || path.endsWith(".mp4") ? null : "utf-8",
                            200, "OK", headers, getAssets().open(path));
                } catch (IOException missing) {
                    // ниже ответ 404
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers,
                    new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest request) {
            return !request.getUrl().toString().startsWith(ORIGIN);
        }

        @Override
        public boolean onRenderProcessGone(WebView web, android.webkit.RenderProcessGoneDetail detail) {
            // Телефон забрал память у страницы: открываем игру заново, сохранение на месте
            recreate();
            return true;
        }
    }

    private static String mime(String path) {
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".mp4")) return "video/mp4";
        return "text/html";
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars == null) return;
            bars.hide(WindowInsets.Type.systemBars());
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        } else {
            view.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    // Свёрнутая игра ставит себя на паузу (visibilitychange в touch.js) и не тратит батарею
    @Override
    protected void onPause() {
        view.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        view.onResume();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        view.evaluateJavascript("typeof backButton==='function'&&backButton()", answer -> {
            if (!"true".equals(answer)) finish();
        });
    }

    @Override
    protected void onDestroy() {
        ((android.view.ViewGroup) view.getParent()).removeView(view);
        view.destroy();
        super.onDestroy();
    }
}
