// Generated file — do not edit directly.
// Source: src/id/nekopoi.js + src-shared/*.js. Run `npm run build` after editing.
// Nekopoi (https://nekopoi.care) — sumber 18+ (NSFW).
//
// nekopoi.care diblokir lewat DNS operator Indonesia (NXDOMAIN). Diuji 24 Nov
// 2026: begitu nama domainnya di-resolve lewat DoH, koneksi TLS biasa dari IP
// Indonesia diterima — jadi DNS Pribadi (dns.adguard-dns.com) cukup, VPN tidak
// wajib. Ekstensi ini hanya membaca halaman publik: daftar, detail seri,
// halaman episode, dan halaman embed player. Tidak ada halaman login, akun,
// atau pembayaran yang disentuh.
//
// Alur penontonan:
//   beranda -> kartu episode/posting -> halaman episode
//   halaman episode -> #nk-stream-N iframe -> playmogo (DoodStream)
//                                          -> streampoi (JW Player, m3u8; lama)
//
// Catatan halaman: server 1 = 360p/480p, server 2 = 720p. Sejak Nov 2026 semua
// episode yang dicek hanya punya dua server itu (keduanya playmogo); server 3
// streampoi tinggal di posting lama. Mirror unduhan di halaman episode semuanya lewat
// ouo.io menuju Mp4Upload/Pixeldrain/KrakenFiles — itu tautan unduh, bukan
// stream, jadi sengaja tidak ditawarkan sebagai video.

const mangayomiSources = [{
  "name": "Nekopoi",
  "lang": "id",
  "baseUrl": "https://nekopoi.care",
  "apiUrl": "",
  "iconUrl": "icons/nekopoi.png",
  "typeSource": "single",
  "itemType": 1,
  "isNsfw": true,
  "version": "0.2.15",
  "pkgPath": "anime/src/id/nekopoi.js",
  "hasCloudflare": true,
  "notes": "Konten 18+. Situs diblokir lewat DNS operator. Cara tanpa VPN: Pengaturan Android > DNS Pribadi > dns.adguard-dns.com (membuka situs sekaligus memblokir iklan popunder). v0.2.14: episode tidak lagi menggantung. Setiap permintaan kini punya batas waktu, dan batas itu dipakai bersama oleh semua percobaan klien — sebelumnya dua percobaan x 15 detik plus WebView 25 detik membuat pemutar menunggu hampir satu menit pada host yang diam. Host yang tidak menjawab tidak lagi dicoba ulang lewat WebView, dan handshake DoodStream dibatasi 8 detik karena embed yang hidup menjawab di bawah 1 detik. Pengaturan halaman nekopoi.care kini memakai identitas Android WebView lebih dulu, sehingga AnymeX tidak lagi ditolak Cloudflare. v0.2.13: server peestream/PeePlayer. v0.2.12: my3cloud dan AsiaStream. Domain bisa berpindah; atur di Pengaturan sumber. v0.2.15: Bila situs pindah domain dan domain lamanya mengalihkan ke domain baru, ekstensi kini otomatis mengikutinya (dicek paling sering tiap 6 jam), tanpa perlu mengubah Domain situs di Pengaturan."
}];

// The shared helpers are inlined here, before the extension class: a class
// declaration reads its superclass when it is evaluated, so IdBaseProvider has
// to exist first. `npm run build` replaces this line.
// ---- inlined from src-shared/00-util.js ----
// ---------------------------------------------------------------------------
// Shared utilities for the Indonesian anime sources.
//
// This file is inlined by scripts/build.js into every extension under
// javascript/anime/src/id/. Do not edit the built files directly.
//
// QuickJS in Mangayomi has no browser globals: no atob/btoa, no URL, no
// TextDecoder. Everything needed here is implemented with plain JS.
// ---------------------------------------------------------------------------

// --------------------------------------------------------------- base64

var B64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Decode base64 (with or without padding) to a byte string. */
function b64Decode(input) {
  // Mirror ids and mirror payloads arrive as base64url on some pages.
  var s = String(input || "")
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/[^A-Za-z0-9+/]/g, "");
  var out = "";
  var i = 0;
  while (i < s.length) {
    var ca = s.charAt(i++);
    var cb = s.charAt(i++);
    var cc = s.charAt(i++);
    var cd = s.charAt(i++);
    // charAt past the end returns "" and indexOf("") is 0 — guard explicitly,
    // otherwise short input grows a trailing NUL byte.
    var a = ca ? B64_CHARS.indexOf(ca) : -1;
    var b = cb ? B64_CHARS.indexOf(cb) : -1;
    var c = cc ? B64_CHARS.indexOf(cc) : -1;
    var d = cd ? B64_CHARS.indexOf(cd) : -1;
    if (a < 0 || b < 0) break;
    out += String.fromCharCode(((a << 2) | (b >> 4)) & 0xff);
    if (c >= 0) out += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (d >= 0) out += String.fromCharCode(((c & 3) << 6) | d);
  }
  return out;
}

/** Decode base64 into a UTF-8 string (sites encode Indonesian text this way). */
function b64DecodeUtf8(input) {
  return utf8Decode(b64Decode(input));
}

/** Encode a byte string (chars 0-255) to standard base64, with padding. */
function b64Encode(input) {
  var s = String(input || "");
  var out = "";
  for (var i = 0; i < s.length; i += 3) {
    var a = s.charCodeAt(i) & 0xff;
    var b = i + 1 < s.length ? (s.charCodeAt(i + 1) & 0xff) : -1;
    var c = i + 2 < s.length ? (s.charCodeAt(i + 2) & 0xff) : -1;
    out += B64_CHARS.charAt(a >> 2);
    out += B64_CHARS.charAt(((a & 3) << 4) | (b >= 0 ? b >> 4 : 0));
    out += b >= 0 ? B64_CHARS.charAt(((b & 15) << 2) | (c >= 0 ? c >> 6 : 0)) : "=";
    out += c >= 0 ? B64_CHARS.charAt(c & 63) : "=";
  }
  return out;
}

/** Decode a byte string (chars 0-255) into a proper UTF-8 JS string. */
function utf8Decode(bin) {
  var out = "";
  var i = 0;
  while (i < bin.length) {
    var c = bin.charCodeAt(i++) & 0xff;
    if (c < 0x80) {
      out += String.fromCharCode(c);
    } else if (c >= 0xc0 && c < 0xe0 && i < bin.length) {
      var c2 = bin.charCodeAt(i++) & 0x3f;
      out += String.fromCharCode(((c & 0x1f) << 6) | c2);
    } else if (c >= 0xe0 && c < 0xf0 && i + 1 < bin.length) {
      var d2 = bin.charCodeAt(i++) & 0x3f;
      var d3 = bin.charCodeAt(i++) & 0x3f;
      out += String.fromCharCode(((c & 0x0f) << 12) | (d2 << 6) | d3);
    } else if (c >= 0xf0 && i + 2 < bin.length) {
      var e2 = bin.charCodeAt(i++) & 0x3f;
      var e3 = bin.charCodeAt(i++) & 0x3f;
      var e4 = bin.charCodeAt(i++) & 0x3f;
      var cp = ((c & 0x07) << 18) | (e2 << 12) | (e3 << 6) | e4;
      cp -= 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10));
      out += String.fromCharCode(0xdc00 + (cp & 0x3ff));
    } else {
      out += String.fromCharCode(0xfffd);
    }
  }
  return out;
}

// ------------------------------------------------------------------ urls

/** Join a possibly-relative path onto a base URL (no URL class available). */
function resolveUrl(base, path) {
  var b = String(base || "").replace(/\/+$/, "");
  var p = String(path == null ? "" : path).trim();
  if (!p) return b;
  if (/^https?:\/\//i.test(p)) return p;
  if (p.indexOf("//") === 0) return "https:" + p;
  if (p.charAt(0) !== "/") p = "/" + p;
  return b + p;
}

/** "https://a.b.c/x?y" -> "https://a.b.c" (lowercased); "" when unparseable. */
function originOf(url) {
  var m = /^(https?:\/\/[^/?#]+)/i.exec(String(url || ""));
  return m ? m[1].toLowerCase() : "";
}

/**
 * A site's name inside its domain, used to tell its own new domain from an
 * unrelated redirect: the longest label other than the TLD
 * ("https://v2.samehadaku.how" -> "samehadaku", "anime-indo.lol" ->
 * "anime-indo"). "" for short or odd hosts, which are then never followed.
 */
function siteBrand(url) {
  var labels = hostOf(url).split(".");
  if (labels.length < 2) return "";
  labels.pop();
  var best = "";
  for (var i = 0; i < labels.length; i++) {
    if (labels[i].length > best.length) best = labels[i];
  }
  return best.length >= 4 ? best : "";
}

/** Hostname of a URL, lowercased, without "www." ("" when unparseable). */
function hostOf(url) {
  var m = /^https?:\/\/([^/?#]+)/i.exec(String(url || ""));
  if (!m) return "";
  return m[1].toLowerCase().replace(/^www\./, "");
}

/** Path (and query) of an absolute URL; the URL itself when already relative. */
function pathOf(url) {
  var m = /^https?:\/\/[^/]+(\/[^#]*)?/i.exec(String(url || ""));
  if (!m) return String(url || "");
  return m[1] || "/";
}

/**
 * Store links relative to the source root so a changed domain does not break
 * the user's library. Absolute links on the same host become paths; links to
 * other hosts (mirrors, CDNs) are kept as they are.
 */
function toRelative(url, base) {
  var u = String(url || "").trim();
  if (!u) return "";
  if (u.charAt(0) === "/") return u;
  if (!/^https?:\/\//i.test(u)) return "/" + u.replace(/^\/+/, "");
  if (base && hostOf(u) === hostOf(base)) return pathOf(u);
  return u;
}

/** Query-string escaping that also handles the characters sites dislike. */
function encodeQuery(value) {
  return encodeURIComponent(String(value == null ? "" : value).trim());
}

/** Build a query string from an object, skipping empty values. */
function queryString(params) {
  var parts = [];
  var keys = Object.keys(params);
  for (var i = 0; i < keys.length; i++) {
    var value = params[keys[i]];
    if (value === undefined || value === null || value === "") continue;
    parts.push(encodeURIComponent(keys[i]) + "=" + encodeURIComponent(value));
  }
  return parts.join("&");
}

// ------------------------------------------------------------------ text

/** Collapse whitespace and trim. */
function cleanText(value) {
  return String(value == null ? "" : value)
    .replace(/\s+/g, " ")
    .trim();
}

/** Strip tags from a fragment of HTML. */
function stripTags(html) {
  return cleanText(String(html || "").replace(/<[^>]*>/g, " "));
}

/** Decode the handful of HTML entities these themes actually emit. */
function decodeEntities(value) {
  var s = String(value == null ? "" : value);
  var named = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    hellip: "…",
    mdash: "—",
    ndash: "–",
    rsquo: "’",
    lsquo: "‘",
    rdquo: "”",
    ldquo: "“",
  };
  s = s.replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
    return String.fromCharCode(parseInt(hex, 16));
  });
  s = s.replace(/&#(\d+);/g, function (_, dec) {
    return String.fromCharCode(parseInt(dec, 10));
  });
  return s.replace(/&([a-z]+);/gi, function (all, name) {
    var key = name.toLowerCase();
    return Object.prototype.hasOwnProperty.call(named, key) ? named[key] : all;
  });
}

/** Trim "Sub Indo" style noise from a series title, keeping episode numbers. */
function cleanTitle(value) {
  var t = cleanText(decodeEntities(value));
  t = t.replace(/\s*[-–|]\s*$/g, "");
  t = t.replace(
    /^\s*(nonton\s+streaming|nonton|streaming|download)\s+/gi,
    "",
  );
  t = t.replace(
    /\s*\b(sub(title)?\s*(indonesia|indo|id)|subtitle\s*indonesia|nonton\s*streaming|streaming)\b\s*/gi,
    " ",
  );
  t = t.replace(/\s*\((sub\s*indo|subtitle\s*indonesia)\)\s*/gi, " ");
  t = t.replace(/\s{2,}/g, " ");
  return t.replace(/^[\s\-–|:]+|[\s\-–|:]+$/g, "").trim();
}

/** Title of an episode row, with the series prefix removed when present. */
function cleanEpisodeName(name, seriesName) {
  var n = cleanText(decodeEntities(name));
  if (seriesName) {
    var series = cleanText(seriesName);
    if (series && n.toLowerCase().indexOf(series.toLowerCase()) === 0) {
      n = n.substring(series.length).replace(/^[\s\-–|:]+/, "");
    }
  }
  n = n.replace(/\s*\b(subtitle\s*indonesia|sub\s*indo)\b\s*/gi, " ");
  return safeString(n).trim();
}

/** Coerce anything to a trimmed string (never null/undefined). */
function safeString(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

/** First non-empty string among the arguments. */
function firstNonEmpty() {
  for (var i = 0; i < arguments.length; i++) {
    var v = safeString(arguments[i]);
    if (v) return v;
  }
  return "";
}

// ------------------------------------------------------------- qualities

var QUALITY_RE = /(\d{3,4})\s*p\b/i;

/** "720p", "720P", "HD 720p" -> 720, or 0 when absent. */
function qualityHeight(label) {
  var m = QUALITY_RE.exec(String(label || ""));
  return m ? parseInt(m[1], 10) : 0;
}

/**
 * Preference order for a list of "1080p"/"720p"/... values from a user
 * preference. Returns the array sorted high-to-low, keeping unknown labels at
 * the end.
 */
function sortQualities(values) {
  return (values || []).slice().sort(function (a, b) {
    return qualityHeight(b) - qualityHeight(a);
  });
}

/**
 * Sort videos: preferred qualities first (in the user's order), then any other
 * quality by resolution descending, then preferred hosts first.
 *
 * @param {Array} videos      MVideo-shaped objects
 * @param {string[]} qualities preferred quality labels ("1080p", "720p", ...)
 * @param {string[]} servers   preferred server/host names, lowercase
 */
function sortVideos(videos, qualities, servers) {
  var qualityRank = {};
  var q = qualities && qualities.length ? qualities : [];
  for (var i = 0; i < q.length; i++) qualityRank[safeString(q[i]).toLowerCase()] = i;

  var serverRank = {};
  var s = servers || [];
  for (var j = 0; j < s.length; j++) {
    serverRank[safeString(s[j]).toLowerCase()] = j;
  }

  function score(video) {
    var label = safeString(video.quality);
    var height = qualityHeight(label);
    var exact = -1;
    var lower = label.toLowerCase();
    var keys = Object.keys(qualityRank);
    for (var k = 0; k < keys.length; k++) {
      // "720p - Filedon" matches the "720p" preference.
      if (lower.indexOf(keys[k]) !== -1) {
        exact = qualityRank[keys[k]];
        break;
      }
    }
    var serverName = safeString(video.server || "").toLowerCase();
    var host = hostOf(video.originalUrl || video.url);
    var serverIndex = 999;
    var serverKeys = Object.keys(serverRank);
    // Exact name first: "odstream" must not claim "odstreamhd" just because it
    // sits earlier in the preference list.
    for (var e = 0; e < serverKeys.length; e++) {
      if (serverName === serverKeys[e] || host === serverKeys[e]) {
        serverIndex = serverRank[serverKeys[e]];
        break;
      }
    }
    // Substring matching is a weak fallback for labels like "Odstream (HD)" or
    // a CDN host under the mirror. It ranks behind every exact match, so an
    // unselected server can never leapfrog one the user did select.
    if (serverIndex === 999) {
      for (var m = 0; m < serverKeys.length; m++) {
        if (
          serverName.indexOf(serverKeys[m]) !== -1 ||
          host.indexOf(serverKeys[m]) !== -1
        ) {
          serverIndex = 500 + serverRank[serverKeys[m]];
          break;
        }
      }
    }
    return {
      exact: exact === -1 ? 1000 : exact,
      height: height || 0,
      server: serverIndex,
    };
  }

  return videos.slice().sort(function (a, b) {
    var sa = score(a);
    var sb = score(b);
    if (sa.exact !== sb.exact) return sa.exact - sb.exact;
    if (sa.height !== sb.height) return sb.height - sa.height;
    if (sa.server !== sb.server) return sa.server - sb.server;
    return 0;
  });
}

/**
 * Build a quality label that tells the truth about the format, e.g.
 * "720p · Hardsub ID · Filedon". Empty parts are dropped.
 */
function qualityLabel(quality, server, note) {
  var parts = [];
  if (safeString(quality)) parts.push(safeString(quality));
  if (safeString(note)) parts.push(safeString(note));
  if (safeString(server)) parts.push(safeString(server));
  return parts.length ? parts.join(" · ") : "Default";
}

// ------------------------------------------------------------ pagination

/**
 * Whether a "next" control exists. Accepts a Document plus a list of
 * selectors; a control counts when it exists, is not disabled, and its text or
 * href does not say "previous".
 *
 * A missed selector still returns an object (the app's null-element wrapper),
 * whose text and href are both "". Testing only `!el` would therefore treat a
 * missing control as a button-styled "next" and report another page forever.
 * "No text and no href" is the documented miss, so it is skipped explicitly.
 */
function hasNextPage(doc, selectors) {
  for (var i = 0; i < selectors.length; i++) {
    var el = doc.selectFirst(selectors[i]);
    if (!el) continue;
    var cls = safeString(el.className).toLowerCase();
    var text = safeString(el.text).toLowerCase();
    var href = safeString(el.attr("href")).toLowerCase();
    if (!cls && !text && !href) continue;
    if (cls.indexOf("disabled") !== -1) continue;
    if (href === "#" || href === "") {
      // A button-styled control: trust it unless it is marked disabled.
      if (text.indexOf("prev") !== -1) continue;
      return true;
    }
    if (text.indexOf("prev") !== -1 || href.indexOf("prev") !== -1) continue;
    return true;
  }
  return false;
}

/** Parse a page number out of a pagination container; 0 when unknown. */
function lastPageNumber(doc, selectors) {
  var max = 0;
  for (var i = 0; i < selectors.length; i++) {
    var elements = doc.select(selectors[i]) || [];
    for (var j = 0; j < elements.length; j++) {
      var text = safeString(elements[j].text);
      var n = parseInt(text, 10);
      if (!isNaN(n) && n > max) max = n;
      var href = safeString(elements[j].attr("href"));
      var m = /[?&]page[=/](\d+)/i.exec(href) || /\/page\/(\d+)/i.exec(href);
      if (m) {
        var p = parseInt(m[1], 10);
        if (p > max) max = p;
      }
    }
  }
  return max;
}

// ---------------------------------------------------------------- misc

/** Values of a <select> which the theme uses for genres. */
function selectOptions(element) {
  var out = [];
  if (!element) return out;
  var options = element.select("option") || [];
  for (var i = 0; i < options.length; i++) {
    var value = safeString(options[i].attr("value"));
    var name = cleanText(decodeEntities(options[i].text));
    if (name) out.push({ name: name, value: value });
  }
  return out;
}

/** Extract a social/embed URL from an iframe-looking fragment. */
function iframeSrc(html) {
  var m = /<iframe[^>]+src=["']([^"']+)["']/i.exec(String(html || ""));
  return m ? decodeEntities(m[1]) : "";
}

/** Show only the first N entries of a list (sites often pad with junk). */
function take(list, n) {
  return (list || []).slice(0, n);
}

// ---- inlined from src-shared/10-provider.js ----
// ---------------------------------------------------------------------------
// Base class shared by every source in this repo.
//
// Adds: a user-overridable base URL, consistent headers, a small retry-free
// fetch wrapper, and the preference-reading helpers used across sources.
//
// Inlined by scripts/build.js; edit src-shared/ instead of built files.
// ---------------------------------------------------------------------------

var DEFAULT_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9," +
    "image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
};

// Domain following: how often the configured domain is asked again whether
// it still redirects, and where the answer is kept between runs.
var FOLLOW_DOMAIN_KEY = "followed_domain";
var FOLLOW_DOMAIN_MS = 6 * 60 * 60 * 1000;
var FOLLOW_DOMAIN_HOPS = 4;

class IdBaseProvider extends MProvider {
  constructor(baseUrl) {
    super();
    this.client = this.followingClient(new Client());
    this.prefs = new SharedPreferences();
    this.defaultBaseUrl = baseUrl || this.source.baseUrl;
    this._baseUrl = null;
    this._followed = null;
  }

  /**
   * The base URL currently in use: the configured domain (see
   * configuredBaseUrl), or the domain it now redirects to.
   *
   * Stored links are relative, so a domain change keeps the library intact.
   */
  getBaseUrl() {
    if (this._baseUrl) return this._baseUrl;
    var configured = this.configuredBaseUrl();
    var moved = this.storedFollow(configured);
    this._baseUrl = moved ? moved.to : configured;
    return this._baseUrl;
  }

  /**
   * The domain the user or the source names, without a trailing slash. The
   * user can override the site's domain in the source settings.
   */
  configuredBaseUrl() {
    var override = "";
    try {
      override = safeString(this.prefs.get("base_url"));
    } catch (_) {
      override = "";
    }
    var base = override || this.defaultBaseUrl || this.source.baseUrl;
    return String(base).replace(/\/+$/, "");
  }

  // ----------------------------------------------------- domain following
  //
  // These sites move often (otakudesu.blog -> .show, anoboy.at -> .art,
  // v2.samehadaku.how -> v1.samehadaku.si, all Dec 2026), and the old domain
  // then answers every path with a 301 to the new one. Page fetches survive
  // that, but anything that builds URLs or compares hosts (AJAX posts,
  // Referer checks, "is this link on the site?") breaks until the user types
  // the new domain in. So the configured domain's home page is asked, at
  // most every FOLLOW_DOMAIN_MS, whether it redirects; a new domain carrying
  // the site's name is used from then on, and stored. Every request still
  // aimed at the old domain (built before the answer came) is rewritten.

  /** {from, to, at} when `configured` is known to redirect, else null. */
  storedFollow(configured) {
    if (this._followed && this._followed.from === configured) return this._followed;
    var raw = "";
    try {
      raw = safeString(this.prefs.getString(FOLLOW_DOMAIN_KEY, ""));
    } catch (_) {
      raw = "";
    }
    if (!raw) return null;
    try {
      var saved = JSON.parse(raw);
      if (saved && saved.from === configured && /^https:\/\/[^/]+$/.test(safeString(saved.to))) {
        this._followed = saved;
        return saved;
      }
    } catch (_) {
      // A damaged entry is simply asked again.
    }
    return null;
  }

  saveFollow(entry) {
    this._followed = entry;
    try {
      this.prefs.setString(FOLLOW_DOMAIN_KEY, entry ? JSON.stringify(entry) : "");
    } catch (e) {
      console.log("domain: tidak bisa menyimpan domain baru: " + e);
    }
  }

  /** Ask the configured domain (once per run, at most every 6 h) where it lives now. */
  followDomain() {
    if (!this._followPromise) this._followPromise = this.checkDomain();
    return this._followPromise;
  }

  async checkDomain() {
    var configured = this.configuredBaseUrl();
    var known = this.storedFollow(configured);
    var lastAsked = 0;
    try {
      lastAsked = parseInt(safeString(this.prefs.getString(FOLLOW_DOMAIN_KEY + "_at", "0")), 10) || 0;
    } catch (_) {
      lastAsked = 0;
    }
    if (Date.now() - lastAsked < FOLLOW_DOMAIN_MS) return;
    try {
      this.prefs.setString(FOLLOW_DOMAIN_KEY + "_at", String(Date.now()));
    } catch (_) {
      // Without a store the check simply runs once per run.
    }
    var target = await this.redirectTarget(configured);
    if (target === null) return; // no answer: keep what is known
    if (target === configured) {
      if (known) {
        console.log("domain: " + configured + " kembali aktif");
        this.saveFollow(null);
        this._baseUrl = null;
      }
      return;
    }
    if (!known || known.to !== target) {
      console.log("domain: " + configured + " pindah ke " + target);
      this.saveFollow({ from: configured, to: target, at: Date.now() });
    }
    this._baseUrl = target;
  }

  /**
   * Where `origin`'s home page ends up: the origin of the last host reached
   * through redirects that keep the site's name, `origin` itself when it
   * answers without one, or null when it cannot be asked. Redirects inside
   * one host ("/" -> "/home/") and to hosts without the site's name (an ad,
   * a parking page, a challenge) end the walk.
   */
  async redirectTarget(origin) {
    var brand = siteBrand(origin);
    if (!brand) return null;
    var client = new Client({ useDartHttpClient: true, followRedirects: false });
    var current = origin;
    for (var hop = 0; hop < FOLLOW_DOMAIN_HOPS; hop++) {
      var res;
      try {
        res = await client.get(current + "/", this.getHeaders(current + "/"));
      } catch (e) {
        console.log("domain: " + current + " tidak bisa dicek: " + e);
        return hop ? current : null;
      }
      var status = res ? res.statusCode : 0;
      var headers = (res && res.headers) || {};
      var loc = safeString(headers.location || headers.Location);
      if (status < 300 || status >= 400 || !loc) {
        if (status >= 200 && status < 300) return current;
        return hop ? current : null;
      }
      var next = originOf(resolveUrl(current, loc));
      if (!next || next === current) return current;
      if (!/^https:/i.test(next) || hostOf(next).indexOf(brand) === -1) return hop ? current : null;
      current = next;
    }
    return current;
  }

  /** `url` moved onto the current domain when it still names the old one. */
  onCurrentDomain(url) {
    var moved = this._followed;
    var value = safeString(url);
    if (!moved || !value) return url;
    var from = moved.from.toLowerCase();
    if (value.toLowerCase().indexOf(from) !== 0) return url;
    var rest = value.slice(from.length);
    if (rest && "/?#".indexOf(rest.charAt(0)) === -1) return url;
    return moved.to + rest;
  }

  /**
   * `inner` with every request held until the domain check has run, and its
   * URL (plus Referer/Origin) moved off an old domain.
   */
  followingClient(inner) {
    var self = this;
    var wrapped = {};
    ["get", "head", "post", "put", "delete", "patch"].forEach(function (method) {
      wrapped[method] = async function (url, headers, body) {
        try {
          await self.followDomain();
        } catch (e) {
          console.log("domain: pengecekan gagal: " + e);
        }
        var moved = headers;
        if (headers && self._followed) {
          moved = {};
          Object.keys(headers).forEach(function (key) {
            moved[key] = /^(referer|origin)$/i.test(key) ? self.onCurrentDomain(headers[key]) : headers[key];
          });
        }
        return inner[method](self.onCurrentDomain(url), moved, body);
      };
    });
    return wrapped;
  }

  /** Absolute URL for a link stored relative (or already absolute). */
  resolve(path) {
    return resolveUrl(this.getBaseUrl(), path);
  }

  /** Relative link for storage, resolved against the current base URL. */
  relativize(url) {
    return toRelative(url, this.getBaseUrl());
  }

  /**
   * Browser identity sent with every request.
   *
   * Cloudflare's "Just a moment..." gate is triggered by a missing or obviously
   * scripted User-Agent for some hosts, so sources may override this. The
   * bypass itself (challenge solving, cf_clearance cookies) is done by the app,
   * not by us — see docs/MANGAYOMI_JS_API_NOTES.md §4.
   */
  userAgent() {
    return DEFAULT_HEADERS["User-Agent"];
  }

  getHeaders(url) {
    return {
      "User-Agent": this.userAgent(),
      Accept: DEFAULT_HEADERS.Accept,
      "Accept-Language": DEFAULT_HEADERS["Accept-Language"],
      Referer: this.getBaseUrl() + "/",
    };
  }

  /** Request headers with an explicit Referer (embed/CDN requests need it). */
  headersFor(referer) {
    var headers = this.getHeaders(referer);
    if (referer) headers.Referer = referer;
    return headers;
  }

  /** GET a page and return its body. Throws on non-2xx. */
  async fetch(url, headers) {
    var res = await this.client.get(url, headers || this.getHeaders(url));
    if (!res || !res.body) {
      throw new Error("Empty response from " + url);
    }
    if (res.statusCode && (res.statusCode < 200 || res.statusCode >= 400)) {
      throw new Error("HTTP " + res.statusCode + " from " + url);
    }
    return res.body;
  }

  /**
   * GET a page and parse it. Returns null instead of throwing so a single
   * broken page does not take down a whole listing.
   */
  async fetchDoc(url, headers) {
    try {
      var html = await this.fetch(url, headers);
      return new Document(html);
    } catch (e) {
      console.log("fetchDoc failed for " + url + ": " + e);
      return null;
    }
  }

  /** POST a form body and return the raw response object. */
  async post(url, body, headers) {
    var h = headers || this.getHeaders(url);
    h["Content-Type"] =
      h["Content-Type"] || "application/x-www-form-urlencoded; charset=UTF-8";
    return await this.client.post(url, h, body);
  }

  /** POST a form and parse the JSON response body. */
  async postJson(url, body, headers) {
    var res = await this.post(url, body, headers);
    if (!res || !res.body) return null;
    try {
      return JSON.parse(res.body);
    } catch (e) {
      console.log("postJson: bad JSON from " + url + ": " + res.body.slice(0, 200));
      return null;
    }
  }

  // --------------------------------------------------------- preferences

  /** Text preference with a default. */
  prefText(key, fallback) {
    try {
      var value = safeString(this.prefs.get(key));
      return value || fallback;
    } catch (_) {
      return fallback;
    }
  }

  /** List preference value (entryValues), with a default. */
  prefList(key, fallback) {
    return this.prefText(key, fallback);
  }

  /** Boolean preference. */
  prefBool(key, fallback) {
    try {
      var value = this.prefs.get(key);
      if (value === undefined || value === null) return fallback;
      return value === true || value === "true";
    } catch (_) {
      return fallback;
    }
  }

  /** Multi-select preference as an array of strings. */
  prefMulti(key, fallback) {
    try {
      var value = this.prefs.get(key);
      if (value && value.length !== undefined) {
        return Array.prototype.slice.call(value).map(safeString);
      }
      return fallback;
    } catch (_) {
      return fallback;
    }
  }

  /** Preferred qualities, parsed from the multi-select, highest first. */
  preferredQualities(fallback) {
    var values = this.prefMulti("preferred_quality", fallback || ["1080p", "720p", "480p", "360p"]);
    // Keep declaration order when the user reordered; do not re-sort heroes.
    return values.length ? values : fallback || [];
  }

  /** Preferred server names, lowercase. */
  preferredServers(fallback) {
    var values = this.prefMulti("preferred_server", fallback || []);
    return values.map(function (v) {
      return safeString(v).toLowerCase();
    });
  }

  /**
   * Shared preference entries: base URL override and quality preference.
   * Sources append their own entries (e.g. server order) and return the list
   * from getSourcePreferences().
   */
  basePreferences(qualityEntries) {
    return [
      {
        key: "base_url",
        editTextPreference: {
          title: "Domain situs",
          summary:
            "Kosongkan untuk memakai domain bawaan. Bila situs pindah dan domain lamanya " +
            "mengalihkan ke domain baru, ekstensi mengikutinya sendiri; isi kolom ini hanya bila tidak.",
          value: "",
          dialogTitle: "Domain situs",
          dialogMessage:
            "Contoh: https://situs-baru.example. Tanpa garis miring di akhir.",
        },
      },
      {
        key: "preferred_quality",
        multiSelectListPreference: {
          title: "Kualitas yang diutamakan",
          summary: "Urutan kualitas pada daftar video.",
          entries: ["1080p", "720p", "480p", "360p"],
          entryValues: ["1080p", "720p", "480p", "360p"],
          // 1080p leads the default order. A quality left out of this list is
          // sorted to the tail no matter how good it is, so omitting it here
          // buries the best mirror under the weakest one.
          values: ["1080p", "720p", "480p", "360p"],
        },
      },
      {
        key: "preferred_server",
        multiSelectListPreference: {
          title: "Server yang diutamakan",
          summary: "Server terpilih dicoba lebih dulu saat memuat video.",
          entries: qualityEntries || [],
          entryValues: qualityEntries || [],
          values: take(qualityEntries || [], 3),
        },
      },
    ];
  }

  // ------------------------------------------------------------- helpers

  /**
   * Run tasks with bounded concurrency. QuickJS has no timers, but plain
   * promise chaining is enough to avoid hammering a site.
   */
  async mapLimit(items, limit, worker) {
    var results = [];
    var index = 0;
    var self = this;
    async function next() {
      while (index < items.length) {
        var current = index++;
        try {
          results[current] = await worker(items[current], current);
        } catch (e) {
          console.log("task failed: " + e);
          results[current] = null;
        }
      }
    }
    var workers = [];
    for (var i = 0; i < Math.min(limit, items.length); i++) workers.push(next());
    await Promise.all(workers);
    return results;
  }

  /** Standard "empty page" result. */
  emptyPage() {
    return { list: [], hasNextPage: false };
  }

  /** Standard listing item shape. */
  item(name, imageUrl, link) {
    return {
      name: cleanTitle(name),
      imageUrl: imageUrl || "",
      link: this.relativize(link),
    };
  }
}

// ---- inlined from src-shared/20-extractors.js ----
// ---------------------------------------------------------------------------
// Video host extractors.
//
// Each extractor turns an embed page URL into MVideo-shaped objects, or into
// an empty array when it cannot. Sources try these in order and fall back
// gracefully; one failing host must never fail the whole episode.
//
// Where Mangayomi already ships a native extractor (see
// docs/MANGAYOMI_JS_API_NOTES.md §4), we call the global bridge instead of
// re-implementing it. Native extractors run in Dart, so they keep working when
// the host obfuscates its player with code QuickJS cannot evaluate.
// ---------------------------------------------------------------------------

var NATIVE_EXTRACTORS = [
  {
    name: "mp4upload",
    display: "Mp4Upload",
    match: /mp4upload\./i,
    // Our own reader first: the app's extractor only knows the old
    // `player.src({...})` page and comes back empty since Mp4Upload moved to
    // a plain <video src> player (Dec 2026). It stays as the fallback.
    fn: async function (provider, url) {
      var own = await extractMp4Upload(provider, url);
      if (own.length) return own;
      return mp4UploadExtractor(
        url,
        provider.headersFor("https://mp4upload.com/"),
        "",
        "",
      );
    },
  },
  {
    name: "yourupload",
    display: "YourUpload",
    match: /yourupload\.|vidcache\.|\/yup\.php/i,
    fn: function (provider, url) {
      return yourUploadExtractor(
        url,
        provider.headersFor("https://www.yourupload.com/"),
        "",
        "",
      );
    },
  },
  {
    name: "okru",
    display: "Ok.ru",
    match: /ok\.ru\/|odnoklassniki\./i,
    fn: function (provider, url) {
      return okruExtractor(url);
    },
  },
  {
    name: "streamwish",
    display: "StreamWish",
    match: /streamwish\.|filelions\.|hgcloud\.|vidspeeds\.|playerwish\./i,
    fn: function (provider, url) {
      return streamWishExtractor(url, "");
    },
  },
  {
    name: "filemoon",
    display: "Filemoon",
    match: /filemoon\.|files\.im|byse\./i,
    fn: function (provider, url) {
      return filemoonExtractor(url, "", "");
    },
  },
  {
    name: "doodstream",
    display: "DoodStream",
    // The `playmogo`/`plamogo` pair is the DoodStream clone NekoPoi serves as
    // its stream 1 and 2; it answers to the same /pass_md5/ handshake.
    match: /dood\.|doods\.|d000d\.|dsvplay\.|doodstream\.|playmogo\.|plamogo\./i,
    fn: function (provider, url) {
      return doodExtractor(url, "");
    },
  },
  {
    name: "streamtape",
    display: "StreamTape",
    match: /streamtape\.|strtape\./i,
    fn: function (provider, url) {
      return streamTapeExtractor(url, "");
    },
  },
  {
    name: "voe",
    display: "Voe",
    match: /voe\.sx|voe\.to|voe\.re|voe\.network/i,
    fn: function (provider, url) {
      return voeExtractor(url, "");
    },
  },
  {
    name: "vidbom",
    display: "VidBom",
    match: /vidbom\.|vidshare\.|vidshar\./i,
    fn: function (provider, url) {
      return vidBomExtractor(url);
    },
  },
];

/**
 * Hosts the app does not implement. Ordered from most to least specific, since
 * some of these hosts share a CDN (vidhide family, streamwish family).
 */
var HOST_EXTRACTORS = [
  { name: "abyss", display: "Abyss", match: /abyssplayer\./i, fn: extractAbyss },
  { name: "desustream", display: "Desustream", match: /desustream\.|odstream\.|odcdn\.|ondesuhd\./i, fn: extractDesustream },
  { name: "blogger", display: "Blogger", match: /blogger\.com|blogspot\.com|googlevideo\./i, fn: extractBlogger },
  { name: "vidhide", display: "Vidhide", match: /vidhide|vidhidepro|vidhidevip|vidhidefast|odvidhide|streamhide|morencius\.|minochinos\.|bingezove\./i, fn: extractVidhide },
  { name: "xtwap", display: "Xtwap", match: /play\.xtwap\.|xtwap\./i, fn: extractXtwap },
  { name: "gdplayer", display: "GDrive", match: /gdplayer\.|gdriveplayer\.|gdstream\.|gdrive-stream\./i, fn: extractGdplayer },
  { name: "pixeldrain", display: "Pixeldrain", match: /pixeldrain\./i, fn: extractPixeldrain },
  { name: "krakenfiles", display: "Krakenfiles", match: /krakenfiles\./i, fn: extractKrakenfiles },
  { name: "filedon", display: "Filedon", match: /filedon\.[a-z]+\/(?:embed|view)\//i, fn: extractFiledon },
  // DoodStream also runs many alternate domains (playmogo is the one Nekopoi
  // serves). The native doodExtractor only claims dood.*/d000d/dsvplay, so the
  // local walker has to claim the clones explicitly.
  { name: "doodclone", display: "DoodStream", match: /(?:my3cloud|playmogo|plamogo|doodstream\.com|dood\.[a-z]+)\//i, fn: extractDoodJs },
  { name: "streamasia", display: "AsiaStream", match: /streamasia\.live\/e\//i, fn: extractStreamAsia },
  // peestream redirects to peeplayer, a Video.js page whose globals carry the
  // signed HLS master: STOK (token) + MSG_ID.
  { name: "peeplayer", display: "PeePlayer", match: /pee(?:stream|player)\.com\/e\//i, fn: extractPeePlayer },
  { name: "wibufile", display: "Wibufile", match: /wibufile\.com\/embed\//i, fn: extractWibufile },
  { name: "streampoi", display: "Streampoi", match: /streampoi\./i, fn: extractStreampoi },
  { name: "streamruby", display: "Streamruby", match: /streamruby\.|rubystm\.|rubyvidhub\.|nuvorel\./i, fn: extractStreampoi },
  { name: "rumble", display: "Rumble", match: /rumble\.com\/embed\//i, fn: extractRumble },
  { name: "dtube", display: "D-Tube", match: /(?:play\.)?d\.tube\/?[^\s]*[?&]v=/i, fn: extractDtube },
  // Only the dood clones: the native extractor runs first and this is the
  // second attempt for the hosts that sometimes refuse the plain request.
  { name: "doodjs", display: "DoodStream", match: /playmogo\.|plamogo\./i, fn: extractDoodJs },
  { name: "wrapper", display: "Embed", match: /desudrive\.com\/stream\/|desudrive\.com\/iframe/i, fn: extractIframeWrapper },
  { name: "direct", display: "Direct", match: /\.(mp4|m3u8|webm)(\?|$)|r_file=chunklist\.m3u8/i, fn: extractDirect },
];

var ALL_EXTRACTORS = NATIVE_EXTRACTORS.concat(HOST_EXTRACTORS);

/**
 * Hosts whose embeds look resolvable but are not: the video URL only exists
 * inside a browser session (encrypted player config, referer-gated POST, or a
 * dead file). They are reported with an explicit "no stream" label so the user
 * is not left staring at an empty player.
 */
var UNSUPPORTED_HOSTS = [
  { match: /mega\.nz/i, label: "butuh aplikasi Mega" },
  // The manifest answers 403 to anything but the Dailymotion player itself
  // (ffmpeg included, even with the URL the player was handed; 21 Dec 2026).
  { match: /dailymotion\.|nunadrama\./i, label: "hanya bisa diputar di browser" },
  // player.odycdn.com: 401 "this content cannot be accessed" for every file.
  { match: /odysee\.com|odycdn\./i, label: "file dikunci situs" },
  { match: /terabox\.|1fichier\.|gofile\./i, label: "unduhan, bukan stream" },
];

/** Human-readable reason this host cannot be played, or "" if unknown. */
function unsupportedReason(embedUrl) {
  for (var i = 0; i < UNSUPPORTED_HOSTS.length; i++) {
    if (UNSUPPORTED_HOSTS[i].match.test(embedUrl)) {
      return UNSUPPORTED_HOSTS[i].label;
    }
  }
  return "";
}

/**
 * Resolve an embed URL with the first extractor that recognises the host and
 * actually yields a playable URL.
 *
 * Native extractors are tried first: they do their own HTTP and JS unpacking.
 * A host may be claimed by more than one entry (vidhide vs streamwish); an
 * extractor that returns [] lets the next candidate try.
 *
 * @returns {{ videos: Array, host: string, tried: string[] }}
 */
async function extractByHost(provider, embedUrl, referer, siteQuality, note, depth) {
  var tried = [];
  var level = depth || 0;
  for (var i = 0; i < ALL_EXTRACTORS.length; i++) {
    var entry = ALL_EXTRACTORS[i];
    if (!entry.match.test(embedUrl)) continue;
    tried.push(entry.name);
    try {
      var videos = level < 2
        ? await entry.fn(provider, embedUrl, referer, siteQuality, level)
        : [];
      if (videos && videos.length) {
        return {
          videos: finishVideos(videos, provider, embedUrl, referer, siteQuality, note, entry.display),
          host: entry.name,
          tried: tried,
        };
      }
    } catch (e) {
      console.log("extractor " + entry.name + " failed for " + embedUrl + ": " + e);
    }
  }
  return { videos: [], host: hostOf(embedUrl), tried: tried };
}

/** Whether any registered extractor claims this URL. */
function isSupportedHost(embedUrl) {
  for (var i = 0; i < ALL_EXTRACTORS.length; i++) {
    if (ALL_EXTRACTORS[i].match.test(embedUrl)) return true;
  }
  return false;
}

/**
 * Normalise native extractor output (which carries its own labels and only
 * partial headers) into the shape this repo returns everywhere:
 *
 *   - `originalUrl` is the embed page, so de-duplication does not merge two
 *     hosts that happen to hand out the same CDN URL, and `preferred_server`
 *     can match on the host the user picked.
 *   - `headers` always carry our browser UA plus a Referer, merged under
 *     whatever headers the native extractor produced (those are kept because
 *     they are the ones the CDN actually validated).
 *   - `quality` follows "720p · Hardsub ID · Mp4Upload".
 */
function finishVideos(videos, provider, embedUrl, referer, siteQuality, note, serverName) {
  var out = [];
  for (var i = 0; i < videos.length; i++) {
    var v = videos[i] || {};
    var url = safeString(v.url);
    if (!url || !/^https?:\/\//i.test(url)) continue;
    // A googlevideo URL names its own format, and sites often label it wrong
    // (Otakudesu "480p" mirrors that are itag 18 = 360p, AnimeIndo B-TUBE
    // itag 22 = 720p shown as 360p; measured 30 Nov 2026), so itag wins.
    var resolution = googleItagResolution(url) || resolutionOf(v.quality) || resolutionOf(siteQuality);
    var server = serverName || hostOf(embedUrl);
    out.push({
      url: url,
      originalUrl: embedUrl,
      quality: qualityLabel(resolution, server, note),
      server: server,
      headers: mergeHeaders(provider.headersFor(referer || embedUrl), v.headers),
      subtitles: v.subtitles || [],
      audios: v.audios || [],
    });
  }
  return out;
}

/**
 * Progressive formats Google serves on googlevideo.com, by itag. Only these
 * are muxed audio+video files; anything else is left to the other labels.
 */
var GOOGLE_ITAG_HEIGHT = {
  "5": "240p", "13": "144p", "17": "144p", "18": "360p", "22": "720p",
  "34": "360p", "35": "480p", "36": "240p", "37": "1080p", "43": "360p",
  "44": "480p", "45": "720p", "46": "1080p", "59": "480p", "78": "480p",
};

/** "https://rr1---sn-x.googlevideo.com/videoplayback?...&itag=22&..." -> "720p"; "" otherwise. */
function googleItagResolution(url) {
  var text = safeString(url);
  if (!/googlevideo\.com\/videoplayback/i.test(text)) return "";
  var m = /[?&]itag=(\d+)(?:&|$)/.exec(text);
  return (m && GOOGLE_ITAG_HEIGHT[m[1]]) || "";
}

/**
 * The video file named by an mp4upload embed page, or "" (deleted file).
 * Since Dec 2026 the page is a plain `<video src="https://aN.mp4upload.com:183/
 * .../video.mp4">`; before that it was `player.src({ src: "..." })`. Both are
 * read so an old cached page or a rollback still works.
 */
function mp4UploadFileUrl(html) {
  var text = safeString(html);
  var m = /<video\b[^>]*\ssrc="(https?:\/\/[^"]+\.mp4[^"]*)"/i.exec(text) ||
    /\bsrc\s*:\s*"(https?:\/\/[^"]+\.mp4[^"]*)"/.exec(text);
  return m ? m[1] : "";
}

/** Any mp4upload link ("/abc123", "/embed-abc123.html") -> its embed page. */
function mp4UploadEmbedUrl(url) {
  var m = /mp4upload\.com\/(?:embed-)?([a-z0-9]{8,})/i.exec(safeString(url));
  return m ? "https://www.mp4upload.com/embed-" + m[1].toLowerCase() + ".html" : safeString(url);
}

async function extractMp4Upload(provider, url) {
  try {
    var html = await provider.fetch(mp4UploadEmbedUrl(url), provider.headersFor("https://www.mp4upload.com/"));
    var file = mp4UploadFileUrl(html);
    if (!file) return [];
    return [{ url: file, quality: "", headers: { Referer: "https://www.mp4upload.com/" } }];
  } catch (e) {
    console.log("mp4upload: halaman embed gagal dibuka: " + e);
    return [];
  }
}

/** "Mp4Upload - 360p " -> "360p"; "" when the label carries no resolution. */
function resolutionOf(label) {
  var m = /(\d{3,4})\s*p\b/i.exec(safeString(label));
  return m ? m[1] + "p" : "";
}

/** base first, then overrides that are actually set. */
function mergeHeaders(base, extra) {
  var headers = {};
  var key;
  for (key in base) {
    if (Object.prototype.hasOwnProperty.call(base, key)) headers[key] = base[key];
  }
  if (extra && typeof extra === "object") {
    for (key in extra) {
      if (Object.prototype.hasOwnProperty.call(extra, key) && extra[key]) {
        headers[key] = extra[key];
      }
    }
  }
  return headers;
}

// -------------------------------------------------------------- pahe-like

/** Everything that already is a media file URL. */
async function extractDirect(provider, url, referer, siteQuality) {
  if (!/\.(mp4|webm|m3u8)(\?|$)/i.test(url) && !/r_file=chunklist\.m3u8/i.test(url)) {
    return [];
  }
  return [
    {
      url: url,
      originalUrl: url,
      quality: resolutionOf(siteQuality) || "Direct",
      headers: provider.headersFor(referer),
    },
  ];
}

// ---------------------------------------------------------------- blogger
//
// `www.blogger.com/video.g?token=...` serves an HTML shell; the actual media is
// an `itag=18` MP4 on googlevideo.com (a 360p muxed stream, IP- and
// expiry-bound). Where the shell embeds `streamingData` JSON we prefer the
// format whose `qualityLabel` is present; otherwise we take the first
// videoplayback URL.

async function extractBlogger(provider, url, referer, siteQuality) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  var sources = bloggerSources(html);
  if (!sources.length) return [];
  return sources.map(function (source) {
    return {
      url: source.url,
      originalUrl: url,
      quality: source.quality || resolutionOf(siteQuality) || "360p",
      headers: provider.headersFor("https://www.blogger.com/"),
    };
  });
}

/** Every googlevideo URL in a Blogger shell, de-duplicated, best first. */
function bloggerSources(html) {
  var text = String(html || "");
  // Blogger embeds the player data as JSON inside an attribute, so `=`, `&`
  // and `"` arrive escaped (\u003d, \u0026, &quot;) and slashes doubled.
  var decoded = text
    .replace(/\\u([0-9a-f]{4})/gi, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    })
    .replace(/\\\//g, "/")
    .replace(/&quot;/g, '"');
  var urls = allMatches(
    decoded,
    /"(https:\/\/[A-Za-z0-9.-]*googlevideo\.com\/videoplayback\?[^"\\]+)"/g,
  );
  var seen = {};
  var out = [];
  for (var i = 0; i < urls.length; i++) {
    var clean = urls[i].replace(/\\+$/, "");
    if (!clean || seen[clean]) continue;
    seen[clean] = true;
    // Per URL: the page's first "qualityLabel" belongs to one format only, and
    // used to be stamped on every URL (a 720p and a 360p both read "360p").
    out.push({ url: clean, quality: googleItagResolution(clean) });
  }
  return out;
}

// ----------------------------------------------------------- desustream
//
// Otakudesu-style mirror. The embed page declares the file in a player setup
// object (`const videoURL = "..."` / `videoURL:` / `file:`). Some mirrors wrap a
// third-party player instead and only leave a plain `<source src>` pointing at
// it (e.g. otakuwatch7 -> Blogger googlevideo MP4), so that is the last resort.

async function extractDesustream(provider, url, referer, siteQuality, depth) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  var file =
    firstMatch(html, /(?:const|var|let)\s+videoURL\s*=\s*["']([^"']+)["']/i) ||
    firstMatch(html, /videoURL\s*:\s*["']([^"']+)["']/i) ||
    // `otakudesu('{"file":"..."}')` — the desudrive player passes its config as
    // a JSON string, so the key arrives quoted.
    firstMatch(html, /["']file["']\s*:\s*["']([^"']+)["']/i) ||
    firstMatch(html, /file\s*:\s*["']([^"']+)["']/i) ||
    firstMatch(html, /file\s*:\s*'([^']+)'/i) ||
    firstMatch(html, /<source[^>]+src=["']([^"']+)["']/i);
  if (!file) {
    // `dstream/updesu/v5/index.php` carries no file at all: it is a shell whose
    // iframe points at a Blogger player. Hand the inner URL to the extractor
    // that owns it instead of reporting the mirror as dead.
    return followIframe(provider, url, html, siteQuality, depth);
  }
  // The desudrive player sometimes ships a Google Drive API URL with no file
  // id (`/drive/v3/files/?alt=media&key=...`); it answers 403, so it is dead.
  if (/googleapis\.com\/drive\/v3\/files\/?\?/i.test(file)) return [];
  if (file.indexOf("//") === 0) file = "https:" + file;
  return [
    {
      url: file,
      originalUrl: url,
      quality: resolutionOf(siteQuality) || "Desustream",
      headers: provider.headersFor("https://" + hostOf(url) + "/"),
    },
  ];
}

// --------------------------------------------------------- iframe wrapper
//
// Some mirrors (desudrive.com/stream/yuplod.php, desustream updesu) are a bare
// page whose only content is an iframe pointing at the real player. Follow one
// level so the extractor for the inner host can run.

async function extractIframeWrapper(provider, url, referer, siteQuality, depth) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  return followIframe(provider, url, html, siteQuality, depth);
}

/** Shared by the wrapper and by desustream shells that carry no file. */
async function followIframe(provider, url, html, siteQuality, depth) {
  var src = iframeSrc(html);
  if (!src) return [];
  if (src.indexOf("//") === 0) src = "https:" + src;
  if (src.charAt(0) === "/") src = "https://" + hostOf(url) + src;
  if (!/^https?:\/\//i.test(src)) return [];
  if (hostOf(src) === hostOf(url)) return [];
  var inner = await extractByHost(provider, src, url, siteQuality, "", (depth || 0) + 1);
  return inner.videos;
}

// --------------------------------------------------------------- vidhide
//
// Vidhide family (vidhide, odvidhide, vidhidepro/vip/fast, streamhide): the
// player script is packed with the Dean Edwards p,a,c,k,e,d packer. The app
// exposes the same unpacker it uses for its native extractors as `unpackJs`,
// so we unpack with Dart instead of carrying a second JS implementation.

async function extractVidhide(provider, url, referer, siteQuality) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  var script = unpackScripts(html);
  var file =
    firstMatch(script, /sources\s*:\s*\[\s*\{\s*file\s*:\s*["']([^"']+)["']/i) ||
    firstMatch(script, /["']?(?:hls2|hls|file)["']?\s*:\s*["']([^"']+\.(?:m3u8|mp4)[^"']*)["']/i) ||
    firstMatch(script, /(https?:\/\/[^"'\s\\]+\.m3u8[^"'\s\\]*)/i);
  if (!file) return [];
  if (file.indexOf("//") === 0) file = "https:" + file;
  if (file.charAt(0) === "/") file = "https://" + hostOf(url) + file;
  return [
    {
      url: file,
      originalUrl: url,
      quality: resolutionOf(siteQuality) || "Vidhide",
      headers: provider.headersFor("https://" + hostOf(url) + "/"),
    },
  ];
}

/**
 * Return `html` plus the unpacked form of every packed script it contains.
 * Broken packers are ignored: the original HTML is always kept.
 */
function unpackScripts(html) {
  var text = String(html || "");
  // Both endings occur: `.split('|')))` and the classic `.split('|'),0,{}))`.
  var packed = /eval\(function\(p,a,c,k,e,[a-z]\)[\s\S]*?\.split\(['"]\|['"]\)(?:\s*,\s*0\s*,\s*\{\})?\)\)/gi;
  var combined = text;
  var match;
  while ((match = packed.exec(text)) !== null) {
    try {
      var unpacked = unpackJs(match[0]);
      if (unpacked) combined += "\n" + unpacked;
    } catch (e) {
      console.log("unpackJs failed: " + e);
    }
  }
  return combined;
}

// ---------------------------------------------------------------- xtwap
//
// AnimeIndo's player: a JW Player page holding `"file":"https://hls.xtwap.top
// /.../index.m3u8"`. The HLS CDN only answers when the Referer is
// https://play.xtwap.top/, so that header travels with the video.

async function extractXtwap(provider, url, referer, siteQuality) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  var file =
    firstMatch(html, /["']file["']\s*:\s*["']([^"']+\.m3u8[^"']*)["']/i) ||
    firstMatch(html, /(https?:\/\/[^"'\s\\]+\.m3u8[^"'\s\\]*)/i);
  var headers = provider.headersFor("https://play.xtwap.top/");
  if (!file) {
    // The B-TUBE player has a plain <source>, a Blogger MP4 tied to this device's IP.
    var source = firstMatch(html, /<source[^>]+src=["']([^"']+)["']/i);
    if (!source) return [];
    return [{
      url: source,
      originalUrl: url,
      quality: /[?&]itag=18(&|$)/.test(source) ? "360p" : resolutionOf(siteQuality) || "360p",
      headers: headers,
    }];
  }

  var variants = [];
  try {
    variants = hlsVariants(file, await provider.fetch(file, headers));
  } catch (e) {
    console.log("xtwap: master playlist gagal: " + e);
  }
  if (variants.length) {
    return variants.map(function (variant) {
      return { url: variant.url, originalUrl: url, quality: variant.quality, headers: headers };
    });
  }

  var quality =
    resolutionOf(file) || resolutionOf(siteQuality) || resolutionOf(firstMatch(html, /(\d{3,4}p)/i));
  return [{ url: file, originalUrl: url, quality: quality || "HLS", headers: headers }];
}

/** [{url, quality}] from a master playlist, highest first; [] for a media one. */
function hlsVariants(masterUrl, text) {
  var lines = String(text || "").split(/\r?\n/);
  var base = masterUrl.split("?")[0];
  var folder = base.substring(0, base.lastIndexOf("/") + 1);
  var out = [];
  for (var i = 0; i < lines.length - 1; i++) {
    var size = /^#EXT-X-STREAM-INF:.*RESOLUTION=(\d+)x(\d+)/.exec(lines[i]);
    var target = safeString(lines[i + 1]);
    if (!size || !target || target.charAt(0) === "#") continue;
    var absolute = /^https?:\/\//i.test(target)
      ? target
      : target.charAt(0) === "/"
        ? "https://" + hostOf(masterUrl) + target
        : folder + target;
    var label = frameLabel(size[1], size[2]);
    out.push({ url: absolute, quality: label, height: parseInt(label, 10) || 0 });
  }
  return out.sort(function (a, b) { return b.height - a.height; });
}

/**
 * The usual name of a frame size: a wide film framed 1920x888 or 1920x816 is
 * "1080p", not "888p", so it sorts and filters with the other 1080p servers.
 * The width decides as much as the height (a 16:9 frame of that width).
 */
function frameLabel(width, height) {
  var w = parseInt(width, 10) || 0;
  var h = parseInt(height, 10) || 0;
  var effective = Math.max(h, Math.round(w * 9 / 16));
  var tiers = [2160, 1440, 1080, 720, 480, 360, 240, 144];
  for (var i = 0; i < tiers.length; i++) {
    if (effective >= tiers[i] * 0.92) return tiers[i] + "p";
  }
  return effective ? effective + "p" : "";
}

// -------------------------------------------------------------- filedon
//
// Both `/view/<slug>` and `/embed/<slug>` are Inertia pages: the `data-page`
// attribute carries the props the player starts from, including a signed R2 URL
// for the file itself. That URL is what any visitor's player receives — it
// answers `206` with a byte range and plays as-is — and the only field this
// reads besides the file name and the host's own HLS rendition.
//
// `/view/` only lists the file; the URL lives on `/embed/`, so the path is
// rewritten first. The attribute is HTML-escaped, so it is unescaped before
// JSON.parse or it throws.

/** Any filedon file page -> its `/embed/<slug>` form. */
function filedonEmbedUrl(url) {
  var match = /^(https?:\/\/filedon\.[a-z]+)\/(?:view|download|embed)\/([^/?#]+)/i.exec(
    safeString(url),
  );
  if (!match) return safeString(url);
  return match[1] + "/embed/" + match[2];
}

async function extractFiledon(provider, url, referer, siteQuality) {
  var html = await provider.fetch(filedonEmbedUrl(url), provider.headersFor(referer));
  var raw = firstMatch(html, /data-page="([^"]*)"/);
  if (!raw) return [];
  var props;
  try {
    props = (JSON.parse(decodeEntities(raw)) || {}).props || {};
  } catch (e) {
    return [];
  }
  var media = props.media || {};
  var stream = safeString(media.hls_url) || safeString(props.url);
  if (!stream) return [];
  // The name is the only resolution Filedon gives (it stores no metadata). It
  // sits in `files.name`, or in `file_name` on the pages that refuse the embed.
  // With neither, the label is left without a resolution instead of the old
  // "1080p" guess: an Oploverz Naruto file shown as 1080p was 720x480.
  var name = safeString((props.files || {}).name) || safeString(props.file_name);
  return [{
    url: stream,
    originalUrl: url,
    quality: resolutionOf(name) || resolutionOf(siteQuality),
    headers: provider.headersFor("https://filedon.co/"),
  }];
}

// ------------------------------------------------------------- wibufile
//
// `api.wibufile.com/embed/<uuid>` is a JW Player page whose setup object names
// the file. Other Wibufile mirrors link the .mp4 directly (see extractDirect).

async function extractWibufile(provider, url, referer, siteQuality) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  var file = firstMatch(html, /sources\s*:\s*\[\s*\{\s*"file"\s*:\s*"([^"]+)"/i);
  if (!file) return [];
  return [{
    url: file.replace(/\\\//g, "/"),
    originalUrl: url,
    quality: resolutionOf(siteQuality) || resolutionOf(file) || "480p",
    headers: provider.headersFor("https://api.wibufile.com/"),
  }];
}

// --------------------------------------------------------------- d-tube
//
// `play.d.tube/?v=<id>` is a Shaka player page with no data in it; the player
// asks the public API `api.d.tube/videos/<id>` (a UUID or an older short id
// both work), whose `video_url` is an HLS master on nas1.d.tube (360p and
// 720p, plain segments, no headers needed; checked 22 Dec 2026).

async function extractDtube(provider, url, referer, siteQuality) {
  var id = firstMatch(url, /[?&]v=([A-Za-z0-9-]+)/);
  if (!id) return [];
  var info = JSON.parse(await provider.fetch("https://api.d.tube/videos/" + id,
    { "User-Agent": provider.userAgent(), Accept: "application/json" })) || {};
  var master = safeString(info.video_url);
  if (!/^https?:\/\/[^\s]+\.m3u8/i.test(master) || (info.status && info.status !== "ready")) return [];
  var headers = provider.headersFor("https://play.d.tube/");
  var variants = [];
  try {
    variants = hlsVariants(master, await provider.fetch(master, headers));
  } catch (e) {
    console.log("dtube: master playlist gagal: " + e);
  }
  if (variants.length) {
    return variants.map(function (v) { return { url: v.url, quality: v.quality, headers: headers }; });
  }
  return [{ url: master, quality: frameLabel(info.width, info.height) || resolutionOf(siteQuality) || "HLS", headers: headers }];
}

// --------------------------------------------------------------- rumble
//
// `rumble.com/embed/<id>/` carries the player data as JSON: "ua" lists one
// rendition per height, each a `<base>.<x>aa.tar?r_file=chunklist.m3u8` HLS
// playlist whose segments are `.tar?r_file=media-0.ts`, which the app's player
// (ffmpeg) refuses ("not in allowed_extensions"). The same CDN folder serves
// the uploaded file as `<base>.aaa.mp4` at the upload's own size (206
// video/mp4, plays without headers; checked 21 Dec 2026), so that file is
// returned, labelled with the tallest rendition. rumble.com itself is blocked
// by Indonesian ISPs (DNS answers 202.3.218.137) unless the app's DoH or the
// phone's Private DNS is on; its CDN (rumble.cloud) is not.

async function extractRumble(provider, url, referer, siteQuality) {
  var id = firstMatch(url, /rumble\.com\/embed\/(?:[a-z0-9]+\.)?([a-z0-9]+)/i);
  if (!id) return [];
  var html = String(await provider.fetch("https://rumble.com/embed/" + id + "/",
    provider.headersFor("https://rumble.com/"))).replace(/\\\//g, "/");
  var rendition = /"url"\s*:\s*"(https:\/\/[^"]+\.rumble\.cloud\/video\/[^"]+?)\.[a-z]aa\.tar\?[^"]*"\s*,\s*"meta"\s*:\s*\{[^}]*?"h"\s*:\s*(\d+)/gi;
  var base = "";
  var height = 0;
  var m;
  while ((m = rendition.exec(html)) !== null) {
    base = base || m[1];
    height = Math.max(height, parseInt(m[2], 10) || 0);
  }
  if (!base) return [];
  // The upload's own size ("w":1920,"h":816 for a 2.35:1 film) labels it.
  var size = /\["[a-z0-9]+"\]\s*=\s*\{"fps":[^,]*,"w":(\d+),"h":(\d+)/i.exec(html);
  var label = size ? frameLabel(size[1], size[2]) : "";
  return [{
    url: base + ".aaa.mp4",
    quality: label || (height ? height + "p" : resolutionOf(siteQuality) || "MP4"),
    headers: provider.headersFor("https://rumble.com/"),
  }];
}

// ------------------------------------------------------------ streampoi
//
// `streampoi.com/embed-<id>.html` is a plain JW8 page: the setup object names a
// single HLS master on the streamruby CDN, and a `qualityLabels` map spells out
// the renditions inside that master ("1699":"1080p (1700 kbps)", ...). The CDN
// is happy with the embed page as Referer, so the master is expanded into one
// entry per rendition when it can be read; otherwise the master itself is
// returned labelled with the best rendition, since it adapts anyway.

async function extractStreampoi(provider, url, referer, siteQuality) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  var file = firstMatch(html, /sources\s*:\s*\[\s*\{\s*file\s*:\s*["']([^"']+)["']/i) ||
    firstMatch(html, /["']file["']\s*:\s*["']([^"']+\.m3u8[^"']*)["']/i);
  if (!file) return [];
  file = file.replace(/\\\//g, "/");
  var headers = provider.headersFor(url);

  var variants = [];
  try {
    variants = hlsVariants(file, await provider.fetch(file, headers));
  } catch (e) {
    console.log("streampoi: master playlist gagal: " + e);
  }
  if (variants.length) {
    return variants.map(function (variant) {
      return { url: variant.url, originalUrl: url, quality: variant.quality, headers: headers };
    });
  }

  var quality = streampoiQuality(html) || resolutionOf(siteQuality) || "HLS";
  return [{ url: file, originalUrl: url, quality: quality, headers: headers }];
}

/** Best rendition named by the page's `qualityLabels` map: "1080p" or "". */
function streampoiQuality(html) {
  var text = String(html || "");
  var block = /qualityLabels['"]?\s*:\s*\{([^}]*)\}/i.exec(text);
  if (!block) return "";
  var labels = allMatches(block[1], /["']\d+["']\s*:\s*["']([^"']+)["']/i);
  var best = "";
  var bestHeight = 0;
  for (var i = 0; i < labels.length; i++) {
    var height = qualityHeight(labels[i]);
    if (height > bestHeight) {
      bestHeight = height;
      best = height + "p";
    }
  }
  return best;
}

// ------------------------------------------------------------- dood (JS)
//
// The same DoodStream handshake as the native extractor, in JS: the embed names
// a `/pass_md5/<id>/<token>` path and `token=`, the pass_md5 URL answers with
// the CDN prefix, and the file name is random chars with the token appended.
// Kept as a fallback because the native bridge returns [] when the host's page
// shape surprises it.

async function extractDoodJs(provider, url, referer, siteQuality) {
  var origin = /^(https?:\/\/[^/]+)/i.exec(url);
  if (!origin) return [];
  var html = await provider.fetch(url, provider.headersFor(referer));
  var pass = firstMatch(html, /(\/pass_md5\/[^'"\s]+)/i);
  var token = firstMatch(html, /[?&]token=([A-Za-z0-9]+)/i) ||
    firstMatch(html, /token=([A-Za-z0-9]+)/i);
  if (!pass || !token) return [];
  var base = (await provider.fetch(origin[1] + pass, provider.headersFor(url))).trim();
  if (base.indexOf("http") !== 0) return [];
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  var suffix = "";
  for (var i = 0; i < 10; i++) suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  // The extension is what makes the player pick its downloader.
  return [{
    url: base + suffix + ".mp4?token=" + token + "&expiry=" + Date.now(),
    originalUrl: url,
    quality: resolutionOf(siteQuality) || "Dood",
    headers: { "User-Agent": provider.userAgent(), Referer: origin[1] + "/" },
  }];
}

// ------------------------------------------------------------- streamasia
//
// `streamasia.live/e/<vid>` is a wrapper page: the real player iframe carries a
// `src=/api/tg-stream?...` playlist in its query string, and that endpoint
// answers a master playlist whose variants and segments are also served from
// /api/tg-stream. Only the `src` parameter is needed, so the playlist is used
// directly (the player page itself is not fetched).
function streamAsiaPlaylist(html) {
  // `src="/player/?v=...&src=%2Fapi%2Ftg-stream%3Fbot%3D96%26..."` — the playlist
  // is a *query parameter* of the player URL, doubly URL-encoded, and the tag
  // itself is spread over several lines. Decode once to get the tg-stream path,
  // then keep only the parameters it needs.
  var text = String(html || "");
  var attr = /\ssrc="([^"]*%2Fapi%2Ftg-stream[^"]*)"/i.exec(text) ||
    /\ssrc="([^"]*\/api\/tg-stream[^"]*)"/i.exec(text);
  if (!attr) return "";
  var player = decodeEntities(attr[1]);
  var q = /[?&]src=([^&"]+)/i.exec(player);
  var path = q ? q[1] : player;
  try {
    path = decodeURIComponent(path);
  } catch (e) {
    return "";
  }
  var cut = /[&](?:title|pop|vast|ads|adult|subid|poster|meta|has_sub|has_aud)=/.exec(path);
  if (cut) path = path.slice(0, cut.index);
  return /^\/api\/tg-stream\?/i.test(path) ? path : "";
}

async function extractStreamAsia(provider, url, referer, siteQuality) {
  try {
    var html = await provider.fetch(url, provider.headersFor(referer));
    var playlist = streamAsiaPlaylist(html);
    if (!playlist) return [];
    // The playlist path is host-absolute (`/api/tg-stream?...`); resolving it
    // against the /e/<id> page would append it to that path.
    var origin = /^(https?:\/\/[^/]+)/i.exec(url);
    var masterUrl = resolveUrl(origin ? origin[1] : url, playlist);
    var master = await provider.fetch(masterUrl, provider.headersFor(url));
    var variants = hlsVariants(masterUrl, master);
    var headers = provider.headersFor(origin ? origin[1] + "/" : url);
    if (!variants.length) {
      return [{ url: masterUrl, quality: resolutionOf(siteQuality) || "AsiaStream", headers: headers }];
    }
    return variants.map(function (variant) {
      return { url: variant.url, quality: variant.quality || resolutionOf(siteQuality) || "AsiaStream", headers: headers };
    });
  } catch (e) {
    console.log("streamasia: gagal: " + e);
    return [];
  }
}

// -------------------------------------------------------------- peeplayer
//
// `peestream.com/e/<id>` 302s to `peeplayer.com/e/<id>`, a Video.js page whose
// inline globals hold everything: `STOK` (a signed token) and `MSG_ID`. The
// master is `https://peeplayer.com/m/<MSG_ID>/master.m3u8?t=<STOK>`; its variant
// and segments live under `/b/<MSG_ID>/` and answer 206 with video/mp2t.
async function extractPeePlayer(provider, url, referer, siteQuality) {
  try {
    // A source may cache this page per episode (Nekopoi does: the same player
    // page is referenced by several embeds and is 120-160 KB).
    var html = provider.peePlayerPage
      ? await provider.peePlayerPage(url, referer)
      : await provider.fetch(url, provider.headersFor(referer));
    var stok = firstMatch(html, /var\s+STOK\s*=\s*"([^"]+)"/i);
    var msgId = firstMatch(html, /var\s+MSG_ID\s*=\s*(\d+)/i);
    if (!stok || !msgId) return [];
    // The embed redirects peestream.com -> peeplayer.com and the media lives on
    // the host that actually answered. The page names it itself: `STRIM_BASE`
    // or the absolute media URL. Falling back to the requested URL sends the
    // master request to peestream.com, which answers 404.
    var named = firstMatch(html, /var\s+(?:STRIM_BASE|BASE_ORIGIN)\s*=\s*"(https?:\/\/[^"]+)"/i);
    var origin = named ? named.replace(/\/+$/, "") : "";
    if (!origin) {
      var abs = firstMatch(html, /"(https?:\/\/[^"]+)\/m\/\d+\/master\.m3u8/i);
      origin = abs;
    }
    if (!origin) origin = "https://peeplayer.com";
    var base = origin;
    var master = base + "/m/" + msgId + "/master.m3u8?t=" + encodeURIComponent(stok);
    var text = await provider.fetch(master, provider.headersFor(base + "/"));
    var variants = hlsVariants(master, text);
    var headers = provider.headersFor(base + "/");
    if (!variants.length) {
      return [{ url: master, quality: resolutionOf(siteQuality) || "PeePlayer", headers: headers }];
    }
    return variants.map(function (variant) {
      return { url: variant.url, quality: variant.quality || resolutionOf(siteQuality) || "PeePlayer", headers: headers };
    });
  } catch (e) {
    console.log("peeplayer: gagal: " + e);
    return [];
  }
}

// ----------------------------------------------------------- krakenfiles
//
// Krakenfiles needs a POST to /download/<id>/<hash> carrying the CSRF token
// found in a `<script>` block. It then answers with JSON { url }.

async function extractKrakenfiles(provider, url, referer, siteQuality) {
  var html = await provider.fetch(url, provider.headersFor(referer));
  var token = firstMatch(html, /name="csrf-token"[^>]*content="([^"]+)"/i);
  var action = firstMatch(html, /id="dl-form"[^>]*action="([^"]+)"/i);
  if (!token || !action) {
    var direct = firstMatch(html, /<source[^>]*src="([^"]+)"/i);
    if (!direct) return [];
    return [video(provider, direct, url, resolutionOf(siteQuality) || "Krakenfiles", referer)];
  }
  var body = queryString({ _token: token });
  var res = await provider.post(
    action.indexOf("http") === 0 ? action : resolveUrl(url, action),
    body,
    provider.headersFor(url),
  );
  var data = null;
  try {
    data = JSON.parse(res.body);
  } catch (e) {
    return [];
  }
  if (!data || !data.url) return [];
  return [video(provider, data.url, url, resolutionOf(siteQuality) || "Krakenfiles", referer)];
}

// ------------------------------------------------------------ pixeldrain

async function extractPixeldrain(provider, url, referer, siteQuality) {
  var match = /pixeldrain\.com\/u\/([A-Za-z0-9]+)/i.exec(url);
  if (!match) return [];
  var direct = "https://pixeldrain.com/api/file/" + match[1];
  return [video(provider, direct, url, resolutionOf(siteQuality) || "Pixeldrain", referer)];
}

// ------------------------------------------------------------- wrappers

/**
 * Blogger/Google links that are really a wrapper around the embed:
 * `*.blogspot.com/?combinedurl=<url>|sub...` only needs its query parameter.
 * The pipe is percent-encoded in the query string, so decode before splitting.
 */
function unwrapBloggerWrapper(url) {
  var m = /[?&]combinedurl=([^&]+)/i.exec(String(url || ""));
  if (!m) return "";
  try {
    return decodeURIComponent(m[1]).split("|")[0];
  } catch (e) {
    return "";
  }
}

/** `yt:ID`, watch/shorts/youtu.be URLs -> privacy-friendly embed URL. */
function youtubeEmbed(value) {
  var s = safeString(value);
  if (!s) return "";
  var id = "";
  var m = /^yt:([A-Za-z0-9_-]{6,})$/i.exec(s);
  if (m) id = m[1];
  if (!id) {
    m = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i.exec(s);
    if (m) id = m[1];
  }
  return id ? "https://www.youtube-nocookie.com/embed/" + id : "";
}

/** Uniform MVideo factory used by the extractors above. */
function video(provider, url, originalUrl, quality, referer) {
  return {
    url: url,
    originalUrl: originalUrl || url,
    quality: quality,
    headers: provider.headersFor(referer || originalUrl),
  };
}

/** First capture group of the first match, or "". */
function firstMatch(text, regex) {
  var m = regex.exec(String(text || ""));
  return m && m[1] ? decodeEntities(m[1]) : "";
}

/** Collect every match of the first capture group. */
function allMatches(text, regex) {
  var out = [];
  var re = new RegExp(regex.source, regex.flags.indexOf("g") === -1 ? regex.flags + "g" : regex.flags);
  var m;
  while ((m = re.exec(String(text || ""))) !== null) {
    out.push(decodeEntities(m[1] || ""));
    if (re.lastIndex === m.index) re.lastIndex++;
  }
  return out;
}

// ---- inlined from src-shared/25-crypto.js ----
// ---------------------------------------------------------------------------
// Plain-JS crypto primitives for the encrypted player family.
//
// QuickJS in Mangayomi has no WebCrypto, no atob, no TextDecoder, and no
// crypto-js. Several hosts (gdplayer.to / gdriveplayer.*) hand out their source
// list as a base64 blob that is PBKDF2-SHA256 derived and AES-CBC encrypted, so
// the primitives have to be written out here.
//
// Shapes follow CryptoJS, because that is what the players call:
//   Base64.parse(payload)            -> WordArray, big-endian 32-bit words
//   salt  = words.slice(0, 4)        -> first 16 bytes of the payload
//   ct    = words.slice(4)           -> everything after them
//   PBKDF2(seed + ts, salt, { keySize: 12, iterations: 10000, hasher: SHA256 })
//   AES.decrypt({ciphertext: ct}, key, { iv, mode: CBC, padding: Pkcs7 })
//
// Everything below works on byte strings (chars 0-255), matching the helpers in
// 00-util.js, so results feed straight into utf8Decode / b64Decode.
// ---------------------------------------------------------------------------

// ------------------------------------------------------------- SHA-256

var CRYPT_SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/** Rotate a 32-bit word right; JS `>>>` already coerces to unsigned. */
function cryptRotr(x, n) {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

/** SHA-256 over a byte string. Returns a 32-byte binary string. */
function cryptSha256(bin) {
  var bytes = [];
  var i;
  for (i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i) & 0xff);
  var bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  // Message length is 64-bit big-endian. These payloads are tiny, so the high
  // word is written from the float split rather than a BigInt (QuickJS has one
  // but the app's polyfill is not guaranteed to).
  var hi = Math.floor(bitLen / 4294967296);
  var lo = bitLen >>> 0;
  bytes.push((hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff);
  bytes.push((lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff);

  var h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  var w = new Array(64);

  for (var off = 0; off < bytes.length; off += 64) {
    for (i = 0; i < 16; i++) {
      w[i] = ((bytes[off + 4 * i] << 24) |
        (bytes[off + 4 * i + 1] << 16) |
        (bytes[off + 4 * i + 2] << 8) |
        bytes[off + 4 * i + 3]) >>> 0;
    }
    for (i = 16; i < 64; i++) {
      var s0 = (cryptRotr(w[i - 15], 7) ^ cryptRotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      var s1 = (cryptRotr(w[i - 2], 17) ^ cryptRotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    var a = h[0], b = h[1], c = h[2], d = h[3];
    var e = h[4], f = h[5], g = h[6], hh = h[7];
    for (i = 0; i < 64; i++) {
      var S1 = (cryptRotr(e, 6) ^ cryptRotr(e, 11) ^ cryptRotr(e, 25)) >>> 0;
      var ch = ((e & f) ^ (~e & g)) >>> 0;
      var t1 = (hh + S1 + ch + CRYPT_SHA256_K[i] + w[i]) >>> 0;
      var S0 = (cryptRotr(a, 2) ^ cryptRotr(a, 13) ^ cryptRotr(a, 22)) >>> 0;
      var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      var t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e;
      e = (d + t1) >>> 0;
      d = c; c = b; b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }

  var out = "";
  for (i = 0; i < 8; i++) {
    out += String.fromCharCode((h[i] >>> 24) & 0xff);
    out += String.fromCharCode((h[i] >>> 16) & 0xff);
    out += String.fromCharCode((h[i] >>> 8) & 0xff);
    out += String.fromCharCode(h[i] & 0xff);
  }
  return out;
}

/** First half of HMAC's inner hash: SHA-256(ipad + message). Kept separate so
 *  PBKDF2 can precompute it once instead of once per iteration block. */
function cryptSha256WithIpads(ipadBin, msgBin) {
  return cryptSha256(ipadBin + msgBin);
}

function cryptBytesOf(bin) {
  var o = [];
  for (var i = 0; i < bin.length; i++) o.push(bin.charCodeAt(i) & 0xff);
  return o;
}

function cryptStrOf(bytes) {
  var o = "";
  for (var i = 0; i < bytes.length; i++) o += String.fromCharCode(bytes[i] & 0xff);
  return o;
}

/** HMAC-SHA256. keyBin/msgBin are byte strings; returns 32 bytes. */
function cryptHmacSha256(keyBin, msgBin) {
  var key = cryptBytesOf(keyBin);
  if (key.length > 64) key = cryptBytesOf(cryptSha256(keyBin));
  while (key.length < 64) key.push(0);
  var ipad = [], opad = [];
  for (var i = 0; i < 64; i++) {
    ipad.push(key[i] ^ 0x36);
    opad.push(key[i] ^ 0x5c);
  }
  var inner = cryptSha256(cryptStrOf(ipad) + msgBin);
  return cryptSha256(cryptStrOf(opad) + inner);
}

/**
 * PBKDF2-HMAC-SHA256. passwordBin/saltBin are byte strings; returns dkLen
 * bytes. Iteration counts here are 10000, which QuickJS handles in a few
 * hundred ms — the cost the player itself pays.
 */
function cryptPbkdf2Sha256(passwordBin, saltBin, iterations, dkLen) {
  var blocks = Math.ceil(dkLen / 32);
  var out = "";
  for (var block = 1; block <= blocks; block++) {
    var counter = String.fromCharCode(
      (block >>> 24) & 0xff, (block >>> 16) & 0xff, (block >>> 8) & 0xff, block & 0xff,
    );
    var u = cryptHmacSha256(passwordBin, saltBin + counter);
    var acc = cryptBytesOf(u);
    for (var i = 1; i < iterations; i++) {
      u = cryptHmacSha256(passwordBin, u);
      var uu = cryptBytesOf(u);
      for (var j = 0; j < 32; j++) acc[j] ^= uu[j];
    }
    out += cryptStrOf(acc);
  }
  return out.slice(0, dkLen);
}

// ----------------------------------------------------------- AES-CBC decrypt

var CRYPT_ISBOX = null;

/** Inverse S-box, derived from the forward one so only one table is stored. */
function cryptInvSbox() {
  if (CRYPT_ISBOX) return CRYPT_ISBOX;
  var sbox = abyssSbox();
  var inv = new Array(256);
  for (var i = 0; i < 256; i++) inv[sbox[i]] = i;
  CRYPT_ISBOX = inv;
  return inv;
}

function cryptGmul(a, b) {
  var p = 0;
  for (var i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    var hi = a & 0x80;
    a = (a << 1) & 0xff;
    if (hi) a ^= 0x1b;
    b >>= 1;
  }
  return p & 0xff;
}

/** One inverse round: InvShiftRows, InvSubBytes, AddRoundKey, InvMixColumns. */
function cryptDecryptBlock(block16, w, Nr) {
  var s = block16.slice();
  var inv = cryptInvSbox();
  function addRoundKey(round) {
    for (var c = 0; c < 4; c++) {
      var wk = w[4 * round + c];
      s[4 * c] ^= wk[0]; s[4 * c + 1] ^= wk[1];
      s[4 * c + 2] ^= wk[2]; s[4 * c + 3] ^= wk[3];
    }
  }
  function invShiftRows() {
    var t = s.slice();
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) s[r + 4 * c] = t[r + 4 * ((c - r + 4) % 4)];
    }
  }
  function invSubBytes() {
    for (var i = 0; i < 16; i++) s[i] = inv[s[i]];
  }
  function invMixColumns() {
    for (var c = 0; c < 4; c++) {
      var a0 = s[4 * c], a1 = s[4 * c + 1], a2 = s[4 * c + 2], a3 = s[4 * c + 3];
      s[4 * c] = cryptGmul(a0, 14) ^ cryptGmul(a1, 11) ^ cryptGmul(a2, 13) ^ cryptGmul(a3, 9);
      s[4 * c + 1] = cryptGmul(a0, 9) ^ cryptGmul(a1, 14) ^ cryptGmul(a2, 11) ^ cryptGmul(a3, 13);
      s[4 * c + 2] = cryptGmul(a0, 13) ^ cryptGmul(a1, 9) ^ cryptGmul(a2, 14) ^ cryptGmul(a3, 11);
      s[4 * c + 3] = cryptGmul(a0, 11) ^ cryptGmul(a1, 13) ^ cryptGmul(a2, 9) ^ cryptGmul(a3, 14);
    }
  }
  addRoundKey(Nr);
  for (var round = Nr - 1; round > 0; round--) {
    invShiftRows(); invSubBytes(); addRoundKey(round); invMixColumns();
  }
  invShiftRows(); invSubBytes(); addRoundKey(0);
  return s;
}

/**
 * AES-CBC decrypt with PKCS#7 unpadding. keyBin/ivBin/ctBin are byte strings.
 * Throws on a bad pad so the caller can fall through to another candidate
 * rather than silently returning half-decrypted JSON.
 */
function cryptAesCbcDecrypt(keyBin, ivBin, ctBin) {
  var key = cryptBytesOf(keyBin);
  var iv = cryptBytesOf(ivBin);
  var ct = cryptBytesOf(ctBin);
  if (key.length !== 16 && key.length !== 24 && key.length !== 32) {
    throw new Error("AES key must be 16, 24 or 32 bytes (got " + key.length + ")");
  }
  if (iv.length !== 16) throw new Error("AES-CBC iv must be 16 bytes");
  if (!ct.length || ct.length % 16 !== 0) {
    throw new Error("AES-CBC ciphertext must be a positive multiple of 16");
  }
  var sched = abyssAesExpandKey(key);
  var w = sched.w, Nr = sched.Nr;
  var prev = iv;
  var out = [];
  for (var off = 0; off < ct.length; off += 16) {
    var block = ct.slice(off, off + 16);
    var plain = cryptDecryptBlock(block, w, Nr);
    for (var i = 0; i < 16; i++) out.push(plain[i] ^ prev[i]);
    prev = block;
  }
  var pad = out[out.length - 1];
  if (pad < 1 || pad > 16) throw new Error("bad PKCS#7 padding");
  for (var p = out.length - pad; p < out.length; p++) {
    if (out[p] !== pad) throw new Error("bad PKCS#7 padding");
  }
  return cryptStrOf(out.slice(0, out.length - pad));
}

/** Hex dump of a byte string; used by the tests and the extractor logs. */
function cryptHex(bin) {
  var out = "";
  for (var i = 0; i < bin.length; i++) {
    var b = bin.charCodeAt(i) & 0xff;
    out += "0123456789abcdef".charAt(b >> 4) + "0123456789abcdef".charAt(b & 15);
  }
  return out;
}

/** Hex digest helper for tests and logs (SHA-256). */
function cryptSha256Hex(bin) {
  return cryptHex(cryptSha256(bin));
}

// ---- inlined from src-shared/26-p256.js ----
// ---------------------------------------------------------------------------
// ECDH P-256 + HKDF-SHA256 + AES-GCM, for APIs that seal their JSON answers.
//
// Kuronime (December 2026) does this: POST /api/v1/episodes/<slug>/stream
// answers {v:1, k, n, c} — the server's ephemeral public key, the AES-GCM nonce
// and the ciphertext. The shared secret is ECDH on P-256, the AES key is HKDF
// with *our* public key as salt and "<namespace>-response-v1:<kind>" as info,
// and the additional authenticated data is "v1:<kind>" (kind = stream, mirror
// or blogger). The page's own player does the same in the browser with
// WebCrypto; QuickJS has no WebCrypto, so the arithmetic lives here.
//
// Only what that envelope needs is implemented: one key pair per session,
// uncompressed public keys, and decrypt-only GCM. SHA-256/HMAC are in
// 25-crypto.js. BigInt is part of the QuickJS build this app ships.
// ---------------------------------------------------------------------------

// Curve constants (FIPS 186-4 / SEC 2, secp256r1).
//
// Built lazily: this file is inlined into every source, and a BigInt() call at
// load time would make all fourteen fail on a runtime without BigInt. Only
// cryptOpenSealed() needs the curve, so nothing is constructed until then.
var P256_CURVE = null;

function p256Curve() {
  if (P256_CURVE) return P256_CURVE;
  if (typeof BigInt !== "function") {
    throw new Error("P-256 tidak didukung runtime ini (BigInt tidak tersedia)");
  }
  P256_CURVE = {
    p: BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff"),
    b: BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b"),
    gx: BigInt("0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"),
    gy: BigInt("0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"),
    n: BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"),
    zero: BigInt(0),
    one: BigInt(1),
    two: BigInt(2),
    three: BigInt(3),
    four: BigInt(4),
  };
  return P256_CURVE;
}

function p256Mod(value) {
  var c = p256Curve();
  var r = value % c.p;
  return r < c.zero ? r + c.p : r;
}

/** Modular inverse via Fermat (p is prime), square-and-multiply. */
function p256Inv(value) {
  var c = p256Curve();
  var base = p256Mod(value);
  var exp = c.p - c.two;
  var result = c.one;
  while (exp > c.zero) {
    if (exp & c.one) result = (result * base) % c.p;
    base = (base * base) % c.p;
    exp >>= c.one;
  }
  return result;
}

function p256HexToBig(hex) {
  return BigInt("0x" + (String(hex || "").replace(/^0+/, "") || "0"));
}

function p256BigToBytes(value, length) {
  var hex = value.toString(16);
  while (hex.length < length * 2) hex = "0" + hex;
  var out = "";
  for (var i = 0; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
  return out;
}

function p256BytesToBig(bytes) {
  var hex = "";
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes.charCodeAt(i) & 0xff;
    hex += (b < 16 ? "0" : "") + b.toString(16);
  }
  return p256HexToBig(hex);
}

// Jacobian points: [X, Y, Z] with x = X/Z^2, y = Y/Z^3. Infinity is Z = 0.
function p256Double(point) {
  var c = p256Curve();
  var x = point[0], y = point[1], z = point[2];
  if (z === c.zero || y === c.zero) return [c.zero, c.one, c.zero];
  var yy = (y * y) % c.p;
  var s = (c.four * x * yy) % c.p;
  var zz = (z * z) % c.p;
  // a = -3, so M = 3X^2 + aZ^4 = 3(X - Z^2)(X + Z^2).
  var m = (c.three * ((x - zz + c.p) % c.p) % c.p) * ((x + zz) % c.p) % c.p;
  var x3 = (m * m - c.two * s) % c.p;
  var yyyy = (yy * yy) % c.p;
  var y3 = (m * ((s - x3 + c.p) % c.p) - BigInt(8) * yyyy) % c.p;
  var z3 = (c.two * y * z) % c.p;
  return [p256Mod(x3), p256Mod(y3), p256Mod(z3)];
}

function p256Add(p1, p2) {
  var c = p256Curve();
  if (p1[2] === c.zero) return p2;
  if (p2[2] === c.zero) return p1;
  var z1z1 = (p1[2] * p1[2]) % c.p;
  var z2z2 = (p2[2] * p2[2]) % c.p;
  var u1 = (p1[0] * z2z2) % c.p;
  var u2 = (p2[0] * z1z1) % c.p;
  var s1 = (p1[1] * p2[2] % c.p) * z2z2 % c.p;
  var s2 = (p2[1] * p1[2] % c.p) * z1z1 % c.p;
  if (u1 === u2) {
    if (s1 !== s2) return [c.zero, c.one, c.zero];
    return p256Double(p1);
  }
  var h = p256Mod(u2 - u1);
  var r = p256Mod(s2 - s1);
  var hh = (h * h) % c.p;
  var hhh = (hh * h) % c.p;
  var v = (u1 * hh) % c.p;
  var x3 = p256Mod(r * r - hhh - c.two * v);
  var y3 = p256Mod(r * (v - x3) - s1 * hhh);
  var z3 = (h * p1[2] % c.p) * p2[2] % c.p;
  return [x3, y3, z3];
}

/** Affine coordinates of a Jacobian point, or null for infinity. */
function p256Affine(point) {
  var c = p256Curve();
  if (point[2] === c.zero) return null;
  var zInv = p256Inv(point[2]);
  var zInv2 = (zInv * zInv) % c.p;
  return [
    (point[0] * zInv2) % c.p,
    (point[1] * zInv2 % c.p) * zInv % c.p,
  ];
}

/** k * G for a scalar k; null when the result is the point at infinity. */
function p256Multiply(k) {
  var c = p256Curve();
  var result = [c.zero, c.one, c.zero];
  var addend = [c.gx, c.gy, c.one];
  var scalar = k;
  while (scalar > c.zero) {
    if (scalar & c.one) result = p256Add(result, addend);
    addend = p256Double(addend);
    scalar >>= c.one;
  }
  return p256Affine(result);
}

/**
 * An ephemeral private scalar.
 *
 * QuickJS has no CSPRNG, and this key only wraps one request's answer, so the
 * scalar is derived from Math.random mixed with the clock and a per-call
 * counter, then hashed. It is not a long-term secret; a repeated scalar would
 * at worst weaken that single exchange.
 */
var P256_RANDOM_COUNTER = 0;
function p256RandomScalar() {
  P256_RANDOM_COUNTER++;
  var seed = "p256|" + new Date().getTime() + "|" + P256_RANDOM_COUNTER;
  for (var i = 0; i < 8; i++) seed += "|" + Math.floor(Math.random() * 4294967296);
  var c = p256Curve();
  var digest = cryptSha256(cryptSha256(seed) + "p256-scalar");
  var scalar = p256BytesToBig(digest) % (c.n - c.one);
  return scalar + c.one;
}

/** Uncompressed public key bytes: 0x04 || X || Y (65 bytes). */
function p256PublicBytes(x, y) {
  return "\x04" + p256BigToBytes(x, 32) + p256BigToBytes(y, 32);
}

/**
 * Read an uncompressed public key. Returns {x, y} or null: compressed points
 * (0x02/0x03) are not produced by this API and are deliberately unsupported.
 */
function p256ParsePublic(bytes) {
  if (!bytes || bytes.length !== 65 || (bytes.charCodeAt(0) & 0xff) !== 0x04) return null;
  var c = p256Curve();
  var x = p256BytesToBig(bytes.slice(1, 33));
  var y = p256BytesToBig(bytes.slice(33, 65));
  if (x >= c.p || y >= c.p) return null;
  // y^2 = x^3 - 3x + b
  var lhs = (y * y) % c.p;
  var rhs = p256Mod(x * x % c.p * x - c.three * x + c.b);
  return lhs === rhs ? { x: x, y: y } : null;
}

/** Shared secret: the x-coordinate of d * peerPublic, as 32 bytes. */
function p256SharedSecret(privateScalar, peerBytes) {
  var peer = p256ParsePublic(peerBytes);
  if (!peer) throw new Error("P-256: kunci publik server tidak valid");
  var c = p256Curve();
  var point = [peer.x, peer.y, c.one];
  var result = [c.zero, c.one, c.zero];
  var scalar = privateScalar;
  while (scalar > c.zero) {
    if (scalar & c.one) result = p256Add(result, point);
    point = p256Double(point);
    scalar >>= c.one;
  }
  var affine = p256Affine(result);
  if (!affine) throw new Error("P-256: hasil ECDH tak hingga");
  return p256BigToBytes(affine[0], 32);
}

// --------------------------------------------------------------- HKDF-SHA256

/** HKDF per RFC 5869. All arguments are byte strings; returns `length` bytes. */
function cryptHkdfSha256(ikm, salt, info, length) {
  var prk = cryptHmacSha256(salt || "", ikm);
  var out = "";
  var previous = "";
  var counter = 1;
  while (out.length < length) {
    previous = cryptHmacSha256(prk, previous + info + String.fromCharCode(counter));
    out += previous;
    counter++;
    if (counter > 255) throw new Error("HKDF: panjang keluaran terlalu besar");
  }
  return out.slice(0, length);
}

// ------------------------------------------------------------------ AES-GCM

/**
 * Multiplication in GF(2^128), the field GCM's GHASH works in.
 *
 * The reduction constant is also built on demand: it is a BigInt literal value,
 * and this file ships inside every source.
 */
function gcmMultiply(x, y) {
  var c = p256Curve();
  var reduction = BigInt("0xe1000000000000000000000000000000");
  var z = c.zero;
  var v = y;
  var bit = BigInt(1) << BigInt(127);
  for (var i = 0; i < 128; i++) {
    if ((x & bit) !== c.zero) z ^= v;
    var low = v & c.one;
    v >>= c.one;
    if (low !== c.zero) v ^= reduction;
    bit >>= c.one;
  }
  return z;
}

function gcmHash(h, blocks) {
  var c = p256Curve();
  var y = c.zero;
  for (var i = 0; i < blocks.length; i += 16) {
    var block = c.zero;
    for (var j = 0; j < 16; j++) {
      block = (block << BigInt(8)) | BigInt(blocks.charCodeAt(i + j) & 0xff);
    }
    y = gcmMultiply(y ^ block, h);
  }
  return y;
}

function gcmPad16(bytes) {
  var rest = bytes.length % 16;
  return rest === 0 ? bytes : bytes + new Array(17 - rest).join("\0");
}

/** The final GHASH block: bit lengths of AAD and ciphertext, each 64-bit BE. */
function gcmLengthBlock(aadLength, ctLength) {
  var out = "";
  var aadBits = aadLength * 8;
  var ctBits = ctLength * 8;
  var ctHigh = Math.floor(ctBits / 4294967296);
  var ctLow = ctBits >>> 0;
  // High half of the 64-bit AAD length is always zero for these payloads.
  out += String.fromCharCode(0, 0, 0, 0);
  out += String.fromCharCode((aadBits >>> 24) & 0xff, (aadBits >>> 16) & 0xff,
    (aadBits >>> 8) & 0xff, aadBits & 0xff);
  out += String.fromCharCode((ctHigh >>> 24) & 0xff, (ctHigh >>> 16) & 0xff,
    (ctHigh >>> 8) & 0xff, ctHigh & 0xff);
  out += String.fromCharCode((ctLow >>> 24) & 0xff, (ctLow >>> 16) & 0xff,
    (ctLow >>> 8) & 0xff, ctLow & 0xff);
  return out;
}

/** AES-key-schedule + single-block encrypt, reusing the abyss AES core. */
function gcmEncryptBlock(keyBytes, block) {
  var schedule = abyssAesExpandKey(keyBytes);
  return cryptStrOf(abyssAesEncryptBlock(cryptBytesOf(block), schedule.w, schedule.Nr));
}

/**
 * Decrypt AES-GCM and verify the tag.
 *
 * @param {string} keyBin  key bytes
 * @param {string} ivBin   12-byte nonce
 * @param {string} ctBin   ciphertext WITHOUT the tag
 * @param {string} tagBin  16-byte tag
 * @param {string} aadBin  additional authenticated data ("" when none)
 * @returns {string} plaintext
 * @throws when the tag does not match, so a wrong key is never read as JSON
 */
function cryptAesGcmDecrypt(keyBin, ivBin, ctBin, tagBin, aadBin) {
  var key = cryptBytesOf(keyBin);
  if (key.length !== 16 && key.length !== 24 && key.length !== 32) {
    throw new Error("AES-GCM key must be 16, 24 or 32 bytes (got " + key.length + ")");
  }
  if (ivBin.length !== 12) throw new Error("AES-GCM nonce must be 12 bytes");
  if (tagBin.length !== 16) throw new Error("AES-GCM tag must be 16 bytes");
  var aad = aadBin || "";

  var h = p256BytesToBig(gcmEncryptBlock(key, new Array(17).join("\0")));
  var ghash = gcmHash(
    h,
    gcmPad16(aad) + gcmPad16(ctBin) + gcmLengthBlock(aad.length, ctBin.length),
  );

  var j0 = ivBin + "\0\0\0\x01";
  var tagMask = p256BytesToBig(gcmEncryptBlock(key, j0));
  var expected = tagMask ^ ghash;
  var actual = p256BytesToBig(tagBin);
  if (expected !== actual) throw new Error("AES-GCM: tag tidak cocok");

  // CTR from J0 + 1.
  var counter = ivBin + "\0\0\0\x02";
  var out = "";
  var offset = 0;
  while (offset < ctBin.length) {
    var stream = gcmEncryptBlock(key, counter);
    var take = Math.min(16, ctBin.length - offset);
    for (var i = 0; i < take; i++) {
      out += String.fromCharCode((ctBin.charCodeAt(offset + i) & 0xff) ^ (stream.charCodeAt(i) & 0xff));
    }
    offset += 16;
    // 32-bit big-endian increment of the last four bytes.
    var lo = ((counter.charCodeAt(12) << 24) | (counter.charCodeAt(13) << 16) |
      (counter.charCodeAt(14) << 8) | counter.charCodeAt(15)) >>> 0;
    lo = (lo + 1) >>> 0;
    counter = counter.slice(0, 12) + String.fromCharCode(
      (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff,
    );
  }
  return out;
}

// ------------------------------------------------------------- sealed answer

/**
 * Open a {v:1, k, n, c} answer.
 *
 * `c` carries ciphertext||tag because the server encrypts with WebCrypto,
 * which appends the 16-byte tag. A separate `t` is accepted too, so a page
 * that ever ships the tag its own way still opens.
 *
 * @param {object} sealed  parsed response
 * @param {string} publicKeyB64Url  our uncompressed public key (base64url)
 * @param {BigInt} privateScalar    our private scalar
 * @param {string} namespace        document.documentElement.dataset.keyNamespace
 * @param {string} kind             "stream" | "mirror" | "blogger"
 * @returns {object} the decrypted JSON
 */
function cryptOpenSealed(sealed, publicKeyB64Url, privateScalar, namespace, kind) {
  if (!sealed || sealed.v !== 1) throw new Error("jawaban tidak tersegel");
  var serverKey = b64Decode(sealed.k);
  var shared = p256SharedSecret(privateScalar, serverKey);
  var aesKey = cryptHkdfSha256(
    shared,
    b64Decode(publicKeyB64Url),
    utf8Encode(namespace + "-response-v1:" + kind),
    32,
  );
  var body = b64Decode(sealed.c);
  var tag = sealed.t ? b64Decode(sealed.t) : body.slice(body.length - 16);
  var cipher = sealed.t ? body : body.slice(0, body.length - 16);
  var plain = cryptAesGcmDecrypt(
    aesKey,
    b64Decode(sealed.n),
    cipher,
    tag,
    utf8Encode("v1:" + kind),
  );
  return JSON.parse(utf8Decode(plain));
}

/** UTF-8 encode a string into a byte string (00-util has the decoder only). */
function utf8Encode(value) {
  var text = String(value);
  var out = "";
  for (var i = 0; i < text.length; i++) {
    var code = text.charCodeAt(i);
    if (code < 0x80) {
      out += String.fromCharCode(code);
    } else if (code < 0x800) {
      out += String.fromCharCode(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      var next = text.charCodeAt(++i);
      var cp = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
      out += String.fromCharCode(
        0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f),
      );
    } else {
      out += String.fromCharCode(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return out;
}

// ---- inlined from src-shared/30-abyss.js ----
// ---------------------------------------------------------------------------
// Abyssplayer (player.abyssplayer.com) extractor.
//
// The player page embeds a base64 `datas` payload (`window.SoTrym(JSON.parse
// (atob(datas)))`). `datas` is a JSON object:
//
//   { slug, md5_id, user_id, media }
//
// where `media` is AES-256-CTR ciphertext. The player decrypts it to get the
// per-quality source list, then builds a signed CDN URL for each:
//
//   domain  = domains.find(d => d.includes(source.sub))
//   req     = "/mp4/" + md5_id + "/" + res_id + "/" + size + "?v=" + slug
//   token   = btoa(btoa(AES256-CTR(req)).replace(/=/g,"")).replace(/=/g,"")
//   url     = "https://" + domain + "/sora/" + size + "/" + token
//
// Key derivation (shared by the media decrypt and the token):
//   the player passes a value to its embedded md5 and feeds the 32-hex result
//   to AES as an ASCII key. Two quirks make the key different from a plain
//   md5(string):
//     * the md5 input for the media pass is the string `user_id:slug:md5_id`,
//       but the input for the token is the number `size`; the embedded md5
//       coerces a non-string argument with toString() and then treats each
//       decimal digit as a single byte 0-9 (so md5(123196367) hashes the nine
//       bytes [1,2,3,1,9,6,3,6,7], not the ASCII "123196367").
//     * the AES key is the full 32-hex string as ASCII (32 bytes) with the
//       first 16 hex chars (as ASCII) as the CTR counter, i.e. AES-256.
//
// The /sora/ CDN only answers when the request carries a Referer of the player
// page (a bare UA gives HTTP 403), so each video carries that header.
//
// QuickJS has no WebCrypto/atob/TextDecoder, so the crypto below is plain JS
// (validated in research/tools/abyss_crypto_proto.js against Node crypto +
// WebCrypto and against the live CDN).
// ---------------------------------------------------------------------------

// --------------------------------------------------------------- MD5
// RFC 1321 over a byte string (chars 0-255); returns 32 lowercase hex chars.

var ABYSS_MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
var ABYSS_MD5_K = (function () {
  var k = [];
  for (var i = 0; i < 64; i++) k.push(Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296));
  return k;
})();

function abyssMd5(bin) {
  var bytes = [];
  for (var i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i) & 0xff);
  var len = bytes.length;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  var bitLen = len * 8;
  for (var b = 0; b < 8; b++) bytes.push((bitLen / Math.pow(256, b)) & 0xff);
  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (var off = 0; off < bytes.length; off += 64) {
    var M = [];
    for (var t = 0; t < 16; t++)
      M[t] = bytes[off + 4 * t] | (bytes[off + 4 * t + 1] << 8) | (bytes[off + 4 * t + 2] << 16) | (bytes[off + 4 * t + 3] << 24);
    var A = a0, B = b0, C = c0, D = d0;
    for (var j = 0; j < 64; j++) {
      var F, g;
      if (j < 16) { F = (B & C) | (~B & D); g = j; }
      else if (j < 32) { F = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
      else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
      else { F = C ^ (B | (~D)); g = (7 * j) % 16; }
      F = (F + A + ABYSS_MD5_K[j] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + (((F << ABYSS_MD5_S[j]) | (F >>> (32 - ABYSS_MD5_S[j]))))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  function h(w) {
    var s = "";
    for (var k = 0; k < 4; k++) { var bb = (w >>> (8 * k)) & 0xff; s += (bb < 16 ? "0" : "") + bb.toString(16); }
    return s;
  }
  return h(a0) + h(b0) + h(c0) + h(d0);
}

// MD5 of a number the way the embedded md5 does: each decimal digit becomes one
// byte 0-9 (NOT the ASCII digits). Used for the per-source token key.
function abyssMd5Number(n) {
  var s = String(n);
  var bin = "";
  for (var i = 0; i < s.length; i++) bin += String.fromCharCode(s.charCodeAt(i) - 48);
  return abyssMd5(bin);
}

// --------------------------------------------------------- AES (256-bit CTR)

var ABYSS_SBOX = null;
function abyssSbox() {
  if (ABYSS_SBOX) return ABYSS_SBOX;
  function rotr8(x, c) { return ((x >>> c) | (x << (8 - c))) & 0xff; }
  function gmul(a, b) {
    var p = 0;
    for (var i = 0; i < 8; i++) { if (b & 1) p ^= a; var hi = a & 0x80; a = (a << 1) & 0xff; if (hi) a ^= 0x1b; b >>= 1; }
    return p;
  }
  var sb = new Array(256);
  sb[0] = 0x63;
  for (var a = 1; a < 256; a++) {
    var inv = 1;
    for (var e = 0; e < 254; e++) inv = gmul(inv, a);
    sb[a] = (inv ^ rotr8(inv, 4) ^ rotr8(inv, 5) ^ rotr8(inv, 6) ^ rotr8(inv, 7) ^ 0x63) & 0xff;
  }
  ABYSS_SBOX = sb;
  return sb;
}
var ABYSS_RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];
function abyssXtime(a) { return ((a << 1) ^ ((a & 0x80) ? 0x1b : 0)) & 0xff; }

// Key schedule for AES-128 (16-byte key) or AES-256 (32-byte key).
function abyssAesExpandKey(key) {
  var Nk = key.length / 4, Nr = Nk + 6;
  var w = new Array(4 * Nr + 4);
  for (var i = 0; i < Nk; i++) w[i] = [key[4 * i], key[4 * i + 1], key[4 * i + 2], key[4 * i + 3]];
  for (var n = Nk; n < 4 * Nr + 4; n++) {
    var tmp = w[n - 1].slice();
    if (n % Nk === 0) {
      tmp = [tmp[1], tmp[2], tmp[3], tmp[0]];
      for (var j = 0; j < 4; j++) tmp[j] = abyssSbox()[tmp[j]];
      tmp[0] ^= ABYSS_RCON[n / Nk - 1];
    } else if (Nk > 6 && n % Nk === 4) {
      for (var j2 = 0; j2 < 4; j2++) tmp[j2] = abyssSbox()[tmp[j2]];
    }
    var m = n - Nk;
    w[n] = [w[m][0] ^ tmp[0], w[m][1] ^ tmp[1], w[m][2] ^ tmp[2], w[m][3] ^ tmp[3]];
  }
  return { w: w, Nr: Nr };
}

function abyssAesEncryptBlock(block16, w, Nr) {
  var s = block16.slice();
  function addRoundKey(round) {
    for (var c = 0; c < 4; c++) {
      var wk = w[4 * round + c];
      s[4 * c] ^= wk[0]; s[4 * c + 1] ^= wk[1]; s[4 * c + 2] ^= wk[2]; s[4 * c + 3] ^= wk[3];
    }
  }
  function subBytes() { for (var i = 0; i < 16; i++) s[i] = abyssSbox()[s[i]]; }
  function shiftRows() {
    var t = s.slice();
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) s[r + 4 * c] = t[r + 4 * ((c + r) % 4)];
  }
  function mixColumns() {
    for (var c = 0; c < 4; c++) {
      var a0 = s[4 * c], a1 = s[4 * c + 1], a2 = s[4 * c + 2], a3 = s[4 * c + 3];
      var x0 = abyssXtime(a0), x1 = abyssXtime(a1), x2 = abyssXtime(a2), x3 = abyssXtime(a3);
      s[4 * c] = x0 ^ (x1 ^ a1) ^ a2 ^ a3;
      s[4 * c + 1] = a0 ^ x1 ^ (x2 ^ a2) ^ a3;
      s[4 * c + 2] = a0 ^ a1 ^ x2 ^ (x3 ^ a3);
      s[4 * c + 3] = (x0 ^ a0) ^ a1 ^ a2 ^ x3;
    }
  }
  addRoundKey(0);
  for (var round = 1; round < Nr; round++) { subBytes(); shiftRows(); mixColumns(); addRoundKey(round); }
  subBytes(); shiftRows(); addRoundKey(Nr);
  return s;
}

function abyssBytesOf(bin) {
  var o = [];
  for (var i = 0; i < bin.length; i++) o.push(bin.charCodeAt(i) & 0xff);
  return o;
}
function abyssIncCounter(c) {
  var i = 15;
  while (i >= 0) { if (c[i] === 0xff) { c[i] = 0; i--; } else { c[i]++; break; } }
}

/**
 * AES-CTR (128- or 256-bit, chosen by key length) over byte strings. Symmetric:
 * the same call encrypts and decrypts. keyBin/counterBin are byte strings whose
 * char codes are the key/counter bytes.
 */
function abyssAesCtr(keyBin, counterBin, dataBin) {
  var sched = abyssAesExpandKey(abyssBytesOf(keyBin));
  var w = sched.w, Nr = sched.Nr;
  var counter = abyssBytesOf(counterBin).slice(0, 16);
  var out = "";
  var i = 0;
  while (i < dataBin.length) {
    var ks = abyssAesEncryptBlock(counter.slice(), w, Nr);
    var n = Math.min(16, dataBin.length - i);
    for (var j = 0; j < n; j++) out += String.fromCharCode((dataBin.charCodeAt(i + j) & 0xff) ^ ks[j]);
    i += 16;
    abyssIncCounter(counter);
  }
  return out;
}

// --------------------------------------------------------------- extractor

/**
 * Resolve a player.abyssplayer.com page into its /sora/ mp4 stream URLs.
 * Returns [] when it cannot, so the host falls through like any other.
 */
async function extractAbyss(provider, url, referer, siteQuality) {
  var html;
  try {
    html = await provider.fetch(url, provider.headersFor(url));
  } catch (e) {
    console.log("abyssplayer: halaman player gagal: " + e);
    return [];
  }
  var m = /datas\s*=\s*"([A-Za-z0-9+/=]{40,})"/.exec(String(html || ""));
  if (!m) {
    console.log("abyssplayer: payload datas tidak ditemukan");
    return [];
  }
  var datas;
  try {
    datas = JSON.parse(b64Decode(m[1]));
  } catch (e) {
    console.log("abyssplayer: datas rusak: " + e);
    return [];
  }
  var userId = safeString(datas.user_id);
  var slug = safeString(datas.slug);
  var md5Id = safeString(datas.md5_id);
  // Raw bytes, never trimmed: safeString() trims, and a ciphertext that starts
  // or ends in 0x09-0x0d, 0x20 or 0xa0 lost that byte, so the decrypted JSON
  // came out one byte short ("Expected ',' or '}' at position 854" on Oploverz
  // FX Fighter Kurumi-chan ep 7, 20 Nov 2026), roughly one episode in twenty.
  var mediaCipher = datas.media === undefined || datas.media === null ? "" : String(datas.media);
  if (!slug || !md5Id || !mediaCipher) {
    console.log("abyssplayer: field datas tidak lengkap");
    return [];
  }

  // Decrypt `media` (key = md5 of the string `user_id:slug:md5_id`).
  var mediaHex = abyssMd5(userId + ":" + slug + ":" + md5Id);
  var mediaJson;
  try {
    mediaJson = JSON.parse(utf8Decode(abyssAesCtr(mediaHex, mediaHex.substring(0, 16), mediaCipher)));
  } catch (e) {
    console.log("abyssplayer: decrypt media gagal: " + e);
    return [];
  }
  var mp4 = mediaJson && mediaJson.mp4 || {};
  var sources = mp4.sources || [];
  var domains = mp4.domains || [];

  var videos = [];
  for (var i = 0; i < sources.length; i++) {
    var src = sources[i];
    if (!src || !src.status || src.codec === "av1") continue;
    var sub = safeString(src.sub);
    if (!sub) continue;
    var domain = "";
    for (var d = 0; d < domains.length; d++) {
      if (safeString(domains[d]).indexOf(sub) !== -1) { domain = safeString(domains[d]); break; }
    }
    if (!domain) continue;
    var req = "/mp4/" + md5Id + "/" + src.res_id + "/" + src.size + "?v=" + slug;
    var sizeHex = abyssMd5Number(src.size);
    var token = b64Encode(abyssAesCtr(sizeHex, sizeHex.substring(0, 16), req)).replace(/=/g, "");
    token = b64Encode(token).replace(/=/g, "");
    videos.push({
      url: "https://" + domain + "/sora/" + src.size + "/" + token,
      quality: safeString(src.label) || resolutionOf(siteQuality) || "Abyss",
      headers: provider.headersFor(url),
    });
  }
  return videos;
}

// ---- inlined from src-shared/40-gdplayer.js ----
// ---------------------------------------------------------------------------
// gdplayer.to / gdriveplayer.* embed extractor.
//
// These players never put a video URL in the page. The embed carries an
// aaencoded config script whose decoded body is
//
//   window.apx    = "<base64 of the api endpoint>-config"
//   window.__ts   = "<epoch seconds>"
//   window.__nc   = "<nonce>"
//   window.__sg   = "<signature>"
//   window.kaken  = "<sealed request token>"
//
// POSTing `kaken` to the endpoint named by `apx` (with X-Ts / X-Nc / X-Sg)
// returns a sealed payload:
//
//   base64( salt[16] || AES-256-CBC(PBKDF2-SHA256(seed + ts + nc, salt, 10000)) )
//
// and the plaintext is the player's own config JSON: `query.host`, `query.id`,
// `sources[]`, `title`. For the mp4upload-backed episodes the real CDN URL is
// one more hop away — `query.id` opens `www.mp4upload.com/embed-<id>.html`,
// which carries the direct `.mp4` in its player setup. That URL answers range
// requests, so seeking works; the `sources[0].file` gateway
// (`gdplayer.to/stream-vid/...`) does not, so it is kept only as a fallback.
//
// Everything here is read from public embed pages. Nothing logs in.
// ---------------------------------------------------------------------------

// --------------------------------------------------------- aaencode decode
// The blast is a kaomoji-encoded *expression* that builds one string of octal
// escapes; QuickJS cannot evaluate it, so the escapes are read out of the
// source text instead of running anything.

var AA_BACKSLASH = "(ﾟДﾟ)[ﾟεﾟ]";
var AA_QUOTE = "(ﾟДﾟ)[ﾟoﾟ]";

// Atom values after the blob's own preamble: o=3, c=0, ﾟΘﾟ=1, ﾟｰﾟ=4.
var AA_ATOMS = [
  ["(o^_^o)", 3],
  ["(c^_^o)", 0],
  ["(ﾟΘﾟ)", 1],
  ["(ﾟｰﾟ)", 4],
];

/** Numeric value of one aaencode term (a digit, possibly a sum/difference). */
function aaTermValue(term) {
  var s = term.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, "");
  for (var a = 0; a < AA_ATOMS.length; a++) {
    s = s.split(AA_ATOMS[a][0]).join(String(AA_ATOMS[a][1]));
  }
  if (!s) return -1;
  // Anything that is not plain arithmetic means the atom table drifted (the
  // site changed its encoder). Bail instead of emitting garbage.
  if (/[^0-9+\-()]/.test(s)) return -1;
  var i = 0;
  function expr() {
    var v = unary();
    while (i < s.length && (s.charAt(i) === "+" || s.charAt(i) === "-")) {
      var op = s.charAt(i++);
      var r = unary();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  function unary() {
    if (s.charAt(i) === "-") { i++; return -unary(); }
    if (s.charAt(i) === "+") { i++; return unary(); }
    if (s.charAt(i) === "(") {
      i++;
      var v = expr();
      if (s.charAt(i) === ")") i++;
      return v;
    }
    var start = i;
    while (i < s.length && s.charAt(i) >= "0" && s.charAt(i) <= "9") i++;
    return start === i ? 0 : parseInt(s.slice(start, i), 10);
  }
  var value = expr();
  return i === s.length ? value : -1;
}

/**
 * Split an escape group on top-level '+' only: `+1+4+(4+1)` is three octal
 * digits (145), while the parenthesised `(4+1)` is a single digit (5).
 */
function aaSplitTerms(group) {
  var terms = [];
  var depth = 0;
  var current = "";
  for (var i = 0; i < group.length; i++) {
    var ch = group.charAt(i);
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (ch === "+" && depth === 0) {
      if (current.replace(/\s+/g, "")) terms.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.replace(/\s+/g, "")) terms.push(current.trim());
  return terms;
}

/** Octal escape group -> character. Digits are concatenated, not summed. */
function aaGroupChar(group) {
  var terms = aaSplitTerms(group);
  var digits = "";
  for (var i = 0; i < terms.length; i++) {
    var v = aaTermValue(terms[i]);
    if (v < 0) return null;
    digits += String(v);
  }
  if (!digits || !/^[0-7]+$/.test(digits)) return null;
  var code = parseInt(digits, 8);
  return code >= 0 && code <= 0x10ffff ? String.fromCharCode(code) : null;
}

/** Unescape a JavaScript string body: \" \\ \n \xNN \uNNNN \ooo. */
function aaUnescapeJs(body) {
  var out = "";
  for (var i = 0; i < body.length; i++) {
    var ch = body.charAt(i);
    if (ch !== "\\") { out += ch; continue; }
    var n = body.charAt(++i);
    if (n === "n") out += "\n";
    else if (n === "r") out += "\r";
    else if (n === "t") out += "\t";
    else if (n === "b") out += "\b";
    else if (n === "f") out += "\f";
    else if (n === "v") out += "\v";
    else if (n === "0" && !/[0-7]/.test(body.charAt(i + 1))) out += "\0";
    else if (n === "x") { out += String.fromCharCode(parseInt(body.substr(i + 1, 2), 16)); i += 2; }
    else if (n === "u") { out += String.fromCharCode(parseInt(body.substr(i + 1, 4), 16)); i += 4; }
    else if (n >= "0" && n <= "7") {
      var oct = n;
      while (oct.length < 3 && body.charAt(i + 1) >= "0" && body.charAt(i + 1) <= "7") {
        oct += body.charAt(++i);
      }
      out += String.fromCharCode(parseInt(oct, 8));
    } else out += n;
  }
  return out;
}

/** The escaped literal an aaencode blob carries, or null if it is not one. */
function aaDecodeString(blob) {
  var src = String(blob || "");
  // The first BACKSLASH+ in the blob is the preamble's own `='\\'` assignment,
  // so the payload really starts at the first BACKSLASH+ that FOLLOWS a quote.
  var groupAt = -1;
  var quoteAt = -1;
  var scan = 0;
  for (;;) {
    var bs = src.indexOf(AA_BACKSLASH + "+", scan);
    if (bs < 0) break;
    var q = src.lastIndexOf(AA_QUOTE, bs);
    if (q >= 0) { groupAt = bs; quoteAt = q; break; }
    scan = bs + 1;
  }
  if (groupAt < 0) return null;
  var end = src.lastIndexOf(AA_QUOTE);
  if (end <= quoteAt) return null;
  var groups = src.slice(groupAt, end).split(AA_BACKSLASH);
  var out = "";
  for (var i = 0; i < groups.length; i++) {
    // The leading "+" is the concatenation glue, not part of the escapes.
    var group = groups[i].replace(/^(\s*\+\s*)+/, "");
    if (!group.replace(/\s+/g, "")) continue;
    var c = aaGroupChar(group);
    if (c === null) return null;
    out += c;
  }
  return out;
}

/**
 * Dean Edwards packer unpacked in plain JS
 * (`eval(function(p,a,c,k,e,d){...}('body',base,count,'w|o|r|d'.split('|')))`).
 * The app's own `unpackJs` bridge does the same, but a shared extractor must
 * not depend on that bridge existing, so the loop is written out.
 */
function aaUnpackJs(packed) {
  var src = String(packed || "").trim();
  var m = /^(?:eval\s*\(\s*)?function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k\s*,\s*e\s*,\s*d\s*\)[\s\S]*?\}\s*\(\s*'([\s\S]*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'([\s\S]*)'\s*\.\s*split\s*\(\s*'\|'\s*\)\s*\)\s*\)?\s*$/.exec(src);
  if (!m) return "";
  var body = m[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
  var base = parseInt(m[2], 10);
  var count = parseInt(m[3], 10);
  var words = m[4].split("|");
  if (!base || !isFinite(count)) return "";
  var out = body;
  for (var i = count - 1; i >= 0; i--) {
    if (!words[i]) continue;
    var key = aaBaseKey(i, base);
    if (!key) continue;
    out = aaReplaceWord(out, key, words[i]);
  }
  return out;
}

/**
 * Replace `token` with `word` only at identifier boundaries. A plain split/join
 * would rewrite the inside of longer identifiers ("window" contains "w") and
 * shred the script, which is what the packer's `\b` guards against.
 */
function aaReplaceWord(text, token, word) {
  var out = "";
  var from = 0;
  var at = text.indexOf(token, from);
  while (at >= 0) {
    var before = at > 0 ? text.charAt(at - 1) : "";
    var after = text.charAt(at + token.length);
    var leftFree = !before || !/[A-Za-z0-9_$]/.test(before);
    var rightFree = !after || !/[A-Za-z0-9_$]/.test(after);
    if (leftFree && rightFree) {
      out += text.slice(from, at) + word;
      from = at + token.length;
      at = text.indexOf(token, from);
    } else {
      at = text.indexOf(token, at + 1);
    }
  }
  return out + text.slice(from);
}

/**
 * Packer word index -> its token. The original is
 * `e(c) = (c < a ? "" : e(c / a | 0)) + (c % a > 35 ? chr(c % a + 29) : (c % a).toString(36))`
 * so the tokens run through base-`a`, which is not necessarily <= 36.
 */
function aaBaseKey(n, base) {
  if (n < 0 || !isFinite(n)) return "";
  var head = n < base ? "" : aaBaseKey(Math.floor(n / base), base);
  var r = n % base;
  return head + (r > 35 ? String.fromCharCode(r + 29) : r.toString(36));
}

/** Full aaencode blob -> the config script it carries. */
function aaDecodeConfig(blob) {
  var literal = aaDecodeString(blob);
  if (literal === null) return "";
  // The literal is `return"<js>"` — the source of a Function body.
  var m = /^return\s*"([\s\S]*)"\s*$/.exec(literal);
  var inner = m ? aaUnescapeJs(m[1]) : literal;
  // ...and <js> is usually `eval("<real config>")`.
  var e = /^\s*eval\s*\(\s*"([\s\S]*)"\s*\)\s*;?\s*$/.exec(inner);
  var script = e ? aaUnescapeJs(e[1]) : inner;
  if (script.indexOf("function(p,a,c,k,e,d)") !== -1) {
    var unpacked = aaUnpackJs(script);
    if (unpacked) return unpacked;
  }
  return script;
}

/** Reads `window.<name>="..."` out of a decoded config script. */
function aaConfigValue(config, name) {
  var m = new RegExp(
    "(?:^|[^A-Za-z0-9_$])" + name + "\\s*=\\s*\"([^\"]*)\"",
  ).exec(String(config || ""));
  return m ? m[1] : "";
}

// ------------------------------------------------------------- decryption

// Seed the player ships in its own bundle.
var GD_SEED = "V8xK2mP9qR4wT6yA3bN7cJ5dF1gH0eL";

/**
 * Unseal one api payload: base64 -> (salt[16] || ciphertext), key material from
 * PBKDF2-SHA256(seed + ts + nc, salt, 10000, 48); head 32 bytes are the key,
 * tail 16 the CBC iv. Plain JSON is passed through untouched so a future
 * unencrypted endpoint keeps working.
 */
function gdUnseal(payload, ts, nc) {
  var text = String(payload || "").trim();
  if (!text) return "";
  if (text.charAt(0) === "{") return text;
  var raw = b64Decode(text);
  if (raw.length < 32) return "";
  var salt = raw.slice(0, 16);
  var ct = raw.slice(16);
  var material = cryptPbkdf2Sha256(GD_SEED + ts + nc, salt, 10000, 48);
  return cryptAesCbcDecrypt(material.slice(0, 32), material.slice(32, 48), ct);
}

/** The config script inside an embed page, or "" when the page has none. */
function gdConfigOf(html) {
  var re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  var m;
  while ((m = re.exec(html))) {
    if (m[1].indexOf("(ﾟДﾟ)") !== -1) {
      var config = aaDecodeConfig(m[1]);
      if (config) return config;
    }
  }
  return "";
}

/** Direct `.mp4` from an mp4upload embed page, or "". */
function gdMp4UploadUrl(provider, id, referer) {
  var page = "https://www.mp4upload.com/embed-" + id + ".html";
  return provider
    .fetch(page, provider.headersFor("https://www.mp4upload.com/"))
    .then(function (html) {
      return mp4UploadFileUrl(html);
    })
    .catch(function (e) {
      console.log("gdplayer: mp4upload embed failed: " + e);
      return "";
    });
}

/**
 * Resolve one gdplayer/gdriveplayer embed into playable sources. Returns [] when
 * the page shape changed, so the host falls through like any other.
 */
async function extractGdplayer(provider, url, referer) {
  var html;
  try {
    html = await provider.fetch(url, provider.headersFor(referer || url));
  } catch (e) {
    console.log("gdplayer: embed fetch failed: " + e);
    return [];
  }

  var config = gdConfigOf(html);
  if (!config) {
    console.log("gdplayer: no aaencode config in " + url);
    return [];
  }

  var apx = aaConfigValue(config, "apx");
  var ts = aaConfigValue(config, "__ts");
  var nc = aaConfigValue(config, "__nc");
  var sg = aaConfigValue(config, "__sg");
  var kaken = aaConfigValue(config, "kaken");
  if (!apx || !ts || !nc || !sg || !kaken) {
    console.log("gdplayer: incomplete config (apx=" + !!apx + " ts=" + !!ts +
      " nc=" + !!nc + " sg=" + !!sg + " kaken=" + !!kaken + ")");
    return [];
  }

  // "https://gdplayer.to/api-config/" -> "https://gdplayer.to/api/"
  var endpoint = b64Decode(apx).replace(/-config/g, "").replace(/\/+$/, "/");
  if (!/^https?:\/\//i.test(endpoint)) {
    console.log("gdplayer: bad endpoint " + endpoint);
    return [];
  }

  var res;
  try {
    res = await provider.post(endpoint, kaken, {
      "User-Agent": provider.getHeaders(url)["User-Agent"],
      Accept: "*/*",
      Referer: url,
      "Content-Type": "text/plain",
      "X-Ts": ts,
      "X-Nc": nc,
      "X-Sg": sg,
    });
  } catch (e) {
    console.log("gdplayer: api-config failed: " + e);
    return [];
  }
  var payload = res && res.body ? String(res.body) : "";
  if (!payload) {
    console.log("gdplayer: empty api payload");
    return [];
  }

  var plain;
  try {
    plain = gdUnseal(payload, ts, nc);
  } catch (e) {
    console.log("gdplayer: unseal failed: " + e);
    return [];
  }
  if (!plain) {
    console.log("gdplayer: unseal produced nothing");
    return [];
  }

  var data;
  try {
    data = JSON.parse(plain);
  } catch (e) {
    console.log("gdplayer: payload is not JSON: " + plain.slice(0, 120));
    return [];
  }

  // The title carries the real resolution ("...-720p--.mp4"). Report that
  // rather than inheriting the site's 1080p assumption.
  var quality = resolutionOf(data.title) || resolutionOf(String(data.title || ""));
  var videos = [];

  var query = data.query || {};
  if (/mp4upload/i.test(safeString(query.host)) && query.id) {
    var direct = await gdMp4UploadUrl(provider, safeString(query.id), url);
    if (direct) {
      videos.push({
        url: direct,
        quality: quality,
        headers: { Referer: "https://www.mp4upload.com/" },
      });
    }
  }

  // `sources[].file` is the gdplayer stream gateway. It answers 403 to
  // non-browser clients, so it is only offered when there is nothing better —
  // otherwise every gdplayer embed would show a second, dead entry.
  if (!videos.length) {
    var sources = data.sources || [];
    for (var i = 0; i < sources.length; i++) {
      var file = safeString(sources[i] && sources[i].file);
      if (file && /^https?:\/\//i.test(file)) {
        videos.push({ url: file, quality: quality, headers: { Referer: url } });
      }
    }
  }

  if (!videos.length) console.log("gdplayer: nothing playable in payload");
  return videos;
}

const NEKOPOI_SERVERS = ["Server 1", "Server 2", "Server 3"];

/** The DoodStream clones the site serves as Server 1 / Server 2. */
const NEKOPOI_DOOD_HOST = /playmogo\.|plamogo\.|my3cloud\.|dood[a-z0-9-]*\.|d000d\.|dsvplay\./i;

/**
 * Retired DoodStream mirror domains, each mapped to the operator's live
 * sibling. DoodStream rotates its embed domains and pulls the old ones out of
 * DNS, but the embed id is shared across siblings, so an iframe still pointing
 * at a dead mirror plays once its host is swapped for the live one.
 *
 * Verified 15 Nov 2026: plamogo.com is NXDOMAIN, yet playmogo.com serves the
 * same /e/<id> with a working /pass_md5 handshake and a real cloudatacdn.com
 * stream. (stmpoi.com -> streampoi.com was tested too and does NOT carry the
 * same player, so it is deliberately left out.)
 */
const NEKOPOI_DEAD_MIRRORS = { "plamogo.com": "playmogo.com" };

/** Swap a dead mirror host for its live sibling; other URLs pass through. */
function reviveMirror(url) {
  const s = String(url || "");
  const m = /^(https?:\/\/)([^/?#]+)/i.exec(s);
  if (!m) return s;
  const host = m[2].toLowerCase().replace(/^www\./, "");
  const live = NEKOPOI_DEAD_MIRRORS[host];
  if (!live) return s;
  return m[1] + live + s.slice(m[1].length + m[2].length);
}

/**
 * Budget for the WebView replay, in seconds.
 *
 * The handshake itself answers in well under a second; the wait exists so
 * Cloudflare's managed challenge ("Just a moment...") can auto-solve in this
 * real WebView and reload to the embed. That solve-and-reload takes a few
 * seconds on mobile, so the budget is generous — dead mirror hosts are already
 * filtered out earlier (reviveMirror + the HEAD probe), so the wait is only
 * ever spent on a live host that is genuinely clearing a challenge.
 */
/**
 * Budget for the single WebView replay. The budget is only reached when
 * Cloudflare refuses the page outright; a solve answers in a few seconds.
 */
const NEKOPOI_WEBVIEW_SECONDS = 25;

/**
 * Budget for the liveness probe on a mirror host. Long enough to cross the
 * Pacific, short enough that a black-holed host cannot stall the episode.
 */
const NEKOPOI_PROBE_MS = 8000;

/**
 * Deadline for any single request this source makes. A Dood embed answers in
 * well under a second when it answers at all, so anything near this is a host
 * that has stopped talking.
 */
const NEKOPOI_REQUEST_SECONDS = 15;

/**
 * Deadline for a DoodStream handshake. A live embed answers in well under a
 * second; the extra room is for a Cloudflare solve, not for a host that has
 * stopped talking.
 */
const NEKOPOI_DOOD_SECONDS = 8;

/** How many non-Dood mirrors (peeplayer/AsiaStream/…) one episode resolves. */
const NEKOPOI_MAX_OTHER_MIRRORS = 2;

/** Attempts (and their spacing, ms) inside that budget. */
const NEKOPOI_WEBVIEW_TRIES = 16;
const NEKOPOI_WEBVIEW_GAP_MS = 1500;

/**
 * Whether a response is Cloudflare refusing the request instead of the page.
 * Header names reach the extension as the server spelled them, so the
 * lookup ignores case.
 */
function nekopoiChallenged(res) {
  if (!res) return false;
  if (res.statusCode === 403) return true;
  const headers = res.headers || {};
  for (const key in headers) {
    if (key.toLowerCase() === "cf-mitigated" && /challenge/i.test(safeString(headers[key]))) {
      return true;
    }
  }
  return false;
}

/**
 * Headers for playmogo (the embed, its /pass_md5 handshake, and the HEAD
 * probe). No User-Agent on purpose: when the app has cleared a Cloudflare
 * challenge (resolver WebView or FlareSolverr) it stores `cf_clearance`
 * together with the browser's User-Agent and only adds that UA to requests
 * that do not carry their own. Cloudflare binds the clearance to that UA, so
 * overriding it with our desktop string threw the solved challenge away.
 */
function nekopoiDoodHeaders(referer) {
  return {
    Accept: DEFAULT_HEADERS.Accept,
    "Accept-Language": DEFAULT_HEADERS["Accept-Language"],
    Referer: referer,
  };
}

/**
 * Headers for nekopoi.care itself.
 *
 * The site is behind Cloudflare, which in 0.2.10 was shown to judge the whole
 * request rather than the IP: a client that *claims* to be desktop Chrome but
 * is not (Node's HTTP client, the Rust client) was challenged 4/4, while the
 * Android WebView and app identities passed. AnymeX runs the Dart bridge, which
 * sends its own identity and hits the same wall (403 on search, 14 Dec 2026).
 * So the page identity is stated explicitly instead of inherited from the
 * client, and the Android WebView UA comes first.
 */
/**
 * A Client with a request deadline attached.
 *
 * `timeout`/`connectTimeout` are real options of the app's Client (they reach
 * rhttp's ClientSettings), so the request is dropped rather than left hanging.
 */
function nekopoiBoundedClient(ClientClass, useDart) {
  var options = { timeout: NEKOPOI_REQUEST_SECONDS, connectTimeout: NEKOPOI_REQUEST_SECONDS };
  if (useDart) options.useDartHttpClient = true;
  try {
    return new ClientClass(options);
  } catch (e) {
    return new ClientClass(useDart ? { useDartHttpClient: true } : undefined);
  }
}

function nekopoiPageHeaders(referer, userAgent) {
  var ua = safeString(userAgent) || NEKOPOI_ANDROID_UA;
  return {
    "User-Agent": ua,
    Accept: DEFAULT_HEADERS.Accept,
    "Accept-Language": DEFAULT_HEADERS["Accept-Language"],
    Referer: referer,
  };
}

/**
 * User-Agent of an Android WebView, for playmogo only and only after the
 * app's own UA was refused.
 *
 * Verified 24 Nov 2026 (Node's stock HTTP client, i.e. a client that does not
 * look like a browser on the wire): playmogo's Cloudflare challenged it 4/4
 * times when it claimed to be desktop Chrome — the UA this repo sends by
 * default — and also with a bare "Mozilla/5.0", but let it through 4/4 times
 * with this WebView UA, with "Dart/3.5 (dart:io)" and with "okhttp/4.12.0".
 * Those runs sent only an Accept header; with this file's fuller header set
 * (Accept-Language, Referer) the desktop-Chrome request often passed too, so
 * Cloudflare scores the request as a whole — a UA claiming a browser the
 * connection does not resemble weighs against it. That is why this is one
 * more attempt rather than the default. Mangayomi on Android is an app with a
 * WebView, so this string is the
 * closer description of the client, not a disguise as a desktop browser.
 */
const NEKOPOI_ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; K; wv) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36";

/**
 * MVideo for a DoodStream CDN URL. Verified 24 Nov 2026 on cloudatacdn.com:
 * with the embed's origin as Referer the CDN answers 206 video/mp4 whatever
 * the User-Agent (desktop, WebView "; wv", or none); without it, a 302 away
 * from the file. So the Referer is the one header that has to travel, and the
 * player keeps its own User-Agent.
 */
function nekopoiDoodVideo(streamUrl, embedUrl) {
  const origin = /^(https?:\/\/[^/]+)/i.exec(embedUrl);
  return {
    url: streamUrl,
    originalUrl: embedUrl,
    quality: "",
    headers: { Referer: (origin ? origin[1] : "https://" + hostOf(embedUrl)) + "/" },
  };
}

/** DoodStream names the file with ten random characters before the token. */
function nekopoiRandomName() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 10; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

/**
 * Month names the site writes in Indonesian, for `parseDates`.
 *
 * The app stores `dateUpload` as milliseconds-since-epoch: it feeds the value
 * straight to `int.parse()` and renders it with `DateTime.fromMillisecondsSinceEpoch`.
 * The site's "20 Februari 2023" is not a number, so handing it over unconverted
 * threw inside the episode tile and left that part of the page blank/grey.
 */
const NEKOPOI_MONTHS = {
  januari: "January", februari: "February", maret: "March", april: "April",
  mei: "May", juni: "June", juli: "July", agustus: "August",
  september: "September", oktober: "October", november: "November",
  desember: "December",
};

/** Convert the collected episode rows into MChapter objects. */
function nekopoiEpisodes(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const episode = {
      name: rows[i].name,
      url: rows[i].url,
      dateUpload: nekopoiTimestamp(rows[i].date),
      scanlator: "",
    };
    // A non-null thumbnailUrl is what makes the app draw the 50x65 preview.
    if (rows[i].thumb) episode.thumbnailUrl = rows[i].thumb;
    out.push(episode);
  }
  return out;
}

/**
 * "20 Februari 2023" -> milliseconds-since-epoch string, "" when unparsable.
 *
 * One call per row instead of one for the whole list: `parseDates` drops empty
 * inputs, which would shift every later index in a mixed list.
 */
function nekopoiTimestamp(value) {
  const text = nekopoiDate(value);
  if (!text) return "";
  try {
    const parsed = parseDates([text], "d MMMM yyyy", "en");
    return safeString(parsed && parsed[0]);
  } catch (e) {
    console.log("nekopoi: tanggal \"" + text + "\" gagal diurai: " + e);
    return "";
  }
}

/** "20 Februari 2023" -> "20 February 2023"; "" stays ""; numbers pass through. */
function nekopoiDate(value) {
  const text = cleanText(value);
  if (!text || /^\d+$/.test(text)) return text;
  return text.replace(/[A-Za-z]+/g, function (word) {
    return NEKOPOI_MONTHS[word.toLowerCase()] || word;
  });
}

/** Kategori menu utama, lalu genre dari /genre-list/. */
const NEKOPOI_CATEGORIES = [
  ["Hentai", "/category/hentai/"],
  ["2D Animation", "/category/2d-animation/"],
  ["3D Hentai", "/category/3d-hentai/"],
  ["JAV", "/category/jav/"],
  ["JAV Cosplay", "/category/jav-cosplay/"],
];

const NEKOPOI_GENRES = [
  ["Action", "action"], ["Ahegao", "ahegao"], ["Anal", "anal"], ["Armpit", "armpit"],
  ["BDSM", "bdsm"], ["Big Oppai", "big-oppai"], ["Blackmail", "blackmail"],
  ["Blonde", "blonde"], ["Blowjob", "blowjob"], ["Bondage", "bondage"],
  ["Cheating", "cheating"], ["Comedy", "comedy"], ["Creampie", "creampie"],
  ["Dark Skin", "dark-skin"], ["Dilf", "dilf"], ["Elf", "elf"],
  ["Exhibitionist", "exhibitionist"], ["Fellatio", "fellatio"],
  ["Female Monster", "female-monster"], ["Femdom", "femdom"], ["Footjob", "footjob"],
  ["Forced", "forced"], ["Furry", "furry"], ["Futanari", "futanari"],
  ["Gangbang", "gangbang"], ["Gore", "gore"], ["Gyaru", "gyaru"], ["Handjob", "handjob"],
  ["Harem", "harem"], ["Horror", "horror"], ["Housewife", "housewife"],
  ["Humiliation", "humiliation"], ["Hypnotize", "hypnotize"], ["Incest", "incest"],
  ["Intercrural", "intercrural"], ["JAV", "jav"], ["Lactation", "lactation"],
  ["Loli", "loli"], ["Maid", "maid"], ["Male Monster", "male-monster"],
  ["Masturbation", "masturbation"], ["Megane", "megane"], ["MILF", "milf"],
  ["Mind Control", "mind-control"], ["Monster", "monster"], ["Netorare", "netorare"],
  ["Nipple Fuck", "nipple-fuck"], ["Nurse", "nurse"], ["Old Man", "old-man"],
  ["Onee-san", "onee-san"], ["Oral", "oral"], ["Paihame", "paihame"],
  ["Paizuri", "paizuri"], ["Pantyhose", "pantyhose"], ["Pregnant", "pregnant"],
  ["Prostitution", "prostitution"], ["Rape", "rape"], ["Romance", "romance"],
  ["Saimin", "saimin"], ["Schoolgirl", "schoolgirl"], ["Semi Hentai", "semi-hentai"],
  ["Sex Toys", "sex-toys"], ["Shibari", "shibari"], ["Shota", "shota"],
  ["Stocking", "stocking"], ["Succubus", "succubus"], ["Supranatural", "supranatural"],
  ["Swimsuit", "swimsuit"], ["Tentacles", "tentacles"], ["Threesome", "threesome"],
  ["Tsundere", "tsundere"], ["Ugly Bastard", "ugly-bastard"], ["Uncensored", "uncensored"],
  ["Vanilla", "vanilla"], ["Virgin", "virgin"], ["Yaoi", "yaoi"], ["Yuri", "yuri"],
];

class DefaultExtension extends IdBaseProvider {
  constructor() {
    super("https://nekopoi.care");
  }

  get supportsLatest() {
    return true;
  }

  /** A refusal throws, so it reaches the app's error card instead of a blank. */
  async pageDoc(url) {
    const res = await this.getPassingCloudflareAndroidFirst(
      url, nekopoiPageHeaders(this.getBaseUrl() + "/"));
    if (nekopoiChallenged(res)) {
      throw new Error("Situs menolak permintaan (HTTP " + res.statusCode +
        ", tantangan Cloudflare). Buka sumber ini sekali lewat tombol Tampilan Web " +
        "sampai halamannya tampil, lalu coba lagi. Pastikan DNS Pribadi " +
        "dns.adguard-dns.com aktif; VPN adalah cadangan terakhir.");
    }
    if (!res || !res.body || res.statusCode >= 400) {
      console.log("nekopoi: gagal memuat " + url);
      return null;
    }
    return new Document(res.body);
  }

  /**
   * The app's two HTTP stacks: its default client, then the Dart one.
   *
   * Verified 24 Nov 2026 from an Indonesian connection: Cloudflare in front of
   * playmogo.com answered the same URL from the same IP either 200 or 403
   * "cf-mitigated: challenge" depending on the HTTP client — how its request
   * looks on the wire — combined with the User-Agent it claims (see
   * NEKOPOI_ANDROID_UA). The "intermittent" challenge seen in 0.2.5-0.2.8 fits
   * that: it follows the client, not the network. `useDartHttpClient` is the
   * one documented switch an extension has to send the same request through a
   * differently shaped client, so a challenged request also tries that one.
   */
  httpClients() {
    if (!this._clients) {
      // Both clients carry a request timeout. QuickJS has no timers, so this is
      // the only deadline a source has; without it a host that accepts the
      // socket and then stops talking holds the player for the platform's
      // default (30 s per attempt, several attempts per episode).
      this._clients = [nekopoiBoundedClient(Client, false)];
      try {
        this._clients.push(nekopoiBoundedClient(Client, true));
      } catch (e) {
        console.log("nekopoi: klien Dart tidak tersedia: " + e);
      }
      this._clientForHost = {};
    }
    return this._clients;
  }

  /**
   * GET through the first (client, User-Agent) pair Cloudflare lets through.
   *
   * `headers` go out as given on the first round. With `androidUa`, a second
   * round adds NEKOPOI_ANDROID_UA: verified 24 Nov 2026, a non-browser client
   * claiming to be desktop Chrome was challenged 4/4 times while the same
   * client with an Android WebView UA passed 4/4 (see NEKOPOI_ANDROID_UA).
   *
   * The pair that passed for a host is tried first next time, so an episode
   * with two playmogo servers pays for refused attempts once, not per request.
   * Returns the last response (possibly the challenge) when none passes.
   */
  async getPassingCloudflare(url, headers, androidUa, budgetSeconds) {
    const clients = this.httpClients();
    const budgetMs = (budgetSeconds || NEKOPOI_REQUEST_SECONDS) * 1000;
    // One deadline for the whole ladder: a host that never answers must cost
    // one budget in total, not once per client tried.
    const startedAt = Date.now();
    const spent = function () { return Date.now() - startedAt; };
    const attempts = [];
    const rounds = androidUa ? [null, NEKOPOI_ANDROID_UA] : [null];
    for (let r = 0; r < rounds.length; r++) {
      for (let c = 0; c < clients.length; c++) attempts.push({ client: c, ua: rounds[r] });
    }
    const host = hostOf(url);
    const first = this._clientForHost[host] || 0;
    let last = null;
    for (let n = 0; n < attempts.length; n++) {
      const index = (first + n) % attempts.length;
      const attempt = attempts[index];
      const sent = Object.assign({}, headers);
      if (attempt.ua) sent["User-Agent"] = attempt.ua;
      let res = null;
      if (spent() >= budgetMs) {
        console.log("nekopoi: " + host + " melewati batas waktu, berhenti mencoba");
        break;
      }
      try {
        res = await clients[attempt.client].get(url, sent);
      } catch (e) {
        console.log("nekopoi: GET " + host + " (percobaan " + index + ") gagal: " + e);
        // A timeout already consumed the whole budget; another client would
        // just wait the same amount again, which is what makes the player look
        // like it is loading forever.
        if (spent() >= budgetMs - 500) break;
        continue;
      }
      last = res;
      if (!nekopoiChallenged(res)) {
        this._clientForHost[host] = index;
        return res;
      }
      console.log("nekopoi: " + host + " menantang percobaan " + index +
        " (klien " + attempt.client + (attempt.ua ? ", UA Android" : "") +
        ", HTTP " + res.statusCode + ")");
    }
    return last;
  }

  pagedPath(base, page) {
    const n = Math.max(1, parseInt(page, 10) || 1);
    return n === 1 ? base : base + "page/" + n + "/";
  }

  // ------------------------------------------------------------- listings

  /**
   * The site's "Direkomendasikan" ticker plus the series grid under it; both
   * only ever appear on the home page, so there is no page 2 to fetch.
   */
  async getPopular(page) {
    if ((parseInt(page, 10) || 1) > 1) return this.emptyPage();
    const doc = await this.pageDoc(this.resolve("/"));
    if (!doc) return this.emptyPage();

    const list = [];
    const seen = {};
    const ticker = doc.select(".nk-recommended .nk-ticker a.nk-series-link") || [];
    for (let i = 0; i < ticker.length; i++) {
      const href = seriesHref(ticker[i]);
      if (!href || seen[href]) continue;
      seen[href] = true;
      list.push(this.item(
        ticker[i].text,
        this.absolute(tooltipImage(ticker[i].attr("original-title"))),
        href,
      ));
    }

    const grid = doc.select(".nk-hentai-grid a.nk-series-link") || [];
    for (let i = 0; i < grid.length; i++) {
      const href = seriesHref(grid[i]);
      if (!href || seen[href]) continue;
      seen[href] = true;
      list.push(this.item(
        grid[i].selectFirst(".title").text || grid[i].text,
        this.absolute(backgroundUrl(grid[i].selectFirst(".nk-hentai-thumb").attr("style"))),
        href,
      ));
    }

    // Tema lama: sidebar "Rekomendasi" berupa ticker dengan kelas .series.
    if (!list.length) {
      const legacy = doc.select(".rekomendasi .showticker a.series") || [];
      for (let i = 0; i < legacy.length; i++) {
        const href = legacy[i].attr("href") || legacy[i].getHref;
        if (!href || seen[href]) continue;
        seen[href] = true;
        list.push(this.item(legacy[i].text, this.absolute(tooltipImage(
          legacy[i].attr("original-title"))), href));
      }
    }

    return { list: list, hasNextPage: false };
  }

  /**
   * Latest = the "post" grid (each card is one episode or one standalone
   * video). The series grid is only used when the post grid is empty.
   */
  async getLatestUpdates(page) {
    const doc = await this.pageDoc(this.resolve(this.pagedPath("/", page)));
    if (!doc) return this.emptyPage();

    const list = this.parseCards(doc);
    if (!list.length) {
      const fallback = this.parseSeriesGrid(doc);
      return { list: fallback, hasNextPage: nekopoiHasNext(doc) };
    }
    return { list: list, hasNextPage: nekopoiHasNext(doc) };
  }

  /** Cards of the post grid: thumb, title, link. */
  parseCards(doc) {
    const cards = doc.select("#nk-episode-grid .nk-post-card") || [];
    const list = [];
    for (let i = 0; i < cards.length; i++) {
      const anchor = cards[i].selectFirst("h2 a[href]");
      const href = anchor.attr("href") || anchor.getHref;
      if (!href) continue;
      list.push(this.item(
        anchor.text,
        this.absolute(backgroundUrl(cards[i].selectFirst(".nk-thumb-crop").attr("style"))),
        href,
      ));
    }
    if (list.length) return list;

    // Tema lama: .animeseries ul li a.series dengan <img> dan div.title.
    const legacy = doc.select(".animeseries ul li a.series[href]") || [];
    for (let i = 0; i < legacy.length; i++) {
      const href = legacy[i].attr("href") || legacy[i].getHref;
      if (!href) continue;
      const img = legacy[i].selectFirst("img");
      list.push(this.item(
        legacy[i].selectFirst("div.title").text || legacy[i].text,
        this.absolute(img.attr("src")),
        href,
      ));
    }
    return list;
  }

  /** Series grid under the ticker — used as the latest fallback. */
  parseSeriesGrid(doc) {
    const anchors = doc.select(".nk-hentai-grid a.nk-series-link") || [];
    const list = [];
    for (let i = 0; i < anchors.length; i++) {
      const href = seriesHref(anchors[i]);
      if (!href) continue;
      list.push(this.item(
        anchors[i].selectFirst(".title").text || anchors[i].text,
        this.absolute(backgroundUrl(anchors[i].selectFirst(".nk-hentai-thumb").attr("style"))),
        href,
      ));
    }
    return list;
  }

  // ---------------------------------------------------------------- search

  /**
   * Two modes:
   *   - a category/genre picked in the filter, which lists series;
   *   - a text query, which lists posts (episodes and standalone videos).
   * Both render the same `.nk-search-results` block.
   */
  async search(query, page, filters) {
    const text = cleanText(query);
    const route = this.selectedRoute(filters);
    const n = Math.max(1, parseInt(page, 10) || 1);

    if (route) {
      const doc = await this.pageDoc(this.resolve(this.pagedPath(route, n)));
      if (!doc) return this.emptyPage();
      let list = this.parseResults(doc);
      if (text) {
        const needle = text.toLowerCase();
        list = list.filter(function (entry) {
          return entry.name.toLowerCase().indexOf(needle) !== -1;
        });
      }
      return { list: list, hasNextPage: nekopoiHasNext(doc) };
    }

    if (!text) return this.emptyPage();
    // The query takes a path segment, not a parameter: /search/<q>/page/N/.
    // `?s=<q>` redirects here, and `?paged=N` is ignored (page 1 again).
    const base = "/search/" + encodeQuery(text) + "/";
    const doc = await this.pageDoc(this.resolve(this.pagedPath(base, n)));
    if (!doc) return this.emptyPage();
    return { list: this.parseResults(doc), hasNextPage: nekopoiHasNext(doc) };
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

  /** The `.nk-search-results` list, shared by search, category, and genre. */
  parseResults(doc) {
    const anchors = doc.select(".nk-search-results a.nk-search-item[href]") || [];
    const seen = {};
    const list = [];
    for (let i = 0; i < anchors.length; i++) {
      const href = anchors[i].attr("href") || anchors[i].getHref;
      if (!href || seen[href]) continue;
      seen[href] = true;
      list.push(this.item(
        anchors[i].selectFirst(".nk-search-info h2").text || anchors[i].text,
        this.absolute(backgroundUrl(anchors[i].selectFirst(".nk-search-thumb").attr("style"))),
        href,
      ));
    }
    if (list.length) return list;

    // Tema lama: div.result > ul > li > h2 > a (judul + thumbnail terpisah).
    const legacy = doc.select("div.result ul li") || [];
    for (let i = 0; i < legacy.length; i++) {
      const anchor = legacy[i].selectFirst("h2 a[href]");
      const href = anchor.attr("href") || anchor.getHref;
      if (!href || seen[href]) continue;
      seen[href] = true;
      const img = legacy[i].selectFirst("img");
      list.push(this.item(anchor.text, this.absolute(img.attr("src")), href));
    }
    return list;
  }

  absolute(src) {
    return src ? this.resolve(decodeEntities(src)) : "";
  }

  // --------------------------------------------------------------- detail

  async getDetail(url) {
    const empty = { name: "", imageUrl: "", link: url, description: "", episodes: [] };
    const pageUrl = this.resolve(url);
    const doc = await this.pageDoc(pageUrl);
    if (!doc) return empty;

    // A series page carries .nk-series-info; an episode/standalone post page
    // links back to its series, which is where the full episode list lives.
    let seriesDoc = doc;
    let seriesUrl = pageUrl;
    // `selectFirst` never returns null (it returns an empty element), so the
    // presence test has to count the matches.
    if (doc.select(".nk-series-info").length === 0) {
      const back = doc.selectFirst("a.nk-player-series").attr("href");
      if (back) {
        const candidate = this.resolve(decodeEntities(back));
        if (candidate !== pageUrl) {
          const seriesPage = await this.pageDoc(candidate);
          if (seriesPage) {
            seriesDoc = seriesPage;
            seriesUrl = candidate;
          }
        }
      }
    }

    const hasSeries = seriesDoc.select(".nk-series-info").length > 0;
    const name = cleanTitle(firstNonEmpty(
      metaContent(seriesDoc, "og:title"),
      hasSeries ? seriesDoc.selectFirst(".nk-series-synopsis b").text : "",
      hasSeries ? seriesDoc.selectFirst(".nk-series-info > h2").text : "",
      seriesDoc.selectFirst("h1").text,
    ));
    if (!name) {
      console.log("nekopoi: detail tidak ditemukan: " + pageUrl);
      return empty;
    }

    const poster = backgroundUrl(seriesDoc.selectFirst(".nk-series-poster").attr("style"));
    const description = cleanText(
      stripTags(firstNonEmpty(
        hasSeries ? seriesDoc.selectFirst(".nk-series-synopsis p").text : "",
        metaContent(doc, "og:description"),
      )),
    );
    const meta = metaMap(seriesDoc);

    let episodes = this.episodesOf(seriesDoc, name);
    if (!episodes.length) {
      // Standalone post (no series): the page itself is the only episode.
      episodes = [{
        name: cleanTitle(seriesDoc.selectFirst("h1").text) || name,
        url: this.relativize(pageUrl),
        dateUpload: "",
        scanlator: "",
      }];
    }

    return {
      name: name,
      imageUrl: this.absolute(firstNonEmpty(
        poster,
        metaContent(seriesDoc, "og:image"),
        metaContent(doc, "og:image"),
      )),
      link: this.relativize(seriesUrl),
      description: description,
      author: meta["produser"] || "",
      artist: "",
      genre: this.genresOf(seriesDoc),
      status: /completed|selesai/i.test(meta["status"] || "") ? 1 : 0,
      episodes: episodes,
    };
  }

  genresOf(doc) {
    const links = doc.select(".nk-series-meta-list a[href*='/genres/']") || [];
    const out = [];
    for (let i = 0; i < links.length; i++) {
      const genre = cleanText(links[i].text);
      if (genre && out.indexOf(genre) === -1) out.push(genre);
    }
    return out;
  }

  /** Episode cards on a series page, in the order the site lists them. */
  episodesOf(doc, seriesName) {
    const anchors = doc.select("a.nk-episode-card[href]") || [];
    const seen = {};
    const rows = [];
    for (let i = 0; i < anchors.length; i++) {
      const href = anchors[i].attr("href") || anchors[i].getHref;
      if (!href) continue;
      const url = this.relativize(this.resolve(decodeEntities(href)));
      if (seen[url]) continue;
      seen[url] = true;
      const badge = cleanText(anchors[i].selectFirst(".nk-episode-badge").text);
      const title = cleanText(anchors[i].selectFirst(".nk-episode-card-title").text) ||
        cleanText(anchors[i].text);
      rows.push({
        name: badge ? "Episode " + badge.replace(/^ep\s*/i, "") :
          (cleanTitle(cleanEpisodeName(title, seriesName)) || "Episode"),
        url: url,
        date: cleanText(anchors[i].selectFirst(".nk-episode-card-date").text),
        thumb: this.absolute(backgroundUrl(
          anchors[i].selectFirst(".nk-episode-card-thumb").attr("style"))),
      });
    }
    if (rows.length) return nekopoiEpisodes(rows);

    // Tema lama: .episodelist ul.leftoff li span a — tanpa tanggal & thumbnail.
    const legacy = doc.select(".episodelist .leftoff a[href]") || [];
    for (let i = 0; i < legacy.length; i++) {
      const href = legacy[i].attr("href") || legacy[i].getHref;
      if (!href) continue;
      const url = this.relativize(this.resolve(decodeEntities(href)));
      if (seen[url]) continue;
      seen[url] = true;
      rows.push({
        name: cleanTitle(cleanEpisodeName(legacy[i].text, seriesName)) || "Episode",
        url: url,
        date: "",
        thumb: "",
      });
    }
    return nekopoiEpisodes(rows);
  }

  // --------------------------------------------------------------- videos

  async getVideoList(url) {
    const pageUrl = this.resolve(url);
    const doc = await this.pageDoc(pageUrl);
    // An empty list renders as "Daftar video kosong" with no reason attached;
    // a thrown message reaches the player's error card instead.
    if (!doc) {
      throw new Error("Nekopoi: halaman episode gagal dimuat (" + hostOf(pageUrl) + "). " +
        "Sumber ini butuh VPN; buka Tampilan Web lalu coba lagi.");
    }

    const embeds = this.embedsOf(doc);
    if (!embeds.length) {
      throw new Error("Nekopoi: halaman episode ini tidak memuat player. " +
        "Buka lewat tombol Tampilan Web untuk memeriksanya.");
    }

    const results = [];
    const failed = [];
    // Mirrors that did not answer the probe, so the WebView pass below does not
    // spend a second probe (and a headless WebView budget) on the same dead host.
    const dead = [];
    // Hosts whose plain handshake ran out of time. A headless WebView pointed at
    // one of these waits its whole budget for nothing.
    const timedOut = [];
    // DoodStream lives on one CDN; if it did not answer the first attempt, the
    // other mirrors (same CDN, different subdomain) are not going to either
    // within this episode's budget. This is what bounds the whole call.
    let doodTimedOut = false;
    let nonDoodTried = 0;

    for (let i = 0; i < embeds.length; i++) {
      const embed = embeds[i];
      const label = embed.server + " (" + hostOf(embed.url) + ")";
      const reason = unsupportedReason(embed.url);
      if (reason) {
        console.log("nekopoi: server " + label + " tidak didukung (" + reason + ")");
        failed.push(label + ": " + reason);
        continue;
      }
      // DoodStream clones are handled by doodStreams below (handshake + native
      // extractor), so they must not be rejected for lacking a shared extractor
      // entry; the host check only matters for the generic extractByHost route.
      const mirrorIsDood = NEKOPOI_DOOD_HOST.test(embed.url);
      if (!mirrorIsDood && !isSupportedHost(embed.url)) {
        console.log("nekopoi: server " + label +
          " tidak didukung (belum ada ekstraktor untuk " + hostOf(embed.url) + ")");
        failed.push(label + ": belum ada ekstraktor");
        continue;
      }
      const isDood = mirrorIsDood;
      // Every mirror is resolved: Nekopoi lists one per server/quality, and the
      // player needs them all. What keeps this fast is the per-request
      // deadline below, not skipping mirrors.
      // A mirror that cannot answer is skipped before its GET is attempted:
      // an unreachable host holds the socket open until the client gives up,
      // which is the "keeps loading" the player shows.
      if (isDood && doodTimedOut) {
        console.log("nekopoi: " + label + " dilewati (Dood sudah melewati batas waktu)");
        failed.push(label + ": Dood tidak menjawab");
        continue;
      }
      if (isDood) {
        const probe = await this.probeMirror(embed.url);
        if (probe === "dead") {
          console.log("nekopoi: " + label + " tidak menjawab, dilewati");
          failed.push(label + ": host tidak menjawab");
          dead.push(embed.url);
          continue;
        }
        // A 403 on HEAD is not proof the embed is closed: Cloudflare often
        // challenges HEAD while letting the GET through with the app's own
        // identity (2 Nov 2026 finding, pinned by the harness scenarios). The
        // handshake below still runs; it is the request deadline that keeps a
        // refused GET from stalling the episode.
      }
      // One Dood mirror and (at most) two other mirrors: each non-Dood page is
      // 1.5-7 s of ads and player boot, and the result list only needs a
      // working stream per quality. Extra mirrors would multiply that cost.
      if (!isDood) {
        if (nonDoodTried >= NEKOPOI_MAX_OTHER_MIRRORS) continue;
        nonDoodTried++;
      }
      const startedAt = Date.now();
      const found = isDood
        ? { videos: await this.doodStreams(embed.url) }
        : await extractByHost(this, embed.url, pageUrl, "", "Sub Indo");
      // A handshake that ran into its deadline means the host is not answering
      // this network at all; remember it so the WebView pass skips it.
      if (isDood && !found.videos.length &&
          Date.now() - startedAt >= NEKOPOI_REQUEST_SECONDS * 1000 - 500) {
        timedOut.push(embed.url);
        doodTimedOut = true;
      }
      for (let v = 0; v < found.videos.length; v++) {
        const video = found.videos[v];
        video.server = embed.server;
        video.quality = qualityLabel(resolutionOf(video.quality), "Sub Indo", embed.server);
        results.push(video);
      }
      if (!found.videos.length) {
        console.log("nekopoi: " + label + " tidak menghasilkan stream");
        failed.push(label + ": tidak menghasilkan stream");
      }
    }

    // Second pass, DoodStream only: the request that failed above may have been
    // the one Cloudflare refused. The app's WebView already carries a solved
    // challenge cookie, so replay the /pass_md5 handshake from inside it.
    //
    // Two guards keep this pass from turning into a spinner: a mirror is only
    // replayed after it answers a plain HEAD (plamogo.com has been pulled from
    // DNS, and a headless WebView pointed at a dead host sits still until its
    // whole budget expires), and the loop stops at the first stream found.
    if (!results.length) {
      // At most ONE WebView replay per episode. Each one costs up to
      // NEKOPOI_WEBVIEW_SECONDS (35 s) when Cloudflare refuses, and a page with
      // three Dood mirrors would otherwise hold the player for nearly two
      // minutes — the "loading forever" report. The mirrors are the same
      // DoodStream behind the same challenge, so one attempt settles it.
      for (let i = 0; i < embeds.length && !results.length; i++) {
        const embed = embeds[i];
        if (!NEKOPOI_DOOD_HOST.test(embed.url)) continue;
        if (dead.indexOf(embed.url) !== -1) continue;
        if (timedOut.indexOf(embed.url) !== -1) {
          console.log("nekopoi: " + embed.server + " dilewati di WebView (tidak menjawab)");
          continue;
        }
        const host = hostOf(embed.url);
        if (!(await this.embedReachable(embed.url))) {
          console.log("nekopoi: " + embed.server + " tidak menjawab (" + host + ")");
          failed.push(embed.server + ": host tidak menjawab (" + host + ")");
          continue;
        }
        const streams = await this.doodViaWebview(embed.url, NEKOPOI_WEBVIEW_SECONDS);
        if (!streams.length) {
          failed.push(embed.server + " (WebView): tantangan Cloudflare belum terlewati");
        } else {
          for (let s = 0; s < streams.length; s++) {
            const stream = streams[s];
            stream.server = embed.server;
            stream.quality = qualityLabel(resolutionOf(stream.quality), "Sub Indo", embed.server);
            results.push(stream);
          }
        }
        break; // one replay per episode, whatever it returned
      }
    }

    if (!results.length) {
      // An empty list renders as "Daftar video kosong", which hides the reason.
      throw new Error("Nekopoi: tidak ada server yang bisa diputar. " +
        failed.join("; ") +
        ". Server playmogo (DoodStream) sedang meminta verifikasi Cloudflare. " +
        "Coba berurutan: (1) pastikan DNS Pribadi dns.adguard-dns.com aktif, lalu " +
        "putar ulang; (2) buka episode ini sekali lewat Tampilan Web, tunggu " +
        "player tampil, kembali, lalu putar ulang; (3) isi URL FlareSolverr/Byparr " +
        "di Pengaturan > Umum; (4) VPN sebagai cadangan terakhir.");
    }
    results.forEach(function (video) {
      video.originalUrl = nekopoiHlsDownloadHint(video.url, video.originalUrl);
    });
    return sortVideos(results, this.preferredQualities(), this.preferredServers());
  }

  /**
   * Nekopoi's own pages, with the Android WebView identity first.
   *
   * Cloudflare on nekopoi.care judges the whole request (0.2.10): a client that
   * claims to be desktop Chrome but is not — Node's client, the Rust client,
   * and AnymeX's Dart bridge — is refused, while the Android WebView identity
   * passes. Playmogo keeps the older order (its first try must send no UA so
   * the app's solved-clearance UA applies), which is why this is a separate
   * method and not a flag on getPassingCloudflare.
   */
  async getPassingCloudflareAndroidFirst(url, headers) {
    const clients = this.httpClients();
    const sent = Object.assign({}, headers, { "User-Agent": NEKOPOI_ANDROID_UA });
    const host = hostOf(url);
    const first = this._clientForHost[host] || 0;
    const startedAt = Date.now();
    let last = null;
    for (let n = 0; n < clients.length; n++) {
      const index = (first + n) % clients.length;
      let res = null;
      if (Date.now() - startedAt >= NEKOPOI_REQUEST_SECONDS * 1000) break;
      try {
        res = await clients[index].get(url, sent);
      } catch (e) {
        console.log("nekopoi: GET " + host + " (klien " + index + ") gagal: " + e);
        if (Date.now() - startedAt >= NEKOPOI_REQUEST_SECONDS * 1000 - 500) break;
        continue;
      }
      last = res;
      if (!nekopoiChallenged(res)) {
        this._clientForHost[host] = index;
        return res;
      }
      console.log("nekopoi: " + host + " menantang klien " + index + " (UA Android WebView)");
    }
    // Every client refused the Android identity: fall through to the normal
    // ladder so the app-UA attempt and its recorded client still run.
    return last;
  }

  /**
   * Whether the embed host answers at all.
   *
   * DoodStream clones come and go: when one drops out of DNS every request to
   * it fails without a response, and the app can only sit there. One HEAD
   * settles it in a moment — the handshake needs the same host to be alive.
   */
  /**
   * What a mirror host's HEAD says: "alive", "challenged" (Cloudflare 403, which
   * the WebView may still clear) or "dead" (no answer / gone).
   */
  /**
   * The peeplayer page for an embed, fetched once per MSG_ID.
   *
   * A series posts several embeds that resolve to the same player page (one per
   * quality/server), and the page is 120-160 KB of inline player code that takes
   * seconds to arrive. Caching it by URL keeps a two-server episode to a single
   * download instead of two.
   */
  async peePlayerPage(url, referer) {
    if (!this._peePages) this._peePages = {};
    const key = url;
    if (this._peePages[key]) return this._peePages[key];
    let html = "";
    try {
      html = await this.fetch(
        url,
        nekopoiDoodHeaders(referer || this.getBaseUrl() + "/"),
      );
    } catch (e) {
      console.log("nekopoi: peeplayer gagal dimuat: " + e);
      return "";
    }
    if (html) this._peePages[key] = html;
    return html;
  }

  async probeMirror(embedUrl) {
    let res = null;
    try {
      res = await this.getWithDeadline(
        "HEAD", embedUrl, nekopoiDoodHeaders(this.getBaseUrl() + "/"), NEKOPOI_PROBE_MS);
    } catch (e) {
      console.log("nekopoi: HEAD " + hostOf(embedUrl) + " gagal: " + e);
      return "dead";
    }
    if (!res || !res.statusCode) return "dead";
    if (res.statusCode === 404 || res.statusCode >= 500) return "dead";
    if (res.statusCode === 403 || nekopoiChallenged(res)) return "challenged";
    return "alive";
  }

  async embedReachable(embedUrl) {
    // A plain HEAD is a cheap "is this host alive at all" probe, with a hard
    // time limit. Cloudflare answers 403 (challenge) here even for hosts that
    // serve the embed perfectly well over GET, so 403 is treated as *alive*.
    // What must not happen is waiting: a host that accepts the socket and then
    // never answers held the player for 30 s (observed 14 Dec 2026).
    let res = null;
    try {
      res = await this.getWithDeadline(
        "HEAD", embedUrl, nekopoiDoodHeaders(this.getBaseUrl() + "/"), NEKOPOI_PROBE_MS);
    } catch (e) {
      console.log("nekopoi: HEAD " + hostOf(embedUrl) + " gagal: " + e);
      return false;
    }
    if (!res) return false;
    if (!res.statusCode) return false;
    if (res.statusCode === 404 || res.statusCode >= 500) return false;
    return true;
  }

  /**
   * A request that cannot outlive `ms`.
   *
   * QuickJS has no timers, so a hung socket is "solved" by racing the request
   * against a promise that never settles and keeping whichever finishes first.
   * The abandoned request stays in flight but no longer blocks the caller.
   */
  async getWithDeadline(method, url, headers, ms) {
    // `timeout` is a supported Client option (see lib/services/http/m_client.dart
    // -> rhttp ClientSettings). A client made with it drops the request itself,
    // so a black-holed host cannot stall the episode. QuickJS has no setTimeout,
    // so this is the only real deadline available.
    const seconds = Math.max(1, Math.round(ms / 1000));
    let client = null;
    try {
      client = new Client({ timeout: seconds, connectTimeout: seconds });
    } catch (e) {
      client = this.client;
    }
    return method === "HEAD" ? client.head(url, headers) : client.get(url, headers);
  }



  /**
   * Streams of one playmogo embed over plain HTTP.
   *
   * Our own handshake goes first because it is the one that can switch HTTP
   * client when Cloudflare refuses (see getPassingCloudflare) and that sends
   * no User-Agent of its own. The app's native Dood extractor is a second,
   * independent attempt for a page shape the handshake does not expect.
   */
  async doodStreams(embedUrl) {
    let videos = [];
    try {
      videos = await this.doodHandshake(embedUrl);
    } catch (e) {
      console.log("nekopoi: handshake " + hostOf(embedUrl) + " gagal: " + e);
    }
    if (videos.length) return videos;
    try {
      const native = (await doodExtractor(embedUrl, "")) || [];
      for (let i = 0; i < native.length; i++) {
        const url = safeString(native[i] && native[i].url);
        if (/^https?:\/\//i.test(url)) videos.push(nekopoiDoodVideo(url, embedUrl));
      }
    } catch (e) {
      console.log("nekopoi: doodExtractor " + hostOf(embedUrl) + " gagal: " + e);
    }
    return videos;
  }

  /**
   * `/e/<id>` names a `/pass_md5/<path>` whose body is the CDN prefix; the
   * file is that prefix, ten random characters, and the page's `token`.
   */
  async doodHandshake(embedUrl) {
    const origin = /^(https?:\/\/[^/]+)/i.exec(embedUrl);
    if (!origin) return [];
    // A working Dood embed answers in well under a second. Waiting the full
    // general budget on a slow one is what made episodes feel stuck, so the
    // handshake gets its own, tighter deadline.
    const page = await this.getPassingCloudflare(
      embedUrl, nekopoiDoodHeaders(this.getBaseUrl() + "/"), true, NEKOPOI_DOOD_SECONDS);
    if (!page || nekopoiChallenged(page) || page.statusCode >= 400) return [];
    const html = safeString(page.body);
    const pass = /(\/pass_md5\/[^'"\s]+)/i.exec(html);
    const token = /[?&]token=([A-Za-z0-9]+)/i.exec(html) || /token=([A-Za-z0-9]+)/i.exec(html);
    if (!pass || !token) return [];
    const res = await this.getPassingCloudflare(
      origin[1] + pass[1], nekopoiDoodHeaders(embedUrl), true, NEKOPOI_DOOD_SECONDS);
    if (!res || nekopoiChallenged(res) || res.statusCode >= 400) return [];
    const prefix = safeString(res.body).replace(/\s+/g, "");
    if (prefix.indexOf("http") !== 0) return [];
    return [nekopoiDoodVideo(
      prefix + nekopoiRandomName() + ".mp4?token=" + token[1] + "&expiry=" + Date.now(),
      embedUrl,
    )];
  }

  /**
   * DoodStream handshake replayed inside the app's WebView.
   *
   * `/e/<id>` names a `/pass_md5/<path>` whose body is the CDN prefix; the file
   * name is random characters plus the page's `token`. In the WebView the
   * challenge cookie of the shared session is sent along, which is exactly what
   * the plain request in extractDoodJs is missing.
   */
  async doodViaWebview(embedUrl, budgetSeconds) {
    const tries = NEKOPOI_WEBVIEW_TRIES;
    const gap = NEKOPOI_WEBVIEW_GAP_MS;
    const budget = budgetSeconds || NEKOPOI_WEBVIEW_SECONDS;
    const script =
      "(function(){" +
      // DoodStream's embed page fires popunder ads (e.g. window.open to
      // intent://rm358.com/afu.php, which the WebView cannot resolve and which
      // otherwise hijacks the frame before the handshake finishes). The rules
      // follow what the official Nekopoi app's WebViewClient enforces: never
      // leave for an app scheme (intent:, market:) or a shop, and once the
      // player is on screen, never leave its origin at all. JS cannot see every
      // navigation (a plain `location.href = …` is not interceptable), so the
      // AdGuard DNS recipe still does the host-level blocking.
      "var AD=/^(intent|market|android-app):|shopee|lazada|tokopedia|rm358|afu\\.php/i;" +
      "var locked=false;" +
      "function blocked(u){u=String(u||'');if(AD.test(u))return true;if(!locked)return false;" +
      "try{var a=document.createElement('a');a.href=u;return !!a.host&&a.host!==location.host}catch(e){return true}}" +
      "try{window.open=function(){return null};}catch(e){}" +
      "try{['assign','replace'].forEach(function(m){var o=window.location[m]&&window.location[m].bind(window.location);if(o)window.location[m]=function(u){if(blocked(u))return;return o(u)};});}catch(e){}" +
      // Ad scripts open their target by creating an <a target=_blank> and
      // calling .click() on it, or by catching the first tap on the page.
      "try{var ac=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.target==='_blank'||blocked(this.href))return;return ac.apply(this,arguments)};}catch(e){}" +
      "try{document.addEventListener('click',function(e){var n=e.target;while(n&&n.tagName!=='A')n=n.parentNode;" +
      "if(n&&n.href&&(n.target==='_blank'||blocked(n.href))){e.preventDefault();e.stopImmediatePropagation()}},true);}catch(e){}" +
      "var chars=\"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789\";" +
      "function done(v){try{window.flutter_inappwebview.callHandler(\"setResponse\",v)}catch(e){}}" +
      "function rnd(n){var s=\"\";for(var i=0;i<n;i++){s+=chars.charAt(Math.floor(Math.random()*chars.length))}return s}" +
      // Source of the handshake markers. Cloudflare's managed challenge auto-
      // solves in this real WebView and then reloads to the real embed, so the
      // live DOM is the most reliable place to read /pass_md5 + token from; only
      // fall back to a fetch when the DOM does not carry them yet (still on the
      // "Just a moment" page). This way a solve+reload does not lose the handshake.
      "function pageHtml(){" +
      "var h='';try{h=document.documentElement?document.documentElement.innerHTML:'';}catch(e){h='';}" +
      // The markers mean the real player page is loaded: lock navigation to it.
      "if(/\\/pass_md5\\//.test(h)&&/token=[A-Za-z0-9]+/.test(h)){locked=true;return Promise.resolve(h);}" +
      "return fetch(location.href,{credentials:\"include\"}).then(function(r){return r.text()}).catch(function(){return h});" +
      "}" +
      "var n=0;" +
      "function retry(){if(n<" + tries + "){n++;setTimeout(go," + gap + ")}else{done(\"\")}}" +
      "function go(){pageHtml().then(function(h){" +
      "var p=/\\/pass_md5\\/[A-Za-z0-9_\\/-]+/.exec(h);" +
      "var t=/token=([A-Za-z0-9]+)/.exec(h);" +
      "if(!p||!t){retry();return}" +
      "fetch(location.origin+p[0],{credentials:\"include\"})" +
      ".then(function(r){return r.text()})" +
      ".then(function(b){b=b.replace(/\\s+/g,\"\");" +
      "if(b.indexOf(\"http\")!==0){done(\"\");return}" +
      "done(b+rnd(10)+\".mp4?token=\"+t[1]+\"&expiry=\"+Date.now())})" +
      ".catch(function(){done(\"\")})" +
      "}).catch(function(){retry()})}" +
      "go();" +
      "})();";
    let stream = "";
    try {
      stream = safeString(await evaluateJavascriptViaWebview(embedUrl, {}, [script], budget));
    } catch (e) {
      console.log("nekopoi: WebView Dood gagal: " + e);
      return [];
    }
    if (!/^https?:\/\/\S+$/i.test(stream)) return [];
    return [nekopoiDoodVideo(stream, embedUrl)];
  }

  /**
   * One iframe per stream tab. The page also carries ad iframes earlier in the
   * body, so the player container is the only place to look — a bare
   * `iframe[src]` scan would hand the ad server to the extractors.
   */
  embedsOf(doc) {
    const labels = {};
    const tabs = doc.select("#nk-player-tabs a[href]") || [];
    for (let i = 0; i < tabs.length; i++) {
      const target = safeString(tabs[i].attr("href")).replace(/^#/, "");
      if (target) labels[target] = cleanText(tabs[i].text);
    }

    const out = [];
    const frames = doc.select("#nk-player .nk-player-frame") || [];
    for (let i = 0; i < frames.length; i++) {
      const id = safeString(frames[i].attr("id"));
      const src = safeString(frames[i].selectFirst("iframe").attr("src"));
      if (!src) continue;
      out.push({
        url: reviveMirror(this.resolve(decodeEntities(src))),
        server: labels[id] || ("Server " + (i + 1)),
      });
    }
    if (out.length) return out;

    // Tema lama: satu iframe player tanpa tab.
    const legacy = doc.select("#player iframe[src], .player iframe[src]") || [];
    for (let i = 0; i < legacy.length; i++) {
      const src = safeString(legacy[i].attr("src"));
      if (!src) continue;
      out.push({ url: reviveMirror(this.resolve(decodeEntities(src))), server: "Server " + (i + 1) });
    }
    return out;
  }

  // -------------------------------------------------------- configuration

  getFilterList() {
    const options = [{ type_name: "SelectOption", name: "Semua", value: "" }];
    for (let i = 0; i < NEKOPOI_CATEGORIES.length; i++) {
      options.push({
        type_name: "SelectOption",
        name: NEKOPOI_CATEGORIES[i][0],
        value: NEKOPOI_CATEGORIES[i][1],
      });
    }
    for (let i = 0; i < NEKOPOI_GENRES.length; i++) {
      options.push({
        type_name: "SelectOption",
        name: NEKOPOI_GENRES[i][0],
        value: "/genres/" + NEKOPOI_GENRES[i][1] + "/",
      });
    }
    return [{
      type_name: "SelectFilter",
      type: "kategori",
      name: "Kategori",
      state: 0,
      values: options,
    }];
  }

  getSourcePreferences() {
    return this.basePreferences(NEKOPOI_SERVERS);
  }
}

/** Series links are `/hentai/<slug>/`; posts are everything else. */
function seriesHref(anchor) {
  const href = safeString(anchor.attr("href") || anchor.getHref);
  if (!href) return "";
  return href.indexOf("/hentai/") !== -1 ? href : "";
}

/** `background-image: url('…')` -> "…". The theme puts every thumb inline. */
function backgroundUrl(style) {
  const m = /url\(\s*['"]?([^'")]+)['"]?\s*\)/i.exec(safeString(style));
  return m ? cleanText(m[1]) : "";
}

/** The ticker anchors carry their thumbnail inside the tooltip markup. */
function tooltipImage(attribute) {
  const html = String(attribute == null ? "" : attribute)
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'");
  const m = /<img[^>]+src=["']([^"']+)["']/i.exec(html);
  return m ? m[1] : "";
}

/** `<meta property="og:x" content="…">`, or "". */
function metaContent(doc, property) {
  const element = doc.selectFirst("meta[property='" + property + "']") ||
    doc.selectFirst("meta[name='" + property + "']");
  return element ? decodeEntities(safeString(element.attr("content"))) : "";
}

/** { "judul jepang": "…", "status": "Completed", … } from the meta list. */
function metaMap(doc) {
  const items = doc.select(".nk-series-meta-list li") || [];
  const out = {};
  for (let i = 0; i < items.length; i++) {
    const text = cleanText(items[i].text);
    const colon = text.indexOf(":");
    if (colon <= 0) continue;
    const key = cleanText(text.substring(0, colon)).toLowerCase();
    out[key] = cleanText(text.substring(colon + 1));
  }
  return out;
}

/** The theme's pagination block; "Selanjutnya" is an `a.next`. */
function nekopoiHasNext(doc) {
  return hasNextPage(doc, [
    "nav.navigation.pagination a.next",
    "a.next.page-numbers",
    "#nav-below a.next",
  ]);
}

/**
 * Mangayomi only downloads HLS when `url` or `originalUrl` ends in ".m3u8".
 * Streampoi's (streamruby) signed playlists end in `.m3u8?t=<token>&...`, so
 * Server 3 episodes, which often are the only server that plays from Indonesia,
 * could not be downloaded. The app always fetches `url`, and reads
 * `originalUrl` only for local playback, so `url` stays the signed address and
 * `originalUrl` gets the same address without its query. That address is never
 * fetched. DoodStream URLs already end in `.mp4` before their query and are
 * left alone.
 */
function nekopoiHlsDownloadHint(url, fallback) {
  const value = safeString(url);
  if (/\.m3u8?$/i.test(value)) return fallback;
  const bare = value.replace(/[?#].*$/, "");
  return /\.m3u8?$/i.test(bare) ? bare : fallback;
}
