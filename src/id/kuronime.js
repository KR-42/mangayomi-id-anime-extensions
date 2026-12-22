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
  "version": "0.3.5",
  "pkgPath": "anime/src/id/kuronime.js",
  "hasCloudflare": false,
  "notes": "v0.3.3: master HLS jadi jalur utama saat membuka episode — satu permintaan jawaban pemutar ditambah satu master, sekitar 1,5 detik. Sebelumnya semua host unduhan ikut diurai setiap kali episode dibuka (3-8 detik), yang membuat tombol putar menggantung dan memicu pesan timeout preparing download pada unduhan. Host unduhan (Mp4Upload/Pixeldrain) hanya dipakai bila master gagal; DoodStream dicoba paling akhir karena selalu 403 untuk permintaan biasa. Satu sesi CSRF dan satu pasangan kunci ECDH untuk seluruh episode. HLS kuroplayer 5 kualitas (240p-1080p). Domain bisa berpindah; atur di Pengaturan sumber. v0.3.4: Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan. v0.3.5: Unduhan diperbaiki: sebelumnya episode terunduh sebagai .ts tanpa header dan tanpa suara (tidak bisa diputar di Mangayomi/AnymeX). Kini unduhan memakai file MP4 dari Pixeldrain/Mp4Upload (1080p/720p/480p) yang diambil bersamaan dengan stream, sedangkan HLS hanya untuk menonton langsung."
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
  /**
   * CSRF + session cookies for the JSON API.
   *
   * Laravel hands them out on GET /api/v1/csrf-token, and the app's cookie store
   * is not filled from response headers (Doronime hit the same), so each chain
   * carries them itself. That is also why the Dart HTTP client is used: the Rust
   * one merges repeated Set-Cookie headers.
   */
  async csrfSession(pageUrl) {
    const client = new Client({ useDartHttpClient: true });
    const seeded = await client.get(this.getBaseUrl() + "/api/v1/csrf-token", {
      "User-Agent": this.userAgent(),
      Accept: "application/json",
      Referer: pageUrl,
    });
    const jar = kuroCookies(this.headerOf(seeded, "set-cookie"));
    const xsrf = jar["__Host-kucinghitam-xsrf"] || jar["XSRF-TOKEN"] || "";
    if (!xsrf) throw new Error("token CSRF tidak diberikan situs");
    return { client: client, jar: jar, xsrf: xsrf };
  }

  async sealedStream(slug, pageUrl) {
    const base = this.getBaseUrl();
    const ua = this.userAgent();
    const csrf = await this.csrfSession(pageUrl);
    const client = csrf.client;
    const key = p256Session();
    const publicKeyB64 = key.publicKeyB64;

    // A plain object, not JSON.stringify: the app's HTTP bridge JSON-encodes a
    // body itself whenever the Content-Type is JSON, so a pre-stringified one
    // arrives double-encoded and the server sees no key (verified live).
    const res = await client.post(base + "/api/v1/episodes/" + encodeQuery(slug) + "/stream", {
      "User-Agent": ua,
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      "X-XSRF-TOKEN": decodeURIComponent(safeString(csrf.xsrf)),
      Cookie: kuroCookieHeader(csrf.jar),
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
    return cryptOpenSealed(answer, publicKeyB64, key.scalar, KURO_KEY_NAMESPACE, "stream");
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
   * segment lines into a .ts — it skips EXT-X-MAP and has no audio support —
   * so a downloaded episode had no header and no sound and would not play.
   * The URL therefore gets a `?kuro=stream` suffix (the CDN ignores it) so it
   * no longer ends in `.m3u8` and is never picked for a download; players
   * detect HLS by content, so streaming is unaffected. Downloads take the
   * download hosts' MP4 instead (the app downloads the first MP4 in the list),
   * resolved alongside the master: Pixeldrain answers without an extra fetch,
   * so all three qualities cost about one second, in parallel.
   *
   * Headers stay minimal — the CDN answers without a Referer, and a wrong one
   * is the usual way to break these playlists.
   */
  async hlsVideos(answer, pageUrl) {
    // The HLS master is one request and always lists 240p-1080p, so it is what
    // the player gets first. The download hosts' MP4s (the only thing that
    // downloads correctly) are resolved at the same time: Pixeldrain, ranked
    // first, needs no extra fetch, so they add about nothing to the wait.
    // (Up to 0.3.2 DoodStream came first and every host cost an embed fetch,
    // which took many seconds and tripped the app's 45 s download-prep timeout.)
    const master = safeString(answer && answer.url);
    const mirrorsLater = this.mirrorVideos(answer, pageUrl).catch(function (e) {
      console.log("kuronime: host unduhan gagal: " + e);
      return [];
    });
    let variants = [];
    let text = "";
    if (/^https?:\/\//i.test(master)) {
      try {
        text = await this.fetch(master, { "User-Agent": this.userAgent(), Accept: "*/*" });
        variants = hlsVariants(master, text);
      } catch (e) {
        console.log("kuronime: master HLS gagal dimuat: " + e);
      }
    }
    if (variants.length) {
      const headers = { "User-Agent": this.userAgent(), Referer: this.getBaseUrl() + "/" };
      const audio = kuroAudioRendition(master, text);
      const audios = audio ? [{ file: audio, label: "Audio" }] : [];
      const streams = variants.map(function (variant) {
        return {
          url: kuroStreamOnly(variant.url),
          quality: qualityLabel(variant.quality, KURO_SERVERS[0], "Hardsub ID"),
          originalUrl: pageUrl,
          server: KURO_SERVERS[0],
          headers: headers,
          subtitles: [],
          audios: audios,
        };
      });
      return streams.concat(await mirrorsLater);
    }

    // No usable master: the episode's download hosts are all there is.
    return mirrorsLater;
  }


  /**
   * The episode's download hosts, as playable entries.
   *
   * The sealed stream answer lists `downloads[].links[]` ({host, name}); asking
   * POST /api/v1/episodes/<slug>/mirror with {kind:"download", host, label}
   * returns the real file page (mp4upload /view, pixeldrain /u, DoodStream /d).
   * Those are ordinary files, so the shared extractors turn them into a direct
   * MP4 — playable *and* downloadable, unlike the player-only HLS master.
   */
  async mirrorVideos(answer, pageUrl) {
    const groups = Array.isArray(answer && answer.downloads) ? answer.downloads : [];
    // Per quality, keep the candidate hosts in the order this source can
    // actually extract them. The site lists DoodStream first, but its embed
    // answers 403 to a plain request (Cloudflare), and the app's native Dood
    // extractor needs a browser-like session; Mp4Upload and Pixeldrain are
    // plain files that work from QuickJS. DoodStream stays as a last resort.
    const rank = function (host) {
      if (/pixeldrain/i.test(host)) return 0;
      if (/mp4upload/i.test(host)) return 1;
      if (/dood|playmogo|dsvplay/i.test(host)) return 2;
      return 3;
    };
    const plan = [];
    groups.forEach(function (group) {
      const label = safeString(group && group.label);
      if (!label) return;
      const links = (Array.isArray(group && group.links) ? group.links : [])
        .filter(function (link) { return link && KURONIME_DL_HOSTS.test(safeString(link.host)); })
        .slice()
        .sort(function (a, b) { return rank(a.host) - rank(b.host); });
      if (links.length) plan.push({ label: label, links: links });
    });
    if (!plan.length) return [];
    plan.sort(function (a, b) { return qualityHeight(b.label) - qualityHeight(a.label); });
    const chosen = plan.slice(0, KURONIME_MIRROR_LIMIT);

    const self = this;
    // One CSRF cookie exchange per episode. mapLimit(1) alone could not stop the
    // first group from starting before the session existed, and each group that
    // found none fetched its own /csrf-token.
    const session = await this.csrfSession(pageUrl);
    const results = await this.mapLimit(chosen, 1, async function (group) {
      // Try the group's hosts in preference order; the first that yields a
      // playable file wins. At most two attempts per quality, so a dead host
      // cannot spend the whole episode's time budget.
      for (let i = 0; i < group.links.length && i < 2; i++) {
        const link = group.links[i];
        try {
          const url = await self.mirrorUrl(
            { host: safeString(link.host), label: group.label },
            pageUrl,
            session,
          );
          if (!url) continue;
          if (!isSupportedHost(url)) {
            console.log("kuronime: unduhan " + link.host + " " + group.label + " belum ada ekstraktornya");
            continue;
          }
          // A neutral Referer: mp4upload and pixeldrain reject one from the site.
        const found = await extractByHost(self, url, "", group.label, "Hardsub ID");
          if (!found.videos.length) {
            console.log("kuronime: unduhan " + link.host + " " + group.label + " tidak menghasilkan video");
            continue;
          }
          const name = safeString(link.name) || safeString(link.host);
          return found.videos.map(function (video) {
            video.server = name;
            const resolution = resolutionOf(video.quality) || resolutionOf(group.label);
            video.quality = qualityLabel(resolution || group.label, name, "Hardsub ID");
            // Pixeldrain's /api/file/<id> has no extension, and the app only
            // downloads a URL (or originalUrl) ending in a video extension.
            // The hint goes in originalUrl; the real URL stays untouched.
            const bare = safeString(video.url).replace(/[?#].*$/, "");
            if (/^https?:\/\//i.test(bare) && !/\.(mp4|mkv|webm|m3u8)$/i.test(bare)) {
              video.originalUrl = bare.replace(/\/+$/, "") + "/kuronime-" + (resolution || "video") + ".mp4";
            }
            return video;
          });
        } catch (e) {
          console.log("kuronime: unduhan " + link.host + " " + group.label + " gagal: " + e);
        }
      }
      return [];
    });

    const out = [];
    results.forEach(function (videos) {
      (videos || []).forEach(function (video) { out.push(video); });
    });
    return out;
  }


  /** Sealed `mirror` answer for one download host -> the file-page URL. */
  async mirrorUrl(item, pageUrl, session) {
    const base = this.getBaseUrl();
    const ua = this.userAgent();
    const csrf = session;
    // One key pair per episode, not per request: the scalar multiplication is
    // the expensive part, and the server seals each answer to the key we send.
    if (!this._mirrorKey) this._mirrorKey = p256Session();
    const key = this._mirrorKey;
    const res = await csrf.client.post(
      base + "/api/v1/episodes/" + encodeQuery(this.slugOf(pageUrl)) + "/mirror",
      {
        "User-Agent": ua,
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
        "X-XSRF-TOKEN": decodeURIComponent(safeString(csrf.xsrf)),
        Cookie: kuroCookieHeader(csrf.jar),
        Referer: pageUrl,
      },
      { kind: "download", host: item.host, label: item.label, k: key.publicKeyB64 },
    );
    const answer = kuroOpenSealed(res, key, "mirror");
    return safeString(answer && answer.url);
  }

  slugOf(pageUrl) {
    return safeString(pathOf(pageUrl)).replace(/^\/+|\/+$/g, "");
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

/**
 * Read a sealed API answer into plain JSON.
 *
 * The server may answer plainly (no envelope) when it stops sealing; passing
 * that through costs nothing, while assuming an envelope would break the call.
 */
function kuroOpenSealed(res, key, kind) {
  const body = safeString(res && res.body);
  let answer = null;
  try {
    answer = JSON.parse(body);
  } catch (e) {
    answer = null;
  }
  if (!answer) throw new Error("jawaban " + kind + " bukan JSON");
  if (answer.v !== 1) {
    if (answer.url || answer.target) return answer;
    const reason = answer.code || answer.message || answer.error;
    throw new Error("situs menolak permintaan " + kind + (reason ? " (" + reason + ")" : ""));
  }
  return cryptOpenSealed(answer, key.publicKeyB64, key.scalar, KURO_KEY_NAMESPACE, kind);
}

/** One ephemeral ECDH key pair for a sealed exchange. */
function p256Session() {
  const scalar = p256RandomScalar();
  const point = p256Multiply(scalar);
  const publicKey = p256PublicBytes(point[0], point[1]);
  return {
    scalar: scalar,
    publicKeyB64: b64Encode(publicKey).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
  };
}

/**
 * An HLS variant URL that no longer ends in .m3u8, so Mangayomi never
 * downloads it as a broken .ts (see hlsVideos); the CDN ignores the query.
 */
function kuroStreamOnly(url) {
  const text = safeString(url);
  if (!/\.m3u8?$/i.test(text)) return text;
  return text + (text.indexOf("?") === -1 ? "?" : "&") + "kuro=stream";
}

/** Download hosts this source tries, in the order the site lists them. */
const KURONIME_DL_HOSTS = /^(mp4upload|pixeldrain|doodstream|dood|playmogo|dsvplay)$/i;

/**
 * How many quality/host pairs to resolve. Each one costs a sealed round trip
 * plus an extractor run; 3 keeps a typical episode to one quality per group
 * (1080p/720p/480p) and stays responsive on a phone.
 */
const KURONIME_MIRROR_LIMIT = 3;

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

