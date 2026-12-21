// ---------------------------------------------------------------------------
// Domain-following scenarios (src-shared/10-provider.js).
//
// When a site moves, its old domain answers with a 301 to the new one. The
// shared provider asks the configured domain's home page, at most every six
// hours, where it lives now, keeps the answer, and moves every request still
// aimed at the old domain. These scenarios drive a built source (Otaku Desu)
// through a fake transport and check what reaches the network.
//
// Offline and deterministic.
// ---------------------------------------------------------------------------
"use strict";

const fs = require("fs");
const path = require("path");
const { createRuntime } = require("./runtime");
const { JS_ROOT } = require("../lib/sources");

const BUILT = path.join(JS_ROOT, "anime", "src", "id", "otakudesu.js");
const SITE = "https://otakudesu.show";
const NEW = "https://otakudesu.new";

const failures = [];
let checks = 0;

function ok(condition, message) {
  checks++;
  if (!condition) failures.push(message);
}

function eq(actual, expected, message) {
  ok(actual === expected, `${message}\n    expected: ${JSON.stringify(expected)}\n    actual:   ${JSON.stringify(actual)}`);
}

/**
 * A runtime whose home pages answer from `homes` ({origin: response or
 * function}); any other URL answers 200 "ok" and is recorded in state.calls.
 */
function runtimeWith(state, homes, options) {
  const opts = options || {};
  return createRuntime({
    code: fs.readFileSync(BUILT, "utf8"),
    source: {
      name: "Otaku Desu", id: 1, baseUrl: SITE, lang: "id",
      typeSource: "single", itemType: 1, version: "0.0.0", pkgPath: "anime/src/id/otakudesu.js",
    },
    strings: opts.strings,
    preferences: opts.preferences,
    transport: async function (method, url, headers) {
      const origin = (/^https?:\/\/[^/]+/.exec(url) || [""])[0];
      if (url === origin + "/" && Object.prototype.hasOwnProperty.call(homes, origin)) {
        state.probes.push(url);
        const answer = homes[origin];
        return typeof answer === "function" ? answer() : answer;
      }
      state.calls.push({ url, headers: headers || {} });
      return { status: 200, headers: {}, body: "ok" };
    },
  });
}

function redirect(location, status) {
  return { status: status || 301, headers: { location }, body: "" };
}

const HOME = { status: 200, headers: {}, body: "<html></html>" };

async function followsTheSitesNewDomain() {
  const state = { probes: [], calls: [] };
  const strings = {};
  const rt = runtimeWith(state, { [SITE]: redirect(NEW + "/"), [NEW]: HOME }, { strings });
  const ext = rt.extension;
  await ext.client.get(SITE + "/episode/x/?a=1", { Referer: SITE + "/", Accept: "*/*" });
  eq(state.calls.length, 1, "follow: one page request");
  eq(state.calls[0].url, NEW + "/episode/x/?a=1", "follow: an old-domain URL is moved to the new domain");
  eq(state.calls[0].headers.Referer, NEW + "/", "follow: an old-domain Referer is moved too");
  eq(state.calls[0].headers.Accept, "*/*", "follow: other headers are kept");
  eq(ext.getBaseUrl(), NEW, "follow: getBaseUrl() answers the new domain");
  ok(/otakudesu\.new/.test(strings.followed_domain || ""), "follow: the new domain is stored");

  await ext.client.get("https://cdn.example.com/v.mp4", {});
  eq(state.calls[1].url, "https://cdn.example.com/v.mp4", "follow: other hosts are untouched");
  await ext.client.get(SITE + "evil.com/x", {});
  eq(state.calls[2].url, SITE + "evil.com/x", "follow: only a whole origin is moved");
  eq(state.probes.length, 2, "follow: the home pages are asked once per run");

  // A later run reads the stored answer before any request and asks nothing.
  const later = { probes: [], calls: [] };
  const rt2 = runtimeWith(later, { [SITE]: redirect(NEW + "/"), [NEW]: HOME }, { strings });
  eq(rt2.extension.getBaseUrl(), NEW, "remember: a later run starts on the new domain");
  await rt2.extension.client.get(SITE + "/ongoing-anime/", {});
  eq(later.probes.length, 0, "remember: no check within six hours");
  eq(later.calls[0].url, NEW + "/ongoing-anime/", "remember: old links still move");
}

async function followsARedirectChain() {
  const state = { probes: [], calls: [] };
  const mid = "https://otakudesu.mid";
  const rt = runtimeWith(state, { [SITE]: redirect(mid + "/"), [mid]: redirect(NEW + "/", 302), [NEW]: HOME });
  await rt.extension.client.get(SITE + "/", {});
  eq(rt.extension.getBaseUrl(), NEW, "chain: the last domain of the chain is used");
}

async function ignoresRedirectsThatAreNotTheSite() {
  const cases = [
    ["an unrelated host", redirect("https://ads.example.com/landing")],
    ["a path on the same host", redirect(SITE + "/home/", 302)],
    ["a relative path", redirect("/home/", 302)],
    ["plain http", redirect("http://otakudesu.new/")],
    ["a challenge", { status: 403, headers: { "cf-mitigated": "challenge" }, body: "" }],
    ["no answer", () => { throw new Error("network down"); }],
  ];
  for (const [name, answer] of cases) {
    const state = { probes: [], calls: [] };
    const rt = runtimeWith(state, { [SITE]: answer });
    await rt.extension.client.get(SITE + "/x/", {});
    eq(rt.extension.getBaseUrl(), SITE, `ignore ${name}: the configured domain stays`);
    eq(state.calls[0].url, SITE + "/x/", `ignore ${name}: the request is unchanged`);
  }
}

async function returnsWhenTheOldDomainServesAgain() {
  const strings = {
    followed_domain: JSON.stringify({ from: SITE, to: NEW, at: 1 }),
    followed_domain_at: "1",
  };
  const state = { probes: [], calls: [] };
  const rt = runtimeWith(state, { [SITE]: HOME }, { strings });
  eq(rt.extension.getBaseUrl(), NEW, "return: starts on the stored domain");
  await rt.extension.client.get(NEW + "/x/", {});
  eq(rt.extension.getBaseUrl(), SITE, "return: back on the configured domain once it serves again");
  eq(strings.followed_domain, "", "return: the stored domain is cleared");
}

async function aStoredAnswerOnlyAppliesToItsDomain() {
  const strings = {
    followed_domain: JSON.stringify({ from: "https://otakudesu.blog", to: NEW, at: Date.now() }),
    followed_domain_at: String(Date.now()),
  };
  const state = { probes: [], calls: [] };
  const rt = runtimeWith(state, {}, { strings });
  eq(rt.extension.getBaseUrl(), SITE, "scope: another domain's answer is ignored");
}

async function main() {
  const scenarios = {
    followsTheSitesNewDomain,
    followsARedirectChain,
    ignoresRedirectsThatAreNotTheSite,
    returnsWhenTheOldDomainServesAgain,
    aStoredAnswerOnlyAppliesToItsDomain,
  };
  for (const [name, run] of Object.entries(scenarios)) {
    const before = failures.length;
    try {
      await run();
    } catch (error) {
      failures.push(`${name}: threw ${error.stack || error.message}`);
    }
    console.log(`${failures.length === before ? "✔" : "✖"} domain ${name}`);
  }
  console.log("");
  if (failures.length) {
    for (const failure of failures) console.error(`✖ ${failure}`);
    console.error(`\n${failures.length} of ${checks} domain check(s) failed.`);
    process.exit(1);
  }
  console.log(`${checks} domain scenario check(s) passed.`);
}

main();
