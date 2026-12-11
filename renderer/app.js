/* A moldura do navegador: trilho, abas, barra de endereço, sugestões, menu e a
   página interna da aba ativa — com o mesmo desenho e as mesmas medidas do
   site. O processo principal cuida das páginas de fora (BrowserView), da conta
   do site e dos downloads. */
(function () {
  var bridge = window.rf || {};

  var state = {
    tabs: [],
    activeId: null,
    version: "1.4.0",
    chrome: "",
    account: { connected: false },
    downloads: [],
  };

  var currentKey = null;
  var typing = false;
  var recorded = {};
  var suggestItems = [];
  var suggestIndex = -1;
  var toastTimer = 0;

  var pageEl = document.getElementById("page");
  var tabsEl = document.getElementById("tabs");
  var address = document.getElementById("address");
  var toolbarEl = document.getElementById("toolbar");
  var railEl = document.getElementById("rail");
  var frameEl = document.querySelector(".frame");
  var suggestEl = document.getElementById("suggest");
  var menuEl = document.getElementById("menu");
  var toastEl = document.getElementById("toast");
  var starBtn = document.getElementById("star");
  var backBtn = document.getElementById("back");
  var forwardBtn = document.getElementById("forward");
  var reloadBtn = document.getElementById("reload");
  var addressMark = document.getElementById("address-mark");
  var menuBtn = document.getElementById("menu-btn");
  var accountBtn = document.getElementById("account-btn");
  var accountAvatar = document.getElementById("account-avatar");
  var railAvatar = document.getElementById("rail-avatar");
  var railAccount = document.getElementById("rail-account");
  var railLogout = document.getElementById("rail-logout");
  var dlBadge = document.getElementById("dl-badge");

  /* ── estado da aba ─────────────────────────────────────────────────── */

  function activeTab() {
    for (var i = 0; i < state.tabs.length; i++) if (state.tabs[i].id === state.activeId) return state.tabs[i];
    return state.tabs[0] || null;
  }

  function pageKeyOf(tab) {
    if (!tab || tab.kind !== "internal") return "";
    return RF.hasPage(tab.page) ? tab.page : "inicio";
  }

  function tabTitle(tab) {
    if (!tab) return "Nova aba";
    if (tab.kind === "internal") return RF.pageTitle(pageKeyOf(tab));
    return tab.title || RF.host(tab.url) || "Carregando…";
  }

  function tabAddress(tab) {
    if (!tab) return "";
    if (tab.kind === "internal") return RF.pageScheme(pageKeyOf(tab));
    return tab.url || "";
  }

  function applySettings() {
    var current = RF.store.settings();
    document.documentElement.setAttribute("data-accent", current.accent || "azul");
    document.documentElement.setAttribute("data-fx", current.fx === false ? "off" : "on");
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 1900);
  }

  /* ── o que as páginas podem fazer ──────────────────────────────────── */

  var ctx = {
    get version() {
      return state.version;
    },
    get chrome() {
      return state.chrome || "";
    },
    get native() {
      return Boolean(bridge.native);
    },
    settings: function () {
      return RF.store.settings();
    },
    applySettings: applySettings,
    account: function () {
      return Object.assign({ connected: false, pending: false }, state.account || {});
    },
    downloads: function () {
      return state.downloads || [];
    },
    open: function (url) {
      if (url) bridge.go(url);
    },
    newTab: function (url) {
      bridge.newTab(url || "");
    },
    go: openValue,
    goPage: function (key) {
      bridge.goPage(key);
    },
    external: function (url) {
      if (url && bridge.openExternal) bridge.openExternal(url);
    },
    reveal: function (path) {
      if (path && bridge.reveal) bridge.reveal(path);
    },
    accountConnect: function () {
      if (bridge.accountConnect) bridge.accountConnect();
    },
    accountRefresh: function () {
      if (bridge.accountRefresh) bridge.accountRefresh();
    },
    accountLogout: function () {
      if (bridge.accountLogout) bridge.accountLogout();
    },
    focusAddress: focusAddress,
    openMenu: function () {
      showMenu();
    },
    rerender: function () {
      renderPage(true);
    },
    toast: toast,
  };

  function openValue(raw) {
    var value = String(raw || "").trim();
    if (!value) return;
    if (/^(?:resoluteflow|rf):\/\//i.test(value)) {
      bridge.go(value);
      return;
    }
    if (RF.looksLikeUrl(value)) {
      if (/^https?:\/\//i.test(value)) bridge.go(value);
      else if (/^(localhost|127\.)/i.test(value)) bridge.go("http://" + value);
      else bridge.go("https://" + value);
      return;
    }
    bridge.go(RF.store.searchUrl(value));
  }

  function focusAddress() {
    address.focus();
    address.select();
  }

  /* ── abas ──────────────────────────────────────────────────────────── */

  function dotNode() {
    var dot = document.createElement("span");
    dot.className = "dot";
    dot.textContent = "•";
    return dot;
  }

  function tabGlyph(tab) {
    if (tab.kind === "internal") {
      var glyph = document.createElement("span");
      glyph.className = "tab-glyph";
      glyph.innerHTML = RF.icon(RF.pageIcon(pageKeyOf(tab)), 14);
      return glyph.firstChild;
    }
    if (tab.favicon && !tab.loading) {
      var img = new Image();
      img.className = "favicon";
      img.alt = "";
      img.src = tab.favicon;
      img.addEventListener("error", function () {
        if (img.parentNode) img.parentNode.replaceChild(dotNode(), img);
      });
      return img;
    }
    return dotNode();
  }

  function renderTabs() {
    var frag = document.createDocumentFragment();

    state.tabs.forEach(function (tab) {
      var active = tab.id === state.activeId;
      var item = document.createElement("div");
      item.className = "tab" + (active ? " active" : "");
      item.setAttribute("role", "tab");
      item.title = tab.kind === "internal" ? RF.pageScheme(pageKeyOf(tab)) : tab.url || tab.title;

      if (active) {
        var seam = document.createElement("span");
        seam.className = "seam";
        item.appendChild(seam);
        var sheen = document.createElement("span");
        sheen.className = "sheen";
        item.appendChild(sheen);
      }

      var main = document.createElement("button");
      main.type = "button";
      main.className = "tab-main";
      var label = document.createElement("span");
      label.className = "label";
      label.textContent = tabTitle(tab);
      main.appendChild(tabGlyph(tab));
      main.appendChild(label);
      main.addEventListener("click", function () {
        bridge.activateTab(tab.id);
      });

      var close = document.createElement("button");
      close.type = "button";
      close.className = "x";
      close.title = "Fechar aba (Ctrl+W)";
      close.setAttribute("aria-label", "Fechar aba");
      close.innerHTML = RF.icon("close", 12);
      close.addEventListener("click", function (event) {
        event.stopPropagation();
        bridge.closeTab(tab.id);
      });

      item.addEventListener("auxclick", function (event) {
        if (event.button === 1) bridge.closeTab(tab.id);
      });

      item.appendChild(main);
      item.appendChild(close);
      frag.appendChild(item);
    });

    tabsEl.textContent = "";
    tabsEl.appendChild(frag);
  }

  function renderAccount() {
    var account = state.account || {};
    if (account.connected) {
      var initials = RF.ui.initials(account.name || account.address || "RF");
      accountAvatar.textContent = initials;
      railAvatar.textContent = initials;
      railAccount.classList.add("on");
      accountBtn.title = account.address || account.name || "Sua conta";
      railAccount.title = account.address || "Sua conta";
    } else {
      accountAvatar.innerHTML = RF.icon("user", 14);
      railAvatar.innerHTML = RF.icon("user", 15);
      railAccount.classList.remove("on");
      accountBtn.title = "Entrar na sua conta";
      railAccount.title = "Sua conta";
    }

    var active = (state.downloads || []).some(function (item) {
      return item.state === "progressing";
    });
    dlBadge.hidden = !active;
  }

  function renderChrome() {
    var tab = activeTab();
    if (!typing) address.value = tabAddress(tab);

    backBtn.disabled = !tab || !tab.canBack;
    forwardBtn.disabled = !tab || !tab.canForward;
    reloadBtn.innerHTML = RF.icon(tab && tab.loading ? "close" : "reload", 14);
    reloadBtn.title = tab && tab.loading ? "Parar" : "Recarregar (F5)";

    var internal = tab && tab.kind === "internal";
    var key = pageKeyOf(tab);
    addressMark.innerHTML = internal
      ? RF.icon(RF.pageIcon(key), 15)
      : RF.icon(tab && /^https:/i.test(tab.url || "") ? "shield" : "lock", 15);

    var url = tab && tab.kind === "web" ? tab.url : "";
    var saved = url ? RF.store.isFavorite(url) : false;
    starBtn.classList.toggle("on", saved);
    starBtn.disabled = !url;
    starBtn.style.opacity = url ? "1" : "0.32";
    starBtn.title = saved ? "Remover dos favoritos" : "Guardar nos favoritos";

    document.title = (tab ? tabTitle(tab) : "ResoluteFlow") + " — ResoluteFlow";

    Array.prototype.forEach.call(railEl.querySelectorAll(".rail-btn[data-page]"), function (button) {
      var on = internal && button.getAttribute("data-page") === key;
      button.classList.toggle("on", on);
      var seam = button.querySelector(".seam");
      if (on && !seam) {
        var mark = document.createElement("span");
        mark.className = "seam";
        button.appendChild(mark);
      } else if (!on && seam) {
        seam.remove();
      }
    });

    renderAccount();
  }

  /* ── página interna ────────────────────────────────────────────────── */

  function renderPage(keepScroll) {
    var tab = activeTab();
    if (!tab || tab.kind !== "internal") {
      pageEl.hidden = true;
      pageEl.textContent = "";
      currentKey = null;
      return;
    }

    var key = pageKeyOf(tab);
    var page = RF.pages[key];
    if (!page) {
      pageEl.hidden = true;
      return;
    }

    var scroll = currentKey === key ? pageEl.scrollTop : 0;
    pageEl.hidden = false;
    pageEl.innerHTML = page.render(ctx);
    page.bind(pageEl, ctx);
    pageEl.scrollTop = keepScroll ? scroll : 0;
    currentKey = key;
  }

  /* ── medidas para o BrowserView ────────────────────────────────────── */

  var lastTop = 0;
  var lastLeft = 0;
  function measure() {
    var top = Math.round(toolbarEl.getBoundingClientRect().bottom);
    var left = Math.round(railEl.getBoundingClientRect().width);
    if (top && (top !== lastTop || left !== lastLeft)) {
      lastTop = top;
      lastLeft = left;
      bridge.metrics({ top: top, left: left });
    }
  }

  /* ── sugestões ─────────────────────────────────────────────────────── */

  function buildSuggestions(query) {
    var text = String(query || "").trim();
    var list = [];
    if (!text) return list;

    if (RF.looksLikeUrl(text)) {
      list.push({
        kind: "open",
        label: "Abrir",
        title: text,
        url: /^https?:\/\//i.test(text) ? text : "https://" + text,
      });
    } else {
      list.push({
        kind: "search",
        label: "Pesquisar por",
        title: text,
        url: RF.store.searchUrl(text),
        tail: RF.store.engine().label,
      });
      var known = RF.findSite(text);
      if (known) list.push({ kind: "open", label: "Ir para", title: text + " — " + RF.host(known), url: known });
    }

    var needle = text.toLowerCase();
    var push = function (item, tail) {
      if (list.length >= 7) return;
      if (list.some(function (entry) { return entry.url === item.url; })) return;
      list.push({ kind: "open", label: "Abrir", title: item.title || RF.host(item.url), url: item.url, tail: tail });
    };

    RF.store.favorites().forEach(function (item) {
      if ((item.title + " " + item.url).toLowerCase().indexOf(needle) >= 0) push(item, "favorito");
    });
    RF.store.history().forEach(function (item) {
      if ((item.title + " " + item.url).toLowerCase().indexOf(needle) >= 0) push(item, "histórico");
    });
    RF.allSites.forEach(function (item) {
      if ((item.name + " " + item.url).toLowerCase().indexOf(needle) >= 0) push({ title: item.name, url: item.url }, "diretório");
    });

    return list;
  }

  function hideSuggest() {
    var wasOpen = !suggestEl.hidden;
    suggestEl.hidden = true;
    suggestEl.textContent = "";
    suggestItems = [];
    suggestIndex = -1;
    if (wasOpen && menuEl.hidden && bridge.overlay) bridge.overlay(false);
  }

  function showSuggest() {
    suggestItems = buildSuggestions(address.value);
    if (!suggestItems.length) {
      hideSuggest();
      return;
    }
    suggestIndex = 0;

    suggestEl.innerHTML = suggestItems
      .map(function (item, index) {
        return (
          '<button class="suggest-item' + (index === 0 ? " on" : "") + '" data-index="' + index + '">' +
          RF.icon(item.kind === "search" ? "search" : "globe", 15) +
          "<span><b>" + RF.ui.esc(item.label) + "</b> " + RF.ui.esc(item.title) + "</span>" +
          (item.tail ? '<span class="tail">' + RF.ui.esc(item.tail) + "</span>" : "") +
          "</button>"
        );
      })
      .join("");

    var rect = address.getBoundingClientRect();
    var stage = frameEl.getBoundingClientRect();
    suggestEl.style.top = Math.round(rect.bottom - stage.top + 8) + "px";
    suggestEl.style.left = Math.round(rect.left - stage.left) + "px";
    suggestEl.style.width = Math.round(rect.width) + "px";
    suggestEl.hidden = false;
    if (bridge.overlay) bridge.overlay(true);

    suggestEl.querySelectorAll("[data-index]").forEach(function (button) {
      button.addEventListener("mousedown", function (event) {
        event.preventDefault();
        var item = suggestItems[Number(button.getAttribute("data-index"))];
        if (item) {
          address.value = item.url;
          hideSuggest();
          bridge.go(item.url);
          address.blur();
        }
      });
    });
  }

  function highlightSuggest() {
    Array.prototype.forEach.call(suggestEl.querySelectorAll("[data-index]"), function (button, index) {
      button.classList.toggle("on", index === suggestIndex);
    });
  }

  /* ── menu ──────────────────────────────────────────────────────────── */

  function menuItems() {
    var tab = activeTab();
    var items = [
      { action: "newtab", icon: "plus", label: "Nova aba", key: "Ctrl T" },
      { action: "diretorio", icon: "globe", label: "Diretório de sites" },
      { action: "ferramentas", icon: "spark", label: "Ferramentas" },
      { action: "historico", icon: "history", label: "Histórico" },
      { action: "favoritos", icon: "star", label: "Favoritos" },
      { action: "downloads", icon: "download", label: "Downloads" },
      { sep: true },
      { action: "conta", icon: "user", label: "Sua conta" },
      { action: "configuracoes", icon: "settings", label: "Configurações" },
      { action: "sobre", icon: "info", label: "Sobre o ResoluteFlow" },
      { sep: true },
      { action: "site", icon: "globe", label: "Abrir o site do ResoluteFlow" },
      { action: "download", icon: "download", label: "Baixar o App" },
    ];
    if (tab && tab.kind === "web") {
      items.push({ action: "devtools", icon: "braces", label: "Ferramentas do desenvolvedor", key: "F12" });
    }
    items.push({ sep: true }, { action: "close", icon: "close", label: "Fechar aba", key: "Ctrl W" });
    return items;
  }

  function hideMenu() {
    var wasOpen = !menuEl.hidden;
    menuEl.hidden = true;
    menuEl.textContent = "";
    if (wasOpen && suggestEl.hidden && bridge.overlay) bridge.overlay(false);
  }

  function showMenu() {
    if (!menuEl.hidden) {
      hideMenu();
      return;
    }

    var account = state.account || {};
    var accountBlock = account.connected
      ? '<button class="menu-account" data-action="conta">' +
        '<span class="avatar">' + RF.ui.esc(RF.ui.initials(account.name || account.address || "RF")) + "</span>" +
        "<div><b>" + RF.ui.esc(account.name || "Sua conta") + "</b><small>" + RF.ui.esc(account.address || "") + "</small></div>" +
        "</button>"
      : '<button class="menu-account" data-action="conta">' +
        '<span class="avatar">' + RF.icon("user", 14) + "</span>" +
        "<div><b>Entrar na sua conta</b><small>a mesma conta do site</small></div>" +
        "</button>";

    menuEl.innerHTML =
      accountBlock +
      '<div class="menu-head">ResoluteFlow ' + RF.ui.esc(state.version) + "</div>" +
      menuItems()
        .map(function (item) {
          if (item.sep) return '<div class="menu-sep"></div>';
          return (
            '<button class="menu-item" data-action="' + item.action + '">' +
            RF.icon(item.icon, 15) +
            "<span>" + item.label + "</span>" +
            (item.key ? "<kbd>" + item.key + "</kbd>" : "") +
            "</button>"
          );
        })
        .join("");

    var rect = menuBtn.getBoundingClientRect();
    var stage = frameEl.getBoundingClientRect();
    menuEl.style.top = Math.round(rect.bottom - stage.top + 8) + "px";
    menuEl.style.right = Math.max(10, Math.round(stage.right - rect.right)) + "px";
    menuEl.style.left = "auto";
    menuEl.hidden = false;
    if (bridge.overlay) bridge.overlay(true);

    menuEl.querySelectorAll("[data-action]").forEach(function (button) {
      button.addEventListener("click", function () {
        runMenuAction(button.getAttribute("data-action"));
        hideMenu();
      });
    });
  }

  function runMenuAction(action) {
    var tab = activeTab();
    if (action === "newtab") bridge.newTab("");
    else if (action === "download") bridge.openExternal(RF.RELEASE_EXE);
    else if (action === "site") bridge.go(RF.SITE);
    else if (action === "devtools" && bridge.devtools) bridge.devtools();
    else if (action === "close" && tab) bridge.closeTab(tab.id);
    else if (action) bridge.goPage(action);
  }

  /* ── eventos da moldura ────────────────────────────────────────────── */

  document.getElementById("address-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var value = address.value.trim();
    hideSuggest();
    address.blur();
    if (value) openValue(value);
  });

  address.addEventListener("focus", function () {
    typing = true;
    address.select();
  });
  address.addEventListener("input", showSuggest);
  address.addEventListener("blur", function () {
    typing = false;
    setTimeout(hideSuggest, 120);
    var tab = activeTab();
    address.value = tabAddress(tab);
  });
  address.addEventListener("keydown", function (event) {
    if (suggestEl.hidden || !suggestItems.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      suggestIndex = (suggestIndex + 1) % suggestItems.length;
      highlightSuggest();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      suggestIndex = (suggestIndex - 1 + suggestItems.length) % suggestItems.length;
      highlightSuggest();
    } else if (event.key === "Escape") {
      hideSuggest();
    }
  });

  backBtn.addEventListener("click", function () {
    bridge.back();
  });
  forwardBtn.addEventListener("click", function () {
    bridge.forward();
  });
  reloadBtn.addEventListener("click", function () {
    var tab = activeTab();
    if (tab && tab.loading) bridge.stop();
    else if (tab && tab.kind === "internal") renderPage(true);
    else bridge.reload(false);
  });
  document.getElementById("home").addEventListener("click", function () {
    bridge.goPage("inicio");
  });
  document.getElementById("new-tab").addEventListener("click", function () {
    bridge.newTab("");
  });
  document.getElementById("private-btn").addEventListener("click", function () {
    bridge.newTab("");
  });
  document.getElementById("close-tab").addEventListener("click", function () {
    var tab = activeTab();
    if (tab) bridge.closeTab(tab.id);
  });
  document.getElementById("palette-btn").addEventListener("click", function (event) {
    event.stopPropagation();
    showMenu();
  });
  document.getElementById("fullscreen-btn").addEventListener("click", function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {});
    else document.exitFullscreen().catch(function () {});
  });
  document.getElementById("library-btn").addEventListener("click", function () {
    bridge.goPage("favoritos");
  });
  accountBtn.addEventListener("click", function () {
    bridge.goPage("conta");
  });
  menuBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    showMenu();
  });
  railLogout.addEventListener("click", function () {
    var account = state.account || {};
    if (account.connected) bridge.accountLogout();
    else bridge.goPage("conta");
  });
  starBtn.addEventListener("click", function () {
    var tab = activeTab();
    if (!tab || tab.kind !== "web" || !tab.url) return;
    var saved = RF.store.toggleFavorite({ url: tab.url, title: tab.title || RF.host(tab.url) });
    renderChrome();
    toast(saved ? "Guardado nos favoritos" : "Removido dos favoritos");
    if (pageKeyOf(tab) === "favoritos") renderPage(true);
  });

  railEl.addEventListener("click", function (event) {
    var target = event.target.closest("[data-page]");
    if (!target) return;
    bridge.goPage(target.getAttribute("data-page"));
  });

  document.addEventListener("click", function (event) {
    if (!menuEl.hidden && !menuEl.contains(event.target) && !event.target.closest("#menu-btn, #palette-btn")) hideMenu();

    var external = event.target.closest("[data-external]");
    if (external) {
      event.preventDefault();
      if (bridge.openExternal) bridge.openExternal(external.getAttribute("data-external"));
      return;
    }

    var link = event.target.closest("[data-url]");
    if (link) {
      event.preventDefault();
      var url = link.getAttribute("data-url");
      if (event.ctrlKey || event.metaKey) bridge.newTab(url);
      else bridge.go(url);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      hideMenu();
      hideSuggest();
    }
  });

  /* ── estado vindo do processo principal ────────────────────────────── */

  bridge.onState(function (next) {
    var previousAccount = state.account;
    state = next;

    /* toda página aberta entra no histórico, uma vez por endereço */
    state.tabs.forEach(function (tab) {
      if (tab.kind !== "web" || !tab.url || tab.loading) return;
      if (recorded[tab.id] === tab.url) return;
      recorded[tab.id] = tab.url;
      RF.store.addVisit({ url: tab.url, title: tab.title || RF.host(tab.url) });
    });

    renderTabs();
    renderChrome();
    renderPage(true);
    measure();

    var account = state.account || {};
    if (!previousAccount || Boolean(previousAccount.connected) !== Boolean(account.connected)) {
      if (pageKeyOf(activeTab()) === "conta") renderPage(true);
    } else if (pageKeyOf(activeTab()) === "conta" && account.pending !== previousAccount.pending) {
      renderPage(true);
    }
  });

  bridge.onCommand(function (command) {
    if (command === "focus-address") {
      focusAddress();
    } else if (command === "reload-page") {
      renderPage(true);
    } else if (command.indexOf("toast:") === 0) {
      toast(command.slice(6));
    }
  });

  /* ── início ────────────────────────────────────────────────────────── */

  applySettings();
  document.getElementById("rail-mark").innerHTML = RF.mark(30);
  document.getElementById("private-glyph").innerHTML = RF.icon("ghost", 15);
  document.getElementById("palette-btn").innerHTML = RF.icon("command", 14);
  document.getElementById("fullscreen-btn").innerHTML = RF.icon("square", 13);
  document.getElementById("close-tab").innerHTML = RF.icon("close", 14);
  document.getElementById("new-tab").innerHTML = RF.icon("plus", 16);
  document.getElementById("library-btn").innerHTML = RF.icon("bookmark", 16);
  menuBtn.innerHTML = RF.icon("menu", 16);
  document.getElementById("account-caret").innerHTML = RF.icon("chevron", 12);
  railLogout.innerHTML = RF.icon("logout", 14);
  backBtn.innerHTML = RF.icon("back", 16);
  forwardBtn.innerHTML = RF.icon("forward", 16);
  reloadBtn.innerHTML = RF.icon("reload", 14);
  document.getElementById("home").innerHTML = RF.icon("home", 15);
  starBtn.innerHTML = RF.icon("star", 14);
  addressMark.innerHTML = RF.icon("home", 15);

  Array.prototype.forEach.call(document.querySelectorAll(".rail-btn[data-icon]"), function (button) {
    button.insertAdjacentHTML(
      "afterbegin",
      RF.icon(button.getAttribute("data-icon"), 19) +
        "<span>" + RF.ui.esc(button.getAttribute("data-label") || "") + "</span>"
    );
  });

  renderAccount();

  window.addEventListener("resize", measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(toolbarEl);

  measure();
  bridge.ready();
})();