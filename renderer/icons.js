/* Os ícones do navegador, desenhados aqui dentro. Nada de biblioteca externa:
   cada traço é nosso, no mesmo estilo (24x24, traço 1.7, pontas redondas). */
window.RF = window.RF || {};

RF.icons = {
  home: '<path d="M4 11.6 12 5l8 6.6"/><path d="M6.6 10.6V19h10.8v-8.4"/>',
  grid: '<rect x="3.6" y="3.6" width="7" height="7" rx="1.8"/><rect x="13.4" y="3.6" width="7" height="7" rx="1.8"/><rect x="3.6" y="13.4" width="7" height="7" rx="1.8"/><rect x="13.4" y="13.4" width="7" height="7" rx="1.8"/>',
  tools: '<path d="M15.2 6.4a3.7 3.7 0 0 1 4.9 4.9L10.6 20.8a2.6 2.6 0 0 1-3.7-3.7z"/><path d="m8.6 15.6-2.2-2.2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.4V12l3.2 2"/>',
  star: '<path d="m12 4.2 2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>',
  download: '<path d="M12 4v10.4"/><path d="m7.4 10.4 4.6 4.2 4.6-4.2"/><path d="M5 19.2h14"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 3.4v2.2M12 18.4v2.2M4.6 7.6l1.9 1.1M17.5 15.3l1.9 1.1M4.6 16.4l1.9-1.1M17.5 8.7l1.9-1.1"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.4"/><circle cx="12" cy="7.9" r="1" fill="currentColor" stroke="none"/>',
  user: '<circle cx="12" cy="8.4" r="3.6"/><path d="M5.2 20c.8-3.6 3.6-5.4 6.8-5.4s6 1.8 6.8 5.4"/>',
  search: '<circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 4.2 4.2"/>',
  globe:
    '<circle cx="12" cy="12" r="8.5"/><path d="M3.7 9.6h16.6M3.7 14.4h16.6"/><path d="M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5S14.4 18.2 12 20.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5z"/>',
  lock: '<rect x="5" y="10.4" width="14" height="9.6" rx="2.4"/><path d="M8.6 10.4V8a3.4 3.4 0 0 1 6.8 0v2.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  forward: '<path d="m9 5 7 7-7 7"/>',
  reload: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>',
  menu: '<circle cx="12" cy="5.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor" stroke="none"/>',
  trash: '<path d="M4.6 7h14.8"/><path d="M9.6 7V5.2h4.8V7"/><path d="m6.6 7 .9 12.3h9l.9-12.3"/><path d="M10.6 10.6v6M13.4 10.6v6"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14.4V19H5V6h4.6"/>',
  copy: '<rect x="8.6" y="8.6" width="10.8" height="10.8" rx="2"/><path d="M15.4 5.6H6.6A1.6 1.6 0 0 0 5 7.2v8.8"/>',
  check: '<path d="m5 12.6 4.6 4.4L19 7.6"/>',
  chevron: '<path d="m9.5 6 6 6-6 6"/>',
  calc: '<rect x="5" y="3.6" width="14" height="16.8" rx="2.6"/><path d="M8.6 8.2h6.8"/><path d="M9 12.2h.02M12 12.2h.02M15 12.2h.02M9 15.6h.02M12 15.6h.02M15 15.6h.02M9 18.4h.02M12 18.4h.02M15 18.4h.02"/>',
  text: '<path d="M5 6.4h14M5 11.2h14M5 16h8.6"/>',
  key: '<circle cx="8.6" cy="12" r="3.4"/><path d="M12 12h8"/><path d="M17.2 12v2.8M20 12v2"/>',
  palette:
    '<path d="M12 3.6a8.4 8.4 0 1 0 0 16.8c1.4 0 2-1 2-1.9 0-1.6-1.6-1.6-1.6-3 0-1 .8-1.8 2-1.8h1.6c2 0 3.4-1.4 3.4-3.3 0-3.7-3.3-6.8-7.4-6.8z"/><circle cx="8" cy="9.6" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="7.6" r=".9" fill="currentColor" stroke="none"/><circle cx="15.6" cy="9.4" r=".9" fill="currentColor" stroke="none"/>',
  braces:
    '<path d="M9.4 4.6C6.8 4.6 7.4 8 7.4 9.5S6.4 12 5.2 12s2.2.5 2.2 2.5-.6 4.9 2 4.9"/><path d="M14.6 4.6c2.6 0 2 3.4 2 4.9s1 2.5 2.2 2.5-2.2.5-2.2 2.5.6 4.9-2 4.9"/>',
  hash: '<path d="M9.6 4 7.4 20M16.6 4l-2.2 16M4.4 9h15.2M3.6 15h15.2"/>',
  ruler: '<path d="m4 15.2 11.2-11.2 5 5L9 20.2z"/><path d="m8.4 10.8 2 2M11.6 7.6l2 2M5.2 14l2 2"/>',
  folder: '<path d="M4 7.6h5l1.6 2H20v8.8H4z"/>',
  file: '<path d="M7 4h7l4 4v12H7z"/><path d="M14 4v4h4"/>',
  spark: '<path d="m12 4 1.9 4.8 4.9 1.2-4 2.9.6 5.1-3.4-2.6-3.4 2.6.6-5.1-4-2.9 4.9-1.2z"/>',
  shield: '<path d="M12 3.8 19 6v6.1c0 4-3 6.5-7 8.1-4-1.6-7-4.1-7-8.1V6z"/>',
  book: '<path d="M5 5.4h6a2 2 0 0 1 2 2v12.2a2.4 2.4 0 0 0-2-1.6H5z"/><path d="M19 5.4h-6a2 2 0 0 0-2 2v12.2a2.4 2.4 0 0 1 2-1.6h6z"/>',
  list: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  stop: '<rect x="6.6" y="6.6" width="10.8" height="10.8" rx="1.6"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 5v4.6h4.6"/><path d="M12 8.4V12l2.8 1.8"/>',
  arrow: '<path d="M5 12h13"/><path d="m13 7 5 5-5 5"/>',
  bolt: '<path d="M13.2 3.4 6 13.6h4.6L10 20.6l7.2-10.2h-4.6z"/>',
  eye: '<path d="M2.8 12S6.2 6.6 12 6.6 21.2 12 21.2 12 17.8 17.4 12 17.4 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>',
  mail: '<rect x="3.6" y="5.6" width="16.8" height="12.8" rx="2.2"/><path d="m4.6 7.4 7.4 5.4 7.4-5.4"/>',
  cloud: '<path d="M7.4 18.2a3.6 3.6 0 0 1-.3-7.2 5 5 0 0 1 9.6-1.4 3.9 3.9 0 0 1 .3 8.6z"/>',
  power: '<path d="M12 4v7"/><path d="M7.4 6.6a7.2 7.2 0 1 0 9.2 0"/>',
  panel: '<rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2.4"/><path d="M9.4 4.6v14.8"/>',
  at: '<circle cx="12" cy="12" r="3.6"/><path d="M15.6 8.4v4.6c0 1.6.9 2.6 2.4 2.6 1.8 0 2.6-2 2.6-3.6A8.6 8.6 0 1 0 12 20.6c1.6 0 3-.4 4.2-1.2"/>',
  logout: '<path d="M14.6 5.4H6.4A1.8 1.8 0 0 0 4.6 7.2v9.6a1.8 1.8 0 0 0 1.8 1.8h8.2"/><path d="M16.4 8.6 19.8 12l-3.4 3.4"/><path d="M19.4 12H9.8"/>',
  command: '<path d="M9 9h6v6H9z"/><path d="M9 9a2.2 2.2 0 1 0-2.2-2.2V9zM15 9a2.2 2.2 0 1 1 2.2-2.2V9zM9 15a2.2 2.2 0 1 0-2.2 2.2V15zM15 15a2.2 2.2 0 1 1 2.2 2.2V15z"/>',
  ghost: '<path d="M5.4 20V9.4a6.6 6.6 0 0 1 13.2 0V20l-2.4-1.8-2.2 1.8-2-1.8-2 1.8-2.2-1.8z"/><path d="M9.6 10.4h.02M14.4 10.4h.02"/>',
  bookmark: '<path d="M6.6 4.6h10.8v15.2L12 15.6l-5.4 4.2z"/>',
  verified: '<path d="M12 3.4 14.6 6l3.6.2.2 3.6 2.2 2.2-2.2 2.6-.2 3.6-3.6.2L12 20.6 9.4 18l-3.6-.2-.2-3.6L3.4 12l2.2-2.6.2-3.6L9.4 6z"/><path d="m9.4 12.2 1.9 1.9 3.4-3.6"/>',
  upRight: '<path d="M7 17 17 7"/><path d="M9.4 7H17v7.6"/>',
  layers: '<path d="m12 4 8.4 4.2L12 12.4 3.6 8.2z"/><path d="m4.6 12 7.4 3.7 7.4-3.7"/><path d="m4.6 15.8 7.4 3.7 7.4-3.7"/>',
  zoom: '<circle cx="11" cy="11" r="6.2"/><path d="m15.6 15.6 4 4"/><path d="M8.8 11h4.4M11 8.8v4.4"/>',
  pen: '<path d="M15.6 4.8 19.2 8.4 8.8 18.8l-4.6 1 1-4.6z"/>',
  square: '<rect x="6.6" y="6.6" width="10.8" height="10.8" rx="1.6"/>',
  sparkles: '<path d="m12 4 1.7 4.3 4.3 1.1-3.6 2.6.5 4.6-2.9-2.3-2.9 2.3.5-4.6L6 9.4l4.3-1.1z"/><path d="M18.4 16.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
};

/* Um ícone qualquer, com tamanho e traço do navegador. */
RF.icon = function (name, size) {
  var inner = RF.icons[name] || RF.icons.globe;
  var px = Number(size) || 18;
  return (
    '<svg class="ic" width="' +
    px +
    '" height="' +
    px +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    inner +
    "</svg>"
  );
};

/* A marca: um squircle com o degradê do acento e um traço de "fluxo". */
RF.mark = function (size) {
  var px = Number(size) || 28;
  var id = "rfg" + Math.round(px) + Math.floor(Math.random() * 1e6);
  return (
    '<svg class="mark" width="' + px + '" height="' + px + '" viewBox="0 0 32 32" aria-hidden="true">' +
    '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="hsl(var(--primary))"/>' +
    '<stop offset="1" stop-color="hsl(var(--accent))"/>' +
    "</linearGradient></defs>" +
    '<rect x="1.4" y="1.4" width="29.2" height="29.2" rx="9.6" fill="url(#' + id + ')" opacity=".16"/>' +
    '<rect x="1.4" y="1.4" width="29.2" height="29.2" rx="9.6" fill="none" stroke="url(#' + id + ')" stroke-width="1.3"/>' +
    '<path d="M9.6 21.4c0-5.2 2.6-8 6.4-8 2.3 0 3.8 1.2 4.4 3.2" fill="none" stroke="url(#' + id + ')" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M10.4 10.6h7.4" fill="none" stroke="url(#' + id + ')" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>' +
    "</svg>"
  );
};