// CA3D (https://ca3d.site, "Chinese Anime 3D") — donghua sub Indo.
//
// A SvelteKit site. Its layout data at /__data.json already carries the whole
// catalogue: every series and movie with its poster, synopsis, airing day,
// status, view count, rating, last update and every episode's links. One
// request serves popular, latest, search and detail; it is cached briefly so
// opening a title does not fetch it again.
//
// The data is in SvelteKit's "devalue" form: a flat array whose objects and
// arrays hold indexes into that same array (-1 means undefined).
//
// An episode's links are lines of "label|embed URL". Hosts (30 Dec 2026):
// OK.ru (read from the embed's public data-options, one .mp4 per quality up to
// 1080p; the app's own okruExtractor only reads `ondemandHls`, which these
// videos do not have), Rumble (rumble.com needs DoH/Private DNS in Indonesia),
// D-Tube, VidHide (morencius), DoodStream (playmogo) and Streamtape, all
// through the shared extractors. Dailymotion (manifest 403 outside its own
// player) is skipped; about one episode in five has only Dailymotion.

const mangayomiSources = [{
  "name": "CA3D (Donghua)",
  "lang": "id",
  "baseUrl": "https://ca3d.site",
  "apiUrl": "",
  "iconUrl": "icons/ca3d.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/ca3d.js",
  "hasCloudflare": false,
  "notes": "Khusus donghua (animasi China 3D) subtitle Indonesia. Video dari OK.ru sampai 1080p, dengan Rumble, D-Tube dan VidHide sebagai cadangan; bisa diunduh lewat tombol unduh Mangayomi. Episode yang hanya punya Dailymotion ditandai \"(Dailymotion)\" dan tidak bisa diputar di aplikasi. Server Rumble butuh DNS Pribadi Android atau DoH aplikasi, karena rumble.com diblokir ISP. Domain bisa berpindah; atur di Pengaturan sumber."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

const CA3D_PAGE = 20;
const CA3D_TTL = 10 * 60 * 1000;
const CA3D_ORDERS = [["Update terbaru", "update"], ["Populer", "popular"], ["Rating", "rating"], ["A-Z", "title"]];
const CA3D_TYPES = [["Semua", ""], ["Series", "series"], ["Movie", "movie"]];
const CA3D_STATUS = [["Semua", ""], ["Ongoing", "Ongoing"], ["Completed", "Completed"]];
const CA3D_DAYS = [["Semua", ""], ["Senin", "Senin"], ["Selasa", "Selasa"], ["Rabu", "Rabu"],
  ["Kamis", "Kamis"], ["Jumat", "Jumat"], ["Sabtu", "Sabtu"], ["Minggu", "Minggu"]];
const CA3D_SERVERS = ["OK.ru", "Rumble", "D-Tube", "VidHide", "DoodStream", "Streamtape"];

// One catalogue per base URL, shared by every call of this extension.
let CA3D_CACHE = { base: "", at: 0, items: null };

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://ca3d.site");
  }

  get supportsLatest() {
    return true;
  }

  /** Every title, from the layout data (cached for a few minutes). */
  async catalogueItems() {
    const base = this.getBaseUrl();
    if (CA3D_CACHE.items && CA3D_CACHE.base === base && Date.now() - CA3D_CACHE.at < CA3D_TTL) {
      return CA3D_CACHE.items;
    }
    const url = base + "/__data.json";
    const res = await this.client.get(url, this.getHeaders(url));
    if (!res || res.statusCode >= 400 || !res.body) {
      throw new Error("CA3D: data situs tidak terbaca (HTTP " + (res && res.statusCode) + "). Coba lagi nanti.");
    }
    let items = null;
    try {
      items = ca3dItems(JSON.parse(String(res.body)));
    } catch (e) {
      console.log("ca3d: data situs rusak: " + e);
    }
    if (!items || !items.length) throw new Error("CA3D: daftar donghua tidak ditemukan di data situs.");
    CA3D_CACHE = { base: base, at: Date.now(), items: items };
    return items;
  }

  // ------------------------------------------------------------- listings

  async getPopular(page) {
    return this.page(await this.filtered({ order: "popular" }), page);
  }

  async getLatestUpdates(page) {
    return this.page(await this.filtered({ order: "update" }), page);
  }

  async search(query, page, filters) {
    const params = ca3dSelected(filters);
    params.query = cleanText(query).toLowerCase();
    return this.page(await this.filtered(params), page);
  }

  async filtered(params) {
    const words = safeString(params.query).split(/\s+/).filter(function (w) { return !!w; });
    const list = (await this.catalogueItems()).filter(function (it) {
      if (params.type && it.type !== params.type) return false;
      if (params.status && it.status !== params.status) return false;
      if (params.day && it.day.split(",").map(function (d) { return d.trim(); }).indexOf(params.day) === -1) return false;
      if (words.length) {
        const hay = it.title.toLowerCase();
        if (!words.every(function (w) { return hay.indexOf(w) !== -1; })) return false;
      }
      return true;
    });
    const order = params.order || "update";
    list.sort(function (a, b) {
      if (order === "popular") return b.views - a.views;
      if (order === "rating") return b.rating - a.rating;
      if (order === "title") return a.title.localeCompare(b.title);
      return b.lastUpdated - a.lastUpdated;
    });
    return list;
  }

  page(list, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const self = this;
    return {
      list: list.slice((n - 1) * CA3D_PAGE, n * CA3D_PAGE).map(function (it) {
        return self.item(it.title, it.image, "/synopsis/" + it.id);
      }),
      hasNextPage: list.length > n * CA3D_PAGE,
    };
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const id = ca3dIdOf(url);
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const it = (await this.catalogueItems()).filter(function (x) { return x.id === id; })[0];
    if (!it) {
      console.log("ca3d: donghua tidak ditemukan: " + url);
      return empty;
    }
    const link = "/synopsis/" + it.id;
    const info = [];
    if (it.day) info.push("Tayang: " + it.day.split(",").join(", "));
    if (it.rating) info.push("Rating: " + it.rating);
    const description = cleanText(it.synopsis) + (info.length ? "\n\n" + info.join(" · ") : "");
    const episodes = [];
    it.episodes.forEach(function (ep) {
      const links = ca3dLinks(ep.links);
      if (!links.length) return;
      const playable = links.some(function (l) { return !!l.server; });
      const label = /^\d+(\.\d+)?$/.test(ep.ep) ? "Episode " + ep.ep.replace(/^0+(?=\d)/, "") : (ep.title || "Episode " + ep.ep);
      episodes.push({
        name: label + (playable ? "" : " (Dailymotion)"),
        url: link + "#ep=" + encodeQuery(ep.ep),
        dateUpload: "",
        scanlator: "",
      });
    });
    episodes.reverse();
    const detail = {
      name: it.title,
      imageUrl: it.image,
      link: link,
      description: description,
      author: "",
      artist: "",
      genre: [it.type === "movie" ? "Movie" : "Series"],
      episodes: episodes,
    };
    if (/ongoing/i.test(it.status)) detail.status = 0;
    else if (/completed/i.test(it.status)) detail.status = 1;
    return detail;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const raw = safeString(url);
    const marker = raw.indexOf("#ep=");
    if (marker === -1) throw new Error("CA3D: alamat episode tidak dikenali (" + raw + ").");
    let epKey = raw.slice(marker + 4);
    try { epKey = decodeURIComponent(epKey); } catch (e) { /* keep as is */ }
    const id = ca3dIdOf(raw.slice(0, marker));
    const it = (await this.catalogueItems()).filter(function (x) { return x.id === id; })[0];
    const ep = it && it.episodes.filter(function (e) { return e.ep === epKey; })[0];
    if (!ep) throw new Error("CA3D: episode ini tidak ada lagi di situs.");

    const links = ca3dLinks(ep.links);
    const usable = links.filter(function (l) { return !!l.server; });
    if (!usable.length) {
      throw new Error("CA3D: episode ini hanya tersedia di Dailymotion, yang tidak bisa diputar di aplikasi. " +
        "Buka lewat tombol WebView untuk menontonnya di situs.");
    }
    const self = this;
    const pageUrl = this.getBaseUrl() + "/";
    const found = await this.mapLimit(usable, 4, async function (l) {
      let videos = [];
      try {
        if (l.server === "OK.ru") videos = await self.okru(l.url);
        else videos = (await extractByHost(self, l.url, pageUrl, l.quality, "")).videos || [];
      } catch (e) {
        console.log("ca3d: " + l.server + " gagal: " + e);
        videos = [];
      }
      if (!videos.length) console.log("ca3d: " + l.server + " tidak menghasilkan stream");
      return videos.map(function (video) {
        video.server = l.server;
        video.quality = qualityLabel(resolutionOf(video.quality) || l.quality, l.server, l.note);
        return video;
      });
    });
    const videos = [];
    found.forEach(function (list) { (list || []).forEach(function (v) { videos.push(v); }); });
    if (!videos.length) {
      throw new Error("CA3D: tidak ada server yang bisa diputar (" +
        usable.map(function (l) { return l.server; }).join(", ") + "). Coba lagi nanti atau buka lewat WebView.");
    }
    return sortVideos(videos, this.preferredQualities(), this.preferredServers());
  }

  /**
   * OK.ru's embed page carries its player config in `data-options`: a JSON
   * object whose flashvars.metadata (itself JSON) lists one .mp4 per quality.
   * This is the public data the OK.ru player reads. The files have no
   * extension in their path, so each gets an originalUrl ending in .mp4 for
   * Mangayomi's download picker; that address is a hint and is never fetched.
   */
  async okru(embedUrl) {
    const url = /^\/\//.test(embedUrl) ? "https:" + embedUrl : embedUrl;
    // OK.ru now and then answers an embed with an empty page; one retry
    // recovers it. A real removal carries a notice, which is not retried.
    let html = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        html = await this.fetch(url, this.headersFor(this.getBaseUrl() + "/"));
      } catch (e) {
        console.log("ca3d: OK.ru gagal dimuat: " + e);
        html = "";
      }
      if (/data-options=/.test(html) || /заблокирован|удален|blocked|removed/i.test(html)) break;
    }
    const headers = this.headersFor("https://ok.ru/");
    return ca3dOkruVideos(html).map(function (v) {
      return {
        url: v.url,
        originalUrl: safeString(v.url).replace(/[?#].*$/, "").replace(/\/+$/, "") + "/ca3d-" + v.quality + ".mp4",
        quality: v.quality,
        headers: headers,
      };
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
      select("order", "Urutkan", CA3D_ORDERS),
      select("type", "Tipe", CA3D_TYPES),
      select("status", "Status", CA3D_STATUS),
      select("day", "Hari tayang", CA3D_DAYS),
      { type_name: "HeaderFilter", type: "note", name: "Filter juga berlaku saat mencari dengan kata kunci." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(CA3D_SERVERS);
  }
}

function ca3dSelected(filters) {
  const out = { order: "update", type: "", status: "", day: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type || !(filter.type in out)) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  if (!out.order) out.order = "update";
  return out;
}

function ca3dIdOf(url) {
  return safeString((/synopsis\/(\d+)/.exec(safeString(url)) || [])[1]);
}

/**
 * The titles of a SvelteKit __data.json, as plain objects. Each node's data is
 * a devalue array; the one whose root has "donghua" holds the catalogue.
 */
function ca3dItems(payload) {
  const nodes = (payload && payload.nodes) || [];
  for (let n = 0; n < nodes.length; n++) {
    const data = nodes[n] && nodes[n].data;
    if (!Array.isArray(data) || !data.length || !data[0] || typeof data[0] !== "object") continue;
    if (!("donghua" in data[0])) continue;
    const value = function (i, depth) {
      if (typeof i !== "number" || i < 0 || i >= data.length || depth > 8) return undefined;
      const x = data[i];
      if (Array.isArray(x)) return x.map(function (j) { return value(j, depth + 1); });
      if (x && typeof x === "object") {
        const o = {};
        Object.keys(x).forEach(function (k) { o[k] = value(x[k], depth + 1); });
        return o;
      }
      return x;
    };
    const list = value(data[0].donghua, 0) || [];
    return list.filter(function (it) { return it && it.id && it.title; }).map(function (it) {
      return {
        id: safeString(it.id),
        title: cleanText(it.title),
        type: safeString(it.type) || "series",
        image: safeString(it.image),
        synopsis: safeString(it.synopsis),
        day: safeString(it.day),
        status: safeString(it.status),
        views: Number(it.views) || 0,
        rating: Number(it.rating) || 0,
        lastUpdated: Number(it.lastUpdated) || 0,
        episodes: (it.episodes || []).filter(function (e) { return e && e.ep != null; }).map(function (e) {
          return { ep: safeString(e.ep), title: safeString(e.title), links: safeString(e.url || e.video) };
        }),
      };
    });
  }
  return [];
}

/** "label|URL" lines as {url, server, quality, note}; server "" for Dailymotion and unknown hosts. */
function ca3dLinks(text) {
  const out = [];
  const seen = {};
  safeString(text).split(/\r?\n/).forEach(function (line) {
    const bar = line.indexOf("|");
    if (bar === -1) return;
    const label = cleanText(line.slice(0, bar));
    let url = cleanText(line.slice(bar + 1));
    if (!/^(https?:)?\/\//i.test(url)) return;
    if (/^\/\//.test(url)) url = "https:" + url;
    if (seen[url]) return;
    seen[url] = true;
    let server = "";
    if (/(^|\/\/|\.)ok\.ru\/videoembed\//i.test(url)) server = "OK.ru";
    else if (/dailymotion\./i.test(url)) server = "";
    else if (/rumble\.com\/embed\//i.test(url)) server = "Rumble";
    else if (/d\.tube\//i.test(url)) server = "D-Tube";
    else if (/morencius\.|vidhide|minochinos\.|bingezove\./i.test(url)) server = "VidHide";
    else if (/playmogo\.|plamogo\.|my3cloud\.|dood/i.test(url)) server = "DoodStream";
    else if (/streamtape\.|strtape\./i.test(url)) server = "Streamtape";
    const note = /en-?id|eng-?id/i.test(label) ? "Sub EN-ID" : /sub ai/i.test(label) ? "Sub AI" : "";
    out.push({ url: url, server: server, quality: resolutionOf(label) || (/4k/i.test(label) ? "2160p" : ""), note: note });
  });
  return out;
}

const CA3D_OKRU_QUALITY = { full: "1080p", hd: "720p", sd: "480p", low: "360p", quad: "1440p", ultra: "2160p" };

/** `[{url, quality}]` from an OK.ru embed page, best first; 144p/240p are left out. */
function ca3dOkruVideos(html) {
  const attr = /data-options="([^"]+)"/.exec(safeString(html));
  if (!attr) {
    console.log("ca3d: video OK.ru tidak tersedia (dihapus atau diblokir OK.ru)");
    return [];
  }
  let meta = null;
  try {
    const options = JSON.parse(decodeEntities(attr[1]));
    const raw = options && options.flashvars && options.flashvars.metadata;
    meta = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (e) {
    console.log("ca3d: data OK.ru tidak terbaca: " + e);
    return [];
  }
  const out = [];
  ((meta && meta.videos) || []).forEach(function (v) {
    const quality = CA3D_OKRU_QUALITY[v && v.name];
    if (quality && v.url) out.push({ url: v.url, quality: quality });
  });
  out.sort(function (a, b) { return parseInt(b.quality, 10) - parseInt(a.quality, 10); });
  return out;
}
