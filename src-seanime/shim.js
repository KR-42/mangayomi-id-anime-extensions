// ---------------------------------------------------------------------------
// Seanime shim: the slice of the Mangayomi JavaScript runtime this repo's
// sources use (MProvider, Client, Document/Element, SharedPreferences, a few
// native helpers), rebuilt on Seanime's extension APIs (fetch, LoadDoc).
//
// Placed before the built Mangayomi source in a Seanime payload by
// scripts/build-seanime.js. Never part of the Mangayomi/AnymeX builds.
// ---------------------------------------------------------------------------

// Preference defaults, filled from getSourcePreferences() by the adapter once
// the extension exists (the app does the same).
var SEA_PREF_DEFAULTS = {};
var SEA_PREF_STRINGS = {};

/** Value the user typed in the Seanime extension settings, or "". */
function seaUserPreference(key) {
  try {
    if (typeof $getUserPreference !== "function") return "";
    var value = $getUserPreference(key);
    return value === undefined || value === null ? "" : String(value).trim();
  } catch (e) {
    return "";
  }
}

class MProvider {
  get source() {
    return mangayomiSources[0];
  }
}

class SharedPreferences {
  get(key) {
    var user = seaUserPreference(key);
    if (user) return user;
    if (Object.prototype.hasOwnProperty.call(SEA_PREF_DEFAULTS, key)) {
      return SEA_PREF_DEFAULTS[key];
    }
    throw new Error('Preference "' + key + '" was not found');
  }

  getString(key, defaultValue) {
    if (!Object.prototype.hasOwnProperty.call(SEA_PREF_STRINGS, key)) {
      SEA_PREF_STRINGS[key] = defaultValue;
    }
    return SEA_PREF_STRINGS[key];
  }

  setString(key, value) {
    SEA_PREF_STRINGS[key] = value;
  }
}

// ------------------------------------------------------------------ Client

class Client {
  constructor(options) {
    this.options = options || {};
  }

  async request(method, url, headers, body) {
    var sendHeaders = headers || {};
    var options = { method: method, headers: sendHeaders };
    if (body !== undefined && body !== null) {
      var contentType = "";
      Object.keys(sendHeaders).forEach(function (key) {
        if (key.toLowerCase() === "content-type") contentType = String(sendHeaders[key]);
      });
      // Mangayomi JSON-encodes the body itself for JSON requests; sources rely on it.
      options.body = contentType.indexOf("application/json") !== -1
        ? JSON.stringify(body)
        : typeof body === "string" ? body : JSON.stringify(body);
    }
    if (this.options.followRedirects === false) options.redirect = "manual";
    var seconds = Number(this.options.timeout);
    if (seconds > 0) options.timeout = seconds;

    var res = await fetch(url, options);
    var text = "";
    try {
      text = res.text();
    } catch (e) {
      text = "";
    }
    // Sources read both `location` and `Location`; keep both spellings.
    var out = {};
    var raw = res.headers || {};
    Object.keys(raw).forEach(function (key) {
      out[key] = raw[key];
      out[key.toLowerCase()] = raw[key];
    });
    var cookies = res.rawHeaders && (res.rawHeaders["Set-Cookie"] || res.rawHeaders["set-cookie"]);
    if (cookies && cookies.length) out["set-cookie"] = cookies.join(", ");
    return { url: res.url || url, statusCode: res.status, headers: out, body: text };
  }

  head(url, headers) { return this.request("HEAD", url, headers); }
  get(url, headers) { return this.request("GET", url, headers); }
  post(url, headers, body) { return this.request("POST", url, headers, body); }
  put(url, headers, body) { return this.request("PUT", url, headers, body); }
  delete(url, headers, body) { return this.request("DELETE", url, headers, body); }
  patch(url, headers, body) { return this.request("PATCH", url, headers, body); }
}

// ------------------------------------------------------- Document/Element

function seaList(selection) {
  if (!selection || selection.length() === 0) return [];
  var out = selection.map(function (i, el) { return new Element(el); });
  return Array.prototype.slice.call(out);
}

/** Wraps one DocSelection; an empty one answers "" everywhere, like the app. */
class Element {
  constructor(selection) {
    this.sel = selection && selection.length() > 0 ? selection.first() : null;
  }

  get text() { return this.sel ? String(this.sel.text()).trim() : ""; }
  get innerHtml() { return this.sel ? String(this.sel.html() || "") : ""; }

  get outerHtml() {
    if (!this.sel) return "";
    var attrs = this.sel.attrs() || {};
    var parts = Object.keys(attrs).map(function (k) {
      return " " + k + '="' + String(attrs[k]).replace(/"/g, "&quot;") + '"';
    });
    return "<el" + parts.join("") + ">" + this.innerHtml + "</el>";
  }

  get className() { return this.attr("class"); }
  get getSrc() { return this.attr("src"); }
  get getHref() { return this.attr("href"); }
  get getImg() { return this.attr("img"); }
  get getDataSrc() { return this.attr("data-src"); }
  get children() { return this.sel ? seaList(this.sel.children()) : []; }
  get nextElementSibling() { return new Element(this.sel ? this.sel.next() : null); }
  get previousElementSibling() { return new Element(this.sel ? this.sel.prev() : null); }

  attr(name) {
    if (!this.sel) return "";
    var value = this.sel.attr(name);
    return value === undefined || value === null ? "" : String(value);
  }

  hasAttr(name) {
    if (!this.sel) return false;
    var value = this.sel.attr(name);
    return value !== undefined && value !== null;
  }

  select(css) { return this.sel ? seaList(this.sel.find(css)) : []; }
  selectFirst(css) { return new Element(this.sel ? this.sel.find(css) : null); }
  getElementsByTagName(name) { return this.select(name); }
  getElementsByClassName(name) { return this.select("." + name); }
}

class Document {
  constructor(html) {
    this.$ = LoadDoc(String(html || ""));
  }

  get text() { return new Element(this.$("body")).text; }
  get body() { return new Element(this.$("body")); }
  get head() { return new Element(this.$("head")); }
  get documentElement() { return new Element(this.$("html")); }
  get outerHtml() { return "<html>" + new Element(this.$("html")).innerHtml + "</html>"; }

  select(css) { return seaList(this.$(css)); }
  selectFirst(css) { return new Element(this.$(css)); }
  getElementById(id) { return new Element(this.$("#" + id)); }
  getElementsByTagName(name) { return this.select(name); }
  getElementsByClassName(name) { return this.select("." + name); }
  attr(name) { return new Element(this.$("html")).attr(name); }
}

// --------------------------------------------------------- native helpers

/** Dean Edwards p,a,c,k,e,d unpacker, without evaluating the packed code. */
function unpackJs(packed) {
  var m = /\}\s*\(\s*'([\s\S]*?)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'([\s\S]*?)'\.split\(\s*'\|'\s*\)/.exec(
    String(packed || ""),
  );
  if (!m) return "";
  var payload = m[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
  var radix = parseInt(m[2], 10);
  var count = parseInt(m[3], 10);
  var words = m[4].split("|");
  function encode(n) {
    var head = n < radix ? "" : encode(Math.floor(n / radix));
    var rest = n % radix;
    return head + (rest > 35 ? String.fromCharCode(rest + 29) : rest.toString(36));
  }
  var dict = {};
  while (count--) dict[encode(count)] = words[count] || encode(count);
  return payload.replace(/\b\w+\b/g, function (word) {
    return Object.prototype.hasOwnProperty.call(dict, word) ? dict[word] : word;
  });
}

function unpackJsAndCombine(scriptBlock) {
  var input = String(scriptBlock || "");
  var parts = [input];
  var re = /eval\(function\(p,a,c,k,e,[a-z]\)[\s\S]*?\.split\(['"]\|['"]\)\)\)/gi;
  var match;
  while ((match = re.exec(input)) !== null) {
    var unpacked = unpackJs(match[0]);
    if (unpacked) parts.push(unpacked);
  }
  return parts.join("\n");
}

function createHlsProxyUrl(url) { return String(url || ""); }
function evaluateJavascriptViaWebview() { return ""; }

function seaUnavailable(name) {
  return function () {
    throw new Error(name + " tidak tersedia di Seanime");
  };
}
var cryptoHandler = seaUnavailable("cryptoHandler");
var encryptAESCryptoJS = seaUnavailable("encryptAESCryptoJS");
var decryptAESCryptoJS = seaUnavailable("decryptAESCryptoJS");
var decryptAESGCM = seaUnavailable("decryptAESGCM");
var deobfuscateJsPassword = seaUnavailable("deobfuscateJsPassword");
var parseDates = seaUnavailable("parseDates");

// Mangayomi's native (Dart) extractors do not exist in Seanime. Answering []
// lets extractByHost fall through to this repo's own JS extractors.
function seaNoExtractor(name) {
  return async function () {
    console.log(name + ": ekstraktor bawaan Mangayomi tidak tersedia di Seanime");
    return [];
  };
}
var sibnetExtractor = seaNoExtractor("sibnet");
var myTvExtractor = seaNoExtractor("mytv");
var okruExtractor = seaNoExtractor("okru");
var voeExtractor = seaNoExtractor("voe");
var vidBomExtractor = seaNoExtractor("vidbom");
var streamlareExtractor = seaNoExtractor("streamlare");
var sendVidExtractor = seaNoExtractor("sendvid");
var yourUploadExtractor = seaNoExtractor("yourupload");
var gogoCdnExtractor = seaNoExtractor("gogocdn");
var doodExtractor = seaNoExtractor("dood");
var streamTapeExtractor = seaNoExtractor("streamtape");
var mp4UploadExtractor = seaNoExtractor("mp4upload");
var streamWishExtractor = seaNoExtractor("streamwish");
var filemoonExtractor = seaNoExtractor("filemoon");
