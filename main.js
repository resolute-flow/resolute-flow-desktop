const { app, BrowserWindow, Menu, session } = require("electron");

const APP_URL = "https://resolute-flow.base44.app";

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

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
