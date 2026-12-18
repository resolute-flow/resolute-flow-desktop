/* As peças do editor .Resolute: os arquivos de um projeto, o arquivo de
   entrada e a página única que a pré-visualização mostra. */
(function () {
  RF.editor = RF.editor || {};

  var OPEN = "<" + "script";
  var CLOSE = "</" + "script>";

  RF.editor.uid = function () {
    return "f" + Math.random().toString(36).slice(2, 10);
  };

  function file(path, content) {
    return { id: RF.editor.uid(), path: path, kind: "file", content: content };
  }

  RF.editor.starterFiles = function () {
    return [
      file(
        "index.html",
        '<main class="pagina">\n  <h1>Meu site .Resolute</h1>\n  <p class="texto">Edite os arquivos e veja a prévia antes de publicar.</p>\n  <button class="botao" onclick="contar()">Clique aqui</button>\n  <p class="contador" id="contador">0 cliques</p>\n</main>'
      ),
      file(
        "estilos.css",
        "* { box-sizing: border-box; }\nbody { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #05070d; color: #e8f1fb; font-family: system-ui, sans-serif; }\n.pagina { max-width: 560px; padding: 48px 24px; }\nh1 { font-size: 34px; margin: 16px 0; font-weight: 500; }\n.texto { color: #9fb0c4; line-height: 1.7; }\n.botao { margin-top: 24px; padding: 11px 18px; border-radius: 10px; border: 1px solid rgba(34,200,255,.4); background: rgba(34,200,255,.12); color: #67e8ff; cursor: pointer; }\n.contador { font-family: monospace; font-size: 12px; color: #6c7d92; }"
      ),
      file(
        "script.js",
        'let cliques = 0;\nfunction contar() {\n  cliques += 1;\n  document.getElementById("contador").textContent = cliques === 1 ? "1 clique" : cliques + " cliques";\n}'
      ),
    ];
  };

  RF.editor.defaultEntry = function (files) {
    var index = files.filter(function (item) {
      return item.kind === "file" && /(^|\/)index\.html?$/i.test(item.path);
    })[0];
    var any = files.filter(function (item) {
      return item.kind === "file" && /\.html?$/i.test(item.path);
    })[0];
    return (index && index.path) || (any && any.path) || "";
  };

  /* aceita o formato novo (files em JSON) e converte projetos antigos */
  RF.editor.parseFiles = function (site) {
    if (site.files) {
      try {
        var parsed = JSON.parse(site.files);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed
            .filter(function (item) {
              return item && typeof item.path === "string" && item.path.trim();
            })
            .map(function (item) {
              return {
                id: item.id || RF.editor.uid(),
                path: String(item.path).replace(/^\/+/, "").replace(/\/+$/, ""),
                kind: item.kind === "folder" ? "folder" : "file",
                content: typeof item.content === "string" ? item.content : "",
              };
            });
        }
      } catch (error) {
        /* projeto antigo: monta a partir de html/css/js */
      }
    }

    if (site.html || site.css || site.js) {
      var legacy = [];
      if (site.html) legacy.push(file("index.html", site.html));
      if (site.css) legacy.push(file("estilos.css", site.css));
      if (site.js) legacy.push(file("script.js", site.js));
      if (legacy.length) return legacy;
    }

    return RF.editor.starterFiles();
  };

  /* a prévia é uma página só: o HTML escolhido, todos os CSS e os JS no fim */
  RF.editor.buildDoc = function (files, entry) {
    var htmlFile =
      files.filter(function (item) {
        return item.kind === "file" && item.path === entry && /\.html?$/i.test(item.path);
      })[0] ||
      files.filter(function (item) {
        return item.kind === "file" && /(^|\/)index\.html?$/i.test(item.path);
      })[0] ||
      files.filter(function (item) {
        return item.kind === "file" && /\.html?$/i.test(item.path);
      })[0];

    var raw = htmlFile ? htmlFile.content || "" : "<h1>Nenhum arquivo HTML no projeto</h1>";
    var css = files
      .filter(function (item) {
        return item.kind === "file" && /\.css$/i.test(item.path);
      })
      .map(function (item) {
        return item.content || "";
      })
      .join("\n\n");
    var js = files
      .filter(function (item) {
        return item.kind === "file" && /\.(js|mjs)$/i.test(item.path);
      })
      .map(function (item) {
        return item.content || "";
      })
      .join("\n;\n");

    var doc = raw
      .replace(/<link[^>]*stylesheet[^>]*>/gi, "")
      .replace(new RegExp(OPEN + "[^>]*\\ssrc=[^>]*>\\s*" + CLOSE, "gi"), "");

    var style = css ? "<style>" + css + "</style>" : "";
    var script = js ? OPEN + ">" + js + CLOSE : "";

    if (/<html[\s>]/i.test(doc)) {
      var page = /<head[\s>]/i.test(doc) ? doc : doc.replace(/<html([^>]*)>/i, "<html$1><head></head>");
      page = page.replace(/<\/head>/i, style + "</head>");
      return /<\/body>/i.test(page) ? page.replace(/<\/body>/i, script + "</body>") : page + script;
    }

    return (
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      style + "</head><body>" + doc + script + "</body></html>"
    );
  };
})();