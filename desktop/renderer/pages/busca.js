/* A busca dentro do navegador. O termo vai daqui direto ao motor do
   ResoluteFlow e a lista é desenhada nesta página — nenhuma aba abre a página
   de resultados do site. O resultado fica guardado por termo e ferramenta, então
   voltar à mesma pesquisa não pede nada de novo. */
(function () {
  RF.pages = RF.pages || {};

  var cache = {};
  var view = { key: "", data: null, loading: false, error: "" };

  function engineOf(id) {
    for (var i = 0; i < RF.store.ENGINES.length; i++) {
      if (RF.store.ENGINES[i].id === id) return RF.store.ENGINES[i];
    }
    return RF.store.engine();
  }

  function addressOf(q, fonte) {
    return (
      "resoluteflow://busca?q=" +
      encodeURIComponent(String(q || "")) +
      "&fonte=" +
      encodeURIComponent(fonte || RF.store.engine().id)
    );
  }

  function load(ctx, q, fonte) {
    var key = q + "|" + fonte;
    if (cache[key]) {
      view = { key: key, data: cache[key], loading: false, error: "" };
      return;
    }

    view = { key: key, data: null, loading: true, error: "" };
    ctx
      .api("/api/public-routes/busca?q=" + encodeURIComponent(q) + "&fonte=" + encodeURIComponent(fonte))
      .then(function (res) {
        if (view.key !== key) return;
        if (res && res.status === 200 && res.body) {
          cache[key] = res.body;
          view = { key: key, data: res.body, loading: false, error: "" };
        } else {
          view = {
            key: key,
            data: null,
            loading: false,
            error: "A busca não respondeu agora. Tente de novo em alguns segundos.",
          };
        }
        ctx.rerender();
      });
  }

  /* ── um resultado ─────────────────────────────────────────────────────── */

  function resultRow(item) {
    var host = item.host || RF.host(item.url) || "";
    return (
      '<button class="busca-result" data-url="' +
      RF.ui.esc(item.url) +
      '" title="' +
      RF.ui.esc(item.url) +
      '">' +
      RF.ui.fav(host, item.title) +
      '<span class="busca-body">' +
      "<b>" +
      RF.ui.esc(item.title || host) +
      "</b>" +
      '<span class="busca-host">' +
      RF.ui.esc(host) +
      "</span>" +
      (item.snippet ? "<p>" + RF.ui.esc(item.snippet) + "</p>" : "") +
      "</span></button>"
    );
  }

  function answerPanel(answer) {
    if (!answer || !answer.extract) return "";
    return (
      '<div class="busca-answer">' +
      (answer.thumbnail
        ? '<img class="busca-thumb" src="' + RF.ui.esc(answer.thumbnail) + '" alt="" loading="lazy" />'
        : "") +
      "<div>" +
      '<p class="eyebrow">resposta rápida · ' +
      RF.ui.esc(RF.host(answer.url) || "wikipédia") +
      "</p>" +
      "<b>" +
      RF.ui.esc(answer.title || "") +
      "</b>" +
      "<p>" +
      RF.ui.esc(answer.extract) +
      "</p>" +
      (answer.url
        ? '<button class="link" data-url="' + RF.ui.esc(answer.url) + '">Ler o verbete ' + RF.icon("upRight", 12) + "</button>"
        : "") +
      "</div></div>"
    );
  }

  function newsSection(news) {
    if (!Array.isArray(news) || !news.length) return "";
    return RF.ui.sec(
      "notícias",
      news
        .slice(0, 6)
        .map(function (item) {
          return RF.ui.row({
            url: item.url,
            title: item.title,
            note: item.host || RF.host(item.url),
            meta: item.date || item.ago || "",
          });
        })
        .join("")
    );
  }

  function relatedChips(related) {
    if (!Array.isArray(related) || !related.length) return "";
    return (
      '<div class="chips" style="margin-top: 18px">' +
      related
        .slice(0, 8)
        .map(function (term) {
          return '<button class="chip" data-q="' + RF.ui.esc(term) + '">' + RF.ui.esc(term) + "</button>";
        })
        .join("") +
      "</div>"
    );
  }

  function results(q, fonte, data) {
    var parts = [];

    if (data.calc) {
      parts.push(
        '<div class="busca-calc"><span class="note">' +
          RF.ui.esc(data.calc.expression) +
          "</span><b>" +
          RF.ui.esc(data.calc.formatted) +
          "</b></div>"
      );
    }

    parts.push(answerPanel(data.answer));

    if (data.suggestion) {
      parts.push(
        '<p class="note">Você quis dizer <button class="link" data-q="' +
          RF.ui.esc(data.suggestion) +
          '">' +
          RF.ui.esc(data.suggestion) +
          "</button>?</p>"
      );
    }

    var list = Array.isArray(data.results) ? data.results : [];
    if (list.length) {
      parts.push('<div class="busca-list">' + list.map(resultRow).join("") + "</div>");
    } else if (!data.calc && !data.answer) {
      parts.push(
        RF.ui.empty(
          "search",
          "Nada encontrado",
          "Nenhum resultado para “" + q + "” em " + engineOf(fonte).label + ". Tente outra ferramenta ou outro termo."
        )
      );
    }

    parts.push(newsSection(data.news));
    parts.push(relatedChips(data.related));
    return parts.join("");
  }

  RF.pages.busca = {
    title: "Busca",
    icon: "search",

    render: function (ctx) {
      var q = String(ctx.query || "").trim();
      var fonte = ctx.fonte || RF.store.engine().id;
      var key = q + "|" + fonte;

      if (!q) {
        view = { key: "", data: null, loading: false, error: "" };
      } else if (view.key !== key) {
        load(ctx, q, fonte);
      }

      var head = RF.ui.head(
        "busca resolute",
        q || "Busca",
        q
          ? "Resultados de " + engineOf(fonte).label + ", sem sair do navegador."
          : "Pesquise a web inteira sem sair do ResoluteFlow."
      );

      var form =
        '<form class="busca-form" id="busca-form">' +
        '<input class="input" id="busca-q" value="' +
        RF.ui.esc(q) +
        '" placeholder="Pesquise na web" spellcheck="false" autocomplete="off" aria-label="Pesquisar" />' +
        '<button class="btn primary" type="submit">' +
        RF.icon("search", 15) +
        "Pesquisar</button>" +
        "</form>" +
        '<div class="chips" style="margin-top: 10px">' +
        RF.store.ENGINES.map(function (item) {
          return (
            '<button class="chip' +
            (item.id === fonte ? " on" : "") +
            '" data-fonte="' +
            item.id +
            '">' +
            RF.ui.esc(item.label) +
            "</button>"
          );
        }).join("") +
        "</div>";

      var body;
      if (!q) {
        body = RF.ui.empty(
          "search",
          "O que você quer saber?",
          "Digite aqui ou na barra de endereço — a pesquisa acontece dentro do navegador, com a ferramenta escolhida."
        );
      } else if (view.loading) {
        body =
          '<div class="panel"><div class="panel-body"><p class="note">Pesquisando por “' +
          RF.ui.esc(q) +
          "”…</p></div></div>";
      } else if (view.error) {
        body =
          '<div class="panel"><div class="panel-body"><p class="note">' +
          RF.ui.esc(view.error) +
          '</p><button class="btn" data-retry style="margin-top: 10px">' +
          RF.icon("reload", 14) +
          "Tentar de novo</button></div></div>";
      } else {
        body = results(q, fonte, view.data || {});
      }

      return '<div class="page-in">' + head + form + body + "</div>";
    },

    bind: function (root, ctx) {
      var form = root.querySelector("#busca-form");
      var input = root.querySelector("#busca-q");
      var fonte = ctx.fonte || RF.store.engine().id;

      if (form) {
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var value = (input.value || "").trim();
          if (value) ctx.go(addressOf(value, fonte));
        });
      }

      if (input) {
        input.addEventListener("focus", function () {
          input.select();
        });
      }

      root.querySelectorAll("[data-fonte]").forEach(function (button) {
        button.addEventListener("click", function () {
          var id = button.getAttribute("data-fonte");
          var term = String(ctx.query || "").trim() || (input ? input.value.trim() : "");
          RF.store.saveSettings({ engine: id });
          ctx.go(addressOf(term, id));
        });
      });

      root.querySelectorAll("[data-q]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.go(addressOf(button.getAttribute("data-q"), fonte));
        });
      });

      var retry = root.querySelector("[data-retry]");
      if (retry) {
        retry.addEventListener("click", function () {
          delete cache[view.key];
          view = { key: "", data: null, loading: false, error: "" };
          ctx.rerender();
        });
      }
    },
  };
})();