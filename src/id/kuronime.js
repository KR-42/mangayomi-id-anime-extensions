// Kuronime (https://kuronime.sbs) — a Laravel + Inertia.js (Svelte) site since
// its December 2026 rebuild; before that it was WordPress.
//
// Every page ships its data as JSON in `<script data-page="app"
// type="application/json">`: `{component, props, url, version}`. Listings,
// search, detail and the episode list are read from those props, not from the
// markup, so a restyle does not break them.
//   - catalogue /anime (+ /anime/page/N), filters q, genre, status, type;
//     props.anime[] + props.pagination {page, lastPage}.
//   - home / : props.rankings {day, week, month}, props.latest.all (episodes);
//     /page/N lists the latest episodes as props.anime[].
//   - series /anime/<slug> and episode /<slug>-episode-N-...: both carry
//     props.anime and props.episodes[] (oldest first, all of them at once;
//     One Piece has 1186).
//
// Streams are not read. The episode page's props.episode.servers is always
// empty; the player fetches its list from POST /api/v1/episodes/<slug>/stream,
// whose answer is encrypted for that page's own key pair (ECDH + AES-GCM).
// That is an access protection, and this repo does not work around those (see
// docs/SITE_NOTES.md §3), so getVideoList plays what the page itself offers
// and otherwise says why it cannot.

const mangayomiSources = [{
  "name": "Kuronime",
  "lang": "id",
  "baseUrl": "https://kuronime.sbs",
  "apiUrl": "",
  "iconUrl": "icons/kuronime.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.2.0",
  "pkgPath": "anime/src/id/kuronime.js",
  "hasCloudflare": false,
  "notes": "v0.2.0: Kuronime merombak total situsnya (Des 2026). Daftar anime, pencarian, filter, detail, dan daftar episode sudah berfungsi lagi. VIDEO BELUM BISA DIPUTAR: situs baru hanya memberi daftar video lewat pemutar terenkripsinya, dan ekstensi ini tidak membongkar proteksi semacam itu. Untuk menonton, buka episodenya lewat WebView. Domain bisa berpindah; atur di Pengaturan sumber."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// Values of the site's own filter form (props.filters.options, 7 Dec 2026).
const KURO_GENRES = [
  ["8bit", "8bit"], ["Action", "action"], ["Adult Cast", "adult-cast"], ["Adventure", "adventure"],
  ["Animation", "animation"], ["Anthropomorphic", "anthropomorphic"],
  ["Avant Garde", "avant-garde"], ["Award Winning", "award-winning"], ["Boys Love", "boys-love"],
  ["Cars", "cars"], ["CGDCT", "cgdct"], ["Childcare", "childcare"],
  ["Combat Sports", "combat-sports"], ["Comedy", "comedy"], ["Crime", "crime"],
  ["Crossdressing", "crossdressing"], ["Cultivation", "cultivation"],
  ["Delinquents", "delinquents"], ["Dementia", "dementia"], ["Demons", "demons"],
  ["Detective", "detective"], ["Donghua", "donghua"], ["Drama", "drama"], ["Ecchi", "ecchi"],
  ["Educational", "educational"], ["Erotica", "erotica"], ["Family", "family"],
  ["Fantasy", "fantasy"], ["Fighting", "fighting"], ["France", "france"],
  ["Gag Humor", "gag-humor"], ["Game", "game"], ["Girls Love", "girls-love"], ["Gore", "gore"],
  ["Gourmet", "gourmet"], ["Harem", "harem"], ["High Stakes Game", "high-stakes-game"],
  ["Historical", "historical"], ["Horror", "horror"], ["Idols (Female)", "idols-female"],
  ["Idols (Male)", "idols-male"], ["Isekai", "isekai"], ["Iyashikei", "iyashikei"],
  ["Josei", "josei"], ["Kids", "kids"], ["Life", "life"], ["Live Action", "live-action"],
  ["Love Polygon", "love-polygon"], ["Love Status Quo", "love-status-quo"], ["magi", "magi"],
  ["Magic", "magic"], ["Magical Sex Shift", "magical-sex-shift"], ["Mahou Shoujo", "mahou-shoujo"],
  ["Martial Art", "martial-art"], ["Martial Arts", "martial-arts"], ["Mature", "mature"],
  ["Mecha", "mecha"], ["Medical", "medical"], ["Military", "military"], ["Militer", "militer"],
  ["Movie", "movie"], ["Music", "music"], ["Mystery", "mystery"], ["Mythology", "mythology"],
  ["ONA", "ona"], ["Organized Crime", "organized-crime"], ["Otaku Culture", "otaku-culture"],
  ["OVA", "ova"], ["Parody", "parody"], ["Performing Arts", "performing-arts"], ["Pets", "pets"],
  ["Police", "police"], ["Psychological", "psychological"], ["Racing", "racing"],
  ["Reincarnation", "reincarnation"], ["Reverse Harem", "reverse-harem"], ["Romance", "romance"],
  ["Romantic Subtext", "romantic-subtext"], ["Samurai", "samurai"], ["School", "school"],
  ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"], ["Shoujo Ai", "shoujo-ai"],
  ["Shounen", "shounen"], ["Shounen Ai", "shounen-ai"], ["Showbiz", "showbiz"],
  ["Slice of Life", "slice-of-life"], ["Space", "space"], ["Special", "special"],
  ["Sports", "sports"], ["Strategy Game", "strategy-game"], ["Super Power", "super-power"],
  ["Supernatural", "supernatural"], ["Survival", "survival"], ["Suspense", "suspense"],
  ["Team Sports", "team-sports"], ["Thriller", "thriller"], ["Time Travel", "time-travel"],
  ["Tokusatsu", "tokusatsu"], ["Urban Fantasy", "urban-fantasy"], ["Vampire", "vampire"],
  ["Video Game", "video-game"], ["Villainess", "villainess"], ["Visual Arts", "visual-arts"],
  ["Work Life", "work-life"], ["Workplace", "workplace"],
];
const KURO_STATUS = [
  ["Semua", ""], ["Ongoing", "ongoing"], ["Completed", "completed"], ["Upcoming", "upcoming"],
  ["Hiatus", "hiatus"], ["Canceled", "canceled"],
];
const KURO_TYPES = [
  ["Semua", ""], ["TV", "tv"], ["Movie", "movie"], ["OVA", "ova"], ["ONA", "ona"],
  ["Special", "special"], ["Music", "music"], ["Live Action", "live-action"], ["Donghua", "donghua"],
];
const KURO_SERVERS = ["Mp4Upload", "Pixeldrain", "Krakenfiles", "Vidhide"];

const KURO_NO_STREAM = "Kuronime: situs baru hanya memberi daftar video lewat pemutar terenkripsinya, " +
  "jadi episode belum bisa diputar dari ekstensi. Buka episode ini lewat WebView untuk menonton.";

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://kuronime.sbs");
  }

  get supportsLatest() {
    return true;
  }

  /**
   * The Inertia page object of a URL, or null. A refusal throws, so it reaches
   * the app's error card instead of a blank.
   */
  async pageData(url) {
    const res = await this.client.get(url, this.getHeaders(url));
    const challenged = res && res.headers && res.headers["cf-mitigated"];
    if (res && (res.statusCode === 403 || res.statusCode === 503 || challenged)) {
      throw new Error("Situs menolak permintaan (HTTP " + res.statusCode +
        "). Buka WebView lalu coba lagi.");
    }
    if (!res || !res.body || res.statusCode >= 400) {
      console.log("kuronime: gagal memuat " + url);
      return null;
    }
    const page = kuroPage(res.body);
    if (!page) console.log("kuronime: data halaman tidak ditemukan di " + url);
    return page;
  }

  // ------------------------------------------------------------- listings

  /** Page 1 is the site's own ranking; later pages continue with the catalogue. */
  async getPopular(page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    if (n > 1) return this.catalogue({}, "", n - 1);
    const data = await this.pageData(this.resolve("/"));
    const rankings = (data && data.props.rankings) || {};
    const cards = [].concat(rankings.month || [], rankings.week || [], rankings.day || []);
    const list = this.cards(cards);
    if (!list.length) return this.catalogue({}, "", 1);
    return { list: list, hasNextPage: true };
  }

  /** Latest episodes; each links to its episode, which getDetail resolves to the series. */
  async getLatestUpdates(page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const data = await this.pageData(this.resolve(n === 1 ? "/" : "/page/" + n));
    if (!data) return this.emptyPage();
    const props = data.props;
    if (n === 1) {
      return {
        list: this.cards((props.latest && props.latest.all) || []),
        hasNextPage: (parseInt(props.latestLastPage, 10) || 1) > 1,
      };
    }
    return { list: this.cards(props.anime || []), hasNextPage: kuroHasNext(props.pagination) };
  }

  async search(query, page, filters) {
    return this.catalogue(this.selected(filters), cleanText(query), page);
  }

  async catalogue(params, text, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const query = [];
    if (text) query.push("q=" + encodeQuery(text));
    ["genre", "status", "type"].forEach(function (key) {
      // Plain `genre=isekai`: the bracketed `genre[]=` form is ignored by the site.
      if (params[key]) query.push(key + "=" + encodeQuery(params[key]));
    });
    const path = (n === 1 ? "/anime" : "/anime/page/" + n) + (query.length ? "?" + query.join("&") : "");
    const data = await this.pageData(this.resolve(path));
    if (!data) return this.emptyPage();
    return { list: this.cards(data.props.anime || []), hasNextPage: kuroHasNext(data.props.pagination) };
  }

  /** Site cards ({title, poster, href}) as list items, one per title. */
  cards(cards) {
    const seen = {};
    const list = [];
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i] || {};
      const href = safeString(card.href);
      const title = cleanText(card.title);
      if (!href || !title || seen[title]) continue;
      seen[title] = true;
      list.push(this.item(title, safeString(card.poster), this.resolve(href)));
    }
    return list;
  }

  selected(filters) {
    const out = { status: "", type: "", genre: "" };
    (filters || []).forEach(function (filter) {
      if (!filter || !filter.values || !filter.type || !(filter.type in out)) return;
      const option = filter.values[parseInt(filter.state, 10) || 0];
      if (option) out[filter.type] = safeString(option.value);
    });
    return out;
  }

  // --------------------------------------------------------------- detail

  /** A series page and an episode page both carry the series and its episodes. */
  async getDetail(url) {
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const data = await this.pageData(this.resolve(url));
    const anime = data && data.props.anime;
    if (!anime || !cleanText(anime.title)) {
      console.log("kuronime: detail tidak ditemukan: " + url);
      return empty;
    }
    const labels = function (rows) {
      return (rows || []).map(function (row) { return cleanText(row && row.label); }).filter(Boolean);
    };
    const facts = [
      ["Tipe", anime.type], ["Tayang", anime.aired], ["Musim", anime.premiered],
      ["Durasi", anime.duration], ["Skor", anime.score], ["Rating", anime.rating],
    ].filter(function (pair) {
      return safeString(pair[1]);
    }).map(function (pair) {
      return pair[0] + ": " + safeString(pair[1]);
    });

    const detail = {
      name: cleanTitle(anime.title),
      imageUrl: safeString(anime.poster),
      link: this.relativize(this.resolve(safeString(anime.href) || url)),
      description: [cleanText(decodeEntities(safeString(anime.description))), facts.join(" · ")]
        .filter(Boolean).join("\n\n"),
      author: labels(anime.studios).join(", "),
      artist: "",
      genre: labels(anime.genres),
      episodes: this.episodesOf(data.props.episodes),
    };
    const status = kuroStatus(anime.status);
    if (status !== null) detail.status = status;
    return detail;
  }

  /** The site lists episodes oldest first; the app shows newest first. */
  episodesOf(rows) {
    const seen = {};
    const out = [];
    const list = rows || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const row = list[i] || {};
      const href = safeString(row.href);
      if (!href) continue;
      const link = this.relativize(this.resolve(href));
      if (seen[link]) continue;
      seen[link] = true;
      const number = safeString(row.number);
      const name = (number ? "Episode " + number : cleanText(row.title) || "Episode") +
        (row.filler ? " (Filler)" : "");
      out.push({ name: name, url: link, dateUpload: "", scanlator: "" });
    }
    return out;
  }

  // --------------------------------------------------------------- videos

  /**
   * Plays the embeds the episode page itself lists (props.episode.servers).
   * Since the December 2026 rebuild that list is empty and the real one sits
   * behind the player's encrypted exchange, which is not read: the error says
   * so instead of leaving an empty player.
   */
  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const data = await this.pageData(pageUrl);
    const episode = data && data.props.episode;
    if (!episode) throw new Error("Kuronime: halaman episode tidak terbaca (" + url + ").");
    const embeds = kuroEmbeds(episode.servers);
    if (!embeds.length) throw new Error(KURO_NO_STREAM);

    const self = this;
    const found = await this.mapLimit(embeds, 2, function (embed) {
      return self.resolveEmbed(embed, pageUrl);
    });
    const results = [];
    found.forEach(function (videos) {
      (videos || []).forEach(function (video) { results.push(video); });
    });
    if (!results.length) {
      throw new Error("Kuronime: " + embeds.length + " server dicoba (" +
        embeds.map(function (e) { return e.server; }).join(", ") +
        "), tidak ada yang menghasilkan video.");
    }
    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  async resolveEmbed(embed, pageUrl) {
    const reason = unsupportedReason(embed.url);
    if (reason) {
      console.log("kuronime: server " + embed.server + " tidak didukung (" + reason + ")");
      return [];
    }
    if (!isSupportedHost(embed.url)) {
      console.log("kuronime: server " + embed.server + " tidak didukung (belum ada ekstraktor untuk " + hostOf(embed.url) + ")");
      return [];
    }
    const found = await extractByHost(this, embed.url, pageUrl, embed.quality, "Hardsub ID");
    if (!found.videos.length) console.log("kuronime: " + embed.server + " tidak menghasilkan stream");
    return found.videos.map(function (video) {
      video.server = embed.server;
      video.quality = qualityLabel(resolutionOf(video.quality) || embed.quality, embed.server, "Hardsub ID");
      return video;
    });
  }

  // -------------------------------------------------------- configuration

  getFilterList() {
    const select = function (type, name, pairs) {
      return {
        type_name: "SelectFilter",
        type: type,
        name: name,
        state: 0,
        values: pairs.map(function (pair) {
          return { type_name: "SelectOption", name: pair[0], value: pair[1] };
        }),
      };
    };
    return [
      select("status", "Status", KURO_STATUS),
      select("type", "Tipe", KURO_TYPES),
      select("genre", "Genre", [["Semua", ""]].concat(KURO_GENRES)),
      { type_name: "HeaderFilter", type: "note", name: "Filter bisa digabung dengan kata kunci pencarian." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(KURO_SERVERS);
  }
}

/** The Inertia page object embedded in a page's HTML, or null. */
function kuroPage(html) {
  const match = /<script\b[^>]*\bdata-page="app"[^>]*>([\s\S]*?)<\/script>/i.exec(safeString(html));
  if (!match) return null;
  try {
    const page = JSON.parse(match[1]);
    return page && page.props && typeof page.props === "object" ? page : null;
  } catch (e) {
    console.log("kuronime: data halaman bukan JSON: " + e);
    return null;
  }
}

function kuroHasNext(pagination) {
  const p = pagination || {};
  return (parseInt(p.page, 10) || 1) < (parseInt(p.lastPage, 10) || 1);
}

/** The app's status codes: 0 ongoing, 1 completed, 2 hiatus, 3 canceled; null when unknown. */
function kuroStatus(value) {
  const text = safeString(value).toLowerCase();
  if (text.indexOf("ongoing") !== -1) return 0;
  if (text.indexOf("completed") !== -1) return 1;
  if (text.indexOf("hiatus") !== -1) return 2;
  if (text.indexOf("cancel") !== -1) return 3;
  return null;
}

/** props.episode.servers as {url, server, quality}; entries without an http(s) address are dropped. */
function kuroEmbeds(servers) {
  const seen = {};
  const out = [];
  (Array.isArray(servers) ? servers : []).forEach(function (row) {
    const item = row || {};
    let url = safeString(item.src || item.url || item.embed);
    if (/^\/\//.test(url)) url = "https:" + url;
    if (!/^https?:\/\//i.test(url) || seen[url]) return;
    seen[url] = true;
    const name = cleanText(item.name || item.label) || hostOf(url) || "Server";
    out.push({ url: url, server: name, quality: resolutionOf(name) });
  });
  return out;
}
