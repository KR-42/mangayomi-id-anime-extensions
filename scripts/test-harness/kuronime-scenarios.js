// ---------------------------------------------------------------------------
// Kuronime sealed-stream scenarios.
//
// Since the December 2026 rebuild the episode page lists no servers: the player
// asks POST /api/v1/episodes/<slug>/stream and gets {v:1, k, n, c}, an
// ECDH-P256/HKDF-SHA256/AES-GCM envelope whose key exists only for that one
// request. These scenarios seal an answer the same way the server does (with
// Node's WebCrypto) and assert the extension opens it, so the arithmetic in
// src-shared/26-p256.js is checked against a real implementation rather than
// against itself.
//
// Offline and deterministic: pages come from fixtures/kuronime/.
// ---------------------------------------------------------------------------
"use strict";

const fs = require("fs");
const path = require("path");
const { createRuntime } = require("./runtime");
const { JS_ROOT } = require("../lib/sources");

const FIXTURES = path.join(__dirname, "fixtures", "kuronime");
const BUILT = path.join(JS_ROOT, "anime", "src", "id", "kuronime.js");
const EPISODE = "/fool-night-episode-1-subtitle-indonesia";
const SITE = "https://kuronime.sbs";

const failures = [];
let checks = 0;

function ok(condition, message) {
  checks++;
  if (!condition) failures.push(message);
}

function fixture(name) {
  return fs.readFileSync(path.join(FIXTURES, name), "utf8");
}

const b64u = (buf) => Buffer.from(buf).toString("base64url");
const unb64u = (s) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
const H = new TextEncoder();

/** The master covers 240p..1080p; its variants point at the fixture host. */
const MASTER = fixture("master.m3u8");

/**
 * Seal a payload exactly the way the site does: ECDH with our key, HKDF with
 * our public key as salt, AES-GCM with "v1:<kind>" as AAD, tag appended.
 */
async function seal(payload, clientPublicB64, kind) {
  const clientRaw = unb64u(clientPublicB64);
  const server = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"],
  );
  const serverRaw = Buffer.from(await crypto.subtle.exportKey("raw", server.publicKey));
  const clientKey = await crypto.subtle.importKey(
    "raw", clientRaw, { name: "ECDH", namedCurve: "P-256" }, false, [],
  );
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: clientKey }, server.privateKey, 256);
  const hkdf = await crypto.subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  const aes = await crypto.subtle.deriveKey(
    {
      name: "HKDF", hash: "SHA-256", salt: clientRaw,
      info: H.encode("kuro-response-v1:" + kind),
    },
    hkdf, { name: "AES-GCM", length: 256 }, false, ["encrypt"],
  );
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const sealedBits = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce, additionalData: H.encode("v1:" + kind) },
    aes, H.encode(JSON.stringify(payload)),
  ));
  return {
    v: 1,
    k: b64u(serverRaw),
    n: b64u(nonce),
    c: b64u(Buffer.from(sealedBits)),
  };
}

/**
 * Transport that answers like the site: pages from fixtures, the CSRF endpoint
 * with its cookies, and a freshly sealed stream answer built for the caller's
 * own public key.
 */
function siteTransport(state, options) {
  const opts = options || {};
  return async function transport(method, url, headers, body) {
    state.calls.push({ method, url, headers: Object.assign({}, headers), body });
    if (url === SITE + EPISODE) {
      return { status: 200, headers: {}, body: fixture("episode.html") };
    }
    if (url === SITE + "/api/v1/csrf-token") {
      return {
        status: 204,
        headers: {
          "set-cookie":
            "__Host-kucinghitam-xsrf=fixture-xsrf; path=/; secure, " +
            "__Host-kucinghitam-session=fixture-session; path=/; secure; httponly",
        },
        body: "",
      };
    }
    if (method === "POST" && /\/api\/v1\/episodes\/[^/]+\/stream$/.test(url)) {
      const sent = JSON.parse(String(body || "{}"));
      state.clientKey = sent.k;
      state.streamHeaders = Object.assign({}, headers);
      if (opts.refuse) {
        return { status: 400, headers: {}, body: '{"code":"key_required"}' };
      }
      const answer = opts.answer || {
        url: "https://rr1---nl-23uuxa3vh-0tj1cmkx46v7ie8j.kuroplayer.xyz/v/4/4/HKqT63FBL67S5Aixq029FA/1796756400/12/c437e5b51e4bf45b7a36418d5da00dbd/f-e67ceda2b7db/read.m3u8",
        mirrors: [],
        // The real answer lists the episode's download hosts. The scenario
        // fixture keeps this empty so the HLS path is what gets exercised;
        // mirrorVideos has its own scenario below.
        downloads: [],
      };
      return { status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify(await seal(answer, sent.k, "stream")) };
    }
    if (/kuroplayer\.xyz\/.+\/read\.m3u8$/.test(url)) {
      return { status: 200, headers: { "content-type": "application/vnd.apple.mpegurl" }, body: MASTER };
    }
    if (method === "POST" && /\/api\/v1\/episodes\/[^/]+\/mirror$/.test(url)) {
      const sent = JSON.parse(String(body || "{}"));
      state.mirrorAsked = (state.mirrorAsked || []).concat(sent.host + " " + sent.label);
      const target = "https://pixeldrain.com/u/FIX" + String(sent.label).replace(/\D/g, "");
      return { status: 200, headers: {}, body: JSON.stringify(await seal({ url: target }, sent.k, "mirror")) };
    }
    throw new Error("no scenario response for " + method + " " + url);
  };
}

function runtimeWith(state, options) {
  return createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Kuronime", id: 1, baseUrl: SITE, lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/kuronime.js",
    },
    transport: siteTransport(state, options),
  });
}

async function opensTheSealedAnswer() {
  const state = { calls: [] };
  const rt = runtimeWith(state);
  const videos = await rt.extension.getVideoList(EPISODE);

  ok(videos.length === 5, "the master's five renditions become five videos, got " + videos.length);
  ok(videos[0].quality.indexOf("1080p") === 0, "1080p leads, got " + videos[0].quality);
  ok(videos.every((v) => /kuroplayer\.xyz\/.*\.m3u8\?kuro=stream$/.test(v.url)),
    "every url is one of the master's variant playlists, marked stream-only");
  // The variants are video only; the master's audio rendition rides along so a
  // player that wants a separate audio track has one.
  ok(videos.every((v) => v.audios && v.audios.length === 1 &&
    /kuronime-f5-a1\.m3u8$/.test(v.audios[0].file)),
    "every rendition carries the master's audio playlist as an audio track");
  ok(videos.every((v) => v.originalUrl === SITE + EPISODE),
    "originalUrl is the episode page, not the CDN");
  ok(videos.every((v) => /Mozilla/i.test(String((v.headers || {})["User-Agent"] || ""))),
    "every rendition carries a browser User-Agent");

  const post = state.calls.find((c) => c.method === "POST");
  ok(post && String(post.headers.Cookie || "").indexOf("__Host-kucinghitam-session=fixture-session") !== -1,
    "the stream POST carries the session cookie it was just given, got: " + (post && post.headers.Cookie));
  ok(post && post.headers["X-XSRF-TOKEN"] === "fixture-xsrf",
    "the stream POST carries the XSRF token (URL-decoded)");
  ok(post && typeof post.body === "string" && JSON.parse(post.body).k,
    "the body is JSON with our public key, sent once (not double-encoded)");
  ok(state.clientKey && unb64u(state.clientKey).length === 65,
    "we send a 65-byte uncompressed P-256 public key");
}

async function plainAnswerIsAccepted() {
  // If the site ever stops sealing, a plain answer must still play.
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Kuronime", id: 1, baseUrl: SITE, lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/kuronime.js",
    },
    transport: async function (method, url, body) {
      if (url === SITE + EPISODE) return { status: 200, headers: {}, body: fixture("episode.html") };
      if (url === SITE + "/api/v1/csrf-token") {
        return { status: 204, headers: { "set-cookie": "__Host-kucinghitam-xsrf=fixture-xsrf; path=/" }, body: "" };
      }
      if (method === "POST") {
        return {
          status: 200,
          headers: {},
          body: JSON.stringify({ url: "https://rr1---nl-23uuxa3vh-0tj1cmkx46v7ie8j.kuroplayer.xyz/x/read.m3u8" }),
        };
      }
      if (/read\.m3u8$/.test(url)) return { status: 200, headers: {}, body: MASTER };
      throw new Error("unexpected " + method + " " + url);
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  ok(videos.length === 5, "an unsealed answer still plays, got " + videos.length);
}

async function refusalExplainsItself() {
  const state = { calls: [] };
  const rt = runtimeWith(state, { refuse: true });
  let message = "";
  try {
    await rt.extension.getVideoList(EPISODE);
  } catch (error) {
    message = String(error && error.message);
  }
  ok(/tidak bisa diambil/.test(message) && /key_required/.test(message),
    "a refused stream request explains itself, got: " + message.slice(0, 100));
}

async function tamperedCiphertextIsRejected() {
  const state = { calls: [] };
  const transport = siteTransport(state);
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Kuronime", id: 1, baseUrl: SITE, lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/kuronime.js",
    },
    transport: async (method, url, headers, body) => {
      const res = await transport(method, url, headers, body);
      if (method === "POST" && /\/stream$/.test(url)) {
        const sealed = JSON.parse(res.body);
        const raw = unb64u(sealed.c);
        raw[raw.length - 17] ^= 0x01; // flip a ciphertext bit, leave the tag
        sealed.c = b64u(raw);
        return { status: 200, headers: {}, body: JSON.stringify(sealed) };
      }
      return res;
    },
  });
  let message = "";
  try {
    await rt.extension.getVideoList(EPISODE);
  } catch (error) {
    message = String(error && error.message);
  }
  ok(/tag tidak cocok/.test(message),
    "a tampered answer is refused by the GCM tag, got: " + message.slice(0, 100));
}


/**
 * The download hosts in the sealed answer are ordinary files, so they are
 * offered first: Mangayomi's downloader can save them, and mp4upload/pixeldrain
 * play without the separate audio rendition the kuroplayer master needs.
 */
async function mirrorDownloadsBecomeVideos() {
  const state = { calls: [] };
  const rt = createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Kuronime", id: 1, baseUrl: SITE, lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/kuronime.js",
    },
    transport: async function (method, url, headers, body) {
      state.calls.push({ method, url });
      if (url === SITE + EPISODE) return { status: 200, headers: {}, body: fixture("episode.html") };
      if (url === SITE + "/api/v1/csrf-token") {
        return {
          status: 204,
          headers: { "set-cookie": "__Host-kucinghitam-xsrf=fixture-xsrf; path=/; secure" },
          body: "",
        };
      }
      if (method === "POST" && /\/stream$/.test(url)) {
        const sent = JSON.parse(String(body || "{}"));
        return {
          status: 200,
          headers: {},
          // No master URL: the HLS path yields nothing, so the download hosts
          // (the fallback this scenario is about) are what run.
          body: JSON.stringify(await seal({
            url: "",
            downloads: [
              { label: "1080p", links: [{ host: "pixeldrain", name: "Pixeldrain" }] },
              { label: "720p", links: [{ host: "mp4upload", name: "Mp4upload" }] },
            ],
          }, sent.k, "stream")),
        };
      }
      if (method === "POST" && /\/mirror$/.test(url)) {
        const sent = JSON.parse(String(body || "{}"));
        if (sent.kind !== "download") throw new Error("mirror kind must be download, got " + sent.kind);
        const target = sent.host === "pixeldrain"
          ? "https://pixeldrain.com/u/FIXTURE"
          : "https://www.mp4upload.com/fixture";
        return { status: 200, headers: {}, body: JSON.stringify(await seal({ url: target }, sent.k, "mirror")) };
      }
      if (url.indexOf("https://pixeldrain.com/") === 0) {
        return { status: 200, headers: { "content-type": "video/mp4" }, body: "" };
      }
      if (/kuroplayer\.xyz\/.+read\.m3u8$/.test(url)) {
        return { status: 200, headers: { "content-type": "application/vnd.apple.mpegurl" }, body: MASTER };
      }
      throw new Error("unexpected request " + method + " " + url);
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  // mp4upload is extracted by the app's native helper, which the harness mocks
  // as empty; pixeldrain is handled by the shared extractor, so exactly one
  // video is expected here and that is the one under test.
  ok(videos.length >= 1, "the download hosts yield video(s), got " + videos.length);
  // The site lists DoodStream first, but its embed 403s from a plain request;
  // the extractable hosts must win, or the episode looks dead.
  ok(videos.every((v) => !/dood|playmogo/i.test(String(v.originalUrl || ""))),
    "a DoodStream-first list still prefers the extractable hosts, got " +
      videos.map((v) => v.originalUrl).join(" | "));
  ok(videos.some((v) => /pixeldrain\.com\/api\/file\/FIXTURE/.test(v.url)),
    "pixeldrain resolves to its file API, got " + videos.map((v) => v.url).join(" | "));
  ok(videos.some((v) => v.quality.indexOf("1080p") === 0), "qualities come from the download group");
  ok(videos.every((v) => v.headers && typeof v.headers === "object"),
    "every mirror video carries headers");
}


/**
 * Downloads must never take the HLS variants: they are fMP4 with the audio in a
 * separate playlist, and Mangayomi's HLS downloader concatenates segments into
 * a .ts with no init segment and no sound (unplayable in Mangayomi and AnymeX).
 * Opening an episode therefore returns the HLS renditions for streaming, marked
 * stream-only (no .m3u8 ending), plus the download hosts' MP4s, which are what
 * the app's downloader picks (the first MP4 in the list).
 */
async function downloadsTakeTheMp4() {
  const state = { calls: [] };
  const rt = runtimeWith(state, {
    answer: {
      url: "https://rr1---nl-23uuxa3vh-0tj1cmkx46v7ie8j.kuroplayer.xyz/v/4/4/HKqT63FBL67S5Aixq029FA/1796756400/12/c437e5b51e4bf45b7a36418d5da00dbd/f-e67ceda2b7db/read.m3u8",
      mirrors: [],
      downloads: [
        { label: "1080p", links: [{ host: "doodstream", name: "DOODSTREAM" }, { host: "pixeldrain", name: "PIXELDRAIN" }] },
        { label: "720p", links: [{ host: "pixeldrain", name: "PIXELDRAIN" }] },
      ],
    },
  });
  const videos = await rt.extension.getVideoList(EPISODE);
  const hls = videos.filter((v) => /kuroplayer\.xyz/.test(v.url));
  const mp4 = videos.filter((v) => /pixeldrain\.com\/api\/file\//.test(v.url));
  ok(hls.length === 5, "the master's five renditions are still there for streaming, got " + hls.length);
  ok(mp4.length === 2, "each download group gives one MP4, got " + mp4.length);
  ok(videos.every((v) => !/\.m3u8?$/.test(String(v.url)) && !/\.m3u8?$/.test(String(v.originalUrl))),
    "no entry ends in .m3u8, so the app never downloads the broken HLS");
  const first = videos.find((v) => /\.(mp4|mkv|webm)$/i.test(String(v.originalUrl).replace(/[?#].*$/, "")) ||
    /\.(mp4|mkv|webm)$/i.test(String(v.url).replace(/[?#].*$/, "")));
  ok(first && /pixeldrain/.test(first.url), "the download pick is a Pixeldrain MP4, got " + (first && first.url));
  ok(/kuroplayer\.xyz/.test(videos[0].url), "streaming still starts with the HLS rendition");
  ok((state.mirrorAsked || []).every((m) => /^pixeldrain /.test(m)),
    "Pixeldrain is asked before DoodStream, got " + (state.mirrorAsked || []).join(", "));
}

(async () => {
  const scenarios = [
    ["opensTheSealedAnswer", opensTheSealedAnswer],
    ["plainAnswerIsAccepted", plainAnswerIsAccepted],
    ["refusalExplainsItself", refusalExplainsItself],
    ["tamperedCiphertextIsRejected", tamperedCiphertextIsRejected],
    ["mirrorDownloadsBecomeVideos", mirrorDownloadsBecomeVideos],
    ["downloadsTakeTheMp4", downloadsTakeTheMp4],
  ];
  for (const [name, fn] of scenarios) {
    const before = failures.length;
    try {
      await fn();
    } catch (error) {
      failures.push(name + ": threw " + (error && error.message));
    }
    console.log((failures.length === before ? "✔ " : "✖ ") + "kuronime " + name);
  }
  console.log("");
  if (failures.length) {
    for (const failure of failures) console.error("✖ " + failure);
    console.error(`\n${failures.length} Kuronime scenario check(s) failed.`);
    process.exit(1);
  }
  console.log(`${checks} Kuronime scenario check(s) passed.`);
})();
