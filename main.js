const { app, BrowserWindow, Menu, session, ipcMain, desktopCapturer } = require("electron");
const path = require("path");

const APP_URL = "https://resolute-flow.base44.app";

let chosenSourceId = null;

// Janelas e telas disponíveis para a transmissão de tela.
ipcMain.handle("rf:list-sources", async () => {
  const sources = await desktopCapturer.getSources({
    types: ["screen", "window"],
    thumbnailSize: { width: 320, height: 180 },
  });
  return sources.map((source) => ({
    id: source.id,
    name: source.name,
    thumbnail: source.thumbnail && !source.thumbnail.isEmpty() ? source.thumbnail.toDataURL() : "",
  }));
});

ipcMain.handle("rf:choose-source", (_event, id) => {
  chosenSourceId = String(id || "");
  return true;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 360,
    minHeight: 560,
    title: "Resolute Flow",
    backgroundColor: "#0c0d11",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  win.loadURL(APP_URL);
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  // Chamadas de voz e vídeo precisam de microfone e câmera.
  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
    const allowed = ["media", "audioCapture", "videoCapture", "notifications", "clipboard-read"];
    callback(allowed.includes(permission));
  });

  // Transmitir tela: usa a janela ou a tela escolhida no seletor do app.
  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    const sources = await desktopCapturer.getSources({ types: ["screen", "window"] });
    const chosen =
      sources.find((source) => source.id === chosenSourceId) ||
      sources.find((source) => source.id.startsWith("screen")) ||
      sources[0];
    chosenSourceId = null;
    if (!chosen) {
      callback({});
      return;
    }
    callback({ video: chosen });
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
