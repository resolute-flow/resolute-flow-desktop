/* O desenho do editor .Resolute: a lista de sites e a bancada de arquivos. */
(function () {
  RF.editorView = RF.editorView || {};

  function siteRow(site) {
    return [
      '<button class="row" data-open="' + RF.ui.esc(site.id) + '" style="width: 100%; text-align: left">',
      '<span class="fav"><i>' + RF.ui.esc(RF.ui.initials(site.name || "RF")) + "</i></span>",
      '<div class="row-main"><b>' + RF.ui.esc(site.name || "") + ".Resolute</b>",
      "<small>" + RF.ui.esc(site.title || site.name) + "</small></div>",
      '<span class="row-meta">' + (site.published ? "publicado" : "rascunho") + "</span>",
      "</button>",
    ].join("");
  }

  RF.editorView.list = function (S) {
    var sites = (S.list && S.list.sites) || [];

    var rows = sites.length
      ? sites.map(siteRow).join("")
      : RF.ui.empty("code", "Nenhum site ainda", "Crie o primeiro projeto aqui e publique como nome.Resolute.");

    var createForm = S.list && S.list.can_create
      ? [
          '<div class="panel"><div class="panel-head"><b>Novo site</b><span class="badge">nome.Resolute</span></div>',
          '<div class="panel-body"><form data-create>',
          '<div class="form-grid two">',
          '<div class="field"><label class="note" for="st-name">Endereço</label>',
          '<input class="input" id="st-name" name="name" maxlength="24" placeholder="meusite" spellcheck="false"></div>',
          '<div class="field"><label class="note" for="st-title">Título</label>',
          '<input class="input" id="st-title" name="title" maxlength="120" placeholder="Meu site"></div>',
          "</div>",
          '<p class="note" data-error hidden style="color: var(--danger, #ff6b81)"></p>',
          '<button class="btn primary" type="submit" style="margin-top: 10px">' + RF.icon("plus", 14) + "Criar site</button>",
          "</form></div></div>",
        ].join("")
      : '<p class="note">Só contas administradoras ou Owner criam sites .Resolute.</p>';

    var body = S.listDone && S.list
      ? ['<div class="panel"><div class="panel-body"><div class="rows">', rows, "</div></div></div>"].join("")
      : '<div class="panel"><div class="panel-body"><p class="note">' +
        RF.ui.esc(S.listDone ? S.listNotice : "Carregando os seus sites…") + "</p></div></div>";

    return [
      '<div class="page-in">',
      RF.ui.head(
        "editor .Resolute",
        "Seus sites",
        "Monte um site aqui dentro, veja a prévia e publique como nome.Resolute.",
        '<button class="btn" data-reload>' + RF.icon("reload", 15) + "Atualizar</button>"
      ),
      body,
      createForm,
      "</div>",
    ].join("");
  };

  RF.editorView.site = function (S) {
    if (S.openLoading) {
      return [
        '<div class="page-in">',
        RF.ui.head("editor .Resolute", "Abrindo o site…", "Carregando os arquivos."),
        '<div class="panel"><div class="panel-body"><p class="note">Um instante…</p></div></div></div>',
      ].join("");
    }

    if (!S.open) {
      return [
        '<div class="page-in">',
        RF.ui.head("editor .Resolute", "Não foi possível abrir", S.openError),
        '<button class="btn" data-back>' + RF.icon("back", 14) + "Voltar aos sites</button></div>",
      ].join("");
    }

    var open = S.open;
    var files = open.files.filter(function (item) {
      return item.kind !== "folder";
    });
    var current = files.filter(function (item) {
      return item.path === S.active;
    })[0];

    var tree = files
      .map(function (item) {
        return [
          '<button class="tree-item' + (item.path === (current ? current.path : "") ? " on" : "") +
            '" data-file="' + RF.ui.esc(item.path) + '">',
          RF.icon("file", 13) + "<span>" + RF.ui.esc(item.path) + "</span></button>",
        ].join("");
      })
      .join("");

    return [
      '<div class="page-in">',
      RF.ui.head(
        "editor .Resolute",
        open.name + ".Resolute" + (S.dirty ? " •" : ""),
        (open.published ? "Publicado" : "Rascunho") + " · " + open.files.length + " arquivos",
        [
          '<button class="btn" data-back>' + RF.icon("back", 14) + "Sites</button>",
          '<button class="btn" data-preview>' + RF.icon("eye", 14) + "Prévia</button>",
          '<button class="btn" data-publish>' + RF.icon("globe", 14) + (open.published ? "Despublicar" : "Publicar") + "</button>",
          '<button class="btn primary" data-save>' + RF.icon("check", 14) + "Salvar</button>",
        ].join("")
      ),
      '<div class="panel"><div class="panel-body"><div class="form-grid two">',
      '<div class="field"><label class="note" for="ed-name">Endereço</label>',
      '<input class="input" id="ed-name" data-name maxlength="24" value="' + RF.ui.esc(open.name) + '" spellcheck="false"></div>',
      '<div class="field"><label class="note" for="ed-title">Título</label>',
      '<input class="input" id="ed-title" data-title maxlength="120" value="' + RF.ui.esc(open.title || "") + '"></div>',
      "</div></div></div>",
      '<div class="editor-grid">',
      '<div class="panel"><div class="panel-head"><b>Arquivos</b><span class="badge">' + files.length + "</span></div>",
      '<div class="panel-body"><div class="tree">' + tree + "</div>",
      '<form data-add style="margin-top: 10px">',
      '<input class="input" name="path" placeholder="novo-arquivo.html" spellcheck="false">',
      '<button class="btn" type="submit" style="margin-top: 8px">' + RF.icon("plus", 13) + "Adicionar</button></form>",
      '<button class="btn danger" data-remove style="margin-top: 8px">' + RF.icon("trash", 13) + "Apagar arquivo</button>",
      "</div></div>",
      '<div class="panel"><div class="panel-head"><b>' + RF.ui.esc(current ? current.path : "Nenhum arquivo") + "</b>",
      '<span class="badge">código</span></div>',
      '<div class="panel-body"><textarea class="code" data-code spellcheck="false" placeholder="Escolha um arquivo">' +
      RF.ui.esc(current ? current.content : "") + "</textarea></div></div>",
      "</div>",
      '<div class="chips" style="margin-top: 10px">',
      '<button class="btn danger" data-delete>' + RF.icon("trash", 13) + "Apagar site</button>",
      "</div></div>",
    ].join("");
  };
})();