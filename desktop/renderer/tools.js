/* As ferramentas do navegador, exatamente as do site e na mesma ordem: texto,
   web e código, números, geradores e os apps do sistema. Tudo roda no próprio
   PC, sem internet e sem enviar nada para fora. */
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

/* ── as ferramentas, na mesma família e na mesma ordem do site ───────────── */

(function () {
  var esc = function (value) {
    return RF.ui.esc(value);
  };

  var num = function (value, fallback) {
    var parsed = Number(String(value == null ? "" : value).replace(",", "."));
    return isFinite(parsed) ? parsed : fallback == null ? 0 : fallback;
  };

  var dec = function (value, digits) {
    return Number(value || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: digits == null ? 2 : digits,
      maximumFractionDigits: digits == null ? 2 : digits,
    });
  };

  var money = function (value) {
    return "R$ " + dec(value);
  };

  var unique = function (list) {
    var seen = {};
    return list.filter(function (item) {
      if (seen[item]) return false;
      seen[item] = true;
      return true;
    });
  };

  var LENGTHS = { mm: 0.001, cm: 0.01, m: 1, km: 1000, polegada: 0.0254, pe: 0.3048, jarda: 0.9144, milha: 1609.344 };
  var MASSES = { mg: 1e-6, g: 0.001, kg: 1, tonelada: 1000, libra: 0.45359237, onca: 0.0283495231 };
  var TEMPS = { celsius: "Celsius", fahrenheit: "Fahrenheit", kelvin: "Kelvin" };

  var convert = function (value, from, to, table) {
    var factor = table[from];
    var target = table[to];
    if (!factor || !target) return 0;
    return (value * factor) / target;
  };

  function hslToHex(h, s, l) {
    var a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    var channel = function (n) {
      var k = (n + h / 30) % 12;
      var color = l / 100 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
      return Math.round(255 * color)
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + channel(0) + channel(8) + channel(4).toUpperCase();
  }

  /* ── construtores: um só corpo para cada família de ferramenta ─────────── */

  function textTool(id, name, desc, run) {
    return {
      id: id,
      name: name,
      desc: desc,
      kind: "text",
      icon: "text",
      run: run,
      render: function () {
        return (
          '<p class="tool-title">' + esc(name) + "</p>" +
          '<p class="tool-sub">' + esc(desc) + "</p>" +
          '<div class="field"><label>Seu texto</label>' +
          '<textarea class="textarea" id="tx-in" placeholder="Cole ou escreva aqui…"></textarea></div>' +
          '<div class="chips">' +
          '<button class="chip" data-copy>Copiar resultado</button>' +
          '<button class="chip" data-clear>Limpar</button>' +
          "</div>" +
          '<div class="divider"></div>' +
          '<div class="out" id="tx-out">—</div>'
        );
      },
      bind: function (root, ctx) {
        var input = root.querySelector("#tx-in");
        var out = root.querySelector("#tx-out");

        function refresh() {
          var value = input.value;
          if (!value) {
            out.textContent = "—";
            return;
          }
          var result;
          try {
            result = run(value);
          } catch (e) {
            result = "Não foi possível calcular.";
          }
          out.textContent = result === "" || result == null ? "—" : result;
        }

        input.addEventListener("input", refresh);
        root.querySelector("[data-copy]").addEventListener("click", function () {
          RF.toolkit.copy(out.textContent === "—" ? "" : out.textContent);
          ctx.toast("Resultado copiado");
        });
        root.querySelector("[data-clear]").addEventListener("click", function () {
          input.value = "";
          refresh();
          input.focus();
        });
        refresh();
      },
    };
  }

  function formTool(id, name, desc, fields, action, compute) {
    return {
      id: id,
      name: name,
      desc: desc,
      kind: "form",
      icon: "calc",
      fields: fields,
      action: action,
      compute: compute,
      render: function () {
        var body = fields
          .map(function (field) {
            var fieldId = "f-" + field.key;
            var label = "<label>" + esc(field.label) + "</label>";

            if (field.type === "select") {
              return (
                '<div class="field">' + label +
                '<select class="select" id="' + fieldId + '">' +
                field.options
                  .map(function (option) {
                    return (
                      '<option value="' + esc(option) + '"' +
                      (option === field.value ? " selected" : "") + ">" + esc(option) + "</option>"
                    );
                  })
                  .join("") +
                "</select></div>"
              );
            }

            if (field.type === "checkbox") {
              return (
                '<div class="field">' + label +
                '<button class="chip' + (field.value ? " on" : "") + '" data-check="' + field.key + '">' +
                (field.value ? "Sim" : "Não") + "</button></div>"
              );
            }

            var type = field.type === "date" ? "date" : field.type === "text" ? "text" : "number";
            return (
              '<div class="field">' + label +
              '<input class="input" id="' + fieldId + '" type="' + type + '" value="' + esc(field.value) + '"' +
              (field.step != null ? ' step="' + field.step + '"' : "") +
              (field.min != null ? ' min="' + field.min + '"' : "") +
              (field.max != null ? ' max="' + field.max + '"' : "") +
              " /></div>"
            );
          })
          .join("");

        return (
          '<p class="tool-title">' + esc(name) + "</p>" +
          '<p class="tool-sub">' + esc(desc) + "</p>" +
          '<div class="tool-grid">' + body + "</div>" +
          '<div class="chips" style="margin-top: 12px">' +
          '<button class="btn primary" data-run>' + esc(action) + "</button>" +
          '<button class="chip" data-copy>Copiar</button>' +
          "</div>" +
          '<div class="out" id="f-out" style="margin-top: 12px">—</div>'
        );
      },
      bind: function (root, ctx) {
        var out = root.querySelector("#f-out");
        var checks = {};

        fields.forEach(function (field) {
          if (field.type === "checkbox") checks[field.key] = Boolean(field.value);
        });

        root.querySelectorAll("[data-check]").forEach(function (button) {
          button.addEventListener("click", function () {
            var key = button.getAttribute("data-check");
            checks[key] = !checks[key];
            button.classList.toggle("on", checks[key]);
            button.textContent = checks[key] ? "Sim" : "Não";
          });
        });

        function values() {
          var map = {};
          fields.forEach(function (field) {
            if (field.type === "checkbox") {
              map[field.key] = checks[field.key];
              return;
            }
            var element = root.querySelector("#f-" + field.key);
            map[field.key] = element ? element.value : field.value;
          });
          return map;
        }

        function refresh() {
          var result;
          try {
            result = compute(values());
          } catch (e) {
            result = "Não foi possível calcular.";
          }
          out.textContent = result === "" || result == null ? "—" : result;
        }

        root.querySelector("[data-run]").addEventListener("click", function () {
          refresh();
          RF.sfx("toggle");
        });
        root.querySelector("[data-copy]").addEventListener("click", function () {
          RF.toolkit.copy(out.textContent === "—" ? "" : out.textContent);
          ctx.toast("Resultado copiado");
        });

        root.querySelectorAll(".input, .select").forEach(function (element) {
          element.addEventListener("input", refresh);
          element.addEventListener("change", refresh);
        });

        refresh();
      },
    };
  }

  function appTool(app) {
    return {
      id: app.id,
      name: app.name,
      desc: app.desc,
      kind: "app",
      icon: app.icon,
      route: app.route,
      render: function () {
        return (
          '<p class="tool-title">' + esc(app.name) + "</p>" +
          '<p class="tool-sub">' + esc(app.desc) + "</p>" +
          '<p class="note">roda em <b>' + esc(app.domain) + "</b>, com a sua conta do ResoluteFlow.</p>" +
          '<div class="chips" style="margin-top: 12px">' +
          '<button class="btn primary" data-app>Abrir ' + esc(app.name) + "</button>" +
          "</div>"
        );
      },
      bind: function (root, ctx) {
        root.querySelector("[data-app]").addEventListener("click", function () {
          /* a marca da janela embutida esconde a moldura do site: a aba mostra
             só o app, dentro do navegador */
          ctx.newTab(RF.SITE + app.route + "?embed=1");
        });
      },
    };
  }

  /* ── os apps do sistema ────────────────────────────────────────────────── */

  var APPS = [
    { id: "app-email", name: "E-mail", desc: "Caixa de entrada, envio e lixeira com endereço @Resolute.flow.", domain: "email.Resolute", route: "/apps/email", icon: "mail" },
    { id: "app-loja", name: "Web Store", desc: "A loja de extensões e apps do ResoluteFlow.", domain: "loja.Resolute", route: "/apps/loja", icon: "spark" },
    { id: "app-extensoes", name: "Extensões", desc: "As extensões instaladas no seu perfil, com ligar e desligar.", domain: "extensoes.Resolute", route: "/apps/extensoes", icon: "panel" },
    { id: "app-drive", name: "Drive", desc: "Documentos, planilhas, apresentações e pastas num lugar só.", domain: "drive.Resolute", route: "/apps/drive", icon: "folder" },
    { id: "app-documentos", name: "Documentos", desc: "Textos com salvamento automático no seu perfil.", domain: "documentos.Resolute", route: "/apps/documentos", icon: "file" },
    { id: "app-planilhas", name: "Planilhas", desc: "Tabelas com soma automática por coluna.", domain: "planilhas.Resolute", route: "/apps/planilhas", icon: "list" },
    { id: "app-apresentacoes", name: "Apresentações", desc: "Slides com modo de apresentação em tela cheia.", domain: "apresentacoes.Resolute", route: "/apps/apresentacoes", icon: "image" },
    { id: "app-agenda", name: "Agenda", desc: "Compromissos agrupados por dia, com horário e observação.", domain: "agenda.Resolute", route: "/apps/agenda", icon: "calendar" },
    { id: "app-notas", name: "Notas", desc: "Notas rápidas em cartões coloridos.", domain: "notas.Resolute", route: "/apps/notas", icon: "edit" },
    { id: "app-tarefas", name: "Tarefas", desc: "Lista de tarefas com prioridade, prazo e conclusão.", domain: "tarefas.Resolute", route: "/apps/tarefas", icon: "check" },
    { id: "app-contatos", name: "Contatos", desc: "Nomes, e-mails e telefones sempre à mão.", domain: "contatos.Resolute", route: "/apps/contatos", icon: "users" },
    { id: "app-fotos", name: "Fotos", desc: "Galeria das suas imagens, guardadas no seu perfil.", domain: "fotos.Resolute", route: "/apps/fotos", icon: "image" },
    { id: "app-musica", name: "Música", desc: "Sua biblioteca de áudio tocando aqui dentro.", domain: "musica.Resolute", route: "/apps/musica", icon: "play" },
  ];

  /* ── os grupos, na ordem do site ───────────────────────────────────────── */

  RF.toolGroups = [
    {
      id: "texto",
      label: "Texto",
      hint: "formatar, limpar, extrair",
      icon: "text",
      tools: [
        textTool("maiusculas", "Maiúsculas", "Todo o texto em caixa alta.", function (t) { return t.toUpperCase(); }),
        textTool("minusculas", "Minúsculas", "Todo o texto em caixa baixa.", function (t) { return t.toLowerCase(); }),
        textTool("titulo", "Capitalizar título", "Primeira letra de cada palavra em maiúscula.", function (t) {
          return t.replace(/\S+/g, function (word) {
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
          });
        }),
        textTool("inverter", "Inverter texto", "Espelha a ordem dos caracteres.", function (t) {
          return t.split("").reverse().join("");
        }),
        textTool("espacos", "Limpar espaços", "Remove espaços repetidos e sobrando nas pontas.", function (t) {
          return t.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim();
        }),
        textTool("vazias", "Remover linhas vazias", "Mantém apenas as linhas com conteúdo.", function (t) {
          return t.split("\n").filter(function (line) { return line.trim(); }).join("\n");
        }),
        textTool("duplicadas", "Remover duplicadas", "Uma linha de cada, mantendo a primeira.", function (t) {
          return unique(t.split("\n").map(function (line) { return line.trim(); })).join("\n");
        }),
        textTool("ordenar", "Ordenar linhas", "Ordem alfabética, uma linha por item.", function (t) {
          return t.split("\n").sort(function (a, b) { return a.localeCompare(b, "pt-BR"); }).join("\n");
        }),
        textTool("numerar", "Numerar linhas", "Coloca um número na frente de cada linha.", function (t) {
          return t.split("\n").map(function (line, index) { return index + 1 + ". " + line; }).join("\n");
        }),
        textTool("contar", "Contar texto", "Caracteres, palavras, linhas e tempo de leitura.", function (t) {
          var words = t.trim() ? t.trim().split(/\s+/).length : 0;
          var minutes = Math.max(1, Math.round(words / 200));
          return [
            "caracteres: " + t.length,
            "sem espaços: " + t.replace(/\s/g, "").length,
            "palavras: " + words,
            "linhas: " + (t ? t.split("\n").length : 0),
            "leitura: ~" + minutes + " min",
          ].join("\n");
        }),
        textTool("emails", "Extrair e-mails", "Lista só os endereços de e-mail encontrados.", function (t) {
          return unique(t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).join("\n");
        }),
        textTool("links", "Extrair links", "Lista só os endereços de páginas encontrados.", function (t) {
          return unique(t.match(/https?:\/\/[^\s<>"]+/g) || []).join("\n");
        }),
      ],
    },
    {
      id: "web",
      label: "Web e código",
      hint: "base64, url, json, slug",
      icon: "braces",
      tools: [
        textTool("b64cod", "Codificar Base64", "Transforma o texto em Base64.", function (t) {
          return RF.toolkit.toBase64(t);
        }),
        textTool("b64dec", "Decodificar Base64", "Volta do Base64 para o texto.", function (t) {
          try {
            return RF.toolkit.fromBase64(t.trim());
          } catch (e) {
            return "Isto não parece um Base64 válido.";
          }
        }),
        textTool("urlcod", "Codificar URL", "Deixa o texto seguro para usar em endereços.", function (t) {
          return encodeURIComponent(t);
        }),
        textTool("urldec", "Decodificar URL", "Desfaz a codificação de endereços.", function (t) {
          try {
            return decodeURIComponent(t.replace(/\+/g, " "));
          } catch (e) {
            return "Isto não parece uma URL codificada válida.";
          }
        }),
        textTool("slug", "Gerar slug", "Endereço curto: minúsculas, sem acento e com hífens.", function (t) {
          return t
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
        }),
        textTool("jsonformat", "Formatar JSON", "Deixa o JSON indentado e fácil de ler.", function (t) {
          try {
            return JSON.stringify(JSON.parse(t), null, 2);
          } catch (e) {
            return "JSON inválido. Confira vírgulas e aspas.";
          }
        }),
        textTool("jsonmin", "Minificar JSON", "Uma linha só, sem espaços.", function (t) {
          try {
            return JSON.stringify(JSON.parse(t));
          } catch (e) {
            return "JSON inválido. Confira vírgulas e aspas.";
          }
        }),
      ],
    },
    {
      id: "numeros",
      label: "Números",
      hint: "contas do dia a dia",
      icon: "calc",
      tools: [
        formTool(
          "porcentagem",
          "Porcentagem",
          "Quanto é X% e quanto sobra ou aumenta.",
          [
            { key: "valor", label: "Valor", type: "number", value: 250 },
            { key: "percentual", label: "Porcentagem (%)", type: "number", value: 15 },
          ],
          "Calcular",
          function (values) {
            var value = num(values.valor);
            var percent = num(values.percentual);
            var part = (value * percent) / 100;
            return [
              dec(percent) + "% de " + dec(value) + " = " + dec(part),
              "com aumento = " + dec(value + part),
              "com desconto = " + dec(value - part),
            ].join("\n");
          }
        ),
        formTool(
          "regra3",
          "Regra de três",
          "Resolve proporções: se A está para B, C está para…",
          [
            { key: "a", label: "A", type: "number", value: 8 },
            { key: "b", label: "B", type: "number", value: 24 },
            { key: "c", label: "C", type: "number", value: 15 },
          ],
          "Calcular",
          function (values) {
            var a = num(values.a);
            if (!a) return "O valor de A não pode ser zero.";
            return dec(values.b) + " × " + dec(values.c) + " ÷ " + dec(a) + " = " + dec((num(values.b) * num(values.c)) / a, 4);
          }
        ),
        formTool(
          "juros",
          "Juros compostos",
          "Quanto o dinheiro vira com juros por mês.",
          [
            { key: "capital", label: "Capital inicial (R$)", type: "number", value: 1000 },
            { key: "taxa", label: "Juros ao mês (%)", type: "number", value: 1 },
            { key: "meses", label: "Meses", type: "number", value: 12 },
          ],
          "Calcular",
          function (values) {
            var capital = num(values.capital);
            var rate = num(values.taxa) / 100;
            var months = Math.max(0, num(values.meses));
            var total = capital * Math.pow(1 + rate, months);
            return [
              "montante final: " + money(total),
              "juros ganhos: " + money(total - capital),
              "em " + months + " meses a " + dec(values.taxa) + "% ao mês",
            ].join("\n");
          }
        ),
        formTool(
          "imc",
          "IMC",
          "Índice de massa corporal e faixa.",
          [
            { key: "peso", label: "Peso (kg)", type: "number", value: 75 },
            { key: "altura", label: "Altura (m)", type: "number", value: 1.75, step: 0.01 },
          ],
          "Calcular",
          function (values) {
            var weight = num(values.peso);
            var height = num(values.altura);
            if (!height) return "Informe a altura em metros (ex.: 1,75).";
            var imc = weight / (height * height);
            var faixa = imc < 18.5 ? "abaixo do peso" : imc < 25 ? "peso normal" : imc < 30 ? "sobrepeso" : "obesidade";
            return "IMC " + dec(imc, 1) + " · " + faixa;
          }
        ),
        formTool(
          "conta",
          "Dividir a conta",
          "Quanto cada pessoa paga, com gorjeta.",
          [
            { key: "total", label: "Total (R$)", type: "number", value: 180 },
            { key: "pessoas", label: "Pessoas", type: "number", value: 4 },
            { key: "gorjeta", label: "Gorjeta (%)", type: "number", value: 10 },
          ],
          "Calcular",
          function (values) {
            var total = num(values.total);
            var people = Math.max(1, Math.round(num(values.pessoas, 1)));
            var tip = num(values.gorjeta) / 100;
            var withTip = total * (1 + tip);
            return [
              "total com gorjeta: " + money(withTip),
              "por pessoa: " + money(withTip / people),
              "gorjeta: " + money(total * tip),
            ].join("\n");
          }
        ),
        formTool(
          "comprimento",
          "Converter comprimento",
          "Milímetros, metros, milhas, pés e polegadas.",
          [
            { key: "valor", label: "Valor", type: "number", value: 1 },
            { key: "de", label: "De", type: "select", value: "km", options: Object.keys(LENGTHS) },
            { key: "para", label: "Para", type: "select", value: "m", options: Object.keys(LENGTHS) },
          ],
          "Converter",
          function (values) {
            return dec(values.valor, 4) + " " + values.de + " = " +
              dec(convert(num(values.valor), values.de, values.para, LENGTHS), 6) + " " + values.para;
          }
        ),
        formTool(
          "massa",
          "Converter massa",
          "Quilos, gramas, toneladas, libras e onças.",
          [
            { key: "valor", label: "Valor", type: "number", value: 1 },
            { key: "de", label: "De", type: "select", value: "kg", options: Object.keys(MASSES) },
            { key: "para", label: "Para", type: "select", value: "g", options: Object.keys(MASSES) },
          ],
          "Converter",
          function (values) {
            return dec(values.valor, 4) + " " + values.de + " = " +
              dec(convert(num(values.valor), values.de, values.para, MASSES), 6) + " " + values.para;
          }
        ),
        formTool(
          "temperatura",
          "Converter temperatura",
          "Celsius, Fahrenheit e Kelvin.",
          [
            { key: "valor", label: "Valor", type: "number", value: 30 },
            { key: "de", label: "De", type: "select", value: "celsius", options: Object.keys(TEMPS) },
            { key: "para", label: "Para", type: "select", value: "fahrenheit", options: Object.keys(TEMPS) },
          ],
          "Converter",
          function (values) {
            var value = num(values.valor);
            var celsius =
              values.de === "fahrenheit" ? ((value - 32) * 5) / 9 : values.de === "kelvin" ? value - 273.15 : value;
            var result =
              values.para === "fahrenheit" ? (celsius * 9) / 5 + 32 : values.para === "kelvin" ? celsius + 273.15 : celsius;
            return dec(value) + " " + TEMPS[values.de] + " = " + dec(result) + " " + TEMPS[values.para];
          }
        ),
        formTool(
          "idade",
          "Calcular idade",
          "Idade em anos, meses e dias.",
          [{ key: "nascimento", label: "Data de nascimento", type: "date", value: "2000-01-01" }],
          "Calcular",
          function (values) {
            var born = new Date(values.nascimento);
            if (isNaN(born.getTime())) return "Escolha uma data válida.";
            var now = new Date();
            var years = now.getFullYear() - born.getFullYear();
            var months = now.getMonth() - born.getMonth();
            var days = now.getDate() - born.getDate();
            if (days < 0) {
              months -= 1;
              days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
            }
            if (months < 0) {
              years -= 1;
              months += 12;
            }
            var totalDays = Math.floor((now - born) / 86400000);
            return years + " anos, " + months + " meses e " + days + " dias\ntotal de " + totalDays + " dias";
          }
        ),
        formTool(
          "datas",
          "Diferença entre datas",
          "Quantos dias, semanas e meses entre duas datas.",
          [
            { key: "inicio", label: "Data inicial", type: "date", value: "2026-01-01" },
            { key: "fim", label: "Data final", type: "date", value: "2026-12-31" },
          ],
          "Calcular",
          function (values) {
            var start = new Date(values.inicio);
            var end = new Date(values.fim);
            if (isNaN(start.getTime()) || isNaN(end.getTime())) return "Escolha as duas datas.";
            var days = Math.abs(Math.round((end - start) / 86400000));
            return [days + " dias", dec(days / 7, 1) + " semanas", dec(days / 30.44, 1) + " meses"].join("\n");
          }
        ),
      ],
    },
    {
      id: "geradores",
      label: "Geradores",
      hint: "senhas, sorteios e cores",
      icon: "spark",
      tools: [
        formTool(
          "senha",
          "Gerador de senha",
          "Senha forte na hora, sem enviar nada para fora.",
          [
            { key: "tamanho", label: "Tamanho", type: "number", value: 18, min: 6, max: 64 },
            { key: "simbolos", label: "Incluir símbolos", type: "checkbox", value: true },
          ],
          "Gerar senha",
          function (values) {
            var size = Math.min(64, Math.max(6, Math.round(num(values.tamanho, 18))));
            return RF.toolkit.randomPassword(size, true, true, Boolean(values.simbolos));
          }
        ),
        formTool("uuid", "Gerador de UUID", "Identificador único versão 4.", [], "Gerar UUID", function () {
          if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
          return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (char) {
            var random = (Math.random() * 16) | 0;
            var value = char === "x" ? random : (random & 0x3) | 0x8;
            return value.toString(16);
          });
        }),
        formTool(
          "aleatorio",
          "Número aleatório",
          "Sorteia um número inteiro no intervalo.",
          [
            { key: "min", label: "Mínimo", type: "number", value: 1 },
            { key: "max", label: "Máximo", type: "number", value: 100 },
          ],
          "Sortear",
          function (values) {
            var min = Math.ceil(num(values.min, 1));
            var max = Math.floor(num(values.max, 100));
            if (max < min) return "O máximo precisa ser maior que o mínimo.";
            return String(Math.floor(Math.random() * (max - min + 1)) + min);
          }
        ),
        formTool(
          "dado",
          "Rolar dados",
          "Dados de vários lados, com soma.",
          [
            { key: "lados", label: "Lados", type: "number", value: 6, min: 2, max: 100 },
            { key: "quantidade", label: "Quantos dados", type: "number", value: 2, min: 1, max: 20 },
          ],
          "Rolar",
          function (values) {
            var sides = Math.max(2, Math.round(num(values.lados, 6)));
            var count = Math.min(20, Math.max(1, Math.round(num(values.quantidade, 1))));
            var rolls = [];
            var total = 0;
            for (var i = 0; i < count; i++) {
              var roll = Math.floor(Math.random() * sides) + 1;
              rolls.push(roll);
              total += roll;
            }
            return rolls.join(" + ") + " = " + total;
          }
        ),
        formTool("moeda", "Cara ou coroa", "Uma jogada, sem enrolação.", [], "Jogar", function () {
          return Math.random() < 0.5 ? "Cara" : "Coroa";
        }),
        formTool(
          "sorteio",
          "Sortear nome",
          "Escolhe um item da sua lista.",
          [{ key: "lista", label: "Itens separados por vírgula", type: "text", value: "Ana, Bruno, Carla, Diego" }],
          "Sortear",
          function (values) {
            var items = String(values.lista || "")
              .split(",")
              .map(function (item) { return item.trim(); })
              .filter(Boolean);
            if (!items.length) return "Escreva pelo menos dois itens.";
            return items[Math.floor(Math.random() * items.length)];
          }
        ),
        formTool("paleta", "Paleta de cores", "Cinco cores que combinam, prontas para copiar.", [], "Gerar paleta", function () {
          var hue = Math.floor(Math.random() * 360);
          var colors = [];
          for (var i = 0; i < 5; i++) {
            colors.push(hslToHex((hue + i * 22) % 360, 68, Math.min(78, 42 + i * 7)));
          }
          return colors.join("  ");
        }),
      ],
    },
    {
      id: "sistema",
      label: "Sistema",
      hint: "apps do navegador",
      icon: "panel",
      tools: APPS.map(appTool),
    },
  ];

  RF.tools = RF.toolGroups.reduce(function (all, group) {
    return all.concat(
      group.tools.map(function (tool) {
        tool.group = group.id;
        tool.groupLabel = group.label;
        return tool;
      })
    );
  }, []);

  RF.toolById = function (id) {
    for (var i = 0; i < RF.tools.length; i++) if (RF.tools[i].id === id) return RF.tools[i];
    return RF.tools[0];
  };

  /* as mesmas ferramentas rápidas da nova aba do site, na mesma ordem */
  RF.quickTools = ["senha", "contar", "porcentagem", "jsonformat", "sorteio", "temperatura", "uuid", "slug"]
    .map(function (id) { return RF.toolById(id); })
    .filter(Boolean);
})();