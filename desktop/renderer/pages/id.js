/* O Resolute ID dentro do app: os apps que pedem o seu login, as sessões
   abertas e o que a conta entrega a um site. Código próprio, sem abrir a
   página do site. */
(function () {
  RF.pages = RF.pages || {};

  var data = null;
  var loading = false;
  var done = false;
  var notice = "";
  var failed = false;

  function load(ctx) {
    if (loading) return;
    loading = true;
    ctx.api("/api/public-routes/id").then(function (res) {
      loading = false;
      done = true;
      failed = !(res && res.status === 200 && res.body);
      if (!failed) data = res.body;
      else notice = res && res.status === 401 ? "A sessão expirou — entre de novo." : "Não foi possível carregar o ID.";
      ctx.rerender();
    });
  }

  function when(value) {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
  }

  function identityPanel(account) {
    var avatar = account.avatar
      ? '<img class="avatar lg" src="' + RF.ui.esc(account.avatar) + '" alt="Sua foto de perfil">'
      : '<span class="avatar lg">' + RF.ui.esc(RF.ui.initials(account.name || account.address || "RF")) + "</span>";

    var hint = account.address
      ? "Um site recebe nome, endereço e e-mail. Nunca a senha."
      : "Sem endereço @Resolute.flow os sites não conseguem entrar com a sua conta. Crie um no Perfil.";

    return [
      '<div class="panel">',
      '<div class="panel-head"><b>Sua identidade</b><span class="badge">Resolute ID</span></div>',
      '<div class="panel-body">',
      '<div class="account-card">',
      avatar,
      '<div class="who"><b>' + RF.ui.esc(account.name || "Sem nome") + "</b>",
      account.address ? "<em>" + RF.ui.esc(account.address) + "</em>" : "",
      account.email ? "<small>" + RF.ui.esc(account.email) + "</small>" : "",
      "</div></div>",
      '<p class="note" style="margin-top: 10px">' + RF.ui.esc(hint) + "</p>",
      "</div></div>",
    ].join("");
  }

  function clientRow(client) {
    return [
      '<div class="row">',
      '<span class="fav"><i>' + RF.ui.esc(RF.ui.initials(client.name || client.domain || "RF")) + "</i></span>",
      '<div class="row-main"><b>' + RF.ui.esc(client.name || client.domain || "App") + "</b>",
      "<small>" + RF.ui.esc(client.client_id || "") + (client.domain ? " · " + RF.ui.esc(client.domain) : "") + "</small></div>",
      '<span class="row-actions">',
      '<button class="ibtn" data-copy="' + RF.ui.esc(client.client_id || "") + '" title="Copiar o client_id">' + RF.icon("copy", 14) + "</button>",
      '<button class="ibtn" data-del-client="' + RF.ui.esc(client.id) + '" title="Remover este app">' + RF.icon("trash", 14) + "</button>",
      "</span></div>",
    ].join("");
  }

  function clientsPanel(clients) {
    var body = clients.length
      ? clients.map(clientRow).join("")
      : RF.ui.empty("at", "Nenhum app ainda", "Quando um site pedir o seu login, ele aparece aqui com o que pode ver.");

    return [
      '<div class="panel">',
      '<div class="panel-head"><b>Apps autorizados</b><span class="badge">' + clients.length + "</span></div>",
      '<div class="panel-body">',
      '<div class="rows">' + body + "</div>",
      '<form data-client style="margin-top: 12px">',
      '<div class="form-grid two">',
      '<div class="field"><label class="note" for="cl-name">Nome do app</label>',
      '<input class="input" id="cl-name" name="name" maxlength="40" placeholder="Meu site"></div>',
      '<div class="field"><label class="note" for="cl-domain">Domínio</label>',
      '<input class="input" id="cl-domain" name="domain" maxlength="120" placeholder="meusite.com"></div>',
      "</div>",
      '<p class="note" data-error hidden style="color: var(--danger, #ff6b81)"></p>',
      '<button class="btn primary" type="submit" style="margin-top: 10px">' + RF.icon("plus", 14) + "Registrar app</button>",
      "</form></div></div>",
    ].join("");
  }

  function sessionRow(session) {
    return [
      '<div class="row">',
      '<span class="fav"><i>' + RF.ui.esc(RF.ui.initials(session.client_name || session.client_id || "RF")) + "</i></span>",
      '<div class="row-main"><b>' + RF.ui.esc(session.client_name || session.client_id || "App") + "</b>",
      "<small>entrou em " + RF.ui.esc(when(session.created_date)) + " · vale até " + RF.ui.esc(when(session.expires_at)) + "</small></div>",
      '<span class="row-actions"><button class="btn" data-revoke="' + RF.ui.esc(session.id) + '">',
      RF.icon("power", 13) + "Encerrar</button></span></div>",
    ].join("");
  }

  function sessionsPanel(sessions) {
    var body = sessions.length
      ? sessions.map(sessionRow).join("")
      : RF.ui.empty("shield", "Nenhuma sessão aberta", "As sessões aparecem aqui quando um site entra com a sua conta.");

    return [
      '<div class="panel">',
      '<div class="panel-head"><b>Sessões abertas</b><span class="badge">' + sessions.length + "</span></div>",
      '<div class="panel-body"><div class="rows">' + body + "</div></div></div>",
    ].join("");
  }

  function stepsPanel() {
    return [
      '<div class="panel"><div class="panel-body"><div class="steps">',
      '<div class="step"><span>1</span><b>O site pede o login</b><p>Ele abre a tela do Resolute ID e mostra o que vai receber.</p></div>',
      '<div class="step"><span>2</span><b>Você permite</b><p>A conta entrega um código de uso único, válido por 10 minutos.</p></div>',
      '<div class="step"><span>3</span><b>O site entra</b><p>O código vira uma sessão que você pode encerrar aqui quando quiser.</p></div>',
      "</div></div></div>",
    ].join("");
  }

  RF.pages.id = {
    title: "Resolute ID",
    icon: "at",

    render: function (ctx) {
      if (!ctx.account().connected) {
        data = null;
        done = false;
        return [
          '<div class="page-in">',
          RF.ui.head("resolute id", "Resolute ID", "A sua conta como login dos sites .Resolute."),
          RF.ui.empty(
            "at",
            "Você está como visitante",
            "Entre na conta do ResoluteFlow para ver os apps e as sessões do seu ID.",
            '<button class="btn primary" data-goto="conta">' + RF.icon("user", 15) + "Entrar na conta</button>"
          ),
          "</div>",
        ].join("");
      }

      if (!done && !loading) load(ctx);

      var head = RF.ui.head(
        "resolute id",
        "Resolute ID",
        "Uma conta para todos os sites .Resolute: você escolhe o que cada app recebe.",
        '<button class="btn" data-goto="perfil">' + RF.icon("user", 15) + "Editar perfil</button>"
      );

      if (!data) {
        return [
          '<div class="page-in">',
          head,
          '<div class="panel"><div class="panel-body"><p class="note">',
          RF.ui.esc(failed ? notice : "Carregando o seu ID…"),
          "</p>",
          failed ? '<button class="btn" data-retry style="margin-top: 10px">' + RF.icon("reload", 14) + "Tentar de novo</button>" : "",
          "</div></div></div>",
        ].join("");
      }

      return [
        '<div class="page-in">',
        head,
        identityPanel(data.account || {}),
        clientsPanel(data.clients || []),
        sessionsPanel(data.sessions || []),
        stepsPanel(),
        "</div>",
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
          failed = false;
          notice = "";
          ctx.rerender();
        });
      }

      function send(action, extra) {
        return ctx.api("/api/public-routes/id", {
          method: "POST",
          body: Object.assign({ action: action }, extra || {}),
        });
      }

      var form = root.querySelector("[data-client]");
      if (form) {
        var error = root.querySelector("[data-client] [data-error]");
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var button = form.querySelector("button[type=submit]");
          var name = form.elements.name.value.trim();
          var domain = form.elements.domain.value.trim();

          if (name.length < 2) {
            if (error) {
              error.textContent = "Dê um nome de pelo menos 2 letras.";
              error.hidden = false;
            }
            return;
          }

          if (error) error.hidden = true;
          button.disabled = true;
          button.textContent = "Registrando…";

          send("create-client", { name: name, domain: domain })
            .then(function (res) {
              if (res && res.status === 200) {
                done = false;
                ctx.toast("App registrado");
                ctx.rerender();
                return;
              }
              button.disabled = false;
              button.innerHTML = RF.icon("plus", 14) + "Registrar app";
              if (error) {
                error.textContent = "Não foi possível registrar o app agora.";
                error.hidden = false;
              }
            })
            .catch(function () {
              button.disabled = false;
              button.innerHTML = RF.icon("plus", 14) + "Registrar app";
            });
        });
      }

      root.querySelectorAll("[data-del-client]").forEach(function (button) {
        button.addEventListener("click", function () {
          if (!window.confirm("Remover este app? As sessões dele serão encerradas.")) return;
          send("delete-client", { id: button.getAttribute("data-del-client") }).then(function () {
            done = false;
            ctx.rerender();
          });
        });
      });

      root.querySelectorAll("[data-revoke]").forEach(function (button) {
        button.addEventListener("click", function () {
          send("revoke-session", { id: button.getAttribute("data-revoke") }).then(function (res) {
            if (res && res.status === 200) ctx.toast("Sessão encerrada");
            done = false;
            ctx.rerender();
          });
        });
      });

      root.querySelectorAll("[data-copy]").forEach(function (button) {
        button.addEventListener("click", function () {
          if (navigator.clipboard) {
            navigator.clipboard.writeText(button.getAttribute("data-copy") || "").catch(function () {});
          }
          ctx.toast("client_id copiado");
        });
      });
    },
  };
})();