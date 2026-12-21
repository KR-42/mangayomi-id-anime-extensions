// ---------------------------------------------------------------------------
// Otaku Desu (otakudesu.show, dulu otakudesu.blog)
//
// WordPress + Animestream. No Cloudflare challenge (verified 2026-11-09): only
// a right-click blocker in the browser, irrelevant to HTTP scraping.
//
// Two routes are unusual:
//   * There is no popularity route at all (/popular/ 302s off-site, the
//     ordering parameters answer 403). "Popular" is therefore the completed
//     list — the newest finished series — exactly like the reference extension.
//   * Streams are not in the episode HTML. Mirror buttons carry a base64
//     payload that must be exchanged at admin-ajax.php for an iframe, and the
//     admin-ajax endpoints require a nonce fetched separately first.
//
// Episode ordering on detail pages is newest-first; it is reversed here so the
// app's "next episode" always goes forward.
// ---------------------------------------------------------------------------

const mangayomiSources = [{
  "name": "Otaku Desu",
  "lang": "id",
  "baseUrl": "https://otakudesu.show",
  "apiUrl": "",
  "iconUrl": "icons/otakudesu.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.3.10",
  "pkgPath": "anime/src/id/otakudesu.js",
  "hasCloudflare": false,
  "notes": "Domain bisa berpindah; atur di Pengaturan sumber. Tidak ada rute popularitas, jadi tab Popular memakai daftar anime tamat. v0.3.4: episode bisa diunduh (tombol unduh Mangayomi). Mangayomi mengunduh file .mp4 (server odstream/odcdn) teratas sesuai Kualitas yang diutamakan: umumnya 720p, 480p bila episode punya file 480p asli. Bila tak ada .mp4, dipakai server vidhide (HLS) yang kini juga bisa diunduh. Server odcdn yang dilabeli 480p oleh situs sebenarnya file 720p, jadi labelnya diperbaiki. v0.3.5: Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p). v0.3.6: server Filedon kini ikut diputar, dan file Pixeldrain 720p/1080p dari daftar unduhan dipakai sebagai server tambahan (banyak anime lama yang dulu hanya 360p kini 720p, sebagian 1080p). v0.3.7: Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026). v0.3.8: Daftar episode kini juga muncul di AnymeX (tanggal episode diurai sendiri, tidak lagi lewat fungsi yang hanya ada di Mangayomi). v0.3.9: domain pindah ke otakudesu.show. Di domain lama server streaming (vidhide, odstream, dan lainnya) gagal dimuat sehingga hanya tersisa Pixeldrain dan satu server 360p; kini semuanya kembali. File Pixeldrain dari daftar unduhan kini dipakai untuk semua kualitas (360p sampai 1080p), tidak hanya 720p ke atas. Jika kolom Domain situs di Pengaturan sumber berisi otakudesu.blog, kosongkan. v0.3.10: Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// admin-ajax.php actions, read from the episode page's inline script with these
// as fallback. The hashes are stable for months but the site does rotate them.
const OTAKU_NONCE_ACTION = "aa1208d27f29ca340c92c66d1926f13f";
const OTAKU_MIRROR_ACTION = "2a3505c93b0035d3f455df82bf976b84";

// Genre index from /genre-list/ (36 entries, static). Kept inline because
// getFilterList() is synchronous — it runs while the filter sheet opens.
const OTAKU_GENRES = [
  ["Action", "action"], ["Adventure", "adventure"], ["Comedy", "comedy"],
  ["Demons", "demons"], ["Drama", "drama"], ["Ecchi", "ecchi"],
  ["Fantasy", "fantasy"], ["Game", "game"], ["Harem", "harem"],
  ["Historical", "historical"], ["Horror", "horror"], ["Josei", "josei"],
  ["Magic", "magic"], ["Martial Arts", "martial-arts"], ["Mecha", "mecha"],
  ["Military", "military"], ["Music", "music"], ["Mystery", "mystery"],
  ["Parody", "parody"], ["Police", "police"], ["Psychological", "psychological"],
  ["Romance", "romance"], ["Samurai", "samurai"], ["School", "school"],
  ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"],
  ["Shoujo Ai", "shoujo-ai"], ["Shounen", "shounen"], ["Slice of Life", "slice-of-life"],
  ["Space", "space"], ["Sports", "sports"], ["Super Power", "super-power"],
  ["Supernatural", "supernatural"], ["Thriller", "thriller"], ["Vampire", "vampire"],
];

/** "https://pixeldrain.com/u/AbC?embed" (or /api/file/AbC) -> "AbC"; "" otherwise. */
function otakuPixeldrainId(url) {
  const m = /pixeldrain\.[a-z]+\/(?:u|api\/file)\/([A-Za-z0-9]+)/i.exec(safeString(url));
  return m ? m[1] : "";
}

/** "720p" from a media file name such as `Otakudesu.io_TSKD--01_720p.mp4`, else "". */
function otakuFileResolution(url) {
  const match = /[_-](\d{3,4})p\.(?:mp4|mkv|webm)(?:[?#]|$)/i.exec(safeString(url));
  return match ? match[1] + "p" : "";
}

/**
 * Mangayomi's downloader only accepts an HLS URL whose whole string ends in
 * ".m3u8"; vidhide's signed `master.m3u8?t=...` is rejected with "No
 * downloadable URL". A trailing dummy parameter makes it end in ".m3u8". The
 * CDN ignores it and still answers the playlist and segments (verified
 * 2026-11-19). A query parameter rather than `#.m3u8`, because the player
 * (mpv/ffmpeg) may send a fragment to the server verbatim.
 */
function otakuDownloadableHls(url) {
  const value = safeString(url);
  if (!/\.m3u8\?/i.test(value) || /\.m3u8$/i.test(value)) return value;
  return value + "&_=.m3u8";
}

// Month names as the site prints them (Indonesian, sometimes English) -> 0-11.
const OTAKU_MONTH_INDEX = {
  januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5, juli: 6,
  agustus: 7, september: 8, oktober: 9, november: 10, desember: 11,
  january: 0, february: 1, march: 2, may: 4, june: 5, july: 6, august: 7,
  october: 9, december: 11,
};

// Servers offered in the preference, ordered by how often they actually
// produced a stream in the 2026-11-10 census (125 episodes: last episode of
// every series on popular pages 1-3 and latest pages 1-2). The first group was
// verified end to end from this machine; the second group only shows up on
// older BD/batch/movie entries; the third is served by the app's native
// extractors (filemoon, mp4upload, yourupload), which the Node harness cannot
// run, so they are listed after the verified ones.
// mega is deliberately absent: its files are end-to-end encrypted and only
// play in Mega's own app. filedon used to be skipped as a download host too,
// but its mirrors are the original file and play as-is (720p measured on
// One Punch Man S3, 30 Nov 2026), so it is offered like any other server.
// ondesuvip is absent too: it redirects to `drive.google.com/uc?id=` with an
// empty id, so every one of its mirrors is dead at the source.
// nekoclouds and upbolt are absent for the same reason: nekoclouds 302s to
// `desustream.com/maintenance/` (0 of 21 mirrors produced a stream) and upbolt
// answers 403 with a Cloudflare challenge. Both are skipped in mirrorsOf().
const OTAKU_SERVERS = [
  "vidhide", "odstream", "odstreamhd", "otakuwatch6", "otakuwatch6hd",
  "odcdn", "ondesuhd", "blogs", "ondesu2hd", "otakuwatch7", "otakuwatch7hd",
  "updesu", "otakustream",
  "playdesu", "filelions", "pdrain", "filedon", "moeplay", "otakuwatch", "desuwatch",
  "desudrive",
  "hadestream", "mp4load", "yourupload",
];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://otakudesu.show");
    this._nonce = "";
  }

  get supportsLatest() { return true; }

  // ------------------------------------------------------------- listings

  /**
   * Page 1 has a canonical URL without /page/1/; the paginated form answers
   * 301, which costs an extra hop on every fresh listing.
   */
  listingPath(section, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    return n === 1 ? "/" + section + "/" : "/" + section + "/page/" + n + "/";
  }

  async listing(section, page) {
    const doc = await this.fetchDoc(this.resolve(this.listingPath(section, page)));
    if (!doc) return this.emptyPage();
    return {
      list: this.parseCards(doc),
      hasNextPage: hasNextPage(doc, [
        "div.pagination div.pagenavix a.next",
        "div.pagination a.next.page-numbers",
      ]),
    };
  }

  async getPopular(page) {
    return this.listing("complete-anime", page);
  }

  async getLatestUpdates(page) {
    return this.listing("ongoing-anime", page);
  }

  /** div.detpost cards, used by ongoing/complete lists and the homepage. */
  parseCards(doc) {
    const out = [];
    const cards = doc.select("div.venz > ul > li > div.detpost") || [];
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const link = card.selectFirst("div.thumb a[href]");
      const href = link.attr("href") || link.getHref;
      if (!href) continue;
      const title = card.selectFirst("h2.jdlflm");
      const image = card.selectFirst(".thumbz img");
      let name = cleanText(decodeEntities(title.text));
      if (!name) name = image.attr("alt");
      if (!name) continue;
      out.push(this.item(name, this.imageOf(image), href));
    }
    return out;
  }

  /** Genre pages use a different markup set (div.col-anime). */
  parseGenreCards(doc) {
    const out = [];
    const cards = doc.select("div.col-anime") || [];
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const link = card.selectFirst(".col-anime-title a[href]");
      const href = link.attr("href") || link.getHref;
      if (!href) continue;
      const name = cleanText(decodeEntities(link.text));
      if (!name) continue;
      out.push(this.item(name, this.imageOf(card.selectFirst(".col-anime-cover img")), href));
    }
    return out;
  }

  /** Search results (ul.chivsrc li) have their own markup too. */
  parseSearchCards(doc) {
    const out = [];
    const rows = doc.select("ul.chivsrc > li") || [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const link = row.selectFirst("h2 a[href]");
      const href = link.attr("href") || link.getHref;
      if (!href) continue;
      const name = cleanText(decodeEntities(link.text));
      if (!name) continue;
      out.push(this.item(name, this.imageOf(row.selectFirst("img")), href));
    }
    return out;
  }

  /** Covers are plain <img src>; some themes move them to data-src. */
  imageOf(element) {
    if (!element) return "";
    return (
      element.attr("src") ||
      element.getSrc ||
      element.attr("data-src") ||
      element.getDataSrc ||
      element.attr("data-original") ||
      ""
    );
  }

  // --------------------------------------------------------------- search

  /**
   * The site has one search route (capped at 12 results, no pagination) and a
   * separate genre route. The Genre filter chooses the route: with a query we
   * search and keep matches, without one we browse the genre itself.
   */
  async search(query, page, filters) {
    const genre = this.selectedGenre(filters);
    const text = cleanText(query);
    if (genre) {
      const n = Math.max(1, parseInt(page, 10) || 1);
      const path = n === 1
        ? "/genres/" + genre + "/"
        : "/genres/" + genre + "/page/" + n + "/";
      const doc = await this.fetchDoc(this.resolve(path));
      if (!doc) return this.emptyPage();
      let list = this.parseGenreCards(doc);
      if (text) {
        const needle = text.toLowerCase();
        list = list.filter(function (entry) {
          return entry.name.toLowerCase().indexOf(needle) !== -1;
        });
      }
      return {
        list: list,
        hasNextPage: hasNextPage(doc, [
          "div.pagination div.pagenavix a.next",
          "div.pagination a.next.page-numbers",
        ]),
      };
    }
    if (!text) return this.emptyPage();

    const doc = await this.fetchDoc(
      this.resolve("/?s=" + encodeQuery(text) + "&post_type=anime"),
    );
    if (!doc) return this.emptyPage();
    return { list: this.parseSearchCards(doc), hasNextPage: false };
  }

  selectedGenre(filters) {
    if (!filters || !filters.length) return "";
    for (let i = 0; i < filters.length; i++) {
      const filter = filters[i];
      if (!filter || filter.name !== "Genre") continue;
      const values = filter.values || [];
      const state = parseInt(filter.state, 10) || 0;
      const option = values[state];
      if (!option) return "";
      return safeString(option.value);
    }
    return "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const doc = await this.fetchDoc(this.resolve(url));
    if (!doc) {
      return { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    }

    // A missing series answers 200 with the site landing page (tagline as h1,
    // logo as og:image), so markup presence decides, not the status code.
    // `.text` is the documented "did it match" signal: a miss is "".
    const heading =
      doc.selectFirst("div.venser div.jdlrx h1") || doc.selectFirst("h1.posttl");
    if (!cleanText(heading.text)) {
      console.log("otakudesu: detail tidak ditemukan: " + this.resolve(url));
      return { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    }
    let name = cleanTitle(heading.text);
    // "Nippon Sangoku (Episode 1 – 12) Subtitle Indonesia" -> "Nippon Sangoku"
    name = cleanText(name.replace(/\(\s*episode\s*[\d\s–—\-.]+\s*\)/gi, ""));

    const info = this.infoFields(doc);
    const status = otakuStatus(info.Status);

    const detail = {
      name: name,
      imageUrl: this.coverOf(doc),
      link: this.relativize(this.resolve(url)),
      description: this.descriptionOf(doc),
      author: info.Studio || "",
      artist: "",
      genre: this.genresOf(doc, info.Genre),
      episodes: this.episodesOf(doc, name),
    };
    // MManga wants 0-4; anything else must be omitted, not guessed.
    if (status !== null) detail.status = status;
    return detail;
  }

  /**
   * Cover from the detail block, falling back to the Open Graph image. A few
   * entries (e.g. "Replica datte, Koi wo Suru") ship an empty div.fotoanime and
   * only carry the artwork in the page metadata.
   */
  coverOf(doc) {
    const image = this.imageOf(doc.selectFirst("div.fotoanime img"));
    if (image) return image;
    const meta = doc.selectFirst("meta[property='og:image']");
    const content = cleanText(meta.attr("content") || meta.attr("value"));
    return /^https?:\/\//i.test(content) ? content : "";
  }

  /**
   * Synopsis from div.sinopc, falling back to the page description meta tag
   * when the theme leaves the block empty.
   */
  descriptionOf(doc) {
    const synopsis = cleanText(doc.selectFirst("div.sinopc").text);
    if (synopsis) return synopsis;
    const og = doc.selectFirst("meta[property='og:description']");
    const plain = doc.selectFirst("meta[name='description']");
    const content = cleanText(og.attr("content")) || cleanText(plain.attr("content"));
    return content ? decodeEntities(content) : "";
  }

  /** "Label: value" pairs from div.infozingle, keyed by the label text. */
  infoFields(doc) {
    const out = {};
    const rows = doc.select("div.infozin div.infozingle p") || [];
    for (let i = 0; i < rows.length; i++) {
      const text = cleanText(rows[i].text);
      const colon = text.indexOf(":");
      if (colon <= 0) continue;
      out[cleanText(text.substring(0, colon))] = cleanText(text.substring(colon + 1));
    }
    return out;
  }

  genresOf(doc, fallbackLine) {
    const tags = doc.select("div.infozingle a[rel='tag']") || [];
    const out = [];
    for (let i = 0; i < tags.length; i++) {
      const name = cleanText(decodeEntities(tags[i].text));
      if (name) out.push(name);
    }
    if (out.length) return out;
    return (fallbackLine || "")
      .split(",")
      .map(function (part) { return cleanText(part); })
      .filter(function (part) { return part !== ""; });
  }

  /**
   * Episode rows from the "Episode List" block. The batch and download-only
   * ("Lengkap") blocks are skipped: those pages carry no player, so adding them
   * would produce entries whose getVideoList always comes back empty.
   *
   * The site lists newest-first; the app wants ascending.
   */
  episodesOf(doc, seriesName) {
    const blocks = doc.select("div.episodelist") || [];
    const seen = {};
    const rows = [];

    for (let b = 0; b < blocks.length; b++) {
      const block = blocks[b];
      const heading = cleanText(block.selectFirst(".monktit").text).toLowerCase();
      if (heading.indexOf("batch") !== -1) continue;
      if (heading.indexOf("lengkap") !== -1) continue;
      if (heading && heading.indexOf("episode list") === -1) continue;

      const items = block.select("ul li") || [];
      for (let i = 0; i < items.length; i++) {
        const anchor = items[i].selectFirst("a[href]");
        const href = anchor.attr("href") || anchor.getHref;
        if (!href || href.indexOf("/episode/") === -1) continue;
        const key = this.relativize(resolveUrl(this.getBaseUrl(), href));
        if (seen[key]) continue;
        seen[key] = true;
        rows.push({
          name: cleanEpisodeName(anchor.text, seriesName),
          url: key,
          date: cleanText(items[i].selectFirst("span.zeebr").text),
          index: i,
        });
      }
    }

    // Safety net for themes that drop the .monktit heading entirely.
    if (!rows.length) {
      const links = doc.select("a[href*='/episode/']") || [];
      for (let i = 0; i < links.length; i++) {
        const href = links[i].attr("href") || links[i].getHref;
        if (!href) continue;
        const key = this.relativize(resolveUrl(this.getBaseUrl(), href));
        if (seen[key]) continue;
        seen[key] = true;
        rows.push({
          name: cleanEpisodeName(links[i].text, seriesName),
          url: key,
          date: "",
          index: i,
        });
      }
    }

    rows.reverse();

    const out = [];
    for (let i = 0; i < rows.length; i++) {
      out.push({
        name: rows[i].name || "Episode",
        url: rows[i].url,
        dateUpload: otakuDate(rows[i].date),
        scanlator: "",
      });
    }
    return out;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const doc = await this.fetchDoc(pageUrl);
    if (!doc) return [];

    const self = this;
    const actions = this.ajaxActions(doc);
    const mirrors = this.mirrorsOf(doc);
    const embeds = [];

    if (mirrors.length) {
      // One nonce for the whole episode: fetching it inside the concurrent
      // workers would send the same request several times on a cold cache.
      let nonce = "";
      try {
        nonce = await this.nonce(pageUrl, actions);
      } catch (e) {
        console.log("otakudesu: nonce gagal: " + e);
      }
      if (nonce) {
        const resolved = await this.mapLimit(mirrors, 2, async (mirror) => {
          const embed = await this.mirrorEmbed(pageUrl, mirror, actions, nonce);
          if (!embed) return null;
          return { url: embed, server: mirror.server, quality: mirror.quality };
        });
        for (let i = 0; i < resolved.length; i++) {
          if (resolved[i]) embeds.push(resolved[i]);
        }
      }
    }

    // The default player is normally one of the mirrors; only use it when the
    // mirror exchange produced nothing (e.g. the script's hashes changed).
    if (!embeds.length) {
      const iframe = doc.selectFirst("div#pembed iframe");
      const src = iframe.attr("src") || iframe.getSrc;
      if (src) embeds.push({ url: src, server: "Otakudesu", quality: "" });
    }

    // On older series the HD mirrors are mostly dead (Solidfiles, Racaty,
    // nekoclouds, Google Drive), while the download list still points at a
    // live Pixeldrain file of the same 720p/1080p release.
    const downloads = await this.pixeldrainDownloads(doc, embeds);
    for (let i = 0; i < downloads.length; i++) embeds.push(downloads[i]);

    // Servers are resolved four at a time: one by one, a dozen mirrors kept
    // the episode loading for 7-9 s.
    // Results keep the page order, so sorting below is unaffected.
    const extracted = await this.mapLimit(embeds, 4, async function (embed) {
      const reason = unsupportedReason(embed.url);
      if (reason) {
        console.log(
          "otakudesu: server " + embed.server + " tidak didukung (" + reason + ")",
        );
        return null;
      }
      if (!isSupportedHost(embed.url)) {
        console.log(
          "otakudesu: server " + embed.server + " tidak didukung (belum ada ekstraktor untuk " +
            hostOf(embed.url) + ")",
        );
        return null;
      }
      return await extractByHost(self, embed.url, pageUrl, embed.quality, "Hardsub ID");
    });

    const results = [];
    for (let i = 0; i < embeds.length; i++) {
      const embed = embeds[i];
      const found = extracted[i];
      if (!found) continue;
      for (let v = 0; v < found.videos.length; v++) {
        const video = found.videos[v];
        if (embed.server && embed.server !== "Otakudesu") {
          // Label with the mirror the user actually clicked, not the extractor
          // family, so preferred_server can match it. The file name wins over
          // the mirror list: the site files `odcdn`'s `..._720p.mp4` under 480p
          // (byte-identical to odstream's 720p file, checked 2026-11-19).
          video.server = embed.server;
          video.quality = qualityLabel(
            otakuFileResolution(video.url) ||
              resolutionOf(video.quality) ||
              resolutionOf(embed.quality),
            embed.server,
            "Hardsub ID",
          );
        }
        video.url = otakuDownloadableHls(video.url);
        // `/api/file/<id>` has no extension, so the app's downloader would
        // skip it; the `.mp4` hint in originalUrl is read, never fetched.
        const pd = /^https:\/\/pixeldrain\.com\/api\/file\/([A-Za-z0-9]+)$/i.exec(video.url);
        if (pd) video.originalUrl = video.url + "/otakudesu-" + pd[1] + ".mp4";
        results.push(video);
      }
      if (!found.videos.length) {
        console.log("otakudesu: " + embed.server + " tidak menghasilkan stream");
      }
    }

    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  /**
   * Live Pixeldrain files from the download list, every quality, as embeds.
   * Each row ("<strong>720p</strong> <a>PDrain</a> ...") links through
   * `link.desustream.com/?id=...`, a plain 302 to the host; the public
   * `/info` endpoint then says whether the file still exists. One file per
   * quality (the Mp4 row comes before the MKV one), and none already offered
   * as a stream mirror.
   */
  async pixeldrainDownloads(doc, embeds) {
    const have = {};
    (embeds || []).forEach(function (e) {
      const id = otakuPixeldrainId(e.url);
      if (id) have[id] = true;
    });
    const wanted = [];
    const seen = {};
    const rows = doc.select("div.download li") || [];
    for (let i = 0; i < rows.length; i++) {
      const quality = resolutionOf(rows[i].selectFirst("strong").text);
      // 360p/480p files are the original encodes too, and on series whose
      // stream mirrors are dead they are the only small download left.
      if (!quality || seen[quality]) continue;
      const anchors = rows[i].select("a[href]") || [];
      for (let a = 0; a < anchors.length; a++) {
        if (!/^p(?:ixel)?drain$/i.test(cleanText(anchors[a].text))) continue;
        wanted.push({ href: anchors[a].attr("href"), quality: quality });
        seen[quality] = true;
        break;
      }
    }
    const self = this;
    // Up to four files now (360p-1080p), each a shortlink hop plus an /info
    // check; four at a time keeps that to about one round trip.
    const found = await this.mapLimit(wanted, 4, async function (w) {
      const target = await self.followShortlink(w.href);
      const id = otakuPixeldrainId(target);
      if (!id || have[id]) return null;
      have[id] = true;
      if (!(await self.pixeldrainAlive(id))) {
        console.log("otakudesu: file Pixeldrain " + w.quality + " sudah dihapus");
        return null;
      }
      return { url: "https://pixeldrain.com/u/" + id, server: "pdrain", quality: w.quality };
    });
    return found.filter(Boolean);
  }

  /** Location of a `link.desustream.com` shortlink; other URLs pass through. */
  async followShortlink(url) {
    const value = safeString(url);
    if (!/link\.desustream\./i.test(value)) return value;
    try {
      // The default client ignores followRedirects:false (see oploverz.js).
      const client = new Client({ useDartHttpClient: true, followRedirects: false });
      const res = await client.get(value, { "User-Agent": this.userAgent() });
      return safeString(res && res.headers && (res.headers.location || res.headers.Location));
    } catch (e) {
      console.log("otakudesu: shortlink unduhan gagal dibuka: " + e);
      return "";
    }
  }

  async pixeldrainAlive(id) {
    try {
      const res = await this.client.get("https://pixeldrain.com/api/file/" + id + "/info",
        { "User-Agent": this.userAgent(), Accept: "application/json" });
      if (!res || res.statusCode !== 200) return false;
      const info = JSON.parse(safeString(res.body)) || {};
      return info.success !== false && /^video\//i.test(safeString(info.mime_type));
    } catch (e) {
      return false;
    }
  }

  /** {id, i, q} payloads from div.mirrorstream, with host label and quality. */
  mirrorsOf(doc) {
    const out = [];
    const seen = {};
    const lists = doc.select("div.mirrorstream ul") || [];
    for (let l = 0; l < lists.length; l++) {
      const list = lists[l];
      const match = /m(\d{3,4})p/.exec(list.className);
      const listQuality = match ? match[1] + "p" : "";
      const anchors = list.select("li a[data-content]") || [];
      for (let a = 0; a < anchors.length; a++) {
        const anchor = anchors[a];
        const payload = otakuDecodePayload(anchor.attr("data-content"));
        if (!payload || !payload.id) continue;
        const server = cleanText(anchor.text) || "Mirror";
        if (/mega/i.test(server)) {
          console.log("otakudesu: lewati server " + server + " (unduhan, bukan stream)");
          continue;
        }
        // Every ondesuvip mirror 302s to `drive.google.com/uc?id=` with an empty
        // id, i.e. there is no file behind it at all. Skip the round-trip.
        if (/ondesuvip/i.test(server)) {
          console.log("otakudesu: lewati server " + server + " (tautan mati di sumber)");
          continue;
        }
        // nekoclouds redirects to `desustream.com/maintenance/` and upbolt
        // answers 403 with a Cloudflare challenge; 0 of 21 nekoclouds mirrors
        // produced a stream in the 2026-11-10 census. Neither is recoverable.
        if (/nekoclouds|upbolt/i.test(server)) {
          console.log("otakudesu: lewati server " + server + " (tautan mati di sumber)");
          continue;
        }
        const quality = safeString(payload.q) || listQuality;
        const index = payload.i === undefined || payload.i === null ? 0 : payload.i;
        const key = server + "|" + quality + "|" + index;
        if (seen[key]) continue;
        seen[key] = true;
        out.push({
          id: payload.id,
          i: index,
          q: quality,
          quality: quality,
          server: server,
        });
      }
    }
    return out;
  }

  /** The two action hashes from the inline mirror script, with fallbacks. */
  ajaxActions(doc) {
    const scripts = doc.select("script") || [];
    let text = "";
    for (let i = 0; i < scripts.length; i++) text += "\n" + scripts[i].text;
    const nonce = firstMatch(
      text,
      /data:\s*\{\s*action:\s*["']([0-9a-f]{20,})["']/i,
    );
    const mirror = firstMatch(
      text,
      /nonce:\s*[^,]{1,40},\s*action:\s*["']([0-9a-f]{20,})["']/i,
    );
    return {
      nonce: nonce || OTAKU_NONCE_ACTION,
      mirror: mirror || OTAKU_MIRROR_ACTION,
    };
  }

  /**
   * The nonce is not bound to cookies and outlives one episode page, so it is
   * cached on the instance. `refresh` forces a new one after a 403.
   */
  async nonce(pageUrl, actions, refresh) {
    if (this._nonce && !refresh) return this._nonce;
    const res = await this.postAjax(pageUrl, queryString({ action: actions.nonce }));
    const json = otakuJson(res);
    const nonce = json && json.data ? safeString(json.data) : "";
    if (!nonce) {
      this._nonce = "";
      throw new Error("nonce kosong (HTTP " + (res ? res.statusCode : "?") + ")");
    }
    this._nonce = nonce;
    return nonce;
  }

  /** Exchange one mirror payload for its iframe URL. "" when unavailable. */
  async mirrorEmbed(pageUrl, mirror, actions, nonce) {
    let json = otakuJson(await this.postAjax(
      pageUrl,
      otakuMirrorBody(mirror, nonce, actions.mirror),
    ));
    if (!json || !json.data) {
      // The nonce expires; one refresh is enough and costs two requests.
      const fresh = await this.nonce(pageUrl, actions, true);
      json = otakuJson(await this.postAjax(
        pageUrl,
        otakuMirrorBody(mirror, fresh, actions.mirror),
      ));
    }
    if (!json || !json.data) return "";
    return otakuUnwrapEmbed(iframeSrc(b64DecodeUtf8(json.data)));
  }

  postAjax(pageUrl, body) {
    const headers = this.headersFor(pageUrl);
    headers["X-Requested-With"] = "XMLHttpRequest";
    return this.post(this.getBaseUrl() + "/wp-admin/admin-ajax.php", body, headers);
  }

  // --------------------------------------------------- filters & prefs

  getFilterList() {
    const options = [{ type_name: "SelectOption", name: "Semua genre", value: "" }];
    for (let i = 0; i < OTAKU_GENRES.length; i++) {
      options.push({
        type_name: "SelectOption",
        name: OTAKU_GENRES[i][0],
        value: OTAKU_GENRES[i][1],
      });
    }
    return [{
      type_name: "SelectFilter",
      type: "genre",
      name: "Genre",
      state: 0,
      values: options,
    }];
  }

  getSourcePreferences() {
    return this.basePreferences(OTAKU_SERVERS);
  }
}

// ------------------------------------------------------------------ helpers

/**
 * Some filedon mirrors carry the file page inside the embed path
 * (`filedon.co/embed/https://filedon.co/view/<slug>`), which answers 404.
 * The inner URL is the real one.
 */
function otakuUnwrapEmbed(url) {
  const value = safeString(url);
  const inner = /^https?:\/\/[^/]+\/embed\/(https?:\/\/.+)$/i.exec(value);
  return inner ? inner[1] : value;
}

function otakuMirrorBody(mirror, nonce, action) {
  return queryString({
    id: mirror.id,
    i: mirror.i,
    q: mirror.q,
    nonce: nonce,
    action: action,
  });
}

/** data-content is base64 of {"id":206810,"i":0,"q":"480p"}. */
function otakuDecodePayload(value) {
  const text = safeString(value);
  if (!text) return null;
  try {
    const payload = JSON.parse(b64DecodeUtf8(text));
    if (payload && payload.id !== undefined && payload.id !== null) return payload;
  } catch (e) {
    console.log("otakudesu: payload mirror tidak valid: " + text);
  }
  return null;
}

function otakuJson(res) {
  if (!res || !res.body) return null;
  try {
    return JSON.parse(res.body);
  } catch (e) {
    console.log("otakudesu: respons bukan JSON: " + safeString(res.body).slice(0, 120));
    return null;
  }
}

/** "Ongoing" -> 0, "Completed" -> 1, ...; null when the site says something else. */
function otakuStatus(value) {
  const text = safeString(value).toLowerCase();
  if (!text) return null;
  if (text.indexOf("ongoing") !== -1) return 0;
  if (text.indexOf("completed") !== -1) return 1;
  if (text.indexOf("hiatus") !== -1) return 2;
  if (text.indexOf("dropped") !== -1 || text.indexOf("cancel") !== -1) return 3;
  return null;
}

/**
 * "9 November,2026" -> milliseconds since epoch as a string (what the app
 * stores in dateUpload), "" when it does not parse. Done here instead of with
 * the app's parseDates: AnymeX does not provide that helper, so the episode
 * list failed there the way Samehadaku's did (reported 7 Dec 2026), and
 * parseDates also drops empty inputs, which shifts every later date.
 */
function otakuDate(value) {
  const m = /(\d{1,2})\s+([A-Za-z]+)[\s,]+(\d{4})/.exec(safeString(value));
  if (!m) return "";
  const month = OTAKU_MONTH_INDEX[m[2].toLowerCase()];
  if (month === undefined) return "";
  const time = new Date(Number(m[3]), month, Number(m[1])).getTime();
  return isNaN(time) ? "" : String(time);
}
