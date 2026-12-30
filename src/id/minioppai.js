// Minioppai (https://minioppai.org) — sumber 18+ (NSFW), hentai sub Indo.
//
// WordPress, theme "animestream" (Themesia), the same layout as Zoronime:
//   - catalogue /anime/?order=&status=&type=&genre[]=, paginated with &page=N
//     and a "Next" (div.hpage a.r) link; search ?s= and /genres/<slug>/
//     paginate as /page/N/.
//   - series /anime/<slug>/, episodes /<slug>-episode-N/.
//   - an episode page lists servers in select.mirror (each option value is a
//     base64 <iframe>, labelled 480p, 1080p or HQ).
//
// Servers, 30 Dec 2026:
//   - Streampai (streampai.my.id/v/<id>), the site's own player, on nearly
//     every episode. Its JW Player setup is packed with the Dean Edwards
//     packer; unpacked it names one direct .mp4 on cdn.minioppai.org (an Alist
//     file server, /d/local/<res>/...) and an Indonesian .vtt subtitle track.
//     The player's own label always says "360p", so the resolution is read
//     from the file path. A removed file answers JSON instead of video, so the
//     file is checked with a one-byte range first.
//   - Abyss (abyssplayer) on some episodes, Mp4Upload in a few download lists.
//   Download lists are otherwise MediaFire or mirrored.to pages: not used.
//
// The site domain is blocked by Indonesian ISP DNS, like Nekopoi.
//
// Titles tagged Loli or Shota are not served: their detail page lists no
// episodes, and those genres (with School / School Girl) are left out of the
// filter.

const mangayomiSources = [{
  "name": "Minioppai",
  "lang": "id",
  "baseUrl": "https://minioppai.org",
  "apiUrl": "",
  "iconUrl": "icons/minioppai.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": true,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/minioppai.js",
  "hasCloudflare": false,
  "notes": "Konten 18+. Hentai sub Indo dari server Streampai milik situs (MP4 langsung 480p/1080p dengan subtitle Indonesia terpisah), plus Abyss dan Mp4Upload bila ada; bisa diunduh lewat tombol unduh Mangayomi. Situs diblokir lewat DNS operator: pakai DNS Pribadi Android (mis. dns.adguard-dns.com). Judul bertanda Loli/Shota tidak ditampilkan episodenya. Domain bisa berpindah; atur di Pengaturan sumber."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's genres, minus the ones that sexualise minors.
const MINI_GENRES = [
  ["Action", "action"], ["Adventure", "adventure"], ["Ahegao", "ahegao"], ["Anal", "anal"],
  ["BDSM", "bdsm"], ["Big Oppai", "big-oppai"], ["Blow Job", "blow-job"], ["Bondage", "bondage"],
  ["Boob Job", "boob-job"], ["Comedy", "comedy"], ["Cosplay", "cosplay"], ["Creampie", "creampie"],
  ["Dark Skin", "dark-skin"], ["Drama", "drama"], ["Ecchi", "ecchi"], ["Elf", "elf"],
  ["Facial", "facial"], ["Fantasy", "fantasy"], ["Foot Job", "foot-job"], ["Futanari", "futanari"],
  ["Gangbang", "gangbang"], ["Hand Job", "hand-job"], ["Harem", "harem"], ["Historical", "historical"],
  ["Horror", "horror"], ["Housewife", "housewife"], ["Isekai", "isekai"], ["Josei", "josei"],
  ["Lactation", "lactation"], ["Maid", "maid"], ["Masturbation", "masturbation"], ["Megane", "megane"],
  ["MILF", "milf"], ["Mind Break", "mind-break"], ["Mind Control", "mind-control"], ["Monster", "monster"],
  ["Mystery", "mystery"], ["Mythology", "mythology"], ["Nekomimi", "nekomimi"], ["NTR", "ntr"],
  ["Nurse", "nurse"], ["Office", "office"], ["Orgy", "orgy"], ["POV", "pov"], ["Pregnant", "pregnant"],
  ["Public", "public"], ["Reincarnation", "reincarnation"], ["Romance", "romance"], ["Sci-Fi", "sci-fi"],
  ["Seinen", "seinen"], ["Shounen", "shounen"], ["Stocking", "stocking"], ["Succubus", "succubus"],
  ["Supernatural", "supernatural"], ["Swim Suit", "swim-suit"], ["Teacher", "teacher"],
  ["Tentacle", "tentacle"], ["Threesome", "threesome"], ["Toys", "toys"], ["Tsundere", "tsundere"],
  ["Ugly Bastard", "ugly-bastard"], ["Vanilla", "vanilla"], ["Virgin", "virgin"], ["Yuri", "yuri"],
];
const MINI_BLOCKED_GENRES = /^(loli|shota)$/i;
const MINI_ORDERS = [["Update terbaru", "update"], ["Populer", "popular"], ["Baru ditambahkan", "latest"],
  ["Rating", "rating"], ["A-Z", "title"], ["Z-A", "titlereverse"]];
const MINI_STATUS = [["Semua", ""], ["Ongoing", "ongoing"], ["Completed", "completed"],
  ["Upcoming", "upcoming"], ["Hiatus", "hiatus"]];
const MINI_TYPES = [["Semua", ""], ["TV", "tv"], ["OVA", "ova"], ["Movie", "movie"], ["ONA", "ona"],
  ["Special", "special"], ["BD", "bd"]];
const MINI_SERVERS = ["Streampai", "Abyss", "Mp4Upload"];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://minioppai.org");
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
      console.log("minioppai: gagal memuat " + url);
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
    const params = miniSelected(filters);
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
      console.log("minioppai: detail tidak ditemukan: " + seriesUrl);
      return empty;
    }
    const info = {};
    const rows = doc.select("div.info-content div.spe span") || [];
    for (let i = 0; i < rows.length; i++) {
      const match = /^([^:]+):\s*([\s\S]*)$/.exec(cleanText(rows[i].text));
      if (match && !(match[1].trim().toLowerCase() in info)) info[match[1].trim().toLowerCase()] = match[2].trim();
    }
    const genres = [];
    let blocked = false;
    (doc.select("div.genxed a") || []).forEach(function (a) {
      const g = cleanText(a.text);
      if (MINI_BLOCKED_GENRES.test(g)) blocked = true;
      if (g && genres.indexOf(g) === -1) genres.push(g);
    });
    let description = cleanText(decodeEntities(doc.selectFirst("div.entry-content[itemprop=description]").text));
    const alter = cleanText(decodeEntities(doc.selectFirst("span.alter").text));
    if (alter) description = (description ? description + "\n\n" : "") + "Judul lain: " + alter;
    if (info.censor) description = (description ? description + "\n" : "") + "Sensor: " + info.censor;
    if (blocked) {
      description = "Judul ini tidak didukung ekstensi (bertanda Loli/Shota), jadi episodenya tidak ditampilkan." +
        (description ? "\n\n" + description : "");
    }
    const detail = {
      name: name,
      imageUrl: this.absolute(doc.selectFirst("div.thumb img").attr("src")),
      link: this.relativize(seriesUrl),
      description: description,
      author: info.studio || "",
      artist: "",
      genre: genres,
      episodes: blocked ? [] : this.episodesOf(doc),
    };
    if (/ongoing/i.test(info.status)) detail.status = 0;
    else if (/completed/i.test(info.status)) detail.status = 1;
    else if (/hiatus/i.test(info.status)) detail.status = 2;
    else if (/upcoming/i.test(info.status)) detail.status = 4;
    return detail;
  }

  /**
   * A series URL as given; an episode URL resolved through its series link.
   * The episode page's "Semua Episode" slot sometimes holds a MediaFire link,
   * so only an /anime/ href counts.
   */
  async seriesUrlOf(url) {
    if (/\/anime\//i.test(pathOf(url)) || !/-episode-/i.test(pathOf(url))) return url;
    const episode = await this.pageDoc(url);
    if (!episode) return "";
    const anchors = (episode.select("div.nvs.nvsc a[href]") || []).concat(episode.select("span.year a[href]") || []);
    for (let i = 0; i < anchors.length; i++) {
      const href = anchors[i].attr("href") || anchors[i].getHref;
      if (href && /\/anime\/[^/]+/i.test(href)) return this.resolve(href);
    }
    console.log("minioppai: tautan seri tidak ditemukan di " + url);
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
        name: miniEpisodeName(num, title),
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
    if (!html) throw new Error("Minioppai: halaman episode tidak terbaca.");
    const doc = new Document(html);

    const embeds = miniEmbeds(doc, this).concat(miniDownloads(html));
    const self = this;
    const tried = [];
    const jobs = embeds.map(function (embed) {
      return async function () {
        tried.push(embed.server);
        try {
          if (embed.server === "Streampai") return await self.streampaiVideos(embed, pageUrl);
          const found = (await extractByHost(self, embed.url, pageUrl, embed.quality, "")).videos || [];
          return found.map(function (video) {
            video.server = embed.server;
            video.quality = qualityLabel(resolutionOf(video.quality) || embed.quality, embed.server, "");
            return video;
          });
        } catch (e) {
          console.log("minioppai: " + embed.server + " gagal: " + e);
          return [];
        }
      };
    });

    const found = await this.mapLimit(jobs, 4, function (job) { return job(); });
    const videos = [];
    const seen = {};
    found.forEach(function (list) {
      (list || []).forEach(function (video) {
        if (!video || !video.url || seen[video.url]) return;
        seen[video.url] = true;
        videos.push(video);
      });
    });
    if (!videos.length) {
      throw new Error("Minioppai: tidak ada server yang bisa diputar untuk episode ini" +
        (tried.length ? " (" + miniUnique(tried).join(", ") + ")" : "") +
        ". Berkasnya mungkin sudah dihapus dari server; buka lewat WebView.");
    }
    return sortVideos(videos, this.preferredQualities(), this.preferredServers());
  }

  /**
   * Streampai's packed JW Player setup names a direct .mp4 and a .vtt track.
   * The .mp4 is offered only when it still answers a byte range with video.
   */
  async streampaiVideos(embed, pageUrl) {
    const page = await this.fetch(embed.url, this.headersFor(pageUrl));
    if (!page) return [];
    const script = unpackScripts(page);
    const files = [];
    const re = /['"]file['"]\s*:\s*['"]([^'"]+\.mp4[^'"]*)['"]/gi;
    let m;
    while ((m = re.exec(script)) !== null) {
      const file = m[1].replace(/\\\//g, "/");
      if (files.indexOf(file) === -1) files.push(file);
    }
    if (!files.length) {
      console.log("minioppai: Streampai tanpa berkas video (" + embed.url + ")");
      return [];
    }
    const origin = "https://" + hostOf(embed.url);
    const subtitles = [];
    const tracks = /["']file["']\s*:\s*["']([^"']+\.vtt)["']\s*,\s*["']label["']\s*:\s*["']([^"']*)["']/gi;
    while ((m = tracks.exec(script)) !== null) {
      let file = m[1].replace(/\\\//g, "/");
      if (file.charAt(0) === "/") file = origin + file;
      if (!/^https?:\/\//i.test(file)) continue;
      const label = /indo/i.test(m[2]) ? "Indonesia" : (cleanText(m[2]) || "Subtitle");
      subtitles.push({ file: encodeURI(decodeURI(file)), label: label });
    }
    const headers = { "User-Agent": this.userAgent(), Referer: origin + "/" };
    const out = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const res = miniPathResolution(file) || embed.quality;
      if (!(await this.answersVideo(file, headers))) {
        console.log("minioppai: berkas Streampai " + (res || "") + " sudah tidak ada");
        continue;
      }
      out.push({
        url: file,
        originalUrl: file,
        quality: qualityLabel(res, "Streampai", subtitles.length ? "Softsub" : ""),
        server: "Streampai",
        headers: headers,
        subtitles: subtitles,
      });
    }
    return out;
  }

  /** A live file answers 206 with a video type; a removed one answers JSON. */
  async answersVideo(url, headers) {
    try {
      const res = await this.client.get(url, Object.assign({ Range: "bytes=0-1" }, headers));
      if (!res) return false;
      const type = String((res.headers && (res.headers["content-type"] || res.headers["Content-Type"])) || "");
      return res.statusCode === 206 || (res.statusCode === 200 && /video|octet-stream/i.test(type));
    } catch (e) {
      console.log("minioppai: cek berkas gagal: " + e);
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
      select("order", "Urutkan", MINI_ORDERS),
      select("status", "Status", MINI_STATUS),
      select("type", "Tipe", MINI_TYPES),
      select("genre", "Genre", [["Semua", ""]].concat(MINI_GENRES)),
      { type_name: "HeaderFilter", type: "note", name: "Filter diabaikan saat mencari dengan kata kunci." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(MINI_SERVERS);
  }
}

function miniSelected(filters) {
  const out = { order: "update", status: "", type: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type || !(filter.type in out)) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  if (!out.order) out.order = "update";
  return out;
}

/** "8" → "Episode 8"; "2 Uncen" → "Episode 2 [Uncen]"; a non-numeric label keeps the title. */
function miniEpisodeName(num, title) {
  const m = /^(\d+(?:\.\d+)?)\s*(.*)$/.exec(num || "");
  if (m) return "Episode " + m[1] + (m[2] ? " [" + m[2].trim() + "]" : "");
  return title || num || "Episode";
}

function miniUnique(list) {
  const out = [];
  list.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
  return out;
}

/** "/d/local/1080p/..." or "...[Uncen-480p].mp4" → "1080p" / "480p". */
function miniPathResolution(file) {
  const text = decodeURIComponent(String(file || ""));
  const m = /\/(\d{3,4})p\//i.exec(text) || /[\[\s-](\d{3,4})p\]/i.exec(text);
  return m ? m[1] + "p" : "";
}

/** select.mirror options as {url, server, quality}, in page order. */
function miniEmbeds(doc, provider) {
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
    let server = "";
    if (/streampai\./i.test(src)) server = "Streampai";
    else if (/abyss/i.test(src)) server = "Abyss";
    else if (/mp4upload\./i.test(src)) server = "Mp4Upload";
    else if (isSupportedHost(src)) server = hostOf(src);
    if (!server) {
      console.log("minioppai: server " + label + " dilewati (" + hostOf(src) + ")");
      continue;
    }
    out.push({ url: src, server: server, quality: resolutionOf(label) || (/hq/i.test(label) ? "1080p" : "") });
  }
  return out;
}

/** Mp4Upload links of the download lists; MediaFire and mirrored.to are pages, not files. */
function miniDownloads(html) {
  const out = [];
  const rows = String(html || "").split(/<div class="soraurlx">/).slice(1);
  rows.forEach(function (row) {
    const body = row.split("</div>")[0];
    const quality = resolutionOf(cleanText(stripTags((/<strong>([\s\S]*?)<\/strong>/.exec(body) || [])[1] || "")));
    const re = /<a\s+href="([^"]+)"/g;
    let m;
    while ((m = re.exec(body)) !== null) {
      const link = decodeEntities(m[1]);
      if (/^https?:\/\/(www\.)?mp4upload\.com\//i.test(link)) out.push({ url: link, server: "Mp4Upload", quality: quality });
    }
  });
  return out;
}
