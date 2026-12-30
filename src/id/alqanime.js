// Alqanime (https://alqanime.net) — an anime download site: no player, every
// episode is a table of download links per resolution.
//
// WordPress, theme "animebatch" (Themesia layout):
//   - catalogue /advanced-search/page/N/?order=&status=&type[]=&genre[]=,
//     search /page/N/?s=; cards are div.listupd article.bs div.bsx > a.
//   - a series page holds every download block (div.soraddl): an <h3> title
//     ("Episode 12 [END]", "Movie", "Batch", "Per Episode") and a table whose
//     rows are a resolution (div.res) and its host links (div.slink a).
//   - an episode is the series path plus "#dl=<block title>" (plus "~N" when
//     the same title repeats), so its links are read back from that block.
//
// Hosts (28 Dec 2026): AceFile, ReShare, GoFile, PixelDrain, MediaFire, TeraBox
// and a few others. Played: AceFile, whose public resource_check answers the
// Google Drive id of the file, and PixelDrain, whose API serves the file.
// Both are checked before they are offered, so a deleted file is not listed.
// Not used: ReShare (Cloudflare Turnstile before the download), GoFile (its
// content API needs the website's own rotating token), MediaFire (the link is
// built by a script), TeraBox (login), AlqaStream (encrypted player), and
// Batch/"Per Episode" blocks, which point at archives or folders.

const mangayomiSources = [{
  "name": "Alqanime",
  "lang": "id",
  "baseUrl": "https://alqanime.net",
  "apiUrl": "",
  "iconUrl": "icons/alqanime.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.1",
  "pkgPath": "anime/src/id/alqanime.js",
  "hasCloudflare": true,
  "notes": "Situs unduhan anime sub Indo. v0.1.1: episode yang tautannya hanya lewat ouo.io (sering di judul dewasa) kini tetap tampil dengan tanda \"(ouo.io)\", jadi daftar episode tidak lagi kosong atau melompat; saat dibuka, aplikasi menjelaskan bahwa episode itu harus diunduh manual lewat WebView. Label kualitas \"1080\" diperbaiki jadi 1080p. Video MP4 sampai 1080p dari AceFile (berkas Google Drive) dan PixelDrain; keduanya bisa diunduh. ReShare dan GoFile tidak dipakai (ReShare memakai captcha, GoFile butuh token khusus situsnya). Episode lama sering hanya tersedia sebagai batch atau folder, atau berkasnya sudah dihapus, jadi tidak bisa diputar."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's genres, minus its adult ones ("Hentong", "Erotica").
const ALQANIME_GENRES = [
  ["Action", "action"], ["Adult Cast", "adult-cast"], ["Adventure", "adventure"],
  ["Anthropomorphic", "anthropomorphic"], ["Avant Garde", "avant-garde"],
  ["Award Winning", "award-winning"], ["Boys Love", "boys-love"], ["Cars", "cars"],
  ["CGDCT", "cgdct"], ["Childcare", "childcare"], ["Combat Sports", "combat-sports"],
  ["Comedy", "comedy"], ["Crossdressing", "crossdressing"], ["Delinquents", "delinquents"],
  ["Dementia", "dementia"], ["Demons", "demons"], ["Detective", "detective"],
  ["Donghua", "donghua"], ["Drama", "drama"], ["Ecchi", "ecchi"],
  ["Educational", "educational"], ["Fantasy", "fantasy"], ["Gag Humor", "gag-humor"],
  ["Girls Love", "girls-love"], ["Gore", "gore"], ["Gourmet", "gourmet"], ["Harem", "harem"],
  ["High Stakes Game", "high-stakes-game"], ["Historical", "historical"], ["Horror", "horror"],
  ["Idols (Female)", "idols-female"], ["Idols (Male)", "idols-male"], ["Isekai", "isekai"],
  ["Iyashikei", "iyashikei"], ["Josei", "josei"], ["Kids", "kids"],
  ["Love Polygon", "love-polygon"], ["Love Status Quo", "love-status-quo"], ["Magic", "magic"],
  ["Magical Sex Shift", "magical-sex-shift"], ["Mahou Shoujo", "mahou-shoujo"],
  ["Martial Arts", "martial-arts"], ["Mecha", "mecha"], ["Medical", "medical"],
  ["Military", "military"], ["Music", "music"], ["Mystery", "mystery"],
  ["Mythology", "mythology"], ["Organized Crime", "organized-crime"],
  ["Otaku Culture", "otaku-culture"], ["Parody", "parody"],
  ["Performing Arts", "performing-arts"], ["Pets", "pets"], ["Police", "police"],
  ["Psychological", "psychological"], ["Racing", "racing"], ["Reincarnation", "reincarnation"],
  ["Reverse Harem", "reverse-harem"], ["Romance", "romance"], ["Samurai", "samurai"],
  ["School", "school"], ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"],
  ["Shounen", "shounen"], ["Showbiz", "showbiz"], ["Slice of Life", "slice-of-life"],
  ["Space", "space"], ["Sports", "sports"], ["Strategy Game", "strategy-game"],
  ["Super Power", "super-power"], ["Supernatural", "supernatural"], ["Survival", "survival"],
  ["Suspense", "suspense"], ["Team Sports", "team-sports"], ["Thriller", "thriller"],
  ["Time Travel", "time-travel"], ["Urban Fantasy", "urban-fantasy"], ["Vampire", "vampire"],
  ["Video Game", "video-game"], ["Villainess", "villainess"], ["Visual Arts", "visual-arts"],
  ["Workplace", "workplace"],
];
const ALQANIME_ORDERS = [["Baru diperbarui", "update"], ["Terpopuler", "popular"],
  ["Baru ditambahkan", "added"], ["Rating", "rating"], ["Judul A-Z", "title"], ["Judul Z-A", "titlereverse"]];
const ALQANIME_STATUS = [["Semua", ""], ["Ongoing", "ongoing"], ["Completed", "completed"], ["Upcoming", "upcoming"]];
const ALQANIME_TYPES = [["Semua", ""], ["TV", "tv"], ["Movie", "movie"], ["OVA", "ova"], ["ONA", "ona"],
  ["Special", "special"], ["BD", "bd"], ["Donghua", "donghua"], ["Live Action", "live-action"]];
// AceFile first: its Google Drive file came at ~3 MB/s, PixelDrain at ~1 MB/s.
const ALQANIME_SERVERS = ["AceFile", "PixelDrain"];

/** Blocks that are not one episode: archives, folders and link pages. */
const ALQANIME_NOT_EPISODE = /batch|per\s*episode|sebelumnya|digabung|tanpa\s*timpahan/i;

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://alqanime.net");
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
      console.log("alqanime: gagal memuat " + url + " (HTTP " + (res && res.statusCode) + ")");
      return "";
    }
    return String(res.body);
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
    return this.catalogue(alqanimeSelected(filters), page);
  }

  async catalogue(params, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const query = [];
    if (params.status) query.push("status=" + encodeQuery(params.status));
    if (params.type) query.push("type%5B%5D=" + encodeQuery(params.type));
    if (params.genre) query.push("genre%5B%5D=" + encodeQuery(params.genre));
    query.push("order=" + encodeQuery(params.order || "update"));
    return this.listing("/advanced-search/" + (n > 1 ? "page/" + n + "/" : "") + "?" + query.join("&"));
  }

  async listing(path) {
    const html = await this.pageHtml(this.resolve(path));
    if (!html) return this.emptyPage();
    const doc = new Document(html);
    const cards = doc.select("div.listupd article.bs div.bsx > a[href]") || [];
    const list = [];
    const seen = {};
    for (let i = 0; i < cards.length; i++) {
      const href = cards[i].attr("href") || cards[i].getHref;
      if (!href || seen[href]) continue;
      seen[href] = true;
      const title = cards[i].selectFirst("span.ntitle");
      const img = cards[i].selectFirst("img");
      const name = cleanText(decodeEntities((title && title.text) || "")) ||
        alqanimeTitle(cards[i].attr("title"));
      list.push(this.item(name, alqanimePoster(this.absolute(img.attr("data-src") || img.attr("src"))),
        this.relativize(this.resolve(href))));
    }
    const next = doc.selectFirst("a.next.page-numbers[href]") || doc.selectFirst("div.hpage a.r[href]");
    return { list: list, hasNextPage: !!(next && next.attr("href")) };
  }

  absolute(src) {
    return src ? this.resolve(decodeEntities(src)) : "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const seriesUrl = this.resolve(safeString(url).split("#")[0]);
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const html = await this.pageHtml(seriesUrl);
    if (!html) return empty;
    const doc = new Document(html);

    const name = alqanimeTitle(doc.selectFirst("h1.entry-title").text);
    if (!name) {
      console.log("alqanime: detail tidak ditemukan: " + seriesUrl);
      return empty;
    }
    const info = {};
    (doc.select("div.spe span") || []).forEach(function (row) {
      const match = /^([^:]+):\s*([\s\S]*)$/.exec(cleanText(row.text));
      if (match) info[match[1].trim().toLowerCase()] = match[2].trim();
    });
    const genres = [];
    (doc.select("div.genxed a") || []).forEach(function (a) {
      const g = cleanText(a.text);
      if (g && genres.indexOf(g) === -1) genres.push(g);
    });
    let description = cleanText(decodeEntities(doc.selectFirst("div.entry-content[itemprop=description]").text));
    const alter = cleanText(decodeEntities(doc.selectFirst("span.alter").text));
    if (alter) description = (description ? description + "\n\n" : "") + "Judul lain: " + alter;

    const path = this.relativize(seriesUrl);
    const detail = {
      name: name,
      imageUrl: alqanimePoster(this.absolute(doc.selectFirst("div.thumb img").attr("src"))),
      link: path,
      description: description,
      author: info.studio || "",
      artist: "",
      genre: genres,
      // Episodes whose only links are ouo.io (an ad-link gate, common on the
      // site's adult titles) stay listed and marked, so a series does not look
      // empty or skip numbers; opening one explains why it cannot play.
      episodes: alqanimeBlocks(html)
        .filter(function (block) { return block.episode && block.rows.some(function (row) { return row.links.length > 0; }); })
        .map(function (block) {
          const playable = block.rows.some(alqanimePlayableRow);
          const gated = !playable && alqanimeOnlyGated(block);
          return {
            name: block.title + (playable ? "" : gated ? " (ouo.io)" : " (tidak bisa diputar)"),
            url: path + "#dl=" + encodeQuery(block.key),
            dateUpload: "",
            scanlator: "",
          };
        }),
    };
    if (/ongoing/i.test(info.status)) detail.status = 0;
    else if (/completed/i.test(info.status)) detail.status = 1;
    else if (/upcoming/i.test(info.status)) detail.status = 4;
    return detail;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const raw = safeString(url);
    const marker = raw.indexOf("#dl=");
    if (marker === -1) throw new Error("Alqanime: alamat episode tidak dikenali (" + raw + ").");
    let key = raw.slice(marker + 4);
    try { key = decodeURIComponent(key); } catch (e) { /* keep as is */ }
    const html = await this.pageHtml(this.resolve(raw.slice(0, marker)));
    if (!html) throw new Error("Alqanime: halaman anime tidak terbaca.");
    const block = alqanimeBlocks(html).filter(function (b) { return b.key === key; })[0];
    if (!block) throw new Error("Alqanime: episode \"" + key + "\" tidak ada lagi di halaman situs.");

    const candidates = [];
    block.rows.forEach(function (row) {
      row.links.forEach(function (link) {
        const host = alqanimeHost(link.url);
        if (host) candidates.push({ quality: row.quality, url: link.url, server: host });
      });
    });
    if (!candidates.length && alqanimeOnlyGated(block)) {
      throw new Error("Alqanime: episode ini hanya tersedia lewat tautan iklan ouo.io, yang tidak bisa dibuka " +
        "oleh ekstensi. Buka lewat tombol WebView untuk mengunduhnya manual dari situs.");
    }
    if (!candidates.length) {
      const names = [];
      block.rows.forEach(function (row) {
        row.links.forEach(function (link) { if (names.indexOf(link.name) === -1) names.push(link.name); });
      });
      throw new Error("Alqanime: episode ini tidak punya tautan AceFile atau PixelDrain" +
        (names.length ? " (hanya " + names.join(", ") + ")" : "") + ".");
    }

    const self = this;
    const found = await this.mapLimit(candidates, 8, function (c) {
      return c.server === "AceFile" ? self.acefileVideo(c) : self.pixeldrainVideo(c);
    });
    const videos = found.filter(function (v) { return !!v; });
    if (!videos.length) {
      throw new Error("Alqanime: berkas episode ini sudah dihapus dari AceFile dan PixelDrain.");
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
      console.log("alqanime: resource_check AceFile gagal: " + e);
    }
    if (!/^[A-Za-z0-9_-]{10,}$/.test(driveId)) return null;
    const ext = /-mkv$/i.test(c.url) ? "mkv" : "mp4";
    // The ";.mp4" path parameter is ignored by Google but ends the path in a
    // video extension, which is what Mangayomi's download picker looks for.
    const url = "https://drive.usercontent.google.com/download;." + ext + "?id=" + driveId +
      "&export=download&confirm=t";
    const headers = { "User-Agent": this.userAgent() };
    if (!(await this.answersRange(url, headers))) {
      console.log("alqanime: berkas Drive AceFile " + c.quality + " tidak bisa diakses");
      return null;
    }
    return { url: url, originalUrl: url, quality: qualityLabel(c.quality, "AceFile", ""), server: "AceFile", headers: headers };
  }

  /** PixelDrain's info endpoint says whether the file still exists. */
  async pixeldrainVideo(c) {
    const id = (/pixeldrain\.(?:com|net)\/(?:u|api\/file)\/([A-Za-z0-9]+)/.exec(c.url) || [])[1];
    if (!id) return null;
    try {
      const res = await this.client.get("https://pixeldrain.com/api/file/" + id + "/info", { "User-Agent": this.userAgent() });
      if (!res || res.statusCode !== 200) {
        console.log("alqanime: PixelDrain " + c.quality + " sudah dihapus (HTTP " + (res && res.statusCode) + ")");
        return null;
      }
    } catch (e) {
      console.log("alqanime: PixelDrain gagal: " + e);
      return null;
    }
    const url = "https://pixeldrain.com/api/file/" + id;
    return {
      url: url,
      // The API path has no extension; the hint lets the app download it.
      originalUrl: url + "/alqanime-" + (resolutionOf(c.quality) || "video") + ".mp4",
      quality: qualityLabel(c.quality, "PixelDrain", ""),
      server: "PixelDrain",
      headers: { "User-Agent": this.userAgent() },
    };
  }

  async answersRange(url, headers) {
    try {
      const res = await this.client.get(url, Object.assign({ Range: "bytes=0-1" }, headers));
      return !!res && res.statusCode === 206;
    } catch (e) {
      console.log("alqanime: cek berkas gagal: " + e);
      return false;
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
      select("order", "Urutkan", ALQANIME_ORDERS),
      select("status", "Status", ALQANIME_STATUS),
      select("type", "Tipe", ALQANIME_TYPES),
      select("genre", "Genre", [["Semua", ""]].concat(ALQANIME_GENRES)),
      { type_name: "HeaderFilter", type: "note", name: "Filter diabaikan saat mencari dengan kata kunci." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(ALQANIME_SERVERS);
  }
}

function alqanimeSelected(filters) {
  const out = { order: "update", status: "", type: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type || !(filter.type in out)) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  if (!out.order) out.order = "update";
  return out;
}

/** "X Episode (12) Sub Indo", "X Sub Indo Batch (Episode 01 – 12)" -> "X". */
function alqanimeTitle(value) {
  let t = cleanText(decodeEntities(value));
  t = t.replace(/\s+(Episode\s*\([^)]*\)\s*)?Sub\s*Indo\b.*$/i, "");
  return cleanTitle(t);
}

/** Cards and the detail page use the 200x300 thumbnail; the app wants the poster. */
function alqanimePoster(src) {
  return safeString(src).replace(/-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp))$/i, "$1");
}

/** The playable host of a link, or "". */
function alqanimeHost(url) {
  if (/^https?:\/\/(www\.)?acefile\.co\/f\/\d+/i.test(url)) return "AceFile";
  if (/^https?:\/\/(www\.)?pixeldrain\.(com|net)\/(u|api\/file)\/[A-Za-z0-9]+/i.test(url)) return "PixelDrain";
  return "";
}

/**
 * True when the block's file links go through ouo.io (or ouo.press). A
 * "Klik Disini" link to another site's post may sit beside them (Love wa Gal
 * ep 02, Dec 2026); it is not a file, so it does not count.
 */
function alqanimeOnlyGated(block) {
  return block.rows.some(function (row) {
    return row.links.some(function (link) { return /^https?:\/\/(www\.)?ouo\.(io|press)\//i.test(link.url); });
  });
}

function alqanimePlayableRow(row) {
  return row.links.some(function (link) { return !!alqanimeHost(link.url); });
}

/**
 * Every download block of a series page, in page order (newest first):
 * { title, key, episode, rows: [{ quality, links: [{ name, url }] }] }.
 * `key` is the title, with "~N" for its Nth repeat, so it stays stable when
 * new episodes are added above it.
 */
function alqanimeBlocks(html) {
  const parts = String(html || "").split(/<div class="soraddl\b/).slice(1);
  const counts = {};
  return parts.map(function (part) {
    const end = part.indexOf("</table>");
    const body = end === -1 ? part.slice(0, 20000) : part.slice(0, end);
    const title = cleanText(decodeEntities(stripTags((/<h3[^>]*>([\s\S]*?)<\/h3>/.exec(body) || [])[1] || ""))) || "Episode";
    counts[title] = (counts[title] || 0) + 1;
    const key = counts[title] > 1 ? title + "~" + counts[title] : title;
    const rows = body.split(/<div class="res">/).slice(1).map(function (row) {
      const label = cleanText(decodeEntities(stripTags(row.split("</div>")[0])));
      const links = [];
      const re = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
      let m;
      while ((m = re.exec(row)) !== null) {
        links.push({ url: decodeEntities(m[1]), name: cleanText(stripTags(m[2])) });
      }
      // "360p - 1080p" rows link to a page of older episodes, not a file.
      // Some rows read just "1080" (Sister Breeder ep 06).
      const plain = /^(\d{3,4})$/.exec(label);
      return { quality: /\d+p\s*-\s*\d+p/i.test(label) ? "" : (resolutionOf(label) || (plain ? plain[1] + "p" : label)), links: links };
    }).filter(function (row) { return !!row.quality; });
    return { title: title, key: key, episode: !ALQANIME_NOT_EPISODE.test(title), rows: rows };
  });
}
