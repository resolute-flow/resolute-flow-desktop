/* Liga a moldura à moldura: desenha abas, barra de endereço, sugestões, menu
   e a página interna da aba ativa. Tudo acontece nesta janela; o processo
   principal só cuida das páginas de fora (BrowserView). */
(function () {
  var bridge = window.rf || {};
  var state = { tabs: [], activeId: null, version: "1.2.0", startUrl: RF.SITE };
  var currentKey = null;
  var typing = false;
  var recorded = {};
  var suggestItems = [];
  var suggestIndex = -1;
  var toastTimer = 0;

  function el(id) {
    return document.getElementById(id);
  }

  var pageEl = el("page");
  var tabsEl = el("tabs");
  var address = el("address");
  var chromeEl = el("chrome");
  var railEl = el("rail");
  var suggestEl = el("suggest");
  var menuEl = el("menu");
  var toastEl = el("toast");
  var starBtn = el("star");
  var backBtn = el("back");
  var forwardBtn = el("forward");
  var reloadBtn = el("reload");
  var addressMark = el("address-mark");
  var menuBtn = el("menu-btn");

  var PAGE_ICON = {
    inicio: "home",
    diretorio: "grid",
    ferramentas: "tools",
    historico: "clock",
    favoritos: "star",
    configuracoes: "settings",
    sobre: "info",
  };

  /* ── estado da aba ─────────────────────────────────────────────────── */

  function activeTab() {
    for (var i = 0; i < state.tabs.length; i++) if (state.tabs[i].id === state.activeId) return state.tabs[i];
    return state.tabs[0] || null;
  }

  function pageKeyOf(tab) {
    if (!tab || tab.kind !== "internal") return "";
    return RF.pages[tab.page] ? tab.page : "inicio";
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

  function settings() {
    return RF.store.settings();
  }

  function applySettings() {
    var current = settings();
    document.documentElement.setAttribute("data-accent", current.accent || "azul");
    document.documentElement.setAttribute("data-fx", current.fx === false ? "off" : "on");
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 1800);
  }

  /* ── contexto entregue às páginas ──────────────────────────────────── */

  var ctx = {
    get version() {
      return state.version;
    },
    settings: settings,
    applySettings: applySettings,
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
    rerender: function () {
      renderPage(true);
    },
    removeVisit: function (url) {
      var item = RF.store.history().filter(function (entry) {
        return entry.url === url;
      })[0];
      if (item) RF.store.removeVisit(item.url, item.at);
      renderPage(true);
    },
    removeFavorite: function (url) {
      RF.store.removeFavorite(url);
      renderPage(true);
      renderChrome();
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
        mini.innerHTML = RF.icon(PAGE_ICON[pageKeyOf(tab)] || "home");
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

  function renderChrome() {
    var tab = activeTab();
    if (!typing) address.value = tabAddress(tab);

    backBtn.disabled = !tab || !tab.canBack;
    forwardBtn.disabled = !tab || !tab.canForward;
    reloadBtn.setAttribute("data-loading", tab && tab.loading ? "1" : "0");
    reloadBtn.title = tab && tab.loading ? "Parar" : "Recarregar (F5)";

    var internal = tab && tab.kind === "internal";
    var page = pageKeyOf(tab);
    addressMark.className = "address-mark" + (internal || tab && /^https:/i.test(tab.url || "") ? " safe" : "");
    addressMark.innerHTML = internal ? RF.icon(PAGE_ICON[page] || "home") : RF.icon("lock");

    var url = tab && tab.kind === "web" ? tab.url : "";
    var saved = url ? RF.store.isFavorite(url) : false;
    starBtn.classList.toggle("on", saved);
    starBtn.disabled = !url;
    starBtn.style.opacity = url ? "1" : "0.35";
    starBtn.title = saved ? "Remover dos favoritos" : "Guardar nos favoritos";

    document.title = (tab ? tabTitle(tab) : "ResoluteFlow") + " — ResoluteFlow";

    Array.prototype.forEach.call(railEl.querySelectorAll("[data-page]"), function (button) {
      button.classList.toggle("on", internal && button.getAttribute("data-page") === page);
    });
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
    var scroll = currentKey === key ? pageEl.scrollTop : 0;
    var page = RF.pages[key];

    pageEl.hidden = false;
    pageEl.innerHTML = page.render(ctx);
    page.bind(pageEl, ctx);
    pageEl.scrollTop = scroll;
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
      list.push({ kind: "open", label: "Abrir", title: text, url: /^https?:\/\//i.test(text) ? text : "https://" + text });
    } else {
      list.push({ kind: "search", label: "Pesquisar por", title: text, url: RF.store.searchUrl(text), tail: RF.store.engine().label });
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
          RF.icon(item.kind === "search" ? "search" : "globe") +
          "<span><b>" + item.label + "</b> " + escapeHtml(item.title) + "</span>" +
          (item.tail ? '<span class="tail">' + escapeHtml(item.tail) + "</span>" : "") +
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

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ── menu ──────────────────────────────────────────────────────────── */

  function menuItems() {
    var tab = activeTab();
    var items = [
      { head: "ResoluteFlow" },
      { action: "newtab", icon: "plus", label: "Nova aba", key: "Ctrl T" },
      { action: "diretorio", icon: "grid", label: "Diretório de sites" },
      { action: "ferramentas", icon: "tools", label: "Ferramentas" },
      { action: "historico", icon: "clock", label: "Histórico" },
      { action: "favoritos", icon: "star", label: "Favoritos" },
      { sep: true },
      { action: "configuracoes", icon: "settings", label: "Configurações" },
      { action: "sobre", icon: "info", label: "Sobre o ResoluteFlow" },
      { action: "download", icon: "download", label: "Baixar o App" },
      { sep: true },
      { action: "site", icon: "globe", label: "Abrir o site do ResoluteFlow" },
    ];
    if (tab && tab.kind === "web") items.push({ action: "devtools", icon: "code", label: "Ferramentas do desenvolvedor", key: "F12" });
    items.push({ action: "close", icon: "close", label: "Fechar aba", key: "Ctrl W" });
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
    menuEl.innerHTML = menuItems()
      .map(function (item) {
        if (item.head) return '<div class="menu-head">' + item.head + "</div>";
        if (item.sep) return '<div class="menu-sep"></div>';
        return (
          '<button class="menu-item" data-action="' + item.action + '">' +
          RF.icon(item.icon) + "<span>" + item.label + "</span>" +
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
    else if (action === "diretorio" || action === "ferramentas" || action === "historico" || action === "favoritos" || action === "configuracoes" || action === "sobre") {
      bridge.goPage(action);
    } else if (action === "download") bridge.openExternal(RF.RELEASE_EXE);
    else if (action === "site") bridge.go(RF.SITE);
    else if (action === "devtools" && bridge.devtools) bridge.devtools();
    else if (action === "close" && tab) bridge.closeTab(tab.id);
  }

  /* ── eventos fixos da moldura ──────────────────────────────────────── */

  el("address-form").addEventListener("submit", function (event) {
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
  el("new-tab").addEventListener("click", function () {
    bridge.newTab("");
  });
  el("home").addEventListener("click", function () {
    bridge.newTab("");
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
      bridge.openExternal(external.getAttribute("href"));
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
    state = next;
    var active = activeTab();

    /* toda página aberta entra no histórico, uma vez por endereço */
    state.tabs.forEach(function (tab) {
      if (tab.kind !== "web" || !tab.url || tab.loading) return;
      if (recorded[tab.id] === tab.url) return;
      recorded[tab.id] = tab.url;
      RF.store.addVisit({ url: tab.url, title: tab.title || RF.host(tab.url) });
    });

    renderTabs();
    renderChrome();
    renderPage(false);
    measure();
    if (active) {
      /* a barra de endereço reflete a aba nova mesmo com o foco fora dela */
      if (!typing) address.value = tabAddress(active);
    }
  });

  bridge.onCommand(function (command) {
    if (command === "focus-address") {
      address.focus();
      address.select();
    } else if (command === "reload-page") {
      renderPage(true);
    }
  });

  /* ── início ────────────────────────────────────────────────────────── */

  applySettings();
  el("rail-mark").innerHTML = RF.mark(30);
  addressMark.innerHTML = RF.icon("home");

  window.addEventListener("resize", measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(chromeEl);

  measure();
  bridge.ready();
})();