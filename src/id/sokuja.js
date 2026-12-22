// Sokuja (https://x6.sokuja.uk) — Next.js (App Router), server-rendered.
//
//   - catalogue /anime/?order=&status=&type=&genre=&page=N: one grid of 24
//     series cards (`a.group.block` in the first div.grid of cards; the sidebar's
//     "Anime Populer" list is separate markup), "810 anime ditemukan".
//   - search /?s=<q>: one page, same cards.
//   - series /anime/<slug>/: h1, og:image, <dt>/<dd> facts, /genre/ links, and
//     the React payload (self.__next_f) carrying every episode as
//     {"id":11274,"slug":"...-episode-12-subtitle-indonesia","title":...,
//     "episodeNumber":12,"createdAt":"$D2026-12-20T..."} (escaped quotes).
//   - videos: /api/video-mirrors?e=<episode id>, public JSON the episode page
//     itself calls: {"mirrors":[{"serverName":"SOKUJA","embedUrl":"https://
//     storages.sokuja.uk/....1080p-x.mp4","embedType":"mp4","quality":"1080p"},
//     ...]}. The files are plain MP4 (206, video/mp4, no headers needed).
//
// Episode URLs are stored as "/<slug>/#e=<id>", so playing one needs a single
// API call; an old or hand-made URL without the id reads it from the page.

const mangayomiSources = [{
  "name": "Sokuja",
  "lang": "id",
  "baseUrl": "https://x6.sokuja.uk",
  "apiUrl": "",
  "iconUrl": "icons/sokuja.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/sokuja.js",
  "hasCloudflare": false,
  "notes": "Anime subtitle Indonesia dari fansub Sokuja. Video berupa file MP4 langsung dari server Sokuja (480p, 720p, 1080p), jadi cepat diputar dan bisa diunduh lewat tombol unduh Mangayomi. Katalog bisa disaring menurut status, tipe, genre, dan urutan (filter berlaku tanpa kata kunci)."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's own genre list (its /genre/ page), without its duplicates
// ("Echhi", a second "Shōnen") and its adult-only entry.
const SOKUJA_GENRES = [
  ["Action", "action"], ["Adult Cast", "adult-cast"], ["Adventure", "adventure"],
  ["Anthropomorphic", "anthropomorphic"], ["Avant Garde", "avant-garde"], ["Award Winning", "award-winning"],
  ["CGDCT", "cgdct"], ["Childcare", "childcare"], ["Comedy", "comedy"], ["Dark Fantasy", "dark-fantasy"],
  ["Delinquents", "delinquents"], ["Detective", "detective"], ["Drama", "drama"], ["Ecchi", "ecchi"],
  ["Erotica", "erotica"], ["Fantasy", "fantasy"], ["Gag Humor", "gag-humor"], ["Girls Love", "girls-love"],
  ["Gore", "gore"], ["Gourmet", "gourmet"], ["Harem", "harem"], ["High Stakes Game", "high-stakes-game"],
  ["Historical", "historical"], ["Horror", "horror"], ["Idols (Female)", "idols-female"], ["Isekai", "isekai"],
  ["Iyashikei", "iyashikei"], ["Josei", "josei"], ["Kids", "kids"], ["Love Polygon", "love-polygon"],
  ["Love Status Quo", "love-status-quo"], ["Magic", "magic"], ["Mahou Shoujo", "mahou-shoujo"],
  ["Martial Arts", "martial-arts"], ["Mecha", "mecha"], ["Medical", "medical"], ["Military", "military"],
  ["Music", "music"], ["Mystery", "mystery"], ["Mythology", "mythology"], ["Organized Crime", "organized-crime"],
  ["Otaku Culture", "otaku-culture"], ["Parody", "parody"], ["Performing Arts", "performing-arts"],
  ["Pets", "pets"], ["Psychological", "psychological"], ["Racing", "racing"], ["Reincarnation", "reincarnation"],
  ["Romance", "romance"], ["Romantic Subtext", "romantic-subtext"], ["Samurai", "samurai"], ["School", "school"],
  ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"], ["Shounen", "shounen"],
  ["Showbiz", "showbiz"], ["Slice of Life", "slice-of-life"], ["Space", "space"], ["Sports", "sports"],
  ["Strategy Game", "strategy-game"], ["Super Power", "super-power"], ["Supernatural", "supernatural"],
  ["Survival", "survival"], ["Suspense", "suspense"], ["Team Sports", "team-sports"], ["Time Travel", "time-travel"],
  ["Urban Fantasy", "urban-fantasy"], ["Vampire", "vampire"], ["Video Game", "video-game"],
  ["Villainess", "villainess"], ["Workplace", "workplace"],
];
const SOKUJA_SERVERS = ["SOKUJA"];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://x6.sokuja.uk");
  }

  get supportsLatest() {
    return true;
  }

  // ------------------------------------------------------------- listings

  async getPopular(page) {
    return this.catalogue({ order: "popular" }, page);
  }

  async getLatestUpdates(page) {
    return this.catalogue({ order: "update" }, page);
  }

  async search(query, page, filters) {
    const text = cleanText(query);
    if (text) {
      if ((parseInt(page, 10) || 1) > 1) return this.emptyPage();
      const doc = await this.fetchDoc(this.resolve("/?s=" + encodeQuery(text)));
      return doc ? { list: this.cardsOf(doc), hasNextPage: false } : this.emptyPage();
    }
    return this.catalogue(sokujaSelected(filters), page);
  }

  /** /anime/ with the given filters ({order, status, type, genre}), one page. */
  async catalogue(params, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const query = ["order", "status", "type", "genre"]
      .filter(function (key) { return params[key]; })
      .map(function (key) { return key + "=" + encodeQuery(params[key]); });
    if (n > 1) query.push("page=" + n);
    const doc = await this.fetchDoc(this.resolve("/anime/" + (query.length ? "?" + query.join("&") : "")));
    if (!doc) return this.emptyPage();
    const list = this.cardsOf(doc);
    const next = (doc.select("a[href*='page=" + (n + 1) + "']") || []).length > 0;
    return { list: list, hasNextPage: next && list.length > 0 };
  }

  /** Series cards of the page's main grid, once each. */
  cardsOf(doc) {
    // The header's menu is a div.grid too: take the first grid holding cards.
    const grids = doc.select("div.grid") || [];
    let anchors = [];
    for (let g = 0; g < grids.length && !anchors.length; g++) {
      anchors = (grids[g].select("a.group") || []).filter(function (a) {
        return /^\/anime\//.test(safeString(a.attr("href")));
      });
    }
    const seen = {};
    const out = [];
    for (let i = 0; i < anchors.length; i++) {
      const href = safeString(anchors[i].attr("href"));
      if (!/^\/anime\/[a-z0-9-]+\/?$/i.test(href) || /list-mode/.test(href)) continue;
      if (seen[href]) continue;
      const img = anchors[i].selectFirst("img");
      const heading = anchors[i].selectFirst("h3") || anchors[i].selectFirst("h2");
      const name = cleanText(heading ? heading.text : "") || (img ? safeString(img.attr("alt")) : "");
      if (!name) continue;
      seen[href] = true;
      out.push(this.item(name, this.imageOf(img), href));
    }
    return out;
  }

  /** Next's optimiser URL (/_next/image/?url=%2Fuploads%2F...) -> the file itself. */
  imageOf(img) {
    if (!img) return "";
    const src = safeString(img.attr("src") || img.attr("data-src"));
    const wrapped = /[?&]url=([^&]+)/.exec(src);
    let file = src;
    if (wrapped) {
      try {
        file = decodeURIComponent(wrapped[1]);
      } catch (_) {
        file = wrapped[1];
      }
    }
    return file ? this.resolve(decodeEntities(file)) : "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const pageUrl = this.resolve(url);
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const res = await this.client.get(pageUrl, this.getHeaders(pageUrl));
    const html = safeString(res && res.body);
    if (!res || res.statusCode !== 200 || !html) {
      console.log("sokuja: halaman seri gagal dimuat (HTTP " + (res && res.statusCode) + "): " + pageUrl);
      return empty;
    }
    const doc = new Document(html);
    const h1 = doc.selectFirst("h1");
    const name = cleanTitle(cleanText(h1 ? h1.text : "").replace(/\s*Subtitle Indonesia.*$/i, ""));
    if (!name) return empty;

    const facts = {};
    (doc.select("dt") || []).forEach(function (dt) {
      const dd = dt.nextElementSibling;
      const key = cleanText(dt.text);
      if (key && dd) facts[key] = cleanText(dd.text);
    });
    const genres = [];
    // The series' own tags are the rounded-full pills; the menu and the
    // sidebar link genres too.
    (doc.select("a.rounded-full[href^='/genre/']") || []).forEach(function (a) {
      if (!/^\/genre\/[^/]+\/?$/.test(safeString(a.attr("href")))) return;
      const g = cleanText(a.text);
      if (g && genres.indexOf(g) === -1) genres.push(g);
    });
    const og = doc.selectFirst("meta[property='og:image']");
    const synopsis = sokujaSynopsis(doc);
    const info = ["Tipe", "Tahun", "Musim", "Episode", "Durasi", "Fansub"]
      .filter(function (key) { return facts[key] && facts[key] !== "-"; })
      .map(function (key) { return key + ": " + facts[key]; });

    const detail = {
      name: name,
      imageUrl: og ? safeString(og.attr("content")) : "",
      link: this.relativize(pageUrl),
      description: [synopsis, info.join(" · ")].filter(Boolean).join("\n\n"),
      author: facts.Studio && facts.Studio !== "-" ? facts.Studio : "",
      artist: "",
      genre: genres,
      episodes: sokujaEpisodes(html),
    };
    const status = safeString(facts.Status).toLowerCase();
    if (/ongoing|tayang/.test(status)) detail.status = 0;
    else if (/completed|tamat/.test(status)) detail.status = 1;
    else if (/hiatus/.test(status)) detail.status = 2;
    if (!detail.episodes.length) console.log("sokuja: daftar episode kosong: " + pageUrl);
    return detail;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    let id = (/#e=(\d+)/.exec(safeString(url)) || [])[1] || "";
    if (!id) {
      const page = await this.fetch(this.resolve(safeString(url).replace(/#.*$/, "")));
      id = (/\\?"episodeId\\?"\s*:\s*(\d+)/.exec(safeString(page)) || [])[1] || "";
    }
    if (!id) throw new Error("Sokuja: episode ini tidak dikenali.");

    const res = await this.client.get(this.resolve("/api/video-mirrors?e=" + id), {
      "User-Agent": this.userAgent(),
      Accept: "application/json",
      Referer: this.getBaseUrl() + "/",
    });
    let mirrors = [];
    try {
      mirrors = (JSON.parse(safeString(res && res.body)) || {}).mirrors || [];
    } catch (_) {
      mirrors = [];
    }
    if (!mirrors.length) {
      throw new Error("Sokuja: episode ini belum punya video (HTTP " + (res && res.statusCode) + ").");
    }

    const self = this;
    const pageUrl = this.resolve(safeString(url).replace(/#.*$/, ""));
    const found = await this.mapLimit(mirrors, 4, async function (mirror) {
      const file = safeString(mirror && mirror.embedUrl).replace(/^\/\//, "https://");
      const server = cleanText(mirror && mirror.serverName) || "SOKUJA";
      const quality = resolutionOf(mirror && mirror.quality) || resolutionOf(file);
      if (!/^https?:\/\//i.test(file)) return [];
      if (safeString(mirror.embedType).toLowerCase() === "mp4" || /\.(mp4|mkv|webm)(?:[?#]|$)/i.test(file)) {
        return [{
          url: file,
          originalUrl: file,
          quality: qualityLabel(quality, server, "Softsub ID"),
          server: server,
          headers: self.headersFor(self.getBaseUrl() + "/"),
        }];
      }
      if (unsupportedReason(file) || !isSupportedHost(file)) {
        console.log("sokuja: server " + server + " tidak didukung (" + hostOf(file) + ")");
        return [];
      }
      const got = await extractByHost(self, file, pageUrl, quality, "Softsub ID");
      return got.videos.map(function (video) {
        video.server = server;
        return video;
      });
    });
    const videos = [];
    found.forEach(function (list) { (list || []).forEach(function (v) { videos.push(v); }); });
    if (!videos.length) throw new Error("Sokuja: tidak ada server yang bisa diputar.");
    return sortVideos(videos, this.preferredQualities(), this.preferredServers());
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
      { type_name: "HeaderFilter", name: "Filter hanya berlaku tanpa kata kunci pencarian." },
      select("order", "Urutkan", [["Terbaru diperbarui", "update"], ["Populer", "popular"], ["Rating", "rating"], ["Baru ditambahkan", "latest"]]),
      select("status", "Status", [["Semua", ""], ["Sedang tayang", "ongoing"], ["Tamat", "completed"]]),
      select("type", "Tipe", [["Semua", ""], ["TV", "tv"], ["Movie", "movie"], ["OVA", "ova"], ["ONA", "ona"], ["Special", "special"]]),
      select("genre", "Genre", [["Semua", ""]].concat(SOKUJA_GENRES)),
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(SOKUJA_SERVERS);
  }
}

function sokujaSelected(filters) {
  const out = { order: "update", status: "", type: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  return out;
}

/** The text under the "Sinopsis <title>" heading (div.prose), or the meta description. */
function sokujaSynopsis(doc) {
  const prose = doc.selectFirst("div.prose");
  const text = cleanText(prose ? prose.text : "");
  if (text) return text;
  const meta = doc.selectFirst("meta[name='description']");
  return meta ? cleanText(meta.attr("content")) : "";
}

/**
 * Episodes from the page's React payload, newest first. Quotes in that
 * payload are escaped (\"), hence the optional backslashes; a raw quote only
 * ever appears as part of one, so a field never runs past its closing quote
 * into the next object (the sidebar's series list has id/slug/title too, but
 * never episodeNumber right after). Batch entries are dropped when real
 * episodes exist.
 */
function sokujaEpisodes(html) {
  const re = /\\?"id\\?"\s*:\s*(\d+)\s*,\s*\\?"slug\\?"\s*:\s*\\?"([^"\\]+)\\?"\s*,\s*\\?"title\\?"\s*:\s*\\?"([^"]*?)\\?"\s*,\s*\\?"episodeNumber\\?"\s*:\s*([\d.]+)(?:\s*,\s*\\?"createdAt\\?"\s*:\s*\\?"\$D([0-9T:.\-Z]+))?/g;
  const seen = {};
  const all = [];
  let m;
  while ((m = re.exec(safeString(html))) !== null) {
    if (seen[m[1]]) continue;
    seen[m[1]] = true;
    const when = Date.parse(m[5] || "");
    all.push({
      name: sokujaText(m[3]) || "Episode " + m[4],
      url: "/" + m[2] + "/#e=" + m[1],
      dateUpload: isNaN(when) ? "" : String(when),
      scanlator: "",
      number: parseFloat(m[4]) || 0,
      batch: /batch/i.test(m[2]),
    });
  }
  const real = all.filter(function (e) { return !e.batch; });
  const list = real.length ? real : all;
  list.sort(function (a, b) { return b.number - a.number; });
  return list.map(function (e) {
    return { name: e.name, url: e.url, dateUpload: e.dateUpload, scanlator: e.scanlator };
  });
}

/** An escaped payload string ("Ao Ashi S2 \\u0026 ...") as plain text. */
function sokujaText(value) {
  return cleanText(safeString(value)
    .replace(/\\\\u([0-9a-f]{4})|\\u([0-9a-f]{4})/gi, function (_, a, b) {
      return String.fromCharCode(parseInt(a || b, 16));
    })
    .replace(/\\+(["'\/])/g, "$1"));
}
