/* A moldura: abas, barra de endereço, sugestões, menu e a página interna da aba
   ativa. Tudo acontece nesta janela; o processo principal cuida das páginas de
   fora (BrowserView), da conta do site e dos downloads. */
(function () {
  var bridge = window.rf || {};

  var state = {
    tabs: [],
    activeId: null,
    version: "1.3.0",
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
  var chromeEl = document.getElementById("chrome");
  var railEl = document.getElementById("rail");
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
  var railAvatar = document.getElementById("rail-avatar");
  var railAccount = document.getElementById("rail-account");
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

  /* ── abas ──────────────────────────────────────────────────────────── */

  function renderTabs() {
    var frag = document.createDocumentFragment();

    state.tabs.forEach(function (tab) {
      var item = document.createElement("div");
      item.className = "tab" + (tab.id === state.activeId ? " active" : "");
      item.setAttribute("role", "tab");
      item.title = tab.kind === "internal" ? RF.pageScheme(pageKeyOf(tab)) : tab.url || tab.title;

      var fav = document.createElement("span");
      fav.className = "fav";
      if (tab.loading) {
        var spin = document.createElement("span");
        spin.className = "spin";
        fav.appendChild(spin);
      } else if (tab.kind === "internal") {
        var mini = document.createElement("span");
        mini.className = "mini";
        mini.innerHTML = RF.icon(RF.pageIcon(pageKeyOf(tab)), 14);
        fav.appendChild(mini);
      } else if (tab.favicon) {
        var img = new Image();
        img.src = tab.favicon;
        img.onerror = function () {
          fav.textContent = "•";
        };
        fav.appendChild(img);
      } else {
        fav.textContent = "•";
      }

      var label = document.createElement("span");
      label.className = "label";
      label.textContent = tabTitle(tab);

      var close = document.createElement("button");
      close.className = "x";
      close.type = "button";
      close.textContent = "×";
      close.title = "Fechar aba (Ctrl+W)";
      close.addEventListener("click", function (event) {
        event.stopPropagation();
        bridge.closeTab(tab.id);
      });

      item.addEventListener("click", function () {
        bridge.activateTab(tab.id);
      });
      item.addEventListener("auxclick", function (event) {
        if (event.button === 1) bridge.closeTab(tab.id);
      });

      item.appendChild(fav);
      item.appendChild(label);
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
      accountBtn.innerHTML = '<span class="avatar">' + RF.ui.esc(initials) + "</span>";
      railAvatar.innerHTML =
        '<span class="avatar" style="width: 26px; height: 26px; font-size: 9px">' + RF.ui.esc(initials) + "</span>";
      railAccount.classList.add("on");
      accountBtn.title = account.address || account.name || "Sua conta";
      railAccount.title = account.address || "Sua conta";
    } else {
      accountBtn.innerHTML = RF.icon("user", 17);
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
    reloadBtn.setAttribute("data-loading", tab && tab.loading ? "1" : "0");
    reloadBtn.title = tab && tab.loading ? "Parar" : "Recarregar (F5)";

    var internal = tab && tab.kind === "internal";
    var key = pageKeyOf(tab);
    addressMark.className = "address-mark" + (internal || (tab && /^https:/i.test(tab.url || "")) ? " safe" : "");
    addressMark.innerHTML = internal ? RF.icon(RF.pageIcon(key), 15) : RF.icon("lock", 15);

    var url = tab && tab.kind === "web" ? tab.url : "";
    var saved = url ? RF.store.isFavorite(url) : false;
    starBtn.classList.toggle("on", saved);
    starBtn.disabled = !url;
    starBtn.style.opacity = url ? "1" : "0.32";
    starBtn.title = saved ? "Remover dos favoritos" : "Guardar nos favoritos";

    document.title = (tab ? tabTitle(tab) : "ResoluteFlow") + " — ResoluteFlow";

    Array.prototype.forEach.call(railEl.querySelectorAll(".rail-btn[data-page]"), function (button) {
      button.classList.toggle("on", internal && button.getAttribute("data-page") === key);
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
    var top = Math.round(chromeEl.getBoundingClientRect().height);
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
    var stage = chromeEl.parentElement.getBoundingClientRect();
    suggestEl.style.top = Math.round(rect.bottom - stage.top + 6) + "px";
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
      { action: "diretorio", icon: "grid", label: "Diretório de sites" },
      { action: "ferramentas", icon: "tools", label: "Ferramentas" },
      { action: "historico", icon: "clock", label: "Histórico" },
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
      items.push({ action: "devtools", icon: "code", label: "Ferramentas do desenvolvedor", key: "F12" });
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
        '<span class="avatar" style="background: var(--panel-2); color: var(--text-3)">' + RF.icon("user", 14) + "</span>" +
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
    var stage = chromeEl.parentElement.getBoundingClientRect();
    menuEl.style.top = Math.round(rect.bottom - stage.top + 6) + "px";
    menuEl.style.right = Math.max(10, Math.round(stage.right - rect.right)) + "px";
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
  document.getElementById("new-tab").addEventListener("click", function () {
    bridge.newTab("");
  });
  document.getElementById("home").addEventListener("click", function () {
    bridge.newTab("");
  });
  accountBtn.addEventListener("click", function () {
    bridge.goPage("conta");
  });
  menuBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    showMenu();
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
    if (!menuEl.hidden && !menuEl.contains(event.target) && event.target !== menuBtn) hideMenu();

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
      address.focus();
      address.select();
    } else if (command === "reload-page") {
      renderPage(true);
    } else if (command.indexOf("toast:") === 0) {
      toast(command.slice(6));
    }
  });

  /* ── início ────────────────────────────────────────────────────────── */

  applySettings();
  document.getElementById("rail-mark").innerHTML = RF.mark(30);
  addressMark.innerHTML = RF.icon("home", 15);
  Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (button) {
    button.insertAdjacentHTML("afterbegin", RF.icon(button.getAttribute("data-icon"), 19));
  });
  renderAccount();

  window.addEventListener("resize", measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(chromeEl);

  measure();
  bridge.ready();
})();