const { contextBridge, ipcRenderer } = require("electron");

/* Marca a janela nativa para a interface: com ela, o ResoluteFlow desenha os
   sites com o Chromium dentro da própria janela, em vez de tentar incorporar
   por iframe (que os sites bloqueiam). Nada aqui pode falhar: se a ponte não
   subir, o site voltaria a usar iframe. */
const versions = (typeof process !== "undefined" && process.versions) || {};

contextBridge.exposeInMainWorld("rfDesktop", {
  native: true,
  version: String(versions.electron || ""),
  chrome: String(versions.chrome || ""),

  /* Teclas do app (F5, Ctrl+R, atalhos do menu) chegam aqui e a interface
     recarrega só a aba aberta — a janela nunca recarrega como uma página. */
  onAction(callback) {
    const handler = (_event, action) => {
      try {
        callback(action);
      } catch {
        /* a interface ainda não montou: a tecla simplesmente não faz nada */
      }
    };
    ipcRenderer.on("rf:action", handler);
    return () => ipcRenderer.removeListener("rf:action", handler);
  },
});