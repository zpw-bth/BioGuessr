import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def p(*parts):
    return os.path.join(ROOT, *parts)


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
    records = json.load(open(p("data", "ew.json"), encoding="utf-8"))
    td = load("window.BIOGUESSR_DATA =", "tree.js")
    tree, species = td["tree"], td["species"]
    by = {(s.get("sci") or "").lower(): s for s in species}
    manifest = json.load(open(p("assets", "images", "manifest.json"), encoding="utf-8"))
    ms = manifest.setdefault("species", {})
    codex = load("window.CODEX_DATA =", "codex.js")
    codex["categories"] = [c for c in codex["categories"] if c.get("key") != "ew"]
    slots = []
    added = 0

    for rec in records:
        parent = None
        for n in rec["chain"]:
            nid = str(n["id"])
            if nid not in tree:
                tree[nid] = {"name": n.get("name") or "", "rank": n.get("rank") or "",
                             "parent": parent, "obs": n.get("obs") or 0}
            parent = nid
        sci = rec["sci"]
        img = rec["image"]["file"]
        credit = rec["image"]["credit"]
        e = by.get(sci.lower())
        if e:
            e["name"] = rec["name"]
            e["genus"] = str(rec["genus_id"])
            e["img"] = img
            e["credit"] = credit
            e["imgs"] = [img]
        else:
            e = {"id": slug(sci), "name": rec["name"], "sci": sci, "genus": str(rec["genus_id"]),
                 "img": img, "credit": credit, "imgs": [img]}
            species.append(e)
            by[sci.lower()] = e
            added += 1
        sid = slug(sci)
        me = ms.get(sid) or {"name": rec["name"], "sci": sci, "images": []}
        me["name"] = rec["name"]
        me["sci"] = sci
        fn = os.path.basename(img)
        if fn not in {x.get("file") for x in me.get("images", [])}:
            me["images"].insert(0, {
                "file": fn, "license": rec["image"].get("license") or "",
                "attribution": credit, "url": "", "source": rec["image"].get("source") or "",
                "size": "large",
            })
        ms[sid] = me
        slots.append({"name": rec["name"], "sci": sci, "img": img, "credit": credit})

    td["tree"], td["species"] = tree, species
    save("window.BIOGUESSR_DATA =", "tree.js", td)
    json.dump(manifest, open(p("assets", "images", "manifest.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    src = [{"id": s["id"], "name": s["name"], "sci": s["sci"], "genus": s.get("genus") or ""} for s in species]
    json.dump(src, open(p("data", "species.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    codex["categories"].append({"key": "ew", "label": "IUCN-野外灭绝", "slots": slots})
    save("window.CODEX_DATA =", "codex.js", codex)
    print(json.dumps({"species": len(species), "new": added,
                      "codex": sum(len([s for s in c.get("slots", []) if s]) for c in codex["categories"]),
                      "ew": len(slots)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
