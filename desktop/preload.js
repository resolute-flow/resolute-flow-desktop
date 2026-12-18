const { contextBridge, ipcRenderer } = require("electron");

/* A moldura do app fala com o processo principal por esta ponte. Só estas
   funções existem: nada de Node, nada de acesso amplo à janela. */
const versions = (typeof process !== "undefined" && process.versions) || {};

contextBridge.exposeInMainWorld("rf", {
  native: true,
  version: String(versions.electron || ""),
  chrome: String(versions.chrome || ""),

  /* estado das abas, da conta e dos downloads, enviado a cada mudança */
  onState(callback) {
    const handler = (_event, state) => {
      try {
        callback(state);
      } catch (error) {
        console.error("estado", error);
      }
    };
    ipcRenderer.on("rf:state", handler);
    return () => ipcRenderer.removeListener("rf:state", handler);
  },

  onCommand(callback) {
    const handler = (_event, command) => {
      try {
        callback(command);
      } catch (error) {
        console.error("comando", error);
      }
    };
    ipcRenderer.on("rf:command", handler);
    return () => ipcRenderer.removeListener("rf:command", handler);
  },

  ready() {
    ipcRenderer.send("rf:ready");
  },
  metrics(metrics) {
    ipcRenderer.send("rf:metrics", { top: metrics?.top || 0, left: metrics?.left || 0 });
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
  goPage(key) {
    ipcRenderer.send("rf:go-page", String(key || ""));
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
  devtools() {
    ipcRenderer.send("rf:devtools");
  },
  overlay(active) {
    ipcRenderer.send("rf:overlay", Boolean(active));
  },
  openExternal(url) {
    ipcRenderer.send("rf:open-external", String(url || ""));
  },

  /* a conta é a do site: o login é enviado daqui mesmo, sem abrir o site */
  accountLogin(email, password) {
    return ipcRenderer.invoke("rf:account-login", { email, password });
  },
  accountProfile(patch) {
    return ipcRenderer.invoke("rf:account-profile", patch || {});
  },
  accountRefresh() {
    ipcRenderer.send("rf:account-refresh");
  },
  accountSync() {
    return ipcRenderer.invoke("rf:account-sync");
  },
  accountLogout() {
    ipcRenderer.send("rf:account-logout");
  },
  /* dados da conta: a moldura pede, o processo principal busca no site */
  api(path, options) {
    return ipcRenderer.invoke("rf:api", String(path || ""), options || {});
  },
  preview(html) {
    ipcRenderer.send("rf:preview", String(html || ""));
  },
  reveal(filePath) {
    ipcRenderer.send("rf:reveal", String(filePath || ""));
  },
});