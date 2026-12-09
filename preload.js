const { contextBridge, ipcRenderer } = require("electron");

// Ponte usada pela transmissão de tela: lista as janelas e telas abertas.
contextBridge.exposeInMainWorld("rfDesktop", {
  listSources: () => ipcRenderer.invoke("rf:list-sources"),
  chooseSource: (id) => ipcRenderer.invoke("rf:choose-source", id),
});
