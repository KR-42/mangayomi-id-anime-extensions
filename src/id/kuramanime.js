// Kuramanime (https://v21.kuramanime.bet; kuramanime.bet redirects to the
// current vNN subdomain) — Laravel, server-rendered.
//
//   - lists: /anime?order_by=<o>&page=N, /anime?search=<q>&order_by=..,
//     /quick/{ongoing,finished,movie}?order_by=.., /properties/genre/<g>?..:
//     18 cards per page in #animeList .filter__gallery > a (image in
//     .set-bg[data-setbg], title in h5). /quick/ongoing links each card to its
//     latest episode (/anime/<id>/<slug>/episode/<n>).
//   - series /anime/<id>/<slug>: .anime__details__title h3, #synopsisField,
//     the .anime__details__widget facts (Tipe, Status, Genre, Studio, ...),
//     and the episode list as the HTML of a#episodeLists's popover
//     (data-content): "Pilihan Cepat" links to the first and the latest
//     episode, then 13 episodes per page with a ?page=N link. Episodes are
//     numbered 1..latest without gaps, so a paged list is rebuilt from that
//     range instead of fetching every page.
//   - videos: the episode page's own player fills <video><source size=..>
//     (Kuramadrive, MP4 720p/480p/360p on Cloudflare R2, signed for 14 hours,
//     no headers needed) through the site's own scripts and tokens. Those are
//     not reimplemented here: the page is opened in the app's WebView and the
//     sources are read once its player has set itself up.
//
// The domain is blocked by Indonesian ISPs: the app (and its WebView) needs
// Private DNS / DoH to reach it.

const mangayomiSources = [{
  "name": "Kuramanime",
  "lang": "id",
  "baseUrl": "https://v21.kuramanime.bet",
  "apiUrl": "",
  "iconUrl": "icons/kuramanime.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.0",
  "pkgPath": "anime/src/id/kuramanime.js",
  "hasCloudflare": false,
  "notes": "Katalog besar (sekitar 3.900 judul). Video dari server Kuramadrive berupa file MP4 langsung (360p, 480p, 720p) yang dibaca dari pemutar situs lewat WebView aplikasi, jadi membuka episode butuh beberapa detik dan bisa diunduh. Domain Kuramanime diblokir ISP: aktifkan DNS Pribadi (mis. dns.google atau one.one.one.one) di Android. Katalog bisa disaring menurut urutan, kategori, dan genre."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's /properties/genre list, without its adult-only entries.
const KURAMA_GENRES = [
  ["Action", "action"], ["Adult Cast", "adult-cast"], ["Adventure", "adventure"],
  ["Anthropomorphic", "anthropomorphic"], ["Avant Garde", "avant-garde"], ["Award Winning", "award-winning"],
  ["Boys Love", "boys-love"], ["CGDCT", "cgdct"], ["Childcare", "childcare"], ["Combat Sports", "combat-sports"],
  ["Comedy", "comedy"], ["Crossdressing", "crossdressing"], ["Delinquents", "delinquents"],
  ["Detective", "detective"], ["Drama", "drama"], ["Ecchi", "ecchi"], ["Educational", "educational"],
  ["Fantasy", "fantasy"], ["Gag Humor", "gag-humor"], ["Girls Love", "girls-love"], ["Gore", "gore"],
  ["Gourmet", "gourmet"], ["Harem", "harem"], ["High Stakes Game", "high-stakes-game"],
  ["Historical", "historical"], ["Horror", "horror"], ["Idols (Female)", "idols-female"],
  ["Idols (Male)", "idols-male"], ["Isekai", "isekai"], ["Iyashikei", "iyashikei"], ["Josei", "josei"],
  ["Kids", "kids"], ["Love Polygon", "love-polygon"], ["Love Status Quo", "love-status-quo"],
  ["Magical Sex Shift", "magical-sex-shift"], ["Mahou Shoujo", "mahou-shoujo"], ["Martial Arts", "martial-arts"],
  ["Mecha", "mecha"], ["Medical", "medical"], ["Military", "military"], ["Music", "music"],
  ["Mystery", "mystery"], ["Mythology", "mythology"], ["Organized Crime", "organized-crime"],
  ["Otaku Culture", "otaku-culture"], ["Parody", "parody"], ["Performing Arts", "performing-arts"],
  ["Pets", "pets"], ["Psychological", "psychological"], ["Racing", "racing"], ["Reincarnation", "reincarnation"],
  ["Reverse Harem", "reverse-harem"], ["Romance", "romance"], ["Romantic Subtext", "romantic-subtext"],
  ["Samurai", "samurai"], ["School", "school"], ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shoujo", "shoujo"],
  ["Shounen", "shounen"], ["Showbiz", "showbiz"], ["Slice of Life", "slice-of-life"], ["Space", "space"],
  ["Sports", "sports"], ["Strategy Game", "strategy-game"], ["Super Power", "super-power"],
  ["Supernatural", "supernatural"], ["Survival", "survival"], ["Suspense", "suspense"],
  ["Team Sports", "team-sports"], ["Time Travel", "time-travel"], ["Urban Fantasy", "urban-fantasy"],
  ["Vampire", "vampire"], ["Video Game", "video-game"], ["Villainess", "villainess"],
  ["Visual Arts", "visual-arts"], ["Workplace", "workplace"],
];
const KURAMA_SERVERS = ["Kuramadrive"];
const KURAMA_WEBVIEW_SECONDS = 25;

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://v21.kuramanime.bet");
  }

  get supportsLatest() {
    return true;
  }

  // ------------------------------------------------------------- listings

  async getPopular(page) {
    return this.listing("/anime", "most_viewed", page, "");
  }

  async getLatestUpdates(page) {
    return this.listing("/anime", "updated", page, "");
  }

  async search(query, page, filters) {
    const chosen = kuramaSelected(filters);
    const text = cleanText(query);
    if (text) return this.listing("/anime", chosen.order || "latest", page, text);
    let path = "/anime";
    if (chosen.genre) path = "/properties/genre/" + chosen.genre;
    else if (chosen.category) path = "/quick/" + chosen.category;
    return this.listing(path, chosen.order || "updated", page, "");
  }

  /** One page of a card list. */
  async listing(path, order, page, query) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const params = [];
    if (query) params.push("search=" + encodeQuery(query));
    params.push("order_by=" + encodeQuery(order));
    params.push("page=" + n);
    const doc = await this.fetchDoc(this.resolve(path + "?" + params.join("&")));
    if (!doc) return this.emptyPage();
    const list = this.cardsOf(doc);
    const next = (doc.select(".product__pagination a[href*='page=" + (n + 1) + "']") || []).length > 0;
    return { list: list, hasNextPage: next && list.length > 0 };
  }

  /**
   * #animeList cards, as series links (an ongoing card points at an
   * episode). The site serves two layouts by User-Agent: desktop
   * .product__item cards (title in .product__item__text h5) and the mobile
   * .filter__gallery anchors (title in the anchor's h5).
   */
  cardsOf(doc) {
    const seen = {};
    const out = [];
    const add = function (href, name, bg) {
      const series = kuramaSeriesPath(href);
      if (!series || !name || seen[series]) return;
      seen[series] = true;
      out.push(this.item(name, bg ? safeString(bg.attr("data-setbg")) : "", series));
    }.bind(this);
    (doc.select("#animeList .product__item") || []).forEach(function (card) {
      const heading = card.selectFirst(".product__item__text h5") || card.selectFirst("h5");
      const link = (heading && heading.selectFirst("a")) || card.selectFirst("a[href*='/anime/']");
      add(safeString(link && link.attr("href")), cleanText(heading ? heading.text : ""), card.selectFirst("[data-setbg]"));
    });
    (doc.select("#animeList .filter__gallery > a") || []).forEach(function (a) {
      const heading = a.selectFirst("h5");
      add(safeString(a.attr("href")), cleanText(heading ? heading.text : ""), a.selectFirst("[data-setbg]"));
    });
    return out;
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const series = kuramaSeriesPath(this.relativize(this.resolve(url)));
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    if (!series) return empty;
    const doc = await this.fetchDoc(this.resolve(series));
    if (!doc) {
      console.log("kuramanime: halaman anime gagal dimuat: " + series);
      return empty;
    }
    const h3 = doc.selectFirst(".anime__details__title h3");
    const name = cleanText(h3 ? h3.text : "");
    if (!name) return empty;
    const alt = doc.selectFirst(".anime__details__title span:not(.text-danger)") ||
      doc.selectFirst(".anime__details__title > span");

    const facts = {};
    const genres = [];
    (doc.select(".anime__details__widget li") || []).forEach(function (li) {
      const keyNode = li.selectFirst(".col-3 span") || li.selectFirst("span");
      const valueNode = li.selectFirst(".col-9");
      const key = cleanText(keyNode ? keyNode.text : "").replace(/:$/, "");
      if (!key || !valueNode || facts[key]) return;
      const links = (valueNode.select("a") || []).map(function (a) {
        return cleanText(a.text).replace(/,$/, "");
      }).filter(Boolean);
      facts[key] = links.length ? links.join(", ").replace(/s\/d,\s*/, "s/d ") : cleanText(valueNode.text);
      if (/^(Genre|Tema|Demografis)$/.test(key)) {
        links.forEach(function (g) { if (genres.indexOf(g) === -1) genres.push(g); });
      }
    });
    const synopsisNode = doc.selectFirst("#synopsisField");
    const synopsis = cleanText(synopsisNode ? synopsisNode.text : "")
      .replace(/\s*Catatan: Sinopsis diterjemahkan secara otomatis.*$/i, "");
    const info = [];
    const altName = cleanText(alt ? alt.text : "");
    if (altName) info.push("Judul lain: " + altName);
    ["Tipe", "Episode", "Tayang", "Musim", "Durasi", "Skor"].forEach(function (key) {
      if (facts[key] && facts[key] !== "?") info.push(key + ": " + facts[key]);
    });
    const pic = doc.selectFirst(".anime__details__pic[data-setbg]") || doc.selectFirst("[class*='anime__details__pic'][data-setbg]");

    const detail = {
      name: name,
      imageUrl: pic ? safeString(pic.attr("data-setbg")) : "",
      link: series,
      description: [synopsis, info.join(" · ")].filter(Boolean).join("\n\n"),
      author: facts.Studio && facts.Studio !== "?" ? facts.Studio : "",
      artist: "",
      genre: genres,
      episodes: kuramaEpisodes(doc, series),
    };
    const status = safeString(facts.Status).toLowerCase();
    if (/sedang tayang|ongoing/.test(status)) detail.status = 0;
    else if (/selesai|finished|tamat/.test(status)) detail.status = 1;
    if (!detail.episodes.length) console.log("kuramanime: daftar episode kosong: " + series);
    return detail;
  }

  // --------------------------------------------------------------- videos

  /**
   * The episode page's own player, read in the app's WebView once its
   * scripts have filled <video> with one <source size="720"> per quality.
   */
  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const script = "(function(){var n=0;var t=setInterval(function(){n++;var out='';" +
      "try{var s=[].slice.call(document.querySelectorAll('video source[src]'));" +
      "if(!s.length){var v=document.querySelector('video[src]');if(v){s=[v];}}" +
      "var list=s.map(function(x){return{file:x.src||'',size:x.getAttribute('size')||'',type:x.getAttribute('type')||''};})" +
      ".filter(function(x){return /^https?:/i.test(x.file);});" +
      "if(list.length){out=JSON.stringify(list);}}catch(e){}" +
      "if(out||n>=" + (KURAMA_WEBVIEW_SECONDS * 4 - 8) + "){clearInterval(t);" +
      "window.flutter_inappwebview.callHandler('setResponse',out||'[]');}},250);})();";
    let sources = [];
    try {
      const raw = safeString(await evaluateJavascriptViaWebview(pageUrl,
        { Referer: this.getBaseUrl() + "/" }, [script], KURAMA_WEBVIEW_SECONDS));
      sources = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.log("kuramanime: halaman episode gagal dibuka di WebView: " + e);
      sources = [];
    }
    sources = Array.isArray(sources) ? sources : [];
    const seen = {};
    const videos = [];
    const headers = { "User-Agent": this.userAgent() };
    sources.forEach(function (source) {
      const file = safeString(source && source.file);
      if (!/^https?:\/\//i.test(file) || seen[file]) return;
      seen[file] = true;
      const resolution = resolutionOf(safeString(source.size) ? source.size + "p" : "") || resolutionOf(file);
      const video = {
        url: file,
        originalUrl: file,
        quality: qualityLabel(resolution, "Kuramadrive", ""),
        server: "Kuramadrive",
        headers: headers,
      };
      // The R2 object path has no extension; without one the app would not
      // offer the download (see nontonanimeid.js).
      if (!/\.(mp4|mkv|webm|m3u8)(?:[?#]|$)/i.test(file.replace(/[?#].*$/, ""))) {
        video.originalUrl = file.replace(/[?#].*$/, "").replace(/\/+$/, "") +
          "/kuramanime-" + (resolution || "video") + ".mp4";
      }
      videos.push(video);
    });
    if (!videos.length) {
      throw new Error("Kuramanime: video tidak muncul di pemutar situs. Pastikan DNS Pribadi aktif " +
        "(domain Kuramanime diblokir ISP), lalu coba lagi atau buka episodenya lewat WebView.");
    }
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
      { type_name: "HeaderFilter", name: "Kategori dan genre berlaku tanpa kata kunci; genre mengalahkan kategori." },
      select("order", "Urutkan", [["Bawaan", ""], ["Terupdate", "updated"], ["Terbaru", "latest"],
        ["Terpopuler", "most_viewed"], ["Teratas", "popular"], ["A-Z", "ascending"], ["Z-A", "descending"],
        ["Terlama", "oldest"]]),
      select("category", "Kategori", [["Semua", ""], ["Sedang tayang", "ongoing"], ["Selesai tayang", "finished"],
        ["Film", "movie"]]),
      select("genre", "Genre", [["Semua", ""]].concat(KURAMA_GENRES)),
    ];
  }

  getSourcePreferences() {
    const prefs = this.basePreferences(KURAMA_SERVERS);
    prefs[1].multiSelectListPreference.values = ["720p", "480p", "360p"];
    return prefs;
  }
}

function kuramaSelected(filters) {
  const out = { order: "", category: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  return out;
}

/** "https://host/anime/5232/psyren/episode/9" -> "/anime/5232/psyren" ("" if not a series link). */
function kuramaSeriesPath(href) {
  const m = /\/anime\/(\d+)\/([^/?#]+)/.exec(safeString(href));
  return m ? "/anime/" + m[1] + "/" + m[2] : "";
}

/**
 * Episodes from a#episodeLists's popover, newest first. A one-page list is
 * taken as written; a paged one (it links ?page=2) is the range between the
 * "(Terlama)" and "(Terbaru)" quick links, plus any odd number (12.5, 0) the
 * first page shows.
 */
function kuramaEpisodes(doc, series) {
  const holder = doc.selectFirst("#episodeLists");
  const content = holder ? safeString(holder.attr("data-content")) : "";
  if (!content) return [];
  const pop = new Document("<div>" + content + "</div>");
  const numbers = [];
  let oldest = NaN;
  let newest = NaN;
  let paged = false;
  (pop.select("a") || []).forEach(function (a) {
    const href = safeString(a.attr("href"));
    if (/[?&]page=\d+/.test(href) && href.indexOf("/episode/") === -1) {
      if (/[?&]page=2(?:&|$)/.test(href)) paged = true;
      return;
    }
    const m = /\/episode\/(\d+(?:\.\d+)?)\/?$/.exec(href);
    if (!m) return;
    const n = parseFloat(m[1]);
    const label = cleanText(a.text);
    if (/terlama/i.test(label)) oldest = n;
    else if (/terbaru/i.test(label)) newest = n;
    else if (numbers.indexOf(n) === -1) numbers.push(n);
  });
  if (paged && !isNaN(oldest) && !isNaN(newest) && newest >= oldest) {
    for (let n = Math.ceil(oldest); n <= newest; n++) {
      if (numbers.indexOf(n) === -1) numbers.push(n);
    }
  }
  [oldest, newest].forEach(function (n) {
    if (!isNaN(n) && numbers.indexOf(n) === -1) numbers.push(n);
  });
  numbers.sort(function (a, b) { return b - a; });
  return numbers.map(function (n) {
    return { name: "Episode " + n, url: series + "/episode/" + n, dateUpload: "", scanlator: "" };
  });
}
