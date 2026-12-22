// Nimegami (https://nimegami.id) — Next.js (App Router), server-rendered.
//
//   - catalogue /anime/?sort=&status=&format=&year=&genre=&genre=&q=&page=N:
//     24 article.anime-card per page (a.poster-link, a.card-title,
//     img.poster-image behind Next's /_next/image/?url= optimiser). Filters are
//     checkboxes, so a key may repeat; ?q= searches and takes the same filters.
//   - series /<slug>/: <dt>/<dd> facts (Judul, Tipe, Status, Studio, ...),
//     .post-genres links, .synopsis-block .rich-content, og:image, and one
//     div#download_episode_<key> per episode (<key> is 1, 0, movie_1,
//     special_5, ...) holding .download-row's: a quality label and mirror links
//     /<slug>/download/<key>/<quality>/<id>/. Batch packs (.rar) live in a
//     separate block and are ignored.
//   - each such link has a player page at the same path with /streaming/: its
//     main#player feeds a plain <video>, so its data-src is the media file
//     (BerkasDrive serves it from stream-stor.berkasdrive.com or
//     stream.moldocloud.com, plain 206 video/mp4), except for the HiAnime player (hianime-play.halahgan
//     .com), a JS app. For HiAnime the download link answers 302 to the public
//     download page on hianime-dl.halahgan.com, whose "Download video" and
//     "Download subtitle (Indonesia)" buttons are signed /file/ links (valid
//     for 6 hours): a raw MP4 plus a separate Indonesian WebVTT subtitle.
//   - other mirrors ("SR Utama", the "Alternative" list) are file hosts behind
//     link pages and are skipped.
//
// Episode URLs are stored as "/<slug>/#episode_<key>".

const mangayomiSources = [{
  "name": "Nimegami",
  "lang": "id",
  "baseUrl": "https://nimegami.id",
  "apiUrl": "",
  "iconUrl": "icons/nimegami.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/nimegami.js",
  "hasCloudflare": false,
  "notes": "Katalog besar (sekitar 4.500 judul, termasuk anime lama). Video berupa file MP4 langsung: HiAnime (720p/1080p, subtitle Indonesia terpisah yang otomatis dipasang) dan BerkasDrive (360p-720p, untuk judul lama). Bisa diunduh lewat tombol unduh Mangayomi; subtitle HiAnime tidak ikut terunduh. Katalog bisa disaring menurut urutan, status, format, tahun, dan genre."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's own genre checkboxes, without its near-duplicates ("Action
// anime", "Slice Of Life") and its adult-only entries.
const NIMEGAMI_GENRES = [
  "Action", "Action & Adventure", "Adult Cast", "Adventure", "Animation", "Anthropomorphic", "Avant Garde",
  "Award Winning", "Boys Love", "Business", "CGDCT", "Cars", "Childcare", "Combat Sports", "Comedy", "Crime",
  "Crossdressing", "Delinquents", "Dementia", "Demons", "Detective", "Drama", "Ecchi", "Educational", "Family",
  "Fantasy", "Game", "Girls Love", "Gore", "Gourmet", "Harem", "High Stakes Game", "Historical", "Horror",
  "Idols Female", "Idols Male", "Investigation", "Isekai", "Iyashikei", "Josei", "Kids", "Love Polygon", "Magic",
  "Mahou Shoujo", "Martial Arts", "Mecha", "Medical", "Military", "Music", "Mystery", "Mythology",
  "Organized Crime", "Otaku Culture", "Parody", "Performing Arts", "Police", "Psychological", "Racing",
  "Reincarnation", "Reverse Harem", "Romance", "Samurai", "School", "School life", "Sci-Fi", "Sci-Fi & Fantasy",
  "Seinen", "Shoujo", "Shoujo Ai", "Shounen", "Shounen Ai", "Slice of Life", "Space", "Sports", "Strategy Game",
  "Super Power", "Supernatural", "Survival", "Suspense", "Team Sports", "Teen", "Thriller", "Time Travel",
  "Tokusatsu", "Urban Fantasy", "Vampire", "Video Game", "Villainess", "Visual Arts", "Work Life", "Workplace",
];
const NIMEGAMI_SERVERS = ["HiAnime", "BerkasDrive"];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://nimegami.id");
  }

  get supportsLatest() {
    return true;
  }

  // ------------------------------------------------------------- listings

  async getPopular(page) {
    return this.catalogue([["sort", "popular"]], page);
  }

  async getLatestUpdates(page) {
    return this.catalogue([["sort", "updated"]], page);
  }

  async search(query, page, filters) {
    const params = nimegamiSelected(filters);
    const text = cleanText(query);
    if (text) params.unshift(["q", text]);
    return this.catalogue(params, page);
  }

  /** /anime/ with the given [key, value] pairs, one page. */
  async catalogue(params, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const query = params
      .filter(function (pair) { return pair[1]; })
      .map(function (pair) { return pair[0] + "=" + encodeQuery(pair[1]); });
    if (n > 1) query.push("page=" + n);
    const doc = await this.fetchDoc(this.resolve("/anime/" + (query.length ? "?" + query.join("&") : "")));
    if (!doc) return this.emptyPage();
    const list = this.cardsOf(doc);
    const next = (doc.select("a[href*='page=" + (n + 1) + "']") || []).length > 0;
    return { list: list, hasNextPage: next && list.length > 0 };
  }

  /** article.anime-card entries, once each. */
  cardsOf(doc) {
    const seen = {};
    const out = [];
    (doc.select("article.anime-card") || []).forEach(function (card) {
      const link = card.selectFirst("a.card-title") || card.selectFirst("a.poster-link");
      const href = safeString(link && link.attr("href"));
      if (!/^\/[^/?#]+\/$/.test(href) || seen[href]) return;
      const img = card.selectFirst("img");
      const name = cleanText(card.selectFirst("a.card-title") ? card.selectFirst("a.card-title").text : "") ||
        (img ? cleanText(img.attr("alt")) : "");
      if (!name) return;
      seen[href] = true;
      out.push(this.item(name, this.imageOf(img), href));
    }, this);
    return out;
  }

  /** Next's optimiser URL (/_next/image/?url=%2Fassets%2F...) -> the file itself. */
  imageOf(img) {
    if (!img) return "";
    const src = decodeEntities(safeString(img.attr("src") || img.attr("data-src")));
    const wrapped = /[?&]url=([^&]+)/.exec(src);
    let file = src;
    if (wrapped) {
      try {
        file = decodeURIComponent(wrapped[1]);
      } catch (_) {
        file = wrapped[1];
      }
    }
    return file ? this.resolve(file) : "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const pageUrl = this.resolve(safeString(url).replace(/#.*$/, ""));
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const doc = await this.fetchDoc(pageUrl);
    if (!doc) {
      console.log("nimegami: halaman seri gagal dimuat: " + pageUrl);
      return empty;
    }
    const facts = {};
    (doc.select("dt") || []).forEach(function (dt) {
      const dd = dt.nextElementSibling;
      const key = cleanText(dt.text);
      const value = cleanText(dd ? dd.text : "");
      if (key && value && !/^belum tersedia$/i.test(value)) facts[key] = value;
    });
    const h1 = doc.selectFirst("h1");
    const name = facts.Judul || cleanTitle(cleanText(h1 ? h1.text : "")
      .replace(/^Nonton\s+/i, "")
      .replace(/\s+(?:Episode\s+[\d.]+\s+)?Subtitle Indonesia.*$/i, ""));
    if (!name) return empty;

    const genres = [];
    (doc.select(".post-genres a") || []).forEach(function (a) {
      const g = cleanText(a.text);
      if (g && genres.indexOf(g) === -1) genres.push(g);
    });
    const og = doc.selectFirst("meta[property='og:image']");
    const synopsisNode = doc.selectFirst(".synopsis-block .rich-content");
    const synopsis = cleanText(synopsisNode ? synopsisNode.text : "");
    const info = [["Judul asli", "Judul asli"], ["Tipe", "Tipe"], ["Musim", "Musim"], ["Mulai tayang", "Tayang"],
      ["Episode", "Episode"], ["Durasi", "Durasi"]]
      .filter(function (pair) { return facts[pair[0]]; })
      .map(function (pair) { return pair[1] + ": " + facts[pair[0]]; });

    const detail = {
      name: name,
      imageUrl: og ? safeString(og.attr("content")) : "",
      link: this.relativize(pageUrl),
      description: [synopsis, info.join(" · ")].filter(Boolean).join("\n\n"),
      author: facts.Studio || "",
      artist: "",
      genre: genres,
      episodes: nimegamiEpisodes(doc, this.relativize(pageUrl)),
    };
    const status = safeString(facts.Status).toLowerCase();
    if (/ongoing|tayang|releasing/.test(status) && !/segera/.test(status)) detail.status = 0;
    else if (/tamat|finished|completed/.test(status)) detail.status = 1;
    if (!detail.episodes.length) console.log("nimegami: daftar episode kosong: " + pageUrl);
    return detail;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const key = (/#episode_([A-Za-z0-9_.-]+)/.exec(safeString(url)) || [])[1] || "";
    const pageUrl = this.resolve(safeString(url).replace(/#.*$/, ""));
    const doc = await this.fetchDoc(pageUrl);
    if (!doc) throw new Error("Nimegami: halaman anime gagal dimuat.");
    const section = (key && doc.selectFirst("#download_episode_" + key)) ||
      doc.selectFirst("div.download-per-episode");
    if (!section || !section.text) throw new Error("Nimegami: episode ini tidak ditemukan di halaman anime.");

    const links = nimegamiLinks(section);
    if (!links.length) throw new Error("Nimegami: episode ini belum punya video yang bisa diputar.");

    const self = this;
    const found = await this.mapLimit(links, 4, function (link) {
      return self.resolveLink(link, pageUrl).catch(function (e) {
        console.log("nimegami: " + link.mirror + " " + link.quality + " gagal: " + e);
        return [];
      });
    });
    const videos = [];
    found.forEach(function (list) { (list || []).forEach(function (v) { videos.push(v); }); });
    if (!videos.length) {
      const own = [];
      const hosts = [];
      links.forEach(function (link) {
        const name = nimegamiServer(link.mirror);
        const list = NIMEGAMI_SERVERS.indexOf(name) !== -1 ? own : hosts;
        if (name && list.indexOf(name) === -1) list.push(name);
      });
      if (own.length) throw new Error("Nimegami: server " + own.join("/") + " gagal dimuat, coba lagi nanti.");
      throw new Error("Nimegami: episode ini hanya tersedia lewat situs unduhan" +
        (hosts.length ? " (" + hosts.join(", ") + ")" : "") + " yang tidak bisa diputar langsung.");
    }
    return sortVideos(videos, this.preferredQualities(), this.preferredServers());
  }

  /** One mirror link ({mirror, quality, href}) -> videos. */
  async resolveLink(link, pageUrl) {
    if (/hianime/i.test(link.mirror)) return this.hianimeVideos(link);
    const player = await this.fetchDoc(this.resolve(link.href.replace("/download/", "/streaming/")));
    const main = player && player.selectFirst("main#player");
    const src = decodeEntities(safeString(main && main.attr("data-src")));
    if (!/^https?:\/\//i.test(src)) return [];
    if (/hianime-play\./i.test(src)) return this.hianimeVideos(link);
    const server = nimegamiServer(link.mirror) || hostOf(src);
    if (!isSupportedHost(src)) {
      // The page's own <video> player: data-src is the media file itself
      // (stream-stor.berkasdrive.com, stream.moldocloud.com, ...).
      return [{
        url: src,
        originalUrl: src,
        quality: qualityLabel(link.quality, server, ""),
        server: server,
        headers: this.headersFor(this.getBaseUrl() + "/"),
      }];
    }
    const got = await extractByHost(this, src, pageUrl, link.quality, "");
    return got.videos.map(function (video) {
      video.server = server;
      return video;
    });
  }

  /**
   * HiAnime: the site's download link redirects to HiAnime's public download
   * page, whose buttons are signed links to the MP4 and its Indonesian
   * subtitle. The redirect is read rather than followed (the Dart client is
   * the one that honours followRedirects:false), so the page's relative links
   * resolve against its real address.
   */
  async hianimeVideos(link) {
    let target = "";
    try {
      const client = new Client({ useDartHttpClient: true, followRedirects: false });
      const res = await client.get(this.resolve(link.href), this.headersFor(this.getBaseUrl() + "/"));
      const loc = safeString(res && res.headers && (res.headers.location || res.headers.Location));
      if (res && res.statusCode >= 300 && res.statusCode < 400 && loc) target = resolveUrl(this.resolve(link.href), loc);
    } catch (e) {
      console.log("nimegami: redirect HiAnime gagal dibaca: " + e);
    }
    if (!/^https?:\/\//i.test(target)) return [];
    const page = await this.fetchDoc(target, this.headersFor(this.getBaseUrl() + "/"));
    if (!page) return [];
    const video = page.selectFirst("a#download-file") || page.selectFirst("a.download-button[data-file-download]");
    const origin = originOf(target);
    const file = video ? resolveUrl(origin, decodeEntities(safeString(video.attr("href")))) : "";
    if (!/^https?:\/\//i.test(file)) return [];
    const subtitles = [];
    (page.selectFirst(".download-actions") ? page.select(".download-actions a.subtitle-button") : []).forEach(function (a) {
      const href = resolveUrl(origin, decodeEntities(safeString(a.attr("href"))));
      const lang = (/\(([^)]+)\)/.exec(cleanText(a.text)) || [])[1] || "Indonesia";
      if (/^https?:\/\//i.test(href)) subtitles.push({ file: href, label: lang });
    });
    return [{
      url: file,
      originalUrl: file,
      quality: qualityLabel(link.quality, "HiAnime", subtitles.length ? "Sub ID terpisah" : ""),
      server: "HiAnime",
      headers: { "User-Agent": this.userAgent() },
      subtitles: subtitles,
    }];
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
    const years = [["Semua", ""]];
    for (let y = new Date().getFullYear(); y >= 1963; y--) years.push([String(y), String(y)]);
    return [
      { type_name: "HeaderFilter", name: "Filter juga berlaku bersama kata kunci pencarian." },
      select("sort", "Urutkan", [["Terakhir diperbarui", "updated"], ["Terpopuler", "popular"],
        ["Rilis terbaru", "newest"], ["Rating tertinggi", "rating"], ["Judul A-Z", "title"]]),
      select("status", "Status", [["Semua", ""], ["Sedang tayang", "RELEASING"], ["Tamat", "FINISHED"],
        ["Segera tayang", "NOT_YET_RELEASED"]]),
      select("format", "Format", [["Semua", ""], ["TV", "TV"], ["Movie", "MOVIE"], ["ONA", "ONA"], ["OVA", "OVA"],
        ["Special", "SPECIAL"], ["TV Short", "TV_SHORT"], ["Music", "MUSIC"]]),
      select("year", "Tahun", years),
      {
        type_name: "GroupFilter",
        type: "genre",
        name: "Genre",
        state: NIMEGAMI_GENRES.map(function (genre) {
          return { type_name: "CheckBox", type: "genre", name: genre, value: genre, state: false };
        }),
      },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(NIMEGAMI_SERVERS);
  }
}

/** "Berkasdrive [KC]" -> "BerkasDrive", "Hianime" -> "HiAnime", others as written. */
function nimegamiServer(mirror) {
  const name = cleanText(mirror);
  if (/berkas/i.test(name)) return "BerkasDrive";
  if (/hianime/i.test(name)) return "HiAnime";
  return name;
}

/** Filters -> [key, value] pairs for /anime/ (genre may repeat). */
function nimegamiSelected(filters) {
  const out = [];
  let sort = "updated";
  (filters || []).forEach(function (filter) {
    if (!filter) return;
    if (filter.type_name === "GroupFilter") {
      (filter.state || []).forEach(function (box) {
        if (box && box.state && box.value) out.push([filter.type || "genre", safeString(box.value)]);
      });
      return;
    }
    if (!filter.values || !filter.type) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    const value = option ? safeString(option.value) : "";
    if (filter.type === "sort") sort = value || sort;
    else if (value) out.push([filter.type, value]);
  });
  out.unshift(["sort", sort]);
  return out;
}

/** div#download_episode_<key> blocks -> episodes, newest first. */
function nimegamiEpisodes(doc, seriesPath) {
  const out = [];
  (doc.select("div.download-per-episode") || []).forEach(function (block) {
    const key = safeString(block.attr("id")).replace(/^download_episode_/, "");
    if (!key || !nimegamiLinks(block).length) return;
    const heading = block.selectFirst("h3");
    out.push({
      name: cleanText(heading ? heading.text : "") || "Episode " + key.replace(/_/g, " "),
      url: seriesPath + "#episode_" + key,
      dateUpload: "",
      scanlator: "",
    });
  });
  return out.reverse();
}

/**
 * Playable mirror links of one episode block: {mirror, quality, href}, for
 * links shaped /<slug>/download/<key>/<quality>/<id>/ (the ones with a player
 * page). Batch packs and the "Alternative" lists are left out.
 */
function nimegamiLinks(block) {
  const out = [];
  (block.select(".download-row") || []).forEach(function (row) {
    const label = row.selectFirst(".quality-label strong");
    const quality = resolutionOf(cleanText(label ? label.text : ""));
    (row.select(".download-mirrors a") || []).forEach(function (a) {
      const href = safeString(a.attr("href"));
      if (/download-alternative/.test(safeString(a.attr("class")))) return;
      if (!/^\/[^/]+\/download\/(?!batch\/|alt\/)[^/]+\/\d+p\/[^/]+\/$/i.test(href)) return;
      if (/\.(rar|zip|7z)$/i.test(safeString(a.attr("title")))) return;
      out.push({ mirror: cleanText(a.text), quality: quality, href: href });
    });
  });
  return out;
}
