/* Ferramentas do ResoluteFlow: contas e conversões feitas dentro do app, sem
   enviar nada para fora. Cada ferramenta sabe se desenhar e se ligar sozinha. */
window.RF = window.RF || {};

(function () {
  function copy(text, button) {
    try {
      navigator.clipboard.writeText(text);
      if (button) {
        var before = button.textContent;
        button.textContent = "Copiado";
        setTimeout(function () {
          button.textContent = before;
        }, 1200);
      }
    } catch (e) {
      /* área de transferência bloqueada */
    }
  }

  function field(id, label, value) {
    return (
      '<label class="field"><span>' + label + "</span>" +
      '<input id="' + id + '" type="text" spellcheck="false" value="' + (value || "") + '"/></label>'
    );
  }

  /* ── calculadora: avalia a expressão sem usar eval ─────────────────────── */
  function evaluate(source) {
    var text = String(source || "").replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
    var tokens = [];
    var i = 0;
    while (i < text.length) {
      var ch = text[i];
      if (ch === " ") {
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        var num = "";
        while (i < text.length && /[0-9.]/.test(text[i])) num += text[i++];
        tokens.push({ type: "num", value: parseFloat(num) });
        continue;
      }
      if ("+-*/^%()".indexOf(ch) >= 0) {
        tokens.push({ type: "op", value: ch });
        i++;
        continue;
      }
      throw new Error("Símbolo não reconhecido: " + ch);
    }

    var prec = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 3 };
    var output = [];
    var stack = [];
    var prev = null;
    for (var t = 0; t < tokens.length; t++) {
      var token = tokens[t];
      if (token.type === "num") {
        output.push(token);
      } else if (token.value === "(") {
        stack.push(token);
      } else if (token.value === ")") {
        while (stack.length && stack[stack.length - 1].value !== "(") output.push(stack.pop());
        if (!stack.length) throw new Error("Parêntese sem par");
        stack.pop();
      } else {
        var unary = (token.value === "-" || token.value === "+") && (!prev || (prev.type === "op" && prev.value !== ")"));
        if (unary) {
          /* menos solto na frente de um número: 0 - x */
          output.push({ type: "num", value: 0 });
          stack.push({ type: "op", value: token.value === "-" ? "-" : "+" });
        } else {
          while (stack.length && stack[stack.length - 1].value !== "(" && prec[stack[stack.length - 1].value] >= prec[token.value]) {
            output.push(stack.pop());
          }
          stack.push(token);
        }
      }
      prev = token;
    }
    while (stack.length) {
      var rest = stack.pop();
      if (rest.value === "(") throw new Error("Parêntese sem par");
      output.push(rest);
    }

    var values = [];
    output.forEach(function (item) {
      if (item.type === "num") {
        values.push(item.value);
        return;
      }
      var b = values.pop();
      var a = values.pop();
      if (a === undefined || b === undefined) throw new Error("Conta incompleta");
      if (item.value === "+") values.push(a + b);
      else if (item.value === "-") values.push(a - b);
      else if (item.value === "*") values.push(a * b);
      else if (item.value === "/") values.push(b === 0 ? NaN : a / b);
      else if (item.value === "%") values.push(a % b);
      else if (item.value === "^") values.push(Math.pow(a, b));
    });
    var result = values.pop();
    if (result === undefined || Number.isNaN(result)) throw new Error("Resultado inválido");
    return result;
  }

  var UNITS = {
    comprimento: { label: "Comprimento", units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, pol: 0.0254, pe: 0.3048, milha: 1609.344 } },
    massa: { label: "Massa", units: { mg: 0.000001, g: 0.001, kg: 1, t: 1000, lb: 0.45359237, oz: 0.028349523 } },
    temperatura: { label: "Temperatura", units: { "°C": 1, "°F": 1, K: 1 } },
    dados: { label: "Dados", units: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 } },
    tempo: { label: "Tempo", units: { s: 1, min: 60, h: 3600, dia: 86400, semana: 604800 } },
  };

  function convertTemp(value, from, to) {
    var celsius = from === "°C" ? value : from === "°F" ? ((value - 32) * 5) / 9 : value - 273.15;
    if (to === "°C") return celsius;
    if (to === "°F") return (celsius * 9) / 5 + 32;
    return celsius + 273.15;
  }

  RF.tools = [
    {
      id: "contador",
      name: "Contador de texto",
      hint: "palavras, caracteres e tempo de leitura",
      icon: "text",
      render: function () {
        return (
          '<label class="field"><span>Cole o texto</span>' +
          '<textarea id="tc-text" rows="9" spellcheck="false" placeholder="Escreva ou cole aqui…"></textarea></label>' +
          '<div class="stats" id="tc-out">' +
          '<div class="stat"><b>0</b><span>palavras</span></div>' +
          '<div class="stat"><b>0</b><span>caracteres</span></div>' +
          '<div class="stat"><b>0</b><span>linhas</span></div>' +
          '<div class="stat"><b>0</b><span>parágrafos</span></div>' +
          '<div class="stat"><b>0 min</b><span>leitura</span></div>' +
          "</div>"
        );
      },
      bind: function (root) {
        var input = root.querySelector("#tc-text");
        var out = root.querySelector("#tc-out");
        var update = function () {
          var text = input.value;
          var words = text.trim() ? text.trim().split(/\s+/).length : 0;
          var lines = text ? text.split(/\n/).length : 0;
          var paragraphs = text.trim() ? text.trim().split(/\n{2,}/).length : 0;
          var minutes = Math.max(words ? 1 : 0, Math.round(words / 200));
          out.innerHTML =
            '<div class="stat"><b>' + words + "</b><span>palavras</span></div>" +
            '<div class="stat"><b>' + text.length + "</b><span>caracteres</span></div>" +
            '<div class="stat"><b>' + lines + "</b><span>linhas</span></div>" +
            '<div class="stat"><b>' + paragraphs + "</b><span>parágrafos</span></div>" +
            '<div class="stat"><b>' + minutes + " min</b><span>leitura</span></div>";
        };
        input.addEventListener("input", update);
        update();
      },
    },
    {
      id: "caixa",
      name: "Caixa do texto",
      hint: "maiúsculas, minúsculas e título",
      icon: "case",
      render: function () {
        return (
          '<label class="field"><span>Texto</span><textarea id="cc-text" rows="7" spellcheck="false"></textarea></label>' +
          '<div class="row-actions">' +
          '<button class="btn" data-mode="upper">MAIÚSCULAS</button>' +
          '<button class="btn" data-mode="lower">minúsculas</button>' +
          '<button class="btn" data-mode="title">Título</button>' +
          '<button class="btn" data-mode="sentence">Frase</button>' +
          '<button class="btn ghost" id="cc-copy">Copiar</button>' +
          "</div>"
        );
      },
      bind: function (root) {
        var input = root.querySelector("#cc-text");
        root.querySelectorAll("[data-mode]").forEach(function (button) {
          button.addEventListener("click", function () {
            var mode = button.getAttribute("data-mode");
            var text = input.value;
            if (mode === "upper") input.value = text.toUpperCase();
            else if (mode === "lower") input.value = text.toLowerCase();
            else if (mode === "title")
              input.value = text.replace(/\S+/g, function (word) {
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
              });
            else
              input.value = text
                .toLowerCase()
                .replace(/(^\s*\w|[.!?]\s+\w)/g, function (match) {
                  return match.toUpperCase();
                });
          });
        });
        var copyBtn = root.querySelector("#cc-copy");
        copyBtn.addEventListener("click", function () {
          copy(input.value, copyBtn);
        });
      },
    },
    {
      id: "base64",
      name: "Base64",
      hint: "codificar e decodificar textos",
      icon: "code",
      render: function () {
        return (
          '<label class="field"><span>Texto</span><textarea id="b64-in" rows="6" spellcheck="false"></textarea></label>' +
          '<div class="row-actions">' +
          '<button class="btn" id="b64-enc">Codificar</button>' +
          '<button class="btn" id="b64-dec">Decodificar</button>' +
          '<button class="btn ghost" id="b64-copy">Copiar</button>' +
          "</div>" +
          '<label class="field"><span>Resultado</span><textarea id="b64-out" rows="6" spellcheck="false" readonly></textarea></label>'
        );
      },
      bind: function (root) {
        var input = root.querySelector("#b64-in");
        var out = root.querySelector("#b64-out");
        root.querySelector("#b64-enc").addEventListener("click", function () {
          try {
            out.value = btoa(unescape(encodeURIComponent(input.value)));
          } catch (e) {
            out.value = "Não foi possível codificar este texto.";
          }
        });
        root.querySelector("#b64-dec").addEventListener("click", function () {
          try {
            out.value = decodeURIComponent(escape(atob(input.value.trim())));
          } catch (e) {
            out.value = "Isto não parece ser um Base64 válido.";
          }
        });
        var copyBtn = root.querySelector("#b64-copy");
        copyBtn.addEventListener("click", function () {
          copy(out.value, copyBtn);
        });
      },
    },
    {
      id: "senha",
      name: "Gerador de senha",
      hint: "senhas fortes na hora",
      icon: "key",
      render: function () {
        return (
          '<div class="row-actions">' +
          '<label class="field inline"><span>Comprimento</span><input id="pw-len" type="number" min="6" max="64" value="18"/></label>' +
          '<label class="check"><input id="pw-upper" type="checkbox" checked/><span>Maiúsculas</span></label>' +
          '<label class="check"><input id="pw-num" type="checkbox" checked/><span>Números</span></label>' +
          '<label class="check"><input id="pw-sym" type="checkbox" checked/><span>Símbolos</span></label>' +
          "</div>" +
          '<div class="password" id="pw-out"></div>' +
          '<div class="row-actions"><button class="btn" id="pw-new">Gerar outra</button><button class="btn ghost" id="pw-copy">Copiar</button></div>'
        );
      },
      bind: function (root) {
        var out = root.querySelector("#pw-out");
        var lengthInput = root.querySelector("#pw-len");
        var make = function () {
          var length = Math.min(64, Math.max(6, Number(lengthInput.value) || 18));
          var chars = "abcdefghijkmnopqrstuvwxyz";
          if (root.querySelector("#pw-upper").checked) chars += "ABCDEFGHJKLMNPQRSTUVWXYZ";
          if (root.querySelector("#pw-num").checked) chars += "23456789";
          if (root.querySelector("#pw-sym").checked) chars += "!@#$%&*?-_=+";
          var bytes = new Uint32Array(length);
          crypto.getRandomValues(bytes);
          var text = "";
          for (var i = 0; i < length; i++) text += chars[bytes[i] % chars.length];
          out.textContent = text;
        };
        root.querySelector("#pw-new").addEventListener("click", make);
        var copyBtn = root.querySelector("#pw-copy");
        copyBtn.addEventListener("click", function () {
          copy(out.textContent, copyBtn);
        });
        lengthInput.addEventListener("change", make);
        make();
      },
    },
    {
      id: "calculadora",
      name: "Calculadora",
      hint: "contas com parênteses e potência",
      icon: "calc",
      render: function () {
        return (
          '<label class="field"><span>Expressão</span>' +
          '<input id="calc-in" type="text" spellcheck="false" placeholder="(1200 * 1.08) / 3 + 2^5" value="(1200 * 1.08) / 3 + 2^5"/></label>' +
          '<div class="result" id="calc-out"></div>' +
          '<p class="muted small">Aceita + − × ÷ % ^ e parênteses.</p>'
        );
      },
      bind: function (root) {
        var input = root.querySelector("#calc-in");
        var out = root.querySelector("#calc-out");
        var run = function () {
          try {
            var value = evaluate(input.value);
            out.textContent = String(Math.round(value * 1e10) / 1e10);
            out.removeAttribute("data-error");
          } catch (e) {
            out.textContent = e.message;
            out.setAttribute("data-error", "1");
          }
        };
        input.addEventListener("input", run);
        run();
      },
    },
    {
      id: "unidades",
      name: "Conversor de unidades",
      hint: "comprimento, massa, dados e mais",
      icon: "ruler",
      render: function () {
        var categories = Object.keys(UNITS)
          .map(function (key) {
            return '<option value="' + key + '">' + UNITS[key].label + "</option>";
          })
          .join("");
        return (
          '<div class="row-actions">' +
          '<label class="field inline"><span>Grandeza</span><select id="un-cat">' + categories + "</select></label>" +
          '<label class="field inline"><span>Valor</span><input id="un-value" type="text" value="1"/></label>' +
          '<label class="field inline"><span>De</span><select id="un-from"></select></label>' +
          '<label class="field inline"><span>Para</span><select id="un-to"></select></label>' +
          "</div>" +
          '<div class="result" id="un-out"></div>'
        );
      },
      bind: function (root) {
        var cat = root.querySelector("#un-cat");
        var from = root.querySelector("#un-from");
        var to = root.querySelector("#un-to");
        var value = root.querySelector("#un-value");
        var out = root.querySelector("#un-out");

        var fillUnits = function () {
          var units = Object.keys(UNITS[cat.value].units);
          var options = units
            .map(function (unit) {
              return '<option value="' + unit + '">' + unit + "</option>";
            })
            .join("");
          from.innerHTML = options;
          to.innerHTML = options;
          to.selectedIndex = Math.min(1, units.length - 1);
          run();
        };

        var run = function () {
          var number = parseFloat(String(value.value).replace(",", "."));
          if (Number.isNaN(number)) {
            out.textContent = "Digite um número";
            return;
          }
          var result;
          if (cat.value === "temperatura") {
            result = convertTemp(number, from.value, to.value);
          } else {
            var units = UNITS[cat.value].units;
            result = (number * units[from.value]) / units[to.value];
          }
          out.textContent = (Math.round(result * 1e6) / 1e6).toLocaleString("pt-BR") + " " + to.value;
        };

        cat.addEventListener("change", fillUnits);
        from.addEventListener("change", run);
        to.addEventListener("change", run);
        value.addEventListener("input", run);
        fillUnits();
      },
    },
  ];

  RF.toolById = function (id) {
    for (var i = 0; i < RF.tools.length; i++) if (RF.tools[i].id === id) return RF.tools[i];
    return null;
  };
})();