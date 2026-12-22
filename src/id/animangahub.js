// Animangahub (https://animeindo.cloud) — a Nuxt site over a public JSON API.
//
// A different site from the other "AnimeIndo" (anime-indo.lol): same nickname,
// different operator. Everything (listings, detail, episodes, video sources)
// comes from `/api/anime-indo/...`, clean JSON. Since Dec 2026 the site sits
// behind a Cloudflare challenge that the app's HTTP client cannot get past
// even with a solved clearance, so refused API reads go through the app's
// WebView (see getJson).
//
// Video: the primary player is a Blogger embed (plays directly). Higher
// resolutions — up to MKV 1080p — are listed as mirrors (Filedon, Pixeldrain,
// ...) behind `link.desustream.com`, a redirector that decodes its token
// server-side and answers with a plain `302` to the real host. That hop needs
// nothing from us: read `Location`, hand the host to its extractor. The
// redirector is only probed for the File/Pixel mirrors this repo can play, and
// a single refused hop skips that mirror rather than the whole list.

const mangayomiSources = [{
  "name": "Animangahub",
  "lang": "id",
  "baseUrl": "https://animeindo.cloud",
  "apiUrl": "https://animeindo.cloud/api/anime-indo",
  "iconUrl": "icons/animangahub.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.11",
  "pkgPath": "anime/src/id/animangahub.js",
  "hasCloudflare": true,
  "notes": "Video utama Blogger (kualitas seadanya). Mirror Filedon/Pixeldrain membawa 1080p MP4 maupun MKV; keduanya diambil lewat redirector link.desustream.com yang membalas 302 ke host aslinya, jadi tidak ada gerbang yang perlu ditembus. Domain bisa berpindah; atur di Pengaturan. v0.1.4: Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p). v0.1.5: Server Filedon tidak lagi otomatis berlabel 1080p: resolusinya dibaca dari nama file, dan dibiarkan kosong bila memang tidak tercantum. v0.1.6: Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026). v0.1.7: Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan. v0.1.8: Episode terbuka sekitar 3 kali lebih cepat (dari 5–6 detik menjadi sekitar 2 detik): server dimuat bersamaan. Tautan server Filedon/Pixeldrain kini dibuka langsung tanpa WebView, yang sebelumnya selalu dipakai di HP sehingga lambat dan hanya sebagian server yang muncul. v0.1.9: Situs kini selalu meminta verifikasi Cloudflare. Sebelumnya, walau sudah diselesaikan di WebView, situs tetap menolak karena ekstensi memakai identitas browser yang berbeda dari WebView; sekarang cukup buka WebView sekali (tunggu sampai halaman situs tampil), kembali, lalu muat ulang. v0.1.10: Bila situs menolak dengan verifikasi Cloudflare, data kini dibaca lewat WebView aplikasi (seperti browser biasa), jadi daftar, detail, dan episode tetap terbuka; tiap halaman butuh beberapa detik lebih lama. Bila verifikasinya meminta interaksi, ketuk WebView sekali, selesaikan, lalu muat ulang. v0.1.11: Jauh lebih cepat saat situs memasang verifikasi Cloudflare: setelah sekali ditolak, ekstensi langsung memakai WebView selama 30 menit (tidak lagi mencoba HTTP dulu tiap halaman), dan hasil terakhir disimpan sementara (daftar 5 menit, detail dan server episode 30 menit), jadi kembali ke daftar atau membuka ulang anime tidak memuat WebView lagi. Verifikasi yang meminta ketukan kini langsung dilaporkan dalam sekitar 6 detik, bukan menunggu 23 detik."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

const AMH_PER_PAGE = 24;
// Mirror labels this repo can actually play, best first. Every tier the site
// lists these under is tried (1080p MP4 and MKV both), so the highest quality
// the site holds is what the user sees.
const AMH_STREAM_MIRRORS = ["Filedon", "Pdrain", "KFiles"];
// Each mirror is resolved through link.desustream.com, which the app can only
// reach via a WebView hop (its HTTP client gets bounced). WebView hops are slow,
// so only this many are taken per episode — enough for a few qualities/servers
// without a long wait. The primary Desustream/Blogger server is always included.
const AMH_MIRROR_BUDGET = 6;
const AMH_SERVERS = ["Blogger", "Filedon", "Pixeldrain", "Krakenfiles"];
// How long one API read through the WebView may take (challenge included).
// A challenge that passes on its own does so in a few seconds.
const AMH_WEBVIEW_SECONDS = 18;
// A challenge waiting for a tap is given up on after this many 250 ms ticks.
const AMH_INTERACTIVE_TICKS = 24;
// After the site refuses the HTTP client, later calls go straight to the
// WebView for this long (the app builds a fresh runtime for every call).
const AMH_WEBVIEW_MODE_KEY = "amh_webview_at";
const AMH_WEBVIEW_MODE_MS = 30 * 60 * 1000;
// Recent API answers, newest first, kept in the source's string store.
const AMH_CACHE_KEY = "amh_api_cache";
const AMH_CACHE_ENTRIES = 12;
const AMH_CACHE_MAX_BODY = 200000;

/** How long an answer from `url` stays fresh: lists change faster than a series. */
function amhCacheMs(url) {
  if (/\/(sources|detail)\//.test(url)) return 30 * 60 * 1000;
  return 5 * 60 * 1000;
}

/** The stored cache entries, or [] when missing or unreadable. */
function amhCacheRead(raw) {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list.filter(function (e) {
      return e && typeof e.url === "string" && typeof e.body === "string" && typeof e.at === "number";
    }) : [];
  } catch (e) {
    return [];
  }
}

/** JSON.parse that logs instead of throwing. */
function amhParseJson(text, url) {
  try {
    return JSON.parse(text);
  } catch (e) {
    console.log("animangahub: JSON rusak dari " + url);
    return null;
  }
}

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://animeindo.cloud");
    this.apiBase = null;
  }

  get supportsLatest() {
    return true;
  }

  api() {
    if (this.apiBase) return this.apiBase;
    this.apiBase = this.getBaseUrl() + "/api/anime-indo";
    return this.apiBase;
  }

  /**
   * GET a JSON API path.
   *
   * Since Dec 2026 the whole site answers a Cloudflare challenge, and even
   * after it is solved in the app's WebView the app's HTTP client keeps
   * getting 403: the clearance is honoured inside a browser but not from a
   * plain client. So when the client is refused, the same API URL is opened
   * in the app's WebView instead — a real browser, which gets past the
   * challenge the way any visitor does (or uses the clearance the user earned
   * through the WebView button) — and the JSON is read from the page.
   *
   * The app builds a fresh runtime for every call, so anything that should
   * last longer than one call lives in the source's string store:
   *   - the refusal itself (AMH_WEBVIEW_MODE_MS), so later calls skip the
   *     doomed HTTP attempt and open the WebView straight away;
   *   - recent answers (amhCacheMs), so going back to a list, reopening a
   *     series or playing an episode twice costs no WebView at all.
   */
  async getJson(path) {
    const url = /^https?:/i.test(path) ? path : this.api() + path;
    const cached = this.cacheGet(url);
    if (cached) return cached;

    if (!this.webviewMode()) {
      const res = await this.client.get(url, this.jsonHeaders());
      const challenged = res && res.headers && res.headers["cf-mitigated"];
      if (res && (res.statusCode === 403 || res.statusCode === 503 || challenged)) {
        console.log("animangahub: API ditolak (HTTP " + res.statusCode + "), lewat WebView");
        this.setWebviewMode(true);
      } else {
        if (!res || res.statusCode >= 400 || !res.body) {
          console.log("animangahub: API gagal " + url + " (HTTP " + (res && res.statusCode) + ")");
          return null;
        }
        return this.cachePut(url, res.body);
      }
    }
    const text = await this.webviewText(url);
    if (!text) {
      throw new Error("Situs meminta verifikasi Cloudflare. Ketuk WebView, tunggu sampai halaman situs " +
        "tampil (selesaikan verifikasinya bila diminta), kembali, lalu muat ulang.");
    }
    return this.cachePut(url, text);
  }

  /** Whether a refusal within AMH_WEBVIEW_MODE_MS says to skip HTTP. */
  webviewMode() {
    const at = parseInt(this.storeGet(AMH_WEBVIEW_MODE_KEY), 10) || 0;
    return at > 0 && Date.now() - at < AMH_WEBVIEW_MODE_MS;
  }

  setWebviewMode(on) {
    this.storeSet(AMH_WEBVIEW_MODE_KEY, on ? String(Date.now()) : "");
  }

  storeGet(key) {
    try {
      return safeString(this.prefs.getString(key, ""));
    } catch (e) {
      return "";
    }
  }

  storeSet(key, value) {
    try {
      this.prefs.setString(key, value);
    } catch (e) {
      // No store: every call simply starts from scratch.
    }
  }

  /** The parsed answer for `url` if one younger than its lifetime is stored. */
  cacheGet(url) {
    const entries = amhCacheRead(this.storeGet(AMH_CACHE_KEY));
    const hit = entries.filter(function (e) { return e.url === url; })[0];
    if (!hit || Date.now() - hit.at >= amhCacheMs(url)) return null;
    return amhParseJson(hit.body, url);
  }

  /** Parses `body`; a valid answer is stored (newest first, bounded) and returned. */
  cachePut(url, body) {
    const parsed = amhParseJson(body, url);
    if (!parsed || body.length > AMH_CACHE_MAX_BODY) return parsed;
    const now = Date.now();
    const kept = amhCacheRead(this.storeGet(AMH_CACHE_KEY)).filter(function (e) {
      return e.url !== url && now - e.at < amhCacheMs(e.url);
    });
    kept.unshift({ url: url, at: now, body: body });
    this.storeSet(AMH_CACHE_KEY, JSON.stringify(kept.slice(0, AMH_CACHE_ENTRIES)));
    return parsed;
  }

  /**
   * The body text of `url` opened in the app's WebView, once it is the JSON
   * itself (not the challenge page); "" when it never got there.
   *
   * The script runs again on every page the WebView lands on, so a challenge
   * that passes and reloads into the JSON is read on that second page. A
   * challenge that waits for a tap ("...by completing the action below") is
   * given up on after AMH_INTERACTIVE_TICKS instead of the whole time-box, so
   * the user is sent to the WebView button quickly instead of waiting.
   */
  async webviewText(url) {
    const script = "(function(){var n=0,w=0;var t=setInterval(function(){n++;var out='';" +
      "try{var b=document.body;var x=b?(b.innerText||b.textContent||''):'';x=x.trim();" +
      "if(x.charAt(0)==='{'||x.charAt(0)==='['){out=x;}" +
      "else if(/completing the action|menyelesaikan tindakan/i.test(x)){w++;}}catch(e){}" +
      "if(out||w>=" + AMH_INTERACTIVE_TICKS + "||n>=" + (AMH_WEBVIEW_SECONDS * 4 - 8) + "){clearInterval(t);" +
      "window.flutter_inappwebview.callHandler('setResponse',out);}},250);})();";
    try {
      return safeString(await evaluateJavascriptViaWebview(url, { Referer: this.getBaseUrl() + "/" },
        [script], AMH_WEBVIEW_SECONDS)).trim();
    } catch (e) {
      console.log("animangahub: WebView gagal untuk " + url + ": " + e);
      return "";
    }
  }

  /**
   * No User-Agent of our own: since Dec 2026 the whole site sits behind a
   * Cloudflare challenge, and the cf_clearance cookie the app's WebView earns
   * is bound to that WebView's User-Agent. The app attaches the cookie and
   * that same UA to every request, unless the request already names a UA, so
   * sending the shared desktop UA here made every solved challenge useless:
   * the site kept answering 403 "Just a moment..." after the WebView.
   */
  jsonHeaders() {
    return {
      Accept: "application/json, text/plain, */*",
      "Accept-Language": DEFAULT_HEADERS["Accept-Language"],
      Referer: this.getBaseUrl() + "/",
    };
  }

  // ------------------------------------------------------------- listings

  async getPopular(page) {
    return this.browse("ongoing", page);
  }

  async getLatestUpdates(page) {
    if ((parseInt(page, 10) || 1) > 1) return this.emptyPage();
    const data = await this.getJson("/home");
    const rows = (data && data.data && data.data.recent_episodes) || [];
    const seen = {};
    const list = [];
    for (let i = 0; i < rows.length; i++) {
      const slug = safeString(rows[i].anime_slug);
      if (!slug || seen[slug]) continue;
      seen[slug] = true;
      list.push(this.item(rows[i].title, rows[i].thumb, "/anime/" + slug));
    }
    return { list: list, hasNextPage: false };
  }

  async search(query, page, filters) {
    const text = cleanText(query);
    if (!text) {
      const route = this.selectedRoute(filters);
      return route ? this.browse(route, page) : this.getPopular(page);
    }
    const n = Math.max(1, parseInt(page, 10) || 1);
    const data = await this.getJson("/search?q=" + encodeQuery(text) + "&page=" + n);
    const rows = (data && data.data) || [];
    const self = this;
    return {
      list: rows.map(function (row) { return self.item(row.title, row.thumb, "/anime/" + row.slug); }),
      hasNextPage: !!(data && data.total_page && n < parseInt(data.total_page, 10)),
    };
  }

  async browse(route, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    // Completed has no paged endpoint; the home list is a single page.
    if (route === "completed") {
      if (n > 1) return this.emptyPage();
      const data = await this.getJson("/home");
      return { list: oneHome(data, "completed").map(this.seriesItem, this), hasNextPage: false };
    }
    const path = route === "ongoing" ? "/ongoing?page=" + n : route;
    const data = await this.getJson(path);
    const block = (data && data.data) || {};
    const rows = block.items || [];
    const pag = block.pagination || {};
    return {
      list: rows.map(this.seriesItem, this),
      hasNextPage: !!(pag.page && pag.total && parseInt(pag.page, 10) < parseInt(pag.total, 10)),
    };
  }

  seriesItem(row) {
    return this.item(row.title, row.thumb, "/anime/" + row.slug);
  }

  selectedRoute(filters) {
    if (!filters || !filters.length) return "";
    for (let i = 0; i < filters.length; i++) {
      if (!filters[i] || filters[i].name !== "Kategori") continue;
      const option = (filters[i].values || [])[parseInt(filters[i].state, 10) || 0];
      return option ? safeString(option.value) : "";
    }
    return "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const slug = amhSlug(url);
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    if (!slug) return empty;
    const data = await this.getJson("/detail/" + encodeQuery(slug));
    const anime = data && data.data && data.data.anime;
    if (!anime) {
      console.log("animangahub: detail tidak ditemukan: " + slug);
      return empty;
    }
    const episodes = (data.data.episodes || []).map(function (ep) {
      const number = safeString(ep.number);
      return {
        name: number ? "Episode " + number : cleanText(ep.title) || "Episode",
        url: "/episode/" + safeString(ep.slug),
        dateUpload: amhDate(ep.date),
        scanlator: "",
      };
    });
    const facts = [];
    if (anime.type) facts.push("Tipe: " + anime.type);
    if (anime.studio) facts.push("Studio: " + anime.studio);
    if (anime.season && anime.season_year) facts.push("Musim: " + anime.season + " " + anime.season_year);
    if (anime.duration) facts.push("Durasi: " + anime.duration + " mnt");
    if (anime.score) facts.push("Skor: " + anime.score);
    const synopsis = cleanText(decodeEntities(anime.description));

    const detail = {
      name: cleanTitle(anime.title),
      imageUrl: safeString(anime.thumb),
      link: "/anime/" + slug,
      description: [synopsis, facts.join(" · ")].filter(Boolean).join("\n\n"),
      author: safeString(anime.studio),
      artist: safeString(anime.producer),
      genre: Array.isArray(anime.genre) ? anime.genre.map(safeString).filter(Boolean) : [],
      episodes: episodes,
    };
    if (/airing|ongoing/i.test(anime.status)) detail.status = 0;
    else if (/finished|completed|selesai/i.test(anime.status)) detail.status = 1;
    return detail;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const slug = amhSlug(url);
    if (!slug) return [];
    const data = await this.getJson("/sources/" + encodeQuery(slug));
    if (!data) return [];
    const self = this;
    const embeds = [];

    // Primary players first: a Blogger embed, or a desustream.net player reached
    // through a `?url=` proxy/worker wrapper. Different episodes use different
    // ones, so every source is unwrapped and de-duplicated.
    const sources = data.sources || [];
    const seen = {};
    for (let i = 0; i < sources.length; i++) {
      const target = amhUnwrap(safeString(sources[i].url));
      if (!/^https?:\/\//i.test(target) || seen[target]) continue;
      seen[target] = true;
      embeds.push({ url: target, server: cleanText(sources[i].label) || "Server", quality: "" });
    }

    // Mirror tiers, highest resolution first, so 1080p leads every list, each
    // in AMH_STREAM_MIRRORS host order.
    const mirrors = [];
    const tiers = this.orderedTiers(data.resolutions || []);
    for (let t = 0; t < tiers.length; t++) {
      (tiers[t].mirrors || []).filter(function (m) {
        return AMH_STREAM_MIRRORS.indexOf(safeString(m.label)) !== -1;
      }).sort(function (a, b) {
        return AMH_STREAM_MIRRORS.indexOf(safeString(a.label)) - AMH_STREAM_MIRRORS.indexOf(safeString(b.label));
      }).forEach(function (m) {
        mirrors.push({ link: safeString(m.url), server: cleanText(m.label), quality: tiers[t].resolution });
      });
    }

    // Every link.desustream hop over HTTP at once (a plain 302 each); only the
    // hops the client could not read go through the rationed WebView, one at a
    // time and best quality first. Then every server is extracted four at a
    // time. Sequentially this took 6-7 s per episode with 13 servers.
    const direct = await this.mapLimit(mirrors, 4, function (m) {
      return /link\.desustream\./i.test(m.link) ? self.desustreamHttp(m.link) : Promise.resolve(m.link);
    });
    // The hops HTTP could not read, best quality first, up to the budget,
    // three WebView loads at a time (one after another this took up to a
    // minute when every hop needed the WebView).
    const viaWebview = [];
    for (let i = 0; i < mirrors.length && viaWebview.length < AMH_MIRROR_BUDGET; i++) {
      if (!direct[i] && /link\.desustream\./i.test(mirrors[i].link)) viaWebview.push(i);
    }
    const hopped = await this.mapLimit(viaWebview, 3, function (i) {
      return self.desustreamWebview(mirrors[i].link);
    });
    viaWebview.forEach(function (i, k) { direct[i] = hopped[k] || ""; });
    const resolvedSeen = {};
    for (let i = 0; i < mirrors.length; i++) {
      const real = direct[i];
      if (!real || resolvedSeen[real]) continue;
      resolvedSeen[real] = true;
      embeds.push({ url: real, server: mirrors[i].server, quality: mirrors[i].quality });
    }

    const found = await this.mapLimit(embeds, 4, function (e) {
      return self.resolveEmbed(e.url, e.server, e.quality);
    });
    const results = [];
    found.forEach(function (videos) {
      (videos || []).forEach(function (v) { results.push(v); });
    });
    if (!results.length) console.log("animangahub: tidak ada server yang bisa diputar untuk " + slug);
    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  /** MKV/MP4 tiers, highest resolution first (1080p leads). */
  orderedTiers(resolutions) {
    return (resolutions || []).slice().sort(function (a, b) {
      return (parseInt(b.resolution, 10) || 0) - (parseInt(a.resolution, 10) || 0);
    });
  }

  /**
   * One link.desustream.com hop: a server-side token→host mapper that answers
   * `302` with the real mirror under `Location`. Returns that URL, or "" when
   * there is no usable location; the caller then tries the WebView. Where
   * `link.desustream.com` bounces the app's client (by its TLS fingerprint),
   * the Location points back to a landing page instead.
   *
   * `useDartHttpClient` is required: the app's default client ignores
   * `followRedirects: false` (see oploverz.js), so up to 0.1.7 it followed the
   * hop, never saw the Location, and every mirror went through the WebView.
   */
  async desustreamHttp(url) {
    try {
      const client = new Client({ useDartHttpClient: true, followRedirects: false });
      const res = await client.get(url, this.headersFor(this.getBaseUrl() + "/"));
      const loc = safeString(res && res.headers && (res.headers.location || res.headers.Location));
      return desustreamReal(loc) ? loc : "";
    } catch (e) {
      console.log("animangahub: hop desustream (http) gagal: " + e);
      return "";
    }
  }

  /**
   * link.desustream.com hands the real mirror host to a browser but bounces the
   * app's HTTP client. Loading it in the app WebView (a real browser) follows
   * the 302 to filedon/pixeldrain; the final URL is read back. Hops are rationed
   * to AMH_MIRROR_BUDGET by the caller because each one is a full page load.
   */
  async desustreamWebview(url) {
    const script = "(function(){var n=0;var t=setInterval(function(){n++;" +
      "if(!/link\\.desustream/i.test(location.href)||n>=80){clearInterval(t);" +
      "window.flutter_inappwebview.callHandler('setResponse',location.href);}},250);})();";
    try {
      const href = safeString(await evaluateJavascriptViaWebview(url, {}, [script], 25));
      if (desustreamReal(href)) return href;
      console.log("animangahub: WebView desustream mendarat di " + hostOf(href) + "; dilewati");
    } catch (e) {
      console.log("animangahub: WebView desustream gagal: " + e);
    }
    return "";
  }

  async resolveEmbed(embedUrl, serverLabel, siteQuality) {
    const url = safeString(embedUrl);
    const server = amhServer(url, serverLabel);
    const reason = unsupportedReason(url);
    if (reason) {
      console.log("animangahub: server " + server + " tidak didukung (" + reason + ")");
      return [];
    }
    if (!isSupportedHost(url)) {
      console.log("animangahub: server " + server + " tidak didukung (belum ada ekstraktor untuk " + hostOf(url) + ")");
      return [];
    }
    const found = await extractByHost(this, url, this.getBaseUrl() + "/", siteQuality || "", "Hardsub ID");
    return found.videos.map(function (video) {
      video.server = server;
      video.quality = qualityLabel(resolutionOf(video.quality) || resolutionOf(siteQuality), server, "Hardsub ID");
      return video;
    });
  }

  // -------------------------------------------------------- configuration

  getFilterList() {
    const options = [
      { type_name: "SelectOption", name: "Ongoing", value: "ongoing" },
      { type_name: "SelectOption", name: "Completed", value: "completed" },
    ];
    for (let i = 0; i < AMH_GENRES.length; i++) {
      options.push({ type_name: "SelectOption", name: AMH_GENRES[i][0], value: "/genre/" + AMH_GENRES[i][1] });
    }
    return [{ type_name: "SelectFilter", type: "kategori", name: "Kategori", state: 0, values: options }];
  }

  getSourcePreferences() {
    return this.basePreferences(AMH_SERVERS);
  }
}

const AMH_GENRES = [
  ["Action", "action"], ["Adventure", "adventure"], ["Comedy", "comedy"], ["Demons", "demons"],
  ["Drama", "drama"], ["Ecchi", "ecchi"], ["Fantasy", "fantasy"], ["Game", "game"],
  ["Harem", "harem"], ["Historical", "historical"], ["Horror", "horror"], ["Josei", "josei"],
  ["Magic", "magic"], ["Martial Arts", "martial-arts"], ["Mecha", "mecha"], ["Military", "military"],
  ["Music", "music"], ["Mystery", "mystery"], ["Parody", "parody"], ["Police", "police"],
  ["Psychological", "psychological"], ["Romance", "romance"], ["Samurai", "samurai"],
  ["School", "school"], ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"],
  ["Shounen", "shounen"], ["Slice of Life", "slice-of-life"], ["Space", "space"], ["Sports", "sports"],
  ["Super Power", "super-power"], ["Supernatural", "supernatural"], ["Thriller", "thriller"],
  ["Vampire", "vampire"],
];

/** home response -> one of its lists. */
function oneHome(data, key) {
  return (data && data.data && data.data[key]) || [];
}

/** `/desustream-proxy?url=X`, `embed-resolver…workers.dev/?url=X` -> X. */
function amhUnwrap(url) {
  if (!/desustream-proxy|embed-resolver|workers\.dev/i.test(url)) return url;
  const match = /[?&]url=([^&]+)/.exec(url);
  if (!match) return url;
  try {
    return decodeURIComponent(match[1]);
  } catch (_) {
    return match[1];
  }
}

/** "/anime/<slug>", "/episode/<ep-slug>", or a bare slug -> the slug. */
function amhSlug(url) {
  const s = safeString(url);
  const match = /\/(?:anime|episode|detail|sources|nonton)\/([^/?#]+)/.exec(s);
  if (match) return match[1];
  return s.replace(/^\/+|\/+$/g, "").split("/").pop();
}

/** "11 November,2026" / "12 Nov" -> milliseconds string, or "". */
function amhDate(text) {
  const t = Date.parse(safeString(text).replace(",", " "));
  return t > 0 ? String(t) : "";
}

/** A desustream hop that reached a real file host (not a landing/bounce). */
function desustreamReal(loc) {
  const url = safeString(loc);
  if (!/^https?:\/\//i.test(url)) return false;
  return !/link\.desustream|otakudesu\.|animeindo\.cloud|animangahub\./i.test(hostOf(url));
}

function amhServer(url, label) {
  const host = hostOf(url);
  if (/blogger|blogspot|googlevideo/i.test(host)) return "Blogger";
  if (/filedon/i.test(host)) return "Filedon";
  if (/pixeldrain/i.test(host)) return "Pixeldrain";
  if (/krakenfiles/i.test(host)) return "Krakenfiles";
  if (/desustream|odcloud|odcdn|odstream|archive\.org/i.test(host)) return "Desustream";
  const name = cleanText(label);
  return name || host || "Server";
}
