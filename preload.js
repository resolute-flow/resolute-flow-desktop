const { contextBridge, ipcRenderer } = require("electron");

/* A moldura do app fala com o processo principal por esta ponte. Só estas
   funções existem: nada de Node, nada de acesso amplo à janela. */
const versions = (typeof process !== "undefined" && process.versions) || {};

contextBridge.exposeInMainWorld("rf", {
  native: true,
  version: String(versions.electron || ""),
  chrome: String(versions.chrome || ""),

  /* estado das abas, enviado a cada mudança */
  onState(callback) {
    const handler = (_event, state) => {
      try {
        callback(state);
      } catch {
        /* a moldura ainda não montou */
      }
    };
    ipcRenderer.on("rf:state", handler);
    return () => ipcRenderer.removeListener("rf:state", handler);
  },

  onCommand(callback) {
    const handler = (_event, command) => {
      try {
        callback(command);
      } catch {
        /* idem */
      }
    };
    ipcRenderer.on("rf:command", handler);
    return () => ipcRenderer.removeListener("rf:command", handler);
  },

  ready() {
    ipcRenderer.send("rf:ready");
  },
  chromeHeight(px) {
    ipcRenderer.send("rf:chrome-height", px);
  },
  newTab(url) {
    ipcRenderer.send("rf:new-tab", url || "");
  },
  closeTab(id) {
    ipcRenderer.send("rf:close-tab", id);
  },
  activateTab(id) {
    ipcRenderer.send("rf:activate-tab", id);
  },
  go(input) {
    ipcRenderer.send("rf:go", String(input || ""));
  },
  back() {
    ipcRenderer.send("rf:back");
  },
  forward() {
    ipcRenderer.send("rf:forward");
  },
  reload(hard) {
    ipcRenderer.send("rf:reload", Boolean(hard));
  },
  stop() {
    ipcRenderer.send("rf:stop");
  },
  home() {
    ipcRenderer.send("rf:home");
  },
});