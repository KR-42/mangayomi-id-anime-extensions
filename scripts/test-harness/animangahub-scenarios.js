#!/usr/bin/env node
"use strict";
// Animangahub behind Cloudflare: when the app's HTTP client is refused by the
// challenge, the API is read through the app's WebView (a real browser) and
// the rest of the session skips the doomed HTTP attempt.
//
// Offline and deterministic: API bodies come from fixtures/animangahub/, the
// WebView is a stub that records what it was asked to open.

const fs = require("fs");
const path = require("path");
const { createRuntime } = require("./runtime");
const { JS_ROOT } = require("../lib/sources");

const FIXTURES = path.join(__dirname, "fixtures", "animangahub");
const BUILT = path.join(JS_ROOT, "anime", "src", "id", "animangahub.js");
const API = "https://animeindo.cloud/api/anime-indo";

const failures = [];
let checks = 0;

function ok(condition, message) {
  checks++;
  if (!condition) failures.push(message);
}

function fixture(name) {
  return fs.readFileSync(path.join(FIXTURES, name), "utf8");
}

const CHALLENGE = {
  status: 403,
  headers: { "cf-mitigated": "challenge", "content-type": "text/html; charset=UTF-8" },
  body: "<!DOCTYPE html><html><head><title>Just a moment...</title></head><body></body></html>",
};

/**
 * A runtime whose HTTP API answers `apiAnswer(url)` and whose WebView answers
 * `webview(url)`; `state` records both.
 */
function runtimeWith(state, apiAnswer, webview, strings) {
  return createRuntime({
    strings: strings || {},
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Animangahub", id: 1, baseUrl: "https://animeindo.cloud", lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/animangahub.js",
    },
    transport: async function (method, url) {
      state.http.push(url);
      if (url.indexOf(API) === 0) return apiAnswer(url);
      // The shared domain check asks the home page; a challenge there just
      // means "no answer" and keeps the configured domain.
      if (/^https:\/\/animeindo\.cloud\/?$/.test(url)) return CHALLENGE;
      throw new Error("no scenario response for " + method + " " + url);
    },
    globals: {
      evaluateJavascriptViaWebview: async function (url, headers, scripts, time) {
        state.webview.push(url);
        ok(Array.isArray(scripts) && /setResponse/.test(scripts[0] || ""),
          "the WebView gets a script that reports back through setResponse");
        ok(time > 0 && time <= 30, "the WebView read is time-boxed, got " + time);
        return webview(url);
      },
    },
  });
}

/** Refused API -> the same URL read in the WebView; later calls skip HTTP. */
async function challengedApiGoesThroughWebview() {
  const state = { http: [], webview: [] };
  const rt = runtimeWith(state, () => CHALLENGE, (url) => {
    if (/\/home$/.test(url)) return fixture("home.json");
    if (/\/ongoing\?page=1$/.test(url)) return fixture("ongoing.json");
    return "";
  });
  const popular = await rt.extension.getPopular(1);
  ok(popular.list.length > 0, "the refused API still yields the popular list, got " + popular.list.length);
  ok(state.webview.length === 1 && state.webview[0] === API + "/ongoing?page=1",
    "the API URL itself is what the WebView opens, got " + state.webview.join(" | "));

  const apiHits = state.http.filter((u) => u.indexOf(API) === 0).length;
  await rt.extension.getLatestUpdates(1);
  ok(state.http.filter((u) => u.indexOf(API) === 0).length === apiHits,
    "after one refusal the session goes straight to the WebView, got extra HTTP calls: " +
      state.http.filter((u) => u.indexOf(API) === 0).slice(apiHits).join(" | "));
  ok(state.webview.length === 2, "the second listing is read in the WebView too, got " + state.webview.length);
}

/**
 * The app builds a fresh runtime for every call. The refusal and recent
 * answers must outlive it: the next call skips HTTP, and a repeated read
 * (reopening a series, going back to a list) needs no WebView at all.
 */
async function stateOutlivesTheRuntime() {
  const strings = {};
  const state = { http: [], webview: [] };
  const answers = (url) => {
    if (/\/ongoing\?page=1$/.test(url)) return fixture("ongoing.json");
    if (/\/detail\//.test(url)) return fixture("detail.json");
    return "";
  };
  await runtimeWith(state, () => CHALLENGE, answers, strings).extension.getPopular(1);
  ok(state.webview.length === 1, "the first call reads through the WebView, got " + state.webview.length);

  const before = state.http.filter((u) => u.indexOf(API) === 0).length;
  await runtimeWith(state, () => CHALLENGE, answers, strings).extension.getPopular(1);
  ok(state.webview.length === 1, "the same list again comes from the cache, got " + state.webview.length + " WebView loads");

  const detail = await runtimeWith(state, () => CHALLENGE, answers, strings).extension.getDetail("/anime/fixture");
  ok(detail && detail.name, "the detail still loads in a new runtime");
  ok(state.http.filter((u) => u.indexOf(API) === 0).length === before,
    "a new runtime skips the refused HTTP attempt, got " +
      state.http.filter((u) => u.indexOf(API) === 0).slice(before).join(" | "));
  await runtimeWith(state, () => CHALLENGE, answers, strings).extension.getDetail("/anime/fixture");
  ok(state.webview.length === 2, "reopening the series needs no second WebView load, got " + state.webview.length);

  const cache = JSON.parse(strings.amh_api_cache || "[]");
  ok(cache.length === 2 && cache.every((e) => e.url.indexOf(API) === 0),
    "only API answers are stored, got " + cache.map((e) => e.url).join(" | "));
}

/** An unreadable answer is not stored, so the next call asks again. */
async function brokenAnswersAreNotCached() {
  const strings = {};
  const state = { http: [], webview: [] };
  const rt = () => runtimeWith(state, () => CHALLENGE, () => "{not json", strings);
  await rt().extension.getPopular(1).catch(() => null);
  await rt().extension.getPopular(1).catch(() => null);
  ok(state.webview.length === 2, "a broken answer is fetched again, got " + state.webview.length + " WebView loads");
  ok(!JSON.parse(strings.amh_api_cache || "[]").length, "nothing broken is stored");
}

/** The WebView never reached the JSON: the user is told what to do. */
async function stuckWebviewExplainsItself() {
  const state = { http: [], webview: [] };
  const rt = runtimeWith(state, () => CHALLENGE, () => "");
  let message = "";
  try {
    await rt.extension.getPopular(1);
  } catch (e) {
    message = String((e && e.message) || e);
  }
  ok(/WebView/.test(message) && /Cloudflare/.test(message),
    "a failed WebView read tells the user to open the WebView, got: " + (message || "(no error)"));
}

/** An API that answers normally is read directly, without the WebView. */
async function openApiStaysDirect() {
  const state = { http: [], webview: [] };
  const rt = runtimeWith(state, (url) => {
    if (/\/ongoing\?page=1$/.test(url)) return { status: 200, headers: {}, body: fixture("ongoing.json") };
    throw new Error("unexpected API call " + url);
  }, () => {
    throw new Error("the WebView must not be used when the API answers");
  });
  const popular = await rt.extension.getPopular(1);
  ok(popular.list.length > 0, "the open API yields the popular list");
  ok(state.webview.length === 0, "no WebView when the API answers, got " + state.webview.length);
}

(async () => {
  const scenarios = [
    ["challengedApiGoesThroughWebview", challengedApiGoesThroughWebview],
    ["stuckWebviewExplainsItself", stuckWebviewExplainsItself],
    ["stateOutlivesTheRuntime", stateOutlivesTheRuntime],
    ["brokenAnswersAreNotCached", brokenAnswersAreNotCached],
    ["openApiStaysDirect", openApiStaysDirect],
  ];
  for (const [name, fn] of scenarios) {
    const before = failures.length;
    try {
      await fn();
    } catch (error) {
      failures.push(name + ": threw " + (error && error.message));
    }
    console.log((failures.length === before ? "✔ " : "✖ ") + "animangahub " + name);
  }
  console.log("");
  if (failures.length) {
    for (const failure of failures) console.error("✖ " + failure);
    console.error(`\n${failures.length} Animangahub scenario check(s) failed.`);
    process.exit(1);
  }
  console.log(`${checks} Animangahub scenario check(s) passed.`);
})();
