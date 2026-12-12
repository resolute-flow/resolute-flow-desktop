/* As ferramentas do navegador, agrupadas como no site: a lista à esquerda,
   com os mesmos grupos, e a ferramenta aberta à direita. Tudo roda no PC. */
(function () {
  RF.pages = RF.pages || {};
  RF.toolsState = RF.toolsState || { selected: "" };

  function selectedId() {
    return RF.toolById(RF.toolsState.selected || RF.tools[0].id).id;
  }

  RF.pages.ferramentas = {
    title: "Ferramentas",
    icon: "tools",

    render: function () {
      var selected = selectedId();
      var tool = RF.toolById(selected);

      var list = RF.toolGroups
        .map(function (group) {
          return (
            '<p class="tool-group">' + RF.ui.esc(group.label) + "</p>" +
            group.tools
              .map(function (item) {
                return (
                  '<button class="tool-btn' +
                  (item.id === selected ? " on" : "") +
                  '" data-tool="' +
                  item.id +
                  '">' +
                  RF.icon(item.icon, 16) +
                  "<span>" +
                  RF.ui.esc(item.name) +
                  "</span></button>"
                );
              })
              .join("")
          );
        })
        .join("");

      return (
        '<div class="page-in">' +
        RF.ui.head(
          "ferramentas",
          "Ferramentas do navegador",
          "As mesmas ferramentas do site: texto, web e código, números, geradores e os apps do sistema — todas escritas aqui dentro e funcionando sem internet.",
          '<span class="badge">' + RF.tools.length + " ferramentas</span>"
        ) +
        '<div class="tool-layout">' +
        '<div class="tool-list rf-scroll">' +
        list +
        "</div>" +
        '<div class="tool-body" id="tool-body">' +
        tool.render() +
        "</div>" +
        "</div>" +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      var selected = selectedId();

      root.querySelectorAll("[data-tool]").forEach(function (button) {
        button.addEventListener("click", function () {
          var id = button.getAttribute("data-tool");
          if (id === selected) return;
          RF.toolsState = { selected: id };
          ctx.rerender();
        });
      });

      RF.toolById(selected).bind(root.querySelector("#tool-body"), ctx);
    },
  };
})();