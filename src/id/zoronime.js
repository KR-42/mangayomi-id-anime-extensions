// Zoronime (https://zoronime.live) — anime sub Indo.
//
// WordPress, theme "animestream" (Themesia), the same layout as Anichin:
//   - catalogue /anime/?order=&status=&type=&genre[]=, paginated with &page=N
//     and a "Next" (div.hpage a.r) link; search ?s= and /genres/<slug>/
//     paginate as /page/N/ with .pagination a.next.
//   - series /anime/<slug>/, episodes /<slug>-episode-N-sub-indo/.
//   - an episode page lists servers in select.mirror (each option value is a
//     base64 <iframe>) and download blocks (div.soraddlx: an <h3> format such
//     as MKV or MP4, then one div.soraurlx per resolution).
//
// Servers, 30 Dec 2026. Older episodes: Blogspot 360p, Wibufile (480p embed,
// 720p/1080p as a direct .mp4), Filedon 480p-1080p or Krakenfiles. Newer episodes: only
// Blogspot 360p plus Mega, which is skipped. Their 480p-1080p come from the
// download blocks instead: PixelDrain (its API serves the file) and AceFile
// (its public resource_check answers the Google Drive id of the file). Both
// are checked before they are offered. GoFile (its content API needs the
// site's own rotating token) and MediaFire (RAR archives) are not used.
// Many files are named "SAMEHADAKU": the site reposts part of its releases.

const mangayomiSources = [{
  "name": "Zoronime",
  "lang": "id",
  "baseUrl": "https://zoronime.live",
  "apiUrl": "",
  "iconUrl": "icons/zoronime.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/zoronime.js",
  "hasCloudflare": false,
  "notes": "Anime sub Indo, rajin update. Video sampai 1080p: episode lama dari Wibufile dan Filedon, episode baru dari berkas unduhan PixelDrain dan AceFile (MP4/MKV); semuanya bisa diunduh lewat tombol unduh Mangayomi. Blogspot 360p jadi cadangan. Server Mega dan GoFile tidak dipakai. Domain bisa berpindah; atur di Pengaturan sumber."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's genres, minus its adult one ("Erotica").
const ZORO_GENRES = [
  ["Action", "action"], ["Adult Cast", "adult-cast"], ["Adventure", "adventure"],
  ["Anthropomorphic", "anthropomorphic"], ["Avant Garde", "avant-garde"],
  ["Award Winning", "award-winning"], ["CGDCT", "cgdct"], ["Childcare", "childcare"],
  ["Comedy", "comedy"], ["Delinquents", "delinquents"], ["Detective", "detective"],
  ["Drama", "drama"], ["Ecchi", "ecchi"], ["Fantasy", "fantasy"], ["Gag Humor", "gag-humor"],
  ["Game", "game"], ["Girls Love", "girls-love"], ["Gore", "gore"], ["Gourmet", "gourmet"],
  ["Harem", "harem"], ["High Stakes Game", "high-stakes-game"], ["Historical", "historical"],
  ["Horror", "horror"], ["Idols (Female)", "idols-female"], ["Idols (Male)", "idols-male"],
  ["Isekai", "isekai"], ["Iyashikei", "iyashikei"], ["Josei", "josei"], ["Kids", "kids"],
  ["Love Polygon", "love-polygon"], ["Love Status Quo", "love-status-quo"],
  ["Magical Sex Shift", "magical-sex-shift"], ["Mahou Shoujo", "mahou-shoujo"],
  ["Martial Arts", "martial-arts"], ["Mecha", "mecha"], ["Medical", "medical"],
  ["Military", "military"], ["Music", "music"], ["Mystery", "mystery"],
  ["Mythology", "mythology"], ["Organized Crime", "organized-crime"],
  ["Otaku Culture", "otaku-culture"], ["Parody", "parody"], ["Performing Arts", "performing-arts"],
  ["Psychological", "psychological"], ["Reincarnation", "reincarnation"], ["Romance", "romance"],
  ["Romantic Subtext", "romantic-subtext"], ["Samurai", "samurai"], ["School", "school"],
  ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"], ["Shounen", "shounen"],
  ["Showbiz", "showbiz"], ["Slice of Life", "slice-of-life"], ["Space", "space"],
  ["Sports", "sports"], ["Strategy Game", "strategy-game"], ["Super Power", "super-power"],
  ["Supernatural", "supernatural"], ["Survival", "survival"], ["Suspense", "suspense"],
  ["Team Sports", "team-sports"], ["Time Travel", "time-travel"], ["Urban Fantasy", "urban-fantasy"],
  ["Vampire", "vampire"], ["Video Game", "video-game"], ["Villainess", "villainess"],
  ["Visual Arts", "visual-arts"], ["Workplace", "workplace"],
];
const ZORO_ORDERS = [["Update terbaru", "update"], ["Populer", "popular"], ["Baru ditambahkan", "latest"],
  ["Rating", "rating"], ["A-Z", "title"], ["Z-A", "titlereverse"]];
const ZORO_STATUS = [["Semua", ""], ["Ongoing", "ongoing"], ["Completed", "completed"],
  ["Upcoming", "upcoming"], ["Hiatus", "hiatus"]];
const ZORO_TYPES = [["Semua", ""], ["TV", "tv"], ["Movie", "movie"], ["OVA", "ova"], ["ONA", "ona"],
  ["Special", "special"], ["BD", "bd"], ["Donghua", "donghua"], ["Live Action", "live action"]];
const ZORO_SERVERS = ["Wibufile", "Filedon", "Krakenfiles", "PixelDrain", "AceFile", "Blogger"];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://zoronime.live");
  }

  get supportsLatest() {
    return true;
  }

  /** A refusal throws, so it reaches the app's error card instead of a blank. */
  async pageDoc(url) {
    const res = await this.client.get(url, this.getHeaders(url));
    const challenged = res && res.headers && res.headers["cf-mitigated"];
    if (res && (res.statusCode === 403 || challenged)) {
      throw new Error("Situs menolak permintaan (HTTP " + res.statusCode +
        "). Buka WebView lalu coba lagi.");
    }
    if (!res || !res.body || res.statusCode >= 400) {
      console.log("zoronime: gagal memuat " + url);
      return null;
    }
    return new Document(res.body);
  }

  // ------------------------------------------------------------- listings

  async getPopular(page) {
    return this.catalogue({ order: "popular" }, page);
  }

  async getLatestUpdates(page) {
    return this.catalogue({ order: "update" }, page);
  }

  async search(query, page, filters) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const text = cleanText(query);
    if (text) {
      return this.listing((n === 1 ? "/" : "/page/" + n + "/") + "?s=" + encodeQuery(text));
    }
    const params = zoroSelected(filters);
    if (params.genre && !params.status && !params.type) {
      return this.listing("/genres/" + params.genre + "/" + (n > 1 ? "page/" + n + "/" : ""));
    }
    return this.catalogue(params, page);
  }

  /** /anime/ takes its filters as query parameters and paginates with &page=N. */
  async catalogue(params, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const query = [];
    ["status", "type", "order"].forEach(function (key) {
      if (params[key]) query.push(key + "=" + encodeQuery(params[key]));
    });
    if (params.genre) query.push("genre%5B%5D=" + encodeQuery(params.genre));
    if (n > 1) query.push("page=" + n);
    return this.listing("/anime/?" + query.join("&"));
  }

  async listing(path) {
    const doc = await this.pageDoc(this.resolve(path));
    if (!doc) return this.emptyPage();
    const cards = doc.select("div.listupd article.bs div.bsx > a[href]") || [];
    const list = [];
    const seen = {};
    for (let i = 0; i < cards.length; i++) {
      const href = cards[i].attr("href") || cards[i].getHref;
      if (!href || seen[href]) continue;
      seen[href] = true;
      const title = cards[i].selectFirst("h2[itemprop=headline]");
      const img = cards[i].selectFirst("img");
      list.push(this.item(
        cleanTitle(decodeEntities((title && title.text) || cards[i].attr("title"))),
        this.absolute(img.attr("data-src") || img.attr("src")),
        href,
      ));
    }
    // selectFirst answers an empty element when nothing matches, so each
    // candidate is judged by its href.
    const hasNext = ["div.hpage a.r", ".pagination a.next"].some(function (sel) {
      const a = doc.selectFirst(sel);
      return !!(a && a.attr("href"));
    });
    return { list: list, hasNextPage: hasNext };
  }

  absolute(src) {
    return src ? this.resolve(decodeEntities(src)) : "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const seriesUrl = await this.seriesUrlOf(this.resolve(url));
    const doc = seriesUrl ? await this.pageDoc(seriesUrl) : null;
    if (!doc) return empty;

    const name = cleanTitle(doc.selectFirst("h1.entry-title").text);
    if (!name) {
      console.log("zoronime: detail tidak ditemukan: " + seriesUrl);
      return empty;
    }
    const info = {};
    const rows = doc.select("div.info-content div.spe span") || [];
    for (let i = 0; i < rows.length; i++) {
      const match = /^([^:]+):\s*([\s\S]*)$/.exec(cleanText(rows[i].text));
      if (match) info[match[1].trim().toLowerCase()] = match[2].trim();
    }
    const genres = [];
    (doc.select("div.genxed a") || []).forEach(function (a) {
      const g = cleanText(a.text);
      if (g && genres.indexOf(g) === -1) genres.push(g);
    });
    let description = cleanText(decodeEntities(doc.selectFirst("div.entry-content[itemprop=description]").text));
    const alter = cleanText(decodeEntities(doc.selectFirst("span.alter").text));
    if (alter) description = (description ? description + "\n\n" : "") + "Judul lain: " + alter;
    const detail = {
      name: name,
      imageUrl: this.absolute(doc.selectFirst("div.thumb img").attr("src")),
      link: this.relativize(seriesUrl),
      description: description,
      author: info.studio || "",
      artist: "",
      genre: genres,
      episodes: this.episodesOf(doc),
    };
    if (/ongoing/i.test(info.status)) detail.status = 0;
    else if (/completed/i.test(info.status)) detail.status = 1;
    else if (/hiatus/i.test(info.status)) detail.status = 2;
    else if (/upcoming/i.test(info.status)) detail.status = 4;
    return detail;
  }

  /** A series URL as given; an episode URL resolved through its "Semua Episode" link. */
  async seriesUrlOf(url) {
    if (/\/anime\//i.test(pathOf(url)) || !/-episode-/i.test(pathOf(url))) return url;
    const episode = await this.pageDoc(url);
    if (!episode) return "";
    const anchor = episode.selectFirst("div.nvs.nvsc a[href]") || episode.selectFirst("span.year a[href]");
    const href = anchor.attr("href") || anchor.getHref;
    if (href) return this.resolve(href);
    console.log("zoronime: tautan seri tidak ditemukan di " + url);
    return "";
  }

  /** The site lists episodes newest first, the order the app shows. */
  episodesOf(doc) {
    const anchors = doc.select("div.eplister ul li a[href]") || [];
    const seen = {};
    const out = [];
    for (let i = 0; i < anchors.length; i++) {
      const href = anchors[i].attr("href") || anchors[i].getHref;
      if (!href) continue;
      const link = this.relativize(this.resolve(href));
      if (seen[link]) continue;
      seen[link] = true;
      const num = cleanText(anchors[i].selectFirst("div.epl-num").text);
      const title = cleanText(anchors[i].selectFirst("div.epl-title").text);
      const time = Date.parse(cleanText(anchors[i].selectFirst("div.epl-date").text));
      out.push({
        name: zoroEpisodeName(num, title),
        url: link,
        dateUpload: isNaN(time) ? "" : String(time),
        scanlator: "",
      });
    }
    return out;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const html = await this.fetch(pageUrl, this.getHeaders(pageUrl));
    if (!html) throw new Error("Zoronime: halaman episode tidak terbaca.");
    const doc = new Document(html);

    const embeds = zoroEmbeds(doc, this);
    const downloads = zoroDownloads(html);
    const self = this;
    const tried = [];

    const streamJobs = embeds.map(function (embed) {
      return async function () {
        tried.push(embed.server);
        try {
          if (embed.direct) {
            return [{
              url: embed.url,
              originalUrl: embed.url,
              quality: qualityLabel(embed.quality, embed.server, ""),
              server: embed.server,
              headers: { "User-Agent": self.userAgent() },
            }];
          }
          const found = (await extractByHost(self, embed.url, pageUrl, embed.quality, "")).videos || [];
          return found.map(function (video) {
            video.server = embed.server;
            video.quality = qualityLabel(resolutionOf(video.quality) || embed.quality, embed.server, "");
            return video;
          });
        } catch (e) {
          console.log("zoronime: " + embed.server + " gagal: " + e);
          return [];
        }
      };
    });
    const downloadJobs = downloads.map(function (c) {
      return async function () {
        tried.push(c.server);
        return [await (c.server === "AceFile" ? self.acefileVideo(c) : self.pixeldrainVideo(c))];
      };
    });

    const found = await this.mapLimit(streamJobs.concat(downloadJobs), 6, function (job) { return job(); });
    const videos = [];
    const seen = {};
    found.forEach(function (list) {
      (list || []).forEach(function (video) {
        // Some pages repeat the download table; one entry per quality, format
        // and host is enough.
        if (!video || !video.url) return;
        const key = video.server === "PixelDrain" || video.server === "AceFile" ? video.quality : video.url;
        if (seen[key]) return;
        seen[key] = true;
        videos.push(video);
      });
    });
    if (!videos.length) {
      throw new Error("Zoronime: tidak ada server yang bisa diputar untuk episode ini" +
        (tried.length ? " (" + zoroUnique(tried).join(", ") + ")" : "") +
        ". Server Mega dan GoFile tidak didukung; buka lewat WebView.");
    }
    return sortVideos(videos, this.preferredQualities(), this.preferredServers());
  }

  /**
   * AceFile's own player asks resource_check for the file's Google Drive id.
   * The Drive file is then fetched directly, after a one-byte range proves it
   * is still there (a deleted or quota-blocked file answers a page, not 206).
   */
  async acefileVideo(c) {
    const id = (/acefile\.co\/f\/(\d+)/.exec(c.url) || [])[1];
    if (!id) return null;
    let driveId = "";
    try {
      const info = JSON.parse(String(await this.fetch("https://acefile.co/service/resource_check/" + id + "/", {
        "User-Agent": this.userAgent(),
        Accept: "application/json",
        Referer: "https://acefile.co/player/" + id,
      }) || "{}"));
      if (info && info.code === 200 && typeof info.data === "string") driveId = info.data;
    } catch (e) {
      console.log("zoronime: resource_check AceFile gagal: " + e);
    }
    if (!/^[A-Za-z0-9_-]{10,}$/.test(driveId)) {
      console.log("zoronime: AceFile " + c.quality + " tidak memberi berkas Drive");
      return null;
    }
    const ext = /mkv$/i.test(c.url) || /mkv/i.test(c.format) ? "mkv" : "mp4";
    // The ";.mp4" path parameter is ignored by Google but ends the path in a
    // video extension, which is what Mangayomi's download picker looks for.
    const url = "https://drive.usercontent.google.com/download;." + ext + "?id=" + driveId +
      "&export=download&confirm=t";
    const headers = { "User-Agent": this.userAgent() };
    if (!(await this.answersRange(url, headers))) {
      console.log("zoronime: berkas Drive AceFile " + c.quality + " tidak bisa diakses");
      return null;
    }
    return { url: url, originalUrl: url, quality: qualityLabel(c.quality, "AceFile", c.format), server: "AceFile", headers: headers };
  }

  /** PixelDrain's info endpoint says whether the file still exists. */
  async pixeldrainVideo(c) {
    const id = (/pixeldrain\.(?:com|net)\/(?:u|api\/file)\/([A-Za-z0-9]+)/.exec(c.url) || [])[1];
    if (!id) return null;
    try {
      const res = await this.client.get("https://pixeldrain.com/api/file/" + id + "/info", { "User-Agent": this.userAgent() });
      if (!res || res.statusCode !== 200) {
        console.log("zoronime: PixelDrain " + c.quality + " tidak tersedia (HTTP " + (res && res.statusCode) + ")");
        return null;
      }
    } catch (e) {
      console.log("zoronime: PixelDrain gagal: " + e);
      return null;
    }
    const url = "https://pixeldrain.com/api/file/" + id;
    const ext = /mkv/i.test(c.format) ? "mkv" : "mp4";
    return {
      url: url,
      // The API path has no extension; the hint lets the app download it.
      originalUrl: url + "/zoronime-" + (resolutionOf(c.quality) || "video") + "." + ext,
      quality: qualityLabel(c.quality, "PixelDrain", c.format),
      server: "PixelDrain",
      headers: { "User-Agent": this.userAgent() },
    };
  }

  async answersRange(url, headers) {
    try {
      const res = await this.client.get(url, Object.assign({ Range: "bytes=0-1" }, headers));
      return !!res && res.statusCode === 206;
    } catch (e) {
      console.log("zoronime: cek berkas gagal: " + e);
      return false;
    }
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
      select("order", "Urutkan", ZORO_ORDERS),
      select("status", "Status", ZORO_STATUS),
      select("type", "Tipe", ZORO_TYPES),
      select("genre", "Genre", [["Semua", ""]].concat(ZORO_GENRES)),
      { type_name: "HeaderFilter", type: "note", name: "Filter diabaikan saat mencari dengan kata kunci." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(ZORO_SERVERS);
  }
}

function zoroSelected(filters) {
  const out = { order: "update", status: "", type: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type || !(filter.type in out)) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  if (!out.order) out.order = "update";
  return out;
}

/** "10 END" → "Episode 10 [END]"; a non-numeric label keeps the title. */
function zoroEpisodeName(num, title) {
  const m = /^(\d+(?:\.\d+)?)\s*(end)?\b/i.exec(num || "");
  if (m) return "Episode " + m[1] + (m[2] ? " [END]" : "");
  return title || num || "Episode";
}

function zoroUnique(list) {
  const out = [];
  list.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
  return out;
}

/** select.mirror options as {url, server, quality, direct}, in page order. */
function zoroEmbeds(doc, provider) {
  const options = doc.select("select.mirror option") || [];
  const out = [];
  const seen = {};
  for (let i = 0; i < options.length; i++) {
    const value = safeString(options[i].attr("value"));
    if (!value) continue;
    let iframe = "";
    try {
      iframe = b64Decode(value);
    } catch (e) {
      continue;
    }
    let src = decodeEntities(safeString((/src=["']([^"']+)["']/i.exec(iframe) || [])[1]));
    if (!src) continue;
    src = provider.resolve(src.replace(/^\/\//, "https://"));
    if (seen[src]) continue;
    seen[src] = true;
    const label = cleanText(options[i].text);
    const quality = resolutionOf(label);
    let server = "";
    let direct = false;
    if (/wibufile\.com\/.+\.mp4(\?|$)/i.test(src)) { server = "Wibufile"; direct = true; }
    else if (/wibufile\.com\/embed\//i.test(src)) server = "Wibufile";
    else if (/filedon\./i.test(src)) server = "Filedon";
    else if (/blogger\.com|blogspot\.com/i.test(src)) server = "Blogger";
    else if (/krakenfiles\./i.test(src)) server = "Krakenfiles";
    else if (isSupportedHost(src)) server = hostOf(src);
    if (!server) {
      console.log("zoronime: server " + label + " dilewati (" + hostOf(src) + ")");
      continue;
    }
    out.push({ url: src, server: server, quality: quality || (server === "Blogger" ? "360p" : ""), direct: direct });
  }
  return out;
}

/** "MP4HD" and "FULLHD" are how the MP4 block names 720p and 1080p. */
function zoroQuality(label) {
  if (/full\s*hd|fhd/i.test(label)) return "1080p";
  if (/mp4\s*hd|^hd$/i.test(label)) return "720p";
  return resolutionOf(label);
}

/**
 * PixelDrain and AceFile links of the download blocks (MP4 and MKV; AceFile is
 * usually only in the MKV one). x265 blocks are skipped while another format
 * exists, since HEVC fails on many phones.
 */
function zoroDownloads(html) {
  const parts = String(html || "").split(/<div class="soraddlx\b/).slice(1);
  const blocks = parts.map(function (part) {
    const format = cleanText(decodeEntities(stripTags((/<h3[^>]*>([\s\S]*?)<\/h3>/.exec(part) || [])[1] || "")));
    const rows = part.split(/<div class="soraurlx">/).slice(1).map(function (row) {
      const body = row.split("</div>")[0];
      const quality = zoroQuality(cleanText(stripTags((/<strong>([\s\S]*?)<\/strong>/.exec(body) || [])[1] || "")));
      const links = [];
      const re = /<a\s+href="([^"]+)"/g;
      let m;
      while ((m = re.exec(body)) !== null) links.push(decodeEntities(m[1]));
      return { quality: quality, links: links };
    }).filter(function (row) { return !!row.quality; });
    return { format: format, rows: rows };
  }).filter(function (b) { return b.rows.length > 0; });
  if (!blocks.length) return [];
  const plain = blocks.filter(function (b) { return !/265|hevc/i.test(b.format); });
  const pool = plain.length ? plain : blocks;
  const out = [];
  pool.forEach(function (block) { block.rows.forEach(function (row) {
    row.links.forEach(function (link) {
      let server = "";
      if (/^https?:\/\/(www\.)?acefile\.co\/f\/\d+/i.test(link)) server = "AceFile";
      else if (/^https?:\/\/(www\.)?pixeldrain\.(com|net)\/(u|api\/file)\/[A-Za-z0-9]+/i.test(link)) server = "PixelDrain";
      if (server) out.push({ url: link, server: server, quality: row.quality, format: /mkv/i.test(block.format) ? "MKV" : /mp4/i.test(block.format) ? "MP4" : "" });
    });
  }); });
  return out;
}
