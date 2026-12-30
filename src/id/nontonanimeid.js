// Nonton Anime ID (https://s13.nontonanimeid.boats) — WordPress, theme
// "kotakanime". Until Dec 2026 this source read a small Blogger mirror
// (www.nontonanimeid.my.id), whose domain then stopped resolving; the site's
// official channels (t.me/kotakanime, kotakanimeid.link) point here.
//
// Listings and series pages are plain HTML. A long series shows its first 20
// episodes and loads the rest through the theme's own `loadmore2` admin-ajax
// call (95 per answer), the same request its "Load More" button sends.
//
// Every server is one `player_ajax` admin-ajax answer: an <iframe> to the
// site's own player (s1/s2.kotakanimeid.link/video-embed/?vid=...). That
// player's configuration is encrypted and obfuscated in the page, so it is not
// decoded here: the page is opened in the app's WebView, as a browser does,
// and what it ends up playing is read back. That is a JW Player playlist
// (Lokal-B/C: an HLS master, 480p-1080p, expanded per variant; Cepat: MP4;
// Nonton: MP4 per resolution), a plain <video>
// (Kotakvideo, Nontonku: MP4), or an iframe the page writes for an outside
// host (Ok-uhd: ok.ru), which then goes to the shared extractors. All of them
// play outside the browser without extra headers (checked 21 Dec 2026).
//
// The site rate-limits server switching and may ask for a security check
// (HTTP 429 with `X-Kotak-Challenge: required`); that check is left to the
// person, through the WebView button.

const mangayomiSources = [{
  "name": "Nonton Anime ID",
  "lang": "id",
  "baseUrl": "https://s13.nontonanimeid.boats",
  "apiUrl": "",
  "iconUrl": "icons/nontonanimeid.ico",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.2.1",
  "pkgPath": "anime/src/id/nontonanimeid.js",
  "hasCloudflare": true,
  "notes": "v0.2.1: streaming diperbaiki, sebelumnya semua episode gagal karena situs mengubah alamat permintaan server. Lokal-C/B kini tampil per kualitas sampai 1080p, server Ok-uhd (OK.ru, sampai 1080p) dicoba lebih dulu di episode lama, dan nama server tampil benar. Server Streamku, U-hd, dan Kotakstreamku (rpmvip, GDrivePlayer, Mega) tidak bisa diputar di aplikasi dan hanya dicoba bila tidak ada yang lain. Sebelumnya (v0.2.0): ditulis ulang untuk situs resmi NontonAnimeID yang baru (s13.nontonanimeid.boats). Domain lama nontonanimeid.my.id sudah mati, jadi anime yang tersimpan di perpustakaan dari versi lama perlu dicari dan ditambahkan lagi. Video diambil dengan membuka pemutar situs di WebView aplikasi, jadi tiap server butuh 1–2 detik; paling banyak 4 server dimuat per episode. Bila situs meminta verifikasi keamanan, buka WebView dari layar error lalu coba lagi. Jika kolom Domain situs di Pengaturan sumber berisi alamat lama, kosongkan."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

// The site's own genre list (its /genres/ page), name and slug.
const NONTON_GENRES = [
  ["Action", "action"], ["Adult Cast", "adult-cast"], ["Adventure", "adventure"],
  ["Comedy", "comedy"], ["Drama", "drama"], ["Ecchi", "ecchi"], ["Fantasy", "fantasy"],
  ["Harem", "harem"], ["Historical", "historical"], ["Isekai", "isekai"],
  ["Military", "military"], ["Mystery", "mystery"], ["Mythology", "mythology"],
  ["Psychological", "psychological"], ["Romance", "romance"], ["School", "school"],
  ["Sci-Fi", "sci-fi"], ["Seinen", "seinen"], ["Shounen", "shounen"],
  ["Slice of Life", "slice-of-life"], ["Sports", "sports"], ["Super Power", "super-power"],
  ["Supernatural", "supernatural"], ["Suspense", "suspense"],
];
const NONTON_SERVERS = ["Lokal-C", "Lokal-B", "Ok-uhd", "Cepat", "Nonton", "Nontonku", "Kotakvideo"];
// Tabs whose player only wraps a host that does not play outside the browser
// (seen 30 Dec 2026: Streamku -> rpmvip, U-hd -> gdriveplayer, Kotakstreamku ->
// Mega). They are tried last, and only when nothing else played.
const NONTON_LAST_RESORT = /^(streamku|u-hd|kotakstreamku)$/i;
// Each player is one WebView page (1-2 s); past this many working servers the
// rest only make the episode slower to open.
const NONTON_MAX_SERVERS = 4;
// The site's own player pages; anything else goes to the shared extractors.
const NONTON_PLAYER = /^https?:\/\/[^/]*kotakanimeid\.[a-z]+\/video-embed\//i;
const NONTON_WEBVIEW_SECONDS = 20;

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://s13.nontonanimeid.boats");
  }

  get supportsLatest() {
    return true;
  }

  // ------------------------------------------------------------- listings

  /** The "Popular Series" page: one page of about 50 series. */
  async getPopular(page) {
    if ((parseInt(page, 10) || 1) > 1) return this.emptyPage();
    const doc = await this.fetchDoc(this.resolve("/popular-series/"));
    if (!doc) return this.emptyPage();
    return { list: this.cardsOf(doc, ".animeseries a"), hasNextPage: false };
  }

  /** The home page: newest episodes, one card per series. */
  async getLatestUpdates(page) {
    return this.listing(nontonPaged("/", page), "article.animeseries a");
  }

  /**
   * Search answers one page (the site 404s on /page/2/?s=). Without a query,
   * a genre browses that genre and nothing browses the whole catalogue.
   */
  async search(query, page, filters) {
    const text = cleanText(query);
    if (text) {
      if ((parseInt(page, 10) || 1) > 1) return this.emptyPage();
      const doc = await this.fetchDoc(this.resolve("/?s=" + encodeQuery(text)));
      if (!doc) return this.emptyPage();
      return { list: this.cardsOf(doc, "a.as-anime-card"), hasNextPage: false };
    }
    const genre = nontonSelected(filters).genre;
    const base = genre ? "/genres/" + genre + "/" : "/anime/";
    return this.listing(nontonPaged(base, page), "a.as-anime-card");
  }

  async listing(path, selector) {
    const doc = await this.fetchDoc(this.resolve(path));
    if (!doc) return this.emptyPage();
    return { list: this.cardsOf(doc, selector), hasNextPage: !!doc.selectFirst("link[rel=next]") };
  }

  /** Series cards under `selector`, once each. */
  cardsOf(doc, selector) {
    const anchors = doc.select(selector) || [];
    const seen = {};
    const out = [];
    for (let i = 0; i < anchors.length; i++) {
      const href = safeString(anchors[i].attr("href"));
      if (!/\/anime\/[^/?#]+\/?$/.test(href)) continue;
      const link = this.relativize(href);
      if (seen[link]) continue;
      const img = anchors[i].selectFirst("img");
      const titled = anchors[i].selectFirst("[data-title-default]");
      const name = (titled && titled.attr("data-title-default")) ||
        (img && img.attr("alt")) || anchors[i].text;
      if (!cleanText(name)) continue;
      seen[link] = true;
      out.push(this.item(decodeEntities(name), img ? safeString(img.attr("src")) : "", link));
    }
    return out;
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const pageUrl = this.resolve(url);
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const doc = await this.fetchDoc(pageUrl);
    if (!doc) return empty;
    const titled = doc.selectFirst("h1 [data-title-default]");
    const name = cleanTitle(decodeEntities((titled && titled.attr("data-title-default")) ||
      (doc.selectFirst("h1") ? doc.selectFirst("h1").text : "")).replace(/^Nonton\s+|\s+Sub Indo$/gi, ""));
    if (!name) {
      console.log("nontonanimeid: halaman seri tidak dikenali: " + pageUrl);
      return empty;
    }

    const img = doc.selectFirst(".anime-card__sidebar img");
    const synopsis = doc.selectFirst(".synopsis-prose");
    const facts = [];
    const type = doc.selectFirst(".anime-card__score .type");
    const score = doc.selectFirst(".anime-card__score .value");
    if (type && cleanText(type.text)) facts.push("Tipe: " + cleanText(type.text));
    if (score && cleanText(score.text)) facts.push("Skor: " + cleanText(score.text));
    let studio = "";
    const rows = doc.select(".anime-card li") || [];
    for (let i = 0; i < rows.length; i++) {
      const text = cleanText(rows[i].text);
      const m = /^(Studios|Aired):\s*(.+)$/i.exec(text);
      if (!m || m[2] === "-") continue;
      if (/studios/i.test(m[1])) studio = m[2];
      else facts.push("Tayang: " + m[2]);
    }
    const genres = [];
    (doc.select("a.genre-tag") || []).forEach(function (a) {
      const g = cleanText(a.text);
      if (g && genres.indexOf(g) === -1) genres.push(g);
    });
    const statusText = cleanText((doc.selectFirst(".anime-card__quick-info") || { text: "" }).text);

    const detail = {
      name: name,
      imageUrl: img ? safeString(img.attr("src")) : "",
      link: this.relativize(pageUrl),
      description: [cleanText(synopsis ? synopsis.text : ""), facts.join(" · ")].filter(Boolean).join("\n\n"),
      author: studio,
      artist: "",
      genre: genres,
      episodes: await this.episodesOf(doc, pageUrl),
    };
    if (/currently airing/i.test(statusText)) detail.status = 0;
    else if (/finished airing/i.test(statusText)) detail.status = 1;
    return detail;
  }

  /**
   * Newest first, as the page lists them. The page carries the first 20; the
   * theme's `loadmore2` call returns the rest, `episodes_per_load` at a time,
   * for pages `current_page`..`max_page` of its own parameters.
   */
  async episodesOf(doc, pageUrl) {
    const out = [];
    const seen = {};
    const self = this;
    const add = function (root) {
      (root.select("a.episode-item") || []).forEach(function (a) {
        const href = safeString(a.attr("href") || a.attr("data-episode-url"));
        if (!href) return;
        const link = self.relativize(href);
        if (seen[link]) return;
        seen[link] = true;
        const title = a.selectFirst(".ep-title");
        const time = a.selectFirst("time");
        const when = Date.parse(safeString(time && time.attr("datetime")));
        out.push({
          name: cleanText(title ? title.text : a.text) || "Episode",
          url: link,
          dateUpload: isNaN(when) ? "" : String(when),
          scanlator: "",
        });
      });
    };
    add(doc);

    const params = nontonScriptVar(doc, "misha_scripts_series-js-extra");
    const total = parseInt(params && params.total_posts, 10) || 0;
    if (!params || !params.nonce || out.length >= total) return out;
    const first = parseInt(params.current_page, 10) || 1;
    const last = Math.min(parseInt(params.max_page, 10) || 0, first + 40);
    for (let page = first; page <= last && out.length < total; page++) {
      const body = "action=loadmore2&nonce=" + encodeQuery(params.nonce) +
        "&query=" + encodeQuery(params.posts) +
        "&page=" + page +
        "&type=" + encodeQuery(params.type) +
        "&posts_to_display=" + encodeQuery(params.posts_to_display) +
        "&is_large_series=" + encodeQuery(params.is_large_series) +
        "&total_posts=" + encodeQuery(params.total_posts);
      let res;
      try {
        res = await this.post(this.resolve(safeString(params.ajaxurl) || "/wp-admin/admin-ajax.php"),
          body, this.headersFor(pageUrl));
      } catch (e) {
        console.log("nontonanimeid: daftar episode lanjutan gagal: " + e);
        break;
      }
      const html = safeString(res && res.body).trim();
      if (!res || res.statusCode !== 200 || !html || html === "0") {
        console.log("nontonanimeid: daftar episode berhenti di halaman " + page +
          " (HTTP " + (res && res.statusCode) + ")");
        break;
      }
      add(new Document(html));
    }
    return out;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const doc = await this.fetchDoc(pageUrl);
    if (!doc) throw new Error("Nonton Anime ID: halaman episode gagal dimuat.");
    const ajax = nontonScriptVar(doc, "ajax_video-js-extra");
    const tabs = nontonOrderTabs(doc.select("li.kotak_player_option") || []);
    if (!ajax || !tabs.length) {
      throw new Error("Nonton Anime ID: halaman episode ini tidak memuat daftar server.");
    }

    // Embeds first, one request at a time: the site counts rapid server
    // switches and answers 429 when they come too fast.
    const embeds = [];
    let challenged = false;
    for (let i = 0; i < tabs.length && !challenged; i++) {
      const type = safeString(tabs[i].attr("data-type"));
      // The tab is a status dot (an empty <span>) and then the name, "S-Lokal-C".
      const server = nontonServerName(tabs[i].text) || nontonServerName(type) || "Server " + (i + 1);
      const body = "action=player_ajax&post=" + encodeQuery(tabs[i].attr("data-post")) +
        "&nume=" + encodeQuery(tabs[i].attr("data-nume")) +
        "&serverName=" + encodeQuery(type) +
        "&nonce=" + encodeQuery(ajax.nonce);
      const headers = this.headersFor(pageUrl);
      headers["X-Requested-With"] = "XMLHttpRequest";
      let res;
      try {
        res = await this.post(this.resolve(safeString(ajax.url) || "/wp-admin/admin-ajax.php"), body, headers);
      } catch (e) {
        console.log("nontonanimeid: server " + server + " gagal diminta: " + e);
        continue;
      }
      const status = res ? res.statusCode : 0;
      const resHeaders = (res && res.headers) || {};
      if (status === 429 && /required/i.test(safeString(resHeaders["x-kotak-challenge"] || resHeaders["X-Kotak-Challenge"]))) {
        challenged = true;
        break;
      }
      const src = status === 200 ? iframeSrc(safeString(res.body)) : "";
      if (!src) {
        console.log("nontonanimeid: server " + server + " tidak memberi pemutar (HTTP " + status + ")");
        continue;
      }
      embeds.push({
        url: decodeEntities(src).replace(/^\/\//, "https://"),
        server: server,
        lastResort: NONTON_LAST_RESORT.test(type),
      });
    }
    if (challenged && !embeds.length) {
      throw new Error("Nonton Anime ID meminta verifikasi keamanan. Buka WebView dari layar ini, " +
        "selesaikan verifikasinya, lalu buka episode ini lagi.");
    }

    // The site's own player through the WebView, one page at a time; other
    // hosts through the shared extractors.
    const results = [];
    let working = 0;
    for (let i = 0; i < embeds.length && working < NONTON_MAX_SERVERS; i++) {
      const embed = embeds[i];
      if (embed.lastResort && results.length) break;
      const videos = NONTON_PLAYER.test(embed.url)
        ? await this.playerVideos(embed, pageUrl)
        : await this.hostVideos(embed.url, embed.server, pageUrl);
      if (!videos.length) console.log("nontonanimeid: " + embed.server + " tidak menghasilkan stream");
      else working++;
      videos.forEach(function (video) { results.push(video); });
    }
    if (!results.length) {
      throw new Error("Nonton Anime ID: tidak ada server yang bisa diputar" +
        (embeds.length ? " (" + embeds.map(function (e) { return e.server; }).join(", ") + ")" : "") + ".");
    }
    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  /** An outside host's embed through the shared extractors, labelled. */
  async hostVideos(url, server, pageUrl) {
    if (!isSupportedHost(url) || unsupportedReason(url)) {
      console.log("nontonanimeid: server " + server + " tidak didukung (" + hostOf(url) + ")");
      return [];
    }
    const found = await extractByHost(this, url, pageUrl, "", "Hardsub ID");
    return found.videos.map(function (video) {
      video.server = server;
      video.quality = qualityLabel(resolutionOf(video.quality), server, "Hardsub ID");
      return video;
    });
  }

  /**
   * What the site's own player page ends up playing, read in the app's
   * WebView once it has set itself up (up to ~12 s): the JW Player playlist
   * (HLS "AUTO", one MP4 "HD", or one MP4 per resolution), else the plain
   * <video> source, else the outside embed the page wrote as an iframe.
   */
  async playerVideos(embed, pageUrl) {
    const script = "(function(){var n=0;var t=setInterval(function(){n++;var out='';" +
      "try{var it=jwplayer().getPlaylistItem();var s=(it&&it.sources)||[];" +
      "if(!s.length&&it&&it.file){s=[{file:it.file}];}" +
      "if(s.length){out=JSON.stringify(s.map(function(x){return{file:x.file||'',label:x.label||'',type:x.type||''};}));}" +
      "}catch(e){}" +
      "if(!out){var v=document.querySelector('video');" +
      "var u=v&&(v.currentSrc||v.src||(v.querySelector('source')||{}).src);" +
      "if(u&&/^https?:/i.test(u)){out=JSON.stringify([{file:u,label:'',type:''}]);}}" +
      "if(!out){var f=document.querySelector('#ksb-frame-root iframe');" +
      "if(f&&/^https?:/i.test(f.src)){out=JSON.stringify([{embed:f.src}]);}}" +
      "if(out||n>=48){clearInterval(t);window.flutter_inappwebview.callHandler('setResponse',out||'[]');}},250);})();";
    let sources = [];
    try {
      const raw = safeString(await evaluateJavascriptViaWebview(embed.url,
        { Referer: this.getBaseUrl() + "/" }, [script], NONTON_WEBVIEW_SECONDS));
      sources = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.log("nontonanimeid: pemutar " + embed.server + " gagal dibuka di WebView: " + e);
      return [];
    }
    sources = Array.isArray(sources) ? sources : [];
    const outside = sources.filter(function (source) { return source && /^https?:\/\//i.test(safeString(source.embed)); });
    if (outside.length) return this.hostVideos(safeString(outside[0].embed), embed.server, pageUrl);
    const origin = (/^https?:\/\/[^/?#]+/i.exec(embed.url) || [""])[0];
    const out = [];
    const headers = this.headersFor(origin + "/");
    for (let i = 0; i < sources.length; i++) {
      const source = sources[i];
      let file = safeString(source && source.file);
      if (!file) continue;
      if (file.indexOf("//") === 0) file = "https:" + file;
      else if (file.charAt(0) === "/") file = origin + file;
      if (!/^https?:\/\//i.test(file)) continue;
      // Lokal-B/C hand the player an "AUTO" HLS master; it lists 480p, 720p
      // and 1080p, each offered on its own so the quality setting can pick.
      if (/\.m3u8(?:[?#]|$)/i.test(file) || /hls/i.test(safeString(source.type))) {
        let variants = [];
        try {
          variants = hlsVariants(file, await this.fetch(file, headers));
        } catch (e) {
          console.log("nontonanimeid: master HLS " + embed.server + " gagal: " + e);
        }
        if (variants.length) {
          variants.forEach(function (variant) {
            out.push({
              url: variant.url,
              originalUrl: variant.url,
              quality: qualityLabel(variant.quality, embed.server, "Hardsub ID"),
              server: embed.server,
              headers: headers,
            });
          });
          continue;
        }
      }
      // Cepat labels its single MP4 "HD"; it is 1280x720 (checked 30 Dec 2026).
      const resolution = resolutionOf(source.label) || resolutionOf(file) ||
        (/^HD$/i.test(safeString(source.label)) ? "720p" : "");
      const video = {
        url: file,
        originalUrl: file,
        quality: qualityLabel(resolution, embed.server, "Hardsub ID"),
        server: embed.server,
        headers: headers,
      };
      // `/go/dl/?url=k.<id>` redirects to the MP4; without an extension in
      // its path the app would not offer the download (see oploverz.js).
      if (!/\.(mp4|mkv|webm|m3u8)(?:[?#]|$)/i.test(file.replace(/[?#].*$/, ""))) {
        video.originalUrl = file.replace(/[?#].*$/, "").replace(/\/+$/, "") +
          "/nontonanimeid-" + (resolution || "video") + ".mp4";
      }
      out.push(video);
    }
    return out;
  }

  // -------------------------------------------------------- configuration

  getFilterList() {
    return [{
      type_name: "SelectFilter",
      type: "genre",
      name: "Genre (tanpa kata kunci)",
      state: 0,
      values: [["Semua", ""]].concat(NONTON_GENRES).map(function (pair) {
        return { type_name: "SelectOption", name: pair[0], value: pair[1] };
      }),
    }];
  }

  getSourcePreferences() {
    return this.basePreferences(NONTON_SERVERS);
  }
}

/** "/anime/" + 3 -> "/anime/page/3/"; page 1 stays as given. */
function nontonPaged(base, page) {
  const n = Math.max(1, parseInt(page, 10) || 1);
  return n === 1 ? base : base.replace(/\/?$/, "/") + "page/" + n + "/";
}

function nontonSelected(filters) {
  const out = { genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  return out;
}

/**
 * The server tabs in the order they are worth trying: the quality setting's
 * list first (Lokal-C/B, Ok-uhd: up to 1080p), unknown tabs next, and the
 * tabs that wrap a host that cannot play here last.
 */
function nontonOrderTabs(tabs) {
  const order = NONTON_SERVERS.map(function (name) { return name.toLowerCase(); });
  function rank(tab) {
    const type = safeString(tab.attr("data-type")).toLowerCase();
    if (NONTON_LAST_RESORT.test(type)) return 100;
    const at = order.indexOf(type);
    return at < 0 ? 50 : at;
  }
  return tabs.map(function (tab, i) { return { tab: tab, i: i }; })
    .sort(function (a, b) { return rank(a.tab) - rank(b.tab) || a.i - b.i; })
    .map(function (entry) { return entry.tab; });
}

/** "S-Lokal-C" -> "Lokal-C". */
function nontonServerName(text) {
  return cleanText(text).replace(/^S-/i, "");
}

/**
 * The object a WordPress `wp_localize_script` block declares, shipped as
 * `<script id="<id>" src="data:text/javascript;base64,...">`
 * ("var kotakajax={...}"). null when absent or unreadable.
 */
function nontonScriptVar(doc, id) {
  const script = doc.selectFirst("script#" + id);
  const src = safeString(script && script.attr("src"));
  const match = /^data:text\/javascript;base64,(.+)$/i.exec(src);
  let code = "";
  if (match) {
    try {
      code = b64DecodeUtf8(match[1]);
    } catch (_) {
      code = "";
    }
  } else if (script) {
    code = safeString(script.text);
  }
  const json = /=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(code.trim());
  if (!json) return null;
  try {
    return JSON.parse(json[1]);
  } catch (_) {
    return null;
  }
}
