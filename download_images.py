"""Save every photo into the images folder so the website works without internet.

How to run (needs Python 3 and an internet connection, once):
    python download_images.py

It is safe to run again: photos already saved are skipped.
"""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
IMAGES = HERE / "images"
AGENT = {"User-Agent": "BanglaVocabularySite/1.0 (offline copy for study; python-urllib)"}
UPLOAD = "https://upload.wikimedia.org/wikipedia/commons/thumb/"
COMMONS = "https://commons.wikimedia.org/"


def get(url):
    for wait in (5, 20, 60, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=40) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or not wait:
                raise
            print("   the server asked us to slow down, waiting", wait, "seconds")
            time.sleep(wait)


def credits(words):
    """Photographer and licence for each photo, 50 at a time."""
    found = {}
    for i in range(0, len(words), 50):
        q = urllib.parse.urlencode({
            "action": "query", "format": "json", "formatversion": 2, "prop": "imageinfo",
            "iiprop": "extmetadata", "iiextmetadatafilter": "Artist|LicenseShortName",
            "titles": "|".join("File:" + w["photo"].replace("_", " ") for w in words[i:i + 50])})
        for p in json.loads(get(COMMONS + "w/api.php?" + q))["query"]["pages"]:
            if p.get("imageinfo"):
                m = p["imageinfo"][0]["extmetadata"]
                text = lambda k: " ".join(re.sub("<[^>]+>", " ", m.get(k, {}).get("value", "")).split())
                found[p["title"][5:].strip()] = (text("Artist") or "unknown", text("LicenseShortName") or "see page")
    return found


def main():
    source = (HERE / "js" / "words.js").read_text(encoding="utf-8")
    words = [json.loads(l.strip().rstrip(",")) for l in source.splitlines() if l.strip().startswith('{"id"')]
    local, failed = {}, []
    for n, w in enumerate(words, 1):
        own = next((IMAGES / (w["id"] + e) for e in (".jpg", ".jpeg", ".png", ".webp") if (IMAGES / (w["id"] + e)).exists()), None)
        if own and own.stat().st_size:  # saved earlier, or a picture you added yourself
            local[w["id"]] = "images/" + own.name
            continue
        if not w["photo"]:
            print(f"{n}/{len(words)} {w['en']}: no photo listed")
            continue
        ext = Path(w["photo"]).suffix.lower()
        out = IMAGES / (w["id"] + ext)
        if not out.exists() or out.stat().st_size == 0:
            f = urllib.parse.quote(w["photo"], safe="")
            for url in (f"{UPLOAD}{w['dir']}/{f}/500px-{f}", f"{COMMONS}wiki/Special:FilePath/{f}?width=500"):
                try:
                    out.write_bytes(get(url))
                    break
                except Exception as e:
                    error = e
            else:
                failed.append(w["en"])
                print(f"{n}/{len(words)} {w['en']}: not saved ({error})")
                continue
            time.sleep(0.4)
        local[w["id"]] = "images/" + out.name
        print(f"{n}/{len(words)} {w['en']}")
    (IMAGES / "local.js").write_text(
        "/* Photos saved on this computer: word id -> file. */\nwindow.LOCAL_IMAGES = "
        + json.dumps(local, indent=1) + ";\n", encoding="utf-8")
    try:
        words = [w for w in words if w["photo"]]
        who = credits(words)
        lines = [f"{w['en']}: {' | '.join(who.get(w['photo'].replace('_', ' ').strip(), ('see page', '')))} | "
                 f"{COMMONS}wiki/File:{urllib.parse.quote(w['photo'])}" for w in words]
        (IMAGES / "CREDITS.txt").write_text("Photos from Wikimedia Commons\n\n" + "\n".join(lines) + "\n", encoding="utf-8")
    except Exception as e:
        print("Could not save the photo credits:", e)
    print(f"\nDone. {len(local)} photos saved." + (f" Not saved: {', '.join(failed)}. Run this again to retry." if failed else ""))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    main()
