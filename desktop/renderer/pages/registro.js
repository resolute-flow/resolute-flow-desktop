/* O registro das páginas: quem é cada uma, qual ícone usa e qual endereço
   resoluteflow:// responde por ela. */
(function () {
  /* o nome bonito de um site: o do diretório quando existe, senão o domínio */
  RF.nameFor = function (url) {
    for (var i = 0; i < RF.allSites.length; i++) {
      if (RF.allSites[i].url === url) return RF.allSites[i].name;
    }
    return RF.siteName(url);
  };

  RF.pageKeys = [
    "inicio",
    "busca",
    "diretorio",
    "ferramentas",
    "historico",
    "favoritos",
    "downloads",
    "conta",
    "perfil",
    "id",
    "editor",
    "atalhos",
    "admin",
    "owner",
    "configuracoes",
    "sobre",
  ];

  RF.pageTitle = function (key) {
    var page = RF.pages[key];
    return page ? page.title : "ResoluteFlow";
  };

  RF.pageIcon = function (key) {
    var page = RF.pages[key];
    return page ? page.icon : "globe";
  };

  RF.pageScheme = function (key) {
    return "resoluteflow://" + key;
  };

  RF.hasPage = function (key) {
    return Boolean(RF.pages[key] && RF.pages[key].render);
  };
})();