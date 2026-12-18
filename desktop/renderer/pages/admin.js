/* O painel administrativo, desenhado aqui dentro: contas, papéis, endereços e
   a navegação de todo o ResoluteFlow. Só um administrador recebe estes dados. */
(function () {
  RF.pages = RF.pages || {};

  var data = null;
  var loading = false;
  var done = false;
  var denied = false;
  var notice = "";

  function load(ctx) {
    if (loading) return;
    loading = true;
    ctx.api("/api/public-routes/admin").then(function (res) {
      loading = false;
      done = true;
      denied = Boolean(res && res.status === 403);
      data = res && res.status === 200 ? res.body : null;
      notice = res && res.status === 401 ? "A sessão expirou — entre de novo." : "Não foi possível carregar o painel.";
      ctx.rerender();
    });
  }

  function statsPanel(totals) {
    var items = [
      ["contas", totals.accounts],
      ["administradores", totals.admins],
      ["endereços", totals.addresses],
      ["visitas hoje", totals.visitsToday],
      ["visitas no total", totals.visits],
      ["favoritos", totals.bookmarks],
    ];

    return [
      '<div class="panel"><div class="panel-body"><div class="stats">',
      items
        .map(function (item) {
          return '<div class="stat"><b>' + RF.ui.esc(item[1]) + "</b><small>" + RF.ui.esc(item[0]) + "</small></div>";
        })
        .join(""),
      "</div></div></div>",
    ].join("");
  }

  function accountRow(account, me) {
    var role = account.owner ? "Owner" : account.role === "admin" ? "Administrador" : "Membro";
    var canToggle = !account.owner && account.id !== me;
    var nextRole = account.role === "admin" ? "user" : "admin";

    return [
      '<div class="row" data-account-row>',
      '<span class="fav"><i>' + RF.ui.esc(RF.ui.initials(account.name || account.email || "RF")) + "</i></span>",
      '<div class="row-main"><b>' + RF.ui.esc(account.name || account.address || account.email) + "</b>",
      "<small>" + RF.ui.esc(account.address || account.email) + "</small></div>",
      '<span class="row-meta">' + RF.ui.esc(role) + "</span>",
      '<span class="row-actions">',
      canToggle
        ? '<button class="btn" data-role="' + RF.ui.esc(account.id) + '" data-next="' + nextRole + '">' +
          RF.icon("shield", 13) + (nextRole === "admin" ? "Tornar admin" : "Tornar membro") + "</button>"
        : "",
      "</span></div>",
    ].join("");
  }

  function accountsPanel(accounts, me) {
    return [
      '<div class="panel">',
      '<div class="panel-head"><b>Contas</b><span class="badge">' + accounts.length + "</span></div>",
      '<div class="panel-body">',
      '<input class="input" data-search placeholder="Buscar por nome, e-mail ou endereço" style="margin-bottom: 10px">',
      '<div class="rows">',
      accounts.length
        ? accounts.map(function (account) {
            return accountRow(account, me);
          }).join("")
        : RF.ui.empty("users", "Nenhuma conta ainda", "Quem entrar no ResoluteFlow aparece aqui."),
      "</div></div></div>",
    ].join("");
  }

  function hostsPanel(hosts) {
    var body = hosts.length
      ? hosts
          .map(function (row) {
            return [
              '<div class="row">',
              RF.ui.fav(row.host, row.host),
              '<div class="row-main"><b>' + RF.ui.esc(row.host) + "</b><small>domínio mais visitado</small></div>",
              '<span class="row-meta">' + RF.ui.esc(row.count) + "</span>",
              "</div>",
            ].join("");
          })
          .join("")
      : RF.ui.empty("globe", "Sem visitas registradas", "A navegação das contas aparece aqui.");

    return [
      '<div class="panel"><div class="panel-head"><b>Domínios mais visitados</b><span class="badge">top 6</span></div>',
      '<div class="panel-body"><div class="rows">' + body + "</div></div></div>",
    ].join("");
  }

  function recentPanel(recent) {
    var body = recent.length
      ? recent
          .map(function (visit) {
            return [
              '<div class="row">',
              RF.ui.fav(visit.host, visit.title),
              '<button class="row-main" data-url="' + RF.ui.esc(visit.url) + '" title="' + RF.ui.esc(visit.url) + '">',
              "<b>" + RF.ui.esc(visit.title || visit.host) + "</b>",
              "<small>" + RF.ui.esc(visit.host || visit.url) + "</small></button>",
              "</div>",
            ].join("");
          })
          .join("")
      : RF.ui.empty("history", "Nada por aqui ainda", "As últimas páginas abertas aparecem aqui.");

    return [
      '<div class="panel"><div class="panel-head"><b>Navegação recente</b><span class="badge">todas as contas</span></div>',
      '<div class="panel-body"><div class="rows">' + body + "</div></div></div>",
    ].join("");
  }

  RF.pages.admin = {
    title: "Painel administrativo",
    icon: "admin",

    render: function (ctx) {
      if (!ctx.account().connected) {
        data = null;
        done = false;
        return [
          '<div class="page-in">',
          RF.ui.head("painel", "Painel administrativo", "Contas e navegação de todo o ResoluteFlow."),
          RF.ui.empty(
            "shield",
            "Você está como visitante",
            "Entre na conta de administrador para abrir o painel.",
            '<button class="btn primary" data-goto="conta">' + RF.icon("user", 15) + "Entrar na conta</button>"
          ),
          "</div>",
        ].join("");
      }

      if (!done && !loading) load(ctx);

      var head = RF.ui.head(
        "somente administração",
        "Painel administrativo",
        "Contas, endereços e navegação de todo o ResoluteFlow, em um só lugar.",
        '<button class="btn" data-reload>' + RF.icon("reload", 15) + "Atualizar</button>"
      );

      if (denied) {
        return [
          '<div class="page-in">', head,
          '<div class="panel"><div class="panel-body"><p class="note">Esta área é exclusiva das contas administradoras do ResoluteFlow.</p></div></div>',
          "</div>",
        ].join("");
      }

      if (!data) {
        return [
          '<div class="page-in">', head,
          '<div class="panel"><div class="panel-body"><p class="note">' +
          RF.ui.esc(done ? notice : "Carregando o painel…") + "</p>",
          done ? '<button class="btn" data-retry style="margin-top: 10px">' + RF.icon("reload", 14) + "Tentar de novo</button>" : "",
          "</div></div></div>",
        ].join("");
      }

      return [
        '<div class="page-in">',
        head,
        statsPanel(data.totals || {}),
        accountsPanel(data.accounts || [], data.me || ""),
        '<div class="grid-2">',
        hostsPanel(data.topHosts || []),
        recentPanel(data.recent || []),
        "</div></div>",
      ].join("");
    },

    bind: function (root, ctx) {
      root.querySelectorAll("[data-goto]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.goPage(button.getAttribute("data-goto"));
        });
      });

      var retry = root.querySelector("[data-retry]");
      if (retry) {
        retry.addEventListener("click", function () {
          done = false;
          ctx.rerender();
        });
      }

      var reload = root.querySelector("[data-reload]");
      if (reload) {
        reload.addEventListener("click", function () {
          done = false;
          ctx.rerender();
        });
      }

      var search = root.querySelector("[data-search]");
      if (search) {
        search.addEventListener("input", function () {
          var needle = search.value.trim().toLowerCase();
          root.querySelectorAll("[data-account-row]").forEach(function (row) {
            row.hidden = Boolean(needle) && row.textContent.toLowerCase().indexOf(needle) < 0;
          });
        });
      }

      root.querySelectorAll("[data-role]").forEach(function (button) {
        button.addEventListener("click", function () {
          var id = button.getAttribute("data-role");
          var next = button.getAttribute("data-next");
          button.disabled = true;
          ctx.api("/api/public-routes/admin", { method: "POST", body: { action: "set-role", id: id, role: next } })
            .then(function (res) {
              if (res && res.status === 200) ctx.toast("Papel atualizado");
              else ctx.toast("Não foi possível mudar o papel");
              done = false;
              ctx.rerender();
            })
            .catch(function () {
              button.disabled = false;
              ctx.toast("Sem conexão com o site");
            });
        });
      });
    },
  };
})();