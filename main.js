const { app, BrowserWindow, Menu, shell, dialog } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

/* O app de PC é o próprio site. A janela abre a interface publicada do
   ResoluteFlow — então trilho, abas, barra de endereço, nova aba, diretório,
   ferramentas, editor, DevTools e cada detalhe são exatamente os do site, sem
   cópia nenhuma que possa ficar para trás. */
const SITE_URL = process.env.RF_SITE_URL || "https://resoluteflow.base44.app";
/* a janela avisa pela URL que é o app nativo: com isso o site desenha os
   endereços no <webview> do Chromium, sem iframe nenhum, mesmo que a ponte do
   preload não esteja disponível */
const DESKTOP_ENTRY = `${SITE_URL}${SITE_URL.includes("?") ? "&" : "?"}desktop=1`;
const OFFLINE_PAGE = path.join(__dirname, "renderer", "index.html");
/* o ícone que acompanha o app: janela, barra de tarefas, dock e menu */
const APP_ICON =
  [path.join(__dirname, "renderer", "icon.png"), path.join(__dirname, "build", "icon.png")].find((file) =>
    fs.existsSync(file)
  ) || undefined;

/* O app de PC não pode morrer calado: qualquer falha na abertura fica anotada
   num arquivo e aparece numa janela do Windows, em vez de a janela só sumir. */
let logFile = "";
function logLine(scope, error) {
  try {
    if (!logFile) {
      const base = process.env.APPDATA || app.getPath("userData");
      logFile = path.join(base, "resoluteflow.log");
    }
    fs.appendFileSync(logFile, `${new Date().toISOString()} ${scope}: ${error?.stack || error}\n`);
  } catch {
    /* sem permissão de escrita: segue sem o registro */
  }
}

/* primeira linha de toda abertura: se o programa não iniciar, este registro
   mostra até onde ele chegou */
logLine("inicio", `electron ${process.versions.electron} • windows ${process.getSystemVersion?.() || process.platform}`);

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
/* sem isto o Windows agrupa a janela com outro ícone na barra de tarefas */
app.setAppUserModelId("flow.resolute.browser");

let win = null;
let storePath = "";
let bounds = null;

/* Teclas do navegador vão para a interface, que recarrega só a aba aberta —
   nunca a janela inteira. Um app não se recarrega como uma página. */
function sendAction(action) {
  if (win && !win.isDestroyed()) win.webContents.send("rf:action", action);
}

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
  if (!win) return;
  const data = { window: { ...win.getBounds(), maximized: win.isMaximized() } };
  try {
    fs.writeFileSync(storePath, JSON.stringify(data));
  } catch {
    /* sem permissão de escrita: segue sem lembrar a janela */
  }
}

function openExternal(url) {
  if (/^https?:\/\//i.test(String(url || ""))) shell.openExternal(url);
}

function createWindow() {
  win = new BrowserWindow({
    width: bounds?.width || 1340,
    height: bounds?.height || 860,
    ...(bounds && Number.isFinite(bounds.x) && Number.isFinite(bounds.y) ? { x: bounds.x, y: bounds.y } : {}),
    minWidth: 840,
    minHeight: 540,
    title: "ResoluteFlow",
    icon: APP_ICON,
    backgroundColor: "#05070d",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      partition: "persist:resoluteflow",
      preload: path.join(__dirname, "preload.js"),
      /* o site roda dentro de um <webview>: é o Chromium desenhando a página
         de verdade, sem cópia e sem proxy */
      webviewTag: true,
      contextIsolation: true,
      /* o <webview> não existe em renderer com sandbox no Electron 22: com ele
         ligado, o site caía no iframe e os sites que recusam incorporação
         mostravam "conexão recusada". Sem sandbox (e sem Node no renderer) a
         página roda no Chromium da janela. */
      sandbox: false,
      nodeIntegration: false,
      spellcheck: true,
    },
  });

  if (bounds?.maximized) win.maximize();
  win.webContents.setUserAgent(USER_AGENT);

  /* a janela aparece assim que a página pinta; se isso não acontecer em 4s
     (site lento, driver de vídeo), ela aparece do mesmo jeito, nunca some */
  const showTimer = setTimeout(() => {
    if (win && !win.isDestroyed() && !win.isVisible()) win.show();
  }, 4000);
  win.once("ready-to-show", () => {
    clearTimeout(showTimer);
    win.show();
  });

  /* cada aba de site é um <webview>: só http(s), sem scripts privilegiados */
  win.webContents.on("will-attach-webview", (event, webPreferences, params) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    if (!/^https?:/i.test(String(params.src || ""))) event.preventDefault();
  });

  /* links que pedem janela nova: endereços do site continuam aqui dentro,
     o resto abre no navegador do sistema */
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(SITE_URL)) win.loadURL(url).catch(() => {});
    else openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (/^https?:/i.test(url) && !url.startsWith(SITE_URL) && !url.startsWith("https://resoluteflow.base44.app")) {
      /* navegação para fora do site: mantém a janela no ResoluteFlow */
      if (!/base44\.app/i.test(url)) {
        event.preventDefault();
        openExternal(url);
      }
    }
  });

  win.webContents.on("before-input-event", (event, input) => {
    const key = String(input.key || "").toLowerCase();
    const mod = input.control || input.meta;
    if (key === "f12" || (mod && input.shift && key === "i")) {
      event.preventDefault();
      win.webContents.toggleDevTools();
      return;
    }
    /* F5 / Ctrl+R recarregam o site da aba, não a janela do app */
    if (key === "f5" || (mod && key === "r")) {
      event.preventDefault();
      sendAction(input.shift ? "reload-hard" : "reload");
    }
  });

  /* sem conexão: mostra a página de espera, que volta sozinha para o site */
  win.webContents.on("did-fail-load", (_event, code, description, url, isMainFrame) => {
    if (!isMainFrame || code === -3 || /^file:/i.test(String(url || ""))) return;
    logLine("did-fail-load", `${code} ${description} ${url}`);
    win.loadFile(OFFLINE_PAGE).catch(() => {});
  });

  /* a página travou ou o processo dela caiu: recarrega em vez de deixar a
     janela em branco ou fechar */
  win.webContents.on("render-process-gone", (_event, details) => {
    logLine("render-process-gone", details?.reason || "desconhecido");
    if (!win || win.isDestroyed()) return;
    win.loadURL(DESKTOP_ENTRY).catch(() => win.loadFile(OFFLINE_PAGE).catch(() => {}));
  });

  let timer = null;
  const persist = () => {
    clearTimeout(timer);
    timer = setTimeout(saveBounds, 400);
  };
  win.on("resize", persist);
  win.on("move", persist);
  win.on("close", () => {
    clearTimeout(timer);
    saveBounds();
  });
  win.on("closed", () => {
    win = null;
  });

  win.loadURL(DESKTOP_ENTRY).catch(() => win.loadFile(OFFLINE_PAGE).catch(() => {}));
}

function buildMenu() {
  const isMac = process.platform === "darwin";
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(isMac ? [{ role: "appMenu" }] : []),
      {
        label: "Navegar",
        submenu: [
          {
            label: "Recarregar o site",
            accelerator: "CmdOrCtrl+R",
            click: () => sendAction("reload"),
          },
          { label: "Início do ResoluteFlow", click: () => win && win.loadURL(DESKTOP_ENTRY).catch(() => {}) },
          { type: "separator" },
          {
            label: "Ferramentas do desenvolvedor",
            accelerator: "F12",
            click: () => win && win.webContents.toggleDevTools(),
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
      {
        label: "Zoom",
        submenu: [
          { role: "zoomIn", label: "Aumentar" },
          { role: "zoomOut", label: "Diminuir" },
          { role: "resetZoom", label: "Tamanho normal" },
        ],
      },
    ])
  );
}

app.whenReady().then(() => {
  try {
    loadBounds();
    buildMenu();
    createWindow();
  } catch (error) {
    failToOpen(error);
    return;
  }
  if (process.platform === "darwin" && app.dock) app.dock.setIcon(APP_ICON);

  app.on("activate", () => {
    if (!win) createWindow();
  });
});

/* janela de verdade para um link que pede janela nova dentro de um site */
function openPopup(url) {
  const child = new BrowserWindow({
    width: 1200,
    height: 820,
    title: "ResoluteFlow",
    icon: APP_ICON,
    backgroundColor: "#05070d",
    autoHideMenuBar: true,
    webPreferences: {
      partition: "persist:resoluteflow",
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  child.webContents.setUserAgent(USER_AGENT);
  child.webContents.setWindowOpenHandler(({ url: next }) => {
    if (/^https?:/i.test(next)) openPopup(next);
    return { action: "deny" };
  });
  child.loadURL(url).catch(() => {});
}

app.on("web-contents-created", (_event, contents) => {
  if (contents.getType() === "webview") {
    /* com o foco dentro do site, F5 e Ctrl+R recarregam só aquele site */
    contents.on("before-input-event", (event, input) => {
      const key = String(input.key || "").toLowerCase();
      const mod = input.control || input.meta;
      if (key === "f5" || (mod && key === "r")) {
        event.preventDefault();
        if (input.shift) contents.reloadIgnoringCache();
        else contents.reload();
      }
    });

    /* link com target=_blank dentro de um site: abre outra janela do app */
    contents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/i.test(url)) openPopup(url);
      return { action: "deny" };
    });
    return;
  }
  contents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: "deny" };
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});