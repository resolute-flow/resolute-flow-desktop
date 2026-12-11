/* Diretório do ResoluteFlow: endereços reais agrupados por assunto, guardados
   dentro do app. Nada aqui depende da rede: a lista abre mesmo sem internet. */
window.RF = window.RF || {};

RF.catalog = [
  {
    id: "ia",
    label: "Inteligência artificial",
    hint: "assistentes, imagens e áudio",
    sites: [
      ["ChatGPT", "https://chat.openai.com", "assistente da OpenAI"],
      ["Claude", "https://claude.ai", "assistente da Anthropic"],
      ["Gemini", "https://gemini.google.com"],
      ["Copilot", "https://copilot.microsoft.com"],
      ["Perplexity", "https://www.perplexity.ai", "busca com fontes"],
      ["DeepSeek", "https://chat.deepseek.com"],
      ["Le Chat", "https://chat.mistral.ai"],
      ["Grok", "https://grok.com"],
      ["Hugging Face", "https://huggingface.co", "modelos abertos"],
      ["Midjourney", "https://www.midjourney.com", "imagens"],
      ["Leonardo AI", "https://leonardo.ai"],
      ["Runway", "https://runwayml.com", "vídeo"],
      ["ElevenLabs", "https://elevenlabs.io", "voz sintética"],
      ["Suno", "https://suno.com", "música"],
      ["Poe", "https://poe.com"],
      ["NotebookLM", "https://notebooklm.google.com", "estudar documentos"],
    ],
  },
  {
    id: "busca",
    label: "Busca e conhecimento",
    hint: "pesquisadores e enciclopédias",
    sites: [
      ["Google", "https://www.google.com"],
      ["Bing", "https://www.bing.com"],
      ["DuckDuckGo", "https://duckduckgo.com", "sem rastreio"],
      ["Brave Search", "https://search.brave.com"],
      ["Startpage", "https://www.startpage.com"],
      ["Ecosia", "https://www.ecosia.org"],
      ["Qwant", "https://www.qwant.com"],
      ["Wolfram Alpha", "https://www.wolframalpha.com", "cálculos"],
      ["Google Acadêmico", "https://scholar.google.com", "artigos"],
      ["Internet Archive", "https://archive.org", "páginas antigas"],
      ["Wikipedia", "https://pt.wikipedia.org"],
      ["Wikcionário", "https://pt.wiktionary.org"],
      ["Wikidata", "https://www.wikidata.org"],
    ],
  },
  {
    id: "redes",
    label: "Redes e comunidades",
    hint: "conversas e criadores",
    sites: [
      ["Instagram", "https://www.instagram.com"],
      ["X", "https://x.com"],
      ["Facebook", "https://www.facebook.com"],
      ["TikTok", "https://www.tiktok.com"],
      ["Reddit", "https://www.reddit.com"],
      ["LinkedIn", "https://www.linkedin.com"],
      ["Threads", "https://www.threads.net"],
      ["Bluesky", "https://bsky.app"],
      ["Mastodon", "https://mastodon.social"],
      ["Pinterest", "https://br.pinterest.com"],
      ["Tumblr", "https://www.tumblr.com"],
      ["Discord", "https://discord.com/app"],
      ["Telegram Web", "https://web.telegram.org"],
      ["WhatsApp Web", "https://web.whatsapp.com"],
      ["Twitch", "https://www.twitch.tv"],
    ],
  },
  {
    id: "video",
    label: "Vídeo e streaming",
    hint: "filmes, séries e canais",
    sites: [
      ["YouTube", "https://www.youtube.com"],
      ["Netflix", "https://www.netflix.com"],
      ["Prime Video", "https://www.primevideo.com"],
      ["Disney+", "https://www.disneyplus.com"],
      ["Max", "https://www.max.com"],
      ["Globoplay", "https://globoplay.globo.com"],
      ["Crunchyroll", "https://www.crunchyroll.com", "animes"],
      ["Apple TV", "https://tv.apple.com"],
      ["Vimeo", "https://vimeo.com"],
      ["Dailymotion", "https://www.dailymotion.com"],
      ["Pluto TV", "https://pluto.tv", "canais grátis"],
      ["TED", "https://www.ted.com", "palestras"],
      ["Rumble", "https://rumble.com"],
      ["Kick", "https://kick.com"],
    ],
  },
  {
    id: "musica",
    label: "Música e áudio",
    hint: "playlists, rádio e letras",
    sites: [
      ["Spotify", "https://open.spotify.com"],
      ["YouTube Music", "https://music.youtube.com"],
      ["Deezer", "https://www.deezer.com"],
      ["Apple Music", "https://music.apple.com"],
      ["SoundCloud", "https://soundcloud.com"],
      ["Bandcamp", "https://bandcamp.com"],
      ["Tidal", "https://tidal.com"],
      ["Last.fm", "https://www.last.fm"],
      ["Genius", "https://genius.com", "letras"],
      ["Radio Garden", "https://radio.garden", "rádios do mundo"],
    ],
  },
  {
    id: "noticias",
    label: "Notícias",
    hint: "Brasil e mundo",
    sites: [
      ["G1", "https://g1.globo.com"],
      ["Folha de S.Paulo", "https://www1.folha.uol.com.br"],
      ["Estadão", "https://www.estadao.com.br"],
      ["UOL", "https://www.uol.com.br"],
      ["Reuters", "https://www.reuters.com"],
      ["BBC Brasil", "https://www.bbc.com/portuguese"],
      ["CNN Brasil", "https://www.cnnbrasil.com.br"],
      ["Metrópoles", "https://www.metropoles.com"],
      ["Agência Brasil", "https://agenciabrasil.ebc.com.br"],
      ["Nexo Jornal", "https://www.nexojornal.com.br"],
      ["The Guardian", "https://www.theguardian.com"],
      ["TechCrunch", "https://techcrunch.com"],
      ["The Verge", "https://www.theverge.com"],
    ],
  },
  {
    id: "estudos",
    label: "Estudos",
    hint: "cursos, idiomas e exercícios",
    sites: [
      ["Khan Academy", "https://pt.khanacademy.org"],
      ["Coursera", "https://www.coursera.org"],
      ["edX", "https://www.edx.org"],
      ["Duolingo", "https://www.duolingo.com", "idiomas"],
      ["Alura", "https://www.alura.com.br"],
      ["Udemy", "https://www.udemy.com"],
      ["Fundação Bradesco", "https://www.ev.org.br", "cursos grátis"],
      ["MIT OpenCourseWare", "https://ocw.mit.edu"],
      ["Brasil Escola", "https://brasilescola.uol.com.br"],
      ["PhET", "https://phet.colorado.edu/pt_BR/", "simulações"],
      ["Quizlet", "https://quizlet.com", "flashcards"],
      ["AnkiWeb", "https://ankiweb.net"],
    ],
  },
  {
    id: "dev",
    label: "Desenvolvimento",
    hint: "código, deploy e documentação",
    sites: [
      ["GitHub", "https://github.com"],
      ["GitLab", "https://gitlab.com"],
      ["Stack Overflow", "https://stackoverflow.com"],
      ["MDN", "https://developer.mozilla.org/pt-BR/"],
      ["npm", "https://www.npmjs.com"],
      ["Vercel", "https://vercel.com"],
      ["Netlify", "https://www.netlify.com"],
      ["Cloudflare", "https://dash.cloudflare.com"],
      ["CodePen", "https://codepen.io"],
      ["Replit", "https://replit.com"],
      ["DevDocs", "https://devdocs.io"],
      ["Can I Use", "https://caniuse.com"],
      ["Regex101", "https://regex101.com"],
      ["Hacker News", "https://news.ycombinator.com"],
    ],
  },
  {
    id: "design",
    label: "Design e imagem",
    hint: "editar, criar e baixar",
    sites: [
      ["Figma", "https://www.figma.com"],
      ["Canva", "https://www.canva.com"],
      ["Photopea", "https://www.photopea.com", "editor grátis"],
      ["Unsplash", "https://unsplash.com", "fotos"],
      ["Pexels", "https://www.pexels.com"],
      ["Pixabay", "https://pixabay.com"],
      ["Dribbble", "https://dribbble.com"],
      ["Behance", "https://www.behance.net"],
      ["Coolors", "https://coolors.co", "paletas"],
      ["Remove.bg", "https://www.remove.bg", "remover fundo"],
      ["Squoosh", "https://squoosh.app", "comprimir imagem"],
      ["GIPHY", "https://giphy.com"],
    ],
  },
  {
    id: "trabalho",
    label: "Trabalho e produtividade",
    hint: "e-mail, arquivos e reuniões",
    sites: [
      ["Gmail", "https://mail.google.com"],
      ["Google Drive", "https://drive.google.com"],
      ["Google Agenda", "https://calendar.google.com"],
      ["Google Docs", "https://docs.google.com"],
      ["Notion", "https://www.notion.so"],
      ["Trello", "https://trello.com"],
      ["Asana", "https://app.asana.com"],
      ["Slack", "https://app.slack.com"],
      ["Microsoft 365", "https://www.office.com"],
      ["Outlook", "https://outlook.live.com"],
      ["Teams", "https://teams.microsoft.com"],
      ["Miro", "https://miro.com"],
      ["Zoom", "https://zoom.us"],
      ["Google Meet", "https://meet.google.com"],
    ],
  },
  {
    id: "compras",
    label: "Compras e delivery",
    hint: "lojas, comida e usados",
    sites: [
      ["Amazon", "https://www.amazon.com.br"],
      ["Mercado Livre", "https://www.mercadolivre.com.br"],
      ["Shopee", "https://shopee.com.br"],
      ["AliExpress", "https://pt.aliexpress.com"],
      ["Magazine Luiza", "https://www.magazineluiza.com.br"],
      ["Americanas", "https://www.americanas.com.br"],
      ["Casas Bahia", "https://www.casasbahia.com.br"],
      ["Shein", "https://br.shein.com"],
      ["OLX", "https://www.olx.com.br"],
      ["Enjoei", "https://www.enjoei.com.br"],
      ["iFood", "https://www.ifood.com.br"],
      ["Uber Eats", "https://www.ubereats.com"],
    ],
  },
  {
    id: "financas",
    label: "Finanças",
    hint: "bancos, investimentos e câmbio",
    sites: [
      ["Nubank", "https://nubank.com.br"],
      ["Itaú", "https://www.itau.com.br"],
      ["Banco do Brasil", "https://www.bb.com.br"],
      ["Caixa", "https://www.caixa.gov.br"],
      ["Santander", "https://www.santander.com.br"],
      ["Inter", "https://inter.co"],
      ["Mercado Pago", "https://www.mercadopago.com.br"],
      ["TradingView", "https://br.tradingview.com"],
      ["Investing.com", "https://br.investing.com"],
      ["Tesouro Direto", "https://www.tesourodireto.com.br"],
      ["CoinMarketCap", "https://coinmarketcap.com"],
      ["Serasa", "https://www.serasa.com.br"],
    ],
  },
  {
    id: "jogos",
    label: "Jogos",
    hint: "lojas, tabuleiro e indies",
    sites: [
      ["Steam", "https://store.steampowered.com"],
      ["Epic Games", "https://store.epicgames.com"],
      ["GOG", "https://www.gog.com"],
      ["Xbox", "https://www.xbox.com"],
      ["PlayStation", "https://www.playstation.com"],
      ["Nintendo", "https://www.nintendo.com"],
      ["Roblox", "https://www.roblox.com"],
      ["Chess.com", "https://www.chess.com"],
      ["Lichess", "https://lichess.org"],
      ["itch.io", "https://itch.io", "indies"],
      ["CrazyGames", "https://www.crazygames.com"],
      ["Gartic", "https://gartic.io"],
    ],
  },
  {
    id: "viagem",
    label: "Viagem",
    hint: "passagens, hotéis e mapas",
    sites: [
      ["Google Maps", "https://www.google.com/maps"],
      ["Skyscanner", "https://www.skyscanner.com.br"],
      ["Booking.com", "https://www.booking.com"],
      ["Airbnb", "https://www.airbnb.com.br"],
      ["Decolar", "https://www.decolar.com"],
      ["Trivago", "https://www.trivago.com.br"],
      ["Uber", "https://m.uber.com"],
      ["Rome2Rio", "https://www.rome2rio.com"],
      ["FlixBus", "https://www.flixbus.com.br"],
      ["Tripadvisor", "https://www.tripadvisor.com.br"],
      ["INMET", "https://portal.inmet.gov.br", "previsão"],
    ],
  },
  {
    id: "saude",
    label: "Saúde e bem-estar",
    hint: "treino, sono e informação",
    sites: [
      ["Strava", "https://www.strava.com"],
      ["MyFitnessPal", "https://www.myfitnesspal.com"],
      ["Tua Saúde", "https://www.tuasaude.com"],
      ["Minha Vida", "https://www.minhavida.com.br"],
      ["Fiocruz", "https://portal.fiocruz.br"],
      ["OMS", "https://www.who.int"],
      ["Headspace", "https://www.headspace.com", "meditação"],
      ["Sleep Foundation", "https://www.sleepfoundation.org"],
    ],
  },
  {
    id: "servicos",
    label: "Governo e serviços",
    hint: "documentos, contas e direitos",
    sites: [
      ["Gov.br", "https://www.gov.br"],
      ["Meu INSS", "https://meu.inss.gov.br"],
      ["Receita Federal", "https://www.gov.br/receitafederal/pt-br"],
      ["Correios", "https://www.correios.com.br", "rastreamento"],
      ["Detran-SP", "https://www.detran.sp.gov.br"],
      ["Poupatempo", "https://www.poupatempo.sp.gov.br"],
      ["Consumidor.gov.br", "https://www.consumidor.gov.br"],
      ["Banco Central", "https://www.bcb.gov.br"],
    ],
  },
  {
    id: "arquivos",
    label: "Arquivos e utilitários",
    hint: "pdf, transferência e testes",
    sites: [
      ["WeTransfer", "https://wetransfer.com"],
      ["Google Fotos", "https://photos.google.com"],
      ["Dropbox", "https://www.dropbox.com"],
      ["OneDrive", "https://onedrive.live.com"],
      ["MEGA", "https://mega.nz"],
      ["iLovePDF", "https://www.ilovepdf.com/pt"],
      ["PDF24", "https://tools.pdf24.org/pt/"],
      ["Convertio", "https://convertio.co/pt/"],
      ["TinyWow", "https://tinywow.com"],
      ["Speedtest", "https://www.speedtest.net"],
      ["Downdetector", "https://downdetector.com.br"],
    ],
  },
];

RF.featured = [
  "https://www.youtube.com",
  "https://chat.openai.com",
  "https://www.instagram.com",
  "https://mail.google.com",
  "https://open.spotify.com",
  "https://github.com",
  "https://www.mercadolivre.com.br",
  "https://www.netflix.com",
  "https://www.notion.so",
  "https://g1.globo.com",
  "https://www.canva.com",
  "https://www.google.com/maps",
];

RF.host = function (url) {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch (e) {
    return "";
  }
};

RF.siteName = function (url) {
  var host = RF.host(url);
  if (!host) return "Site";
  return host.split(".")[0].replace(/[-_]/g, " ").replace(/\b\w/g, function (c) {
    return c.toUpperCase();
  });
};

/* acha um endereço no diretório pelo nome digitado */
RF.findSite = function (name) {
  var needle = String(name || "").toLowerCase();
  for (var g = 0; g < RF.catalog.length; g++) {
    var group = RF.catalog[g];
    for (var s = 0; s < group.sites.length; s++) {
      if (group.sites[s][0].toLowerCase() === needle) return group.sites[s][1];
    }
  }
  return "";
};

/* todas as entradas achatadas, para a busca do diretório e as sugestões */
RF.allSites = (function () {
  var out = [];
  RF.catalog.forEach(function (group) {
    group.sites.forEach(function (site) {
      out.push({ name: site[0], url: site[1], note: site[2] || "", group: group.id, groupLabel: group.label });
    });
  });
  return out;
})();