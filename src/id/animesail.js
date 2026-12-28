// AnimeSail (https://anisail.com, formerly animesail.com) — a long-running
// Indonesian fansub that also carries other groups' releases.
//
// WordPress, theme "animesail" (Themesia-like):
//   - latest episodes /rilisan-anime-terbaru/page/N/ and
//     /rilisan-donghua-terbaru/page/N/ (cards link to the episode page, whose
//     breadcrumb names the series), movies /movie-terbaru/page/N/, genres
//     /genres/<slug>/page/N/, search /?s= (one page). There is no popularity
//     route; the home page's "Lagi Rame" widget (most viewers now) stands in.
//   - a series page holds an info table (th/td rows) and every episode in
//     ul.daftar, newest first.
//   - an episode page lists its servers in select.mirror: each option's
//     data-em is a base64 <iframe>. Some servers are wrapped by the site's own
//     relay pages, which carry the real address in their query string:
//     /utils/player/framezilla/?bsrc=<base64 "//acefile.co/player/ID", ...> and
//     /utils/player/popup/?url=<encoded pixeldrain/vikingfile/... URL>.
//
// Played (28 Dec 2026): PixelDrain (file /u/ and shared /d/ links), Filedon
// ("udon"), Mp4Upload ("mp4"), Abyss, Krakenfiles and my3cloud ("dodo", a
// DoodStream clone). Not used: AceFile (for this
// site's files the public resource_check answers no Drive id, 0 of 13
// checked, and the player itself is packed script), Mixdrop (no extractor),
// Mega, VikingFile, BuzzHeavier and Dropbox (download pages), and the site's
// own "lokal"/"kamado" players, which are token-gated.

const mangayomiSources = [{
  "name": "AnimeSail",
  "lang": "id",
  "baseUrl": "https://anisail.com",
  "apiUrl": "",
  "iconUrl": "icons/animesail.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/animesail.js",
  "hasCloudflare": true,
  "notes": "Fansub AnimeSail (domain kini anisail.com). Banyak server per episode, sampai 1080p: PixelDrain, Filedon, Mp4Upload, Abyss, Krakenfiles, dan DoodStream. Episode bisa diunduh (berkas MP4 PixelDrain didahulukan). AceFile tidak dipakai karena berkasnya tidak bisa dibaca di luar pemutar AceFile. Mixdrop, Mega, VikingFile, BuzzHeavier, Dropbox, serta pemutar lokal situs tidak dipakai. Tab Popular memakai daftar \"Lagi Rame\" di beranda situs (satu halaman)."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's genres with at least five titles, minus its adult ones
// ("Erotica", "Hentai").
const ANIMESAIL_GENRES = [
  ["Action", "action"], ["Adult Cast", "adult-cast"], ["Adventure", "adventure"],
  ["Anthropomorphic", "anthropomorphic"], ["Avant Garde", "avant-garde"],
  ["Award Winning", "award-winning"], ["Boys Love", "boys-love"], ["Cars", "cars"],
  ["CGDCT", "cgdct"], ["Childcare", "childcare"], ["Combat Sports", "combat-sports"],
  ["Comedy", "comedy"], ["Crossdressing", "crossdressing"], ["Delinquents", "delinquents"],
  ["Dementia", "dementia"], ["Demons", "demons"], ["Detective", "detective"],
  ["Donghua", "donghua"], ["Drama", "drama"], ["Ecchi", "ecchi"], ["Educational", "educational"],
  ["Fantasy", "fantasy"], ["Gag Humor", "gag-humor"], ["Game", "game"],
  ["Girls Love", "girls-love"], ["Gore", "gore"], ["Gourmet", "gourmet"], ["Harem", "harem"],
  ["High Stakes Game", "high-stakes-game"], ["Historical", "historical"], ["Horror", "horror"],
  ["Idols (Female)", "idols-female"], ["Idols (Male)", "idols-male"], ["Isekai", "isekai"],
  ["Iyashikei", "iyashikei"], ["Josei", "josei"], ["Kids", "kids"], ["Live Action", "live-action"],
  ["Love Polygon", "love-polygon"], ["Love Status Quo", "love-status-quo"], ["Magic", "magic"],
  ["Magical Sex Shift", "magical-sex-shift"], ["Mahou Shoujo", "mahou-shoujo"],
  ["Martial Arts", "martial-arts"], ["Mecha", "mecha"], ["Medical", "medical"],
  ["Military", "military"], ["Music", "music"], ["Mystery", "mystery"], ["Mythology", "mythology"],
  ["Organized Crime", "organized-crime"], ["Otaku Culture", "otaku-culture"], ["Parody", "parody"],
  ["Performing Arts", "performing-arts"], ["Pets", "pets"], ["Police", "police"],
  ["Psychological", "psychological"], ["Racing", "racing"], ["Reincarnation", "reincarnation"],
  ["Reverse Harem", "reverse-harem"], ["Romance", "romance"],
  ["Romantic Subtext", "romantic-subtext"], ["Samurai", "samurai"], ["School", "school"],
  ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"], ["Shoujo Ai", "shoujo-ai"],
  ["Shounen", "shounen"], ["Shounen Ai", "shounen-ai"], ["Showbiz", "showbiz"],
  ["Slice of Life", "slice-of-life"], ["Space", "space"], ["Sports", "sports"],
  ["Strategy Game", "strategy-game"], ["Super Power", "super-power"],
  ["Supernatural", "supernatural"], ["Survival", "survival"], ["Suspense", "suspense"],
  ["Team Sports", "team-sports"], ["Thriller", "thriller"], ["Time Travel", "time-travel"],
  ["Tokusatsu", "tokusatsu"], ["Urban Fantasy", "urban-fantasy"], ["Vampire", "vampire"],
  ["Video Game", "video-game"], ["Villainess", "villainess"], ["Visual Arts", "visual-arts"],
  ["Workplace", "workplace"],
];
const ANIMESAIL_LISTS = [
  ["Episode anime terbaru", "/rilisan-anime-terbaru/"],
  ["Episode donghua terbaru", "/rilisan-donghua-terbaru/"],
  ["Movie terbaru", "/movie-terbaru/"],
];
// PixelDrain first: a plain MP4 file the app can also download.
const ANIMESAIL_SERVERS = ["PixelDrain", "Filedon", "Mp4Upload", "Abyss", "Krakenfiles", "DoodStream"];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://anisail.com");
  }

  get supportsLatest() {
    return true;
  }

  /** The page HTML. A refusal throws, so it reaches the app's error card. */
  async pageHtml(url) {
    const res = await this.client.get(url, this.getHeaders(url));
    const challenged = res && res.headers && res.headers["cf-mitigated"];
    if (res && (res.statusCode === 403 || challenged)) {
      throw new Error("Situs menolak permintaan (HTTP " + res.statusCode +
        "). Buka WebView lalu coba lagi.");
    }
    if (!res || !res.body || res.statusCode >= 400) {
      console.log("animesail: gagal memuat " + url + " (HTTP " + (res && res.statusCode) + ")");
      return "";
    }
    return String(res.body);
  }

  // ------------------------------------------------------------- listings

  /** The home page's "Lagi Rame" widget: series with the most viewers now. */
  async getPopular(page) {
    if ((parseInt(page, 10) || 1) > 1) return this.emptyPage();
    const html = await this.pageHtml(this.resolve("/"));
    if (!html) return this.emptyPage();
    const start = html.indexOf('id="as-rtp-wgt"');
    const end = start === -1 ? -1 : html.indexOf("</ul>", start);
    const part = start === -1 ? "" : html.slice(start, end === -1 ? undefined : end);
    const list = [];
    const seen = {};
    part.split(/<li\b/).slice(1).forEach(function (li) {
      const href = (/<a class="series" href="([^"]+)"/.exec(li) || [])[1];
      if (!href || seen[href]) return;
      seen[href] = true;
      const title = (/<h2>\s*<a[^>]*>([\s\S]*?)<\/a>/.exec(li) || [])[1] || "";
      const img = (/<img[^>]+src="([^"]+)"/.exec(li) || [])[1] || "";
      list.push(this.item(animesailTitle(title), this.absolute(img), this.relativize(this.resolve(decodeEntities(href)))));
    }, this);
    return { list: list, hasNextPage: false };
  }

  async getLatestUpdates(page) {
    return this.listing(ANIMESAIL_LISTS[0][1], page);
  }

  async search(query, page, filters) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const text = cleanText(query);
    if (text) {
      // The site's search has a single page of results.
      if (n > 1) return this.emptyPage();
      return this.listing("/?s=" + encodeQuery(text), 1);
    }
    const chosen = animesailSelected(filters);
    if (chosen.genre) return this.listing("/genres/" + chosen.genre + "/", n);
    return this.listing(chosen.list || ANIMESAIL_LISTS[0][1], n);
  }

  /** Cards of a list page. `path` ends in "/" unless it carries a query. */
  async listing(path, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const url = n > 1 && path.indexOf("?") === -1 ? path + "page/" + n + "/" : path;
    const html = await this.pageHtml(this.resolve(url));
    if (!html) return this.emptyPage();
    const doc = new Document(html);
    const cards = doc.select("article div.bsx > a[href]") || [];
    const list = [];
    const seen = {};
    for (let i = 0; i < cards.length; i++) {
      const href = this.relativize(this.resolve(decodeEntities(cards[i].attr("href") || "")));
      if (!href || seen[href]) continue;
      seen[href] = true;
      const heading = cards[i].selectFirst("h2");
      const img = cards[i].selectFirst("img");
      const name = animesailTitle((heading && heading.text) || cards[i].attr("title"));
      list.push(this.item(name, this.absolute(img && (img.attr("data-src") || img.attr("src"))), href));
    }
    // Archive pages use WordPress numbering; the "rilisan" pages a Next link.
    const next = /<a[^>]+class="next page-numbers"[^>]*href=|<a\s+href="[^"]+"\s+class="r"/.test(html);
    return { list: list, hasNextPage: next && list.length > 0 };
  }

  absolute(src) {
    return src ? this.resolve(decodeEntities(src)) : "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    let pageUrl = this.resolve(safeString(url).split("#")[0]);
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    let html = await this.pageHtml(pageUrl);
    if (!html) return empty;
    // Latest-episode cards open the episode page; its breadcrumb names the series.
    if (html.indexOf('<div class="entry-content serial-info">') === -1) {
      const series = (/<a class="breadcrumb-link" href="(https?:\/\/[^"]+\/anime\/[^"]+)"/.exec(html) || [])[1];
      if (!series) {
        console.log("animesail: halaman seri tidak ditemukan dari " + pageUrl);
        return empty;
      }
      pageUrl = this.resolve(decodeEntities(series));
      html = await this.pageHtml(pageUrl);
      if (!html) return empty;
    }

    const name = animesailTitle((/<h1 class="entry-title"[^>]*>([\s\S]*?)<\/h1>/.exec(html) || [])[1] || "");
    if (!name) {
      console.log("animesail: detail tidak ditemukan: " + pageUrl);
      return empty;
    }
    const start = html.indexOf('<div class="entry-content serial-info">');
    const body = start === -1 ? "" : html.slice(start);
    const infoAt = body.indexOf("<table");
    const intro = infoAt === -1 ? body.slice(0, 6000) : body.slice(0, infoAt);
    const image = (/<img[^>]+src="([^"]+)"/.exec(intro) || [])[1] || "";
    const paragraphs = [];
    const pre = /<p>([\s\S]*?)<\/p>/g;
    let m;
    while ((m = pre.exec(intro)) !== null) {
      const p = cleanText(decodeEntities(stripTags(m[1])));
      if (p) paragraphs.push(p);
    }

    const info = {};
    const genres = [];
    const table = infoAt === -1 ? "" : body.slice(infoAt, body.indexOf("</table>", infoAt));
    const rowRe = /<th>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/g;
    while ((m = rowRe.exec(table)) !== null) {
      const key = cleanText(stripTags(m[1])).replace(/:$/, "").toLowerCase();
      info[key] = cleanText(decodeEntities(stripTags(m[2])));
      if (key === "genre") {
        const gre = /<a[^>]*>([\s\S]*?)<\/a>/g;
        let g;
        while ((g = gre.exec(m[2])) !== null) {
          const genre = cleanText(decodeEntities(stripTags(g[1])));
          if (genre && genres.indexOf(genre) === -1) genres.push(genre);
        }
      }
    }
    let description = paragraphs.join("\n\n");
    const extra = [];
    if (info.alternatif) extra.push("Judul lain: " + info.alternatif);
    if (info.fansub) extra.push("Fansub: " + info.fansub);
    if (extra.length) description = (description ? description + "\n\n" : "") + extra.join("\n");

    const movie = /movie/i.test(info.tipe || "");
    const listAt = body.indexOf('<ul class="daftar">');
    const listHtml = listAt === -1 ? "" : body.slice(listAt, body.indexOf("</ul>", listAt));
    const episodes = [];
    const seen = {};
    const epRe = /<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    while ((m = epRe.exec(listHtml)) !== null) {
      const href = this.relativize(this.resolve(decodeEntities(m[1])));
      if (!href || seen[href]) continue;
      seen[href] = true;
      episodes.push({
        name: animesailEpisodeName(m[2], name, movie),
        url: href,
        dateUpload: "",
        scanlator: "",
      });
    }

    const detail = {
      name: name,
      imageUrl: this.absolute(image),
      link: this.relativize(pageUrl),
      description: description,
      author: info.studio || "",
      artist: info.fansub || "",
      genre: genres,
      episodes: episodes,
    };
    if (/ongoing/i.test(info.status || "")) detail.status = 0;
    else if (/completed/i.test(info.status || "")) detail.status = 1;
    else if (/upcoming/i.test(info.status || "")) detail.status = 4;
    return detail;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const pageUrl = this.resolve(safeString(url).split("#")[0]);
    const html = await this.pageHtml(pageUrl);
    if (!html) throw new Error("AnimeSail: halaman episode tidak terbaca.");
    const embeds = animesailEmbeds(html);
    if (!embeds.playable.length) {
      throw new Error("AnimeSail: episode ini tidak punya server yang bisa diputar" +
        (embeds.skipped.length ? " (hanya " + embeds.skipped.join(", ") + ")" : "") + ".");
    }

    const self = this;
    const results = [];
    const resolve = async function (list) {
      const found = await self.mapLimit(list, 8, async function (embed) {
        try {
          if (embed.server === "PixelDrain") return [await self.pixeldrainVideo(embed)];
          const videos = (await extractByHost(self, embed.url, pageUrl, embed.quality, "Sub Indo")).videos;
          return videos.map(function (video) {
            video.server = embed.server;
            video.quality = qualityLabel(resolutionOf(video.quality) || embed.quality, embed.server, "Sub Indo");
            return video;
          });
        } catch (e) {
          console.log("animesail: " + embed.server + " " + embed.quality + " gagal: " + e);
          return [];
        }
      });
      const seen = {};
      results.forEach(function (v) { seen[v.url] = true; });
      found.forEach(function (videos) {
        (videos || []).forEach(function (video) {
          if (!video || seen[video.url]) return;
          seen[video.url] = true;
          results.push(video);
        });
      });
    };
    // DoodStream only runs when nothing else played: from Indonesia its host
    // often answers with a Cloudflare challenge.
    await resolve(embeds.playable.filter(function (e) { return e.server !== "DoodStream"; }));
    if (!results.length) await resolve(embeds.playable.filter(function (e) { return e.server === "DoodStream"; }));
    if (!results.length) {
      throw new Error("AnimeSail: semua server episode ini gagal dimuat atau berkasnya sudah dihapus.");
    }
    await this.mapLimit(results, 3, function (video) {
      return self.followAbyssRedirect(video);
    });
    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  /**
   * PixelDrain's public API says whether the file still exists: /info for a
   * file link (/u/ID), ?stat for a shared filesystem link (/d/ID), which must
   * name one video file rather than a folder.
   */
  async pixeldrainVideo(embed) {
    const m = /pixeldrain\.(?:com|net)\/(u|d|api\/file)\/([A-Za-z0-9]+)/.exec(embed.url);
    if (!m) return null;
    const shared = m[1] === "d";
    const url = "https://pixeldrain.com/api/" + (shared ? "filesystem/" : "file/") + m[2];
    try {
      const res = await this.client.get(url + (shared ? "?stat" : "/info"), { "User-Agent": this.userAgent() });
      if (!res || res.statusCode !== 200) {
        console.log("animesail: PixelDrain " + embed.quality + " sudah dihapus (HTTP " + (res && res.statusCode) + ")");
        return null;
      }
      if (shared) {
        const node = ((JSON.parse(String(res.body || "{}")).path) || []).slice(-1)[0] || {};
        if (node.type !== "file" || !/^video\//i.test(safeString(node.file_type))) {
          console.log("animesail: PixelDrain " + embed.quality + " bukan berkas video");
          return null;
        }
      }
    } catch (e) {
      console.log("animesail: PixelDrain gagal: " + e);
      return null;
    }
    return {
      url: url,
      // The API path has no extension; the hint lets the app download it.
      originalUrl: url + "/animesail-" + (resolutionOf(embed.quality) || "video") + ".mp4",
      quality: qualityLabel(embed.quality, "PixelDrain", "Sub Indo"),
      server: "PixelDrain",
      headers: { "User-Agent": this.userAgent() },
    };
  }

  /**
   * Abyss answers its /sora/ file with a redirect to the CDN copy; following
   * it once gives the app an address that ends in .mp4, so it can download.
   */
  async followAbyssRedirect(video) {
    if (!/\/sora\/\d+\//.test(safeString(video.url))) return;
    try {
      const client = new Client({ useDartHttpClient: true, followRedirects: false });
      const headers = mergeHeaders(video.headers || {}, { Range: "bytes=0-0" });
      const res = await client.get(video.url, headers);
      const loc = safeString(res && res.headers && (res.headers.location || res.headers.Location));
      if (res && res.statusCode >= 300 && res.statusCode < 400 && loc) {
        video.url = animesailDownloadableAbyss(resolveUrl(video.url, loc));
      }
    } catch (e) {
      console.log("animesail: redirect Abyss gagal dibaca: " + e);
    }
  }

  // -------------------------------------------------------------- filters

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
      select("list", "Daftar", ANIMESAIL_LISTS),
      select("genre", "Genre (menggantikan Daftar)", [["Semua", ""]].concat(ANIMESAIL_GENRES)),
      { type_name: "HeaderFilter", type: "note", name: "Filter diabaikan saat mencari dengan kata kunci." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(ANIMESAIL_SERVERS);
  }
}

function animesailSelected(filters) {
  const out = { list: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type || !(filter.type in out)) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  return out;
}

/** "One Piece Episode 1180 Subtitle Indonesia" -> "One Piece Episode 1180"; series cards -> the series. */
function animesailTitle(value) {
  const t = cleanText(decodeEntities(stripTags(safeString(value))))
    .replace(/\s+(Subtitle\s+Indonesia|Sub\s+Indo)\s*$/i, "")
    .replace(/\s+Episode\s+[\d.]+(\s*-\s*[\d.]+)?(\s+.*)?$/i, "");
  return cleanTitle(t);
}

/** "One Piece Episode 1180 Subtitle Indonesia" -> "Episode 1180". */
function animesailEpisodeName(value, series, movie) {
  let t = cleanText(decodeEntities(stripTags(safeString(value))))
    .replace(/\s+(Subtitle\s+Indonesia|Sub\s+Indo)\s*$/i, "");
  const s = cleanText(decodeEntities(safeString(series)));
  if (s && t.toLowerCase().indexOf(s.toLowerCase()) === 0) t = t.slice(s.length).trim();
  t = t.replace(/^[-–:\s]+/, "");
  if (!t) return movie ? "Movie" : "Episode";
  if (/^\d/.test(t)) return (movie ? "Movie " : "Episode ") + t;
  return t;
}

/**
 * The servers of an episode page: { playable: [{ server, quality, url }],
 * skipped: [names] }. Relay pages of the site are unwrapped to the address
 * they carry.
 */
function animesailEmbeds(html) {
  const playable = [];
  const skipped = [];
  const seen = {};
  const re = /<option[^>]*data-em="([^"]+)"[^>]*>([^<]*)</g;
  let m;
  while ((m = re.exec(String(html || ""))) !== null) {
    const label = cleanText(decodeEntities(m[2]));
    let iframe = "";
    try {
      iframe = b64DecodeUtf8(m[1]);
    } catch (e) {
      continue;
    }
    let src = decodeEntities(safeString((/src=["']([^"']+)["']/i.exec(iframe) || [])[1]));
    src = animesailUnwrap(src);
    if (!src) continue;
    const quality = resolutionOf(label) || "";
    const server = animesailServer(src);
    if (!server) {
      const name = label.replace(/\s*\d{3,4}p\s*$/i, "") || hostOf(src);
      if (skipped.indexOf(name) === -1) skipped.push(name);
      continue;
    }
    if (seen[src]) continue;
    seen[src] = true;
    playable.push({ server: server, quality: quality, url: src });
  }
  return { playable: playable, skipped: skipped };
}

/** The real address behind the site's framezilla/popup relay pages. */
function animesailUnwrap(src) {
  let url = safeString(src).replace(/^\/\//, "https://");
  for (let i = 0; i < 2; i++) {
    const bsrc = /\/utils\/player\/framezilla\/\?(?:[^#]*&)?bsrc=([^&#]+)/i.exec(url);
    const popup = /\/utils\/player\/popup\/\?(?:[^#]*&)?url=([^&#]+)/i.exec(url);
    if (bsrc) {
      let inner = "";
      try {
        inner = b64DecodeUtf8(decodeURIComponent(bsrc[1]));
      } catch (e) {
        return "";
      }
      url = safeString(inner).replace(/^\/\//, "https://");
    } else if (popup) {
      try {
        url = decodeURIComponent(popup[1]);
      } catch (e) {
        return "";
      }
    } else {
      break;
    }
  }
  return /^https?:\/\//i.test(url) ? url : "";
}

function animesailServer(src) {
  if (/pixeldrain\.(?:com|net)\/(?:u|d|api\/file)\/[A-Za-z0-9]+/i.test(src)) return "PixelDrain";
  if (/filedon\.[a-z]+\/(?:embed|view)\//i.test(src)) return "Filedon";
  if (/mp4upload\.com\//i.test(src)) return "Mp4Upload";
  if (/abyssplayer\./i.test(src)) return "Abyss";
  if (/krakenfiles\.com\/(?:embed-video|view)\//i.test(src)) return "Krakenfiles";
  if (/(?:my3cloud|playmogo|plamogo|doodstream\.com|dood\.[a-z]+)\//i.test(src)) return "DoodStream";
  return "";
}

function animesailDownloadableAbyss(url) {
  const value = safeString(url);
  const m = /^(https?:\/\/[^/?#]+\/sora\/\d+\/[^/?#]+?)((?:[?#].*)?)$/i.exec(value);
  if (!m || /\.mp4$/i.test(m[1])) return value;
  return m[1] + ".mp4" + m[2];
}
