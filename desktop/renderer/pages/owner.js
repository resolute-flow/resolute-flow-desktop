/* O painel do cargo Owner, escrito aqui dentro: as ferramentas de sistema e os
   endereços resoluteflow:// que abrem dentro do navegador. */
(function () {
  RF.pages = RF.pages || {};

  var data = null;
  var loading = false;
  var done = false;
  var notice = "";
  var editing = "";

  function load(ctx) {
    if (loading) return;
    loading = true;
    ctx.api("/api/public-routes/owner").then(function (res) {
      loading = false;
      done = true;
      data = res && res.status === 200 ? res.body : null;
      notice = res && res.status === 401 ? "A sessão expirou — entre de novo." : "Não foi possível carregar o painel.";
      ctx.rerender();
    });
  }

  function toolRow(tool) {
    return [
      '<div class="row">',
      '<span class="fav"><i>' + RF.ui.esc(RF.ui.initials(tool.name || "RF")) + "</i></span>",
      '<div class="row-main"><b>' + RF.ui.esc(tool.name || "Ferramenta") + "</b>",
      "<small>resoluteflow://" + RF.ui.esc(tool.slug || "") + " · " + RF.ui.esc(tool.target || "") + "</small></div>",
      '<span class="row-actions">',
      '<button class="ibtn" data-edit="' + RF.ui.esc(tool.id) + '" title="Editar">' + RF.icon("pen", 14) + "</button>",
      '<button class="ibtn" data-del="' + RF.ui.esc(tool.id) + '" title="Remover">' + RF.icon("trash", 14) + "</button>",
      "</span></div>",
    ].join("");
  }

  function toolsPanel(tools) {
    return [
      '<div class="panel">',
      '<div class="panel-head"><b>Ferramentas do sistema</b><span class="badge">' + tools.length + "</span></div>",
      '<div class="panel-body"><div class="rows">',
      tools.length
        ? tools.map(toolRow).join("")
        : RF.ui.empty("owner", "Nenhuma ferramenta ainda", "Crie a primeira no formulário abaixo."),
      "</div></div></div>",
    ].join("");
  }

  function formPanel(tool) {
    return [
      '<div class="panel">',
      '<div class="panel-head"><b>' + (tool ? "Editar ferramenta" : "Nova ferramenta") + "</b>",
      '<span class="badge">' + (tool ? "resoluteflow://" + RF.ui.esc(tool.slug || "") : "owner") + "</span></div>",
      '<div class="panel-body"><form data-tool>',
      tool ? '<input type="hidden" name="id" value="' + RF.ui.esc(tool.id) + '">' : "",
      '<div class="form-grid two">',
      '<div class="field"><label class="note" for="tl-name">Nome</label>',
      '<input class="input" id="tl-name" name="name" maxlength="40" value="' + RF.ui.esc(tool ? tool.name : "") + '" placeholder="Minha ferramenta"></div>',
      '<div class="field"><label class="note" for="tl-slug">Endereço</label>',
      '<input class="input" id="tl-slug" name="slug" maxlength="24" value="' + RF.ui.esc(tool ? tool.slug : "") + '" placeholder="minha-ferramenta" spellcheck="false"></div>',
      "</div>",
      '<div class="field" style="margin-top: 10px"><label class="note" for="tl-target">Destino</label>',
      '<input class="input" id="tl-target" name="target" maxlength="500" value="' + RF.ui.esc(tool ? tool.target : "") + '" placeholder="https://exemplo.com"></div>',
      '<div class="field" style="margin-top: 10px"><label class="note" for="tl-desc">Descrição</label>',
      '<input class="input" id="tl-desc" name="description" maxlength="140" value="' + RF.ui.esc(tool ? tool.description : "") + '" placeholder="Uma linha sobre a ferramenta"></div>',
      '<p class="note" data-error hidden style="color: var(--danger, #ff6b81)"></p>',
      '<div class="chips" style="margin-top: 10px">',
      '<button class="btn primary" type="submit">' + RF.icon("check", 15) + (tool ? "Salvar" : "Criar ferramenta") + "</button>",
      tool ? '<button class="btn" type="button" data-cancel>Cancelar</button>' : "",
      "</div></form></div></div>",
    ].join("");
  }

  RF.pages.owner = {
    title: "Painel do Owner",
    icon: "owner",

    render: function (ctx) {
      if (!ctx.account().connected) {
        data = null;
        done = false;
        return [
          '<div class="page-in">',
          RF.ui.head("resoluteflow · owner", "Painel do Owner", "As ferramentas de sistema do navegador."),
          RF.ui.empty(
            "owner",
            "Você está como visitante",
            "Entre na conta com o cargo Owner para abrir o painel.",
            '<button class="btn primary" data-goto="conta">' + RF.icon("user", 15) + "Entrar na conta</button>"
          ),
          "</div>",
        ].join("");
      }

      if (!done && !loading) load(ctx);

      var head = RF.ui.head(
        "resoluteflow · owner",
        "Painel do Owner",
        "Crie ferramentas de sistema e endereços resoluteflow:// que abrem dentro do navegador."
      );

      if (!data) {
        return [
          '<div class="page-in">', head,
          '<div class="panel"><div class="panel-body"><p class="note">' +
          RF.ui.esc(done ? notice : "Carregando o painel…") + "</p>",
          done ? '<button class="btn" data-retry style="margin-top: 10px">' + RF.icon("reload", 14) + "Tentar de novo</button>" : "",
          "</div></div></div>",
        ].join("");
      }

      if (!data.owner) {
        return [
          '<div class="page-in">', head,
          '<div class="panel"><div class="panel-body"><p class="note">Esta área pertence apenas ao cargo Owner. Peça a um Owner para elevar o seu cargo no painel administrativo.</p></div></div>',
          "</div>",
        ].join("");
      }

      var tools = data.tools || [];
      var current = editing ? tools.filter(function (tool) { return tool.id === editing; })[0] : null;

      return [
        '<div class="page-in">',
        head,
        '<div class="panel"><div class="panel-body"><div class="stats">',
        '<div class="stat"><b>' + tools.length + "</b><small>ferramentas</small></div>",
        '<div class="stat"><b>' + tools.filter(function (tool) { return tool.slug; }).length + "</b><small>endereços</small></div>",
        "</div></div></div>",
        toolsPanel(tools),
        formPanel(current || null),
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
          ctx.rerender();
        });
      }

      root.querySelectorAll("[data-edit]").forEach(function (button) {
        button.addEventListener("click", function () {
          editing = button.getAttribute("data-edit");
          ctx.rerender();
        });
      });

      var cancel = root.querySelector("[data-cancel]");
      if (cancel) {
        cancel.addEventListener("click", function () {
          editing = "";
          ctx.rerender();
        });
      }

      root.querySelectorAll("[data-del]").forEach(function (button) {
        button.addEventListener("click", function () {
          if (!window.confirm("Remover esta ferramenta?")) return;
          ctx.api("/api/public-routes/owner", {
            method: "POST",
            body: { action: "delete", id: button.getAttribute("data-del") },
          }).then(function (res) {
            if (res && res.status === 200) ctx.toast("Ferramenta removida");
            editing = "";
            done = false;
            ctx.rerender();
          });
        });
      });

      var form = root.querySelector("[data-tool]");
      if (form) {
        var error = root.querySelector("[data-tool] [data-error]");
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var button = form.querySelector("button[type=submit]");
          var body = {
            action: "save",
            id: form.elements.id ? form.elements.id.value : "",
            name: form.elements.name.value.trim(),
            slug: form.elements.slug.value.trim(),
            target: form.elements.target.value.trim(),
            description: form.elements.description.value.trim(),
          };

          if (body.name.length < 2 || !body.slug || !body.target) {
            if (error) {
              error.textContent = "Preencha nome, endereço e destino.";
              error.hidden = false;
            }
            return;
          }

          if (error) error.hidden = true;
          button.disabled = true;
          button.textContent = "Salvando…";

          ctx.api("/api/public-routes/owner", { method: "POST", body: body })
            .then(function (res) {
              if (res && res.status === 200) {
                editing = "";
                done = false;
                ctx.toast("Ferramenta salva");
                ctx.rerender();
                return;
              }
              button.disabled = false;
              button.innerHTML = RF.icon("check", 15) + (body.id ? "Salvar" : "Criar ferramenta");
              var code = res && res.body && res.body.error;
              if (error) {
                error.textContent =
                  code === "slug_taken"
                    ? "Este endereço já está em uso."
                    : code === "invalid_slug"
                      ? "Endereço inválido: 2 a 24 caracteres, letras minúsculas, números e hífen."
                      : code === "invalid_target"
                        ? "O destino precisa ser um endereço http ou https."
                        : "Não foi possível salvar agora.";
                error.hidden = false;
              }
            })
            .catch(function () {
              button.disabled = false;
              button.innerHTML = RF.icon("check", 15) + (body.id ? "Salvar" : "Criar ferramenta");
            });
        });
      }
    },
  };
})();