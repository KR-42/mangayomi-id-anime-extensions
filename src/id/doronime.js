// Doronime (https://doronime.id) — a Laravel fansub site that serves downloads
// only: every episode page lists .mkv files on Google Drive / AceFile instead
// of a player. This source walks the site's own download chain to hand the
// player a direct Google Drive URL.
//
// Chain (verified live 8 Dec 2026):
//   episode page  -> #contentLink groups (1080p/720p/480p, Mkv/h265)
//   /download?id=<Laravel-encrypted id>  sets uuid + session cookies and an
//                                        inline CSRF token
//   POST /safelink (cookies + meta token, X-Requested-With) -> /go/<n>
//   GET /go/<n> (session cookie)       -> 302 to a shortener, whose url=
//                                         parameter is the real Drive link
//   drive.google.com/uc?export=download&id=... -> drive.usercontent.google.com
//
// Two shorteners are in use. The older `pemendek.mekatik.my.id` answers with a
// plain 302 carrying `?url=<Drive>`, which the extension follows. Newer links
// go through a JS gate (`teknosimple.com` -> `bahasteknologi.com`) that builds a
// browser fingerprint and verifies it with POST /api/session, /api/verify and
// /api/go, with an optional Turnstile. Replaying that fingerprint from a
// script is evasion, so it is not attempted: for those links the extension
// loads the download page in the app's own WebView and reads the address the
// gate navigates to. That is the same "let a real browser solve it" path this
// repo uses for Cloudflare, not a bypass.
//
// Only Google Drive files are played. AceFile's own player needs an account
// (/d/<token> -> /login), but its public resource_check names the same Drive
// file, so AceFile links are a fallback route to that file (acefileVideo).
//
// The app downloads only URLs whose path ends in a video extension
// (download_provider.dart isMediaVideo), and its cached UA is not trusted by
// Google Drive (the "Lavf"/VLC UAs receive the virus-scan HTML), so the media
// entries carry a `.mkv` path suffix plus an explicit browser User-Agent.

const mangayomiSources = [{
  "name": "Doronime",
  "lang": "id",
  "baseUrl": "https://doronime.id",
  "apiUrl": "",
  "iconUrl": "icons/doronime.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": false,
  "version": "0.1.9",
  "pkgPath": "anime/src/id/doronime.js",
  "hasCloudflare": false,
  "notes": "Situs unduhan (tanpa pemutar). v0.1.9: sejak akhir Des 2026 kebanyakan episode baru diunggah Doronime sebagai arsip ZIP (bukan video), yang membuat pemutar memuat terus tanpa hasil; berkas ZIP/RAR kini dilewati dan aplikasi langsung memberi tahu alasannya. Episode yang masih berupa .mkv tetap diputar seperti biasa. v0.1.6: pesan error menyebut langkah yang gagal (halaman unduhan, safelink, /go, Google Drive) plus petunjuk DNS Pribadi bila situs terblokir; tanggal episode juga muncul di AnymeX; label AceFile disamakan dengan GDrive. v0.1.5: daftar Server yang diutamakan berisi GDrive dan AceFile, dan tiap entri video kini membawa nama servernya (sebelumnya GDrive tidak berlabel, jadi pengaturan server tidak pernah cocok). AceFile ditawarkan sebagai cadangan jika jalur Google Drive gagal — berkasnya memang sama, jadi menampilkannya bersamaan hanya menggandakan kualitas. v0.1.4: AceFile jadi server (diputar dari berkas Drive yang sama, tanpa akun); mirror berkas situs bisa diunduh. v0.1.3: mirror berkas situs dikenali. v0.1.2: referer ke Google Drive dihapus. v0.1.1: gerbang iklan dibuka di WebView. Berkas .mkv softsub. Situs diblokir DNS operator Indonesia; pakai DNS Pribadi (dns.adguard-dns.com) atau VPN. Domain bisa berpindah; atur di Pengaturan sumber. v0.1.7: Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan. v0.1.8: Episode yang tautannya langsung mengarah ke Google Drive atau AceFile (tanpa pemendek) kini bisa diputar; sebelumnya dianggap gerbang iklan dan gagal."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// @@INLINE_SHARED@@

const DORO_SERVERS = ["GDrive", "AceFile"];

// Genre slugs from /genre (8 Dec 2026).
const DORO_GENRES = [
  ["Aksi", "aksi"], ["Aktivitas Gadis Imut", "aktivitas-gadis-imut"],
  ["Aktor Dewasa", "aktor-dewasa"], ["Antariksa", "antariksa"],
  ["Antropomorfik", "antropomorfik"], ["Asmara", "asmara"],
  ["Autobiografi", "autobiografi"], ["Avant Garde", "avant-garde"],
  ["Bela Diri", "bela-diri"], ["Berandal", "berandal"],
  ["Bertahan Hidup", "bertahan-hidup"], ["Bokep", "bokep"],
  ["Boys Love", "boys-love"], ["Budaya Otaku", "budaya-otaku"],
  ["Cerita", "cerita"], ["Detektif", "detektif"], ["Dokumenter", "dokumenter"],
  ["Dukun", "dukun"], ["Dunia Hiburan", "dunia-hiburan"], ["Dunia Lain", "dunia-lain"],
  ["Erotica", "erotica"], ["Gadis Berwibawa", "gadis-berwibawa"],
  ["Gadis Idol", "gadis-idol"], ["Gadis Sihir", "gadis-sihir"],
  ["Ganti Kemaluan", "ganti-kemaluan"], ["Gim Strategi", "gim-strategi"],
  ["Hehe", "hehe"], ["High Stakes Game", "high-stakes-game"], ["Horor", "horor"],
  ["Iblis", "iblis"], ["Idol", "idol"], ["Intelektual", "intelektual"],
  ["Kalangan Anak-Anak", "kalangan-anak-anak"], ["Kalangan Remaja", "kalangan-remaja"],
  ["Kemampuan Super", "kemampuan-super"], ["Keseharian", "keseharian"],
  ["Khayalan", "khayalan"], ["Kids", "kids"], ["Komedi", "komedi"],
  ["Konflik", "konflik"], ["Kuliner", "kuliner"], ["Lelucon", "lelucon"],
  ["Lintas Busana", "lintas-busana"], ["Love Status Quo", "love-status-quo"],
  ["Mafia", "mafia"], ["Mahluk Aneh", "mahluk-aneh"], ["Medis", "medis"],
  ["Mengira Kelanjutan", "mengira-kelanjutan"], ["Mental Jebol", "mental-jebol"],
  ["Militer", "militer"], ["Misteri", "misteri"], ["Mitologi", "mitologi"],
  ["Musik", "musik"], ["Netorare", "netorare"], ["Olahraga", "olahraga"],
  ["Olahraga Beregu", "olahraga-beregu"], ["Parodi", "parodi"],
  ["Pekerja", "pekerja"], ["Pemerasan", "pemerasan"], ["Penjelajah", "penjelajah"],
  ["Penjelajah Waktu", "penjelajah-waktu"], ["Penjelmaan", "penjelmaan"],
  ["Pentas Seni", "pentas-seni"], ["Perebutan Pria", "perebutan-pria"],
  ["Perebutan Wanita", "perebutan-wanita"], ["Permainan", "permainan"],
  ["Permainan Elektronik", "permainan-elektronik"], ["Persahabatan", "persahabatan"],
  ["Persahabatan Wanita", "persahabatan-wanita"], ["Persenggamaan", "persenggamaan"],
  ["Porigami", "porigami"], ["Post-Apocalyptic", "post-apocalyptic"],
  ["Pria Tampan", "pria-tampan"], ["Racing", "racing"], ["Religi", "religi"],
  ["Robot", "robot"], ["Sadistis", "sadistis"], ["Samurai", "samurai"],
  ["Sekolah", "sekolah"], ["Semi", "semi"], ["Sihir", "sihir"],
  ["Subteks Romantis", "subteks-romantis"], ["Tegang", "tegang"],
  ["Teknologi", "teknologi"], ["Urban Fantasy", "urban-fantasy"],
  ["Vampir", "vampir"], ["Villainess", "villainess"], ["Wali", "wali"],
];

/** Episode paths look like /anime/<slug>/episode-11-end; batch is /batch. */
const DORO_EPISODE = /\/(episode-[^/?#]+|batch)(?:[/?#]|$)/i;

const DORO_CHAIN_ERROR =
  "Doronime: tautan unduhan tidak bisa dibuka. Coba lagi beberapa saat, atau buka " +
  "episode lewat tombol WebView aplikasi untuk mengambil tautannya sendiri.";

// The chain uses the app's Dart HTTP client (see resolveSafelink), which does
// not go through the app's own DNS-over-HTTPS setting. On an Indonesian ISP the
// site then resolves to the block page and the chain fails while listings
// (default client, DoH-aware) still work. Android's Private DNS covers both.
const DORO_DNS_HINT =
  "Jika daftar anime tampil tetapi episode gagal: rantai unduhan tidak memakai " +
  "DoH aplikasi, jadi pakai DNS Pribadi Android (Setelan > Jaringan > DNS " +
  "Pribadi: dns.adguard-dns.com) atau VPN.";

/** A failure of one chain step, kept so the final error can name it. */
function doroStepError(step, detail) {
  const err = new Error("langkah " + step + (detail ? ": " + detail : ""));
  err.doroStep = true;
  return err;
}

/** Shorteners that only resolve inside a browser (see gateViaWebview). */
const DORO_GATE_HOSTS = /^(.*\.)?(teknosimple|bahasteknologi|litetekno)\.com$/i;
// Hosts /go may point at directly; their URL is the file, not a gate.
const DORO_FILE_HOSTS = /^(drive\.google\.com|drive\.usercontent\.google\.com|drive\.mekatik\.my\.id|(www\.)?acefile\.co)$/i;

const DORO_MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, mei: 4, jun: 5, jul: 6,
  aug: 7, agu: 7, agt: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, des: 11,
};

/**
 * "Dec 07, 2026" -> epoch milliseconds as a string, "" when it does not parse.
 * Parsed here rather than with the app's parseDates, which AnymeX lacks.
 */
function doroDate(value) {
  const m = /([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(safeString(value));
  if (!m) return "";
  const month = DORO_MONTHS[m[1].toLowerCase()];
  if (month === undefined) return "";
  const time = new Date(Number(m[3]), month, Number(m[2])).getTime();
  return isNaN(time) ? "" : String(time);
}

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://doronime.id");
  }

  get supportsLatest() {
    return true;
  }

  // ------------------------------------------------------------ listings

  /**
   * Catalogue pages are 20 cards of `a.Card` (the grid). `div.Card` is used by
   * the sidebar rows (Movie Terbaru / Anime Ongoing), so selecting anchors only
   * keeps those out.
   */
  parseCards(doc) {
    const list = [];
    const seen = {};
    const anchors = doc.select("a.Card[href]") || [];
    for (let i = 0; i < anchors.length; i++) {
      const anchor = anchors[i];
      const href = safeString(anchor.attr("href"));
      if (href.indexOf("/anime/") === -1) continue;
      const link = this.relativize(href);
      if (seen[link]) continue;
      seen[link] = true;
      const img = anchor.selectFirst(".Card__image img");
      list.push(this.item(
        anchor.attr("title") || anchor.selectFirst(".Card__caption small").text,
        safeString(img.attr("src") || img.attr("data-src")),
        href,
      ));
    }
    return list;
  }

  /** The body of the tab whose header text matches, or null when absent. */
  sectionBody(doc, match) {
    const tabs = doc.select("div.Content__tabs") || [];
    for (let i = 0; i < tabs.length; i++) {
      const header = cleanText(tabs[i].selectFirst(".Content__tabs-header").text);
      if (!match.test(header)) continue;
      return tabs[i].selectFirst(".Content__tabs-body");
    }
    return null;
  }

  /** Episode/batch cards inside the "Anime Terbaru" tab (duplicated by design). */
  parseLatestCards(doc) {
    const body = this.sectionBody(doc, /^anime terbaru$/i);
    if (!body) return [];
    const anchors = body.select("a[href]") || [];
    const seen = {};
    const list = [];
    for (let i = 0; i < anchors.length; i++) {
      const anchor = anchors[i];
      const href = safeString(anchor.attr("href"));
      if (!DORO_EPISODE.test(href)) continue;
      const link = this.relativize(href);
      if (seen[link]) continue;
      seen[link] = true;
      const img = anchor.selectFirst("img");
      list.push(this.item(
        anchor.attr("title") || anchor.text,
        safeString(img.attr("src") || img.attr("data-src")),
        href,
      ));
    }
    return list;
  }

  pageNumber(page) {
    const n = parseInt(page, 10);
    return n > 0 ? n : 1;
  }

  /**
   * True when the pagination bar links to a page beyond `n`.
   *
   * lastPageNumber() would read the largest link on screen, which is only a
   * window of nearby pages on some listings (the home page shows 1..4 while
   * more exist), so it would stop the infinite scroll early. Looking for a
   * higher page number is exact.
   */
  hasPageAfter(doc, n) {
    const links = doc.select("nav.Pagination a.Pagination__page-link[href]") || [];
    for (let i = 0; i < links.length; i++) {
      const match = /[?&]page=(\d+)/.exec(safeString(links[i].attr("href")));
      if (match && parseInt(match[1], 10) > n) return true;
    }
    return false;
  }

  async getPopular(page) {
    const n = this.pageNumber(page);
    const doc = await this.fetchDoc(this.resolve("/anime?page=" + n));
    if (!doc) return this.emptyPage();
    return { list: this.parseCards(doc), hasNextPage: this.hasPageAfter(doc, n) };
  }

  async getLatestUpdates(page) {
    const n = this.pageNumber(page);
    const doc = await this.fetchDoc(this.resolve(n === 1 ? "/" : "/?page=" + n));
    if (!doc) return this.emptyPage();
    return { list: this.parseLatestCards(doc), hasNextPage: this.hasPageAfter(doc, n) };
  }

  selectedRoute(filters) {
    if (!filters || !filters.length) return "";
    for (let i = 0; i < filters.length; i++) {
      const filter = filters[i];
      if (!filter || filter.name !== "Kategori") continue;
      const option = (filter.values || [])[parseInt(filter.state, 10) || 0];
      return option ? safeString(option.value) : "";
    }
    return "";
  }

  async search(query, page, filters) {
    const n = this.pageNumber(page);
    const text = cleanText(query);
    const route = this.selectedRoute(filters);

    if (text) {
      const doc = await this.fetchDoc(this.resolve("/search?s=" + encodeQuery(text) + "&page=" + n));
      if (!doc) return this.emptyPage();
      // Only the "Pencarian Anime" tab is the answer; "Anime Lainnya" below it
      // is a filler grid the site shows when nothing matches (verified live).
      const body = this.sectionBody(doc, /^pencarian anime\b/i);
      return {
        list: body ? this.parseCards(body) : [],
        hasNextPage: this.hasPageAfter(doc, n),
      };
    }

    // A category only applies without a keyword, like the site's browse links.
    if (!route) return this.emptyPage();
    const doc = await this.fetchDoc(this.resolve(route + "?page=" + n));
    if (!doc) return this.emptyPage();
    return { list: this.parseCards(doc), hasNextPage: this.hasPageAfter(doc, n) };
  }

  // -------------------------------------------------------------- detail

  /** /anime/<slug>/episode-X and /batch both belong to the series page. */
  seriesUrl(url) {
    const absolute = this.resolve(url);
    const match = /^(https?:\/\/[^/]+\/anime\/[^/?#]+)/i.exec(absolute);
    return match ? match[1] : absolute;
  }

  headerItemValue(doc, label) {
    const items = doc.select("div.Content__header-caption-item") || [];
    for (let i = 0; i < items.length; i++) {
      const bold = cleanText(items[i].selectFirst("b").text).toLowerCase();
      if (bold.indexOf(label) !== 0) continue;
      return items[i].selectFirst("span");
    }
    return null;
  }

  async getDetail(url) {
    const pageUrl = this.seriesUrl(url);
    const empty = { name: "", imageUrl: "", link: this.relativize(pageUrl), description: "", episodes: [] };
    const doc = await this.fetchDoc(pageUrl);
    if (!doc) return empty;

    const title = cleanText(doc.selectFirst("h5.Content__title").text)
      .replace(/\s*subtitle\s+indonesia\s*$/i, "")
      .replace(/^\[batch\]\s*/i, "");
    if (!title) {
      console.log("doronime: detail tidak terbaca: " + pageUrl);
      return empty;
    }

    const statusSpan = this.headerItemValue(doc, "status");
    const statusText = statusSpan ? cleanText(statusSpan.text).toLowerCase() : "";
    const synopsis = this.sectionBody(doc, /^sinopsis$/i);
    const description = synopsis
      ? cleanText(decodeEntities((synopsis.select("p") || []).map(function (p) { return p.text; }).join(" ")))
      : "";

    return {
      name: title,
      imageUrl: safeString(doc.selectFirst("div.Content__header-image img").attr("src")),
      link: this.relativize(pageUrl),
      description: description,
      author: "",
      artist: "",
      status: /ongoing/i.test(statusText) ? 0 : /completed|tamat/i.test(statusText) ? 1 : 5,
      genre: this.genresOf(doc),
      episodes: this.episodesOf(doc),
    };
  }

  genresOf(doc) {
    const out = [];
    const anchors = doc.select("div.Content__header-caption a[href]") || [];
    for (let i = 0; i < anchors.length; i++) {
      const href = safeString(anchors[i].attr("href"));
      if (href.indexOf("/genre/") === -1) continue;
      const name = cleanText(anchors[i].text);
      if (name && out.indexOf(name) === -1) out.push(name);
    }
    return out;
  }

  episodesOf(doc) {
    const rows = doc.select("div.Content__table-body.form-row") || [];
    const episodes = [];
    for (let i = 0; i < rows.length; i++) {
      const label = cleanText(rows[i].selectFirst("div.col a").text);
      if (/^batch$/i.test(label)) continue;
      const anchor = rows[i].selectFirst("div.col-9 a[href]");
      const href = safeString(anchor.attr("href")) || safeString(rows[i].selectFirst("div.col a[href]").attr("href"));
      if (!href) continue;
      const url = this.relativize(href);
      const name = cleanEpisodeName(anchor.text || label, "");
      const date = cleanText(rows[i].selectFirst("div.d-none.d-md-block.col").text);
      episodes.push({
        name: name || label,
        url: url,
        dateUpload: doroDate(date),
        scanlator: "",
        thumbnailUrl: "",
        description: "",
        duration: "",
        downloadSize: "",
        isFiller: /filler/i.test(label),
      });
    }
    return episodes;
  }

  // -------------------------------------------------------------- videos

  /** Case-insensitive header lookup (rhttp lowercases, Dart http does not). */
  headerOf(res, name) {
    const headers = (res && res.headers) || {};
    const keys = Object.keys(headers);
    const want = name.toLowerCase();
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === want) return safeString(headers[keys[i]]);
    }
    return "";
  }

  /**
   * Pick the session cookies out of Set-Cookie. Laravel sends `uuid` (the
   * safelink guard), `XSRF-TOKEN` and `doronime_session`; the app's own cookie
   * store is not populated from response headers, so the chain must carry
   * them itself. Values are base64url without commas, but expiry dates are
   * not, so only the three known names are matched.
   */
  absorbCookies(res, jar) {
    const raw = this.headerOf(res, "set-cookie");
    const names = ["uuid", "XSRF-TOKEN", "doronime_session"];
    for (let i = 0; i < names.length; i++) {
      const match = new RegExp("(?:^|[;,])\\s*" + names[i] + "=([^;,\\s]+)").exec(raw);
      if (match) jar[names[i]] = match[1];
    }
    return jar;
  }

  cookieHeader(jar) {
    const parts = [];
    const keys = Object.keys(jar);
    for (let i = 0; i < keys.length; i++) parts.push(keys[i] + "=" + jar[keys[i]]);
    return parts.join("; ");
  }

  /**
   * Walk /download?id= -> /safelink -> /go and report the result.
   *
   * Returns `{ target }` (a file-host URL) or `{ gate }` (a shortener that
   * only resolves in a browser, see gateViaWebview). Uses the app's Dart HTTP
   * client: it exposes Set-Cookie values joined, while the default Rust client
   * collapses repeated headers into one, dropping the `uuid` the POST needs
   * (verified live).
   */
  async resolveSafelink(downloadUrl) {
    // followRedirects:false so the /go hop's Location is readable; the two GETs
    // before it answer 200 directly.
    const client = new Client({ useDartHttpClient: true, followRedirects: false });
    const ua = this.userAgent();
    const baseHeaders = {
      "User-Agent": ua,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8",
    };
    const jar = {};

    let res = null;
    try {
      res = await client.get(downloadUrl, baseHeaders);
      if (res && res.statusCode >= 300 && res.statusCode < 400) {
        const next = this.headerOf(res, "location");
        this.absorbCookies(res, jar);
        res = next ? await client.get(resolveUrl(downloadUrl, next), baseHeaders) : null;
      }
    } catch (e) {
      // A TLS/handshake or lookup failure here is almost always the ISP block
      // page answering for doronime.id (see DORO_DNS_HINT).
      throw doroStepError("halaman unduhan", "koneksi gagal (" + e + ")");
    }
    this.absorbCookies(res, jar);
    const page = res ? safeString(res.body) : "";
    const csrf = /name="csrf-token"\s+content="([^"]+)"/i.exec(page);
    if (!csrf) {
      throw doroStepError("halaman unduhan", "HTTP " + (res ? res.statusCode : "-") + ", token tidak ada");
    }
    if (!jar.uuid) throw doroStepError("halaman unduhan", "cookie uuid tidak terbaca");

    const idMatch = /[?&]id=([^&#]+)/.exec(downloadUrl);
    if (!idMatch) throw doroStepError("halaman unduhan", "id tautan tidak ada");
    const id = idMatch[1];
    const origin = this.getBaseUrl();

    const post = await client.post(origin + "/safelink", {
      "User-Agent": ua,
      Accept: "application/json, text/javascript, */*; q=0.01",
      "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8",
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "X-Requested-With": "XMLHttpRequest",
      "X-CSRF-TOKEN": csrf[1],
      Cookie: this.cookieHeader(jar),
      Referer: downloadUrl,
    }, "id=" + encodeURIComponent(id));
    this.absorbCookies(post, jar);

    let payload = null;
    try {
      payload = JSON.parse(safeString(post && post.body));
    } catch (e) {
      payload = null;
    }
    const goUrl = payload && payload.data && payload.data.url ? safeString(payload.data.url) : "";
    if (!goUrl) {
      throw doroStepError("safelink", "HTTP " + (post ? post.statusCode : "-") +
        (payload && payload.message ? " " + payload.message : ""));
    }

    // The hop is authorised by the session cookie plus the download page as
    // Referer; either alone redirects back to the home page (verified).
    const go = await client.get(resolveUrl(origin, goUrl), {
      "User-Agent": ua,
      Accept: baseHeaders.Accept,
      "Accept-Language": baseHeaders["Accept-Language"],
      Cookie: this.cookieHeader(jar),
      Referer: downloadUrl,
    });
    const location = this.headerOf(go, "location");
    if (!location) throw doroStepError("/go", "HTTP " + (go ? go.statusCode : "-") + " tanpa pengalihan");
    // Some links skip the shortener and /go answers with the file host itself
    // (seen Dec 2026: drive.google.com/uc?... and acefile.co/f/<n>). That is
    // already the destination, not a gate.
    const absolute = resolveUrl(origin, location);
    if (DORO_FILE_HOSTS.test(hostOf(absolute))) return { target: absolute };
    // The older shortener puts the destination in ?url=; the newer one is a
    // plain alias that only a browser can cash in.
    const encoded = /[?&]url=([^&]+)/.exec(location);
    if (!encoded) return { gate: resolveUrl(origin, location) };

    let target = "";
    try {
      target = decodeURIComponent(encoded[1]);
    } catch (e) {
      target = "";
    }
    if (!target) return { gate: resolveUrl(origin, location) };
    return { target: target };
  }

  /**
   * Let the app's own WebView finish the JS gate and report where it goes.
   *
   * The gate (`bahasteknologi.com`) is not an automatic redirect: the landing
   * page hands off to an article page whose script fingerprints the browser,
   * opens a session (POST /api/session), and waits for the visitor to press its
   * buttons ("Open" -> 10 s wait -> "Next" -> verify -> "Go to Link"). Only
   * then does /api/go answer with the file-host URL. Replaying those calls from
   * a script does not work — the server answers "Unknown session" for a
   * fingerprint it did not see a browser compute (verified live 10 Dec 2026),
   * so the page must run in a real WebView and its own buttons must be pressed.
   *
   * Two things make this reliable:
   *  - The final URL is read from the gate's *own* /api/go and /api/verify
   *    responses (wrapped fetch), because the page navigates to it immediately
   *    and an in-page timer would be destroyed by that navigation.
   *  - Buttons are matched by their visible label and clicked once each, with a
   *    cooldown, so the "Wait… 10s" phase is not spammed.
   *
   * Ads are neutralised: the gate opens its popunders through window.open, which
   * returns null here, and the fake-download block is a link, not a button.
   */
  async gateViaWebview(gateUrl) {
    const script =
      "(function(){" +
      "var done=function(v){try{window.flutter_inappwebview.callHandler('setResponse',v)}catch(e){}};" +
      "try{window.open=function(){return null};}catch(e){}" +
      "var driveRe=/^https?:\\/\\/(drive\\.(usercontent\\.)?google\\.com|acefile\\.co)\\//i;" +
      // 1) Observe the gate's own answers: /api/go -> {url}, /api/verify -> {target}.
      "try{" +
      "var of=window.fetch;" +
      "if(of){window.fetch=function(input,init){" +
      "var url=typeof input==='string'?input:(input&&input.url)||'';" +
      "var p=of.apply(window,arguments);" +
      "try{if(/\\/api\\/(go|verify)\\b/.test(url)&&p&&p.then){" +
      "p.then(function(res){try{res.clone().json().then(function(j){" +
      "var u=j&&(j.url||j.target);" +
      "if(typeof u==='string'&&driveRe.test(u))done(u);" +
      "});}catch(e){}});" +
      "}}catch(e){}" +
      "return p;};}" +
      "}catch(e){}" +
      // 2) Press the gate's buttons in order.
      "var labels=['open','next','go to link','continue','lanjut','buka','klik','verify','verifikasi'];" +
      "var lastEl=null,lastAt=0,n=0,idleAt=0;" +
      "function findDrive(){" +
      "if(driveRe.test(location.href))return location.href;" +
      "var as=document.querySelectorAll('a[href]');" +
      "for(var i=0;i<as.length;i++){var h=as[i].href;if(driveRe.test(h))return h;}" +
      "return '';}" +
      "function press(){" +
      "var now=Date.now();" +
      "var bs=document.querySelectorAll('button,[role=\"button\"]');" +
      "for(var i=0;i<bs.length;i++){var b=bs[i];" +
      "if(b.disabled||b.getAttribute('aria-disabled')==='true')continue;" +
      "var t=(b.textContent||'').replace(/\\s+/g,' ').trim().toLowerCase();" +
      "if(!t||t.indexOf('wait')===0||/^\\d+\\s*s?$/.test(t))continue;" +
      "var hit=false;for(var j=0;j<labels.length;j++){if(t.indexOf(labels[j])===0){hit=true;break;}}" +
      "if(!hit)continue;" +
      "if(!(b.offsetParent!==null||b.getClientRects().length))continue;" +
      "if(b===lastEl&&now-lastAt<6000)return;" +
      "lastEl=b;lastAt=now;idleAt=now;" +
      "try{b.scrollIntoView&&b.scrollIntoView({block:'center'});}catch(e){}" +
      "try{b.click();}catch(e){try{b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}catch(e2){}}" +
      "return;}}" +
      "var t=setInterval(function(){n++;" +
      "var d=findDrive();if(d){clearInterval(t);done(d);return;}" +
      "press();" +
      // Stop early when nothing has changed for a while, so a dead page does not
      // burn the whole WebView budget.
      "if(lastAt&&Date.now()-lastAt>20000){clearInterval(t);done('');return;}" +
      "if(n>=115){clearInterval(t);done('');}},700);" +
      "})();";
    try {
      const out = safeString(await evaluateJavascriptViaWebview(gateUrl, {}, [script], 95));
      return /^https?:\/\//i.test(out) ? out : "";
    } catch (e) {
      console.log("doronime: WebView gerbang gagal: " + e);
      return "";
    }
  }

  /**
   * A file-host URL from the download chain -> a playable media URL, or "".
   *
   * Two kinds appear in practice:
   *  - `drive.google.com/uc?id=<fileId>` (Google Drive). Resolved to the direct
   *    endpoint. `;.mkv` is a path suffix Google ignores but Mangayomi's
   *    download filter requires (it only downloads URLs whose path ends in a
   *    video extension). The endpoint answers 206 + octet-stream for browser
   *    UAs and ExoPlayer; Lavf/VLC get the virus-scan HTML, which is why every
   *    media entry carries an explicit User-Agent.
   *  - `https://drive.mekatik.my.id/<slug>` (Doronime's own file mirror). It is
   *    the file itself — `content-type: video/matroska`, `accept-ranges: bytes`,
   *    206 on a Range request (verified 10 Dec 2026) — with no extension in the
   *    URL, which is why it looked like a shortener.
   */
  driveDirect(target) {
    const drive = /(?:drive\.google\.com\/(?:uc|open)|drive\.usercontent\.google\.com\/download)[^?#]*\?[^#]*\bid=([A-Za-z0-9_-]+)/.exec(target);
    if (drive) {
      return "https://drive.usercontent.google.com/download;.mkv?id=" + drive[1] +
        "&export=download&confirm=t";
    }
    // The mekatik mirror *is* the file (206 video/matroska, accept-ranges), but
    // it rewrites a path suffix into a redirect (`/<id>.mkv` -> 307), so the
    // suffix has to go in the query instead: `?x=.mkv` still answers 206 and
    // keeps the playable path. That suffix is what makes Mangayomi's download
    // picker accept the entry; without it the mirror is stream-only.
    const mirror = /^https?:\/\/drive\.mekatik\.my\.id\/[A-Za-z0-9_-]+/i.exec(target);
    if (mirror) return mirror[0] + "?x=.mkv";
    return "";
  }

  /**
   * Verify the URL really serves the file, so a deleted or login-walled entry is
   * not offered.
   *
   * A Range-limited GET, never HEAD: Google answers HEAD with the virus-scan
   * HTML while the same URL GETs bytes, and the mekatik mirror sends
   * `accept-ranges: bytes` yet still needs the GET to prove the file exists.
   * `206` is required — a plain `200` means the request was answered with a page
   * (an error page, a landing page) rather than the range.
   */
  /**
   * "" when the Drive file plays, else why not. Some releases (Sakura
   * Berguguran ep 02 1080p, Dec 2026) are a .zip holding the .mkv: Drive
   * serves it like any file, and the player then spins on it forever, so
   * archives are dropped here (named in Content-Disposition, or "PK" bytes).
   */
  async driveProblem(url) {
    try {
      const client = new Client({ useDartHttpClient: true });
      const res = await client.get(url, {
        "User-Agent": this.userAgent(),
        Range: "bytes=0-15",
      });
      if (!res) return "unreachable";
      const type = this.headerOf(res, "content-type").toLowerCase();
      if (type.indexOf("text/html") !== -1) return "unreachable";
      const disposition = this.headerOf(res, "content-disposition");
      if (/\.(zip|rar|7z)["';\s]*$/i.test(disposition) || /^PK\u0003\u0004/.test(safeString(res.body))) {
        return "archive";
      }
      // A server that ignores Range answers 200 with the whole file; that is
      // still playable, but only if it looks like media.
      if (res.statusCode === 206) return "";
      return res.statusCode === 200 && /matroska|octet-stream|video\//.test(type) ? "" : "unreachable";
    } catch (e) {
      console.log("doronime: cek berkas gagal untuk " + url + ": " + e);
      return "unreachable";
    }
  }

  /**
   * Groups inside #contentLink: several `Download__title` files (Mkv, h265),
   * each holding `Download__group`s by quality, each listing hosts.
   */
  parseDownloads(doc) {
    const container = (doc.select("#contentLink") || [])[0];
    if (!container) return [];
    const out = [];
    const children = container.children || [];
    let format = "";
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const cls = safeString(child.className);
      if (cls.indexOf("Download__title") !== -1) {
        format = cleanText(child.text);
        continue;
      }
      if (cls.indexOf("Download__container") === -1) continue;
      const groups = child.children || [];
      for (let g = 0; g < groups.length; g++) {
        const group = groups[g];
        if (safeString(group.className).indexOf("Download__group") === -1) continue;
        const quality = cleanText(group.selectFirst(".Download__group-title").text);
        const anchors = group.select(".Download__link a[href]") || [];
        for (let a = 0; a < anchors.length; a++) {
          const href = safeString(anchors[a].attr("href"));
          if (href.indexOf("/download?id=") === -1) continue;
          out.push({
            url: this.resolve(href),
            quality: quality,
            format: format,
            host: cleanText(anchors[a].selectFirst("span.d-none.d-md-block").text),
          });
        }
      }
    }
    return out;
  }

  /**
   * AceFile mirror id -> the Google Drive file it mirrors, or "".
   *
   * AceFile itself is not playable: its player only offers "VIDEO DILINDUNGI",
   * a page that tells the visitor to copy the file into their own Drive, which
   * needs an account (`/d/<token>` answers 307 to /login). Its public
   * `resource_check` endpoint however names the same Drive file the GDrive
   * entry points at (verified 10 Dec 2026: both returned
   * `1XGw2_ApYYbn1lbNQN-5EaMY2CI-U47TH` for the same episode), so an AceFile
   * link can be offered as a second server without any account — as long as the
   * resolution is done from the AceFile page, once, and the result is playable.
   */
  async acefileDriveId(fileId) {
    try {
      const res = await this.fetch("https://acefile.co/service/resource_check/" + fileId + "/", {
        "User-Agent": this.userAgent(),
        Accept: "application/json",
        Referer: "https://acefile.co/player/" + fileId,
      });
      const info = JSON.parse(String(res || "{}"));
      return info && info.code === 200 && typeof info.data === "string" ? info.data : "";
    } catch (e) {
      console.log("doronime: resource_check AceFile gagal: " + e);
      return "";
    }
  }

  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const doc = await this.fetchDoc(pageUrl);
    if (!doc) throw new Error("Doronime: halaman episode tidak terbaca (" + url + ").");

    const entries = this.parseDownloads(doc);
    const drive = entries.filter(function (entry) {
      return /gdrive|google/i.test(entry.host);
    });
    if (!drive.length) {
      const hosts = entries.map(function (entry) { return entry.host; }).filter(function (h) { return !!h; });
      throw new Error("Doronime: tidak ada tautan Google Drive di episode ini" +
        (hosts.length ? " (hanya " + hosts.join(", ") + ")" : "") +
        ". Buka halaman episode lewat WebView untuk mengunduh manual.");
    }

    // Highest-preferred qualities first, so the expensive per-link resolution
    // (three requests, or a WebView for the JS gate) is spent on what the user
    // actually wants. One four-host episode otherwise costs 20 chain walks.
    const ordered = sortVideos(
      drive.map(function (entry) {
        return {
          quality: entry.quality,
          originalUrl: entry.url,
          server: "GDrive",
          entry: entry,
        };
      }),
      this.preferredQualities(),
      this.preferredServers(),
    );
    const picks = [];
    const seenQuality = {};
    for (let i = 0; i < ordered.length && picks.length < 4; i++) {
      // Format matters: the same quality exists twice (Mkv and h265), and both
      // should be offered. The server label alone no longer tells them apart.
      const entry = ordered[i].entry;
      const key = ordered[i].quality + "|" + String(entry.format).toLowerCase();
      if (seenQuality[key]) continue;
      seenQuality[key] = true;
      picks.push(entry);
    }

    // The JS gate needs a real browser and is slow; two solves per episode is
    // enough to offer an alternative quality without minutes of waiting.
    let gateBudget = 2;
    let lastFailure = "";
    const self = this;
    const resolved = await this.mapLimit(picks, 2, async function (entry) {
      const needsGate = async function (url) {
        const first = await self.resolveSafelink(url);
        if (first.target) return first.target;
        // Only the known browser-only shorteners are worth a WebView; any other
        // destination is a changed chain and is reported, not guessed at.
        if (!first.gate || !DORO_GATE_HOSTS.test(hostOf(first.gate))) return "";
        if (gateBudget <= 0) return "";
        gateBudget--;
        console.log("doronime: gerbang JS, memakai WebView: " + first.gate);
        return self.gateViaWebview(first.gate);
      };
      let target = "";
      try {
        target = await needsGate(entry.url);
      } catch (e) {
        lastFailure = String((e && e.message) || e);
        throw e;
      }
      let direct = self.driveDirect(target);
      const aceId = /acefile\.co\/f\/(\d+)/.exec(target);
      if (!direct && aceId) {
        // A Drive-labelled link that lands on AceFile names the same Drive
        // file through AceFile's public resource_check.
        const driveId = await self.acefileDriveId(aceId[1]);
        if (driveId) direct = self.driveDirect("https://drive.google.com/uc?export=download&id=" + driveId);
      }
      if (!direct) {
        if (target) console.log("doronime: bukan tautan Google Drive: " + target);
        lastFailure = target ? "tujuan bukan Google Drive (" + hostOf(target) + ")" : "gerbang iklan tidak selesai";
        return null;
      }
      const problem = await self.driveProblem(direct);
      if (problem === "archive") {
        console.log("doronime: berkas berupa arsip ZIP/RAR, dilewati: " + entry.quality + " " + entry.url);
        lastFailure = "berkas " + (entry.quality || "") + " diunggah sebagai ZIP/RAR, bukan video, jadi tidak bisa diputar";
        return null;
      }
      if (problem) {
        console.log("doronime: berkas tidak bisa diakses: " + entry.quality + " " + entry.url);
        lastFailure = "berkas Google Drive tidak bisa diakses (dihapus atau kena kuota)";
        return null;
      }
      const label = entry.quality || "Default";
      const quality = /h265/i.test(entry.format) ? label + " (h265)" : label;
      return {
        url: direct,
        quality: quality,
        originalUrl: entry.url,
        server: "GDrive",
        // No Referer: Google Drive answers a request carrying one with the
        // virus-scan HTML (200 text/html) instead of the file (206). Verified
        // 10 Dec 2026 — the same URL 206s without it.
        headers: { "User-Agent": self.userAgent() },
        subtitles: [],
        audios: [],
      };
    });

    const results = [];
    resolved.forEach(function (video) { if (video) results.push(video); });

    // AceFile as a fallback server: it plays the *same* Drive file through
    // resource_check, so listing it alongside GDrive would duplicate every
    // quality with an identical stream. It is offered when the GDrive path
    // produced nothing (dead shortener, changed gate) — then it is the only way
    // to watch the episode.
    if (!results.length) {
      const ace = entries.filter(function (entry) {
        return /acefile/i.test(entry.host);
      });
      ace.sort(function (a, b) {
        return qualityHeight(b.quality) - qualityHeight(a.quality);
      });
      for (let i = 0; i < ace.length && i < 2; i++) {
        const video = await this.acefileVideo(ace[i], pageUrl);
        if (video) results.push(video);
      }
    }

    if (!results.length && /ZIP\/RAR/.test(lastFailure)) {
      throw new Error("Doronime mengunggah episode ini sebagai arsip ZIP/RAR, bukan video, jadi tidak bisa " +
        "diputar di aplikasi. Unduh lewat WebView (tombol globe) lalu ekstrak dulu, atau coba episode lain.");
    }
    if (!results.length) {
      throw new Error(DORO_CHAIN_ERROR + (lastFailure ? " Penyebab: " + lastFailure + "." : "") +
        (/halaman unduhan/.test(lastFailure) ? " " + DORO_DNS_HINT : ""));
    }
    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  /** One AceFile entry -> a video playing the Drive file it mirrors, or null. */
  async acefileVideo(entry, pageUrl) {
    try {
      const first = await this.resolveSafelink(entry.url);
      let target = first.target || "";
      if (!target && first.gate) {
        // AceFile sits behind the same ad gate as the newer Drive links.
        if (!DORO_GATE_HOSTS.test(hostOf(first.gate))) return null;
        target = await this.gateViaWebview(first.gate);
      }
      const id = /acefile\.co\/f\/(\d+)/.exec(target);
      if (!id) return null;
      const driveId = await this.acefileDriveId(id[1]);
      if (!driveId) return null;
      const direct = this.driveDirect("https://drive.google.com/uc?export=download&id=" + driveId);
      if (!direct || (await this.driveProblem(direct))) return null;
      const label = entry.quality || "Default";
      return {
        url: direct,
        quality: /h265/i.test(entry.format) ? label + " (h265)" : label,
        originalUrl: entry.url,
        server: "AceFile",
        headers: { "User-Agent": this.userAgent() },
        subtitles: [],
        audios: [],
      };
    } catch (e) {
      console.log("doronime: AceFile gagal untuk " + pageUrl + ": " + e);
      return null;
    }
  }

  // ------------------------------------------------------------ filters

  getFilterList() {
    const options = [
      { type_name: "SelectOption", name: "Semua anime", value: "/anime" },
      { type_name: "SelectOption", name: "Movie", value: "/movie" },
      { type_name: "SelectOption", name: "Batch", value: "/batch" },
    ];
    for (let i = 0; i < DORO_GENRES.length; i++) {
      options.push({
        type_name: "SelectOption",
        name: "Genre: " + DORO_GENRES[i][0],
        value: "/genre/" + DORO_GENRES[i][1],
      });
    }
    return [
      {
        type_name: "SelectFilter",
        type: "kategori",
        name: "Kategori",
        state: 0,
        values: options,
      },
      { type_name: "HeaderFilter", type: "note", name: "Kategori dipakai saat kolom pencarian kosong." },
    ];
  }

  getSourcePreferences() {
    return this.basePreferences(DORO_SERVERS);
  }
}
