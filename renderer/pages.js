/* As páginas internas do ResoluteFlow, desenhadas em código próprio dentro da
   janela do app: nova aba, diretório, ferramentas, histórico, favoritos,
   configurações e sobre. Nenhuma delas é um site carregado de fora. */
window.RF = window.RF || {};

(function () {
  var pageState = { tool: null, group: "todos", query: "", historyQuery: "" };

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hue(text) {
    var sum = 0;
    for (var i = 0; i < String(text).length; i++) sum = (sum * 31 + text.charCodeAt(i)) % 360;
    return sum;
  }

  function tile(url, name, size) {
    var label = String(name || RF.siteName(url) || "?").trim();
    var initials = label
      .split(/\s+/)
      .slice(0, 2)
      .map(function (word) {
        return word.charAt(0).toUpperCase();
      })
      .join("");
    return (
      '<span class="tile ' + (size || "") + '" style="--h:' + hue(label) + '">' + esc(initials) + "</span>"
    );
  }

  function siteCard(site) {
    return (
      '<a class="site-card rf-lift" href="#" data-open="' + esc(site.url) + '" title="' + esc(site.url) + '">' +
      tile(site.url, site.name) +
      '<span class="site-text"><b>' + esc(site.name) + "</b>" +
      '<span class="site-host">' + esc(RF.host(site.url)) + "</span>" +
      (site.note ? '<span class="site-note">' + esc(site.note) + "</span>" : "") +
      "</span></a>"
    );
  }

  function sectionHead(title, hint, extra) {
    return (
      '<div class="section-head"><div><h2>' + esc(title) + "</h2>" +
      (hint ? "<p>" + esc(hint) + "</p>" : "") +
      "</div>" + (extra || "") + "</div>"
    );
  }

  function empty(icon, title, text) {
    return (
      '<div class="empty">' + RF.icon(icon) + "<b>" + esc(title) + "</b><p>" + esc(text) + "</p></div>"
    );
  }

  function listRow(item, kind) {
    return (
      '<div class="row" data-row="' + esc(item.url) + '">' +
      '<button class="row-main" data-open="' + esc(item.url) + '">' +
      tile(item.url, item.title) +
      '<span class="row-text"><b>' + esc(item.title) + "</b><span>" + esc(item.host || RF.host(item.url)) + "</span></span>" +
      '<span class="row-when">' + esc(RF.timeAgo(item.at)) + "</span>" +
      "</button>" +
      '<button class="row-x" title="Remover" data-remove-' + kind + '="' + esc(item.url) + '">' + RF.icon("close") + "</button>" +
      "</div>"
    );
  }

  /* ── ligações comuns: abrir site, abrir página interna, abrir em nova aba ── */
  function bindCommon(root, ctx) {
    if (root.__rfCommon) return;
    root.__rfCommon = true;
    root.addEventListener("click", function (event) {
      var pageTarget = event.target.closest("[data-page]");
      if (pageTarget) {
        event.preventDefault();
        ctx.goPage(pageTarget.getAttribute("data-page"));
        return;
      }
      var openTarget = event.target.closest("[data-open]");
      if (openTarget) {
        event.preventDefault();
        var url = openTarget.getAttribute("data-open");
        if (event.ctrlKey || event.metaKey || event.button === 1) ctx.newTab(url);
        else ctx.open(url);
      }
    });
    root.addEventListener("auxclick", function (event) {
      if (event.button !== 1) return;
      var openTarget = event.target.closest("[data-open]");
      if (openTarget) {
        event.preventDefault();
        ctx.newTab(openTarget.getAttribute("data-open"));
      }
    });
  }

  RF.pages = {
    inicio: {
      title: "Nova aba",
      scheme: "resoluteflow://inicio",
      render: function (ctx) {
        var settings = ctx.settings();
        var recent = RF.store.history().slice(0, 6);
        var favorites = RF.store.favorites().slice(0, 6);
        var featured = RF.featured
          .map(function (url) {
            return RF.allSites.filter(function (site) {
              return site.url === url;
            })[0];
          })
          .filter(Boolean);

        return (
          '<div class="nt">' +
          '<header class="nt-hero rf-rise">' +
          RF.mark(56) +
          '<h1>ResoluteFlow</h1>' +
          '<p class="nt-sub">Um navegador inteiro, do seu jeito — abas, diretório e ferramentas na mesma janela.</p>' +
          '<form class="nt-search" id="nt-form">' +
          RF.icon("search") +
          '<input id="nt-input" type="text" spellcheck="false" autocomplete="off" placeholder="Pesquise ou digite um endereço" />' +
          '<button class="btn primary" type="submit">Ir</button>' +
          "</form>" +
          '<p class="nt-engine">' +
          RF.icon("shield", "tiny") +
          "Busca por <b>" + esc(RF.store.engine().label) + "</b> · " +
          '<button class="link" data-page="configuracoes">trocar</button>' +
          "</p>" +
          "</header>" +

          '<section class="nt-block">' +
          sectionHead("Atalhos", "os endereços que todo mundo abre primeiro", '<button class="link" data-page="diretorio">ver o diretório inteiro</button>') +
          '<div class="tiles">' +
          featured
            .map(function (site) {
              return (
                '<a class="tile-card rf-lift" href="#" data-open="' + esc(site.url) + '">' +
                tile(site.url, site.name, "big") +
                '<span>' + esc(site.name) + "</span></a>"
              );
            })
            .join("") +
          "</div>" +
          "</section>" +

          '<div class="nt-columns">' +
          '<section class="nt-block">' +
          sectionHead("Continuar de onde parou", "", '<button class="link" data-page="historico">histórico</button>') +
          (recent.length
            ? '<div class="rows">' + recent.map(function (item) { return listRow(item, "visit"); }).join("") + "</div>"
            : empty("clock", "Nada por aqui ainda", "As páginas que você abrir aparecem nesta lista.")) +
          "</section>" +
          '<section class="nt-block">' +
          sectionHead("Favoritos", "", '<button class="link" data-page="favoritos">todos</button>') +
          (favorites.length
            ? '<div class="rows">' + favorites.map(function (item) { return listRow(item, "favorite"); }).join("") + "</div>"
            : empty("star", "Sem favoritos", "Toque na estrela, ao lado da barra de endereço, para guardar um site.")) +
          "</section>" +
          "</div>" +

          '<section class="nt-block">' +
          sectionHead("Ferramentas", "contas e conversões que rodam aqui dentro", '<button class="link" data-page="ferramentas">abrir todas</button>') +
          '<div class="chips">' +
          RF.tools
            .map(function (tool) {
              return (
                '<button class="chip" data-tool="' + tool.id + '">' + RF.icon(tool.icon, "tiny") + esc(tool.name) + "</button>"
              );
            })
            .join("") +
          "</div>" +
          "</section>" +

          '<footer class="nt-foot">' +
          '<div class="download-card">' +
          RF.icon("download") +
          '<div><b>Baixar o App</b><span>Instalador único para Windows — esta mesma janela, com tudo dentro.</span></div>' +
          '<a class="btn primary" href="' + RF.RELEASE_EXE + '" data-external="1">Baixar o App</a>' +
          "</div>" +
          '<p class="muted small">ResoluteFlow ' + esc(ctx.version) + " · histórico e favoritos guardados neste PC</p>" +
          "</footer>" +
          "</div>"
        );
      },
      bind: function (root, ctx) {
        bindCommon(root, ctx);
        var form = root.querySelector("#nt-form");
        var input = root.querySelector("#nt-input");
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          ctx.go(input.value);
          input.value = "";
        });
        root.querySelectorAll("[data-tool]").forEach(function (button) {
          button.addEventListener("click", function () {
            pageState.tool = button.getAttribute("data-tool");
            ctx.goPage("ferramentas");
          });
        });
        root.querySelectorAll("[data-remove-visit]").forEach(function (button) {
          button.addEventListener("click", function (event) {
            event.stopPropagation();
            ctx.removeVisit(button.getAttribute("data-remove-visit"));
          });
        });
        root.querySelectorAll("[data-remove-favorite]").forEach(function (button) {
          button.addEventListener("click", function (event) {
            event.stopPropagation();
            ctx.removeFavorite(button.getAttribute("data-remove-favorite"));
          });
        });
      },
    },

    diretorio: {
      title: "Diretório de sites",
      scheme: "resoluteflow://diretorio",
      render: function (ctx) {
        var query = pageState.query.toLowerCase();
        var group = pageState.group;
        var groups = RF.catalog.filter(function (item) {
          return group === "todos" || item.id === group;
        });

        var body = groups
          .map(function (item) {
            var sites = item.sites
              .map(function (site) {
                return { name: site[0], url: site[1], note: site[2] || "" };
              })
              .filter(function (site) {
                if (!query) return true;
                return (site.name + " " + site.url + " " + site.note).toLowerCase().indexOf(query) >= 0;
              });
            if (!sites.length) return "";
            return (
              '<section class="dir-group">' +
              sectionHead(item.label, item.hint + " · " + sites.length + " endereços") +
              '<div class="site-grid">' + sites.map(siteCard).join("") + "</div>" +
              "</section>"
            );
          })
          .join("");

        return (
          '<div class="wrap">' +
          sectionHead("Diretório", RF.allSites.length + " endereços reais, separados por assunto") +
          '<form class="search-row" id="dir-form">' + RF.icon("search") +
          '<input id="dir-input" type="text" spellcheck="false" placeholder="Filtrar por nome, assunto ou domínio" value="' + esc(pageState.query) + '" />' +
          "</form>" +
          '<div class="chips wrap-chips">' +
          '<button class="chip' + (group === "todos" ? " on" : "") + '" data-group="todos">Tudo</button>' +
          RF.catalog
            .map(function (item) {
              return '<button class="chip' + (group === item.id ? " on" : "") + '" data-group="' + item.id + '">' + esc(item.label) + "</button>";
            })
            .join("") +
          "</div>" +
          (body || empty("search", "Nada encontrado", "Tente outro nome ou toque em Tudo.")) +
          "</div>"
        );
      },
      bind: function (root, ctx) {
        bindCommon(root, ctx);
        var input = root.querySelector("#dir-input");
        input.addEventListener("input", function () {
          pageState.query = input.value;
          ctx.rerender();
          var again = document.getElementById("dir-input");
          if (again) {
            again.focus();
            again.setSelectionRange(again.value.length, again.value.length);
          }
        });
        root.querySelector("#dir-form").addEventListener("submit", function (event) {
          event.preventDefault();
        });
        root.querySelectorAll("[data-group]").forEach(function (button) {
          button.addEventListener("click", function () {
            pageState.group = button.getAttribute("data-group");
            ctx.rerender();
          });
        });
      },
    },

    ferramentas: {
      title: "Ferramentas",
      scheme: "resoluteflow://ferramentas",
      render: function () {
        var tool = pageState.tool ? RF.toolById(pageState.tool) : null;
        if (tool) {
          return (
            '<div class="wrap narrow">' +
            '<button class="back-link" data-back="1">' + RF.icon("back", "tiny") + " Todas as ferramentas</button>" +
            sectionHead(tool.name, tool.hint) +
            '<div class="tool-body">' + tool.render() + "</div>" +
            "</div>"
          );
        }
        return (
          '<div class="wrap">' +
          sectionHead("Ferramentas", "tudo roda no seu PC — nenhum texto sai daqui") +
          '<div class="tool-grid">' +
          RF.tools
            .map(function (item) {
              return (
                '<button class="tool-card rf-lift" data-tool="' + item.id + '">' +
                '<span class="tool-ico">' + RF.icon(item.icon) + "</span>" +
                "<b>" + esc(item.name) + "</b><span>" + esc(item.hint) + "</span></button>"
              );
            })
            .join("") +
          "</div></div>"
        );
      },
      bind: function (root, ctx) {
        bindCommon(root, ctx);
        root.querySelectorAll("[data-tool]").forEach(function (button) {
          button.addEventListener("click", function () {
            pageState.tool = button.getAttribute("data-tool");
            ctx.rerender();
          });
        });
        var back = root.querySelector("[data-back]");
        if (back)
          back.addEventListener("click", function () {
            pageState.tool = null;
            ctx.rerender();
          });
        var tool = pageState.tool ? RF.toolById(pageState.tool) : null;
        if (tool && tool.bind) tool.bind(root, ctx);
      },
    },

    historico: {
      title: "Histórico",
      scheme: "resoluteflow://historico",
      render: function (ctx) {
        var query = pageState.historyQuery.toLowerCase();
        var items = RF.store.history().filter(function (item) {
          if (!query) return true;
          return (item.title + " " + item.url).toLowerCase().indexOf(query) >= 0;
        });

        var days = [];
        var buckets = {};
        items.forEach(function (item) {
          var label = RF.dayLabel(item.at);
          if (!buckets[label]) {
            buckets[label] = [];
            days.push(label);
          }
          buckets[label].push(item);
        });

        return (
          '<div class="wrap">' +
          sectionHead("Histórico", items.length + " páginas guardadas neste PC",
            '<button class="btn ghost" data-clear="history">' + RF.icon("trash", "tiny") + " Limpar</button>") +
          '<form class="search-row" id="hist-form">' + RF.icon("search") +
          '<input id="hist-input" type="text" spellcheck="false" placeholder="Buscar no histórico" value="' + esc(pageState.historyQuery) + '" /></form>' +
          (items.length
            ? days
                .map(function (label) {
                  return (
                    '<section class="hist-day">' +
                    '<h3 class="day">' + esc(label) + "</h3>" +
                    '<div class="rows">' + buckets[label].map(function (item) { return listRow(item, "visit"); }).join("") + "</div>" +
                    "</section>"
                  );
                })
                .join("")
            : empty("clock", "Histórico vazio", "As páginas que você abrir vão aparecer aqui, por dia.")) +
          "</div>"
        );
      },
      bind: function (root, ctx) {
        bindCommon(root, ctx);
        var input = root.querySelector("#hist-input");
        input.addEventListener("input", function () {
          pageState.historyQuery = input.value;
          ctx.rerender();
          var again = document.getElementById("hist-input");
          if (again) {
            again.focus();
            again.setSelectionRange(again.value.length, again.value.length);
          }
        });
        root.querySelector("#hist-form").addEventListener("submit", function (event) {
          event.preventDefault();
        });
        root.querySelectorAll("[data-remove-visit]").forEach(function (button) {
          button.addEventListener("click", function (event) {
            event.stopPropagation();
            var url = button.getAttribute("data-remove-visit");
            var row = button.closest("[data-row]");
            var when = row ? row.querySelector(".row-when") : null;
            var item = RF.store.history().filter(function (entry) {
              return entry.url === url;
            })[0];
            if (item) RF.store.removeVisit(item.url, item.at);
            ctx.rerender();
          });
        });
        var clear = root.querySelector('[data-clear="history"]');
        if (clear)
          clear.addEventListener("click", function () {
            RF.store.clearHistory();
            ctx.rerender();
          });
      },
    },

    favoritos: {
      title: "Favoritos",
      scheme: "resoluteflow://favoritos",
      render: function (ctx) {
        var favorites = RF.store.favorites();
        return (
          '<div class="wrap">' +
          sectionHead("Favoritos", favorites.length + " sites guardados",
            favorites.length ? '<button class="btn ghost" data-clear="favorites">' + RF.icon("trash", "tiny") + " Limpar</button>" : "") +
          (favorites.length
            ? '<div class="site-grid">' +
              favorites
                .map(function (item) {
                  return (
                    '<div class="fav-cell">' +
                    siteCard({ name: item.title, url: item.url, note: RF.host(item.url) }) +
                    '<button class="row-x" title="Remover" data-remove-favorite="' + esc(item.url) + '">' + RF.icon("close") + "</button>" +
                    "</div>"
                  );
                })
                .join("") +
              "</div>"
            : empty("star", "Nenhum favorito", "Abra um site e toque na estrela da barra de endereço.")) +
          "</div>"
        );
      },
      bind: function (root, ctx) {
        bindCommon(root, ctx);
        root.querySelectorAll("[data-remove-favorite]").forEach(function (button) {
          button.addEventListener("click", function (event) {
            event.stopPropagation();
            RF.store.removeFavorite(button.getAttribute("data-remove-favorite"));
            ctx.rerender();
          });
        });
        var clear = root.querySelector('[data-clear="favorites"]');
        if (clear)
          clear.addEventListener("click", function () {
            RF.store.clearFavorites();
            ctx.rerender();
          });
      },
    },

    configuracoes: {
      title: "Configurações",
      scheme: "resoluteflow://configuracoes",
      render: function (ctx) {
        var settings = ctx.settings();
        var accents = [
          ["azul", "Azul"],
          ["violeta", "Violeta"],
          ["lima", "Lima"],
          ["ambar", "Âmbar"],
          ["carmim", "Carmim"],
        ];
        return (
          '<div class="wrap narrow">' +
          sectionHead("Configurações", "preferências deste PC") +

          '<section class="card">' +
          "<h3>Busca</h3><p class=\"muted small\">Usado quando você digita palavras em vez de um endereço.</p>" +
          '<div class="engine-grid">' +
          RF.store.ENGINES.map(function (engine) {
            return (
              '<button class="chip' + (settings.engine === engine.id ? " on" : "") + '" data-engine="' + engine.id + '">' +
              esc(engine.label) + "</button>"
            );
          }).join("") +
          "</div></section>" +

          '<section class="card">' +
          "<h3>Aparência</h3><p class=\"muted small\">A cor neon que percorre abas, botões e detalhes.</p>" +
          '<div class="accent-row">' +
          accents
            .map(function (item) {
              return (
                '<button class="accent' + (settings.accent === item[0] ? " on" : "") + '" data-accent="' + item[0] + '" data-accent-name="' + item[0] + '">' +
                '<span class="swatch" data-swatch="' + item[0] + '"></span>' + esc(item[1]) + "</button>"
              );
            })
            .join("") +
          "</div>" +
          '<label class="check"><input id="set-fx" type="checkbox"' + (settings.fx ? " checked" : "") + '/><span>Animações e efeitos de luz</span></label>' +
          "</section>" +

          '<section class="card">' +
          "<h3>Dados</h3><p class=\"muted small\">Ficam neste computador, dentro do app.</p>" +
          '<div class="row-actions">' +
          '<button class="btn ghost" data-clear="history">Limpar histórico</button>' +
          '<button class="btn ghost" data-clear="favorites">Limpar favoritos</button>' +
          "</div></section>" +

          '<section class="card">' +
          "<h3>Atalhos</h3>" +
          '<ul class="keys">' +
          "<li><kbd>Ctrl</kbd> + <kbd>T</kbd><span>nova aba</span></li>" +
          "<li><kbd>Ctrl</kbd> + <kbd>W</kbd><span>fechar aba</span></li>" +
          "<li><kbd>Ctrl</kbd> + <kbd>L</kbd><span>barra de endereço</span></li>" +
          "<li><kbd>F5</kbd><span>recarregar a página</span></li>" +
          "<li><kbd>F12</kbd><span>ferramentas do desenvolvedor</span></li>" +
          "</ul></section>" +
          "</div>"
        );
      },
      bind: function (root, ctx) {
        bindCommon(root, ctx);
        root.querySelectorAll("[data-engine]").forEach(function (button) {
          button.addEventListener("click", function () {
            RF.store.saveSettings({ engine: button.getAttribute("data-engine") });
            ctx.applySettings();
            ctx.rerender();
          });
        });
        root.querySelectorAll("[data-accent]").forEach(function (button) {
          button.addEventListener("click", function () {
            RF.store.saveSettings({ accent: button.getAttribute("data-accent") });
            ctx.applySettings();
            ctx.rerender();
          });
        });
        var fx = root.querySelector("#set-fx");
        fx.addEventListener("change", function () {
          RF.store.saveSettings({ fx: fx.checked });
          ctx.applySettings();
        });
        root.querySelectorAll('[data-clear="history"]').forEach(function (button) {
          button.addEventListener("click", function () {
            RF.store.clearHistory();
            ctx.toast("Histórico limpo");
          });
        });
        root.querySelectorAll('[data-clear="favorites"]').forEach(function (button) {
          button.addEventListener("click", function () {
            RF.store.clearFavorites();
            ctx.toast("Favoritos limpos");
          });
        });
      },
    },

    sobre: {
      title: "Sobre o ResoluteFlow",
      scheme: "resoluteflow://sobre",
      render: function (ctx) {
        return (
          '<div class="wrap narrow">' +
          '<header class="about-hero">' + RF.mark(64) +
          "<h1>ResoluteFlow</h1>" +
          '<p class="muted">Versão ' + esc(ctx.version) + " · navegador para Windows</p>" +
          "</header>" +
          '<section class="card">' +
          "<h3>O que é</h3>" +
          "<p class=\"muted small\">Uma janela só para tudo o que você abre. As abas são páginas de verdade do Chromium — " +
          "cada site roda no próprio processo, sem iframe, então nada é recusado por política de incorporação. " +
          "Diretório, ferramentas, histórico e favoritos são código deste app, guardados no seu computador.</p>" +
          "</section>" +
          '<section class="card">' +
          "<h3>Baixar o App</h3>" +
          '<p class="muted small">Instalador único para Windows, sem pasta, sem zip, sem Node.js.</p>' +
          '<div class="row-actions">' +
          '<a class="btn primary" href="' + RF.RELEASE_EXE + '" data-external="1">' + RF.icon("download", "tiny") + " Baixar o App</a>" +
          '<a class="btn ghost" href="' + RF.RELEASE + '" data-external="1">' + RF.icon("external", "tiny") + " Todas as versões</a>" +
          "</div></section>" +
          '<section class="card">' +
          "<h3>Conta e site</h3>" +
          '<p class="muted small">Sua conta @Resolute.flow abre o site do navegador nesta mesma janela.</p>' +
          '<div class="row-actions">' +
          '<a class="btn" href="' + RF.SITE + '" data-open="' + RF.SITE + '">' + RF.icon("globe", "tiny") + " Abrir o site</a>" +
          "</div></section>" +
          '<p class="muted small center">Feito no ResoluteFlow · ' + esc(ctx.version) + "</p>" +
          "</div>"
        );
      },
      bind: function (root, ctx) {
        bindCommon(root, ctx);
      },
    },
  };

  RF.pageKeys = ["inicio", "diretorio", "ferramentas", "historico", "favoritos", "configuracoes", "sobre"];

  RF.pageTitle = function (key) {
    var page = RF.pages[key];
    return page ? page.title : "Nova aba";
  };

  RF.pageScheme = function (key) {
    var page = RF.pages[key];
    return page ? page.scheme : "resoluteflow://inicio";
  };

  RF.resetPageState = function () {
    pageState.tool = null;
  };
})();