/* Os atalhos do teclado, com a mesma lista do site — desenhados aqui dentro. */
(function () {
  RF.pages = RF.pages || {};

  var GROUPS = [
    {
      title: "Abas",
      items: [
        { keys: ["Ctrl", "T"], label: "Nova aba" },
        { keys: ["Ctrl", "W"], label: "Fechar a aba atual" },
        { keys: ["Ctrl", "⇧", "N"], label: "Nova aba privada" },
        { keys: ["Clique"], label: "Trocar de aba" },
      ],
    },
    {
      title: "Endereço e comandos",
      items: [
        { keys: ["Ctrl", "L"], label: "Ir para a barra de endereço" },
        { keys: ["Enter"], label: "Abrir o endereço digitado" },
        { keys: ["Ctrl", "K"], label: "Menu de comandos: ir a qualquer lugar" },
        { keys: ["Esc"], label: "Fechar menus e a lista de sugestões" },
        { keys: ["←", "→"], label: "Voltar e avançar no histórico da aba" },
      ],
    },
    {
      title: "Biblioteca",
      items: [
        { keys: ["Ctrl", "H"], label: "Abrir o histórico" },
        { keys: ["Ctrl", "⇧", "O"], label: "Abrir os favoritos" },
        { keys: ["⋮"], label: "Menu completo do navegador" },
      ],
    },
    {
      title: "Página",
      items: [
        { keys: ["F5"], label: "Recarregar a página" },
        { keys: ["Ctrl", "R"], label: "Recarregar a página" },
        { keys: ["Ctrl", "⇧", "R"], label: "Recarregar ignorando o cache" },
        { keys: ["Ctrl", "+"], label: "Aumentar o zoom" },
        { keys: ["Ctrl", "−"], label: "Diminuir o zoom" },
        { keys: ["F12"], label: "Ferramentas do desenvolvedor" },
      ],
    },
    {
      title: "Barra de status",
      items: [
        { keys: ["Som"], label: "Liga e desliga os sons da interface" },
        { keys: ["Efeitos"], label: "Liga e desliga a luz e o movimento" },
      ],
    },
  ];

  function groupPanel(group) {
    return [
      '<div class="panel" data-group>',
      '<div class="panel-head"><b>' + RF.ui.esc(group.title) + "</b>",
      '<span class="badge">' + group.items.length + "</span></div>",
      '<div class="panel-body"><div class="rows">',
      group.items
        .map(function (item) {
          return [
            '<div class="row" data-shortcut>',
            '<div class="row-main"><b>' + RF.ui.esc(item.label) + "</b></div>",
            '<span class="row-meta">' + item.keys.map(RF.ui.kbd).join(" ") + "</span>",
            "</div>",
          ].join("");
        })
        .join(""),
      "</div></div></div>",
    ].join("");
  }

  RF.pages.atalhos = {
    title: "Atalhos do teclado",
    icon: "command",

    render: function () {
      return [
        '<div class="page-in">',
        RF.ui.head("ajuda", "Atalhos de teclado", "Tudo o que o ResoluteFlow faz sem tirar as mãos do teclado."),
        '<input class="input" data-search placeholder="Filtrar atalhos" style="max-width: 320px; margin-bottom: 12px">',
        GROUPS.map(groupPanel).join(""),
        '<p class="note" data-empty hidden>Nenhum atalho combina com a busca.</p>',
        "</div>",
      ].join("");
    },

    bind: function (root) {
      var search = root.querySelector("[data-search]");
      var empty = root.querySelector("[data-empty]");
      if (!search) return;

      search.addEventListener("input", function () {
        var needle = search.value.trim().toLowerCase();
        var shown = 0;

        root.querySelectorAll("[data-group]").forEach(function (group) {
          var visible = 0;
          group.querySelectorAll("[data-shortcut]").forEach(function (row) {
            var match = !needle || row.textContent.toLowerCase().indexOf(needle) >= 0;
            row.hidden = !match;
            if (match) visible += 1;
          });
          group.hidden = visible === 0;
          shown += visible;
        });

        if (empty) empty.hidden = shown > 0;
      });
    },
  };
})();