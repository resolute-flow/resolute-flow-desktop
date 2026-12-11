/* Ícones do ResoluteFlow, desenhados em traço próprio: nenhuma biblioteca,
   nenhum download. Todos cabem numa caixa 24×24 e herdam a cor do texto. */
window.RF = window.RF || {};

RF.ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  forward: '<path d="m9 5 7 7-7 7"/>',
  reload: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>',
  stop: '<path d="M7 7l10 10M17 7 7 17"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M7 7l10 10M17 7 7 17"/>',
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10.5V19h11v-8.5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  tools: '<path d="M14.5 6.5a3.5 3.5 0 0 0 4.6 4.6L21 13l-8 8-2-2 1.9-1.9a3.5 3.5 0 0 0-4.6-4.6L4 16l-2-2 8-8 2 2z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>',
  star: '<path d="m12 4 2.5 5.1 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M4.9 7.8l1.9 1.1M17.2 15.1l1.9 1.1M4.9 16.2l1.9-1.1M17.2 8.9l1.9-1.1"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".9"/>',
  download: '<path d="M12 4v10"/><path d="m8 10.5 4 4 4-4"/><path d="M5 19h14"/>',
  menu: '<circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5H5V6h5"/>',
  trash: '<path d="M4.5 7h15"/><path d="M9.5 7V5h5v2"/><path d="M6.5 7l.8 12h9.4l.8-12"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5H6A1.5 1.5 0 0 0 4.5 7v9"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  trash2: '<path d="M7 7l10 10M17 7 7 17"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10"/>',
  globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16"/><path d="M12 4c2.4 2.2 3.6 5 3.6 8s-1.2 5.8-3.6 8c-2.4-2.2-3.6-5-3.6-8S9.6 6.2 12 4z"/>',
  bolt: '<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>',
  text: '<path d="M5 6h14M12 6v13"/><path d="M9 19h6"/>',
  case: '<path d="M4 17 8 7l4 10"/><path d="M5.4 13.5h5.2"/><path d="M14 17l3-10 3 10"/><path d="M15 14h4"/>',
  code: '<path d="m9 8-4 4 4 4"/><path d="m15 8 4 4-4 4"/>',
  key: '<circle cx="8.5" cy="12" r="3.5"/><path d="M12 12h8"/><path d="M17 12v3"/><path d="M20 12v2.5"/>',
  calc: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 7.5h7"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  ruler: '<path d="M4 14.5 14.5 4l5.5 5.5L9.5 20z"/><path d="m9 10 1.8 1.8M12 7l1.8 1.8M6 13l1.8 1.8"/>',
  sparkle: '<path d="m12 4 1.7 4.3L18 10l-4.3 1.7L12 16l-1.7-4.3L6 10l4.3-1.7z"/><path d="M18 16.5 19 19l2.5 1-2.5 1-1 2.5"/>',
  shield: '<path d="M12 4 5.5 6.5v5.2c0 4 2.7 7 6.5 8.3 3.8-1.3 6.5-4.3 6.5-8.3V6.5z"/><path d="m9.2 12 2 2 3.6-3.8"/>',
};

RF.icon = function (name, cls) {
  var path = RF.ICONS[name] || RF.ICONS.globe;
  return '<svg class="ico ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + path + "</svg>";
};

/* marca do navegador: três arcos girando em torno de um núcleo — desenho
   próprio, sem letras, para funcionar em qualquer tamanho */
RF.mark = function (size) {
  var s = size || 40;
  return (
    '<svg class="mark" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" aria-hidden="true">' +
    '<defs><linearGradient id="rfmark" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="var(--primary)"/><stop offset="1" stop-color="var(--accent)"/>' +
    "</linearGradient></defs>" +
    '<circle cx="24" cy="24" r="19" fill="none" stroke="url(#rfmark)" stroke-opacity=".28" stroke-width="2"/>' +
    '<path d="M24 6a18 18 0 0 1 15.6 9" fill="none" stroke="url(#rfmark)" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M8.4 33A18 18 0 0 1 6.6 15" fill="none" stroke="url(#rfmark)" stroke-opacity=".65" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M24 15.5 33 32H15z" fill="none" stroke="url(#rfmark)" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<circle cx="24" cy="27" r="3" fill="var(--accent)"/>' +
    "</svg>"
  );
};