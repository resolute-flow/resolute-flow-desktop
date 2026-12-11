/* O que o navegador guarda no próprio PC: histórico, favoritos e preferências.
   Tudo em localStorage, nada sai da máquina. */
window.RF = window.RF || {};

RF.RELEASE = "https://github.com/resolute-flow/resolute-flow-desktop/releases/latest";
RF.RELEASE_EXE = RF.RELEASE + "/download/ResoluteFlow.exe";
RF.SITE = "https://resoluteflow.base44.app";

RF.store = (function () {
  var HISTORY = "rf.history";
  var FAVORITES = "rf.favorites";
  var SETTINGS = "rf.settings";
  var LIMIT = 400;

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

  var DEFAULTS = { engine: "duckduckgo", accent: "azul", fx: true, favicon: true };

  var ENGINES = [
    { id: "duckduckgo", label: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
    { id: "google", label: "Google", url: "https://www.google.com/search?q=" },
    { id: "bing", label: "Bing", url: "https://www.bing.com/search?q=" },
    { id: "brave", label: "Brave Search", url: "https://search.brave.com/search?q=" },
    { id: "startpage", label: "Startpage", url: "https://www.startpage.com/sp/search?query=" },
    { id: "ecosia", label: "Ecosia", url: "https://www.ecosia.org/search?q=" },
    { id: "wikipedia", label: "Wikipédia", url: "https://pt.wikipedia.org/w/index.php?search=" },
  ];

  function settings() {
    var saved = read(SETTINGS, {});
    return Object.assign({}, DEFAULTS, saved || {});
  }

  function saveSettings(patch) {
    var next = Object.assign(settings(), patch || {});
    write(SETTINGS, next);
    return next;
  }

  function engine() {
    var id = settings().engine;
    for (var i = 0; i < ENGINES.length; i++) if (ENGINES[i].id === id) return ENGINES[i];
    return ENGINES[0];
  }

  function searchUrl(query) {
    return engine().url + encodeURIComponent(String(query || ""));
  }

  function history() {
    var list = read(HISTORY, []);
    return Array.isArray(list) ? list : [];
  }

  function addVisit(visit) {
    if (!visit || !visit.url) return;
    var list = history().filter(function (item) {
      return item.url !== visit.url;
    });
    list.unshift({
      url: visit.url,
      title: visit.title || RF.host(visit.url) || visit.url,
      host: RF.host(visit.url),
      at: visit.at || Date.now(),
    });
    write(HISTORY, list.slice(0, LIMIT));
  }

  function removeVisit(url, at) {
    write(
      HISTORY,
      history().filter(function (item) {
        return !(item.url === url && item.at === at);
      })
    );
  }

  function clearHistory() {
    write(HISTORY, []);
  }

  function favorites() {
    var list = read(FAVORITES, []);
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
        FAVORITES,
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
    write(FAVORITES, list.slice(0, 200));
    return true;
  }

  function removeFavorite(url) {
    write(
      FAVORITES,
      favorites().filter(function (item) {
        return item.url !== url;
      })
    );
  }

  function clearFavorites() {
    write(FAVORITES, []);
  }

  return {
    ENGINES: ENGINES,
    settings: settings,
    saveSettings: saveSettings,
    engine: engine,
    searchUrl: searchUrl,
    history: history,
    addVisit: addVisit,
    removeVisit: removeVisit,
    clearHistory: clearHistory,
    favorites: favorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    removeFavorite: removeFavorite,
    clearFavorites: clearFavorites,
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