/* O perfil, escrito aqui dentro: identidade, nome, biografia, endereço
   @Resolute.flow e a navegação desta máquina. Nada de abrir a página do site. */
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
    ctx.api("/api/public-routes/conta").then(function (res) {
      loading = false;
      done = true;
      failed = !(res && res.status === 200 && res.body && res.body.account);
      if (!failed) data = res.body;
      else notice = res && res.status === 401 ? "A sessão expirou — entre de novo." : "Não foi possível carregar o perfil.";
      ctx.rerender();
    });
  }

  function statsPanel() {
    return (
      '<div class="panel"><div class="panel-head"><b>Sua navegação</b><span class="badge">neste PC</span></div>' +
      '<div class="panel-body"><div class="stats">' +
      '<div class="stat"><b>' + RF.store.history().length + "</b><small>páginas visitadas</small></div>" +
      '<div class="stat"><b>' + RF.store.favorites().length + "</b><small>favoritos salvos</small></div>" +
      "</div></div></div>"
    );
  }

  function identityPanel(account, meta) {
    var role = meta.owner ? "Owner" : meta.admin ? "Administrador" : "Membro";
    var since = meta.since
      ? new Date(meta.since).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })
      : "—";

    return (
      '<div class="panel"><div class="panel-body">' +
      '<div class="account-card">' +
      (account.avatar
        ? '<img class="avatar lg" src="' + RF.ui.esc(account.avatar) + '" alt="Sua foto de perfil">'
        : '<span class="avatar lg">' + RF.ui.esc(RF.ui.initials(account.name || account.address || "RF")) + "</span>") +
      '<div class="who"><b>' + RF.ui.esc(account.name || "Sem nome") + "</b>" +
      (account.address ? "<em>" + RF.ui.esc(account.address) + "</em>" : "") +
      (account.email ? "<small>" + RF.ui.esc(account.email) + "</small>" : "") +
      "</div></div>" +
      '<div class="setting-row"><div class="setting-text"><b>Papel</b><small>O que esta conta pode fazer</small></div><span class="note">' +
      RF.ui.esc(role) + "</span></div>" +
      '<div class="setting-row"><div class="setting-text"><b>Desde</b><small>Quando a conta nasceu</small></div><span class="note">' +
      RF.ui.esc(since) + "</span></div>" +
      (account.bio ? '<p class="note" style="margin-top: 10px">' + RF.ui.esc(account.bio) + "</p>" : "") +
      "</div></div>"
    );
  }

  function profileForm(account) {
    return (
      '<div class="panel"><div class="panel-head"><b>Editar perfil</b><span class="badge">grava no site</span></div>' +
      '<div class="panel-body"><form data-profile>' +
      '<div class="form-grid two">' +
      '<div class="field"><label class="note" for="pf-name">Nome</label>' +
      '<input class="input" id="pf-name" name="display_name" maxlength="60" value="' + RF.ui.esc(account.name || "") +
      '" placeholder="Como você aparece nos sites"></div>' +
      "</div>" +
      '<div class="field" style="margin-top: 10px"><label class="note" for="pf-bio">Biografia</label>' +
      '<textarea class="textarea" id="pf-bio" name="bio" maxlength="200" placeholder="Uma linha sobre você">' +
      RF.ui.esc(account.bio || "") + "</textarea></div>" +
      '<p class="note" data-error hidden style="color: var(--danger, #ff6b81)"></p>' +
      '<div class="chips" style="margin-top: 10px"><button class="btn primary" type="submit">' +
      RF.icon("check", 15) + "Salvar perfil</button>" +
      '<button class="btn" type="button" data-refresh>' + RF.icon("reload", 15) + "Atualizar</button>" +
      '<button class="btn danger" type="button" data-logout>' + RF.icon("power", 15) + "Sair</button>" +
      "</div></form></div></div>"
    );
  }

  function addressPanel(account) {
    if (account.address) {
      return (
        '<div class="panel"><div class="panel-head"><b>Endereço ResoluteFlow</b><span class="badge">ativo</span></div>' +
        '<div class="panel-body"><p class="note">Ele identifica você nas abas compartilhadas e nos sites .Resolute.</p>' +
        '<div class="chips" style="margin-top: 10px">' +
        '<span class="badge" style="text-transform: none; font-size: 12px; letter-spacing: 0">' + RF.icon("at", 13) + " " + RF.ui.esc(account.address) + "</span>" +
        '<button class="btn" type="button" data-copy="' + RF.ui.esc(account.address) + '">' + RF.icon("copy", 14) + "Copiar</button>" +
        "</div></div></div>"
      );
    }

    return (
      '<div class="panel"><div class="panel-head"><b>Endereço ResoluteFlow</b><span class="badge">livre</span></div>' +
      '<div class="panel-body"><p class="note">Escolha um apelido único para criar seu endereço no domínio da casa.</p>' +
      '<form data-handle style="margin-top: 10px">' +
      '<div class="chips"><input class="input" name="handle" maxlength="24" placeholder="seu.apelido" spellcheck="false" autocomplete="off" style="max-width: 220px">' +
      '<span class="note">@Resolute.flow</span>' +
      '<button class="btn primary" type="submit">' + RF.icon("at", 14) + "Criar endereço</button></div>" +
      '<p class="note" data-error hidden style="color: var(--danger, #ff6b81)"></p>' +
      "</form></div></div>"
    );
  }

  function guest(ctx) {
    return (
      '<div class="page-in">' +
      RF.ui.head("sua conta", "Perfil", "Entre na conta do ResoluteFlow para ver o seu perfil.") +
      RF.ui.empty(
        "user",
        "Você está como visitante",
        "O perfil mostra o seu nome, o endereço @Resolute.flow e o seu papel no navegador.",
        '<button class="btn primary" data-goto="conta">' + RF.icon("user", 15) + "Entrar na conta</button>"
      ) +
      "</div>"
    );
  }

  RF.pages.perfil = {
    title: "Perfil",
    icon: "profile",

    render: function (ctx) {
      var account = ctx.account();
      if (!account.connected) {
        data = null;
        done = false;
        return guest(ctx);
      }
      if (!done && !loading) load(ctx);

      var head = RF.ui.head(
        "sua conta",
        "Perfil",
        "Sua identidade dentro do ResoluteFlow: nome, biografia e endereço próprio.",
        '<button class="btn" data-goto="id">' + RF.icon("at", 15) + "Resolute ID</button>"
      );

      if (!data) {
        return (
          '<div class="page-in">' + head +
          '<div class="panel"><div class="panel-body">' +
          '<p class="note">' + RF.ui.esc(failed ? notice : "Carregando o seu perfil…") + "</p>" +
          (failed ? '<button class="btn" data-retry style="margin-top: 10px">' + RF.icon("reload", 14) + "Tentar de novo</button>" : "") +
          "</div></div></div>"
        );
      }

      return (
        '<div class="page-in">' + head +
        '<div class="grid-2">' + identityPanel(data.account, data.meta || {}) + statsPanel() + "</div>" +
        profileForm(data.account) +
        addressPanel(data.account) +
        "</div>"
      );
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

      function fail(node, message) {
        if (!node) return;
        node.textContent = message;
        node.hidden = false;
      }

      var form = root.querySelector("[data-profile]");
      if (form) {
        var error = root.querySelector("[data-profile] [data-error]");
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var button = form.querySelector("button[type=submit]");
          var displayName = form.elements.display_name.value.trim();
          var bio = form.elements.bio.value.trim();

          if (displayName.length < 2) {
            fail(error, "O nome precisa de pelo menos 2 letras.");
            return;
          }

          if (error) error.hidden = true;
          button.disabled = true;
          button.textContent = "Salvando…";

          ctx.api("/api/public-routes/conta", { method: "POST", body: { display_name: displayName, bio: bio } })
            .then(function (res) {
              button.disabled = false;
              button.innerHTML = RF.icon("check", 15) + "Salvar perfil";
              if (res && res.status === 200 && res.body && res.body.account) {
                data = res.body;
                ctx.accountRefresh();
                ctx.toast("Perfil atualizado");
                ctx.rerender();
                return;
              }
              fail(error, "Não foi possível salvar agora.");
            })
            .catch(function () {
              button.disabled = false;
              button.innerHTML = RF.icon("check", 15) + "Salvar perfil";
              fail(error, "Sem conexão com o site.");
            });
        });
      }

      var handleForm = root.querySelector("[data-handle]");
      if (handleForm) {
        var handleError = root.querySelector("[data-handle] [data-error]");
        handleForm.addEventListener("submit", function (event) {
          event.preventDefault();
          var button = handleForm.querySelector("button[type=submit]");
          var handle = handleForm.elements.handle.value.trim().toLowerCase();
          if (handle.length < 3) {
            fail(handleError, "Use de 3 a 24 caracteres.");
            return;
          }

          if (handleError) handleError.hidden = true;
          button.disabled = true;
          button.textContent = "Criando…";

          ctx.api("/api/public-routes/conta", { method: "POST", body: { handle: handle } })
            .then(function (res) {
              button.disabled = false;
              button.innerHTML = RF.icon("at", 14) + "Criar endereço";
              if (res && res.status === 200 && res.body && res.body.account) {
                data = res.body;
                ctx.accountRefresh();
                ctx.toast("Endereço criado");
                ctx.rerender();
                return;
              }
              var code = res && res.body && res.body.error;
              fail(
                handleError,
                code === "handle_taken"
                  ? "Este apelido já está em uso. Escolha outro."
                  : code === "invalid_handle"
                    ? "Use de 3 a 24 caracteres: letras, números, ponto, hífen ou sublinhado."
                    : "Não foi possível criar o endereço agora."
              );
            })
            .catch(function () {
              button.disabled = false;
              button.innerHTML = RF.icon("at", 14) + "Criar endereço";
              fail(handleError, "Sem conexão com o site.");
            });
        });
      }

      var copy = root.querySelector("[data-copy]");
      if (copy) {
        copy.addEventListener("click", function () {
          var value = copy.getAttribute("data-copy") || "";
          if (navigator.clipboard) navigator.clipboard.writeText(value).catch(function () {});
          ctx.toast("Endereço copiado");
        });
      }

      var refresh = root.querySelector("[data-refresh]");
      if (refresh) {
        refresh.addEventListener("click", function () {
          done = false;
          ctx.accountRefresh();
          ctx.rerender();
        });
      }

      var logout = root.querySelector("[data-logout]");
      if (logout) {
        logout.addEventListener("click", function () {
          if (!window.confirm("Sair da conta neste aparelho?")) return;
          ctx.accountLogout();
        });
      }
    },
  };
})();