/**
 * Mock of the Seanime extension runtime (goja), for local testing only.
 *
 * Seanime gives content providers `fetch` (whose response `text()`/`json()`
 * are synchronous), `LoadDoc` (a goquery-backed, jQuery-like selection API),
 * `console` and `$getUserPreference`. This module recreates that surface with
 * linkedom so a payload from scripts/build-seanime.js can be exercised in Node:
 *
 *     const provider = createSeanimeProvider({ payload, transport });
 *     await provider.search({ query: "...", media: {...}, dub: false });
 *
 * Nothing here is shipped to users.
 */
"use strict";

const { parseHTML } = require("linkedom");

/** goquery-like selection over a list of DOM nodes. */
class DocSelection {
  constructor(nodes) {
    this.nodes = nodes.filter(Boolean);
  }

  length() { return this.nodes.length; }
  first() { return new DocSelection(this.nodes.slice(0, 1)); }
  last() { return new DocSelection(this.nodes.slice(-1)); }
  eq(i) { return new DocSelection([this.nodes[i < 0 ? this.nodes.length + i : i]]); }

  find(css) {
    const out = [];
    for (const node of this.nodes) {
      for (const match of node.querySelectorAll(css)) if (!out.includes(match)) out.push(match);
    }
    return new DocSelection(out);
  }

  children(css) {
    const out = [];
    for (const node of this.nodes) {
      for (const child of node.children || []) if (!css || child.matches(css)) out.push(child);
    }
    return new DocSelection(out);
  }

  next(css) {
    return new DocSelection(this.nodes.map((n) => n.nextElementSibling)
      .filter((n) => n && (!css || n.matches(css))));
  }

  prev(css) {
    return new DocSelection(this.nodes.map((n) => n.previousElementSibling)
      .filter((n) => n && (!css || n.matches(css))));
  }

  text() { return this.nodes.map((n) => n.textContent).join(""); }
  html() { return this.nodes.length ? this.nodes[0].innerHTML : null; }

  attr(name) {
    if (!this.nodes.length) return undefined;
    const value = this.nodes[0].getAttribute(name);
    return value === null ? undefined : value;
  }

  attrs() {
    const out = {};
    if (!this.nodes.length) return out;
    for (const a of this.nodes[0].attributes || []) out[a.name] = a.value;
    return out;
  }

  map(callback) { return this.nodes.map((n, i) => callback(i, new DocSelection([n]))); }
  each(callback) { this.nodes.forEach((n, i) => callback(i, new DocSelection([n]))); return this; }
}

function LoadDoc(html) {
  const { document } = parseHTML(String(html || ""));
  return (css) => new DocSelection(Array.from(document.querySelectorAll(css)));
}

/**
 * Seanime-style fetch over a transport(method, url, headers, body, options)
 * returning {status, headers, body, url?}.
 */
function makeFetch(transport) {
  return async function fetch(url, options) {
    const opts = options || {};
    const method = (opts.method || "GET").toUpperCase();
    const res = await transport(method, url, opts.headers || {}, opts.body, {
      followRedirects: opts.redirect !== "manual",
      timeout: opts.timeout,
    });
    if (!res) throw new Error("No response for " + method + " " + url);
    const status = res.status === undefined ? 200 : res.status;
    const headers = res.headers || {};
    const body = res.body === undefined ? "" : String(res.body);
    const cookies = headers["set-cookie"] ? String(headers["set-cookie"]).split(/,\s*(?=[^;,]+=)/) : [];
    return {
      status,
      statusText: "",
      ok: status >= 200 && status < 300,
      url: res.url || url,
      headers,
      rawHeaders: cookies.length ? { "Set-Cookie": cookies } : {},
      text: () => body,
      json: () => JSON.parse(body),
    };
  };
}

/**
 * Build a Provider from a Seanime payload.
 *
 * @param {object} options
 * @param {string} options.payload       the manifest's payload string
 * @param {function} options.transport   (method, url, headers, body, opts) => response
 * @param {object} [options.userConfig]  values for $getUserPreference
 * @returns {{ provider: object, logs: Array }}
 */
function createSeanimeProvider(options) {
  const logs = [];
  const userConfig = options.userConfig || {};
  const sandbox = {
    fetch: makeFetch(options.transport),
    LoadDoc,
    $getUserPreference: (key) => userConfig[key],
    console: {
      log: (...args) => logs.push({ level: "log", message: args.join(" ") }),
      warn: (...args) => logs.push({ level: "warn", message: args.join(" ") }),
      error: (...args) => logs.push({ level: "error", message: args.join(" ") }),
    },
    // Not in Seanime's runtime: keep Node globals out of the payload.
    require: undefined,
    process: undefined,
    module: undefined,
    exports: undefined,
    Buffer: undefined,
  };
  const names = Object.keys(sandbox);
  const factory = new Function(...names, `${options.payload}\n;return new Provider();`);
  return { provider: factory(...names.map((n) => sandbox[n])), logs };
}

module.exports = { createSeanimeProvider, LoadDoc, DocSelection };
