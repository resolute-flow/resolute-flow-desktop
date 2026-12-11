/* A nova aba: a conta, a busca com resposta curta, o que você andou abrindo,
   os favoritos, o diretório e as ferramentas — tudo em uma tela. */
(function () {
  RF.pages = RF.pages || {};

  function accountChip(ctx) {
    var account = ctx.account();
    if (account.connected) {
      return (
        '<button class="account-chip" data-account title="Abrir a sua conta">' +
        '<span class="avatar">' +
        RF.ui.esc(RF.ui.initials(account.name || account.address || "RF")) +
        "</span>" +
        '<span class="account-chip-text"><b>' +
        RF.ui.esc(account.name || "Sua conta") +
        "</b><small>" +
        RF.ui.esc(account.address || "") +
        "</small></span>" +
        '<span class="account-chip-cta">Conta</span></button>'
      );
    }
    return (
      '<button class="account-chip" data-account title="Entrar com a conta do site">' +
      '<span class="avatar" style="background: var(--panel-2); color: var(--text-3)">' +
      RF.icon("user", 15) +
      "</span>" +
      '<span class="account-chip-text"><b>Entrar na sua conta</b><small>a mesma conta do site</small></span>' +
      '<span class="account-chip-cta">Entrar</span></button>'
    );
  }

  RF.pages.inicio = {
    title: "Nova aba",
    icon: "home",

    render: function (ctx) {
      var engine = RF.store.engine();
      var recent = RF.store.history().slice(0, 6);
      var favorites = RF.store.favorites().slice(0, 8);
      var top = RF.store.topHosts(5);
      var featured = RF.featured.slice(0, 12);

      var recentBody = recent.length
        ? RF.ui.list(
            recent.map(function (item) {
              return RF.ui.row({ url: item.url, title: item.title, note: item.host, meta: RF.timeAgo(item.at) });
            })
          )
        : RF.ui.empty(
            "clock",
            "Nada por aqui ainda",
            "Cada site que você abrir entra nesta lista, pronto para voltar.",
            '<button class="btn small" data-go="diretorio">Ver o diretório</button>'
          );

      var favoritesBody = favorites.length
        ? '<div class="cards">' +
          favorites
            .map(function (item) {
              return RF.ui.tile({ url: item.url, title: item.title, note: item.host });
            })
            .join("") +
          "</div>"
        : RF.ui.empty(
            "star",
            "Sem favoritos ainda",
            "Com um site aberto, toque na estrela ao lado do endereço para guardá-lo aqui.",
            ""
          );

      var topBody = top.length
        ? '<div class="cards">' +
          top
            .map(function (item) {
              return RF.ui.tile({ url: item.url, title: item.title, note: item.host, badge: item.count + "×" });
            })
            .join("") +
          "</div>"
        : "";

      var featuredBody =
        '<div class="cards">' +
        featured
          .map(function (url) {
            return RF.ui.tile({ url: url, title: RF.nameFor(url), note: RF.host(url) });
          })
          .join("") +
        "</div>";

      var toolsBody =
        '<div class="chips">' +
        RF.tools
          .map(function (tool) {
            return '<button class="chip" data-tool="' + tool.id + '">' + RF.ui.esc(tool.name) + "</button>";
          })
          .join("") +
        "</div>";

      return (
        '<div class="page-in">' +
        '<section class="hero">' +
        '<div class="hero-top">' +
        "<div>" +
        '<p class="eyebrow">' +
        RF.ui.esc(RF.today()) +
        "</p>" +
        '<h1 class="hero-title">' +
        RF.greeting() +
        '<span class="hero-dot">.</span></h1>' +
        "</div>" +
        accountChip(ctx) +
        "</div>" +
        '<form class="search" id="home-search" autocomplete="off">' +
        '<span class="search-ic">' +
        RF.icon("search", 19) +
        "</span>" +
        '<input id="home-q" placeholder="Pesquise ou digite um endereço" spellcheck="false" autocomplete="off" />' +
        '<button class="search-go" type="submit" title="Abrir">' +
        RF.icon("arrow", 18) +
        "</button>" +
        "</form>" +
        '<div class="quick" id="home-quick" hidden></div>' +
        '<div class="hero-meta"><span>Pesquisando com <b>' +
        RF.ui.esc(engine.label) +
        "</b></span><span>·</span><span>Ctrl K vai para a barra de endereço</span></div>" +
        "</section>" +

        RF.ui.sec(
          "Continuar de onde parou",
          recentBody,
          '<button class="link" data-go="historico">Ver histórico ' + RF.icon("chevron", 13) + "</button>"
        ) +
        RF.ui.sec(
          "Favoritos",
          favoritesBody,
          '<button class="link" data-go="favoritos">Ver todos ' + RF.icon("chevron", 13) + "</button>"
        ) +
        (topBody ? RF.ui.sec("Mais visitados", topBody, "") : "") +
        RF.ui.sec(
          "Diretório em destaque",
          featuredBody,
          '<button class="link" data-go="diretorio">Abrir o diretório ' + RF.icon("chevron", 13) + "</button>"
        ) +
        RF.ui.sec(
          "Ferramentas",
          toolsBody,
          '<button class="link" data-go="ferramentas">Ver todas ' + RF.icon("chevron", 13) + "</button>"
        ) +
        '<p class="note" style="margin-top: 34px">ResoluteFlow ' +
        RF.ui.esc(ctx.version) +
        " · feito para Windows · cada site roda em um processo do Chromium.</p>" +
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

      input.addEventListener("input", function () {
        var answer = RF.calc.answer(input.value);
        if (!answer) {
          quick.hidden = true;
          quick.innerHTML = "";
          return;
        }
        quick.innerHTML =
          '<span class="quick-kind">' + RF.ui.esc(answer.kind) + "</span><b>" + RF.ui.esc(answer.value) + "</b>";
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

      root.querySelectorAll("[data-tool]").forEach(function (button) {
        button.addEventListener("click", function () {
          RF.toolsState = { selected: button.getAttribute("data-tool") };
          ctx.goPage("ferramentas");
        });
      });
    },
  };
})();