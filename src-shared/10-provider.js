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
