import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def p(*a):
    return os.path.join(ROOT, *a)


def load(prefix, name):
    raw = open(p("data", name), encoding="utf-8").read().strip()
    body = raw[len(prefix):].strip()
    if body.endswith(";"):
        body = body[:-1]
    return json.loads(body)


def save(prefix, name, data):
    with open(p("data", name), "w", encoding="utf-8") as fh:
        fh.write(prefix + " ")
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write(";\n")


def slug(sci):
    return re.sub(r"[^a-z0-9]+", "_", sci.lower()).strip("_")


def main():
    recs = json.load(open(p("data", "ew.json"), encoding="utf-8"))
    td = load("window.BIOGUESSR_DATA =", "tree.js")
    by = {(s.get("sci") or "").lower(): s for s in td["species"]}
    codex = load("window.CODEX_DATA =", "codex.js")
    cat = next(c for c in codex["categories"] if c["key"] == "ew")
    cby = {(s.get("sci") or "").lower(): s for s in cat["slots"]}
    manifest = json.load(open(p("assets", "images", "manifest.json"), encoding="utf-8"))
    ms = manifest["species"]
    for r in recs:
        sci = r["sci"].lower()
        img = r["image"]["file"]
        credit = r["image"]["credit"]
        if sci in by:
            by[sci]["img"] = img
            by[sci]["credit"] = credit
            by[sci]["imgs"] = [img]
        if sci in cby:
            cby[sci]["img"] = img
            cby[sci]["credit"] = credit
        sid = slug(r["sci"])
        if sid in ms:
            for im in ms[sid].get("images", []):
                if im.get("file") == os.path.basename(img):
                    im["license"] = r["image"].get("license") or ""
                    im["attribution"] = credit
                    im["source"] = r["image"].get("source") or ""
                    break
    save("window.BIOGUESSR_DATA =", "tree.js", td)
    save("window.CODEX_DATA =", "codex.js", codex)
    json.dump(manifest, open(p("assets", "images", "manifest.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print("updated", len(recs))


if __name__ == "__main__":
    main()
