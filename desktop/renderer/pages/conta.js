/* A conta do navegador é a mesma do site — mas a entrada acontece aqui: o app
   manda e-mail e senha direto para o banco do ResoluteFlow e recebe a sessão
   de volta. Nenhuma aba do site precisa abrir para entrar. A mesma tela vale
   no .exe e no APK. */
(function () {
  RF.pages = RF.pages || {};

  function step(number, title, text) {
    return (
      '<div class="step"><span>' +
      number +
      "</span><b>" +
      RF.ui.esc(title) +
      "</b><p>" +
      RF.ui.esc(text) +
      "</p></div>"
    );
  }

  function profileForm(account) {
    return (
      '<div class="panel" style="margin-top: 14px">' +
      '<div class="panel-head"><b>Editar perfil</b><span class="badge">grava no site</span></div>' +
      '<div class="panel-body">' +
      '<form data-profile>' +
      '<div class="field" style="margin-bottom: 10px"><label class="note" for="pf-name">Nome</label>' +
      '<input class="input" id="pf-name" name="display_name" maxlength="60" value="' +
      RF.ui.esc(account.name || "") +
      '" placeholder="Como você aparece nos sites"></div>' +
      '<div class="field" style="margin-bottom: 10px"><label class="note" for="pf-bio">Biografia</label>' +
      '<textarea class="textarea" id="pf-bio" name="bio" maxlength="200" placeholder="Uma linha sobre você">' +
      RF.ui.esc(account.bio || "") +
      "</textarea></div>" +
      '<p class="note" data-profile-error hidden style="color: var(--danger, #ff6b81)"></p>' +
      '<button class="btn primary" type="submit">' +
      RF.icon("check", 15) +
      "Salvar no site</button>" +
      "</form></div></div>"
    );
  }

  function connected(account) {
    var since = account.since
      ? new Date(account.since).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })
      : "";

    return (
      '<div class="account-card">' +
      (account.avatar
        ? '<img class="avatar lg" src="' + RF.ui.esc(account.avatar) + '" alt="Sua foto de perfil">'
        : '<span class="avatar lg">' +
          RF.ui.esc(RF.ui.initials(account.name || account.address || "RF")) +
          "</span>") +
      '<div class="who"><b>' +
      RF.ui.esc(account.name || "Conta ResoluteFlow") +
      "</b>" +
      (account.address ? "<em>" + RF.ui.esc(account.address) + "</em>" : "") +
      (account.email ? "<small>" + RF.ui.esc(account.email) + "</small>" : "") +
      "</div>" +
      '<div class="page-actions">' +
      '<button class="btn" data-refresh>' +
      RF.icon("reload", 15) +
      "Atualizar</button>" +
      '<button class="btn danger" data-logout>' +
      RF.icon("power", 15) +
      "Sair</button>" +
      "</div></div>" +

      profileForm(account) +

      '<div class="panel" style="margin-top: 14px">' +
      '<div class="panel-head"><b>O que o site compartilhou</b>' +
      '<span class="badge">Resolute ID</span></div>' +
      '<div class="panel-body">' +
      '<div class="setting-row"><div class="setting-text"><b>Endereço</b><small>Seu login em qualquer site .Resolute</small></div><span class="note">' +
      RF.ui.esc(account.address || "—") +
      "</span></div>" +
      '<div class="setting-row"><div class="setting-text"><b>E-mail</b><small>Contato da conta</small></div><span class="note">' +
      RF.ui.esc(account.email || "—") +
      "</span></div>" +
      (since
        ? '<div class="setting-row"><div class="setting-text"><b>Conectada em</b><small>Quando o navegador recebeu esta sessão</small></div><span class="note">' +
          RF.ui.esc(since) +
          "</span></div>"
        : "") +
      "</div></div>" +

      '<p class="note" style="margin-top: 14px">O token da sessão fica guardado apenas neste aparelho, dentro do navegador. Nenhum site aberto nas abas consegue lê-lo.</p>'
    );
  }

  function login() {
    return (
      '<div class="panel"><div class="panel-body">' +
      '<div class="sec-head" style="margin-top: 0"><h2>Entrar na sua conta</h2></div>' +
      '<p class="note">E-mail e senha do ResoluteFlow. O login sai daqui direto para o banco do site — nenhuma aba precisa abrir.</p>' +
      '<form data-login style="margin-top: 12px">' +
      '<div class="field" style="margin-bottom: 10px"><label class="note" for="in-email">E-mail</label>' +
      '<input class="input" id="in-email" name="email" type="email" autocomplete="username" placeholder="voce@email.com"></div>' +
      '<div class="field" style="margin-bottom: 10px"><label class="note" for="in-pass">Senha</label>' +
      '<input class="input" id="in-pass" name="password" type="password" autocomplete="current-password" placeholder="Sua senha"></div>' +
      '<p class="note" data-login-error hidden style="color: var(--danger, #ff6b81)"></p>' +
      '<div class="chips">' +
      '<button class="btn primary" type="submit">' +
      RF.icon("user", 15) +
      "Entrar</button>" +
      '<button class="btn" type="button" data-site>' +
      RF.icon("external", 15) +
      "Criar conta no site</button>" +
      '<button class="btn" type="button" data-sync>' +
      RF.icon("refresh", 15) +
      "Já entrei no site</button>" +
      "</div>" +
      '<button class="btn" type="button" data-guest style="width: 100%; justify-content: center; margin-top: 10px">' +
      RF.icon("globe", 15) +
      "Entrar como visitante (sem conta)</button>" +
      "</form>" +
      '<p class="note" style="margin-top: 14px">Para usar o Resolute ID você precisa de um endereço @Resolute.flow — ele é criado no seu perfil do site, em um clique.</p>' +
      "</div></div>"
    );
  }

  RF.pages.conta = {
    title: "Conta",
    icon: "user",

    render: function (ctx) {
      var account = ctx.account();
      var head = RF.ui.head(
        "resolute id",
        "Sua conta",
        "A mesma conta do site: o login do ResoluteFlow vale aqui e em qualquer site que peça a sua identidade.",
        account.connected
          ? '<span class="badge">conectada</span>'
          : '<span class="badge" style="border-color: var(--line); color: var(--text-3); background: transparent">sem conta</span>'
      );

      var body = account.connected ? connected(account) : login();

      return (
        '<div class="page-in">' +
        head +
        body +
        '<div class="sec"><div class="sec-head"><h2>Como funciona</h2></div>' +
        '<div class="steps">' +
        step("id", "Uma conta, todos os sites", "O ResoluteFlow empresta a sua identidade para sites .Resolute sem senha nova em cada um.") +
        step("escopo", "Você escolhe o que vai", "O site recebe nome, endereço e e-mail. Nunca a sua senha.") +
        step("sessão", "Dá para encerrar quando quiser", "Sair aqui apaga a sessão deste aparelho. No site, cada app autorizado pode ser revogado.") +
        "</div></div>" +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      var loginForm = root.querySelector("[data-login]");
      if (loginForm) {
        var loginError = root.querySelector("[data-login-error]");
        loginForm.addEventListener("submit", function (event) {
          event.preventDefault();
          var button = loginForm.querySelector("button[type=submit]");
          var email = loginForm.elements.email.value.trim();
          var password = loginForm.elements.password.value;
          if (!email || !password) {
            loginError.textContent = "Informe e-mail e senha.";
            loginError.hidden = false;
            return;
          }
          loginError.hidden = true;
          button.disabled = true;
          button.textContent = "Entrando…";

          function fail(message) {
            loginError.textContent = message;
            loginError.hidden = false;
            button.disabled = false;
            button.innerHTML = RF.icon("user", 15) + "Entrar";
          }

          /* o botão nunca fica preso em "Entrando…": se o site não responder,
             a tela volta a pedir a entrada em vez de esperar para sempre */
          var settled = false;
          var guard = setTimeout(function () {
            if (settled) return;
            settled = true;
            fail("Sem conexão com o site. Tente de novo.");
          }, 22000);

          Promise.resolve(ctx.accountLogin(email, password))
            .then(function (result) {
              if (settled) return;
              settled = true;
              clearTimeout(guard);
              if (result && result.ok) return;
              fail((result && result.error) || "Não foi possível entrar agora.");
            })
            .catch(function () {
              if (settled) return;
              settled = true;
              clearTimeout(guard);
              fail("Sem conexão com o site.");
            });
        });
      }

      var profileFormEl = root.querySelector("[data-profile]");
      if (profileFormEl) {
        var profileError = root.querySelector("[data-profile-error]");
        profileFormEl.addEventListener("submit", function (event) {
          event.preventDefault();
          var button = profileFormEl.querySelector("button[type=submit]");
          var displayName = profileFormEl.elements.display_name.value.trim();
          var bio = profileFormEl.elements.bio.value.trim();

          if (displayName.length < 2) {
            profileError.textContent = "O nome precisa de pelo menos 2 letras.";
            profileError.hidden = false;
            return;
          }

          profileError.hidden = true;
          button.disabled = true;
          button.textContent = "Salvando…";

          function fail(message) {
            profileError.textContent = message;
            profileError.hidden = false;
            button.disabled = false;
            button.innerHTML = RF.icon("check", 15) + "Salvar no site";
          }

          Promise.resolve(ctx.accountProfile({ display_name: displayName, bio: bio }))
            .then(function (result) {
              if (result && result.ok) {
                ctx.rerender();
                return;
              }
              fail((result && result.error) || "Não foi possível salvar agora.");
            })
            .catch(function () {
              fail("Sem conexão com o site.");
            });
        });
      }

      var refresh = root.querySelector("[data-refresh]");
      if (refresh) {
        refresh.addEventListener("click", function () {
          ctx.accountRefresh();
        });
      }

      var logout = root.querySelector("[data-logout]");
      if (logout) {
        logout.addEventListener("click", function () {
          if (!window.confirm("Sair da conta neste aparelho?")) return;
          ctx.accountLogout();
        });
      }

      /* criar conta é no site, e no navegador de fora: aqui dentro a página
         do site ficaria dentro da moldura do app */
      root.querySelectorAll("[data-site]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.external(RF.PERFIL);
        });
      });

      /* quem entrou pelo site não digita nada de novo: o app pega a sessão
         que ficou guardada na aba do site e vira a conta daqui */
      root.querySelectorAll("[data-sync]").forEach(function (button) {
        button.addEventListener("click", function () {
          var original = button.innerHTML;
          button.disabled = true;
          button.textContent = "Verificando…";
          Promise.resolve(ctx.accountSync())
            .then(function (result) {
              if (result && result.ok) return;
              button.disabled = false;
              button.innerHTML = original;
              ctx.toast((result && result.error) || "Entre no site primeiro");
            })
            .catch(function () {
              button.disabled = false;
              button.innerHTML = original;
              ctx.toast("Sem conexão com o site");
            });
        });
      });

      /* sem conta: o navegador abre do mesmo jeito — o que é da conta fica para depois */
      root.querySelectorAll("[data-guest]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.goPage("inicio");
          ctx.toast("Você está navegando como visitante");
        });
      });
    },
  };
})();