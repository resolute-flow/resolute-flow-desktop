/* A ponte do app de Android.
   O app de PC conversa com o Electron por uma ponte chamada window.rf; aqui a
   mesma ponte é escrita em código bruto, sem Electron. A moldura (trilho, abas,
   barra de endereço, páginas internas) é desenhada por este lado, igual à do
   .exe — só os sites de fora vão para a WebView nativa, numa área medida pela
   própria moldura. Nenhuma página do app é buscada na web. */
(function () {
  var SITE = "https://resoluteflow.base44.app";
  var VERSION = "1.6.0";

  /* painéis que só o site sabe desenhar (admin e Owner): abrem a página real */
  var SITE_PAGES = {
    perfil: "/perfil",
    id: "/id",
    editor: "/editor",
    atalhos: "/atalhos",
    admin: "/admin",
    owner: "/owner",
  };

  var ALIASES = {
    "nova-aba": "inicio",
    newtab: "inicio",
    home: "inicio",
    inicio: "inicio",
    diretorio: "diretorio",
    sites: "diretorio",
    ferramentas: "ferramentas",
    tools: "ferramentas",
    historico: "historico",
    history: "historico",
    favoritos: "favoritos",
    bookmarks: "favoritos",
    downloads: "downloads",
    conta: "conta",
    account: "conta",
    configuracoes: "configuracoes",
    settings: "configuracoes",
    sobre: "sobre",
    about: "sobre",
  };

  var host = window.RFAndroid || null;

  /* a ponte do Android recebe exatamente os argumentos que cada método declara */
  function call0(name) {
    if (!host || typeof host[name] !== "function") return;
    try {
      host[name]();
    } catch (error) {
      /* ponte ausente: a moldura continua desenhando */
    }
  }
  function call1(name, a) {
    if (!host || typeof host[name] !== "function") return;
    try {
      host[name](a);
    } catch (error) {}
  }
  function call4(name, a, b, c, d) {
    if (!host || typeof host[name] !== "function") return;
    try {
      host[name](a, b, c, d);
    } catch (error) {}
  }

  var seq = 0;
  var tabs = [];
  var activeId = "";
  var listeners = [];
  var sentUrl = "";

  /* o que a WebView do site está mostrando agora */
  var view = { url: "", title: "", canBack: false, canForward: false, loading: false };

  function makeTab(entry) {
    return { id: "rf-a-" + ++seq, entries: [entry], pos: 0 };
  }

  function activeTab() {
    for (var i = 0; i < tabs.length; i++) if (tabs[i].id === activeId) return tabs[i];
    return tabs[0] || null;
  }

  function entryOf(tab) {
    return tab ? tab.entries[tab.pos] : null;
  }

  function searchUrl(value) {
    try {
      if (window.RF && RF.store && RF.store.searchUrl) return RF.store.searchUrl(value);
    } catch (error) {
      /* sem a loja carregada: usa o endereço do site */
    }
    return SITE + "/?q=" + encodeURIComponent(value);
  }

  /* o que cada endereço digitado quer dizer */
  function resolve(raw) {
    var value = String(raw == null ? "" : raw).trim();
    if (!value) return { kind: "internal", page: "inicio" };

    var internal = /^(?:resoluteflow|rf):\/\/(.*)$/i.exec(value);
    if (internal) {
      var slug = internal[1].replace(/\/+$/, "").toLowerCase();
      if (SITE_PAGES[slug]) return { kind: "web", url: SITE + SITE_PAGES[slug] };
      var key = ALIASES[slug];
      if (key) return { kind: "internal", page: key };
      return { kind: "web", url: searchUrl(value) };
    }

    /* endereços .Resolute abrem o site publicado neste navegador */
    var published = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9][a-z0-9-]{1,23})\.resolute\.?(?:[/?#].*)?$/i.exec(value);
    if (published) return { kind: "web", url: SITE + "/sites/" + published[1].toLowerCase() };

    if (/^https?:\/\//i.test(value)) return { kind: "web", url: value };

    var looksHost = !/\s/.test(value) && /^[^\s/]+\.[a-z]{2,}(?:[/:?#].*)?$/i.test(value);
    if (looksHost) return { kind: "web", url: "https://" + value };

    return { kind: "web", url: searchUrl(value) };
  }

  /* a aba como o app de PC espera receber */
  function tabView(tab) {
    var entry = entryOf(tab);
    var out = { id: tab.id, canBack: false, canForward: false, loading: false };
    if (!entry) {
      out.kind = "internal";
      out.page = "inicio";
      return out;
    }

    if (entry.kind === "web") {
      var isActive = tab.id === activeId;
      out.kind = "web";
      out.url = isActive && view.url ? view.url : entry.url;
      out.title = (isActive ? view.title : entry.title) || "";
      out.loading = isActive ? view.loading : false;
      out.canBack = isActive ? view.canBack : false;
      out.canForward = isActive ? view.canForward : false;
      return out;
    }

    out.kind = "internal";
    out.page = entry.page || "inicio";
    return out;
  }

  /* leva a WebView do site ao endereço da aba ativa, ou a esconde */
  function syncView() {
    var entry = entryOf(activeTab());

    if (entry && entry.kind === "web") {
      if (sentUrl !== entry.url) {
        sentUrl = entry.url;
        view.url = entry.url;
        view.title = entry.title || "";
        view.canBack = false;
        view.canForward = false;
        view.loading = true;
        call1("go", entry.url);
      }
      call0("show");
      return;
    }

    sentUrl = "";
    view.url = "";
    view.title = "";
    view.canBack = false;
    view.canForward = false;
    view.loading = false;
    call0("hide");
  }

  function emit() {
    syncView();
    var snapshot = {
      tabs: tabs.map(tabView),
      activeId: activeId,
      version: VERSION,
      chrome: "android",
      account: { connected: false },
      downloads: [],
    };
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](snapshot);
      } catch (error) {
        /* uma moldura que falha não derruba a outra */
      }
    }
  }

  function pushEntry(entry) {
    var tab = activeTab();
    if (!tab) {
      var fresh = makeTab(entry);
      tabs.push(fresh);
      activeId = fresh.id;
      sentUrl = "";
      emit();
      return;
    }
    tab.entries = tab.entries.slice(0, tab.pos + 1);
    tab.entries.push(entry);
    tab.pos = tab.entries.length - 1;
    emit();
  }

  window.rf = {
    native: true,
    version: VERSION,
    chrome: "android",

    onState: function (callback) {
      listeners.push(callback);
      return function () {
        var index = listeners.indexOf(callback);
        if (index >= 0) listeners.splice(index, 1);
      };
    },

    onCommand: function () {
      return function () {};
    },

    ready: function () {
      if (!tabs.length) {
        var first = makeTab({ kind: "internal", page: "inicio" });
        tabs.push(first);
        activeId = first.id;
      }
      emit();
    },

    metrics: function (rect) {
      var value = rect || {};
      call4(
        "metrics",
        Math.round(value.top || 0),
        Math.round(value.left || 0),
        Math.round(value.width || 0),
        Math.round(value.height || 0)
      );
    },

    newTab: function (url) {
      var entry = url ? resolve(url) : { kind: "internal", page: "inicio" };
      var tab = makeTab(entry);
      tabs.push(tab);
      activeId = tab.id;
      sentUrl = "";
      emit();
    },

    closeTab: function (id) {
      var index = -1;
      for (var i = 0; i < tabs.length; i++) if (tabs[i].id === id) index = i;
      if (index < 0) return;

      tabs.splice(index, 1);
      if (!tabs.length) {
        var fresh = makeTab({ kind: "internal", page: "inicio" });
        tabs.push(fresh);
        activeId = fresh.id;
      } else if (activeId === id) {
        activeId = tabs[Math.min(index, tabs.length - 1)].id;
      }
      sentUrl = "";
      emit();
    },

    activateTab: function (id) {
      for (var i = 0; i < tabs.length; i++) {
        if (tabs[i].id !== id) continue;
        if (activeId === id) return;
        activeId = id;
        sentUrl = "";
        emit();
        return;
      }
    },

    go: function (input) {
      pushEntry(resolve(input));
    },

    goPage: function (key) {
      var slug = String(key || "").toLowerCase();
      if (SITE_PAGES[slug]) {
        pushEntry({ kind: "web", url: SITE + SITE_PAGES[slug] });
        return;
      }

      var page = ALIASES[slug];
      if (!page) return;

      var tab = activeTab();
      var entry = entryOf(tab);
      if (entry && entry.kind === "internal" && entry.page === page) {
        emit();
        return;
      }
      pushEntry({ kind: "internal", page: page });
    },

    back: function () {
      if (view.canBack) {
        call0("back");
        return;
      }
      var tab = activeTab();
      if (!tab || tab.pos <= 0) return;
      tab.pos -= 1;
      sentUrl = "";
      emit();
    },

    forward: function () {
      if (view.canForward) {
        call0("forward");
        return;
      }
      var tab = activeTab();
      if (!tab || tab.pos >= tab.entries.length - 1) return;
      tab.pos += 1;
      sentUrl = "";
      emit();
    },

    reload: function () {
      call0("reload");
    },

    stop: function () {
      call0("stop");
    },

    home: function () {
      window.rf.goPage("inicio");
    },

    devtools: function () {},

    overlay: function (active) {
      call1("overlay", Boolean(active));
    },

    openExternal: function (url) {
      call1("external", String(url || ""));
    },

    /* a conta é a do site: o login abre numa aba e volta como sessão */
    accountConnect: function () {
      pushEntry({ kind: "web", url: SITE + "/login" });
    },
    accountRefresh: function () {
      emit();
    },
    accountLogout: function () {
      pushEntry({ kind: "web", url: SITE + "/perfil" });
    },

    reveal: function () {},
  };

  /* ── o que a WebView do site conta de volta ─────────────────────────────── */

  window.rfAndroidPage = function (url, title, canBack, canForward, loading) {
    view.url = url || "";
    view.canBack = Boolean(canBack);
    view.canForward = Boolean(canForward);
    view.loading = Boolean(loading);
    if (title) view.title = title;

    var tab = activeTab();
    var entry = entryOf(tab);
    if (entry && entry.kind === "web" && view.url) {
      entry.url = view.url;
      if (title) entry.title = title;
      sentUrl = view.url;
    }
    emit();
  };

  /* o botão voltar do aparelho: primeiro a página, depois as abas, depois sai */
  window.rfAndroidBack = function () {
    if (view.canBack) {
      call0("back");
      return;
    }

    var tab = activeTab();
    if (tab && tab.pos > 0) {
      tab.pos -= 1;
      sentUrl = "";
      emit();
      return;
    }

    call0("exit");
  };
})();