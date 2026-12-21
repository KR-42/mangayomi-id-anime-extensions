// ---------------------------------------------------------------------------
// Seanime adapter: the `Provider` class Seanime loads, backed by the
// Mangayomi DefaultExtension built from src/id/. Placed after it in the payload.
//
// Seanime picks the anime from AniList and asks the provider to find it on the
// site by title, so there are no listing tabs here: search -> episodes ->
// servers only.
// ---------------------------------------------------------------------------

var SEA_VIDEO_TTL_MS = 10 * 60 * 1000;

class Provider {
  constructor() {
    this._ext = null;
    this._videos = {};
  }

  ext() {
    if (this._ext) return this._ext;
    var ext = new DefaultExtension();
    var prefs = [];
    try {
      prefs = ext.getSourcePreferences() || [];
    } catch (e) {
      prefs = [];
    }
    for (var i = 0; i < prefs.length; i++) {
      var entry = prefs[i] || {};
      if (!entry.key) continue;
      var value;
      if (entry.editTextPreference) value = entry.editTextPreference.value || "";
      else if (entry.listPreference) {
        var list = entry.listPreference;
        value = list.entryValues ? list.entryValues[list.value || 0] : "";
      } else if (entry.switchPreferenceCompat) value = !!entry.switchPreferenceCompat.value;
      else if (entry.checkBoxPreference) value = !!entry.checkBoxPreference.value;
      else if (entry.multiSelectListPreference) value = entry.multiSelectListPreference.values || [];
      SEA_PREF_DEFAULTS[entry.key] = value;
    }
    this._ext = ext;
    return ext;
  }

  getSettings() {
    var servers = [];
    try {
      var prefs = this.ext().getSourcePreferences() || [];
      for (var i = 0; i < prefs.length; i++) {
        if (prefs[i].key === "preferred_server" && prefs[i].multiSelectListPreference) {
          servers = prefs[i].multiSelectListPreference.entryValues || [];
        }
      }
    } catch (e) {
      servers = [];
    }
    return { episodeServers: servers.length ? servers.slice() : ["default"], supportsDub: false };
  }

  async search(opts) {
    var ext = this.ext();
    var queries = seaSearchQueries(opts);
    for (var i = 0; i < queries.length; i++) {
      var page = null;
      try {
        page = await ext.search(queries[i], 1, []);
      } catch (e) {
        console.log("search gagal untuk \"" + queries[i] + "\": " + e);
      }
      var list = (page && page.list) || [];
      if (!list.length) continue;
      return list.map(function (item) {
        return { id: item.link, title: item.name, url: ext.resolve(item.link), subOrDub: "sub" };
      });
    }
    return [];
  }

  async findEpisodes(id) {
    var ext = this.ext();
    var detail = await ext.getDetail(id);
    var episodes = (detail && detail.episodes) || [];
    var out = [];
    var seen = {};
    for (var i = 0; i < episodes.length; i++) {
      var ep = episodes[i];
      var number = seaEpisodeNumber(ep.name, episodes.length);
      // Seanime only maps whole-numbered episodes (no 12.5 specials).
      if (number === null || seen[number]) continue;
      seen[number] = true;
      out.push({ id: ep.url, number: number, url: ext.resolve(ep.url), title: ep.name });
    }
    if (!out.length) throw new Error("Tidak ada episode yang ditemukan.");
    out.sort(function (a, b) { return a.number - b.number; });
    return out;
  }

  async findEpisodeServer(episode, server) {
    var videos = await this.videosOf(episode.id);
    if (!videos.length) throw new Error("Tidak ada video yang bisa diputar untuk episode ini.");

    var wanted = !server || server === "default" ? videos[0].server : server;
    var chosen = videos.filter(function (v) {
      return String(v.server || "").toLowerCase() === String(wanted).toLowerCase();
    });
    if (!chosen.length) throw new Error("Server " + server + " tidak tersedia untuk episode ini.");

    var used = {};
    var sources = chosen.map(function (v) {
      var label = resolutionOf(v.quality) || safeString(v.quality) || "auto";
      var unique = label;
      for (var n = 2; used[unique]; n++) unique = label + " #" + n;
      used[unique] = true;
      return {
        url: v.url,
        type: seaVideoType(v.url),
        quality: unique,
        subtitles: (v.subtitles || []).map(function (s, idx) {
          return {
            id: String(idx),
            url: s.file || s.url || "",
            language: s.label || "id",
            isDefault: idx === 0,
          };
        }),
      };
    });

    return { server: chosen[0].server, headers: seaPlaybackHeaders(chosen[0].headers), videoSources: sources };
  }

  /** Every server is resolved in one go; cache it so switching servers is instant. */
  async videosOf(episodeId) {
    var cached = this._videos[episodeId];
    if (cached && Date.now() - cached.at < SEA_VIDEO_TTL_MS) return cached.videos;
    var videos = (await this.ext().getVideoList(episodeId)) || [];
    this._videos[episodeId] = { at: Date.now(), videos: videos };
    return videos;
  }
}

/** Title variants to try, most specific first. */
function seaSearchQueries(opts) {
  var media = (opts && opts.media) || {};
  var raw = [opts && opts.query, media.romajiTitle, media.englishTitle]
    .concat(media.synonyms || []);
  var out = [];
  function add(value) {
    var text = cleanText(value);
    if (text && out.indexOf(text) === -1) out.push(text);
  }
  raw.forEach(add);
  // Sites often drop the subtitle after a colon or the season suffix.
  raw.forEach(function (value) {
    var text = cleanText(value);
    if (text.indexOf(":") > 0) add(text.split(":")[0]);
    add(text.replace(/\s+(?:season\s*\d+|\d+(?:st|nd|rd|th)\s+season|part\s*\d+)\s*$/i, ""));
  });
  return out.slice(0, 6);
}

/** "Episode 12" -> 12; a lone movie/OVA entry -> 1; anything else -> null. */
function seaEpisodeNumber(name, total) {
  var text = safeString(name);
  var m = /(?:episode|eps?\.?)\s*(\d+(?:[.,]\d+)?)/i.exec(text) || /(\d+(?:[.,]\d+)?)(?!.*\d)/.exec(text);
  if (m) {
    var n = parseFloat(m[1].replace(",", "."));
    return Math.floor(n) === n ? n : null;
  }
  return total === 1 ? 1 : null;
}

function seaVideoType(url) {
  var value = safeString(url).toLowerCase();
  if (value.indexOf(".m3u8") !== -1) return "m3u8";
  if (/\.(mp4|mkv|webm)(\?|$|&)/.test(value) || /pixeldrain\.[a-z]+\/api\/file\//.test(value) ||
    /googlevideo\.com|videoplayback/.test(value)) {
    return "mp4";
  }
  return "unknown";
}

/** Only the headers a video CDN checks; browser Accept headers do not belong here. */
function seaPlaybackHeaders(headers) {
  var out = {};
  var keep = { referer: "Referer", origin: "Origin", "user-agent": "User-Agent", cookie: "Cookie" };
  Object.keys(headers || {}).forEach(function (key) {
    var name = keep[key.toLowerCase()];
    if (name && headers[key]) out[name] = String(headers[key]);
  });
  return out;
}
