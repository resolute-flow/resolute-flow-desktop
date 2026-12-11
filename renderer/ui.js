/* Peças pequenas que todas as páginas usam: texto seguro, selo de site,
   cartões, linhas de lista, títulos de seção e estados vazios. */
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

  var fav = function (host, title) {
    var label = initials(host || title || "?");
    return '<span class="fav t' + tone(host || title) + '"><i>' + esc(label) + "</i></span>";
  };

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
      (item.icon ? '<span class="tile-ic">' + RF.icon(item.icon, 19) + "</span>" : fav(host, item.title)) +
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
      RF.icon(icon || "spark", 22) +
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
    return (
      '<button class="chip' +
      (on ? " on" : "") +
      '" ' +
      (attrs || "") +
      ">" +
      esc(label) +
      "</button>"
    );
  };

  var kbd = function (text) {
    return '<kbd class="kbd">' + esc(text) + "</kbd>";
  };

  var list = function (items, cls) {
    return '<div class="' + (cls || "rows") + '">' + items.join("") + "</div>";
  };

  return {
    esc: esc,
    tone: tone,
    initials: initials,
    fav: fav,
    head: head,
    sec: sec,
    tile: tile,
    row: row,
    empty: empty,
    chip: chip,
    kbd: kbd,
    list: list,
  };
})();