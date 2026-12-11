/* As ferramentas que rodam dentro do navegador, sem internet: contas, texto,
   codificação, senhas, unidades, cores, JSON e resumo SHA-256. */
window.RF = window.RF || {};

/* ── contas ──────────────────────────────────────────────────────────────── */

RF.calc = (function () {
  function format(value) {
    if (value == null || !isFinite(value)) return "";
    var rounded = Math.round(value * 1e8) / 1e8;
    return rounded.toLocaleString("pt-BR", { maximumFractionDigits: 8 });
  }

  function evaluate(raw) {
    var text = String(raw || "").trim();
    if (!text || text.length > 160) return null;
    var clean = text.replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
    if (!/^[0-9\s.+\-*/()]+$/.test(clean)) return null;
    if (!/[0-9]/.test(clean)) return null;
    try {
      var value = Function('"use strict";return (' + clean + ")")();
      return typeof value === "number" && isFinite(value) ? value : null;
    } catch (e) {
      return null;
    }
  }

  var GROUPS = {
    comprimento: {
      label: "Comprimento",
      units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, pol: 0.0254, pe: 0.3048, jarda: 0.9144, milha: 1609.344 },
    },
    massa: {
      label: "Massa",
      units: { mg: 0.001, g: 1, kg: 1000, tonelada: 1000000, onca: 28.3495, libra: 453.592 },
    },
    dados: { label: "Dados", units: { kb: 0.001, mb: 1, gb: 1000, tb: 1000000 } },
    tempo: { label: "Tempo", units: { segundo: 1, minuto: 60, hora: 3600, dia: 86400, semana: 604800 } },
  };

  function temperature(value, from, to) {
    var celsius = from === "c" ? value : from === "f" ? ((value - 32) * 5) / 9 : value - 273.15;
    if (to === "c") return celsius;
    if (to === "f") return (celsius * 9) / 5 + 32;
    return celsius + 273.15;
  }

  /* "milhas" e "milha" são a mesma unidade: o plural não pode derrubar a conta */
  function lookup(units, name) {
    if (units[name] != null) return units[name];
    if (name.length > 3 && name.charAt(name.length - 1) === "s") {
      var singular = name.slice(0, -1);
      if (units[singular] != null) return units[singular];
    }
    return null;
  }

  function convert(value, from, to) {
    var a = String(from || "").toLowerCase();
    var b = String(to || "").toLowerCase();
    if (!a || !b) return null;
    if (a.length === 1 && b.length === 1 && "cfk".indexOf(a) >= 0 && "cfk".indexOf(b) >= 0) {
      return temperature(value, a, b);
    }
    var names = Object.keys(GROUPS);
    for (var i = 0; i < names.length; i++) {
      var units = GROUPS[names[i]].units;
      var source = lookup(units, a);
      var target = lookup(units, b);
      if (source != null && target != null) return (value * source) / target;
    }
    return null;
  }

  /* a resposta curta da caixa de busca: conta pronta ou conversão */
  function answer(raw) {
    var text = String(raw || "").trim();
    if (!text) return null;

    var math = evaluate(text);
    if (math != null) return { kind: "cálculo", value: format(math), plain: String(math) };

    var match = /^([\d.,]+)\s*([a-zçãéêíóôú]{1,10})\s+(?:em|para|pra|to)\s+([a-zçãéêíóôú]{1,10})$/i.exec(text);
    if (match) {
      var value = Number(match[1].replace(/\./g, "").replace(",", "."));
      if (isFinite(value)) {
        var result = convert(value, match[2], match[3]);
        if (result != null) {
          return {
            kind: "conversão",
            value: format(result) + " " + match[3].toLowerCase(),
            plain: String(result),
          };
        }
      }
    }
    return null;
  }

  return { evaluate: evaluate, format: format, convert: convert, answer: answer, GROUPS: GROUPS };
})();

/* ── utilidades das ferramentas ──────────────────────────────────────────── */

RF.toolkit = (function () {
  function toBase64(text) {
    var bytes = new TextEncoder().encode(String(text));
    var binary = "";
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function fromBase64(text) {
    var binary = atob(String(text).replace(/\s+/g, ""));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function randomPassword(size, useUpper, useNumbers, useSymbols) {
    var lower = "abcdefghijkmnopqrstuvwxyz";
    var upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    var numbers = "23456789";
    var symbols = "!@#$%&*?-_=+";
    var pool = lower + (useUpper ? upper : "") + (useNumbers ? numbers : "") + (useSymbols ? symbols : "");
    var bytes = new Uint32Array(size);
    crypto.getRandomValues(bytes);
    var out = "";
    for (var i = 0; i < size; i++) out += pool[bytes[i] % pool.length];
    return out;
  }

  function hexToRgb(hex) {
    var clean = String(hex || "").trim().replace(/^#/, "");
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
      hex: "#" + clean.toLowerCase(),
    };
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function copy(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    } catch (e) {
      /* cai no plano B */
    }
    var area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
    } catch (e) {
      /* sem cópia */
    }
    document.body.removeChild(area);
    return Promise.resolve();
  }

  return {
    toBase64: toBase64,
    fromBase64: fromBase64,
    randomPassword: randomPassword,
    hexToRgb: hexToRgb,
    rgbToHsl: rgbToHsl,
    copy: copy,
  };
})();

/* ── as ferramentas ──────────────────────────────────────────────────────── */

RF.tools = [
  {
    id: "texto",
    name: "Contador de texto",
    icon: "text",
    tagline: "Caracteres, palavras, linhas e tempo de leitura — com atalhos para transformar o texto.",
    render: function () {
      return (
        '<p class="tool-title">Contador de texto</p>' +
        '<p class="tool-sub">Cole o texto e veja o tamanho real dele. As transformações acontecem no próprio campo.</p>' +
        '<div class="field"><label>Seu texto</label>' +
        '<textarea class="textarea" id="tx-in" placeholder="Cole ou escreva aqui…"></textarea></div>' +
        '<div class="stats" id="tx-stats"></div>' +
        '<div class="chips">' +
        '<button class="chip" data-op="upper">MAIÚSCULAS</button>' +
        '<button class="chip" data-op="lower">minúsculas</button>' +
        '<button class="chip" data-op="title">Título</button>' +
        '<button class="chip" data-op="trim">Limpar espaços</button>' +
        '<button class="chip" data-op="copy">Copiar</button>' +
        "</div>"
      );
    },
    bind: function (root, ctx) {
      var input = root.querySelector("#tx-in");
      var stats = root.querySelector("#tx-stats");

      function refresh() {
        var text = input.value;
        var words = text.trim() ? text.trim().split(/\s+/).length : 0;
        var lines = text ? text.split(/\r?\n/).length : 0;
        var minutes = words ? Math.max(1, Math.round(words / 200)) : 0;
        stats.innerHTML =
          '<div class="stat"><b>' + text.length + "</b><small>caracteres</small></div>" +
          '<div class="stat"><b>' + words + "</b><small>palavras</small></div>" +
          '<div class="stat"><b>' + lines + "</b><small>linhas</small></div>" +
          '<div class="stat"><b>' + minutes + "</b><small>min de leitura</small></div>";
      }

      input.addEventListener("input", refresh);
      refresh();

      root.querySelectorAll("[data-op]").forEach(function (button) {
        button.addEventListener("click", function () {
          var op = button.getAttribute("data-op");
          if (op === "upper") input.value = input.value.toUpperCase();
          else if (op === "lower") input.value = input.value.toLowerCase();
          else if (op === "title") {
            input.value = input.value.toLowerCase().replace(/(^|\s)\S/g, function (letter) {
              return letter.toUpperCase();
            });
          } else if (op === "trim") {
            input.value = input.value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
          } else if (op === "copy") {
            RF.toolkit.copy(input.value);
            ctx.toast("Texto copiado");
            return;
          }
          refresh();
        });
      });
    },
  },

  {
    id: "base64",
    name: "Base64",
    icon: "braces",
    tagline: "Codifique qualquer texto em Base64 e volte dele sem perder acentos.",
    render: function () {
      return (
        '<p class="tool-title">Base64</p>' +
        '<p class="tool-sub">Serve para embutir texto em código, e-mail e URLs. Nada é enviado para fora.</p>' +
        '<div class="field"><label>Entrada</label><textarea class="textarea" id="b64-in" placeholder="Texto ou Base64…"></textarea></div>' +
        '<div class="chips"><button class="chip on" data-mode="code">Codificar</button><button class="chip" data-mode="decode">Decodificar</button><button class="chip" data-mode="copy">Copiar saída</button></div>' +
        '<div class="divider"></div><div class="out" id="b64-out">—</div>'
      );
    },
    bind: function (root, ctx) {
      var input = root.querySelector("#b64-in");
      var out = root.querySelector("#b64-out");
      var mode = "code";

      function run() {
        try {
          var text = input.value;
          out.textContent = mode === "code" ? RF.toolkit.toBase64(text) : RF.toolkit.fromBase64(text);
        } catch (e) {
          out.textContent = "Isto não parece ser Base64 válido.";
        }
      }

      input.addEventListener("input", run);
      root.querySelectorAll("[data-mode]").forEach(function (button) {
        button.addEventListener("click", function () {
          var next = button.getAttribute("data-mode");
          if (next === "copy") {
            RF.toolkit.copy(out.textContent || "");
            ctx.toast("Saída copiada");
            return;
          }
          mode = next;
          root.querySelectorAll("[data-mode]").forEach(function (other) {
            other.classList.toggle("on", other === button);
          });
          run();
        });
      });
      run();
    },
  },

  {
    id: "senha",
    name: "Gerador de senhas",
    icon: "key",
    tagline: "Senhas longas e aleatórias, geradas no seu PC com o gerador do sistema.",
    render: function () {
      return (
        '<p class="tool-title">Gerador de senhas</p>' +
        '<p class="tool-sub">Cada senha sai de números aleatórios do próprio Windows — nada é guardado.</p>' +
        '<div class="field"><label>Tamanho</label><input class="input" id="pw-size" type="range" min="8" max="48" value="20" /></div>' +
        '<div class="out result" id="pw-out" style="font-family: var(--mono); font-size: 16px; padding: 14px"></div>' +
        '<div class="chips" style="margin-top: 12px">' +
        '<button class="chip on" data-flag="upper">Maiúsculas</button>' +
        '<button class="chip on" data-flag="numbers">Números</button>' +
        '<button class="chip on" data-flag="symbols">Símbolos</button>' +
        "</div>" +
        '<div class="chips" style="margin-top: 10px">' +
        '<button class="btn primary" data-act="new">Gerar outra</button>' +
        '<button class="btn" data-act="copy">Copiar</button>' +
        "</div>"
      );
    },
    bind: function (root, ctx) {
      var out = root.querySelector("#pw-out");
      var size = root.querySelector("#pw-size");
      var flags = { upper: true, numbers: true, symbols: true };

      function generate() {
        out.textContent = RF.toolkit.randomPassword(
          Number(size.value),
          flags.upper,
          flags.numbers,
          flags.symbols
        );
      }

      root.querySelectorAll("[data-flag]").forEach(function (button) {
        button.addEventListener("click", function () {
          var flag = button.getAttribute("data-flag");
          flags[flag] = !flags[flag];
          button.classList.toggle("on", flags[flag]);
          generate();
        });
      });

      root.querySelectorAll("[data-act]").forEach(function (button) {
        button.addEventListener("click", function () {
          if (button.getAttribute("data-act") === "copy") {
            RF.toolkit.copy(out.textContent || "");
            ctx.toast("Senha copiada");
          } else {
            generate();
          }
        });
      });

      size.addEventListener("input", generate);
      generate();
    },
  },

  {
    id: "calculadora",
    name: "Calculadora",
    icon: "calc",
    tagline: "Contas rápidas com teclado na tela e histórico da última expressão.",
    render: function () {
      var keys = ["C", "(", ")", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "⌫", "="];
      return (
        '<p class="tool-title">Calculadora</p>' +
        '<p class="tool-sub">Aceita + − × ÷ e parênteses. A conta aparece enquanto você digita.</p>' +
        '<div class="out" id="cc-expr" style="min-height: 40px">0</div>' +
        '<div class="out result" id="cc-res" style="min-height: 40px; font-size: 24px">—</div>' +
        '<div class="tool-grid" style="grid-template-columns: repeat(4, 1fr); margin-top: 12px">' +
        keys
          .map(function (key) {
            return '<button class="btn" data-key="' + key + '" style="height: 38px">' + key + "</button>";
          })
          .join("") +
        "</div>"
      );
    },
    bind: function (root) {
      var exprEl = root.querySelector("#cc-expr");
      var resEl = root.querySelector("#cc-res");
      var expression = "";

      function refresh() {
        exprEl.textContent = expression || "0";
        var value = RF.calc.evaluate(expression);
        resEl.textContent = value == null ? "—" : RF.calc.format(value);
      }

      root.querySelectorAll("[data-key]").forEach(function (button) {
        button.addEventListener("click", function () {
          var key = button.getAttribute("data-key");
          if (key === "C") expression = "";
          else if (key === "⌫") expression = expression.slice(0, -1);
          else if (key === "=") {
            var value = RF.calc.evaluate(expression);
            if (value != null) expression = String(Math.round(value * 1e8) / 1e8);
          } else expression += key;
          refresh();
        });
      });

      refresh();
    },
  },

  {
    id: "unidades",
    name: "Conversor de unidades",
    icon: "ruler",
    tagline: "Comprimento, massa, dados e temperatura — do jeito que a busca responde.",
    render: function () {
      var groups = Object.keys(RF.calc.GROUPS);
      return (
        '<p class="tool-title">Conversor de unidades</p>' +
        '<p class="tool-sub">Escolha o tipo, digite o valor e veja a conversão imediata.</p>' +
        '<div class="chips" style="margin-bottom: 14px">' +
        groups
          .map(function (group, index) {
            return '<button class="chip' + (index === 0 ? " on" : "") + '" data-group="' + group + '">' + RF.calc.GROUPS[group].label + "</button>";
          })
          .join("") +
        "</div>" +
        '<div class="tool-grid">' +
        '<div class="field"><label>Valor</label><input class="input" id="un-value" value="1" /></div>' +
        '<div class="field"><label>De</label><select class="select" id="un-from"></select></div>' +
        '<div class="field"><label>Para</label><select class="select" id="un-to"></select></div>' +
        "</div>" +
        '<div class="out result" id="un-out">—</div>'
      );
    },
    bind: function (root) {
      var valueEl = root.querySelector("#un-value");
      var fromEl = root.querySelector("#un-from");
      var toEl = root.querySelector("#un-to");
      var outEl = root.querySelector("#un-out");
      var group = Object.keys(RF.calc.GROUPS)[0];

      function fill() {
        var units = Object.keys(RF.calc.GROUPS[group].units);
        fromEl.innerHTML = units.map(function (unit) { return '<option value="' + unit + '">' + unit + "</option>"; }).join("");
        toEl.innerHTML = fromEl.innerHTML;
        toEl.selectedIndex = Math.min(1, units.length - 1);
      }

      function run() {
        var value = Number(String(valueEl.value).replace(",", "."));
        var result = RF.calc.convert(value, fromEl.value, toEl.value);
        outEl.textContent = result == null || !isFinite(value) ? "—" : RF.calc.format(result) + " " + toEl.value;
      }

      root.querySelectorAll("[data-group]").forEach(function (button) {
        button.addEventListener("click", function () {
          group = button.getAttribute("data-group");
          root.querySelectorAll("[data-group]").forEach(function (other) {
            other.classList.toggle("on", other === button);
          });
          fill();
          run();
        });
      });

      [valueEl, fromEl, toEl].forEach(function (element) {
        element.addEventListener("input", run);
        element.addEventListener("change", run);
      });

      fill();
      run();
    },
  },

  {
    id: "cores",
    name: "Cores",
    icon: "palette",
    tagline: "Hex, RGB e HSL da mesma cor, com amostra grande para conferir.",
    render: function () {
      return (
        '<p class="tool-title">Cores</p>' +
        '<p class="tool-sub">Digite um código hex e receba as três notações prontas para colar.</p>' +
        '<div class="field"><label>Cor</label><input class="input" id="co-hex" value="#3b82f6" spellcheck="false" /></div>' +
        '<div class="color-preview" id="co-preview"></div>' +
        '<div class="out" id="co-out" style="margin-top: 12px">—</div>'
      );
    },
    bind: function (root) {
      var input = root.querySelector("#co-hex");
      var preview = root.querySelector("#co-preview");
      var out = root.querySelector("#co-out");

      function run() {
        var rgb = RF.toolkit.hexToRgb(input.value);
        if (!rgb) {
          preview.style.background = "transparent";
          out.textContent = "Escreva a cor como #3b82f6 (ou 3b82f6).";
          return;
        }
        var hsl = RF.toolkit.rgbToHsl(rgb.r, rgb.g, rgb.b);
        preview.style.background = rgb.hex;
        out.textContent =
          rgb.hex + "\nrgb(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ")\nhsl(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%)";
      }

      input.addEventListener("input", run);
      run();
    },
  },

  {
    id: "json",
    name: "JSON",
    icon: "braces",
    tagline: "Formate, minifique e descubra onde um JSON está quebrado.",
    render: function () {
      return (
        '<p class="tool-title">JSON</p>' +
        '<p class="tool-sub">Cole o conteúdo, formate com dois espaços ou deixe tudo em uma linha.</p>' +
        '<div class="field"><label>JSON</label><textarea class="textarea" id="js-in" spellcheck="false" placeholder=\'{"ola": "mundo"}\'></textarea></div>' +
        '<div class="chips"><button class="chip on" data-act="format">Formatar</button><button class="chip" data-act="minify">Minificar</button><button class="chip" data-act="copy">Copiar</button></div>' +
        '<div class="out" id="js-out" style="margin-top: 12px">—</div>'
      );
    },
    bind: function (root, ctx) {
      var input = root.querySelector("#js-in");
      var out = root.querySelector("#js-out");
      var last = "";

      function run(action) {
        try {
          var parsed = JSON.parse(input.value || "null");
          last = action === "minify" ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2);
          out.textContent = last;
        } catch (error) {
          out.textContent = "JSON inválido: " + error.message;
        }
      }

      root.querySelectorAll("[data-act]").forEach(function (button) {
        button.addEventListener("click", function () {
          var action = button.getAttribute("data-act");
          if (action === "copy") {
            RF.toolkit.copy(last);
            ctx.toast("JSON copiado");
            return;
          }
          run(action);
        });
      });

      run("format");
    },
  },

  {
    id: "hash",
    name: "Resumo SHA-256",
    icon: "shield",
    tagline: "A impressão digital de um texto, calculada aqui dentro.",
    render: function () {
      return (
        '<p class="tool-title">Resumo SHA-256</p>' +
        '<p class="tool-sub">Útil para conferir se um texto ou uma senha não mudou no caminho.</p>' +
        '<div class="field"><label>Texto</label><textarea class="textarea" id="hs-in" placeholder="Escreva ou cole…"></textarea></div>' +
        '<button class="btn primary" data-act="run">Calcular SHA-256</button>' +
        '<div class="out" id="hs-out" style="margin-top: 12px">—</div>'
      );
    },
    bind: function (root, ctx) {
      var input = root.querySelector("#hs-in");
      var out = root.querySelector("#hs-out");

      root.querySelector("[data-act]").addEventListener("click", function () {
        if (!window.crypto || !crypto.subtle) {
          out.textContent = "Este Windows não oferece o cálculo de resumo.";
          return;
        }
        crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.value)).then(function (buffer) {
          var bytes = Array.from(new Uint8Array(buffer));
          out.textContent = bytes.map(function (byte) { return byte.toString(16).padStart(2, "0"); }).join("");
        });
      });

      RF.toolkit.copy("").catch(function () {
        /* só para garantir que a cópia existe */
      });
    },
  },
];

RF.toolById = function (id) {
  for (var i = 0; i < RF.tools.length; i++) if (RF.tools[i].id === id) return RF.tools[i];
  return RF.tools[0];
};