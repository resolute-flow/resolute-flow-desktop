/* O editor .Resolute: abre os sites, grava os arquivos e publica — tudo aqui
   dentro, sem abrir a página do editor do site. */
(function () {
  RF.pages = RF.pages || {};

  var S = {
    list: null,
    listLoading: false,
    listDone: false,
    listNotice: "",
    open: null,
    openLoading: false,
    openError: "",
    active: "",
    dirty: false,
  };

  function loadList(ctx) {
    if (S.listLoading) return;
    S.listLoading = true;
    ctx.api("/api/public-routes/sites").then(function (res) {
      S.listLoading = false;
      S.listDone = true;
      S.list = res && res.status === 200 ? res.body : null;
      S.listNotice = res && res.status === 401 ? "A sessão expirou — entre de novo." : "Não foi possível carregar os sites.";
      ctx.rerender();
    });
  }

  function openSite(ctx, id) {
    S.openLoading = true;
    S.openError = "";
    S.active = "";
    S.dirty = false;
    ctx.rerender();

    ctx.api("/api/public-routes/sites?id=" + encodeURIComponent(id)).then(function (res) {
      S.openLoading = false;
      if (res && res.status === 200 && res.body && res.body.site) {
        var site = res.body.site;
        S.open = {
          id: site.id,
          name: site.name,
          title: site.title,
          published: Boolean(site.published),
          files: RF.editor.parseFiles(site),
          entry: site.entry || "",
        };
        var first = S.open.files.filter(function (item) {
          return item.kind === "file";
        })[0];
        S.active = first ? first.path : "";
      } else {
        S.open = null;
        S.openError = res && res.status === 403 ? "Este rascunho pertence a outra conta." : "Não foi possível abrir o site.";
      }
      ctx.rerender();
    });
  }

  function send(ctx, body) {
    return ctx.api("/api/public-routes/sites", { method: "POST", body: body });
  }

  function saveOpen(ctx) {
    if (!S.open) return Promise.resolve(false);
    var body = {
      action: "save",
      id: S.open.id,
      name: S.open.name,
      title: S.open.title,
      files: JSON.stringify(S.open.files),
      entry: S.open.entry || RF.editor.defaultEntry(S.open.files),
      published: S.open.published,
    };

    return send(ctx, body).then(function (res) {
      if (res && res.status === 200 && res.body && res.body.site) {
        S.open.entry = body.entry;
        S.dirty = false;
        S.listDone = false;
        ctx.toast("Site salvo");
        ctx.rerender();
        return true;
      }
      var code = res && res.body && res.body.error;
      ctx.toast(code === "name_taken" ? "Já existe um site com este endereço" : "Não foi possível salvar o site");
      return false;
    });
  }

  function setActive(ctx, path) {
    S.active = path;
    ctx.rerender();
  }

  RF.pages.editor = {
    title: "Editor .Resolute",
    icon: "code",

    render: function (ctx) {
      if (!ctx.account().connected) {
        S.list = null;
        S.listDone = false;
        S.open = null;
        return [
          '<div class="page-in">',
          RF.ui.head("editor .Resolute", "Editor de sites", "Monte um site e publique como nome.Resolute."),
          RF.ui.empty(
            "code",
            "Você está como visitante",
            "Entre na conta do ResoluteFlow para abrir os seus projetos.",
            '<button class="btn primary" data-goto="conta">' + RF.icon("user", 15) + "Entrar na conta</button>"
          ),
          "</div>",
        ].join("");
      }

      if (S.open || S.openLoading) return RF.editorView.site(S);
      if (!S.listDone && !S.listLoading) loadList(ctx);
      return RF.editorView.list(S);
    },

    bind: function (root, ctx) {
      root.querySelectorAll("[data-goto]").forEach(function (button) {
        button.addEventListener("click", function () {
          ctx.goPage(button.getAttribute("data-goto"));
        });
      });

      var reload = root.querySelector("[data-reload]");
      if (reload) {
        reload.addEventListener("click", function () {
          S.listDone = false;
          ctx.rerender();
        });
      }

      root.querySelectorAll("[data-open]").forEach(function (button) {
        button.addEventListener("click", function () {
          openSite(ctx, button.getAttribute("data-open"));
        });
      });

      var create = root.querySelector("[data-create]");
      if (create) {
        var createError = root.querySelector("[data-create] [data-error]");
        create.addEventListener("submit", function (event) {
          event.preventDefault();
          var button = create.querySelector("button[type=submit]");
          var name = create.elements.name.value.trim().toLowerCase();
          var title = create.elements.title.value.trim();

          if (!/^[a-z0-9][a-z0-9-]{1,23}$/.test(name)) {
            if (createError) {
              createError.textContent = "Use de 2 a 24 caracteres: letras minúsculas, números e hífen.";
              createError.hidden = false;
            }
            return;
          }

          if (createError) createError.hidden = true;
          button.disabled = true;
          button.textContent = "Criando…";

          var files = RF.editor.starterFiles();
          send(ctx, {
            action: "save",
            name: name,
            title: title || name,
            files: JSON.stringify(files),
            entry: RF.editor.defaultEntry(files),
            published: false,
          }).then(function (res) {
            if (res && res.status === 200 && res.body && res.body.site) {
              S.listDone = false;
              ctx.toast("Site criado");
              openSite(ctx, res.body.site.id);
              return;
            }
            button.disabled = false;
            button.innerHTML = RF.icon("plus", 14) + "Criar site";
            if (createError) {
              createError.textContent =
                res && res.body && res.body.error === "name_taken"
                  ? "Já existe um site com este endereço."
                  : "Não foi possível criar o site.";
              createError.hidden = false;
            }
          });
        });
      }

      var back = root.querySelector("[data-back]");
      if (back) {
        back.addEventListener("click", function () {
          S.open = null;
          S.openLoading = false;
          S.active = "";
          S.dirty = false;
          S.listDone = false;
          ctx.rerender();
        });
      }

      root.querySelectorAll("[data-file]").forEach(function (button) {
        button.addEventListener("click", function () {
          setActive(ctx, button.getAttribute("data-file"));
        });
      });

      var nameInput = root.querySelector("[data-name]");
      if (nameInput) {
        nameInput.addEventListener("input", function () {
          S.open.name = nameInput.value.trim().toLowerCase();
          S.dirty = true;
        });
      }

      var titleInput = root.querySelector("[data-title]");
      if (titleInput) {
        titleInput.addEventListener("input", function () {
          S.open.title = titleInput.value;
          S.dirty = true;
        });
      }

      var code = root.querySelector("[data-code]");
      if (code) {
        code.addEventListener("input", function () {
          S.open.files = S.open.files.map(function (item) {
            return item.path === S.active
              ? { id: item.id, path: item.path, kind: item.kind, content: code.value }
              : item;
          });
          S.dirty = true;
        });
      }

      var add = root.querySelector("[data-add]");
      if (add) {
        add.addEventListener("submit", function (event) {
          event.preventDefault();
          var value = add.elements.path.value.trim().replace(/^\/+/, "");
          if (!value) return;
          var exists = S.open.files.some(function (item) {
            return item.path.toLowerCase() === value.toLowerCase();
          });
          if (exists) {
            ctx.toast("Este arquivo já existe");
            return;
          }
          S.open.files.push({ id: RF.editor.uid(), path: value, kind: "file", content: "" });
          S.dirty = true;
          setActive(ctx, value);
        });
      }

      var remove = root.querySelector("[data-remove]");
      if (remove) {
        remove.addEventListener("click", function () {
          if (!S.active || !window.confirm("Apagar o arquivo " + S.active + "?")) return;
          S.open.files = S.open.files.filter(function (item) {
            return item.path !== S.active;
          });
          var first = S.open.files.filter(function (item) {
            return item.kind === "file";
          })[0];
          S.dirty = true;
          setActive(ctx, first ? first.path : "");
        });
      }

      var save = root.querySelector("[data-save]");
      if (save) {
        save.addEventListener("click", function () {
          save.disabled = true;
          saveOpen(ctx).then(function () {
            save.disabled = false;
          });
        });
      }

      var publish = root.querySelector("[data-publish]");
      if (publish) {
        publish.addEventListener("click", function () {
          publish.disabled = true;
          var next = !S.open.published;
          send(ctx, { action: "publish", id: S.open.id, published: next }).then(function (res) {
            publish.disabled = false;
            if (res && res.status === 200) {
              S.open.published = next;
              S.listDone = false;
              ctx.toast(next ? "Site publicado" : "Site despublicado");
              ctx.rerender();
              return;
            }
            ctx.toast("Não foi possível publicar agora");
          });
        });
      }

      var preview = root.querySelector("[data-preview]");
      if (preview) {
        preview.addEventListener("click", function () {
          ctx.preview(RF.editor.buildDoc(S.open.files, S.open.entry || RF.editor.defaultEntry(S.open.files)));
        });
      }

      var del = root.querySelector("[data-delete]");
      if (del) {
        del.addEventListener("click", function () {
          if (!window.confirm("Apagar o site " + S.open.name + ".Resolute? Isso não volta.")) return;
          send(ctx, { action: "delete", id: S.open.id }).then(function (res) {
            if (res && res.status === 200) {
              ctx.toast("Site apagado");
              S.open = null;
              S.active = "";
              S.listDone = false;
              ctx.rerender();
            }
          });
        });
      }
    },
  };
})();