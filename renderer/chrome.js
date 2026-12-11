/* Moldura do ResoluteFlow: desenha abas e barra de endereço e comanda as
   páginas, que vivem em processos do Chromium no processo principal. */
(function () {
  var bridge = window.rf;
  var state = { tabs: [], activeId: null, startUrl: "https://resoluteflow.base44.app" };
  var typing = false;

  var el = function (id) {
    return document.getElementById(id);
  };
  var tabsEl = el("tabs");
  var address = el("address");
  var back = el("back");
  var forward = el("forward");
  var reload = el("reload");
  var chromeEl = el("chrome");

  function activeTab() {
    for (var i = 0; i < state.tabs.length; i++) {
      if (state.tabs[i].id === state.activeId) return state.tabs[i];
    }
    return state.tabs[0] || null;
  }

  function render() {
    var active = activeTab();
    var frag = document.createDocumentFragment();

    state.tabs.forEach(function (tab) {
      var item = document.createElement("div");
      item.className = "tab" + (tab.id === state.activeId ? " active" : "");
      item.setAttribute("role", "tab");
      item.title = tab.url || tab.title;

      var fav = document.createElement("span");
      fav.className = "fav";
      if (tab.loading) {
        var spin = document.createElement("span");
        spin.className = "spin";
        fav.appendChild(spin);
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
      label.textContent = tab.title || "Nova aba";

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

    if (!typing) address.value = active ? active.url || "" : "";
    back.disabled = !active || !active.canBack;
    forward.disabled = !active || !active.canForward;
    reload.setAttribute("data-loading", active && active.loading ? "1" : "0");
    reload.title = active && active.loading ? "Parar" : "Recarregar (F5)";
    document.title = (active && active.title) || "ResoluteFlow";

    measure();
  }

  var lastHeight = 0;
  function measure() {
    var height = Math.round(chromeEl.getBoundingClientRect().height);
    if (height && height !== lastHeight) {
      lastHeight = height;
      bridge.chromeHeight(height);
    }
  }

  /* ── barra de endereço ─────────────────────────────────────────────── */

  el("address-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var value = address.value.trim();
    if (!value) return;
    address.blur();
    bridge.go(value);
  });

  address.addEventListener("focus", function () {
    typing = true;
    address.select();
  });
  address.addEventListener("blur", function () {
    typing = false;
    var active = activeTab();
    address.value = active ? active.url || "" : "";
  });

  /* ── botões ────────────────────────────────────────────────────────── */

  back.addEventListener("click", function () {
    bridge.back();
  });
  forward.addEventListener("click", function () {
    bridge.forward();
  });
  reload.addEventListener("click", function () {
    var active = activeTab();
    if (active && active.loading) bridge.stop();
    else bridge.reload(false);
  });
  el("new-tab").addEventListener("click", function () {
    bridge.newTab("");
  });
  el("home").addEventListener("click", function () {
    bridge.home();
  });

  /* ── estado vindo do processo principal ────────────────────────────── */

  bridge.onState(function (next) {
    state = next;
    render();
  });

  bridge.onCommand(function (command) {
    if (command === "focus-address") {
      address.focus();
      address.select();
    }
  });

  window.addEventListener("resize", measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(chromeEl);

  measure();
  bridge.ready();
})();