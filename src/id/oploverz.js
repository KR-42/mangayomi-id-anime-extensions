// Oploverz (https://oploverz.mov) — a SvelteKit front end over a public JSON API
// (backapi.oploverz.ac, `access-control-allow-origin: *`).
//
// oploverz.mov is the site's "Web Asli" page: every path on it answers 301 to
// the current domain (oploverz.xin in Dec 2026), so it is the base URL and the
// extension follows the site when it moves again. Older domains (.diy, .ac)
// now redirect to its home page, dropping the path.
//
// Series lists, a series and its episodes come from the API. One episode's
// `streamUrl`/`downloadUrl` lists no longer do (Dec 2026, the API answers the
// episode without them); they come from the episode page's own SvelteKit data
// (`<page>/__data.json`), with the API as a fallback. Two video back-ends
// carry most streams:
//   - upbolt.to (XFileSharing, most new episodes): the embed is a click-to-play
//     form; the extension submits it the way the play button does and reads the
//     HLS master from the player page. Using upbolt was approved 11 Nov 2026.
//     The /dl POST is Cloudflare-gated: the app resolves the challenge itself
//     (headless WebView / FlareSolverr) and, failing that, the extension replays
//     the POST in the app's WebView (evaluateJavascriptViaWebview). If that still
//     does not clear, the user solves it once via the WebView button.
//   - player.abyssplayer.com (~40% of episodes): the page embeds a base64
//     `datas` payload whose `media` field is AES-256-CTR encrypted; the
//     extension decrypts it in pure JS and builds the signed /sora/ mp4 URLs
//     (see src-shared/30-abyss.js). Only public content is read.

const mangayomiSources = [{
  "name": "Oploverz",
  "lang": "id",
  "baseUrl": "https://oploverz.mov",
  "apiUrl": "https://backapi.oploverz.ac/api",
  "iconUrl": "icons/oploverz.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.2.15",
  "pkgPath": "anime/src/id/oploverz.js",
  "hasCloudflare": true,
  "notes": "Data dari API situs. v0.2.15: episode yang servernya hanya bernama \"HD\" kini berlabel sesuai berkasnya (misalnya 1080p), jadi ikut terpilih oleh Kualitas yang diutamakan. Sejak akhir Des 2026 situs hanya memakai Filedon untuk streaming (480p-1080p, MP4 dan MKV) dan VikingFile untuk unduhan; VikingFile tidak dipakai karena berupa halaman unduhan. Episode di upbolt dan abyssplayer bisa diputar langsung; bila upbolt menampilkan tantangan Cloudflare, selesaikan lewat tombol WebView atau atur FlareSolverr. Tab Popular berisi seri berlabel hot. v0.2.2: episode bisa diunduh (tombol unduh Mangayomi). Server Abyss memberi file .mp4 per resolusi (1080p/720p/480p), jadi unduhan mengikuti Kualitas yang diutamakan. v0.2.3: memperbaiki error \"tidak ada server yang bisa diputar (player.abyssplayer.com)\" yang muncul di sebagian episode (kira-kira 1 dari 20), karena data terenkripsi Abyss terpotong satu byte. v0.2.4: memperbaiki unduhan yang gagal dengan \"status 403\". Server Abyss mengalihkan video ke server lain yang hanya menerima permintaan dari halaman player, dan pengunduh aplikasi kehilangan informasi itu saat dialihkan. Ekstensi kini langsung memberi alamat tujuan akhirnya. v0.2.5: perbaikan v0.2.4 ternyata tidak berjalan di HP karena klien HTTP bawaan aplikasi selalu mengikuti pengalihan. Kini memakai klien yang bisa berhenti di pengalihan, jadi unduhan tidak lagi gagal 403. v0.2.6 (catatan unduhan): server Abyss membatasi kecepatan per koneksi (sering hanya 0,2–0,5 MB/s) dan aplikasi mengunduh satu episode per sumber dengan satu koneksi, jadi unduhan 1080p (±200–400 MB) bisa makan 10–20 menit per episode. Untuk mengunduh disarankan memilih kualitas 720p ke bawah di Kualitas yang diutamakan (480p biasanya hanya beberapa menit). Streaming tidak terpengaruh. v0.2.7: episode dari server Upbolt kini juga bisa diunduh (sebelumnya hanya Abyss). Unduhan Upbolt berupa HLS dan mengikuti Kualitas yang diutamakan. v0.2.8: anime lama yang dulu hanya 360p (Blogger) kini juga memakai file asli dari server Filedon dan Pixeldrain, biasanya 480p–1080p, dan bisa diunduh. File tanpa keterangan resolusi diberi label \"file asli\". v0.2.9: Label kualitas video Google (Blogger/Desustream) kini dibaca dari videonya sendiri, bukan dari tulisan situs yang sering keliru (misalnya \"480p\" yang ternyata 360p). v0.2.10: Server Filedon tidak lagi otomatis berlabel 1080p: resolusinya dibaca dari nama file, dan dibiarkan kosong bila memang tidak tercantum. v0.2.11: Server Mp4Upload kembali berfungsi (Mp4Upload mengganti pemutarnya, Des 2026). v0.2.12: memperbaiki error \"tidak ada server yang bisa diputar\" di semua episode. Situs pindah ke oploverz.xin dan daftar server episode tidak lagi dikirim lewat API, jadi kini dibaca dari halaman episode. Ekstensi memakai alamat oploverz.mov (halaman Web Asli) yang selalu meneruskan ke domain aktif. Jika kolom Domain situs di Pengaturan sumber berisi alamat lama, kosongkan. v0.2.13: Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan. v0.2.14: File unduhan kini diberi keterangan format (MKV, MKV hemat = x265 yang ukurannya sekitar separuh), jadi tiga pilihan 1080p tidak lagi tampak sama. Server yang hanya bernama 'HD' kini menampilkan kualitas aslinya (mis. 1080p) dan ikut terurut sesuai Kualitas yang diutamakan."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

const OPLO_API = "https://backapi.oploverz.ac/api";
const OPLO_UPLOADS = "https://backapi.oploverz.ac/uploads/";
const OPLO_PER_PAGE = 24;
const OPLO_GENRES = [
  ["Action", "action"], ["Adventure", "adventure"], ["Cars", "cars"], ["Comedy", "comedy"],
  ["Crime", "crime"], ["Demons", "demons"], ["Donghua", "donghua"], ["Drama", "drama"],
  ["Ecchi", "ecchi"], ["Fantasy", "fantasy"], ["Game", "game"], ["Gore", "gore"], ["Gourmet", "gourmet"],
  ["Harem", "harem"], ["Historical", "historical"], ["Horror", "horror"], ["Isekai", "isekai"],
  ["Josei", "josei"], ["Live Action", "live-action"], ["Magic", "magic"], ["Martial Arts", "martial-arts"],
  ["Mecha", "mecha"], ["Medical", "medical"], ["Military", "military"], ["Music", "music"],
  ["Mystery", "mystery"], ["Mythology", "mythology"], ["Parody", "parody"], ["Police", "police"],
  ["Psychological", "psychological"], ["Racing", "racing"], ["Reincarnation", "reincarnation"],
  ["Romance", "romance"], ["Samurai", "samurai"], ["School", "school"], ["Sci-Fi", "sci-fi"],
  ["Seinen", "seinen"], ["Shoujo", "shoujo"], ["Shounen", "shounen"], ["Showbiz", "showbiz"],
  ["Slice of Life", "slice-of-life"], ["Space", "space"], ["Sports", "sports"],
  ["Super Power", "super-power"], ["Supernatural", "supernatural"], ["Survival", "survival"],
  ["Suspense", "suspense"], ["Thriller", "thriller"], ["Vampire", "vampire"],
];
const OPLO_SORTS = [["Terbaru ditambahkan", "createdAt-desc"], ["Tanggal rilis", "releaseDate-desc"], ["Judul A-Z", "title-asc"], ["Judul Z-A", "title-desc"]];
const OPLO_SERVERS = ["Upbolt", "Abyss", "Filedon", "Pixeldrain", "Blogger"];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://oploverz.mov");
  }

  get supportsLatest() {
    return true;
  }

  async api(path) {
    const res = await this.client.get(OPLO_API + path, { "User-Agent": this.userAgent(), Accept: "application/json" });
    if (!res || res.statusCode !== 200) {
      if (res && (res.statusCode === 403 || res.statusCode === 503)) {
        throw new Error("API Oploverz menolak permintaan (HTTP " + res.statusCode + ").");
      }
      console.log("oploverz: API " + path + " -> HTTP " + (res && res.statusCode));
      return null;
    }
    try {
      return JSON.parse(res.body);
    } catch (e) {
      console.log("oploverz: JSON rusak dari " + path);
      return null;
    }
  }

  // ------------------------------------------------------------- listings

  async getPopular(page) {
    return this.seriesPage("hot=true&sortBy=createdAt-desc", page);
  }

  /** Newest episodes site-wide, one entry per series. */
  async getLatestUpdates(page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const data = await this.api("/episodes?page=" + n + "&pageSize=" + OPLO_PER_PAGE * 2 + "&sort=latest");
    if (!data || !data.data) return this.emptyPage();
    const seen = {};
    const list = [];
    for (let i = 0; i < data.data.length; i++) {
      const series = data.data[i].series;
      if (!series || !series.slug || seen[series.slug]) continue;
      seen[series.slug] = true;
      list.push(this.seriesItem(series));
    }
    return { list: list, hasNextPage: oploHasNext(data.meta) };
  }

  async search(query, page, filters) {
    const params = [];
    const text = cleanText(query);
    if (text) params.push("q=" + encodeQuery(text));
    const picked = oploSelected(filters);
    if (picked.genre) params.push("genres=" + encodeQuery(picked.genre));
    params.push("sortBy=" + encodeQuery(picked.sort || "createdAt-desc"));
    return this.seriesPage(params.join("&"), page);
  }

  async seriesPage(query, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    const data = await this.api("/series?page=" + n + "&pageSize=" + OPLO_PER_PAGE + "&" + query);
    if (!data || !data.data) return this.emptyPage();
    const self = this;
    return {
      list: data.data.map(function (series) { return self.seriesItem(series); }),
      hasNextPage: oploHasNext(data.meta),
    };
  }

  seriesItem(series) {
    return this.item(series.title, oploPoster(series.poster), "/series/" + series.slug);
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const slug = oploSlug(url);
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    if (!slug) return empty;
    const one = await this.api("/series/" + encodeQuery(slug));
    const series = one && one.data;
    if (!series) {
      console.log("oploverz: seri tidak ditemukan: " + slug);
      return empty;
    }
    const facts = [];
    if (series.japaneseTitle && series.japaneseTitle !== series.title) facts.push("Judul Jepang: " + series.japaneseTitle);
    if (series.releaseType) facts.push("Tipe: " + series.releaseType);
    if (series.season && series.season.name) facts.push("Musim: " + series.season.name);
    if (series.duration) facts.push("Durasi: " + series.duration);
    if (series.score) facts.push("Skor: " + series.score);

    const detail = {
      name: cleanTitle(series.title),
      imageUrl: oploPoster(series.poster),
      link: "/series/" + slug,
      description: [cleanText(series.description), facts.join(" · ")].filter(Boolean).join("\n\n"),
      author: series.studio && series.studio.name ? safeString(series.studio.name) : "",
      artist: "",
      genre: (series.genres || []).map(function (g) { return safeString(g && g.name); }).filter(Boolean),
      episodes: await this.episodesOf(slug, series),
    };
    if (/ongoing/i.test(series.status)) detail.status = 0;
    else if (/completed/i.test(series.status)) detail.status = 1;
    return detail;
  }

  /** The API lists newest first, the order the app shows; 500 per request. */
  async episodesOf(slug, series) {
    const out = [];
    const movie = /movie/i.test(series.releaseType);
    for (let page = 1; page <= 10; page++) {
      const data = await this.api("/series/" + encodeQuery(slug) + "/episodes?page=" + page + "&pageSize=500");
      if (!data || !data.data) break;
      for (let i = 0; i < data.data.length; i++) {
        const ep = data.data[i];
        const number = safeString(ep.episodeNumber);
        if (!number) continue;
        const title = cleanText(ep.title);
        out.push({
          name: movie && data.data.length === 1 && page === 1 ? "Film" : "Episode " + number + (title ? ": " + title : ""),
          url: "/series/" + slug + "/episode/" + number,
          dateUpload: oploDate(ep.releasedAt || ep.createdAt),
          scanlator: safeString(ep.subbed),
        });
      }
      if (!oploHasNext(data.meta)) break;
    }
    return out;
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const match = /\/series\/([^/?#]+)\/episode\/([^/?#]+)/.exec(safeString(url));
    if (!match) return [];
    const episode = await this.episodeData(match[1], match[2]);
    if (!episode) throw new Error("Oploverz: episode tidak ditemukan.");
    const streams = (episode.streamUrl || []).filter(function (s) {
      return s && /^https?:\/\//i.test(safeString(s.url));
    });

    const pageUrl = this.resolve("/series/" + match[1] + "/episode/" + match[2]);
    this.upboltChallenged = false;
    const self = this;
    const listed = oploListedQualities(episode);
    // One stream named only "HD" (Seitokai ni mo Ana wa Aru ep 12, Dec 2026)
    // while the downloads list a single resolution: that is the stream's.
    if (streams.length === 1) listed.__only = oploOnlyQuality(episode);
    const found = await this.mapLimit(streams, 2, function (stream) {
      return self.resolveStream(stream, pageUrl, listed);
    });
    const results = [];
    found.forEach(function (videos) {
      (videos || []).forEach(function (video) {
        video.url = oploDownloadableAbyss(video.url);
        results.push(video);
      });
    });
    // Older episodes stream only from Blogger, which Google now serves at 360p,
    // while the episode's download files (Filedon, Pixeldrain) are the original
    // 480p-1080p release. Those files play as-is, so they are offered as
    // servers too.
    const files = oploDownloadFiles(episode, streams);
    const fileVideos = await this.mapLimit(files, 3, function (file) {
      return file.host === "Pixeldrain" ? self.pixeldrainDownload(file) : self.filedonDownload(file);
    });
    fileVideos.forEach(function (video) { if (video) results.push(video); });
    if (!results.length) {
      if (this.upboltChallenged) {
        throw new Error("Oploverz: Upbolt menampilkan tantangan Cloudflare yang belum terlewati. " +
          "Selesaikan sekali lewat tombol WebView, atau atur FlareSolverr/Byparr di Pengaturan umum, " +
          "lalu buka episode ini lagi.");
      }
      const hosts = streams.map(function (s) { return hostOf(s.url); });
      throw new Error("Oploverz: tidak ada server yang bisa diputar" +
        (hosts.length ? " (" + hosts.filter(function (h, i) { return hosts.indexOf(h) === i; }).join(", ") + ")" : "") + ".");
    }
    await this.mapLimit(results, 3, function (video) {
      return self.followAbyssRedirect(video);
    });
    return oploPlaceUnknownFiles(sortVideos(results, this.preferredQualities(), this.preferredServers()));
  }

  /**
   * One episode with its `streamUrl` and `downloadUrl` lists, as the site's
   * episode page loads it: SvelteKit's `__data.json` for that page (public,
   * the same answer every visitor's browser gets on client-side navigation).
   * The episode sits in the page's own node, after the layout nodes. The API
   * is the fallback, for when the page data cannot be read.
   */
  async episodeData(slug, number) {
    const path = "/series/" + encodeQuery(slug) + "/episode/" + encodeQuery(number) + "/__data.json";
    try {
      const res = await this.client.get(this.getBaseUrl() + path,
        { "User-Agent": this.userAgent(), Accept: "application/json" });
      if (res && res.statusCode === 200) {
        const nodes = (JSON.parse(safeString(res.body)) || {}).nodes || [];
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!node || node.type !== "data" || !Array.isArray(node.data)) continue;
          const root = oploUnflatten(node.data);
          if (root && root.episode && Array.isArray(root.episode.streamUrl)) return root.episode;
        }
        console.log("oploverz: data halaman episode tanpa daftar server: " + path);
      } else {
        console.log("oploverz: data halaman episode -> HTTP " + (res && res.statusCode));
      }
    } catch (e) {
      console.log("oploverz: data halaman episode gagal dibaca: " + e);
    }
    const data = await this.api("/series/" + encodeQuery(slug) + "/episodes/" + encodeQuery(number));
    return (data && data.data) || null;
  }

  /**
   * One Filedon download file as a video. The `/embed/` page's `data-page`
   * props carry the signed URL every visitor's player receives (see
   * extractFiledon in src-shared); only that URL and the file name are read.
   *
   * Filedon stores no resolution, and many old files are named without one
   * ("SNK Episode 01 [m-HADE].mkv"), so the label comes from the API's
   * `quality`, then from the file name, and is left out rather than guessed.
   */
  async filedonDownload(file) {
    try {
      const html = await this.fetch(filedonEmbedUrl(file.url), this.headersFor(this.getBaseUrl() + "/"));
      const raw = firstMatch(html, /data-page="([^"]*)"/);
      if (!raw) return null;
      const props = (JSON.parse(decodeEntities(raw)) || {}).props || {};
      const media = props.media || {};
      const stream = safeString(media.hls_url) || safeString(props.url);
      if (!/^https?:\/\//i.test(stream)) return null;
      const name = safeString((props.files || {}).name) || safeString(props.file_name);
      const resolution = oploResolution(file.quality) || oploResolution(name);
      return {
        url: stream,
        originalUrl: file.url,
        quality: qualityLabel(resolution, "Filedon", oploFileNote(resolution, file.format)),
        server: "Filedon",
        headers: this.headersFor("https://filedon.co/"),
      };
    } catch (e) {
      console.log("oploverz: file Filedon gagal dibaca (" + file.url + "): " + e);
      return null;
    }
  }

  /**
   * One Pixeldrain download file as a video. The public `/info` endpoint says
   * whether the file still exists and gives its name (for the resolution);
   * `/api/file/<id>` is the file itself. That URL has no extension, so
   * `originalUrl` carries a `.../oploverz-<id>.mkv`-style hint for the app's
   * download filter, as BerkasDrive does in Anibatch; it is never fetched.
   */
  async pixeldrainDownload(file) {
    const id = oploPixeldrainId(file.url);
    if (!id) return null;
    try {
      const res = await this.client.get("https://pixeldrain.com/api/file/" + id + "/info",
        { "User-Agent": this.userAgent(), Accept: "application/json" });
      if (!res || res.statusCode !== 200) return null;
      const info = JSON.parse(safeString(res.body)) || {};
      if (info.success === false || !/^video\//i.test(safeString(info.mime_type))) return null;
      const name = safeString(info.name);
      const resolution = oploResolution(file.quality) || oploResolution(name);
      const ext = (/\.(mkv|mp4|webm)$/i.exec(name) || [".mkv"])[0].toLowerCase();
      const direct = "https://pixeldrain.com/api/file/" + id;
      return {
        url: direct,
        originalUrl: direct + "/oploverz-" + id + ext,
        quality: qualityLabel(resolution, "Pixeldrain", oploFileNote(resolution, file.format)),
        server: "Pixeldrain",
        headers: this.headersFor("https://pixeldrain.com/"),
      };
    } catch (e) {
      console.log("oploverz: file Pixeldrain gagal dibaca (" + file.url + "): " + e);
      return null;
    }
  }

  /**
   * An Abyss `/sora/` URL answers GET with a 302 to an edge host that only
   * serves the file when Referer is the player page. The player keeps our
   * headers across that hop, but the app's downloader (reqwest) rewrites
   * Referer to the URL it is redirecting from, and the edge answers 403
   * ("Download failed … status 403", 20 Nov 2026). Hand over the edge URL
   * itself, so neither the player nor the downloader has a redirect to follow.
   * HEAD is answered 200 without the redirect, so this has to be a GET; the
   * 302 carries no body. Any failure keeps the original URL.
   *
   * `useDartHttpClient` is required: the app's default rhttp client ignores
   * `followRedirects: false` (its send() never reads it), so 0.2.4 followed the
   * hop on the phone, saw the edge's 403 and never got the Location. The app's
   * own downloader pairs the two options the same way. `Range: bytes=0-0` keeps
   * a followed redirect from pulling the whole video into memory.
   */
  async followAbyssRedirect(video) {
    if (!/\/sora\/\d+\//.test(safeString(video.url))) return;
    try {
      const client = new Client({ useDartHttpClient: true, followRedirects: false });
      const headers = mergeHeaders(video.headers || {}, { Range: "bytes=0-0" });
      const res = await client.get(video.url, headers);
      const loc = safeString(res && res.headers && (res.headers.location || res.headers.Location));
      if (res && res.statusCode >= 300 && res.statusCode < 400 && loc) {
        video.url = oploDownloadableAbyss(resolveUrl(video.url, loc));
      }
    } catch (e) {
      console.log("oploverz: redirect Abyss gagal dibaca: " + e);
    }
  }

  async resolveStream(stream, pageUrl, listed) {
    const url = safeString(stream.url);
    // Some streams are only named "HD"; the same file in the download list
    // carries its real resolution.
    const siteQuality = resolutionOf(stream.source) || oploListedQuality(listed, url) || (listed && listed.__only) || "";
    const server = oploServer(url);
    const label = function (video) {
      video.server = server;
      video.quality = qualityLabel(resolutionOf(video.quality) || siteQuality, server, "Hardsub ID");
      return video;
    };
    if (/upbolt\./i.test(url)) return (await this.upbolt(url)).map(label);
    const reason = unsupportedReason(url);
    if (reason) {
      console.log("oploverz: " + server + " tidak didukung (" + reason + ")");
      return [];
    }
    if (!isSupportedHost(url)) {
      console.log("oploverz: " + server + " tidak didukung (belum ada ekstraktor untuk " + hostOf(url) + ")");
      return [];
    }
    const found = await extractByHost(this, url, pageUrl, siteQuality, "Hardsub ID");
    return found.videos.map(label);
  }

  /**
   * `upbolt.to/e/<code>` shows a play button whose form posts
   * `op=embed&file_code=<code>&auto=1` to `/dl`; the answer is the player page,
   * with `file:"<HLS master>"` in its jwplayer setup.
   *
   * The POST is usually Cloudflare-challenged (`cf-mitigated: challenge`). The
   * app's client resolves that itself (headless WebView / FlareSolverr, up to
   * two tries) before we read the response. When it still does not clear, we
   * open the page in the app's WebView and replay the /dl POST in-page, where
   * the WebView's own cf_clearance applies (evaluateJavascriptViaWebview).
   */
  async upbolt(embedUrl) {
    const origin = (/^https?:\/\/[^/]+/.exec(embedUrl) || [""])[0];
    const code = safeString(embedUrl.split("?")[0].split("/").pop()).replace(/\.html$/, "");
    if (!origin || !code) return [];
    const body = "op=embed&file_code=" + encodeQuery(code) + "&auto=1&referer=" + encodeQuery(this.getBaseUrl() + "/");

    let master = "";
    let challenged = false;
    try {
      const headers = this.headersFor(embedUrl);
      headers.Origin = origin;
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      const res = await this.client.post(origin + "/dl", headers, body);
      if (res && res.statusCode === 200) {
        const m = /file\s*:\s*"(https?:\/\/[^"]+\.m3u8[^"]*)"/.exec(safeString(res.body));
        master = m ? m[1] : "";
      } else if (res && oploUpboltChallenge(res)) {
        challenged = true;
      } else {
        console.log("oploverz: upbolt menjawab HTTP " + (res && res.statusCode));
      }
    } catch (e) {
      console.log("oploverz: upbolt POST gagal: " + e);
    }
    if (master) return this.upboltFromMaster(embedUrl, origin, master);

    if (challenged) {
      console.log("oploverz: upbolt tertahan Cloudflare; mencoba lewat WebView");
      const webMaster = await this.upboltViaWebview(embedUrl, body);
      if (webMaster) return this.upboltFromMaster(embedUrl, origin, webMaster);
      this.upboltChallenged = true;
      return [];
    }
    console.log("oploverz: upbolt tanpa playlist (" + code + ")");
    return [];
  }

  /** A /dl master URL -> the per-variant video list (fetch and split the playlist). */
  async upboltFromMaster(embedUrl, origin, masterUrl) {
    const playHeaders = this.headersFor(origin + "/");
    let variants = [];
    try {
      variants = hlsVariants(masterUrl, await this.fetch(masterUrl, playHeaders));
    } catch (e) {
      console.log("oploverz: master upbolt gagal: " + e);
    }
    const list = variants.length ? variants : [{ url: masterUrl, quality: "" }];
    return list.map(function (v) {
      return { url: v.url, originalUrl: oploHlsDownloadHint(v.url, embedUrl), quality: v.quality, headers: playHeaders };
    });
  }

  /**
   * Cloudflare fallback for upbolt: load the embed page in the app's WebView
   * (it solves the challenge), then POST /dl in-page and poll until the player
   * page answers with its HLS master. Returns the master URL, or "" on failure.
   */
  async upboltViaWebview(embedUrl, dlBody) {
    const script =
      "(function(){" +
      "var b=" + JSON.stringify(dlBody) + ";" +
      'function done(v){try{window.flutter_inappwebview.callHandler("setResponse",v)}catch(e){}}' +
      "var n=0;" +
      'function go(){fetch("/dl",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:b,credentials:"include"})' +
      ".then(function(r){return r.text()})" +
      '.then(function(h){var m=/file\\s*:\\s*"([^"]+\\.m3u8[^"]*)"/.exec(h);' +
      "if(m){done(m[1]);return}" +
      'if(n<40){n++;setTimeout(go,1000)}else done("")})' +
      '.catch(function(){if(n<40){n++;setTimeout(go,1000)}else done("")});' +
      "}" +
      "go();" +
      "})();";
    try {
      const out = safeString(await evaluateJavascriptViaWebview(embedUrl, {}, [script], 45));
      const m = /^(https?:\/\/[^\s"]+\.m3u8[^\s"]*)$/i.exec(out);
      return m ? m[1] : "";
    } catch (e) {
      console.log("oploverz: WebView upbolt gagal: " + e);
      return "";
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
      select("sort", "Urutkan", OPLO_SORTS),
      select("genre", "Genre", [["Semua", ""]].concat(OPLO_GENRES)),
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(OPLO_SERVERS);
  }
}

function oploSelected(filters) {
  const out = { sort: "", genre: "" };
  (filters || []).forEach(function (filter) {
    if (!filter || !filter.values || !filter.type) return;
    const option = filter.values[parseInt(filter.state, 10) || 0];
    if (option) out[filter.type] = safeString(option.value);
  });
  return out;
}

/**
 * Mangayomi's downloader only takes a URL whose path ends in a video extension;
 * Abyss's `/sora/<size>/<token>` has none, so every episode answered "No
 * downloadable URL". The CDN serves the identical file at `<token>.mp4` (206,
 * video/mp4, same byte length; verified 2026-11-20), which the downloader
 * accepts. A trailing `/video.mp4` would 404, and a query or fragment would not
 * count, since only the path is checked.
 */
function oploDownloadableAbyss(url) {
  const value = safeString(url);
  const m = /^(https?:\/\/[^/?#]+\/sora\/\d+\/[^/?#]+?)((?:[?#].*)?)$/i.exec(value);
  if (!m || /\.mp4$/i.test(m[1])) return value;
  return m[1] + ".mp4" + m[2];
}

/**
 * Mangayomi only downloads HLS when `url` or `originalUrl` ends in ".m3u8".
 * Upbolt's signed playlists end in `.m3u8?t=<token>`, so these episodes were
 * not downloadable. The app always fetches `url`, and reads `originalUrl` only
 * for local playback, so `url` stays the signed address. `originalUrl` gets the
 * same address without its query, which ends in ".m3u8" and is never fetched.
 * Unlike the `&_=.m3u8` suffix that Otaku Desu uses, this leaves the URL the
 * player and the downloader see untouched. That matters here: upbolt could not
 * be reached from the build machine (Cloudflare), so whether its CDN tolerates
 * an extra parameter is unverified.
 */
function oploHlsDownloadHint(url, fallback) {
  const bare = safeString(url).replace(/[?#].*$/, "");
  return /\.m3u8?$/i.test(bare) ? bare : fallback;
}

function oploHasNext(meta) {
  return !!(meta && meta.currentPage < meta.lastPage);
}

/** Posters arrive absolute or as `posters/<file>` under the uploads folder. */
function oploPoster(poster) {
  const value = safeString(poster);
  if (!value) return "";
  return /^https?:\/\//i.test(value) ? value : OPLO_UPLOADS + value.replace(/^\/+/, "").replace(/^uploads\//, "");
}

/** "/series/<slug>", "/series/<slug>/episode/3", "/movie/<slug>/..." -> "<slug>". */
function oploSlug(url) {
  const match = /\/(?:series|movie)\/([^/?#]+)/.exec(safeString(url));
  return match ? match[1] : "";
}

/**
 * Filedon and Pixeldrain links from the episode's `downloadUrl`:
 * `[{format, resolutions: [{quality, download_links: [{host, url}]}]}]`.
 * Other download hosts are skipped, and so is a file already in `streamUrl`.
 */
/**
 * SvelteKit's `__data.json` node data (the `devalue` format): a flat array
 * where index 0 is the root and every object field or array item is an index
 * into that array. Negative indices are special values (-1 undefined,
 * -3 NaN, -4/-5 +/-Infinity, -6 -0). Tagged arrays (["Date", iso], ...) keep
 * their first value, which is all the extension reads from them.
 */
function oploUnflatten(values) {
  const memo = {};
  function hydrate(index) {
    if (typeof index !== "number" || index < 0) {
      if (index === -3) return NaN;
      if (index === -4) return Infinity;
      if (index === -5) return -Infinity;
      if (index === -6) return -0;
      return undefined;
    }
    if (Object.prototype.hasOwnProperty.call(memo, index)) return memo[index];
    const value = values[index];
    if (value === null || typeof value !== "object") {
      memo[index] = value;
      return value;
    }
    if (Array.isArray(value)) {
      if (typeof value[0] === "string") {
        memo[index] = value.length > 1 ? value[1] : null;
        return memo[index];
      }
      const list = [];
      memo[index] = list;
      for (let i = 0; i < value.length; i++) list.push(hydrate(value[i]));
      return list;
    }
    const out = {};
    memo[index] = out;
    for (const key in value) {
      if (Object.prototype.hasOwnProperty.call(value, key)) out[key] = hydrate(value[key]);
    }
    return out;
  }
  return hydrate(0);
}

function oploDownloadFiles(episode, streams) {
  const seen = {};
  (streams || []).forEach(function (s) {
    const url = s && s.url;
    if (oploFiledonKey(url)) seen["f:" + oploFiledonKey(url)] = true;
    if (oploPixeldrainId(url)) seen["p:" + oploPixeldrainId(url)] = true;
  });
  const out = [];
  ((episode && episode.downloadUrl) || []).forEach(function (format) {
    ((format && format.resolutions) || []).forEach(function (res) {
      ((res && res.download_links) || []).forEach(function (link) {
        const url = safeString(link && link.url);
        const filedon = oploFiledonKey(url);
        const pixeldrain = oploPixeldrainId(url);
        const key = filedon ? "f:" + filedon : pixeldrain ? "p:" + pixeldrain : "";
        if (!key || seen[key]) return;
        seen[key] = true;
        out.push({
          url: url,
          quality: safeString(res && res.quality),
          format: oploFormatName(format && format.format),
          host: filedon ? "Filedon" : "Pixeldrain",
        });
      });
    });
  });
  return out;
}

/**
 * The download list's format as a short label. New episodes come as "mp4",
 * "mkv" and "mkv | versi hemat" (x265, about half the size) at each
 * resolution; without it the three read as the same "1080p · Filedon".
 * MP4 is the plain case and gets no label.
 */
function oploFormatName(format) {
  const text = cleanText(format).toLowerCase();
  if (!text || text === "mp4") return "";
  const kind = /mkv/.test(text) ? "MKV" : /mp4/.test(text) ? "MP4" : text.toUpperCase();
  return /hemat|x265|hevc/.test(text) ? kind + " hemat" : kind;
}

function oploFileNote(resolution, format) {
  return ["Hardsub ID", format, resolution ? "" : "file asli"].filter(Boolean).join(" · ");
}

/** Filedon/Pixeldrain file key -> the resolution the download list gives it. */
function oploListedQualities(episode) {
  const out = {};
  ((episode && episode.downloadUrl) || []).forEach(function (format) {
    ((format && format.resolutions) || []).forEach(function (res) {
      const quality = oploResolution(res && res.quality);
      if (!quality) return;
      ((res && res.download_links) || []).forEach(function (link) {
        const url = safeString(link && link.url);
        const key = oploFiledonKey(url) ? "f:" + oploFiledonKey(url) : oploPixeldrainId(url) ? "p:" + oploPixeldrainId(url) : "";
        if (key && !out[key]) out[key] = quality;
      });
    });
  });
  return out;
}

/** The episode's one download resolution ("1080p"), or "" when it lists none or several. */
function oploOnlyQuality(episode) {
  const seen = [];
  ((episode && episode.downloadUrl) || []).forEach(function (format) {
    ((format && format.resolutions) || []).forEach(function (res) {
      const quality = oploResolution(res && res.quality);
      if (quality && seen.indexOf(quality) === -1) seen.push(quality);
    });
  });
  return seen.length === 1 ? seen[0] : "";
}

function oploListedQuality(listed, url) {
  if (!listed) return "";
  const key = oploFiledonKey(url) ? "f:" + oploFiledonKey(url) : oploPixeldrainId(url) ? "p:" + oploPixeldrainId(url) : "";
  return (key && listed[key]) || "";
}

/** "https://pixeldrain.com/u/AbC" (or /api/file/AbC) -> "AbC"; "" otherwise. */
function oploPixeldrainId(url) {
  const m = /pixeldrain\.[a-z]+\/(?:u|api\/file)\/([A-Za-z0-9]+)/i.exec(safeString(url));
  return m ? m[1] : "";
}

/** "720p" -> "720p", "4k"/"2160p" -> "2160p", "HD"/"M-HADE" -> "". */
function oploResolution(label) {
  const text = safeString(label);
  if (/\b4k\b/i.test(text)) return "2160p";
  return resolutionOf(text);
}

/** "https://filedon.co/view/AbC" -> "AbC"; "" for anything that is not a Filedon file. */
function oploFiledonKey(url) {
  const m = /filedon\.[a-z]+\/(?:view|embed|download)\/([^/?#]+)/i.exec(safeString(url));
  return m ? m[1] : "";
}

/**
 * A download file without a known resolution sorts last in sortVideos, behind
 * even Blogger's 360p. Every such file measured (30 Nov 2026: AOT, Naruto,
 * One Piece episode 1) was 480p-720p, so it is placed just before the first
 * video below 480p instead, or kept where it is when there is none.
 */
function oploPlaceUnknownFiles(videos) {
  const unknown = [];
  const rest = [];
  videos.forEach(function (v) {
    if ((v.server === "Filedon" || v.server === "Pixeldrain") && !qualityHeight(v.quality)) unknown.push(v);
    else rest.push(v);
  });
  if (!unknown.length) return videos;
  let at = rest.length;
  for (let i = 0; i < rest.length; i++) {
    const h = qualityHeight(rest[i].quality);
    if (h && h < 480) { at = i; break; }
  }
  return rest.slice(0, at).concat(unknown, rest.slice(at));
}

/** Milliseconds as a string, the form the app stores; "" for the API's 1970 placeholder. */
function oploDate(iso) {
  const time = Date.parse(safeString(iso));
  return time > 86400000 ? String(time) : "";
}

function oploServer(url) {
  const host = hostOf(url);
  if (/upbolt/i.test(host)) return "Upbolt";
  if (/filedon/i.test(host)) return "Filedon";
  if (/blogger|blogspot/i.test(host)) return "Blogger";
  if (/abyss/i.test(host)) return "Abyss";
  if (/dailymotion/i.test(host)) return "Dailymotion";
  return host || "Server";
}

/**
 * True when a client response is a Cloudflare challenge. The app flags the
 * real signal in the `cf-mitigated: challenge` response header; the "Just a
 * moment" body marker is a fallback for responses that carry it without the
 * header. Either one means the plain request did not get through.
 */
function oploUpboltChallenge(res) {
  if (!res || res.statusCode < 400) return false;
  const headers = res.headers || {};
  for (const key in headers) {
    if (key.toLowerCase() === "cf-mitigated" && safeString(headers[key]).toLowerCase() === "challenge") {
      return true;
    }
  }
  return /Just a moment|challenge-platform/i.test(safeString(res.body));
}
