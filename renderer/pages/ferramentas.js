/* As ferramentas do navegador: uma lista à esquerda, a ferramenta aberta à
   direita. Tudo roda no próprio PC. */
(function () {
  RF.pages = RF.pages || {};
  RF.toolsState = RF.toolsState || { selected: "texto" };

  RF.pages.ferramentas = {
    title: "Ferramentas",
    icon: "tools",

    render: function () {
      var selected = RF.toolById(RF.toolsState.selected).id;
      var tool = RF.toolById(selected);

      var list = RF.tools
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
        .join("");

      return (
        '<div class="page-in">' +
        RF.ui.head(
          "ferramentas",
          "Ferramentas do navegador",
          "Contas, texto, senhas, unidades, cores, JSON e resumo — todas escritas aqui dentro e funcionando sem internet.",
          '<span class="badge">' + RF.tools.length + " ferramentas</span>"
        ) +
        '<div class="tool-layout">' +
        '<div class="tool-list">' +
        list +
        "</div>" +
        '<div class="tool-body" id="tool-body">' +
        tool.render() +
        "</div>" +
        "</div>" +
        '<p class="note" style="margin-top: 18px">' +
        RF.ui.esc(tool.tagline) +
        "</p>" +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      var selected = RF.toolById(RF.toolsState.selected).id;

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