const { contextBridge } = require("electron");

/* Marca a janela nativa para a interface: com ela, o ResoluteFlow desenha os
   sites com o Chromium dentro da própria janela, em vez de tentar incorporar
   por iframe (que os sites bloqueiam). Nada aqui pode falhar: se a ponte não
   subir, o site voltaria a usar iframe. */
const versions = (typeof process !== "undefined" && process.versions) || {};

contextBridge.exposeInMainWorld("rfDesktop", {
  native: true,
  version: String(versions.electron || ""),
  chrome: String(versions.chrome || ""),
});