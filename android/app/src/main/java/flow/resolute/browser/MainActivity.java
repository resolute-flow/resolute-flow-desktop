package flow.resolute.browser;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/* O ResoluteFlow no Android, com a mesma moldura do app de PC.
   A moldura — trilho, abas, barra de endereço, páginas internas — é código
   bruto guardado dentro do APK (assets) e desenhada por uma WebView local. Os
   sites de fora abrem numa segunda WebView, de verdade, na área que a moldura
   mede e informa. Assim nada do app é buscado na web: só os sites. */
public class MainActivity extends Activity {

    private static final String START = "file:///android_asset/index.html";
    private static final int SHELL = Color.parseColor("#05070D");
    private static final String SITE = "https://resoluteflow.base44.app";

    private FrameLayout root;
    private WebView chrome;
    private WebView content;

    /* a conta fala com o banco do site fora da linha da tela */
    private final ExecutorService net = Executors.newSingleThreadExecutor();

    private boolean wanted = false;   /* a aba ativa é um site */
    private boolean overlay = false;  /* menu ou sugestões abertos por cima */
    private boolean chromeReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(SHELL);
        getWindow().setNavigationBarColor(SHELL);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);

        root = new FrameLayout(this);
        root.setBackgroundColor(SHELL);

        chrome = new WebView(this);
        content = new WebView(this);

        setUpChrome();
        setUpContent();

        root.addView(chrome, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        root.addView(content, new FrameLayout.LayoutParams(0, 0));
        content.setVisibility(View.GONE);

        setContentView(root);
        chrome.loadUrl(START);
    }

    /* ── a moldura, guardada no APK ─────────────────────────────────── */

    @SuppressLint("SetJavaScriptEnabled")
    private void setUpChrome() {
        WebSettings settings = chrome.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        chrome.setBackgroundColor(SHELL);
        chrome.setOverScrollMode(View.OVER_SCROLL_NEVER);
        chrome.setVerticalScrollBarEnabled(false);
        chrome.setHorizontalScrollBarEnabled(false);
        chrome.addJavascriptInterface(new Bridge(), "RFAndroid");

        chrome.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                chromeReady = true;
            }
        });
    }

    /* ── os sites, numa WebView de verdade ──────────────────────────── */

    @SuppressLint("SetJavaScriptEnabled")
    private void setUpContent() {
        WebSettings settings = content.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setUserAgentString(settings.getUserAgentString() + " ResoluteFlow/Android");

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(content, true);

        content.setBackgroundColor(SHELL);

        content.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int progress) {
                if (progress >= 100) report(view.getUrl(), view.getTitle(), false);
            }
        });

        content.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap icon) {
                report(url, null, true);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                report(url, view.getTitle(), false);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handle(request.getUrl().toString());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handle(url);
            }
        });

        content.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            try {
                DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                request.setMimeType(mimetype);
                request.addRequestHeader("User-Agent", userAgent);
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setDestinationInExternalPublicDir(
                        Environment.DIRECTORY_DOWNLOADS,
                        URLUtil.guessFileName(url, contentDisposition, mimetype));
                DownloadManager manager = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (manager != null) manager.enqueue(request);
                Toast.makeText(this, "Download iniciado", Toast.LENGTH_SHORT).show();
            } catch (Exception error) {
                Toast.makeText(this, "Não foi possível baixar este arquivo", Toast.LENGTH_SHORT).show();
            }
        });
    }

    /* endereços de outro app (mailto:, intent:, mercado:) saem do navegador */
    private boolean handle(String url) {
        String lower = url == null ? "" : url.toLowerCase();
        if (lower.startsWith("http://") || lower.startsWith("https://")) return false;

        if (lower.startsWith("resoluteflow://") || lower.startsWith("rf://")) {
            chrome.evaluateJavascript("window.rf && window.rf.go(" + JSONObject.quote(url) + ")", null);
            return true;
        }

        try {
            Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
            startActivity(intent);
        } catch (Exception ignored) {
            /* endereço de outro app que não está instalado: nada a fazer */
        }
        return true;
    }

    /* conta à moldura o que a página está mostrando */
    private void report(String url, String title, boolean loading) {
        if (chrome == null) return;
        String script = "window.rfAndroidPage && window.rfAndroidPage("
                + JSONObject.quote(url == null ? "" : url) + ","
                + JSONObject.quote(title == null ? "" : title) + ","
                + content.canGoBack() + ","
                + content.canGoForward() + ","
                + loading + ")";
        chrome.evaluateJavascript(script, null);
    }

    /* ── a área do site, medida pela moldura ────────────────────────── */

    private void place(int top, int left, int width, int height) {
        if (width <= 0 || height <= 0) return;
        FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) content.getLayoutParams();
        params.topMargin = dp(top);
        params.leftMargin = dp(left);
        params.width = dp(width);
        params.height = dp(height);
        content.setLayoutParams(params);
    }

    private int dp(int css) {
        return Math.round(css * getResources().getDisplayMetrics().density);
    }

    private void applyVisibility() {
        if (!wanted) {
            content.setVisibility(View.GONE);
            return;
        }
        content.setVisibility(overlay ? View.INVISIBLE : View.VISIBLE);
    }

    /* ── conta: o login vai daqui direto ao banco do site ───────────── */

    private static class Reply {
        int status = 0;
        JSONObject body = new JSONObject();
    }

    private Reply send(String url, String method, String body, String token) {
        Reply reply = new Reply();
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(url).openConnection();
            connection.setRequestMethod(method);
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(12000);
            connection.setRequestProperty("accept", "application/json");
            if (body != null) {
                connection.setDoOutput(true);
                connection.setRequestProperty("content-type", "application/json");
                OutputStream out = connection.getOutputStream();
                out.write(body.getBytes(StandardCharsets.UTF_8));
                out.close();
            }
            if (token != null && !token.isEmpty()) {
                connection.setRequestProperty("authorization", "Bearer " + token);
            }

            reply.status = connection.getResponseCode();
            InputStream stream = reply.status >= 400 ? connection.getErrorStream() : connection.getInputStream();
            if (stream != null) {
                BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8));
                StringBuilder text = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) text.append(line);
                reader.close();
                if (text.length() > 0) reply.body = new JSONObject(text.toString());
            }
        } catch (Exception error) {
            reply.status = 0;
        } finally {
            if (connection != null) connection.disconnect();
        }
        return reply;
    }

    /* a moldura recebe a resposta em window.RFAndroidAccount */
    private void answer(JSONObject result) {
        if (chrome == null) return;
        final String payload = result.toString();
        chrome.post(() -> {
            if (chrome == null) return;
            chrome.evaluateJavascript(
                    "window.RFAndroidAccount && window.RFAndroidAccount(" + JSONObject.quote(payload) + ")", null);
        });
    }

    /* a resposta de uma chamada às rotas do site, no formato que a moldura lê */
    private JSONObject apiReply(int status, JSONObject body) {
        JSONObject out = new JSONObject();
        try {
            out.put("status", status);
            out.put("body", body == null ? JSONObject.NULL : body);
        } catch (Exception ignored) {
            /* nada a fazer */
        }
        return out;
    }

    private JSONObject failure(String message) {
        JSONObject out = new JSONObject();
        try {
            out.put("ok", false);
            out.put("error", message);
        } catch (Exception ignored) {
            /* nada a fazer */
        }
        return out;
    }

    private JSONObject expired() {
        JSONObject out = failure("A sessão expirou — entre de novo.");
        try {
            out.put("expired", true);
        } catch (Exception ignored) {
            /* nada a fazer */
        }
        return out;
    }

    private String messageFor(Reply reply) {
        String code = reply.body.optString("error", "");
        if (reply.status == 0) return "Sem conexão com o site.";
        if (reply.status == 401 || code.equals("invalid_credentials")) return "E-mail ou senha incorretos.";
        if (code.equals("email_unverified")) return "Confirme seu e-mail no site antes de entrar.";
        if (code.equals("mfa_required")) return "Sua conta pede o segundo fator — entre pelo site uma vez.";
        return "Não foi possível entrar agora.";
    }

    /* ── a ponte que a moldura chama ────────────────────────────────── */

    private class Bridge {

        @JavascriptInterface
        public void go(String url) {
            runOnUiThread(() -> {
                if (url == null || url.isEmpty()) return;
                wanted = true;
                applyVisibility();
                content.loadUrl(url);
            });
        }

        @JavascriptInterface
        public void show() {
            runOnUiThread(() -> {
                wanted = true;
                applyVisibility();
            });
        }

        @JavascriptInterface
        public void hide() {
            runOnUiThread(() -> {
                wanted = false;
                applyVisibility();
            });
        }

        @JavascriptInterface
        public void back() {
            runOnUiThread(() -> {
                if (content.canGoBack()) content.goBack();
            });
        }

        @JavascriptInterface
        public void forward() {
            runOnUiThread(() -> {
                if (content.canGoForward()) content.goForward();
            });
        }

        @JavascriptInterface
        public void reload() {
            runOnUiThread(() -> content.reload());
        }

        @JavascriptInterface
        public void stop() {
            runOnUiThread(() -> content.stopLoading());
        }

        @JavascriptInterface
        public void metrics(int top, int left, int width, int height) {
            runOnUiThread(() -> place(top, left, width, height));
        }

        @JavascriptInterface
        public void overlay(boolean active) {
            runOnUiThread(() -> {
                overlay = active;
                applyVisibility();
            });
        }

        @JavascriptInterface
        public void external(String url) {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                    /* nenhum app para abrir este endereço */
                }
            });
        }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(MainActivity.this::finish);
        }

        /* entrada na conta, direto no banco do site */
        @JavascriptInterface
        public void login(String json) {
            net.execute(() -> {
                JSONObject body;
                try {
                    body = new JSONObject(json);
                } catch (Exception error) {
                    answer(failure("Não foi possível entrar agora."));
                    return;
                }

                Reply reply = send(SITE + "/api/public-routes/entrar", "POST", body.toString(), null);
                if (reply.status == 200) {
                    JSONObject out = new JSONObject();
                    try {
                        out.put("ok", true);
                        out.put("access_token", reply.body.optString("access_token", ""));
                        out.put("account", reply.body.optJSONObject("account"));
                    } catch (Exception ignored) {
                        /* resposta incompleta: a moldura trata como falha */
                    }
                    answer(out);
                    return;
                }

                answer(failure(messageFor(reply)));
            });
        }

        /* o que o app grava no perfil do site: nome e biografia */
        @JavascriptInterface
        public void profile(String json) {
            net.execute(() -> {
                JSONObject body = new JSONObject();
                String token;
                try {
                    JSONObject parsed = new JSONObject(json);
                    token = parsed.optString("access_token", "");
                    body.put("display_name", parsed.optString("display_name", ""));
                    body.put("bio", parsed.optString("bio", ""));
                } catch (Exception error) {
                    answer(failure("Não foi possível salvar agora."));
                    return;
                }

                Reply reply = send(SITE + "/api/public-routes/conta", "POST", body.toString(), token);
                if (reply.status == 200) {
                    JSONObject out = new JSONObject();
                    try {
                        out.put("ok", true);
                        out.put("account", reply.body.optJSONObject("account"));
                    } catch (Exception ignored) {
                        /* resposta incompleta */
                    }
                    answer(out);
                    return;
                }
                if (reply.status == 401) {
                    answer(expired());
                    return;
                }
                answer(failure("Não foi possível salvar agora."));
            });
        }

        /* conferir a sessão guardada neste aparelho */
        @JavascriptInterface
        public void refresh(String token) {
            net.execute(() -> {
                Reply reply = send(SITE + "/api/id/me", "GET", null, token);
                if (reply.status == 200) {
                    JSONObject out = new JSONObject();
                    try {
                        out.put("ok", true);
                        out.put("account", reply.body.optJSONObject("account"));
                    } catch (Exception ignored) {
                        /* resposta incompleta */
                    }
                    answer(out);
                    return;
                }
                if (reply.status == 401) {
                    answer(expired());
                    return;
                }
                answer(failure("Não foi possível atualizar agora."));
            });
        }

        /* uma chamada às rotas do site pedida pela moldura — a busca, o perfil e
           os painéis leem por aqui, sem abrir página nenhuma. Só caminhos /api
           do próprio site passam. */
        @JavascriptInterface
        public void api(String json) {
            net.execute(() -> {
                String path = "";
                String method = "GET";
                String token = "";
                String body = null;

                try {
                    JSONObject parsed = new JSONObject(json);
                    path = parsed.optString("path", "");
                    method = parsed.optString("method", "GET").toUpperCase();
                    token = parsed.optString("token", "");
                    if (parsed.has("body") && !parsed.isNull("body")) {
                        JSONObject object = parsed.optJSONObject("body");
                        body = object != null ? object.toString() : null;
                    }
                } catch (Exception error) {
                    answer(apiReply(0, null));
                    return;
                }

                if (!path.startsWith("/api/") || path.contains(" ")) {
                    answer(apiReply(0, null));
                    return;
                }

                Reply reply = send(SITE + path, method, body, token);
                answer(apiReply(reply.status, reply.body));
            });
        }
    }

    /* ── ciclo de vida ─────────────────────────────────────────────── */

    @Override
    public void onBackPressed() {
        if (chromeReady) {
            chrome.evaluateJavascript("window.rfAndroidBack && window.rfAndroidBack()", null);
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (chrome != null) chrome.onPause();
        if (content != null) content.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (chrome != null) chrome.onResume();
        if (content != null) content.onResume();
    }

    @Override
    protected void onDestroy() {
        net.shutdownNow();
        if (content != null) {
            content.loadUrl("about:blank");
            content.destroy();
        }
        if (chrome != null) {
            chrome.loadUrl("about:blank");
            chrome.destroy();
        }
        super.onDestroy();
    }
}