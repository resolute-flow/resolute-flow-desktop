const { app, BrowserWindow, BrowserView, Menu, shell, dialog } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

/* O app de PC é um navegador de verdade. A moldura — abas, barra de endereço,
   botões — é código próprio guardado dentro do próprio app, e cada página é
   desenhada por um BrowserView: o Chromium do Electron, um processo de página
   por aba. Não existe iframe em lugar nenhum, então nenhum site pode recusar
   a conexão por não aceitar ser incorporado. */

const START_URL = process.env.RF_SITE_URL || "https://resoluteflow.base44.app";
const CHROME_PAGE = path.join(__dirname, "renderer", "index.html");
const NEW_TAB_PAGE = path.join(__dirname, "renderer", "newtab.html");
const APP_ICON =
  [path.join(__dirname, "renderer", "icon.png"), path.join(__dirname, "build", "icon.png")].find((file) =>
    fs.existsSync(file)
  ) || undefined;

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
let chromeHeight = 96;
let seq = 0;
let storePath = "";
let bounds = null;

/* ── o que a moldura recebe ─────────────────────────────────────────────── */

function tabById(id) {
  return tabs.find((tab) => tab.id === id) || null;
}

function activeTab() {
  return tabById(activeId) || tabs[0] || null;
}

function emit() {
  if (!win || win.isDestroyed()) return;
  const list = tabs.map((tab) => {
    let canBack = false;
    let canForward = false;
    try {
      canBack = tab.view.webContents.canGoBack();
      canForward = tab.view.webContents.canGoForward();
    } catch {
      /* página ainda nascendo */
    }
    return {
      id: tab.id,
      title: tab.title || "Nova aba",
      url: tab.url || "",
      favicon: tab.favicon || "",
      loading: Boolean(tab.loading),
      canBack,
      canForward,
    };
  });
  win.webContents.send("rf:state", { tabs: list, activeId, startUrl: START_URL });
}

function applyBounds() {
  const tab = activeTab();
  if (!win || win.isDestroyed() || !tab) return;
  const [width, height] = win.getContentSize();
  const top = Math.max(0, Math.round(chromeHeight));
  tab.view.setBounds({ x: 0, y: top, width, height: Math.max(0, height - top) });
}

/* ── endereços ──────────────────────────────────────────────────────────── */

function resolveInput(raw) {
  const value = String(raw || "").trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^localhost(:\d+)?(\/|$)/i.test(value) || /^127\.0\.0\.1(:\d+)?(\/|$)/i.test(value)) {
    return `http://${value}`;
  }
  const looksLikeHost = !/\s/.test(value) && /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(value);
  if (looksLikeHost) return `https://${value}`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(value)}`;
}

/* ── abas ───────────────────────────────────────────────────────────────── */

function goTo(tab, target) {
  const contents = tab.view.webContents;
  if (!target || target === "newtab") {
    tab.url = "";
    tab.title = "Nova aba";
    tab.favicon = "";
    contents.loadFile(NEW_TAB_PAGE).catch((error) => logLine("nova-aba", error));
    return;
  }
  tab.url = target;
  contents.loadURL(target).catch((error) => logLine("carregar", `${target} ${error}`));
}

function wireTab(tab) {
  const contents = tab.view.webContents;
  contents.setUserAgent(USER_AGENT);

  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) openTab(url);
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
      tab.url = /^file:/i.test(current) ? "" : current;
    } catch {
      /* página fechando */
    }
    emit();
  });
  contents.on("did-navigate", (_event, url) => {
    tab.url = /^file:/i.test(url) ? "" : url;
    emit();
  });
  contents.on("did-navigate-in-page", (_event, url) => {
    tab.url = /^file:/i.test(url) ? "" : url;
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
    if (handleKey(event, input)) return;
  });
}

function createTab(target, makeActive = true) {
  const tab = {
    id: `tab-${++seq}`,
    title: "Nova aba",
    url: "",
    favicon: "",
    loading: false,
    view: new BrowserView({
      webPreferences: {
        partition: "persist:rf-web",
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        spellcheck: true,
      },
    }),
  };
  wireTab(tab);
  tabs.push(tab);
  if (makeActive || !activeId) setActive(tab.id);
  goTo(tab, target);
  applyBounds();
  emit();
  return tab;
}

function setActive(id) {
  const tab = tabById(id);
  if (!tab || !win || win.isDestroyed()) return;
  /* a página anterior sai da janela antes da próxima entrar: sem isso ela
     continuaria desenhada por cima da aba escolhida */
  const previous = tabById(activeId);
  if (previous && previous.id !== tab.id) {
    try {
      win.removeBrowserView(previous.view);
    } catch {
      /* já fora da janela */
    }
  }
  activeId = id;
  win.setBrowserView(tab.view);
  applyBounds();
  emit();
}

function closeTab(id) {
  const index = tabs.findIndex((tab) => tab.id === id);
  if (index === -1 || !win || win.isDestroyed()) return;
  const [tab] = tabs.splice(index, 1);
  win.removeBrowserView(tab.view);
  try {
    tab.view.webContents.close();
  } catch {
    /* já encerrada */
  }

  if (!tabs.length) {
    activeId = null;
    createTab(null);
    return;
  }
  if (activeId === id) setActive(tabs[Math.min(index, tabs.length - 1)].id);
  else emit();
}

function openTab(url) {
  const target = resolveInput(url);
  if (!target) return;
  createTab(target);
  if (win && !win.isDestroyed()) win.webContents.focus();
}

/* ── teclas ─────────────────────────────────────────────────────────────── */

function handleKey(event, input) {
  if (input.type !== "keyDown") return false;
  const key = String(input.key || "").toLowerCase();
  const mod = input.control || input.meta;
  const tab = activeTab();

  if (key === "f5" || (mod && key === "r")) {
    event.preventDefault();
    if (tab) {
      if (input.shift) tab.view.webContents.reloadIgnoringCache();
      else tab.view.webContents.reload();
    }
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
  if (mod && key === "l") {
    event.preventDefault();
    if (win && !win.isDestroyed()) {
      win.webContents.focus();
      win.webContents.send("rf:command", "focus-address");
    }
    return true;
  }
  if (mod && (key === "=" || key === "+")) {
    event.preventDefault();
    if (tab) tab.view.webContents.setZoomLevel(tab.view.webContents.getZoomLevel() + 0.5);
    return true;
  }
  if (mod && key === "-") {
    event.preventDefault();
    if (tab) tab.view.webContents.setZoomLevel(tab.view.webContents.getZoomLevel() - 0.5);
    return true;
  }
  if (key === "f12" || (mod && input.shift && key === "i")) {
    event.preventDefault();
    if (tab) tab.view.webContents.toggleDevTools();
    return true;
  }
  return false;
}

/* ── janela ─────────────────────────────────────────────────────────────── */

function loadBounds() {
  storePath = path.join(app.getPath("userData"), "resoluteflow.json");
  try {
    const saved = JSON.parse(fs.readFileSync(storePath, "utf8")).window;
    if (saved && Number.isFinite(saved.width) && saved.height >= 540 && saved.width >= 840) bounds = saved;
  } catch {
    /* primeira execução */
  }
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
    applyBounds();
    clearTimeout(win._persist);
    win._persist = setTimeout(saveBounds, 400);
  });
  win.on("move", () => {
    clearTimeout(win._persist);
    win._persist = setTimeout(saveBounds, 400);
  });
  win.on("maximize", () => setTimeout(applyBounds, 60));
  win.on("unmaximize", () => setTimeout(applyBounds, 60));
  win.on("close", () => saveBounds());
  win.on("closed", () => {
    win = null;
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
          { label: "Nova aba", click: () => createTab(null) },
          { label: "Fechar aba", click: () => activeTab() && closeTab(activeTab().id) },
          { type: "separator" },
          { label: "Recarregar o site", click: () => activeTab()?.view.webContents.reload() },
          { label: "Início do ResoluteFlow", click: () => openTab(START_URL) },
          { type: "separator" },
          { label: "Ferramentas do desenvolvedor", click: () => activeTab()?.view.webContents.toggleDevTools() },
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

const { ipcMain } = require("electron");

ipcMain.on("rf:ready", () => {
  if (!tabs.length) {
    createTab(null);
    return;
  }
  emit();
});
ipcMain.on("rf:new-tab", (_event, url) => createTab(url ? resolveInput(url) : null));
ipcMain.on("rf:close-tab", (_event, id) => closeTab(id));
ipcMain.on("rf:activate-tab", (_event, id) => setActive(id));

ipcMain.on("rf:go", (_event, input) => {
  const tab = activeTab();
  const target = resolveInput(input);
  if (!tab || !target) return;
  goTo(tab, target);
  tab.view.webContents.focus();
});

ipcMain.on("rf:back", () => {
  const tab = activeTab();
  if (tab && tab.view.webContents.canGoBack()) tab.view.webContents.goBack();
});
ipcMain.on("rf:forward", () => {
  const tab = activeTab();
  if (tab && tab.view.webContents.canGoForward()) tab.view.webContents.goForward();
});
ipcMain.on("rf:reload", (_event, hard) => {
  const tab = activeTab();
  if (!tab) return;
  if (hard) tab.view.webContents.reloadIgnoringCache();
  else tab.view.webContents.reload();
});
ipcMain.on("rf:stop", () => activeTab()?.view.webContents.stop());
ipcMain.on("rf:home", () => openTab(START_URL));
ipcMain.on("rf:chrome-height", (_event, px) => {
  const next = Number(px);
  if (!Number.isFinite(next) || next < 0) return;
  if (Math.abs(next - chromeHeight) < 1) return;
  chromeHeight = next;
  applyBounds();
});

app.whenReady().then(() => {
  try {
    loadBounds();
    buildMenu();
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
    if (/^https?:/i.test(url)) openTab(url);
    else if (/^[a-z][a-z0-9+.-]*:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});