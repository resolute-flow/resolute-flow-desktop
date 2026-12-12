/* A nova aba, com o mesmo desenho da nova aba do site: a marca e a data, o
   relógio com o cumprimento, a busca grande, os atalhos, o canto de status e,
   abaixo, as seções de retomada, sites, favoritos e ferramentas. */
(function () {
  RF.pages = RF.pages || {};

  function link(label, page) {
    return (
      '<button class="link" data-go="' + page + '">' + RF.ui.esc(label) + " " + RF.icon("upRight", 12) + "</button>"
    );
  }

  function stat(icon, label, value) {
    return (
      '<div class="stat">' +
      RF.icon(icon, 14) +
      "<b>" + RF.ui.esc(value) + "</b>" +
      "<small>" + RF.ui.esc(label) + "</small>" +
      "</div>"
    );
  }

  function corner(ctx) {
    var downloads = ctx.downloads() || [];
    var running = downloads.filter(function (item) {
      return item.state === "progressing";
    }).length;

    var tips = [
      ["Ctrl T", "Abrir uma nova aba"],
      ["Ctrl L", "Ir para a barra de endereço"],
      ["Ctrl Shift R", "Recarregar sem cache"],
      ["F12", "Ferramentas do desenvolvedor"],
    ];

    return (
      '<aside class="corner" aria-label="Canto Resolute">' +
      '<div class="corner-head">' +
      RF.icon("spark", 15) +
      "<h2>Canto Resolute</h2>" +
      '<span class="live"><i></i> ao vivo</span>' +
      "</div>" +
      '<div class="corner-stats">' +
      stat("history", "no histórico", RF.store.history().length) +
      stat("star", "favoritos", RF.store.favorites().length) +
      stat("download", "downloads", running ? running + " ativo" : downloads.length) +
      stat("info", "versão", ctx.version) +
      "</div>" +
      '<div class="corner-actions">' +
      '<button class="corner-btn" data-go="diretorio">' + RF.icon("globe", 14) + " Abrir o diretório</button>" +
      '<button class="corner-btn" data-go="ferramentas">' + RF.icon("spark", 14) + " Ferramentas do navegador</button>" +
      "</div>" +
      '<div class="corner-tips">' +
      '<p class="tips-title">' + RF.icon("sparkles", 12) + " Dicas</p>" +
      '<ul class="tips">' +
      tips
        .map(function (tip) {
          return "<li><span>" + RF.ui.esc(tip[1]) + "</span><kbd>" + RF.ui.esc(tip[0]) + "</kbd></li>";
        })
        .join("") +
      "</ul>" +
      "</div>" +
      "</aside>"
    );
  }

  RF.pages.inicio = {
    title: "Nova aba",
    icon: "home",

    render: function (ctx) {
      var account = ctx.account();
      var recent = RF.store.history().slice(0, 6);
      var favorites = RF.store.favorites().slice(0, 5);
      var featured = RF.featured.slice(0, 12);
      var firstName = String(account.name || "").split(" ")[0];

      var recentBody = recent.length
        ? RF.ui.list(
            recent.map(function (item) {
              return RF.ui.row({ url: item.url, title: item.title, note: item.host, meta: RF.timeAgo(item.at) });
            })
          )
        : RF.ui.empty(
            "clock",
            "Nada por aqui ainda",
            "As páginas que você abrir aparecem nesta lista, prontas para voltar."
          );

      var favoritesBody = favorites.length
        ? RF.ui.list(
            favorites.map(function (item) {
              return RF.ui.row({ url: item.url, title: item.title, note: item.host });
            })
          )
        : RF.ui.empty(
            "star",
            "Sem favoritos ainda",
            "Toque na estrela da barra de endereço para guardar uma página aqui."
          );

      var featuredBody =
        '<div class="cards">' +
        featured
          .map(function (url) {
            return RF.ui.tile({ url: url, title: RF.nameFor(url), note: RF.host(url) });
          })
          .join("") +
        "</div>";

      /* as ferramentas rápidas, na mesma ordem da nova aba do site */
      var toolsBody =
        '<div class="quick-tools">' +
        RF.quickTools
          .map(function (tool) {
            return (
              '<button class="quick-tool" data-tool="' + tool.id + '">' +
              '<span class="qt-dot"></span>' +
              '<span class="qt-text"><b>' + RF.ui.esc(tool.name) + "</b>" +
              "<small>" + RF.ui.esc(tool.desc) + "</small></span>" +
              "</button>"
            );
          })
          .join("") +
        "</div>";

      return (
        '<div class="page-in">' +
        '<section class="hero">' +
        '<div class="hero-row">' +
        '<div class="hero-brand">' +
        RF.mark(40) +
        '<div class="leading">' +
        '<p class="brand-name">Resolute<i>Flow</i></p>' +
        '<p class="brand-sub">nova aba</p>' +
        "</div></div>" +
        '<p class="hero-date">' + RF.ui.esc(RF.today()) + "</p>" +
        "</div>" +

        '<div class="hero-grid">' +
        "<div>" +
        '<div class="clock-row">' +
        '<h1 class="clock" id="home-clock">' + RF.clock() + "</h1>" +
        '<p class="greeting">' + RF.greeting() +
        (firstName ? ', <b>' + RF.ui.esc(firstName) + "</b>" : "") +
        ".</p>" +
        "</div>" +

        '<form class="big-search" id="home-search" autocomplete="off">' +
        '<span class="halo" aria-hidden="true"></span>' +
        '<div class="wrap">' +
        RF.icon("search", 17) +
        '<input id="home-q" placeholder="Pesquise ou digite um endereço" spellcheck="false" autocomplete="off" aria-label="Pesquisar ou abrir endereço" />' +
        "<kbd>enter</kbd>" +
        "</div></form>" +
        '<div class="quick" id="home-quick" hidden></div>' +

        '<div class="pills">' +
        '<button class="pill" data-engine>' + RF.icon("search", 12) + " buscar com " +
        RF.ui.esc(RF.store.engine().label) +
        "</button>" +
        '<button class="pill" data-command>' + RF.icon("command", 12) + " comandos</button>" +
        '<button class="pill" data-account>' + RF.icon("at", 12) + " " +
        RF.ui.esc(account.address || "sua-conta@Resolute.flow") +
        "</button>" +
        "</div>" +

        '<div class="system-links">' +
        '<button data-go="diretorio">' + RF.icon("globe", 13) + " Diretório</button>" +
        '<button data-go="ferramentas">' + RF.icon("command", 13) + " Ferramentas</button>" +
        '<button data-go="historico">' + RF.icon("history", 13) + " Histórico</button>" +
        '<button data-go="favoritos">' + RF.icon("star", 13) + " Favoritos</button>" +
        "</div>" +
        "</div>" +
        corner(ctx) +
        "</div></section>" +

        '<div class="grid-3">' +
        '<div class="stack">' +
        RF.ui.sec("continuar de onde parou", recentBody, link("histórico completo", "historico")) +
        RF.ui.sec("sites em destaque · " + RF.allSites.length, featuredBody, link("ver o diretório completo", "diretorio")) +
        "</div>" +
        '<div class="stack">' +
        RF.ui.sec("favoritos", favoritesBody, link("ver todos", "favoritos")) +
        RF.ui.sec("ferramentas rápidas · " + RF.tools.length, toolsBody, link("abrir todas", "ferramentas")) +
        '<button class="editor-card" data-site="' + RF.SITE + '/editor">' +
        '<span class="top">' +
        '<span class="ic">' + RF.icon("pen", 15) + "</span>" +
        '<span class="kicker">editor .Resolute</span>' +
        '<span class="go">' + RF.icon("upRight", 13) + "</span>" +
        "</span>" +
        "<p>Monte um site aqui dentro e publique como <b>nome.Resolute</b>.</p>" +
        "</button>" +
        "</div></div>" +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      var form = root.querySelector("#home-search");
      var input = root.querySelector("#home-q");
      var quick = root.querySelector("#home-quick");

      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var value = input.value.trim();
        if (value) ctx.go(value);
      });

      /* a ferramenta de busca fica à vista na própria página inicial */
      var enginePill = root.querySelector("[data-engine]");
      if (enginePill) {
        enginePill.addEventListener("click", function () {
          if (ctx.openEngine) ctx.openEngine();
        });
      }

      input.addEventListener("input", function () {
        var answer = RF.calc.answer(input.value);
        if (!answer) {
          quick.hidden = true;
          quick.innerHTML = "";
          return;
        }
        quick.innerHTML =
          '<span class="quick-answer"><span>' + RF.ui.esc(answer.kind) + "</span><b>" + RF.ui.esc(answer.value) + "</b></span>";
        quick.hidden = false;
      });

      root.querySelectorAll("[data-account]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.goPage("conta");
        });
      });

      root.querySelectorAll("[data-go]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.goPage(button.getAttribute("data-go"));
        });
      });

      root.querySelectorAll("[data-command]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.openMenu();
        });
      });

      root.querySelectorAll("[data-site]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.newTab(button.getAttribute("data-site"));
        });
      });

      root.querySelectorAll("[data-tool]").forEach(function (button) {
        button.addEventListener("click", function () {
          RF.toolsState = { selected: button.getAttribute("data-tool") };
          ctx.goPage("ferramentas");
        });
      });
    },
  };
})();