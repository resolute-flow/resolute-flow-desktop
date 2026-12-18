/* Iniciador do app de PC do ResoluteFlow.
   Compilado com: deno compile --target x86_64-pc-windows-msvc --no-terminal --icon icon.ico -A -o ResoluteFlow.exe launcher.js
   Abre o site numa janela própria (modo app do Edge/Chrome), sem console e sem
   depender de Node.js. Se não houver Edge nem Chrome, abre no navegador padrão. */

const APP_URL = "https://resoluteflow.base44.app/?desktop=1";

function isFile(path) {
  try {
    return Deno.statSync(path).isFile;
  } catch {
    return false;
  }
}

const env = Deno.env.toObject();
const roots = [env["ProgramFiles(x86)"], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean);

const candidates = [];
for (const root of roots) {
  candidates.push(`${root}\\Microsoft\\Edge\\Application\\msedge.exe`);
  candidates.push(`${root}\\Google\\Chrome\\Application\\chrome.exe`);
}

const browser = candidates.find(isFile);

function launch(command, args) {
  try {
    const child = new Deno.Command(command, {
      args,
      stdin: "null",
      stdout: "null",
      stderr: "null",
    }).spawn();
    child.unref();
  } catch {
    // sem navegador encontrado: o sistema decide
  }
}

if (browser) {
  launch(browser, [`--app=${APP_URL}`, "--window-size=1400,900", "--no-first-run"]);
} else {
  launch("cmd.exe", ["/c", "start", "", APP_URL]);
}