/* Histórico, favoritos e downloads — o que o navegador guardou no PC. */
(function () {
  RF.pages = RF.pages || {};

  function filter(root, needle) {
    var text = String(needle || "").trim().toLowerCase();
    root.querySelectorAll(".row").forEach(function (row) {
      row.hidden = Boolean(text) && row.textContent.toLowerCase().indexOf(text) < 0;
    });
  }

  /* ── histórico ──────────────────────────────────────────────────────── */

  RF.pages.historico = {
    title: "Histórico",
    icon: "clock",

    render: function () {
      var items = RF.store.history();
      var head = RF.ui.head(
        "histórico",
        "Onde você esteve",
        items.length
          ? items.length + " páginas guardadas neste PC, agrupadas por dia."
          : "Nada guardado ainda — cada site aberto entra aqui.",
        items.length ? '<button class="btn danger small" data-clear>Limpar histórico</button>' : ""
      );

      if (!items.length) {
        return (
          '<div class="page-in">' +
          head +
          RF.ui.empty(
            "clock",
            "O histórico está vazio",
            "Abra qualquer site e ele aparece aqui, com hora e dia.",
            '<button class="btn small" data-go="diretorio">Ver o diretório</button>'
          ) +
          "</div>"
        );
      }

      var days = [];
      var map = {};
      items.forEach(function (item) {
        var label = RF.dayLabel(item.at);
        if (!map[label]) {
          map[label] = [];
          days.push(label);
        }
        map[label].push(item);
      });

      var body = days
        .map(function (label) {
          var rows = map[label]
            .map(function (item) {
              return RF.ui.row({
                url: item.url,
                title: item.title,
                note: item.host,
                meta: new Date(item.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
                actions:
                  '<button class="ibtn" data-remove data-key="' +
                  RF.ui.esc(item.url) +
                  '" data-at="' +
                  item.at +
                  '" title="Remover do histórico">' +
                  RF.icon("trash", 15) +
                  "</button>",
              });
            })
            .join("");
          return (
            '<div class="sec-head" style="margin-top: 22px"><h2>' +
            RF.ui.esc(label) +
            '</h2><span class="note">' +
            map[label].length +
            "</span></div>" +
            '<div class="rows">' +
            rows +
            "</div>"
          );
        })
        .join("");

      return (
        '<div class="page-in">' +
        head +
        '<div class="field"><input class="input" id="hist-q" placeholder="Buscar no histórico…" spellcheck="false" /></div>' +
        body +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      var search = root.querySelector("#hist-q");
      if (search) search.addEventListener("input", function () { filter(root, search.value); });

      root.querySelectorAll("[data-remove]").forEach(function (button) {
        button.addEventListener("click", function (event) {
          event.stopPropagation();
          RF.store.removeVisit(button.getAttribute("data-key"), Number(button.getAttribute("data-at")));
          ctx.rerender();
        });
      });

      var clear = root.querySelector("[data-clear]");
      if (clear) {
        clear.addEventListener("click", function () {
          if (!window.confirm("Apagar todo o histórico deste PC?")) return;
          RF.store.clearHistory();
          ctx.toast("Histórico apagado");
          ctx.rerender();
        });
      }

      root.querySelectorAll("[data-go]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.goPage(button.getAttribute("data-go"));
        });
      });
    },
  };

  /* ── favoritos ──────────────────────────────────────────────────────── */

  RF.pages.favoritos = {
    title: "Favoritos",
    icon: "star",

    render: function () {
      var items = RF.store.favorites();
      var head = RF.ui.head(
        "favoritos",
        "Os seus atalhos",
        items.length ? items.length + " sites guardados." : "Guarde um site pela estrela ao lado do endereço.",
        items.length ? '<button class="btn danger small" data-clear>Limpar favoritos</button>' : ""
      );

      if (!items.length) {
        return (
          '<div class="page-in">' +
          head +
          RF.ui.empty(
            "star",
            "Nenhum favorito ainda",
            "Com um site aberto, toque na estrela da barra de endereço — ele passa a morar aqui.",
            '<button class="btn small" data-go="inicio">Voltar ao início</button>'
          ) +
          "</div>"
        );
      }

      var body =
        '<div class="rows">' +
        items
          .map(function (item) {
            return RF.ui.row({
              url: item.url,
              title: item.title,
              note: item.host,
              meta: RF.timeAgo(item.at),
              actions:
                '<button class="ibtn" data-remove data-key="' +
                RF.ui.esc(item.url) +
                '" title="Tirar dos favoritos">' +
                RF.icon("trash", 15) +
                "</button>",
            });
          })
          .join("") +
        "</div>";

      return (
        '<div class="page-in">' +
        head +
        '<div class="field"><input class="input" id="fav-q" placeholder="Buscar nos favoritos…" spellcheck="false" /></div>' +
        body +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      var search = root.querySelector("#fav-q");
      if (search) search.addEventListener("input", function () { filter(root, search.value); });

      root.querySelectorAll("[data-remove]").forEach(function (button) {
        button.addEventListener("click", function (event) {
          event.stopPropagation();
          RF.store.removeFavorite(button.getAttribute("data-key"));
          ctx.toast("Removido dos favoritos");
          ctx.rerender();
        });
      });

      var clear = root.querySelector("[data-clear]");
      if (clear) {
        clear.addEventListener("click", function () {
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
    },
  };

  /* ── downloads ──────────────────────────────────────────────────────── */

  var LABELS = {
    progressing: "Baixando…",
    completed: "Concluído",
    cancelled: "Cancelado",
    interrupted: "Interrompido",
  };

  RF.pages.downloads = {
    title: "Downloads",
    icon: "download",

    render: function (ctx) {
      var items = ctx.downloads();
      var head = RF.ui.head(
        "downloads",
        "O que você baixou",
        "Os arquivos vão para a pasta Downloads do Windows. O navegador mostra aqui o que está a caminho.",
        '<span class="badge">' + items.length + " itens</span>"
      );

      if (!items.length) {
        return (
          '<div class="page-in">' +
          head +
          RF.ui.empty(
            "download",
            "Nada baixado ainda",
            "Ao baixar um arquivo em qualquer site, ele aparece aqui com o progresso e o atalho para a pasta.",
            ""
          ) +
          "</div>"
        );
      }

      var body = items
        .map(function (item) {
          var percent = item.total ? Math.min(100, Math.round((item.received / item.total) * 100)) : 0;
          var size = item.total
            ? Math.round(item.total / 1024) + " KB" + (item.total > 1048576 ? " · " + (item.total / 1048576).toFixed(1) + " MB" : "")
            : "";
          return (
            '<div class="dl">' +
            RF.ui.fav("", item.name) +
            '<div class="dl-main"><b>' +
            RF.ui.esc(item.name) +
            "</b><small>" +
            RF.ui.esc((LABELS[item.state] || item.state || "") + (size ? " · " + size : "")) +
            "</small>" +
            (item.state === "progressing"
              ? '<div class="bar"><div class="bar-fill" style="width: ' + percent + '%"></div></div>'
              : "") +
            "</div>" +
            (item.path
              ? '<button class="btn small" data-reveal="' + RF.ui.esc(item.path) + '">Abrir pasta</button>'
              : "") +
            "</div>"
          );
        })
        .join("");

      return '<div class="page-in">' + head + body + "</div>";
    },

    bind: function (root, ctx) {
      root.querySelectorAll("[data-reveal]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.reveal(button.getAttribute("data-reveal"));
        });
      });
    },
  };
})();