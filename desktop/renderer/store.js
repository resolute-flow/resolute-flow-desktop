/* O que o navegador guarda no próprio PC — histórico, favoritos e preferências.
   Fica tudo em localStorage: nada sai da máquina. A conta, essa sim, é do site
   (o token vive no processo principal, nunca aqui). */
window.RF = window.RF || {};

RF.SITE = "https://resoluteflow.base44.app";
RF.DOMAIN = "resoluteflow.base44.app";
RF.PERFIL = RF.SITE + "/perfil";
RF.RELEASE = "https://github.com/resolute-flow/resolute-flow-desktop/releases/latest";
RF.RELEASE_EXE = RF.RELEASE + "/download/ResoluteFlow.exe";
RF.AUTHORIZE = RF.SITE + "/id/autorizar?domain=" + RF.DOMAIN + "&state=desktop";

/* todas as páginas do navegador são código próprio: nenhuma aba abre a página
   do site. O mapa fica vazio porque a moldura ainda o consulta. */
RF.sitePages = {};

RF.store = (function () {
  var KEYS = { history: "rf.history", favorites: "rf.favorites", settings: "rf.settings" };
  var HISTORY_LIMIT = 600;
  var FAVORITES_LIMIT = 240;

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var value = JSON.parse(raw);
      return value == null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* sem espaço: segue sem gravar */
    }
  }

  var DEFAULTS = { engine: "resolute", accent: "azul", fx: true, favicons: true };

  /* As mesmas ferramentas do site: a pesquisa do app abre a busca própria do
     ResoluteFlow com a ferramenta escolhida — nada de mandar o assunto para
     fora do navegador. */
  var ENGINES = [
    { id: "resolute", label: "Resolute" },
    { id: "bing", label: "Bing" },
    { id: "duckduckgo", label: "DuckDuckGo" },
    { id: "seznam", label: "Seznam" },
    { id: "bingnews", label: "Bing Notícias" },
    { id: "wikipedia", label: "Wikipédia" },
    { id: "livros", label: "Open Library" },
    { id: "lugares", label: "OpenStreetMap" },
    { id: "stackoverflow", label: "Stack Overflow" },
    { id: "github", label: "GitHub" },
    { id: "npm", label: "npm" },
    { id: "hackernews", label: "Hacker News" },
  ];

  var ACCENTS = [
    { id: "azul", label: "Azul" },
    { id: "ciano", label: "Ciano" },
    { id: "violeta", label: "Violeta" },
    { id: "lima", label: "Lima" },
    { id: "ambar", label: "Âmbar" },
    { id: "carmim", label: "Carmim" },
  ];

  function settings() {
    return Object.assign({}, DEFAULTS, read(KEYS.settings, {}) || {});
  }

  function saveSettings(patch) {
    var next = Object.assign(settings(), patch || {});
    write(KEYS.settings, next);
    return next;
  }

  function engine() {
    var id = settings().engine;
    for (var i = 0; i < ENGINES.length; i++) if (ENGINES[i].id === id) return ENGINES[i];
    return ENGINES[0];
  }

  /* a pesquisa abre a busca do próprio navegador: o termo viaja num endereço
     interno e a lista aparece na moldura, nunca na página de resultados do site */
  function searchUrl(query) {
    return (
      "resoluteflow://busca?q=" +
      encodeURIComponent(String(query || "")) +
      "&fonte=" +
      encodeURIComponent(engine().id)
    );
  }

  /* ── histórico ──────────────────────────────────────────────────────── */

  function history() {
    var list = read(KEYS.history, []);
    return Array.isArray(list) ? list : [];
  }

  function addVisit(visit) {
    if (!visit || !visit.url || !/^https?:/i.test(visit.url)) return;
    var host = RF.host(visit.url) || visit.url;
    var list = history().filter(function (item) {
      return item.url !== visit.url;
    });
    list.unshift({
      url: visit.url,
      title: visit.title || host,
      host: host,
      at: Date.now(),
    });
    write(KEYS.history, list.slice(0, HISTORY_LIMIT));
  }

  function removeVisit(url, at) {
    write(
      KEYS.history,
      history().filter(function (item) {
        return !(item.url === url && item.at === at);
      })
    );
  }

  function clearHistory() {
    write(KEYS.history, []);
  }

  function topHosts(limit) {
    var map = {};
    history().forEach(function (item) {
      if (!item.host) return;
      if (!map[item.host]) map[item.host] = { host: item.host, count: 0, url: item.url, title: item.title };
      map[item.host].count += 1;
      if (item.at > (map[item.host].at || 0)) {
        map[item.host].at = item.at;
        map[item.host].url = item.url;
        map[item.host].title = item.title;
      }
    });
    return Object.keys(map)
      .map(function (host) {
        return map[host];
      })
      .sort(function (a, b) {
        return b.count - a.count;
      })
      .slice(0, limit || 6);
  }

  /* ── favoritos ──────────────────────────────────────────────────────── */

  function favorites() {
    var list = read(KEYS.favorites, []);
    return Array.isArray(list) ? list : [];
  }

  function isFavorite(url) {
    return favorites().some(function (item) {
      return item.url === url;
    });
  }

  function toggleFavorite(entry) {
    if (!entry || !entry.url) return false;
    var list = favorites();
    if (isFavorite(entry.url)) {
      write(
        KEYS.favorites,
        list.filter(function (item) {
          return item.url !== entry.url;
        })
      );
      return false;
    }
    list.unshift({
      url: entry.url,
      title: entry.title || RF.host(entry.url) || entry.url,
      host: RF.host(entry.url),
      at: Date.now(),
    });
    write(KEYS.favorites, list.slice(0, FAVORITES_LIMIT));
    return true;
  }

  function removeFavorite(url) {
    write(
      KEYS.favorites,
      favorites().filter(function (item) {
        return item.url !== url;
      })
    );
  }

  function clearFavorites() {
    write(KEYS.favorites, []);
  }

  function clearAll() {
    clearHistory();
    clearFavorites();
  }

  return {
    ENGINES: ENGINES,
    ACCENTS: ACCENTS,
    settings: settings,
    saveSettings: saveSettings,
    engine: engine,
    searchUrl: searchUrl,
    history: history,
    addVisit: addVisit,
    removeVisit: removeVisit,
    clearHistory: clearHistory,
    topHosts: topHosts,
    favorites: favorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    removeFavorite: removeFavorite,
    clearFavorites: clearFavorites,
    clearAll: clearAll,
  };
})();

/* um endereço digitado é site ou é pesquisa? */
RF.looksLikeUrl = function (value) {
  var text = String(value || "").trim();
  if (!text) return false;
  if (/^https?:\/\//i.test(text)) return true;
  if (/^localhost(:\d+)?(\/|$)/i.test(text) || /^127\.0\.0\.1(:\d+)?(\/|$)/i.test(text)) return true;
  return !/\s/.test(text) && /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(text);
};

RF.timeAgo = function (stamp) {
  var diff = Date.now() - Number(stamp || 0);
  var min = Math.round(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return min + " min";
  var hours = Math.round(min / 60);
  if (hours < 24) return hours + " h";
  var days = Math.round(hours / 24);
  if (days < 7) return days + " d";
  return new Date(Number(stamp)).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
};

RF.dayLabel = function (stamp) {
  var date = new Date(Number(stamp || 0));
  var today = new Date();
  var yesterday = new Date(today.getTime() - 86400000);
  var same = function (a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  };
  if (same(date, today)) return "Hoje";
  if (same(date, yesterday)) return "Ontem";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
};

RF.today = function () {
  return new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
};

RF.greeting = function () {
  var hour = new Date().getHours();
  if (hour < 6) return "Boa madrugada";
  if (hour < 12) return "Bom dia";
  if (hour < 19) return "Boa tarde";
  return "Boa noite";
};

/* o relógio da nova aba, no mesmo formato do site: 14:07 */
RF.clock = function () {
  var now = new Date();
  var hours = String(now.getHours()).padStart(2, "0");
  var minutes = String(now.getMinutes()).padStart(2, "0");
  return hours + ":" + minutes;
};