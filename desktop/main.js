const { app, BrowserWindow, BrowserView, Menu, shell, dialog, ipcMain, session } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const https = require("node:https");
const { URL } = require("node:url");

/* O app de PC é um navegador de verdade, escrito em código próprio.
   A moldura (trilho, abas, barra de endereço) e todas as páginas internas —
   nova aba, diretório, ferramentas, histórico, favoritos, downloads, conta,
   configurações e sobre — vivem em renderer/: HTML, CSS e JavaScript puros,
   guardados dentro do .exe. Só os sites de fora viram BrowserView: o Chromium
   do Electron desenha cada aba em um processo de página, sem iframe.

   A conta é a do site, mas a entrada acontece aqui: o app manda e-mail e senha
   direto para o banco do ResoluteFlow e recebe a sessão de volta. O token nunca
   sai do processo principal. */

const SITE = process.env.RF_SITE_URL || "https://resoluteflow.base44.app";
const DOMAIN = new URL(SITE).host.replace(/^www\./, "");
const WEB_PARTITION = "persist:rf-web";
const CHROME_PAGE = path.join(__dirname, "renderer", "index.html");
const APP_ICON =
  [path.join(__dirname, "renderer", "icon.png"), path.join(__dirname, "build", "icon.png")].find((file) =>
    fs.existsSync(file)
  ) || undefined;

/* Páginas internas: tudo o que pode ser aberto por resoluteflow://<slug>.
   Nenhuma delas abre a página do site — cada uma é desenhada em código
   próprio, dentro de renderer/pages. */
const INTERNAL = {
  inicio: true,
  busca: true,
  diretorio: true,
  ferramentas: true,
  historico: true,
  favoritos: true,
  downloads: true,
  conta: true,
  configuracoes: true,
  sobre: true,
  perfil: true,
  id: true,
  editor: true,
  atalhos: true,
  admin: true,
  owner: true,
};

const INTERNAL_ALIASES = {
  "nova-aba": "inicio",
  newtab: "inicio",
  home: "inicio",
  inicio: "inicio",
  busca: "busca",
  search: "busca",
  pesquisar: "busca",
  diretorio: "diretorio",
  sites: "diretorio",
  ferramentas: "ferramentas",
  tools: "ferramentas",
  historico: "historico",
  history: "historico",
  favoritos: "favoritos",
  bookmarks: "favoritos",
  downloads: "downloads",
  conta: "conta",
  account: "conta",
  configuracoes: "configuracoes",
  settings: "configuracoes",
  sobre: "sobre",
  about: "sobre",
  perfil: "perfil",
  profile: "perfil",
  id: "id",
  "resolute-id": "id",
  editor: "editor",
  sites: "editor",
  atalhos: "atalhos",
  shortcuts: "atalhos",
  admin: "admin",
  owner: "owner",
};

/* O app não pode morrer calado: qualquer falha fica anotada num arquivo e
   aparece numa janela do Windows, em vez de a janela simplesmente sumir. */
let logFile = "";
function logLine(scope, error) {
  try {
    if (!logFile) logFile = path.join(process.env.APPDATA || app.getPath("userData"), "resoluteflow.log");
    fs.appendFileSync(logFile, `${new Date().toISOString()} ${scope}: ${error?.stack || error}\n`);
  } catch {
    /* sem permissão de escrita: segue sem o registro */
  }
}

logLine("inicio", `electron ${process.versions.electron} • ${process.getSystemVersion?.() || process.platform}`);

function failToOpen(error) {
  logLine("abertura", error);
  dialog.showErrorBox(
    "O ResoluteFlow não conseguiu abrir",
    `${error?.message || error}\n\nDetalhes em: ${logFile || "resoluteflow.log"}`
  );
  app.exit(1);
}

process.on("uncaughtException", failToOpen);

/* sites recusam o agente do Electron; anunciamos o Chromium puro */
const PLATFORM_UA =
  {
    win32: "Windows NT 10.0; Win64; x64",
    darwin: "Macintosh; Intel Mac OS X 10_15_7",
    linux: "X11; Linux x86_64",
  }[process.platform] || "X11; Linux x86_64";
const USER_AGENT = `Mozilla/5.0 (${PLATFORM_UA}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;

app.setName("ResoluteFlow");
app.setAppUserModelId("flow.resolute.browser");

let win = null;
let tabs = [];
let activeId = null;
let chromeTop = 88;
let railWidth = 62;
let seq = 0;
let storePath = "";
let accountPath = "";
let bounds = null;
let attachedView = null;
let attachedId = null;
/* a moldura mede a área reservada ao Chromium e manda o retângulo inteiro:
   assim o site ocupa exatamente o espaço entre a barra de endereço e a barra
   de status, dentro dos cantos arredondados da janela */
let viewRect = null;

let account = null;
const downloads = [];
let dlSeq = 0;

/* ── modelo das abas ────────────────────────────────────────────────────────
   Cada aba guarda uma lista de entradas (página interna ou site) e uma
   posição. Voltar e avançar andam por essa lista; dentro de um site, quem
   manda é o histórico do próprio Chromium. */

function tabById(id) {
  return tabs.find((tab) => tab.id === id) || null;
}

function activeTab() {
  return tabById(activeId) || tabs[0] || null;
}

function entryOf(tab) {
  if (!tab) return null;
  return tab.entries[tab.pos] || null;
}

function viewOf(tab) {
  return tab && tab.view ? tab.view : null;
}

function emit() {
  if (!win || win.isDestroyed()) return;
  const list = tabs.map((tab) => {
    const entry = entryOf(tab) || { kind: "internal", page: "inicio" };
    let canBack = tab.pos > 0;
    let canForward = tab.pos < tab.entries.length - 1;
    if (entry.kind === "web" && tab.view) {
      try {
        canBack = canBack || tab.view.webContents.canGoBack();
        canForward = canForward || tab.view.webContents.canGoForward();
      } catch {
        /* página ainda nascendo */
      }
    }
    return {
      id: tab.id,
      kind: entry.kind,
      page: entry.kind === "internal" ? entry.page : "",
      query: entry.kind === "internal" ? entry.query || "" : "",
      fonte: entry.kind === "internal" ? entry.fonte || "" : "",
      title: entry.kind === "web" ? tab.title || "Carregando…" : "",
      url: entry.kind === "web" ? tab.url || entry.url : "",
      favicon: tab.favicon || "",
      loading: Boolean(tab.loading),
      canBack,
      canForward,
    };
  });

  win.webContents.send("rf:state", {
    tabs: list,
    activeId,
    version: app.getVersion(),
    chrome: process.versions.chrome || "",
    startUrl: SITE,
    account: accountState(),
    downloads: downloads.slice(0, 24),
  });
}

function sendToast(message) {
  if (win && !win.isDestroyed()) win.webContents.send("rf:command", `toast:${message}`);
}

function positionView() {
  if (!win || win.isDestroyed() || !attachedView) return;
  const [width, height] = win.getContentSize();

  if (viewRect) {
    const left = Math.max(0, Math.round(viewRect.left));
    const top = Math.max(0, Math.round(viewRect.top));
    attachedView.setBounds({
      x: left,
      y: top,
      width: Math.max(0, Math.min(Math.round(viewRect.width), width - left)),
      height: Math.max(0, Math.min(Math.round(viewRect.height), height - top)),
    });
    return;
  }

  const left = Math.max(0, Math.round(railWidth));
  const top = Math.max(0, Math.round(chromeTop));
  attachedView.setBounds({
    x: left,
    y: top,
    width: Math.max(0, width - left),
    height: Math.max(0, height - top),
  });
}

function detachView() {
  if (!win || win.isDestroyed() || !attachedView) {
    attachedView = null;
    attachedId = null;
    return;
  }
  try {
    win.removeBrowserView(attachedView);
  } catch {
    /* já fora da janela */
  }
  attachedView = null;
  attachedId = null;
}

function attachView(tab) {
  if (!win || win.isDestroyed()) return;
  if (!tab || !tab.view) {
    detachView();
    return;
  }
  if (attachedId === tab.id && attachedView === tab.view) {
    positionView();
    return;
  }
  detachView();
  win.addBrowserView(tab.view);
  attachedView = tab.view;
  attachedId = tab.id;
  positionView();
}

/* ── endereços ──────────────────────────────────────────────────────────── */

function internalKey(value) {
  const match = /^(?:resoluteflow|rf):\/\/(.*)$/i.exec(String(value || "").trim());
  if (!match) return "";
  const slug = match[1].replace(/\/+$/, "").split(/[/?#]/)[0].toLowerCase();
  return INTERNAL_ALIASES[slug] || "";
}

/* o endereço interno carrega o termo da busca: resoluteflow://busca?q=…&fonte=… */
function internalEntry(value) {
  const page = internalKey(value);
  if (!page) return null;

  const read = (key) => {
    const match = new RegExp(`[?&]${key}=([^&#]*)`, "i").exec(String(value));
    if (!match) return "";
    try {
      return decodeURIComponent(match[1].replace(/\+/g, " "));
    } catch {
      return "";
    }
  };

  return { kind: "internal", page, query: read("q"), fonte: read("fonte") };
}

function resolveInput(raw) {
  const value = String(raw || "").trim();
  if (!value) return null;
  const internal = internalEntry(value);
  if (internal) return internal;
  if (/^https?:\/\//i.test(value)) return { kind: "web", url: value };
  if (/^localhost(:\d+)?(\/|$)/i.test(value) || /^127\.0\.0\.1(:\d+)?(\/|$)/i.test(value)) {
    return { kind: "web", url: `http://${value}` };
  }
  const looksLikeHost = !/\s/.test(value) && /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(value);
  if (looksLikeHost) return { kind: "web", url: `https://${value}` };
  /* o que não é endereço é pesquisa: abre a busca do próprio navegador */
  return { kind: "internal", page: "busca", query: value, fonte: "" };
}

/* ── conta do site ────────────────────────────────────────────────────────
   O login acontece no site. Quando o usuário autoriza, a página mostra um
   código de uso único; o navegador lê esse código da aba, troca por um token
   em /api/id/token e guarda a sessão neste PC. */

function accountState() {
  if (!account || !account.account) return { connected: false, pending: false };
  return {
    connected: true,
    pending: false,
    name: account.account.name || "",
    address: account.account.address || "",
    email: account.account.email || "",
    handle: account.account.handle || "",
    bio: account.account.bio || "",
    avatar: account.account.avatar || "",
    since: account.at || 0,
  };
}

function loadAccount() {
  try {
    const raw = JSON.parse(fs.readFileSync(accountPath, "utf8"));
    if (raw && raw.access_token) account = raw;
  } catch {
    account = null;
  }
}

function saveAccount(next) {
  try {
    if (!next) {
      if (fs.existsSync(accountPath)) fs.unlinkSync(accountPath);
      return;
    }
    fs.writeFileSync(accountPath, JSON.stringify(next));
  } catch (error) {
    logLine("conta", error);
  }
}

function requestJson(url, options) {
  return new Promise((resolve, reject) => {
    /* Num computador antigo a conexão pode travar antes de existir (DNS ou
       rede lenta). Sem um prazo de verdade a promessa nunca termina e a tela
       de entrada fica em "Entrando…" para sempre. */
    let settled = false;
    let watchdog = null;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      if (watchdog) clearTimeout(watchdog);
      fn(value);
    };

    const target = new URL(url);
    const payload = options && options.body ? JSON.stringify(options.body) : null;
    const headers = Object.assign(
      { accept: "application/json", "user-agent": USER_AGENT },
      payload ? { "content-type": "application/json", "content-length": Buffer.byteLength(payload) } : {},
      (options && options.headers) || {}
    );

    const request = https.request(
      {
        hostname: target.hostname,
        port: target.port || 443,
        path: target.pathname + target.search,
        method: (options && options.method) || "GET",
        headers,
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          let json = null;
          try {
            json = body ? JSON.parse(body) : null;
          } catch {
            json = null;
          }
          done(resolve, { status: response.statusCode || 0, body: json });
        });
      }
    );

    request.on("error", (error) => done(reject, error));
    request.setTimeout(15000, () => request.destroy(new Error("tempo esgotado")));
    watchdog = setTimeout(() => {
      request.destroy();
      done(reject, new Error("tempo esgotado"));
    }, 20000);
    if (payload) request.write(payload);
    request.end();
  });
}

/* ── entrada na conta, sem abrir o site ──────────────────────────────────
   A janela de login do próprio app manda e-mail e senha para o banco do site
   e recebe a sessão de volta. */

function accountError(result) {
  const code = (result.body && result.body.error) || "";
  if (result.status === 401 || code === "invalid_credentials") return "E-mail ou senha incorretos.";
  if (code === "email_unverified") return "Confirme seu e-mail no site antes de entrar.";
  if (code === "mfa_required") return "Sua conta pede o segundo fator — entre pelo site uma vez.";
  return "Não foi possível entrar agora.";
}

async function loginAccount(credentials) {
  const email = String((credentials && credentials.email) || "").trim();
  const password = String((credentials && credentials.password) || "");
  if (!email || !password) return { ok: false, error: "Informe e-mail e senha." };

  try {
    const result = await requestJson(`${SITE}/api/public-routes/entrar`, {
      method: "POST",
      body: { email, password },
    });

    if (result.status === 200 && result.body && result.body.access_token) {
      account = { access_token: result.body.access_token, account: result.body.account || {}, at: Date.now() };
      saveAccount(account);
      emit();
      sendToast("Conta conectada");
      return { ok: true };
    }

    return { ok: false, error: accountError(result) };
  } catch (error) {
    logLine("conta", error);
    return { ok: false, error: "Sem conexão com o site." };
  }
}

/* o que o app grava no banco do site: nome de exibição e biografia */
async function saveProfileAccount(patch) {
  if (!account || !account.access_token) return { ok: false, error: "Entre na sua conta primeiro." };

  try {
    const result = await requestJson(`${SITE}/api/public-routes/conta`, {
      method: "POST",
      headers: { authorization: `Bearer ${account.access_token}` },
      body: {
        display_name: String((patch && patch.display_name) || "").trim(),
        bio: String((patch && patch.bio) || "").trim(),
      },
    });

    if (result.status === 200 && result.body && result.body.account) {
      account.account = result.body.account;
      saveAccount(account);
      emit();
      sendToast("Perfil atualizado");
      return { ok: true };
    }
    if (result.status === 401) {
      account = null;
      saveAccount(null);
      emit();
      return { ok: false, error: "A sessão expirou — entre de novo." };
    }
    return { ok: false, error: "Não foi possível salvar agora." };
  } catch (error) {
    logLine("conta", error);
    return { ok: false, error: "Sem conexão com o site." };
  }
}

async function refreshAccount() {
  if (!account || !account.access_token) {
    sendToast("Entre na sua conta primeiro");
    return;
  }
  try {
    const result = await requestJson(`${SITE}/api/id/me`, {
      headers: { authorization: `Bearer ${account.access_token}` },
    });
    if (result.status === 200 && result.body && result.body.account) {
      account.account = result.body.account;
      saveAccount(account);
      emit();
      sendToast("Conta atualizada");
      return;
    }
    if (result.status === 401) {
      account = null;
      saveAccount(null);
      emit();
      sendToast("A sessão expirou — entre de novo");
      return;
    }
    sendToast("Não foi possível atualizar agora");
  } catch (error) {
    logLine("conta", error);
    sendToast("Não foi possível falar com o site");
  }
}

function logoutAccount() {
  account = null;
  saveAccount(null);
  emit();
  sendToast("Você saiu da conta");
}

/* ── a conta entrou no site, dentro da aba ───────────────────────────────
   Quem cria a conta ou entra pelo site fica logado na aba, e a sessão do site
   mora no armazenamento daquela página. O app lê esse token, troca por uma
   sessão do navegador no servidor e passa a mostrar a conta — sem pedir e-mail
   e senha de novo. */
let siteTokenTried = "";

async function captureSiteSession(tab, options) {
  if (account && account.access_token) return true;
  if (!tab || !tab.view || !win || win.isDestroyed()) return false;

  let host = "";
  try {
    host = new URL(tab.view.webContents.getURL()).host.replace(/^www\./, "");
  } catch {
    return false;
  }
  if (host !== DOMAIN) return false;

  let token = "";
  try {
    token = await tab.view.webContents.executeJavaScript(
      '(() => { try { return localStorage.getItem("base44_access_token") || localStorage.getItem("token") || ""; } catch (e) { return ""; } })()',
      true
    );
  } catch {
    return false;
  }

  token = String(token || "").trim();
  if (!token || token.length > 4000) return false;
  if (siteTokenTried === token && !options?.manual) return false;
  siteTokenTried = token;

  try {
    const result = await requestJson(`${SITE}/api/public-routes/sessao`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    if (result.status === 200 && result.body && result.body.access_token) {
      account = {
        access_token: result.body.access_token,
        account: result.body.account || {},
        at: Date.now(),
      };
      saveAccount(account);
      emit();
      sendToast("Conta conectada pelo site");
      return true;
    }
  } catch (error) {
    logLine("conta", error);
  }

  return false;
}

async function syncFromSite() {
  if (account && account.access_token) return { ok: true };
  for (const tab of tabs) {
    if (await captureSiteSession(tab, { manual: true })) return { ok: true };
  }
  return { ok: false, error: "Entre no site primeiro — depois volte aqui." };
}

/* ── downloads ──────────────────────────────────────────────────────────── */

function trackDownloads() {
  try {
    const ses = session.fromPartition(WEB_PARTITION);
    ses.on("will-download", (_event, item) => {
      const record = {
        id: `dl-${++dlSeq}`,
        name: item.getFilename() || "arquivo",
        path: "",
        total: item.getTotalBytes() || 0,
        received: 0,
        state: "progressing",
      };

      downloads.unshift(record);
      if (downloads.length > 24) downloads.length = 24;

      try {
        const target = path.join(app.getPath("downloads"), record.name);
        item.setSavePath(target);
        record.path = target;
      } catch (error) {
        logLine("download", error);
      }

      item.on("updated", (_e, state) => {
        record.state = state;
        record.received = item.getReceivedBytes() || 0;
        record.total = item.getTotalBytes() || record.total;
        emit();
      });

      item.once("done", (_e, state) => {
        record.state = state;
        record.received = item.getReceivedBytes() || 0;
        try {
          if (item.getSavePath()) record.path = item.getSavePath();
        } catch {
          /* caminho indisponível */
        }
        emit();
      });

      emit();
    });
  } catch (error) {
    logLine("downloads", error);
  }
}

/* ── abas ───────────────────────────────────────────────────────────────── */

/* Uma página do próprio site aberta numa aba traria a moldura do site por cima
   da moldura do app: trilho, abas, barra de endereço e barra de status. O
   ?embed=1 já evita isso; esta folha garante o mesmo resultado quando a marca
   se perde ou quando o site publicado ainda é antigo. Só as barras do site
   usam esta classe — o conteúdo da página nunca é tocado. */
const EMBED_CSS = ".rf-no-print{display:none!important}";

function hideSiteChrome(contents) {
  try {
    const host = new URL(contents.getURL()).host.replace(/^www\./, "");
    if (host !== DOMAIN) return;
    contents.insertCSS(EMBED_CSS);
  } catch (error) {
    /* página ainda sem endereço: nada a esconder */
  }
}

function wireTab(tab) {
  const contents = tab.view.webContents;
  contents.setUserAgent(USER_AGENT);

  contents.on("dom-ready", () => hideSiteChrome(contents));
  contents.on("did-finish-load", () => hideSiteChrome(contents));

  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) createTab({ kind: "web", url });
    else if (/^[a-z][a-z0-9+.-]*:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  contents.on("page-title-updated", (_event, title) => {
    tab.title = title;
    emit();
  });
  contents.on("page-favicon-updated", (_event, icons) => {
    tab.favicon = (icons && icons[0]) || "";
    emit();
  });
  contents.on("did-start-loading", () => {
    tab.loading = true;
    emit();
  });
  contents.on("did-stop-loading", () => {
    tab.loading = false;
    try {
      const current = contents.getURL();
      if (/^https?:/i.test(current)) tab.url = current;
    } catch {
      /* página fechando */
    }
    emit();
    /* o site terminou de carregar: se a conta entrou ali dentro, o app
       aproveita a sessão da aba e deixa de ser visitante */
    captureSiteSession(tab).catch((error) => logLine("conta", error));
  });
  contents.on("did-navigate", (_event, url) => {
    if (!/^https?:/i.test(url)) return;
    tab.url = url;
    const entry = entryOf(tab);
    if (entry && entry.kind === "web") entry.url = url;
    emit();
  });
  contents.on("did-navigate-in-page", (_event, url) => {
    if (!/^https?:/i.test(url)) return;
    tab.url = url;
    const entry = entryOf(tab);
    if (entry && entry.kind === "web") entry.url = url;
    emit();
  });
  contents.on("did-fail-load", (_event, code, description, url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    logLine("did-fail-load", `${code} ${description} ${url}`);
  });
  contents.on("render-process-gone", (_event, details) => {
    logLine("render-process-gone", details?.reason || "desconhecido");
    if (win && !win.isDestroyed()) emit();
  });

  /* teclas do navegador dentro da página: recarregam e movem abas, nunca a
     janela do app */
  contents.on("before-input-event", (event, input) => {
    handleKey(event, input);
  });
}

function ensureView(tab) {
  if (tab.view) return tab.view;
  tab.view = new BrowserView({
    webPreferences: {
      partition: WEB_PARTITION,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });
  wireTab(tab);
  return tab.view;
}

function applyEntry(tab, options) {
  const entry = entryOf(tab);
  if (!entry) return;
  if (entry.kind === "internal") {
    tab.loading = false;
    tab.favicon = "";
    detachView();
    emit();
    return;
  }

  ensureView(tab);
  if (tab.id === activeId) attachView(tab);

  const contents = tab.view.webContents;
  let current = "";
  try {
    current = contents.getURL();
  } catch {
    current = "";
  }
  if (!options?.reuse || current !== entry.url) {
    tab.url = entry.url;
    tab.title = tab.title && current === entry.url ? tab.title : "Carregando…";
    contents.loadURL(entry.url).catch((error) => logLine("carregar", `${entry.url} ${error}`));
  }
  emit();
}

function pushEntry(tab, entry) {
  tab.entries = tab.entries.slice(0, tab.pos + 1);
  tab.entries.push(entry);
  tab.pos = tab.entries.length - 1;
  if (entry.kind === "web") {
    tab.url = entry.url;
    tab.title = "Carregando…";
    tab.favicon = "";
  }
  applyEntry(tab);
}

function createTab(entry, makeActive = true) {
  const tab = {
    id: `tab-${++seq}`,
    title: "",
    url: "",
    favicon: "",
    loading: false,
    entries: [],
    pos: -1,
    view: null,
  };
  tabs.push(tab);
  const start = entry || { kind: "internal", page: "inicio" };
  tab.entries = [start];
  tab.pos = 0;
  if (makeActive || !activeId) setActive(tab.id);
  applyEntry(tab);
  emit();
  return tab;
}

function setActive(id) {
  const tab = tabById(id);
  if (!tab || !win || win.isDestroyed()) return;
  activeId = id;
  const entry = entryOf(tab);
  if (entry && entry.kind === "web" && tab.view) attachView(tab);
  else detachView();
  emit();
}

function closeTab(id) {
  const index = tabs.findIndex((tab) => tab.id === id);
  if (index === -1 || !win || win.isDestroyed()) return;
  const [tab] = tabs.splice(index, 1);
  if (attachedId === tab.id) detachView();
  if (tab.view) {
    try {
      tab.view.webContents.close();
    } catch {
      /* já encerrada */
    }
  }

  if (!tabs.length) {
    activeId = null;
    createTab(null);
    return;
  }
  if (activeId === id) setActive(tabs[Math.min(index, tabs.length - 1)].id);
  else emit();
}

function navigateActive(entry) {
  const tab = activeTab();
  if (!tab || !entry) return;
  pushEntry(tab, entry);
  if (win && !win.isDestroyed()) win.webContents.focus();
}

function goPage(key) {
  if (!INTERNAL[key]) return;
  const tab = activeTab();
  if (!tab) return;
  const entry = entryOf(tab);
  if (entry && entry.kind === "internal" && entry.page === key) {
    emit();
    return;
  }
  pushEntry(tab, { kind: "internal", page: key });
}

/* ── teclas ─────────────────────────────────────────────────────────────── */

function reloadActive(hard) {
  const tab = activeTab();
  if (!tab) return;
  const entry = entryOf(tab);
  if (entry && entry.kind === "web") {
    if (hard) tab.view.webContents.reloadIgnoringCache();
    else tab.view.webContents.reload();
    return;
  }
  if (win && !win.isDestroyed()) win.webContents.send("rf:command", "reload-page");
}

function focusAddress() {
  if (!win || win.isDestroyed()) return;
  win.webContents.focus();
  win.webContents.send("rf:command", "focus-address");
}

function handleKey(event, input) {
  if (input.type !== "keyDown") return false;
  const key = String(input.key || "").toLowerCase();
  const mod = input.control || input.meta;
  const tab = activeTab();
  const entry = tab ? entryOf(tab) : null;
  const isWeb = entry && entry.kind === "web";

  if (key === "f5" || (mod && key === "r")) {
    event.preventDefault();
    reloadActive(Boolean(input.shift));
    return true;
  }
  if (mod && key === "t") {
    event.preventDefault();
    createTab(null);
    return true;
  }
  if (mod && key === "w") {
    event.preventDefault();
    if (tab) closeTab(tab.id);
    return true;
  }
  if (mod && (key === "l" || key === "k")) {
    event.preventDefault();
    focusAddress();
    return true;
  }
  if (mod && (key === "=" || key === "+")) {
    event.preventDefault();
    if (isWeb) tab.view.webContents.setZoomLevel(tab.view.webContents.getZoomLevel() + 0.5);
    return true;
  }
  if (mod && key === "-") {
    event.preventDefault();
    if (isWeb) tab.view.webContents.setZoomLevel(tab.view.webContents.getZoomLevel() - 0.5);
    return true;
  }
  if (key === "escape" && isWeb) {
    event.preventDefault();
    tab.view.webContents.stop();
    return true;
  }
  if (key === "f12" || (mod && input.shift && key === "i")) {
    event.preventDefault();
    if (isWeb) tab.view.webContents.toggleDevTools();
    else if (win && !win.isDestroyed()) win.webContents.toggleDevTools();
    return true;
  }
  return false;
}

/* ── janela ─────────────────────────────────────────────────────────────── */

function loadBounds() {
  storePath = path.join(app.getPath("userData"), "resoluteflow.json");
  accountPath = path.join(app.getPath("userData"), "resoluteflow-conta.json");
  try {
    const saved = JSON.parse(fs.readFileSync(storePath, "utf8")).window;
    if (saved && Number.isFinite(saved.width) && saved.height >= 540 && saved.width >= 840) bounds = saved;
  } catch {
    /* primeira execução */
  }
  loadAccount();
}

function saveBounds() {
  if (!win || win.isDestroyed()) return;
  try {
    fs.writeFileSync(
      storePath,
      JSON.stringify({ window: { ...win.getBounds(), maximized: win.isMaximized() } })
    );
  } catch {
    /* sem permissão de escrita: segue sem lembrar a janela */
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: bounds?.width || 1340,
    height: bounds?.height || 860,
    ...(bounds && Number.isFinite(bounds.x) && Number.isFinite(bounds.y) ? { x: bounds.x, y: bounds.y } : {}),
    minWidth: 880,
    minHeight: 560,
    title: "ResoluteFlow",
    icon: APP_ICON,
    backgroundColor: "#05070d",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      /* a moldura é código nosso, guardado dentro do app: nada de rede, nada
         de site remoto desenhando o navegador */
      sandbox: false,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  if (bounds?.maximized) win.maximize();

  const showTimer = setTimeout(() => {
    if (win && !win.isDestroyed() && !win.isVisible()) win.show();
  }, 3000);
  win.once("ready-to-show", () => {
    clearTimeout(showTimer);
    win.show();
  });

  win.webContents.on("before-input-event", (event, input) => {
    handleKey(event, input);
  });

  win.webContents.on("did-finish-load", () => emit());

  win.on("resize", () => {
    positionView();
    clearTimeout(win._persist);
    win._persist = setTimeout(saveBounds, 400);
  });
  win.on("move", () => {
    clearTimeout(win._persist);
    win._persist = setTimeout(saveBounds, 400);
  });
  win.on("maximize", () => setTimeout(positionView, 60));
  win.on("unmaximize", () => setTimeout(positionView, 60));
  win.on("close", () => saveBounds());
  win.on("closed", () => {
    win = null;
    attachedView = null;
    attachedId = null;
  });

  win.loadFile(CHROME_PAGE).catch((error) => failToOpen(error));
}

function buildMenu() {
  const isMac = process.platform === "darwin";
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(isMac ? [{ role: "appMenu" }] : []),
      {
        label: "Navegar",
        submenu: [
          { label: "Nova aba  ·  Ctrl+T", click: () => createTab(null) },
          { label: "Fechar aba  ·  Ctrl+W", click: () => activeTab() && closeTab(activeTab().id) },
          { type: "separator" },
          { label: "Nova aba", click: () => goPage("inicio") },
          { label: "Diretório", click: () => goPage("diretorio") },
          { label: "Ferramentas", click: () => goPage("ferramentas") },
          { label: "Histórico", click: () => goPage("historico") },
          { label: "Favoritos", click: () => goPage("favoritos") },
          { label: "Downloads", click: () => goPage("downloads") },
          { label: "Sua conta", click: () => goPage("conta") },
          { label: "Perfil", click: () => goPage("perfil") },
          { label: "Resolute ID", click: () => goPage("id") },
          { label: "Configurações", click: () => goPage("configuracoes") },
          { label: "Painel administrativo", click: () => goPage("admin") },
          { label: "Painel do Owner", click: () => goPage("owner") },
          { label: "Editor .Resolute", click: () => goPage("editor") },
          { label: "Atalhos do teclado", click: () => goPage("atalhos") },
          { type: "separator" },
          { label: "Entrar na minha conta", click: () => goPage("conta") },
          /* o site abre no navegador do sistema, não numa aba do app */
          { label: "Abrir o site do ResoluteFlow", click: () => shell.openExternal(SITE) },
          { type: "separator" },
          {
            label: "Ferramentas do desenvolvedor",
            click: () => {
              const tab = activeTab();
              const entry = tab ? entryOf(tab) : null;
              if (entry && entry.kind === "web" && tab.view) tab.view.webContents.toggleDevTools();
              else if (win && !win.isDestroyed()) win.webContents.toggleDevTools();
            },
          },
          { type: "separator" },
          isMac ? { role: "close", label: "Fechar" } : { role: "quit", label: "Sair" },
        ],
      },
      {
        label: "Editar",
        submenu: [
          { role: "undo", label: "Desfazer" },
          { role: "redo", label: "Refazer" },
          { type: "separator" },
          { role: "cut", label: "Recortar" },
          { role: "copy", label: "Copiar" },
          { role: "paste", label: "Colar" },
          { role: "selectAll", label: "Selecionar tudo" },
        ],
      },
    ])
  );
}

/* ── pontes com a moldura ───────────────────────────────────────────────── */

ipcMain.on("rf:ready", () => {
  if (!tabs.length) {
    createTab(null);
    return;
  }
  emit();
});
ipcMain.on("rf:new-tab", (_event, url) => {
  const entry = url ? resolveInput(url) : null;
  createTab(entry);
});
ipcMain.on("rf:close-tab", (_event, id) => closeTab(id));
ipcMain.on("rf:activate-tab", (_event, id) => setActive(id));

ipcMain.on("rf:go", (_event, input) => navigateActive(resolveInput(input)));
ipcMain.on("rf:go-page", (_event, key) => goPage(String(key || "")));

ipcMain.on("rf:back", () => {
  const tab = activeTab();
  if (!tab) return;
  const entry = entryOf(tab);
  if (entry && entry.kind === "web" && tab.view && tab.view.webContents.canGoBack()) {
    tab.view.webContents.goBack();
    return;
  }
  if (tab.pos > 0) {
    tab.pos -= 1;
    applyEntry(tab, { reuse: true });
  }
});
ipcMain.on("rf:forward", () => {
  const tab = activeTab();
  if (!tab) return;
  const entry = entryOf(tab);
  if (entry && entry.kind === "web" && tab.view && tab.view.webContents.canGoForward()) {
    tab.view.webContents.goForward();
    return;
  }
  if (tab.pos < tab.entries.length - 1) {
    tab.pos += 1;
    applyEntry(tab, { reuse: true });
  }
});
ipcMain.on("rf:reload", (_event, hard) => reloadActive(Boolean(hard)));
ipcMain.on("rf:stop", () => {
  const tab = activeTab();
  const entry = tab ? entryOf(tab) : null;
  if (entry && entry.kind === "web" && tab.view) tab.view.webContents.stop();
});
ipcMain.on("rf:home", () => goPage("inicio"));

/* enquanto o menu ou as sugestões estão abertos, a página sai da janela: o
   BrowserView é desenhado por cima de tudo, então o painel ficaria escondido */
ipcMain.on("rf:overlay", (_event, active) => {
  if (active) {
    detachView();
    return;
  }
  const tab = activeTab();
  const entry = tab ? entryOf(tab) : null;
  if (entry && entry.kind === "web" && tab.view) attachView(tab);
});
ipcMain.on("rf:devtools", () => {
  const tab = activeTab();
  const entry = tab ? entryOf(tab) : null;
  if (entry && entry.kind === "web" && tab.view) tab.view.webContents.toggleDevTools();
  else if (win && !win.isDestroyed()) win.webContents.toggleDevTools();
});
ipcMain.on("rf:open-external", (_event, url) => {
  if (/^https?:\/\//i.test(String(url || ""))) shell.openExternal(String(url));
});
ipcMain.on("rf:metrics", (_event, metrics) => {
  const top = Number(metrics?.top);
  const left = Number(metrics?.left);
  const width = Number(metrics?.width);
  const height = Number(metrics?.height);
  let changed = false;

  if (Number.isFinite(top) && top >= 0 && Math.abs(top - chromeTop) >= 1) {
    chromeTop = top;
    changed = true;
  }
  if (Number.isFinite(left) && left >= 0 && Math.abs(left - railWidth) >= 1) {
    railWidth = left;
    changed = true;
  }

  if (Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0) {
    const next = { top, left, width, height };
    const before = viewRect;
    if (
      !before ||
      Math.abs(before.top - next.top) >= 1 ||
      Math.abs(before.left - next.left) >= 1 ||
      Math.abs(before.width - next.width) >= 1 ||
      Math.abs(before.height - next.height) >= 1
    ) {
      viewRect = next;
      changed = true;
    }
  }

  if (changed) positionView();
});

/* conta — o login e as mudanças de perfil vão direto ao banco do site */
ipcMain.handle("rf:account-login", (_event, credentials) => loginAccount(credentials));
ipcMain.handle("rf:account-profile", (_event, patch) => saveProfileAccount(patch));
ipcMain.handle("rf:account-sync", () => syncFromSite());
ipcMain.on("rf:account-refresh", () => refreshAccount());
ipcMain.on("rf:account-logout", () => logoutAccount());

/* as páginas internas leem e gravam os dados da conta por aqui: só caminhos
   /api do próprio site, sempre com o token guardado no processo principal */
ipcMain.handle("rf:api", async (_event, path, options) => {
  const clean = String(path || "");
  if (!/^\/api\/[a-z0-9/_-]*(\?[^\s]*)?$/i.test(clean)) return { status: 0, body: null };
  if (!account || !account.access_token) return { status: 401, body: { error: "not_signed_in" } };

  try {
    const result = await requestJson(`${SITE}${clean}`, {
      method: (options && options.method) || "GET",
      headers: { authorization: `Bearer ${account.access_token}` },
      body: options && options.body ? options.body : null,
    });

    if (result.status === 401) {
      account = null;
      saveAccount(null);
      emit();
    }
    return result;
  } catch (error) {
    logLine("api", error);
    return { status: 0, body: null };
  }
});

/* a prévia de um site .Resolute abre numa janela própria, com o documento
   montado pelo editor — sem as travas da moldura */
let previewWin = null;

function openPreview(html) {
  const body = String(html || "");
  if (!body) return;
  if (body.length > 1_500_000) {
    sendToast("A prévia é grande demais");
    return;
  }

  const url = "data:text/html;charset=utf-8," + encodeURIComponent(body);

  if (previewWin && !previewWin.isDestroyed()) {
    previewWin.loadURL(url).catch((error) => logLine("preview", error));
    previewWin.focus();
    return;
  }

  previewWin = new BrowserWindow({
    width: 1020,
    height: 740,
    title: "Pré-visualização — ResoluteFlow",
    icon: APP_ICON,
    backgroundColor: "#ffffff",
    autoHideMenuBar: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });

  previewWin.loadURL(url).catch((error) => logLine("preview", error));
  previewWin.on("closed", () => {
    previewWin = null;
  });
}

ipcMain.on("rf:preview", (_event, html) => openPreview(html));

/* downloads */
ipcMain.on("rf:reveal", (_event, filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) shell.showItemInFolder(filePath);
  } catch (error) {
    logLine("reveal", error);
  }
});

app.whenReady().then(() => {
  try {
    loadBounds();
    buildMenu();
    trackDownloads();
    createWindow();
  } catch (error) {
    failToOpen(error);
  }
  if (process.platform === "darwin" && app.dock) app.dock.setIcon(APP_ICON);

  app.on("activate", () => {
    if (!win) createWindow();
  });
});

app.on("web-contents-created", (_event, contents) => {
  /* protocolos fora de http(s) vão para o sistema; nada abre dentro do app */
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) createTab({ kind: "web", url });
    else if (/^[a-z][a-z0-9+.-]*:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});