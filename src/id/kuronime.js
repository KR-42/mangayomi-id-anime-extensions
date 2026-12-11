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
// Streams are read through the player's own exchange. `props.episode.servers`
// is empty; the player POSTs /api/v1/episodes/<slug>/stream and receives
// {v:1, k, n, c}, sealed with ECDH P-256 + HKDF + AES-GCM for the key pair of
// that request. The extension performs the same exchange (src-shared/26-p256.js)
// and plays the HLS master in the answer, 240p-1080p. The segments are plain
// fMP4 (served under `.jpg` names, no EXT-X-KEY), so nothing else has to be
// touched — this reads the page's own public answer rather than defeating a
// protection.

const mangayomiSources = [{
  "name": "Kuronime",
  "lang": "id",
  "baseUrl": "https://kuronime.sbs",
  "apiUrl": "",
  "iconUrl": "icons/kuronime.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.3.1",
  "pkgPath": "anime/src/id/kuronime.js",
  "hasCloudflare": false,
  "notes": "v0.3.1: suara ikut diputar (audio situs ada di playlist terpisah dari video, kini diserahkan ke pemutar sebagai trek audio). Unduhan dimatikan: video situs berformat fMP4 dengan audio terpisah, yang tidak bisa disusun pengunduh HLS Mangayomi, jadi hasil unduhan dulu rusak (tanpa header dan tanpa suara). v0.3.0: video bisa diputar lagi. Situs memberi daftar server dalam jawaban terenkripsi yang hanya bisa dibuka kunci permintaan itu sendiri (ECDH P-256 + HKDF + AES-GCM); ekstensi kini membuka bungkusnya seperti pemutar situs, sehingga semua episode dapat ditonton hingga 1080p. Tautan HLS ditawarkan per kualitas; mirip pemutar situs, unduhan mengikuti kualitas yang diutamakan. v0.2.0: situs dirombak total (Des 2026) — daftar, pencarian, filter, detail, dan daftar episode berfungsi. Domain bisa berpindah; atur di Pengaturan sumber."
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
const KURO_SERVERS = ["Kuroplayer"];

/**
 * `document.documentElement.dataset.keyNamespace` on every Kuronime page
 * (`data-key-namespace="kuro"`). It salts the HKDF info string, so a change
 * here means the envelope's key derivation changed too.
 */
const KURO_KEY_NAMESPACE = "kuro";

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

  headerOf(res, name) {
    const headers = (res && res.headers) || {};
    const keys = Object.keys(headers);
    const want = name.toLowerCase();
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === want) return safeString(headers[keys[i]]);
    }
    return "";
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
   * Streams, via the player's own sealed exchange.
   *
   * `props.episode.servers` is empty on every episode; the player asks
   * POST /api/v1/episodes/<slug>/stream and gets `{v:1, k, n, c}` — an
   * ECDH-P256/HKDF/AES-GCM envelope that only the key pair of *that* request
   * can open (see src-shared/26-p256.js). The answer carries the HLS master,
   * whose variants run 240p-1080p. The same request is what the site's own
   * player makes, so this is reading the page's public answer, not breaking a
   * protection: no DRM sits on the segments (they are ordinary fMP4 served
   * under `.jpg` names).
   *
   * If the envelope cannot be opened, the embeds the page lists (when any) are
   * tried, so a change on their side degrades to the old path instead of an
   * empty player.
   */
  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const data = await this.pageData(pageUrl);
    const episode = data && data.props.episode;
    if (!episode) throw new Error("Kuronime: halaman episode tidak terbaca (" + url + ").");

    const slug = safeString(episode.slug) ||
      safeString(pathOf(pageUrl)).replace(/^\/+|\/+$/g, "");
    let failReason = "";

    if (slug) {
      try {
        const answer = await this.sealedStream(slug, pageUrl);
        const videos = await this.hlsVideos(answer, pageUrl);
        if (videos.length) {
          return sortVideos(videos, this.preferredQualities(), this.preferredServers());
        }
        failReason = "jawaban tidak memuat tautan HLS";
      } catch (e) {
        failReason = String((e && e.message) || e);
        console.log("kuronime: alur tersegel gagal: " + failReason);
      }
    }

    const embeds = kuroEmbeds(episode.servers);
    if (embeds.length) {
      const self = this;
      const found = await this.mapLimit(embeds, 2, function (embed) {
        return self.resolveEmbed(embed, pageUrl);
      });
      const results = [];
      found.forEach(function (videos) {
        (videos || []).forEach(function (video) { results.push(video); });
      });
      if (results.length) {
        return sortVideos(results, this.preferredQualities(), this.preferredServers());
      }
    }

    throw new Error("Kuronime: video episode ini tidak bisa diambil" +
      (failReason ? " (" + failReason + ")" : "") +
      ". Coba lagi beberapa saat, atau buka episodenya lewat WebView.");
  }

  /**
   * Ask /api/v1/episodes/<slug>/stream and open the sealed answer.
   *
   * Laravel hands out the session and XSRF cookies on GET /api/v1/csrf-token;
   * the app's cookie store is not filled from response headers (Doronime ran
   * into the same), so this carries them itself. That is also why the Dart
   * HTTP client is used: the Rust one merges repeated Set-Cookie headers.
   */
  async sealedStream(slug, pageUrl) {
    const client = new Client({ useDartHttpClient: true });
    const base = this.getBaseUrl();
    const ua = this.userAgent();

    const seeded = await client.get(base + "/api/v1/csrf-token", {
      "User-Agent": ua,
      Accept: "application/json",
      Referer: pageUrl,
    });
    const jar = kuroCookies(this.headerOf(seeded, "set-cookie"));
    const xsrf = jar["__Host-kucinghitam-xsrf"] || jar["XSRF-TOKEN"] || "";
    if (!xsrf) {
      throw new Error("token CSRF tidak diberikan situs");
    }

    const scalar = p256RandomScalar();
    const point = p256Multiply(scalar);
    const publicKey = p256PublicBytes(point[0], point[1]);
    const publicKeyB64 = b64Encode(publicKey)
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    // A plain object, not JSON.stringify: the app's HTTP bridge JSON-encodes a
    // body itself whenever the Content-Type is JSON, so a pre-stringified one
    // arrives double-encoded and the server sees no key (verified live).
    const res = await client.post(base + "/api/v1/episodes/" + encodeQuery(slug) + "/stream", {
      "User-Agent": ua,
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      "X-XSRF-TOKEN": decodeURIComponent(safeString(xsrf)),
      Cookie: kuroCookieHeader(jar),
      Referer: pageUrl,
    }, { k: publicKeyB64 });

    const body = safeString(res && res.body);
    let answer = null;
    try {
      answer = JSON.parse(body);
    } catch (e) {
      answer = null;
    }
    if (!answer) {
      throw new Error("jawaban stream bukan JSON");
    }
    // A plain answer is accepted when the site ever stops sealing: reading it
    // costs nothing, while assuming an envelope would break the episode.
    if (answer.v !== 1) {
      // An error answer (key_required, rate-limited, region lock) is surfaced
      // with its own code; only an answer that describes a stream is used.
      if (answer.url) return answer;
      const reason = answer.code || answer.message || answer.error;
      if (reason) throw new Error("situs menolak permintaan stream (" + reason + ")");
      throw new Error("jawaban stream tidak dikenali");
    }
    return cryptOpenSealed(answer, publicKeyB64, scalar, KURO_KEY_NAMESPACE, "stream");
  }

  /**
   * One video per HLS rendition, highest first.
   *
   * The master lists one `EXT-X-MEDIA` audio rendition plus `EXT-X-STREAM-INF`
   * variants, and the variants are **video only** (verified 11 Dec 2026: the
   * f5-v1 init segment holds one h264 track, the a1 playlist one aac track).
   * Handing the player a bare variant therefore plays without sound, so the
   * audio playlist travels along as an external audio track.
   *
   * Downloads: the variants are fMP4 (`#EXT-X-MAP` init segment, segments
   * disguised as .jpg). Mangayomi's HLS downloader only concatenates the
   * segment lines — it skips EXT-X-MAP and has no audio support — so a
   * downloaded episode had no header and no sound and would not play. The URL
   * gets a `?kuro=stream` suffix (the CDN ignores it, verified) so it no longer
   * ends in `.m3u8`: the app then refuses to download instead of writing a
   * broken file. Streaming is unaffected; players detect HLS by content.
   *
   * Headers stay minimal — the CDN answers without a Referer, and a wrong one
   * is the usual way to break these playlists.
   */
  async hlsVideos(answer, pageUrl) {
    const master = safeString(answer && answer.url);
    if (!/^https?:\/\//i.test(master)) return [];
    const text = await this.fetch(master, {
      "User-Agent": this.userAgent(),
      Accept: "*/*",
    });
    const variants = hlsVariants(master, text);
    const headers = { "User-Agent": this.userAgent(), Referer: this.getBaseUrl() + "/" };
    const audio = kuroAudioRendition(master, text);
    const audios = audio ? [{ file: kuroStreamOnly(audio), label: "Audio" }] : [];

    if (!variants.length) {
      // A media playlist (some episodes ship one rendition): play it as-is.
      return [{
        url: kuroStreamOnly(master),
        quality: qualityLabel("", "Kuroplayer", "Hardsub ID"),
        originalUrl: pageUrl,
        server: KURO_SERVERS[0],
        headers: headers,
        subtitles: [],
        audios: audios,
      }];
    }
    return variants.map(function (variant) {
      return {
        url: kuroStreamOnly(variant.url),
        quality: qualityLabel(variant.quality, "Kuroplayer", "Hardsub ID"),
        originalUrl: pageUrl,
        server: KURO_SERVERS[0],
        headers: headers,
        subtitles: [],
        audios: audios,
      };
    });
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

/** Parse a joined Set-Cookie header into a name → value map. */
function kuroCookies(raw) {
  const jar = {};
  const text = safeString(raw);
  const pattern = /(?:^|[;,])\s*([A-Za-z0-9_-]+)=([^;,\s]*)/g;
  let match = pattern.exec(text);
  while (match) {
    jar[match[1]] = match[2];
    match = pattern.exec(text);
  }
  return jar;
}

function kuroCookieHeader(jar) {
  const parts = [];
  const keys = Object.keys(jar || {});
  for (let i = 0; i < keys.length; i++) parts.push(keys[i] + "=" + jar[keys[i]]);
  return parts.join("; ");
}

/** The master's `EXT-X-MEDIA:TYPE=AUDIO` playlist as an absolute URL, or "". */
function kuroAudioRendition(masterUrl, text) {
  const match = /^#EXT-X-MEDIA:(?=[^\n]*TYPE=AUDIO)[^\n]*URI="([^"]+)"/m.exec(safeString(text));
  if (!match) return "";
  return resolveUrl(masterUrl, match[1]);
}

/**
 * Keep a playlist URL from ending in `.m3u8`, so Mangayomi's downloader (which
 * cannot handle these fMP4 + separate-audio playlists, see hlsVideos) declines
 * it instead of writing an unplayable file. The CDN ignores the query.
 */
function kuroStreamOnly(url) {
  const text = safeString(url);
  if (!text) return text;
  return text + (text.indexOf("?") === -1 ? "?" : "&") + "kuro=stream";
}
