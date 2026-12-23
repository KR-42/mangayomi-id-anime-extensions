// ---------------------------------------------------------------------------
// Doronime download-chain scenarios.
//
// Doronime has no player: getVideoList has to walk the site's own download
// chain (/download?id= -> POST /safelink -> /go/<n> -> Google Drive). That
// chain depends on response headers (Set-Cookie, Location) the plain fixture
// transport cannot replay, so these scenarios drive the built extension
// against a hand-written transport and assert each hop. The fixture run still
// covers listings, search, detail and episode extraction.
//
// Live findings pinned here (8 Dec 2026):
//   - POST /safelink needs uuid + doronime_session cookies AND the inline CSRF
//     token; any of them missing answers 404 {"message":"Link tidak valid"}.
//   - /go/<n> is authorised by the session cookie plus the download page as
//     Referer; without either it 302s back to the home page.
//   - Google Drive answers 206 application/octet-stream for browser and
//     ExoPlayer UAs, but serves the virus-scan HTML to Lavf/VLC, so every media
//     entry must carry an explicit User-Agent.
// ---------------------------------------------------------------------------
"use strict";

const fs = require("fs");
const path = require("path");
const { createRuntime } = require("./runtime");
const { JS_ROOT } = require("../lib/sources");

const BUILT = path.join(JS_ROOT, "anime", "src", "id", "doronime.js");
const EPISODE = "/anime/4-tukang-ngibul/episode-1";

const failures = [];
let checks = 0;

function ok(condition, message) {
  checks++;
  if (!condition) failures.push(message);
}

const DOWNLOAD_PAGE = [
  "<!doctype html><html><head>",
  '<meta name="csrf-token" content="fixture-csrf-token">',
  "</head><body>",
  '<button id="SafelinkChecker" data-url="https://doronime.id/safelink" data-id="enc-id">',
  "</body></html>",
].join("");

const SAFELINK_OK =
  '{"message":"Menuju Link","data":{"url":"https://doronime.id/go/fixture1"}}';
const SAFELINK_GATE =
  '{"message":"Menuju Link","data":{"url":"https://doronime.id/go/gate1"}}';
const SAFELINK_WEIRD =
  '{"message":"Menuju Link","data":{"url":"https://doronime.id/go/weird1"}}';
const ACE_EPISODE =
  '<div id="contentLink"><div class="Download__container"><div class="Download__group">' +
  '<div class="Download__group-title">1080p</div><div class="Download__link">' +
  '<span><a href="https://doronime.id/download?id=gd1"><span class="d-none d-md-block">GDrive</span></a></span>' +
  '<span><a href="https://doronime.id/download?id=ace1"><span class="d-none d-md-block">AceFile</span></a></span>' +
  '</div></div></div></div>';
const SAFELINK_GD1 =
  '{"message":"Menuju Link","data":{"url":"https://doronime.id/go/gd1"}}';
const SAFELINK_ACE1 =
  '{"message":"Menuju Link","data":{"url":"https://doronime.id/go/ace1"}}';
const SAFELINK_MIRROR =
  '{"message":"Menuju Link","data":{"url":"https://doronime.id/go/mirror1"}}';

const SHORTENER_LOCATION =
  "https://pemendek.mekatik.my.id/st/?api=abc&url=" +
  encodeURIComponent("https://drive.google.com/uc?export=download&id=FILEID_1080P");

/** Two qualities on two file formats, both Google Drive. */
function downloadLinks() {
  const mk = (quality, format, id) =>
    '<div class="Download__group"><div class="Download__group-title">' + quality + "</div>" +
    '<div class="Download__link"><span><a href="https://doronime.id/download?id=' + id + '">' +
    '<span class="d-none d-md-block">GDrive</span></a></span></div></div>';
  return [
    '<div class="Content__tabs"><div class="Content__tabs-body"><div id="contentLink" class="Content__link">',
    '<div class="Download__title col-12">Mkv</div>',
    '<div class="Download__container">',
    mk("1080p", "Mkv", "enc1080"),
    mk("720p", "Mkv", "enc720"),
    "</div>",
    '<div class="Download__title col-12">h265</div>',
    '<div class="Download__container">',
    mk("720p", "h265", "ench265"),
    "</div>",
    "</div></div></div>",
  ].join("");
}

/**
 * Transport that enforces the live rules, so the source cannot pass with a
 * chain the real site would reject.
 */
function chainTransport(state) {
  return async function transport(method, url, headers, body, options) {
    const h = headers || {};
    const hasCookie = (name) => String(h.Cookie || "").indexOf(name + "=") !== -1;
    state.calls.push({ method, url, headers: Object.assign({}, h), dart: !!(options && options.useDartHttpClient) });

    if (url === "https://doronime.id" + EPISODE) {
      return { status: 200, headers: {}, body: downloadLinks() };
    }
    if (method === "GET" && url.indexOf("https://doronime.id/download?id=") === 0) {
      // Laravel seeds the session here: uuid, XSRF-TOKEN and the session id.
      return {
        status: 200,
        headers: {
          "set-cookie":
            "uuid=fixture-uuid; Max-Age=7200; path=/; httponly, " +
            "XSRF-TOKEN=fixture-xsrf; Max-Age=7200; path=/, " +
            "doronime_session=fixture-session; Max-Age=7200; path=/; httponly",
        },
        body: DOWNLOAD_PAGE,
      };
    }
    if (method === "POST" && url === "https://doronime.id/safelink") {
      const tokenOk = h["X-CSRF-TOKEN"] === "fixture-csrf-token";
      const cookieOk = hasCookie("uuid") && hasCookie("doronime_session");
      if (!tokenOk || !cookieOk) {
        return { status: 404, headers: {}, body: '{"message":"Link tidak valid"}' };
      }
      return { status: 200, headers: { "content-type": "application/json" }, body: SAFELINK_OK };
    }
    if (method === "GET" && url.indexOf("https://doronime.id/go/") === 0) {
      const refererOk = String(h.Referer || "").indexOf("/download?id=") !== -1;
      const cookieOk = hasCookie("doronime_session");
      return {
        status: 302,
        headers: { location: refererOk && cookieOk ? SHORTENER_LOCATION : "https://doronime.id" },
        body: "",
      };
    }
    if (method === "GET" && url.indexOf("https://drive.usercontent.google.com/download") === 0) {
      const ua = String(h["User-Agent"] || h["user-agent"] || "");
      // Google hands players without a browser identity the virus-scan page,
      // and only a ranged GET returns bytes (HEAD answers HTML too).
      if (!/Mozilla/i.test(ua) || !/^bytes=/.test(String(h.Range || ""))) {
        return { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, body: "<html>" };
      }
      return {
        status: 206,
        headers: {
          "content-type": "application/octet-stream",
          "content-range": "bytes 0-15/1024",
        },
        body: "\u001aE\u00df\u00a3",
      };
    }
    throw new Error("no scenario response for " + method + " " + url);
  };
}

function runtimeWith(state) {
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: chainTransport(state),
  });
  return rt;
}

async function chainProducesPlayableDriveUrls() {
  const state = { calls: [] };
  const rt = runtimeWith(state);
  const videos = await rt.extension.getVideoList(EPISODE);

  ok(videos.length === 3, "three Google Drive files -> three videos, got " + videos.length);
  ok(videos.every((v) => v.url.indexOf("https://drive.usercontent.google.com/download;.mkv?id=") === 0),
    "every url is the direct Drive endpoint with the .mkv suffix Mangayomi's downloader requires");
  ok(videos.every((v) => /[?&]export=download&confirm=t$/.test(v.url)),
    "the direct url carries export=download&confirm=t");
  ok(videos.some((v) => v.quality === "1080p"), "1080p present");
  ok(videos.some((v) => /h265/.test(v.quality)), "the h265 encode is labelled, not merged with Mkv");
  ok(videos.every((v) => /^https:\/\/doronime\.id\/download\?id=/.test(v.originalUrl)),
    "originalUrl stays on the site's download page");
  ok(videos.every((v) => /Mozilla/i.test(String((v.headers || {})["User-Agent"] || ""))),
    "every media entry carries a browser User-Agent (Drive refuses Lavf/VLC)");
  ok(videos.every((v) => v.headers && !v.headers.Referer),
    "media entries carry no Referer: Google Drive serves the virus-scan HTML when one is sent");

  const post = state.calls.find((c) => c.method === "POST");
  ok(post && /doronime_session=/.test(post.headers.Cookie) && /uuid=/.test(post.headers.Cookie),
    "POST /safelink sends the uuid and session cookies it just received");
  ok(post && post.headers["X-CSRF-TOKEN"] === "fixture-csrf-token",
    "POST /safelink sends the inline CSRF token");
  ok(post && post.dart, "the chain uses the Dart HTTP client, whose Set-Cookie is readable");
}

async function headlineOrderFollowsQualityPreference() {
  const state = { calls: [] };
  const rt = runtimeWith(state);
  const videos = await rt.extension.getVideoList(EPISODE);
  ok(videos[0].quality.indexOf("1080p") === 0, "1080p leads by default, got " + videos[0].quality);
}

async function brokenChainExplainsItself() {
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: async function (method, url) {
      if (url === "https://doronime.id" + EPISODE) {
        return { status: 200, headers: {}, body: downloadLinks() };
      }
      if (method === "GET" && url.indexOf("/download?id=") !== -1) {
        return { status: 200, headers: {}, body: "<html>no token here</html>" };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
  });
  let message = "";
  try {
    await rt.extension.getVideoList(EPISODE);
  } catch (error) {
    message = String(error && error.message);
  }
  ok(/tautan unduhan tidak bisa dibuka/.test(message),
    "a refused chain throws the actionable message, got: " + message.slice(0, 80));
}

async function acefileOnlyIsReported() {
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: async function (method, url) {
      if (url === "https://doronime.id" + EPISODE) {
        return {
          status: 200,
          headers: {},
          body: '<div id="contentLink"><div class="Download__container"><div class="Download__group">' +
            '<div class="Download__group-title">720p</div><div class="Download__link">' +
            '<span><a href="https://doronime.id/download?id=ace"><span class="d-none d-md-block">AceFile</span></a></span>' +
            "</div></div></div></div>",
        };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
  });
  let message = "";
  try {
    await rt.extension.getVideoList(EPISODE);
  } catch (error) {
    message = String(error && error.message);
  }
  ok(/tidak ada tautan Google Drive/.test(message) && /AceFile/.test(message),
    "an AceFile-only episode says so instead of failing silently, got: " + message.slice(0, 90));
}


/**
 * Newer links hand off to a JS gate (teknosimple.com -> bahasteknologi.com)
 * instead of a plain ?url= redirect. That gate fingerprints the browser and
 * verifies it with /api/session + /api/verify, so the source must open it in
 * the app's WebView rather than replay it. The stub below answers the way
 * evaluateJavascriptViaWebview does when the gate lands on Drive.
 */
async function jsGateUsesTheAppWebview() {
  const calls = [];
  const webview = [];
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: async function (method, url, headers) {
      calls.push({ method, url });
      if (url === "https://doronime.id" + EPISODE) {
        return {
          status: 200,
          headers: {},
          body: '<div id="contentLink"><div class="Download__container"><div class="Download__group">' +
            '<div class="Download__group-title">1080p</div><div class="Download__link">' +
            '<span><a href="https://doronime.id/download?id=gate1080"><span class="d-none d-md-block">GDrive</span></a></span>' +
            "</div></div></div></div>",
        };
      }
      if (method === "GET" && url === "https://doronime.id/download?id=gate1080") {
        return {
          status: 200,
          headers: { "set-cookie": "uuid=u; path=/, doronime_session=s; path=/; httponly" },
          body: '<meta name="csrf-token" content="tok">',
        };
      }
      if (method === "POST" && url === "https://doronime.id/safelink") {
        return { status: 200, headers: {}, body: SAFELINK_GATE };
      }
      if (method === "GET" && url.indexOf("https://doronime.id/go/") === 0) {
        return { status: 302, headers: { location: "https://teknosimple.com/6t64JC5QAgUX" }, body: "" };
      }
      if (method === "GET" && url.indexOf("https://drive.usercontent.google.com/download") === 0) {
        return { status: 206, headers: { "content-type": "application/octet-stream" }, body: "\u001aE" };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
    globals: {
      evaluateJavascriptViaWebview: async (url, headers, scripts, seconds) => {
        webview.push({ url, seconds });
        return "https://drive.usercontent.google.com/download?id=GATEFILE&export=download&confirm=t";
      },
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  ok(webview.length === 1, "the JS gate is opened in the WebView exactly once, got " + webview.length);
  ok(webview[0] && webview[0].url === "https://teknosimple.com/6t64JC5QAgUX",
    "the WebView gets the shortener alias the chain landed on");
  ok(videos.length === 1 && /GATEFILE/.test(videos[0].url),
    "the address the WebView reports becomes the playable URL, got " + (videos[0] && videos[0].url));
}

async function unknownShortenerIsNotGuessed() {
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: async function (method, url) {
      if (url === "https://doronime.id" + EPISODE) {
        return {
          status: 200,
          headers: {},
          body: '<div id="contentLink"><div class="Download__container"><div class="Download__group">' +
            '<div class="Download__group-title">720p</div><div class="Download__link">' +
            '<span><a href="https://doronime.id/download?id=weird"><span class="d-none d-md-block">GDrive</span></a></span>' +
            "</div></div></div></div>",
        };
      }
      if (method === "GET" && url === "https://doronime.id/download?id=weird") {
        return { status: 200, headers: {}, body: '<meta name="csrf-token" content="tok">' };
      }
      if (method === "POST") return { status: 200, headers: {}, body: SAFELINK_WEIRD };
      if (method === "GET" && url.indexOf("/go/") !== -1) {
        return { status: 302, headers: { location: "https://unknown.example/abc" }, body: "" };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
    globals: {
      evaluateJavascriptViaWebview: async () => {
        throw new Error("must not open an unknown host in the WebView");
      },
    },
  });
  let message = "";
  try {
    await rt.extension.getVideoList(EPISODE);
  } catch (error) {
    message = String(error && error.message);
  }
  ok(/tautan unduhan tidak bisa dibuka/.test(message),
    "an unknown shortener reports the chain error instead of opening a WebView");
}


/**
 * The JS gate shipped to the WebView must actually drive the page: press
 * "Open", then "Next", then "Go to Link", and report the Drive address from the
 * gate's own /api/go answer. This runs the exact script string the extension
 * passes to evaluateJavascriptViaWebview against a fake gate page, so a typo in
 * the selector or the fetch hook fails here instead of on a phone.
 */
async function webviewScriptDrivesTheGate() {
  const state = { calls: [] };
  const rt = runtimeWith(state);
  const source = rt.extension.gateViaWebview.toString();
  const literal = /const script =\s*([\s\S]*?);\n\s*try \{/.exec(source);
  ok(literal, "gateViaWebview still builds its script as a single expression");
  if (!literal) return;
  const text = (0, eval)("(" + literal[1] + ")");

  const page = { phase: "open", calls: [], reported: null };
  const button = {
    textContent: "Open",
    disabled: false,
    offsetParent: {},
    getAttribute() { return null; },
    getClientRects() { return [{ width: 10, height: 10 }]; },
    scrollIntoView() {},
    click() { this.onclick && this.onclick(); },
    dispatchEvent() {},
  };
  const win = {
    open: () => null,
    async fetch(url) {
      page.calls.push(String(url));
      const payload = String(url).indexOf("/api/go") !== -1
        ? { url: "https://drive.usercontent.google.com/download?id=GATE1&export=download&confirm=t" }
        : { target: null };
      return { ok: true, clone() { return this; }, json: async () => payload };
    },
    flutter_inappwebview: { callHandler(name, value) { page.reported = value; } },
  };
  button.onclick = async () => {
    if (page.phase === "open") {
      button.textContent = "Wait... 10s";
      button.disabled = true;
      setTimeout(() => { button.textContent = "Next"; button.disabled = false; page.phase = "next"; }, 20);
    } else if (page.phase === "next") {
      page.phase = "go";
      await win.fetch("https://bahasteknologi.com/api/verify", {});
      button.textContent = "Go to Link";
    } else if (page.phase === "go") {
      await win.fetch("https://bahasteknologi.com/api/go", {});
    }
  };
  const doc = {
    querySelectorAll(sel) {
      return /button|role/.test(sel) && button.offsetParent ? [button] : [];
    },
  };

  const runner = new Function(
    "window", "document", "location", "setInterval", "clearInterval", "setTimeout", "Date", "MouseEvent",
    text,
  );
  runner(win, doc, { href: "https://bahasteknologi.com/alias" }, setInterval, clearInterval,
    setTimeout, Date, class { constructor(type, init) { Object.assign(this, init || {}); } });

  // The script polls every 0.7 s and rate-limits a repeated button to 6 s, so
  // three presses need a little over two cooldowns.
  await new Promise((resolve) => setTimeout(resolve, 14000));

  ok(page.calls.some((u) => u.indexOf("/api/go") !== -1),
    "the script reached /api/go, pressed buttons: " + page.calls.length);
  ok(/GATE1/.test(String(page.reported)),
    "the Drive address from /api/go is reported, got: " + String(page.reported).slice(0, 70));
}


/**
 * The mekatik mirror (drive.mekatik.my.id) serves the file itself with no
 * extension, and it rejects a path suffix with a 307 — unlike Google Drive,
 * which needs `;.mkv` for Mangayomi's download picker. Both hosts must therefore
 * be handled differently in the same run.
 */
async function mirrorHostPlaysWithoutSuffix() {
  const state = { calls: [] };
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: async function (method, url, headers) {
      state.calls.push({ method, url });
      if (url === "https://doronime.id" + EPISODE) {
        return {
          status: 200,
          headers: {},
          body: '<div id="contentLink"><div class="Download__container"><div class="Download__group">' +
            '<div class="Download__group-title">1080p</div><div class="Download__link">' +
            '<span><a href="https://doronime.id/download?id=mirror1080"><span class="d-none d-md-block">GDrive</span></a></span>' +
            "</div></div></div></div>",
        };
      }
      if (method === "GET" && url === "https://doronime.id/download?id=mirror1080") {
        return {
          status: 200,
          headers: { "set-cookie": "uuid=u; path=/, doronime_session=s; path=/; httponly" },
          body: '<meta name="csrf-token" content="tok">',
        };
      }
      if (method === "POST" && url === "https://doronime.id/safelink") {
        return { status: 200, headers: {}, body: SAFELINK_MIRROR };
      }
      if (method === "GET" && url.indexOf("https://doronime.id/go/") === 0) {
        return {
          status: 302,
          headers: {
            location: "https://pemendek.mekatik.my.id/st/?api=x&url=" +
              encodeURIComponent("https://drive.mekatik.my.id/zyyigkvzrzuzzcc"),
          },
          body: "",
        };
      }
      if (method === "GET" && url.indexOf("https://drive.mekatik.my.id/") === 0) {
        // The mirror answers 206 video/matroska; a path suffix would 307.
        const suffixed = /;|%3B/.test(url);
        return suffixed
          ? { status: 307, headers: { "content-type": "text/html" }, body: "<html>" }
          : { status: 206, headers: { "content-type": "video/matroska" }, body: "\u001aE" };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  ok(videos.length === 1, "the mirror link becomes one video, got " + videos.length);
  ok(videos[0] && /^https:\/\/drive\.mekatik\.my\.id\/zyyigkvzrzuzzcc\?x=\.mkv$/.test(videos[0].url),
    "the mirror keeps its bare path and puts the .mkv suffix in the query " +
      "(a path suffix would 307), got " + (videos[0] && videos[0].url));
}


/**
 * AceFile cannot be played on its own (its player asks the visitor to copy the
 * file into their own Drive, which needs an account), but its public
 * `resource_check` names the same Drive file the GDrive entry points at. An
 * AceFile entry is therefore offered as a second server playing that Drive file,
 * and dropped when the id does not resolve.
 */
async function acefileMirrorsTheDriveFile() {
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: async function (method, url, headers, body) {
      if (url === "https://doronime.id" + EPISODE) return { status: 200, headers: {}, body: ACE_EPISODE };
      if (method === "GET" && url.indexOf("https://doronime.id/download?id=") === 0) {
        return { status: 200, headers: { "set-cookie": "uuid=u; path=/, doronime_session=s; path=/" }, body: '<meta name="csrf-token" content="tok">' };
      }
      if (method === "POST" && url === "https://doronime.id/safelink") {
        const ace = String(body || "").indexOf("ace1") !== -1;
        return { status: 200, headers: {}, body: ace ? SAFELINK_ACE1 : SAFELINK_GD1 };
      }
      if (url.indexOf("https://doronime.id/go/ace1") === 0) {
        return { status: 302, headers: { location: "https://pemendek.mekatik.my.id/st/?api=x&url=" + encodeURIComponent("https://acefile.co/f/112399825") }, body: "" };
      }
      if (url.indexOf("https://doronime.id/go/gd1") === 0) {
        // The GDrive route is dead here, so AceFile is the fallback under test.
        return { status: 302, headers: { location: "https://doronime.id" }, body: "" };
      }
      if (url.indexOf("https://doronime.id/go/ace1") === 0) {
        return {
          status: 302,
          headers: {
            location: "https://pemendek.mekatik.my.id/st/?api=x&url=" +
              encodeURIComponent("https://acefile.co/f/112399825"),
          },
          body: "",
        };
      }
      if (url.indexOf("https://acefile.co/service/resource_check/") === 0) {
        return { status: 200, headers: {}, body: '{"code":200,"data":"DRIVEID1"}' };
      }
      if (url.indexOf("https://drive.usercontent.google.com/download") === 0) {
        return { status: 206, headers: { "content-type": "application/octet-stream" }, body: "\u001aE" };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  ok(videos.length === 1, "the AceFile fallback yields one video, got " + videos.length);
  ok(videos.some(function (v) { return v.server === "AceFile"; }),
    "when the GDrive route dies the AceFile entry is offered as its own server");
  // The preference list is what the user sees under "Server yang diutamakan";
  // a server offered in the video list but missing there cannot be ranked.
  const declared = rt.extension.getSourcePreferences()
    .find(function (p) { return p.key === "preferred_server"; });
  const entries = (declared && declared.multiSelectListPreference.entries) || [];
  ok(entries.indexOf("GDrive") !== -1 && entries.indexOf("AceFile") !== -1,
    "both servers are declared in the preference, got: " + entries.join(", "));
  ok(videos.every(function (v) { return v.server && v.server !== ""; }),
    "every video carries a server label, got: " + videos.map(function (v) { return v.server; }).join(","));
  ok(videos.every(function (v) { return /id=DRIVEID1/.test(v.url); }),
    "the AceFile server plays the Drive file it mirrors, got " +
      videos.map(function (v) { return v.url; }).join(" | "));
}

async function acefileWithNoIdIsDropped() {
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    transport: async function (method, url, headers, body) {
      if (url === "https://doronime.id" + EPISODE) return { status: 200, headers: {}, body: ACE_EPISODE };
      if (method === "GET" && url.indexOf("https://doronime.id/download?id=") === 0) {
        return { status: 200, headers: { "set-cookie": "uuid=u; path=/, doronime_session=s; path=/" }, body: '<meta name="csrf-token" content="tok">' };
      }
      if (method === "POST" && url === "https://doronime.id/safelink") {
        const ace = String(body || "").indexOf("ace1") !== -1;
        return { status: 200, headers: {}, body: ace ? SAFELINK_ACE1 : SAFELINK_GD1 };
      }
      if (url.indexOf("https://doronime.id/go/ace1") === 0) {
        return { status: 302, headers: { location: "https://pemendek.mekatik.my.id/st/?api=x&url=" + encodeURIComponent("https://acefile.co/f/112399825") }, body: "" };
      }
      if (url.indexOf("https://doronime.id/go/") === 0) {
        return { status: 302, headers: { location: "https://pemendek.mekatik.my.id/st/?api=x&url=" + encodeURIComponent("https://drive.google.com/uc?export=download&id=DRIVEID1") }, body: "" };
      }
      if (url.indexOf("https://acefile.co/service/resource_check/") === 0) {
        return { status: 200, headers: {}, body: '{"code":404}' };
      }
      if (url.indexOf("https://drive.usercontent.google.com/download") === 0) {
        return { status: 206, headers: { "content-type": "application/octet-stream" }, body: "\u001aE" };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  ok(videos.length === 1 && !videos.some(function (v) { return v.server === "AceFile"; }),
    "an unresolvable AceFile entry is dropped instead of listed broken");
}


/**
 * Some links skip the shortener: /go answers straight with the file host
 * (drive.google.com/uc?... or acefile.co/f/<n>). That is the destination, not a
 * gate, so it plays without any WebView; an AceFile landing resolves through
 * resource_check to the same Drive file.
 */
async function directFileHostIsNotAGate() {
  const webview = [];
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Doronime", id: 441062476, baseUrl: "https://doronime.id", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/doronime.js",
    },
    globals: {
      evaluateJavascriptViaWebview: async function (url) {
        webview.push(url);
        return "";
      },
    },
    transport: async function (method, url, headers) {
      if (url === "https://doronime.id" + EPISODE) {
        return {
          status: 200,
          headers: {},
          body: '<div id="contentLink"><div class="Download__container">' +
            '<div class="Download__group"><div class="Download__group-title">1080p</div><div class="Download__link">' +
            '<span><a href="https://doronime.id/download?id=direct1080"><span class="d-none d-md-block">GDrive</span></a></span>' +
            '</div></div>' +
            '<div class="Download__group"><div class="Download__group-title">720p</div><div class="Download__link">' +
            '<span><a href="https://doronime.id/download?id=direct720"><span class="d-none d-md-block">GDrive</span></a></span>' +
            "</div></div></div></div>",
        };
      }
      if (method === "GET" && url.indexOf("https://doronime.id/download?id=") === 0) {
        return {
          status: 200,
          headers: { "set-cookie": "uuid=u; path=/, doronime_session=s; path=/; httponly" },
          body: '<meta name="csrf-token" content="tok">',
        };
      }
      if (method === "POST" && url === "https://doronime.id/safelink") {
        const which = /Referer/.test(JSON.stringify(headers)) && /direct720/.test(headers.Referer) ? "ace" : "gd";
        return { status: 200, headers: {}, body: '{"message":"Menuju Link","data":{"url":"https://doronime.id/go/' + which + '"}}' };
      }
      if (method === "GET" && url === "https://doronime.id/go/gd") {
        return { status: 302, headers: { location: "https://drive.google.com/uc?export=download&id=DIRECTDRIVE1080" }, body: "" };
      }
      if (method === "GET" && url === "https://doronime.id/go/ace") {
        return { status: 302, headers: { location: "https://acefile.co/f/102682933/doronime-episode-02" }, body: "" };
      }
      if (url.indexOf("https://acefile.co/service/resource_check/102682933/") === 0) {
        return { status: 200, headers: {}, body: '{"code":200,"data":"ACEDRIVE720"}' };
      }
      if (method === "GET" && url.indexOf("https://drive.usercontent.google.com/download") === 0) {
        return { status: 206, headers: { "content-type": "application/octet-stream" }, body: "\u001aE" };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  ok(webview.length === 0, "a direct file host needs no WebView, got " + webview.join(" | "));
  ok(videos.some((v) => /id=DIRECTDRIVE1080&/.test(v.url) && v.quality.indexOf("1080p") === 0),
    "a /go straight to drive.google.com plays as 1080p, got " + videos.map((v) => v.quality + " " + v.url).join(" | "));
  ok(videos.some((v) => /id=ACEDRIVE720&/.test(v.url) && v.quality.indexOf("720p") === 0),
    "a /go straight to acefile.co plays its Drive file as 720p, got " + videos.map((v) => v.quality + " " + v.url).join(" | "));
}

(async () => {
  const scenarios = [
    ["chainProducesPlayableDriveUrls", chainProducesPlayableDriveUrls],
    ["directFileHostIsNotAGate", directFileHostIsNotAGate],
    ["headlineOrderFollowsQualityPreference", headlineOrderFollowsQualityPreference],
    ["brokenChainExplainsItself", brokenChainExplainsItself],
    ["acefileOnlyIsReported", acefileOnlyIsReported],
    ["jsGateUsesTheAppWebview", jsGateUsesTheAppWebview],
    ["unknownShortenerIsNotGuessed", unknownShortenerIsNotGuessed],
    ["webviewScriptDrivesTheGate", webviewScriptDrivesTheGate],
    ["mirrorHostPlaysWithoutSuffix", mirrorHostPlaysWithoutSuffix],
    ["acefileMirrorsTheDriveFile", acefileMirrorsTheDriveFile],
    ["acefileWithNoIdIsDropped", acefileWithNoIdIsDropped],
  ];
  for (const [name, fn] of scenarios) {
    const before = failures.length;
    try {
      await fn();
    } catch (error) {
      failures.push(name + ": threw " + (error && error.message));
    }
    console.log((failures.length === before ? "✔ " : "✖ ") + "doronime " + name);
  }
  console.log("");
  if (failures.length) {
    for (const failure of failures) console.error("✖ " + failure);
    console.error(`\n${failures.length} Doronime scenario check(s) failed.`);
    process.exit(1);
  }
  console.log(`${checks} Doronime scenario check(s) passed.`);
})();
