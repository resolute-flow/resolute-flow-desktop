/* A conta do navegador é a mesma do site. Aqui o usuário entra pela tela de
   login do ResoluteFlow, autoriza o navegador e passa a ver nome, endereço
   @Resolute.flow e e-mail — o token fica guardado no processo principal. */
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
      '<button class="btn" data-site>' +
      RF.icon("external", 15) +
      "Meu perfil</button>" +
      '<button class="btn danger" data-logout>' +
      RF.icon("power", 15) +
      "Sair</button>" +
      "</div></div>" +

      '<div class="panel" style="margin-top: 14px">' +
      '<div class="panel-head"><b>O que o site compartilhou</b>' +
      '<span class="badge">Resolute ID</span></div>' +
      '<div class="panel-body">' +
      '<div class="setting-row"><div class="setting-text"><b>Nome</b><small>Como você aparece nos sites</small></div><span class="note">' +
      RF.ui.esc(account.name || "—") +
      "</span></div>" +
      '<div class="setting-row"><div class="setting-text"><b>Endereço</b><small>Seu login em qualquer site .Resolute</small></div><span class="note">' +
      RF.ui.esc(account.address || "—") +
      "</span></div>" +
      '<div class="setting-row"><div class="setting-text"><b>E-mail</b><small>Contato da conta</small></div><span class="note">' +
      RF.ui.esc(account.email || "—") +
      "</span></div>" +
      (account.bio
        ? '<div class="setting-row"><div class="setting-text"><b>Biografia</b><small>Sua descrição no perfil</small></div><span class="note">' +
          RF.ui.esc(account.bio) +
          "</span></div>"
        : "") +
      (since
        ? '<div class="setting-row"><div class="setting-text"><b>Conectada em</b><small>Quando o navegador recebeu esta sessão</small></div><span class="note">' +
          RF.ui.esc(since) +
          "</span></div>"
        : "") +
      "</div></div>" +

      '<p class="note" style="margin-top: 14px">O token da sessão fica guardado apenas neste PC, no processo do navegador. Nenhum site aberto nas abas consegue lê-lo.</p>'
    );
  }

  function disconnected(pending) {
    if (pending) {
      return (
        '<div class="account-card">' +
        '<span class="avatar lg" style="background: var(--panel-2); color: var(--accent)">' +
        RF.icon("lock", 20) +
        "</span>" +
        '<div class="who"><b>Terminando o login…</b><small>Conclua a entrada na aba que abriu o site do ResoluteFlow. Assim que você autorizar, esta página se atualiza sozinha.</small></div>' +
        '<div class="page-actions"><button class="btn" data-site>' +
        RF.icon("external", 15) +
        "Abrir o site</button></div>" +
        "</div>"
      );
    }

    return (
      '<div class="panel"><div class="panel-body">' +
      '<div class="steps">' +
      step("01", "Abrir o login do site", "O navegador abre a mesma tela de entrada do ResoluteFlow, com a sua conta de sempre.") +
      step("02", "Entrar", "E-mail e senha do site. Se você ainda não tem conta, crie por lá mesmo.") +
      step("03", "Autorizar", "Você permite que o navegador veja seu nome, endereço @Resolute.flow e e-mail.") +
      "</div>" +
      '<div class="divider"></div>' +
      '<div class="chips">' +
      '<button class="btn primary" data-connect>' +
      RF.icon("user", 15) +
      "Entrar com a conta do site</button>" +
      '<button class="btn" data-site>' +
      RF.icon("external", 15) +
      "Abrir o site</button>" +
      "</div>" +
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

      var body = account.connected ? connected(account) : disconnected(account.pending);

      return (
        '<div class="page-in">' +
        head +
        body +
        '<div class="sec"><div class="sec-head"><h2>Como funciona</h2></div>' +
        '<div class="steps">' +
        step("id", "Uma conta, todos os sites", "O ResoluteFlow empresta a sua identidade para sites .Resolute sem senha nova em cada um.") +
        step("escopo", "Você escolhe o que vai", "O site recebe nome, endereço e e-mail. Nunca a sua senha.") +
        step("sessão", "Dá para encerrar quando quiser", "Sair aqui apaga a sessão deste PC. No site, cada app autorizado pode ser revogado.") +
        "</div></div>" +
        "</div>"
      );
    },

    bind: function (root, ctx) {
      var connect = root.querySelector("[data-connect]");
      if (connect) {
        connect.addEventListener("click", function () {
          ctx.accountConnect();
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
          if (!window.confirm("Sair da conta neste PC?")) return;
          ctx.accountLogout();
        });
      }

      root.querySelectorAll("[data-site]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.newTab(RF.PERFIL);
        });
      });
    },
  };
})();