"""Build 3d/data.js (the data the 3D site reads) from anime_index.json, README.md and simple.html.
Run after any version or README change: npm run web3d"""
import io, json, re, sys, os, html

repo = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
web = os.path.join(repo, "3d")
idx = json.load(io.open(os.path.join(repo, "anime_index.json"), encoding="utf-8"))
readme = io.open(os.path.join(repo, "README.md"), encoding="utf-8").read()
page = io.open(os.path.join(repo, "simple.html"), encoding="utf-8").read()

def table(header):
    i = readme.index(header)
    rows = []
    for line in readme[i:].split("\n")[2:]:
        if not line.startswith("|"):
            break
        rows.append([c.strip() for c in line.strip().strip("|").split("|")])
    return rows

def clean(md):
    md = re.sub(r"\*\*(.+?)\*\*", r"\1", md)
    md = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", md)
    md = md.replace("`", "").replace("<br>", " ").strip()
    return "" if md in ("—", "-") else md

def key(cell):
    return clean(cell).replace(" · 18+", "").strip()

src = {key(r[0]): r for r in table("| Sumber | Versi | Kualitas maks. |")}
issues = {key(r[0]): clean(r[1]) for r in table("| Sumber | Masalah |")}
dl = {key(r[0]): r for r in table("| Sumber | Server unduhan |")}
desc = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', re.search(r"var DESC = \{(.*?)\};", page, re.S).group(1)))

def split_notes(notes):
    parts = re.split(r"\s*(?=\bv\d+\.\d+\.\d+\b(?: \([^)]*\))?:)", notes or "")
    general, log = [], []
    for p in parts:
        m = re.match(r"^v(\d+\.\d+\.\d+)(?: \(([^)]*)\))?:\s*(.*)$", p, re.S)
        if not m:
            if p.strip(): general.append(p.strip())
            continue
        log.append({"v": m.group(1), "title": m.group(2) or "", "text": m.group(3).strip()})
    log.sort(key=lambda e: [int(x) for x in e["v"].split(".")], reverse=True)
    return " ".join(general), log

order = [key(r[0]) for r in table("| Sumber | Versi | Kualitas maks. |")]
out = []
for e in idx:
    name = e["name"]
    short = re.sub(r"\s*\(Donghua\)", "", name)
    icon = os.path.basename(e["iconUrl"])
    s, d = src.get(name), dl.get(name)
    summary, log = split_notes(e.get("notes"))
    try:
        from PIL import Image
        im = Image.open(os.path.join(repo, "icons", icon)).convert("RGBA").resize((24, 24))
        px = [p for p in getattr(im, "get_flattened_data", im.getdata)() if p[3] > 200 and not (p[0] > 235 and p[1] > 235 and p[2] > 235) and not (p[0] < 25 and p[1] < 25 and p[2] < 25)]
        px = sorted(px, key=lambda p: max(p[:3]) - min(p[:3]), reverse=True)[: max(1, len(px) // 3)] or [(110, 90, 180, 255)]
        color = "#%02x%02x%02x" % tuple(sum(p[i] for p in px) // len(px) for i in range(3))
    except Exception:
        color = "#6e5ab4"
    out.append({
        "name": short, "fullName": name,
        "kind": "donghua" if "(Donghua)" in name else ("nsfw" if e.get("isNsfw") else "anime"),
        "nsfw": bool(e.get("isNsfw")), "cloudflare": bool(e.get("hasCloudflare")),
        "domain": re.sub(r"^https?://", "", e["baseUrl"]).rstrip("/"),
        "version": e["version"], "icon": "../icons/" + icon, "color": color,
        "desc": desc.get(name) or desc.get(short) or "",
        "quality": clean(s[2]) if s else "", "download": clean(s[3]) if s else "", "updated": clean(s[4]) if s else "",
        "servers": clean(d[1]) if d else "", "speed": clean(d[2]) if d else "", "serverNotes": clean(d[3]) if d else "",
        "issue": issues.get(name, ""), "summary": summary, "log": log,
        "order": order.index(name) if name in order else 99,
    })
out.sort(key=lambda x: x["order"])
faq = []
sec = page[page.index('id="bantuan"'):]
sec = sec[: sec.index("</section>")]
for q, a in re.findall(r"<summary[^>]*>(.*?)</summary>(.*?)</details>", sec, re.S):
    t = lambda h: html.unescape(re.sub(r"\s+", " ", re.sub(r"<svg.*?</svg>|<[^>]+>", " ", h, flags=re.S))).strip()
    paras = [t(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", a, re.S)] or [t(a)]
    faq.append({"q": t(q), "a": [p for p in paras if p]})
data = {
    "repoUrl": "https://raw.githubusercontent.com/KR-42/mangayomi-id-anime-extensions/main/anime_index.json",
    "repoUrlAlt": "https://raw.githubusercontent.com/KR-42/mangayomi-id-anime-extensions/refs/heads/main/anime_index.json",
    "deeplink": "mangayomi://add-repo?repo_name=ID%20Anime%20Extensions&anime_url=https%3A%2F%2Fraw.githubusercontent.com%2FKR-42%2Fmangayomi-id-anime-extensions%2Fmain%2Fanime_index.json",
    "github": "https://github.com/KR-42/mangayomi-id-anime-extensions",
    "sources": out, "faq": faq,
    "anymexBugs": [
        {"gejala": "Daftar repo Mangayomi tampil kosong setelah AnymeX dibuka ulang", "solusi": "Tidak perlu apa-apa. Ekstensi yang terpasang tidak hilang."},
        {"gejala": "URL yang pernah dimasukkan ditolak (\u201cCould not save repository\u201d)", "solusi": "Tambahkan ulang dengan varian URL refs/heads/main."},
        {"gejala": "Tombol update tidak pernah muncul", "solusi": "Copot ekstensinya lalu pasang lagi; periksa ulang pengaturan sumbernya setelah itu."},
    ],
}
io.open(os.path.join(web, "data.js"), "w", encoding="utf-8").write("window.EXT_DATA = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n")
print(len(out), "sumber,", len(faq), "FAQ,", sum(1 for s in out if s["issue"]), "masalah")
for s in out: print(s["name"], s["version"], s["quality"], s["color"], len(s["log"]), bool(s["servers"]))
