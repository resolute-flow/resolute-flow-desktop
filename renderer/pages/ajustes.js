/* Configurações e Sobre: o que dá para ajustar e o que este app é. */
(function () {
  RF.pages = RF.pages || {};

  RF.pages.configuracoes = {
    title: "Configurações",
    icon: "settings",

    render: function (ctx) {
      var settings = RF.store.settings();

      var swatches = RF.store.ACCENTS.map(function (accent) {
        return (
          '<button class="swatch' +
          (accent.id === settings.accent ? " on" : "") +
          '" data-accent="' +
          accent.id +
          '" title="' +
          RF.ui.esc(accent.label) +
          '" aria-label="' +
          RF.ui.esc(accent.label) +
          '" style="background: linear-gradient(145deg, ' +
          accentColor(accent.id, 66) +
          ", " +
          accentColor(accent.id, 50) +
          ')"></button>'
        );
      }).join("");

      var engines = RF.store.ENGINES.map(function (engine) {
        return (
          '<option value="' +
          engine.id +
          '"' +
          (engine.id === settings.engine ? " selected" : "") +
          ">" +
          RF.ui.esc(engine.label) +
          "</option>"
        );
      }).join("");

      return (
        '<div class="page-in">' +
        RF.ui.head(
          "ajustes",
          "Configurações",
          "O navegador é seu: a cor do acento, o motor de busca e o que fica guardado neste PC.",
          '<span class="badge">v' + RF.ui.esc(ctx.version) + "</span>"
        ) +

        '<div class="panel"><div class="panel-head"><b>Aparência</b></div><div class="panel-body">' +
        '<div class="setting-row"><div class="setting-text"><b>Cor do acento</b><small>Vale para o trilho, as abas e todos os detalhes</small></div>' +
        '<div class="swatches">' + swatches + "</div></div>" +
        '<div class="setting-row"><div class="setting-text"><b>Efeitos</b><small>Luz de fundo e brilho nas transições</small></div>' +
        '<button class="switch' + (settings.fx === false ? "" : " on") + '" data-fx-toggle aria-label="Efeitos"></button></div>' +
        "</div></div>" +

        '<div class="panel" style="margin-top: 14px"><div class="panel-head"><b>Busca</b></div><div class="panel-body">' +
        '<div class="setting-row"><div class="setting-text"><b>Motor de busca</b><small>Usado quando você digita uma frase na barra de endereço</small></div>' +
        '<select class="select" id="cfg-engine" style="max-width: 210px">' + engines + "</select></div>" +
        "</div></div>" +

        '<div class="panel" style="margin-top: 14px"><div class="panel-head"><b>Dados neste PC</b></div><div class="panel-body">' +
        '<div class="setting-row"><div class="setting-text"><b>Histórico</b><small>' +
        RF.store.history().length +
        " páginas guardadas</small></div>" +
        '<button class="btn danger small" data-clear-history>Apagar histórico</button></div>' +
        '<div class="setting-row"><div class="setting-text"><b>Favoritos</b><small>' +
        RF.store.favorites().length +
        " sites guardados</small></div>" +
        '<button class="btn danger small" data-clear-favorites>Apagar favoritos</button></div>' +
        '<p class="note" style="margin-top: 10px">Histórico, favoritos e preferências ficam só neste computador. A conta é do site.</p>' +
        "</div></div>" +

        '<div class="panel" style="margin-top: 14px"><div class="panel-head"><b>Este app</b></div><div class="panel-body">' +
        '<div class="setting-row"><div class="setting-text"><b>ResoluteFlow ' +
        RF.ui.esc(ctx.version) +
        "</b><small>Windows · " +
        RF.ui.esc(ctx.native ? "janela própria" : "pré-visualização") +
        "</small></div>" +
        '<div class="chips">' +
        '<button class="btn small" data-go="sobre">Sobre</button>' +
        '<button class="btn small" data-external="' + RF.RELEASE_EXE + '">Baixar o App</button>' +
        "</div></div>" +
        "</div></div>" +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      root.querySelectorAll("[data-accent]").forEach(function (button) {
        button.addEventListener("click", function () {
          RF.store.saveSettings({ accent: button.getAttribute("data-accent") });
          ctx.applySettings();
          root.querySelectorAll("[data-accent]").forEach(function (other) {
            other.classList.toggle("on", other === button);
          });
          ctx.toast("Acento atualizado");
        });
      });

      var fx = root.querySelector("[data-fx-toggle]");
      if (fx) {
        fx.addEventListener("click", function () {
          var next = !(RF.store.settings().fx === false);
          RF.store.saveSettings({ fx: next });
          ctx.applySettings();
          fx.classList.toggle("on", next);
        });
      }

      var engine = root.querySelector("#cfg-engine");
      if (engine) {
        engine.addEventListener("change", function () {
          RF.store.saveSettings({ engine: engine.value });
          ctx.toast("Motor de busca: " + RF.store.engine().label);
        });
      }

      var clearHistory = root.querySelector("[data-clear-history]");
      if (clearHistory) {
        clearHistory.addEventListener("click", function () {
          if (!window.confirm("Apagar todo o histórico deste PC?")) return;
          RF.store.clearHistory();
          ctx.toast("Histórico apagado");
          ctx.rerender();
        });
      }

      var clearFavorites = root.querySelector("[data-clear-favorites]");
      if (clearFavorites) {
        clearFavorites.addEventListener("click", function () {
          if (!window.confirm("Apagar todos os favoritos deste PC?")) return;
          RF.store.clearFavorites();
          ctx.toast("Favoritos apagados");
          ctx.rerender();
        });
      }

      root.querySelectorAll("[data-go]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.goPage(button.getAttribute("data-go"));
        });
      });

      root.querySelectorAll("[data-external]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.external(button.getAttribute("data-external"));
        });
      });
    },
  };

  RF.pages.sobre = {
    title: "Sobre",
    icon: "info",

    render: function (ctx) {
      var shortcuts = [
        ["Ctrl T", "Nova aba"],
        ["Ctrl W", "Fechar a aba"],
        ["Ctrl L ou Ctrl K", "Ir para a barra de endereço"],
        ["F5", "Recarregar a página"],
        ["Ctrl Shift R", "Recarregar sem cache"],
        ["Ctrl + / Ctrl −", "Aumentar e diminuir o zoom"],
        ["F12", "Ferramentas do desenvolvedor"],
      ];

      return (
        '<div class="page-in">' +
        RF.ui.head("sobre", "ResoluteFlow", "Um navegador inteiro, escrito para o Windows — com a sua conta do site em todos os lugares.") +

        '<div class="account-card">' +
        '<span class="avatar lg" style="background: var(--panel-2)">' + RF.mark(34) + "</span>" +
        '<div class="who"><b>ResoluteFlow ' + RF.ui.esc(ctx.version) + "</b>" +
        "<small>Electron " + RF.ui.esc(ctx.chrome || "") + " · Chromium " + RF.ui.esc(ctx.chrome || "") + "</small></div>" +
        '<div class="page-actions">' +
        '<button class="btn" data-external="' + RF.SITE + '">' + RF.icon("globe", 15) + "Site</button>" +
        '<button class="btn" data-external="' + RF.RELEASE + '">' + RF.icon("download", 15) + "Versões</button>" +
        "</div></div>" +

        '<div class="sec"><div class="sec-head"><h2>Como este navegador é feito</h2></div>' +
        '<div class="steps">' +
        step("01", "A moldura é código próprio", "Trilho, abas, endereço, diretório e ferramentas são HTML, CSS e JavaScript guardados dentro do .exe.") +
        step("02", "Cada site é uma página de verdade", "O Chromium do Electron desenha cada aba em um processo separado — nada de iframe, nada de site recusado.") +
        step("03", "A conta é a do site", "O login acontece no ResoluteFlow e o navegador recebe só nome, endereço e e-mail.") +
        "</div></div>" +

        '<div class="panel" style="margin-top: 20px"><div class="panel-head"><b>Atalhos</b></div><div class="panel-body">' +
        shortcuts
          .map(function (pair) {
            return (
              '<div class="setting-row"><div class="setting-text"><b>' +
              RF.ui.esc(pair[1]) +
              "</b></div><span class=\"kbd\">" +
              RF.ui.esc(pair[0]) +
              "</span></div>"
            );
          })
          .join("") +
        "</div></div>" +

        '<p class="note" style="margin-top: 20px">Feito para Windows. Histórico, favoritos e preferências ficam neste PC; a conta e os sites publicados ficam no ResoluteFlow.</p>' +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      root.querySelectorAll("[data-external]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.external(button.getAttribute("data-external"));
        });
      });
    },
  };

  function step(number, title, text) {
    return (
      '<div class="step"><span>' +
      RF.ui.esc(number) +
      "</span><b>" +
      RF.ui.esc(title) +
      "</b><p>" +
      RF.ui.esc(text) +
      "</p></div>"
    );
  }

  /* a cor do acento de cada opção, para a amostra nas configurações */
  function accentColor(id, lightness) {
    var hue = { azul: 210, ciano: 186, violeta: 266, lima: 96, ambar: 38, carmim: 344 }[id] || 210;
    return "hsl(" + hue + " 100% " + lightness + "%)";
  }
})();