#!/usr/bin/env node
/**
 * Live check of a Seanime manifest: search -> episodes -> servers, against the
 * real site, through the Seanime runtime mock.
 *
 *   node scripts/test-harness/seanime-live.js [manifest-id] [query]
 *
 * Defaults: kr42-otakudesu, "Sousou no Frieren".
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { createSeanimeProvider } = require("./seanime-runtime");
const { liveTransport } = require("./transport");

async function main() {
  const id = process.argv[2] || "kr42-otakudesu";
  const query = process.argv[3] || "Sousou no Frieren";
  const manifestPath = path.join(__dirname, "..", "..", "seanime", id + ".json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const live = liveTransport();
  const { provider, logs } = createSeanimeProvider({
    payload: manifest.payload,
    transport: live.transport,
  });

  const settings = provider.getSettings();
  console.log("settings:", JSON.stringify(settings));

  const results = await provider.search({
    query,
    dub: false,
    media: { id: 0, romajiTitle: query, englishTitle: "", synonyms: [], isAdult: false },
  });
  console.log(`search "${query}": ${results.length} hasil`);
  results.slice(0, 5).forEach((r) => console.log("  -", r.title, "|", r.id));
  if (!results.length) throw new Error("search kosong");

  const episodes = await provider.findEpisodes(results[0].id);
  console.log(`episodes: ${episodes.length} (nomor ${episodes[0].number}..${episodes[episodes.length - 1].number})`);
  console.log("  pertama:", JSON.stringify(episodes[0]));

  const server = await provider.findEpisodeServer(episodes[0], "default");
  console.log(`server default: ${server.server}, headers ${JSON.stringify(server.headers)}`);
  server.videoSources.forEach((v) => console.log(`  - ${v.quality} [${v.type}] ${v.url.slice(0, 100)}`));
  if (!server.videoSources.length) throw new Error("tidak ada video");

  // Every server that resolved, to show what Seanime's server picker gets.
  const videos = await provider.videosOf(episodes[0].id);
  const names = Array.from(new Set(videos.map((v) => v.server)));
  console.log("server tersedia:", names.join(", "));

  // The first source must actually answer with the headers Seanime will send.
  const first = server.videoSources[0];
  const res = await fetch(first.url, { headers: server.headers, redirect: "follow" });
  const head = (await res.text()).slice(0, 60).replace(/\s+/g, " ");
  console.log(`cek video pertama: HTTP ${res.status} ${res.headers.get("content-type")} ${head}`);
  if (res.status >= 400) throw new Error("video pertama menolak permintaan");

  const errors = logs.filter((l) => l.level === "error");
  if (errors.length) console.log("log error:", errors.map((l) => l.message).join("\n"));
}

main().catch((e) => {
  console.error("GAGAL:", e && e.stack ? e.stack : e);
  process.exit(1);
});
