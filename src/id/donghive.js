// Donghive (https://donghive.vip) — donghua (Chinese animation) only. The
// site was Donghub until 2026 (its logo file is still "Donghub-Baru").
//
// WordPress, theme "animestream" (Themesia), the same layout as Anichin, so
// this source is Anichin's with the site's own genres and servers:
//   - catalogue /anime/?order=&status=&type=&genre[]=, paginated with &page=N
//     and a "Next" (div.hpage a.r) link; search ?s= paginates as /page/N/.
//   - series /anime/<slug>/, episodes /<slug>-episode-N-subtitle-indonesia/.
//   - an episode page lists servers in select.mirror; each option value is a
//     base64 <iframe>.
//
// Servers (30 recent episodes, 22 Dec 2026): Dailymotion 27, D-Tube 17,
// VidHide (morencius) 15, Odysee 10, OK.ru 6, Mega 3. D-Tube (360p/720p HLS),
// VidHide, OK.ru (up to 1080p .mp4), Filemoon and DoodStream are used;
// Dailymotion (manifest 403 outside its own player), Odysee (401 for every
// file) and Mega are skipped.

const mangayomiSources = [{
  "name": "Donghive (Donghua)",
  "lang": "id",
  "baseUrl": "https://donghive.vip",
  "apiUrl": "",
  "iconUrl": "icons/donghive.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/donghive.js",
  "hasCloudflare": true,
  "notes": "Khusus donghua (animasi China) subtitle Indonesia, dari Donghive (dulu Donghub). Video dari D-Tube (360p/720p), VidHide, dan OK.ru (sampai 1080p). Server Dailymotion yang paling banyak dipakai situs tidak bisa diputar di luar pemutar Dailymotion, jadi episode yang hanya punya Dailymotion tidak bisa diputar."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

const DONGHIVE_GENRES = [
  ["2D", "2d"],
  ["Action", "action"],
  ["Adventure", "adventure"],
  ["Cheat System", "cheat-system"],
  ["Comedy", "comedy"],
  ["Cultivation", "cultivation"],
  ["Demons", "demons"],
  ["Drama", "drama"],
  ["Fantasy", "fantasy"],
  ["Game", "game"],
  ["Game World", "game-world"],
  ["Historical", "historical"],
  ["Horor", "horor"],
  ["Isekai", "isekai"],
  ["Martial Arts", "martial-arts"],
  ["Mystery", "mystery"],
  ["OP-MC", "op-mc"],
  ["Psychological", "psychological"],
  ["Reincarnation", "reincarnation"],
  ["Romance", "romance"],
  ["Sci-fi", "sci-fi"],
  ["Super Power", "super-power"],
  ["Supranatural", "supranatural"],
  ["Urban Fantasy", "urban-fantasy"],
  ["War", "war"],
  ["Wuxia", "wuxia"],
];
const DONGHIVE_ORDERS = [["Baru diperbarui", "update"], ["Terpopuler", "popular"],
  ["Baru ditambahkan", "latest"], ["Rating tertinggi", "rating"], ["Judul A-Z", "title"], ["Judul Z-A", "titlereverse"]];
const DONGHIVE_STATUS = [["Semua", ""], ["Ongoing", "ongoing"], ["Completed", "completed"],
  ["Upcoming", "upcoming"], ["Hiatus", "hiatus"]];
const DONGHIVE_TYPES = [["Semua", ""], ["TV", "tv"], ["ONA", "ona"], ["Movie", "movie"],
  ["Special", "special"], ["OVA", "ova"], ["BD", "bd"]];
const DONGHIVE_SERVERS = ["OK.ru", "D-Tube", "VidHide", "Rumble", "Streamruby", "Filemoon", "Abyss", "DoodStream"];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://donghive.vip");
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
      console.log("donghive: gagal memuat " + url);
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
    return this.catalogue(donghiveSelected(filters), page);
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
    const next = doc.selectFirst("div.hpage a.r[href]") || doc.selectFirst(".pagination a.next[href]");
    return { list: list, hasNextPage: !!(next && next.attr("href")) };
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
      console.log("donghive: detail tidak ditemukan: " + seriesUrl);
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
    const detail = {
      name: name,
      imageUrl: this.absolute(doc.selectFirst("div.thumb img").attr("src")),
      link: this.relativize(seriesUrl),
      description: cleanText(decodeEntities(doc.selectFirst("div.entry-content[itemprop=description]").text)),
      author: info.studio || "",
      artist: "",
      genre: genres,
      episodes: this.episodesOf(doc),
    };
    if (/ongoing/i.test(info.status)) detail.status = 0;
    else if (/completed/i.test(info.status)) detail.status = 1;
    else if (/hiatus/i.test(info.status)) detail.status = 2;
    return detail;
  }

  /** A series URL as given; an episode URL resolved through its "Semua Episode" link. */
  async seriesUrlOf(url) {
    if (!/-episode-/i.test(pathOf(url))) return url;
    const episode = await this.pageDoc(url);
    if (!episode) return "";
    const anchor = episode.selectFirst("div.nvs.nvsc a[href]") || episode.selectFirst("span.year a[href]");
    const href = anchor.attr("href") || anchor.getHref;
    if (href) return this.resolve(href);
    console.log("donghive: tautan seri tidak ditemukan di " + url);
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
        name: /^\d+(\.\d+)?$/.test(num) ? "Episode " + num : title || num || "Episode",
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
    const doc = await this.pageDoc(pageUrl);
    if (!doc) return [];

    const embeds = donghiveEmbeds(doc, this);
    const results = [];
    const tried = [];
    const self = this;
    // Servers are resolved four at a time, in page order. DoodStream only
    // runs when nothing else played: from Indonesia its host usually answers
    // with a Cloudflare challenge.
    const resolve = async function (list) {
      const found = await self.mapLimit(list, 4, async function (embed) {
        tried.push(embed.server);
        let videos = [];
        try {
          if (embed.server === "OK.ru") {
            videos = await self.okru(embed.url);
          } else if (isSupportedHost(embed.url)) {
            videos = (await extractByHost(self, embed.url, pageUrl, "", "Hardsub ID")).videos;
          }
        } catch (e) {
          console.log("donghive: " + embed.server + " gagal: " + e);
          videos = [];
        }
        if (!videos.length) console.log("donghive: " + embed.server + " tidak menghasilkan stream");
        return videos.map(function (video) {
          video.server = embed.server;
          video.quality = qualityLabel(resolutionOf(video.quality), embed.server, "Sub Indo");
          video.url = donghiveDownloadableAbyss(video.url);
          return video;
        });
      });
      found.forEach(function (videos) {
        (videos || []).forEach(function (video) { results.push(video); });
      });
    };
    await resolve(embeds.filter(function (e) { return e.server !== "DoodStream"; }));
    if (!results.length) await resolve(embeds.filter(function (e) { return e.server === "DoodStream"; }));
    if (!results.length) {
      const state = donghiveMirrorState(doc);
      if (!tried.length && state.dailymotion && state.pending) {
        throw new Error("Donghive: episode ini baru tersedia di Dailymotion, yang tidak bisa diputar di luar " +
          "pemutar Dailymotion. Server lain (" + state.pending + ") masih \"Video Not Available\" di situs; " +
          "biasanya menyusul, coba lagi nanti.");
      }
      throw new Error("Donghive: tidak ada server yang bisa diputar" +
        (tried.length ? " (" + tried.join(", ") + ")" : state.dailymotion ? " (hanya Dailymotion)" : "") + ".");
    }
    await this.mapLimit(results, 3, function (video) {
      return self.followAbyssRedirect(video);
    });
    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  /**
   * OK.ru's embed page carries its player config in `data-options`: a JSON
   * object whose flashvars.metadata (itself JSON) lists one .mp4 per quality.
   * This is the public data the OK.ru player reads. The files have no
   * extension in their path (`https://<host>/?expires=...`), so each gets an
   * originalUrl ending in .mp4: Mangayomi downloads `url` when `url` or
   * `originalUrl` looks like a video file, and reads originalUrl only for local
   * playback, so that address is a hint and is never fetched.
   */
  async okru(embedUrl) {
    const url = /^\/\//.test(embedUrl) ? "https:" + embedUrl : embedUrl;
    // OK.ru now and then answers an embed with an empty page (seen on the
    // second of two back-to-back embeds, 26 Nov 2026); one retry recovers it.
    // A real removal carries a notice ("заблокировано"), which is not retried.
    let html = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        html = await this.fetch(url, this.headersFor(this.getBaseUrl() + "/"));
      } catch (e) {
        console.log("donghive: OK.ru gagal dimuat: " + e);
        html = "";
      }
      if (/data-options=/.test(html) || /заблокирован|удален|blocked|removed/i.test(html)) break;
    }
    const videos = okruVideos(html);
    const headers = this.headersFor("https://ok.ru/");
    return videos.map(function (v) {
      return {
        url: v.url,
        originalUrl: safeString(v.url).replace(/[?#].*$/, "").replace(/\/+$/, "") + "/donghive-" + v.quality + ".mp4",
        quality: v.quality,
        headers: headers,
      };
    });
  }

  /**
   * Same fix as Oploverz 0.2.5: an Abyss /sora/ URL answers with a 302 to an
   * edge that only serves the file when Referer is the player page, and the
   * app's downloader rewrites Referer on redirect (403). Hand over the edge URL
   * itself. The app's default rhttp client ignores followRedirects:false, so the
   * Dart client is required; Range keeps a followed redirect small.
   */
  async followAbyssRedirect(video) {
    if (!/\/sora\/\d+\//.test(safeString(video.url))) return;
    try {
      const client = new Client({ useDartHttpClient: true, followRedirects: false });
      const headers = mergeHeaders(video.headers || {}, { Range: "bytes=0-0" });
      const res = await client.get(video.url, headers);
      const loc = safeString(res && res.headers && (res.headers.location || res.headers.Location));
      if (res && res.statusCode >= 300 && res.statusCode < 400 && loc) {
        video.url = donghiveDownloadableAbyss(resolveUrl(video.url, loc));
      }
    } catch (e) {
      console.log("donghive: redirect Abyss gagal dibaca: " + e);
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
      select("order", "Urutkan", DONGHIVE_ORDERS),
      select("status", "Status", DONGHIVE_STATUS),
      select("type", "Tipe", DONGHIVE_TYPES),
      select("genre", "Genre", [["Semua", ""]].concat(DONGHIVE_GENRES)),
      { type_name: "HeaderFilter", type: "note", name: "Filter diabaikan saat mencari dengan kata kunci." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(DONGHIVE_SERVERS);
  }
}

function donghiveSelected(filters) {
  const out = { order: "update", status: "", type: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type || !(filter.type in out)) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  if (!out.order) out.order = "update";
  return out;
}

/**
 * New episodes often list every server but fill in only Dailymotion at first;
 * the rest carry a "Video Not Available" notice instead of an <iframe>.
 * Returns whether Dailymotion is there and the names still pending.
 */
function donghiveMirrorState(doc) {
  const out = { dailymotion: false, pending: "" };
  const pending = [];
  (doc.select("select.mirror option") || []).forEach(function (option) {
    const value = safeString(option.attr("value"));
    if (!value) return;
    let html = "";
    try {
      html = b64Decode(value);
    } catch (_) {
      return;
    }
    if (/dailymotion\./i.test(html)) out.dailymotion = true;
    else if (/not\s+avail/i.test(html)) pending.push(cleanText(option.text));
  });
  out.pending = pending.join(", ");
  return out;
}

/** select.mirror options as {url, server}, one per supported host, in page order. */
function donghiveEmbeds(doc, provider) {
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
    const src = decodeEntities(safeString((/src=["']([^"']+)["']/i.exec(iframe) || [])[1]));
    if (!src || seen[src]) continue;
    seen[src] = true;
    const server = donghiveServer(src);
    if (!server) {
      console.log("donghive: server " + cleanText(options[i].text) + " dilewati (" + hostOf(src.replace(/^\/\//, "https://")) + ")");
      continue;
    }
    out.push({ url: provider.resolve(src.replace(/^\/\//, "https://")), server: server });
  }
  return out;
}

function donghiveServer(src) {
  if (/(^|\/\/|\.)ok\.ru\/videoembed\//i.test(src)) return "OK.ru";
  if (/rumble\.com\/embed\//i.test(src)) return "Rumble";
  if (/(?:^|\/\/|\.)d\.tube\/?[^\s]*[?&]v=/i.test(src)) return "D-Tube";
  if (/streamruby\.|rubystm\.|rubyvidhub\.|nuvorel\./i.test(src)) return "Streamruby";
  if (/abyssplayer\./i.test(src)) return "Abyss";
  if (/vidhide|vidhidepro|vidhidevip|odvidhide|filelions|morencius\.|minochinos\.|bingezove\./i.test(src)) return "VidHide";
  if (/filemoon\./i.test(src)) return "Filemoon";
  if (/playmogo\.|plamogo\.|my3cloud\.|dood/i.test(src)) return "DoodStream";
  return "";
}

const OKRU_QUALITY = { full: "1080p", hd: "720p", sd: "480p", low: "360p", quad: "1440p", ultra: "2160p" };

/** `[{url, quality}]` from an OK.ru embed page, best first; 144p/240p are left out. */
function okruVideos(html) {
  const attr = /data-options="([^"]+)"/.exec(safeString(html));
  if (!attr) {
    // Older uploads get pulled for copyright; OK.ru then serves a notice page.
    console.log("donghive: video OK.ru tidak tersedia (dihapus atau diblokir OK.ru)");
    return [];
  }
  let meta = null;
  try {
    const options = JSON.parse(decodeEntities(attr[1]));
    const raw = options && options.flashvars && options.flashvars.metadata;
    meta = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (e) {
    console.log("donghive: data OK.ru tidak terbaca: " + e);
    return [];
  }
  const out = [];
  ((meta && meta.videos) || []).forEach(function (v) {
    const quality = OKRU_QUALITY[v && v.name];
    if (quality && v.url) out.push({ url: v.url, quality: quality });
  });
  out.sort(function (a, b) { return parseInt(b.quality, 10) - parseInt(a.quality, 10); });
  return out;
}

/**
 * Mangayomi's downloader only takes a URL whose path ends in a video extension;
 * Abyss's `/sora/<size>/<token>` has none. The CDN serves the same file at
 * `<token>.mp4` (verified for Oploverz, 20 Nov 2026).
 */
function donghiveDownloadableAbyss(url) {
  const value = safeString(url);
  const m = /^(https?:\/\/[^/?#]+\/sora\/\d+\/[^/?#]+?)((?:[?#].*)?)$/i.exec(value);
  if (!m || /\.mp4$/i.test(m[1])) return value;
  return m[1] + ".mp4" + m[2];
}
