package flow.resolute.browser;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.util.HashMap;
import java.util.Map;

/* A casca do ResoluteFlow no Android.
   Cada site abre numa WebView de verdade — não numa moldura — então página
   alguma é recusada por proibir iframe. As páginas internas (resoluteflow://)
   continuam abrindo pelo site. */
public class MainActivity extends Activity {

    private static final String SITE = "https://resoluteflow.base44.app";

    private static final int SHELL = Color.parseColor("#05070D");
    private static final int BAR = Color.parseColor("#0B1220");
    private static final int FIELD = Color.parseColor("#0E1626");
    private static final int LINE = Color.parseColor("#1E293B");
    private static final int INK = Color.parseColor("#E8EEF7");
    private static final int DIM = Color.parseColor("#5B7791");
    private static final int KEY = Color.parseColor("#8FB6D6");
    private static final int ACCENT = Color.parseColor("#38BDF8");

    private final Map<String, String> pages = new HashMap<>();

    private WebView web;
    private EditText address;
    private TextView back;
    private TextView forward;
    private TextView reload;
    private TextView status;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(SHELL);
        getWindow().setNavigationBarColor(SHELL);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);

        fillPages();
        setContentView(buildUi());
        setUpWeb();

        if (savedInstanceState == null) {
            web.loadUrl(SITE + "/");
        } else {
            web.restoreState(savedInstanceState);
        }
    }

    /* ── endereços internos ─────────────────────────────────────────── */

    private void fillPages() {
        pages.put("", "/");
        pages.put("nova-aba", "/");
        pages.put("inicio", "/");
        pages.put("diretorio", "/diretorio");
        pages.put("ferramentas", "/ferramentas");
        pages.put("historico", "/historico");
        pages.put("favoritos", "/favoritos");
        pages.put("configuracoes", "/configuracoes");
        pages.put("perfil", "/perfil");
        pages.put("id", "/id");
        pages.put("atalhos", "/atalhos");
        pages.put("editor", "/editor");
        pages.put("admin", "/admin");
        pages.put("owner", "/owner");
        pages.put("sobre", "/sobre");
        pages.put("email", "/apps/email");
        pages.put("loja", "/apps/loja");
        pages.put("web-store", "/apps/loja");
        pages.put("extensoes", "/apps/extensoes");
        pages.put("drive", "/apps/drive");
        pages.put("documentos", "/apps/documentos");
        pages.put("planilhas", "/apps/planilhas");
        pages.put("apresentacoes", "/apps/apresentacoes");
        pages.put("agenda", "/apps/agenda");
        pages.put("notas", "/apps/notas");
        pages.put("tarefas", "/apps/tarefas");
        pages.put("contatos", "/apps/contatos");
        pages.put("fotos", "/apps/fotos");
        pages.put("musica", "/apps/musica");
    }

    private String resolve(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.isEmpty()) return SITE + "/";

        String lower = value.toLowerCase();

        if (lower.startsWith("resoluteflow://") || lower.startsWith("rf://")) {
            String slug = lower.replaceFirst("^(resoluteflow|rf)://", "").replaceAll("/+$", "");
            String path = pages.get(slug);
            return path == null ? search(value) : SITE + path;
        }

        if (lower.startsWith("http://") || lower.startsWith("https://")) return value;

        boolean looksHost = !value.contains(" ")
                && value.matches("^[^\\s/]+\\.[a-zA-Z]{2,}([/:?#].*)?$");
        if (looksHost) return "https://" + value;

        return search(value);
    }

    private String search(String query) {
        return SITE + "/?q=" + Uri.encode(query);
    }

    /* ── a moldura ──────────────────────────────────────────────────── */

    private View buildUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(SHELL);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(BAR);
        bar.setPadding(dp(6), dp(8), dp(8), dp(8));

        back = key("‹", 21);
        forward = key("›", 21);
        reload = key("⟳", 16);

        address = new EditText(this);
        address.setSingleLine(true);
        address.setTextColor(INK);
        address.setHintTextColor(DIM);
        address.setHint("Pesquisar ou digitar um endereço");
        address.setTextSize(13);
        address.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        address.setImeOptions(EditorInfo.IME_ACTION_GO);
        address.setPadding(dp(14), 0, dp(14), 0);
        address.setBackground(field());
        LinearLayout.LayoutParams fieldParams = new LinearLayout.LayoutParams(0, dp(38), 1f);
        fieldParams.setMargins(dp(3), 0, dp(3), 0);

        TextView go = key("→", 16);
        go.setTextColor(ACCENT);

        bar.addView(back, new LinearLayout.LayoutParams(dp(32), dp(38)));
        bar.addView(forward, new LinearLayout.LayoutParams(dp(32), dp(38)));
        bar.addView(address, fieldParams);
        bar.addView(go, new LinearLayout.LayoutParams(dp(36), dp(38)));

        web = new WebView(this);

        status = new TextView(this);
        status.setTextColor(DIM);
        status.setTextSize(10);
        status.setGravity(Gravity.CENTER_VERTICAL);
        status.setPadding(dp(12), 0, dp(12), 0);
        status.setBackgroundColor(SHELL);
        status.setTypeface(Typeface.MONOSPACE);
        status.setText("resoluteflow · pronto");

        root.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(status, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(20)));

        back.setOnClickListener(v -> {
            if (web.canGoBack()) web.goBack();
        });
        forward.setOnClickListener(v -> {
            if (web.canGoForward()) web.goForward();
        });
        reload.setOnClickListener(v -> web.reload());
        go.setOnClickListener(v -> open(address.getText().toString()));
        address.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_GO) {
                open(address.getText().toString());
                return true;
            }
            return false;
        });

        return root;
    }

    private TextView key(String glyph, int size) {
        TextView view = new TextView(this);
        view.setText(glyph);
        view.setTextColor(KEY);
        view.setTextSize(size);
        view.setGravity(Gravity.CENTER);
        view.setClickable(true);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(Color.parseColor("#101A2B"));
        shape.setCornerRadius(dp(9));
        view.setBackground(shape);
        return view;
    }

    private GradientDrawable field() {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(FIELD);
        shape.setCornerRadius(dp(19));
        shape.setStroke(1, LINE);
        return shape;
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    /* ── o motor: uma WebView, nenhuma moldura ──────────────────────── */

    @SuppressLint("SetJavaScriptEnabled")
    private void setUpWeb() {
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setUserAgentString(settings.getUserAgentString() + " ResoluteFlow/Android");

        CookieManager.getInstance().setAcceptCookie(true);
        web.setBackgroundColor(SHELL);

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int progress) {
                if (progress < 100) status.setText("carregando · " + progress + "%");
            }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap icon) {
                if (!address.hasFocus()) address.setText(url);
                syncNav();
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (!address.hasFocus()) address.setText(url);
                syncNav();
                showStatus(url);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl().toString());
            }
        });

        web.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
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

    private boolean handleUrl(String url) {
        String lower = url.toLowerCase();

        if (lower.startsWith("http://") || lower.startsWith("https://")) return false;

        if (lower.startsWith("resoluteflow://") || lower.startsWith("rf://")) {
            web.loadUrl(resolve(url));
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

    private void open(String raw) {
        String url = resolve(raw);
        address.clearFocus();
        InputMethodManager keyboard = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (keyboard != null) keyboard.hideSoftInputFromWindow(address.getWindowToken(), 0);
        web.loadUrl(url);
    }

    private void syncNav() {
        back.setAlpha(web.canGoBack() ? 1f : 0.32f);
        forward.setAlpha(web.canGoForward() ? 1f : 0.32f);
    }

    private void showStatus(String url) {
        String host = "";
        boolean secure = true;
        try {
            Uri parsed = Uri.parse(url);
            host = parsed.getHost() == null ? "" : parsed.getHost().replaceFirst("^www\\.", "");
            secure = "https".equalsIgnoreCase(parsed.getScheme());
        } catch (Exception ignored) {
            /* endereço estranho: a barra mostra o que deu */
        }

        if (host.isEmpty()) {
            status.setText("resoluteflow · pronto");
            return;
        }

        status.setText(host + (secure ? " · seguro" : " · sem cadeado"));
    }

    /* ── ciclo de vida ──────────────────────────────────────────────── */

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
        }
        super.onDestroy();
    }
}