/* O diretório inteiro, com busca e filtro por assunto. Nada de rede: a lista
   vive dentro do app, então abre instantaneamente e funciona sem internet. */
(function () {
  RF.pages = RF.pages || {};

  RF.pages.diretorio = {
    title: "Diretório",
    icon: "grid",

    render: function () {
      var cards = RF.allSites
        .map(function (site) {
          return (
            '<button class="tile" data-site data-url="' +
            RF.ui.esc(site.url) +
            '" data-group="' +
            RF.ui.esc(site.group) +
            '" data-find="' +
            RF.ui.esc((site.name + " " + site.url + " " + site.note + " " + site.groupLabel).toLowerCase()) +
            '">' +
            RF.ui.fav(RF.host(site.url), site.name) +
            '<span class="tile-text"><b>' +
            RF.ui.esc(site.name) +
            "</b><small>" +
            RF.ui.esc(site.note || RF.host(site.url)) +
            "</small></span></button>"
          );
        })
        .join("");

      var chips =
        '<button class="chip on" data-group="todos">Todos</button>' +
        RF.catalog
          .map(function (group) {
            return (
              '<button class="chip" data-group="' +
              RF.ui.esc(group.id) +
              '">' +
              RF.ui.esc(group.label) +
              "</button>"
            );
          })
          .join("");

      return (
        '<div class="page-in">' +
        RF.ui.head(
          "diretório",
          "Os sites que valem o atalho",
          "Uma seleção organizada por assunto — do trabalho ao lazer, do estudo às compras. Todos abrem de verdade, em um processo do Chromium.",
          '<span class="badge" id="dir-count">' + RF.allSites.length + " sites</span>"
        ) +
        '<div class="field"><input class="input" id="dir-q" placeholder="Filtrar por nome, endereço ou assunto…" spellcheck="false" /></div>' +
        '<div class="chips" style="margin: 14px 0 18px">' +
        chips +
        "</div>" +
        '<div class="cards" id="dir-cards">' +
        cards +
        "</div>" +
        "</div>"
      );
    },

    bind: function (root) {
      var search = root.querySelector("#dir-q");
      var count = root.querySelector("#dir-count");
      var cards = Array.prototype.slice.call(root.querySelectorAll("[data-site]"));
      var group = "todos";

      function apply() {
        var needle = search.value.trim().toLowerCase();
        var shown = 0;
        cards.forEach(function (card) {
          var sameGroup = group === "todos" || card.getAttribute("data-group") === group;
          var matches = !needle || card.getAttribute("data-find").indexOf(needle) >= 0;
          var visible = sameGroup && matches;
          card.hidden = !visible;
          if (visible) shown += 1;
        });
        count.textContent = shown + (shown === 1 ? " site" : " sites");
      }

      search.addEventListener("input", apply);

      root.querySelectorAll("[data-group]").forEach(function (button) {
        button.addEventListener("click", function () {
          group = button.getAttribute("data-group");
          root.querySelectorAll("[data-group]").forEach(function (other) {
            other.classList.toggle("on", other === button);
          });
          apply();
        });
      });

      apply();
    },
  };
})();