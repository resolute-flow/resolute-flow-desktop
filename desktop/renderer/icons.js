/* Os ícones do ResoluteFlow, desenhados na mesma malha de 24px do site:
   traço 1,7, cantos arredondados, sem preenchimento. Cada nome aqui é o mesmo
   glifo que a interface do site usa — nada de ícone genérico. */
(function () {
  var RF = (window.RF = window.RF || {});

  var GLYPHS = {
    /* ── a família própria do navegador ───────────────────────────────── */
    home: '<path d="M3.2 10.7 12 3.4l8.8 7.3"/><path d="M5.6 9.4v7.9a3.3 3.3 0 0 0 3.3 3.3h6.2a3.3 3.3 0 0 0 3.3-3.3V9.4"/><path d="M9.9 20.6v-4.4h4.2v4.4"/>',
    history: '<path d="M3.7 12a8.4 8.4 0 1 0 2.9-6.3"/><path d="M3.4 4.8v3.7h3.7"/><path d="M12 7.9V12l3.1 1.9"/>',
    star: '<path d="M12 3.7l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.8l5.8-.8z"/>',
    panel: '<rect x="3.4" y="4.7" width="17.2" height="14.6" rx="3"/><path d="M14.5 4.7v14.6"/><path d="M6.9 9h4.2M6.9 12.4h4.2"/>',
    profile: '<circle cx="12" cy="8.5" r="3.5"/><path d="M4.9 20.3a7.5 7.5 0 0 1 14.2 0"/>',
    tune: '<path d="M3.6 6.6h4.2M12.6 6.6h7.8"/><circle cx="10.2" cy="6.6" r="2.2"/><path d="M3.6 12h7.6M15.6 12h4.8"/><circle cx="13.4" cy="12" r="2.2"/><path d="M3.6 17.4h2.6M10.6 17.4h9.8"/><circle cx="8.4" cy="17.4" r="2.2"/>',
    shield: '<path d="M12 3.3l7 2.6v6.2c0 4.2-2.9 7-7 8.7-4.1-1.7-7-4.5-7-8.7V5.9z"/><circle cx="12" cy="10.4" r="1.8"/><path d="M12 12.2v2.7"/>',
    shieldOff: '<path d="M12 3.3l7 2.6v6.2c0 4.2-2.9 7-7 8.7-4.1-1.7-7-4.5-7-8.7V5.9z"/><path d="M5.4 5.2 18.6 18.8"/>',
    logout: '<path d="M14.6 20.4H6.5a1.9 1.9 0 0 1-1.9-1.9V5.5a1.9 1.9 0 0 1 1.9-1.9h8.1"/><path d="M18.2 8.7l3.2 3.3-3.2 3.3"/><path d="M21.4 12h-8.8"/>',
    command: '<path d="M8.9 4.6a2.4 2.4 0 1 1-2.4 2.4v9.9a2.4 2.4 0 1 1 2.4-2.4h6.2a2.4 2.4 0 1 1 2.4 2.4V7a2.4 2.4 0 1 1-2.4 2.4H8.9z"/>',
    info: '<circle cx="12" cy="12" r="8.4"/><path d="M12 11.3v5.3"/><path d="M12 7.9v.1"/>',
    close: '<path d="M6.6 6.6l10.8 10.8M17.4 6.6L6.6 17.4"/>',
    spark: '<path d="M12 3.6l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9z"/><path d="M18.4 16.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    search: '<circle cx="10.9" cy="10.9" r="6.3"/><path d="M15.6 15.6l4.4 4.4"/>',
    globe: '<circle cx="12" cy="12" r="8.4"/><path d="M3.7 12h16.6"/><path d="M12 3.6c2.3 2.4 3.5 5.3 3.5 8.4S14.3 18 12 20.4C9.7 18 8.5 15.1 8.5 12S9.7 6 12 3.6z"/>',
    users: '<circle cx="9.4" cy="8.6" r="3.1"/><path d="M3.6 19.6a5.9 5.9 0 0 1 11.6 0"/><path d="M16.2 5.9a3.1 3.1 0 0 1 0 6"/><path d="M18.1 14.7a5.9 5.9 0 0 1 2.4 4.9"/>',
    pulse: '<path d="M3.4 12.6h3.5l1.9-5.5 3.2 10.4 1.9-4.9h6.7"/>',
    eye: '<path d="M2.9 12S6.6 5.8 12 5.8 21.1 12 21.1 12 17.4 18.2 12 18.2 2.9 12 2.9 12z"/><circle cx="12" cy="12" r="2.8"/>',
    bookmark: '<path d="M6.7 4h10.6v16.4L12 16.2 6.7 20.4z"/>',
    at: '<circle cx="11.4" cy="12" r="8.4"/><circle cx="11.4" cy="12" r="3.4"/><path d="M14.8 12V9.7a2.4 2.4 0 0 1 4.8 0V12"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.3 4.6v3.9h-3.9"/>',
    back: '<path d="M19.6 12H4.8"/><path d="M11 5.4 4.4 12l6.6 6.6"/>',
    forward: '<path d="M4.4 12h14.8"/><path d="M13 5.4 19.6 12 13 18.6"/>',
    ghost: '<path d="M5.6 19.6V10a6.4 6.4 0 0 1 12.8 0v9.6l-2.3-1.7-2.1 1.7-2-1.7-2 1.7-2.1-1.7z"/><path d="M9.8 10.2v.1M14.2 10.2v.1"/>',
    more: '<path d="M12 6.2v.1M12 12v.1M12 17.8v.1"/>',
    chevron: '<path d="M6.6 9.7 12 15.1l5.4-5.4"/>',
    sidebar: '<rect x="3.4" y="4.7" width="17.2" height="14.6" rx="3"/><path d="M9.4 4.7v14.6"/>',
    code: '<path d="M9.2 8.1 5 12l4.2 3.9"/><path d="M14.8 8.1 19 12l-4.2 3.9"/>',
    verified: '<path d="M12 2.9 19.6 7.1v9.8L12 21.1 4.4 16.9V7.1z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.6"/>',
    admin: '<path d="M12 3.2 19.2 6v5.6c0 3.7-2.6 7-7.2 9.2-4.6-2.2-7.2-5.5-7.2-9.2V6z"/><path d="M9.1 10.4 12 12.4l2.9-2"/><path d="M9.1 14.4h5.8"/>',
    owner: '<path d="M4.6 15.6 3.2 7.9l4.5 3.1L12 5.2l4.3 5.8 4.5-3.1-1.4 7.7z"/><path d="M6.6 19.1h10.8"/><path d="M12 11.9l1.2 1.6-1.2 1.6-1.2-1.6z"/>',
    maker: '<path d="M20.3 12a8.3 8.3 0 1 1-3-6.4"/><path d="M9.5 15.2l1-3.2 6-6 2.1 2.1-6 6z"/><path d="M9.5 15.2 8 18.1l2.9-1.4"/>',

    /* ── os glifos que o site usa nas abas e nos painéis ──────────────── */
    plus: '<path d="M12 5v14M5 12h14"/>',
    square: '<rect x="4" y="4" width="16" height="16" rx="2.4"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    terminal: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    volumeOff: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M16 21h3a2 2 0 0 0 2-2v-3M8 21H5a2 2 0 0 1-2-2v-3"/>',
    minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3M16 3v3a2 2 0 0 0 2 2h3M16 21v-3a2 2 0 0 1 2-2h3M8 21v-3a2 2 0 0 0-2-2H3"/>',
    lock: '<rect x="4.8" y="10.4" width="14.4" height="9.4" rx="2.4"/><path d="M8.4 10.4V7.9a3.6 3.6 0 0 1 7.2 0v2.5"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/>',
    mail: '<rect x="3.4" y="5.4" width="17.2" height="13.2" rx="2.6"/><path d="m4.4 7.2 7.6 5.6 7.6-5.6"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.9V12l3.1 1.9"/>',
    check: '<path d="m5.4 12.6 4.2 4.2 9-9.6"/>',
    trash: '<path d="M4.6 7.2h14.8"/><path d="M9.4 7.2V5.4a1.6 1.6 0 0 1 1.6-1.6h2a1.6 1.6 0 0 1 1.6 1.6v1.8"/><path d="M6.6 7.2l.9 11.4a2 2 0 0 0 2 1.8h5a2 2 0 0 0 2-1.8l.9-11.4"/>',
    folder: '<path d="M3.6 7.6a2 2 0 0 1 2-2h3.3l2 2.4h7.5a2 2 0 0 1 2 2v7.6a2 2 0 0 1-2 2H5.6a2 2 0 0 1-2-2z"/>',
    file: '<path d="M13.6 3.6H7.4a2 2 0 0 0-2 2v12.8a2 2 0 0 0 2 2h9.2a2 2 0 0 0 2-2V8.6z"/><path d="M13.6 3.6v5h5"/>',
    play: '<path d="M8.4 5.6 18 12l-9.6 6.4z"/>',
    pause: '<path d="M9.2 5.4v13.2M14.8 5.4v13.2"/>',
    image: '<rect x="3.6" y="4.8" width="16.8" height="14.4" rx="2.6"/><circle cx="9" cy="10" r="1.6"/><path d="m5.2 17.4 4.6-4.6 3.2 3.2 2.6-2.6 3.2 3.2"/>',
    calendar: '<rect x="3.8" y="5.6" width="16.4" height="14.4" rx="2.6"/><path d="M3.8 10.2h16.4"/><path d="M8.2 3.4v3.4M15.8 3.4v3.4"/>',
    edit: '<path d="M16.4 4.2a2.2 2.2 0 0 1 3.1 3.1L8.6 18.2l-4.2 1.1 1.1-4.2z"/>',
    copy: '<rect x="8.6" y="8.6" width="11.6" height="11.6" rx="2.4"/><path d="M15.4 8.6V6.2a2.4 2.4 0 0 0-2.4-2.4H6.2a2.4 2.4 0 0 0-2.4 2.4v6.8a2.4 2.4 0 0 0 2.4 2.4h2.4"/>',
    list: '<path d="M8.6 6.4h11.8M8.6 12h11.8M8.6 17.6h11.8"/><path d="M4.2 6.4v.1M4.2 12v.1M4.2 17.6v.1"/>',
    arrow: '<path d="M5.2 12h13.6"/><path d="M13.4 6.6 18.8 12l-5.4 5.4"/>',
    upRight: '<path d="M7.4 16.6 16.6 7.4"/><path d="M9.4 7.4h7.2v7.2"/>',
    sparkles:
      '<path d="M11.4 3.8l1.6 4.2 4.2 1.6-4.2 1.6-1.6 4.2-1.6-4.2L5.6 9.6l4.2-1.6z"/><path d="M17.4 14.8l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z"/><path d="M5.4 4.4v2.4M4.2 5.6h2.4"/>',
    external:
      '<path d="M14.6 4.4h5v5"/><path d="M19.6 4.4 12 12"/><path d="M18.4 14.2v4.2a1.9 1.9 0 0 1-1.9 1.9H5.7a1.9 1.9 0 0 1-1.9-1.9V7.6a1.9 1.9 0 0 1 1.9-1.9h4.2"/>',
    power: '<path d="M12 3.6v8.2"/><path d="M7.1 6.4a7.2 7.2 0 1 0 9.8 0"/>',
    text: '<path d="M5.4 7.4V5.2h13.2v2.2"/><path d="M12 5.2v13.6"/><path d="M9.2 18.8h5.6"/>',
    braces:
      '<path d="M9.4 4.6c-1.9 0-2.6 1.1-2.6 3v2.2c0 1.2-.7 1.9-1.9 2.2 1.2.3 1.9 1 1.9 2.2v2.2c0 1.9.7 3 2.6 3"/><path d="M14.6 4.6c1.9 0 2.6 1.1 2.6 3v2.2c0 1.2.7 1.9 1.9 2.2-1.2.3-1.9 1-1.9 2.2v2.2c0 1.9-.7 3-2.6 3"/>',
    key: '<circle cx="8.8" cy="8.8" r="3.6"/><path d="M11.4 11.4 19.6 19.6"/><path d="M15.6 15.6l-1.9 1.9"/><path d="M17.8 17.8l-1.9 1.9"/>',
    calc: '<rect x="5.2" y="3.4" width="13.6" height="17.2" rx="2.4"/><path d="M8.6 7.4h6.8"/><path d="M8.8 12h.1M12 12h.1M15.2 12h.1M8.8 16.2h.1M12 16.2h.1M15.2 16.2h.1"/>',
    ruler:
      '<path d="M14.8 3.6 20.4 9.2 9.2 20.4 3.6 14.8z"/><path d="M8.4 10.4l1.8 1.8"/><path d="M11.4 7.4l1.8 1.8"/><path d="M5.4 13.4l1.8 1.8"/>',
    palette:
      '<path d="M12 3.6a8.4 8.4 0 1 0 0 16.8c1.4 0 2.1-.9 2.1-2.1 0-1.4 1-2.3 2.4-2.3h1.5a2.4 2.4 0 0 0 2.4-2.4c0-4.5-3.8-8-8.4-8z"/><path d="M8.2 9.6v.1M11.4 7.8v.1M14.8 9.6v.1"/>',
  };

  var ALIASES = {
    grid: "panel",
    tools: "wrench",
    logo: "spark",
    newtab: "plus",
    account: "profile",
    id: "at",
    email: "mail",
    loja: "spark",
    extensoes: "panel",
    drive: "folder",
    documentos: "file",
    planilhas: "list",
    apresentacoes: "image",
    agenda: "calendar",
    notas: "edit",
    tarefas: "check",
    contatos: "users",
    fotos: "image",
    musica: "play",
    admin: "shield",
    editor: "code",
    pen: "edit",
    reload: "refresh",
    download: "download",
    favoritos: "star",
    historico: "history",
    configuracoes: "tune",
    perfil: "profile",
    atalhos: "command",
    sobre: "info",
    conta: "profile",
    diretorio: "compass",
    ferramentas: "wrench",
    inicio: "home",
  };

  RF.icon = function (name, size, options) {
    var key = ALIASES[name] || name;
    var body = GLYPHS[key] || GLYPHS.globe;
    var px = Number(size) || 16;
    var fill = options && options.fill ? "currentColor" : "none";
    return (
      '<svg class="ic" width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="' + fill +
      '" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + "</svg>"
    );
  };

  RF.hasIcon = function (name) {
    return Boolean(GLYPHS[ALIASES[name] || name]);
  };

  /* A marca: exatamente o mesmo arquivo do ícone do app, recortado em squircle. */
  RF.mark = function (size) {
    var px = Number(size) || 32;
    return (
      '<img class="brand-img" src="icon.png" width="' + px + '" height="' + px +
      '" alt="ResoluteFlow" draggable="false">'
    );
  };

  /* cada página interna tem o seu glifo, como nas abas do site */
  RF.pageIcon = function (key) {
    var map = {
      inicio: "plus",
      newtab: "plus",
      diretorio: "compass",
      ferramentas: "wrench",
      historico: "history",
      favoritos: "star",
      downloads: "download",
      conta: "profile",
      configuracoes: "settings",
      sobre: "info",
      perfil: "user",
      atalhos: "command",
      admin: "shield",
      owner: "owner",
      editor: "code",
      id: "at",
      site: "verified",
      email: "mail",
      loja: "spark",
      extensoes: "panel",
    };
    return map[key] || "globe";
  };
})();