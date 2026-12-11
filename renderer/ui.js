/* As peças pequenas das páginas, com o mesmo desenho do site: etiqueta em
   letra monoespaçada, título grande, seções, cartões, linhas e estados vazios. */
window.RF = window.RF || {};

RF.ui = (function () {
  var esc = function (value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  /* cada site ganha sempre a mesma cor de selo */
  var tone = function (seed) {
    var text = String(seed || "");
    var sum = 0;
    for (var i = 0; i < text.length; i++) sum = (sum * 31 + text.charCodeAt(i)) % 9973;
    return sum % 6;
  };

  var initials = function (value) {
    var text = String(value || "").trim();
    if (!text) return "?";
    var parts = text.replace(/[@._-]+/g, " ").split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  /* o selo do site: a inicial aparece na hora e o logo de verdade toma o lugar
     assim que chega — a mesma corrente de fontes que o site usa */
  var FAV_SOURCES = function (host) {
    return [
      "https://www.google.com/s2/favicons?domain=" + host + "&sz=64",
      "https://icons.duckduckgo.com/ip3/" + host + ".ico",
    ];
  };

  var fav = function (host, title) {
    var letter = esc(initials(host || title || "?"));
    if (!host) return '<span class="fav"><i>' + letter + "</i></span>";
    return (
      '<span class="fav"><i>' +
      letter +
      '</i><img data-fav="' +
      esc(host) +
      '" alt="" referrerpolicy="no-referrer" loading="lazy" /></span>'
    );
  };

  /* liga cada selo à sua imagem: quem carrega ganha o logo, quem falha fica com a inicial */
  var bindFavicons = function (root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll("img[data-fav]"), function (img) {
      if (img.getAttribute("data-bound") === "1") return;
      img.setAttribute("data-bound", "1");
      var sources = FAV_SOURCES(img.getAttribute("data-fav") || "");
      var index = 0;
      img.addEventListener("load", function () {
        img.classList.add("loaded");
        if (img.parentNode) img.parentNode.classList.add("has-icon");
      });
      img.addEventListener("error", function () {
        index += 1;
        if (index < sources.length) img.src = sources[index];
      });
      img.src = sources[0];
    });
  };

  /* cabeçalho: etiqueta, título, resumo e ações */
  var head = function (eyebrow, title, sub, actions) {
    return (
      '<div class="page-head">' +
      '<div class="page-head-text">' +
      (eyebrow ? '<p class="eyebrow">' + esc(eyebrow) + "</p>" : "") +
      '<h1 class="page-title">' + esc(title) + "</h1>" +
      (sub ? '<p class="page-sub">' + esc(sub) + "</p>" : "") +
      "</div>" +
      (actions ? '<div class="page-actions">' + actions + "</div>" : "") +
      "</div>"
    );
  };

  var sec = function (title, body, extra) {
    return (
      '<section class="sec">' +
      '<div class="sec-head"><h2>' +
      esc(title) +
      "</h2>" +
      (extra || "") +
      "</div>" +
      body +
      "</section>"
    );
  };

  var tile = function (item) {
    var host = RF.host(item.url) || item.url;
    return (
      '<button class="tile" data-url="' +
      esc(item.url) +
      '" title="' +
      esc(item.title || host) +
      '">' +
      (item.icon ? '<span class="tile-ic">' + RF.icon(item.icon, 17) + "</span>" : fav(host, item.title)) +
      '<span class="tile-text"><b>' +
      esc(item.title || host) +
      "</b><small>" +
      esc(item.note || host) +
      "</small></span>" +
      (item.badge ? '<span class="tile-badge">' + esc(item.badge) + "</span>" : "") +
      "</button>"
    );
  };

  var row = function (item) {
    var host = RF.host(item.url) || "";
    return (
      '<div class="row">' +
      fav(host, item.title) +
      '<button class="row-main" data-url="' +
      esc(item.url) +
      '" title="' +
      esc(item.url || "") +
      '">' +
      "<b>" +
      esc(item.title || host || item.url) +
      "</b>" +
      "<small>" +
      esc(item.note || host) +
      "</small></button>" +
      '<span class="row-meta">' +
      esc(item.meta || "") +
      "</span>" +
      (item.actions ? '<span class="row-actions">' + item.actions + "</span>" : "") +
      "</div>"
    );
  };

  var empty = function (icon, title, text, action) {
    return (
      '<div class="empty">' +
      '<span class="empty-ic">' +
      RF.icon(icon || "spark", 18) +
      "</span>" +
      "<b>" +
      esc(title) +
      "</b>" +
      "<p>" +
      esc(text) +
      "</p>" +
      (action || "") +
      "</div>"
    );
  };

  var chip = function (label, attrs, on) {
    return '<button class="chip' + (on ? " on" : "") + '" ' + (attrs || "") + ">" + esc(label) + "</button>";
  };

  var kbd = function (text) {
    return '<kbd class="kbd">' + esc(text) + "</kbd>";
  };

  var list = function (items, cls) {
    return '<div class="' + (cls || "rows") + '">' + items.join("") + "</div>";
  };

  /* um link de seção, do mesmo jeito que o site usa nos títulos */
  var more = function (label, attrs) {
    return (
      '<button class="link" ' + (attrs || "") + ">" + esc(label) + " " + RF.icon("upRight", 12) + "</button>"
    );
  };

  return {
    esc: esc,
    tone: tone,
    initials: initials,
    fav: fav,
    bindFavicons: bindFavicons,
    head: head,
    sec: sec,
    tile: tile,
    row: row,
    empty: empty,
    chip: chip,
    kbd: kbd,
    list: list,
    more: more,
  };
})();