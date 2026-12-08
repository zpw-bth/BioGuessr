#!/usr/bin/env python3
"""Audit question bank / codex consistency and image licensing.

    python tools/audit_data.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOWED = {"cc0", "cc-by", "cc-by-sa", "pd", "public domain"}
CJK = re.compile(r"[\u3400-\u9fff]")


def load_js(prefix, name):
    raw = open(os.path.join(ROOT, "data", name), encoding="utf-8").read().strip()
    body = raw[len(prefix):].strip()
    if body.endswith(";"):
        body = body[:-1]
    return json.loads(body)


def slug(sci):
    return re.sub(r"[^a-z0-9]+", "_", sci.lower()).strip("_")


def main():
    data = load_js("window.BIOGUESSR_DATA =", "tree.js")
    codex = load_js("window.CODEX_DATA =", "codex.js")
    tree, species = data["tree"], data["species"]
    by_sci = {(s.get("sci") or "").lower(): s for s in species}
    manifest = json.load(open(os.path.join(ROOT, "assets", "images", "manifest.json"), encoding="utf-8"))
    used = set()
    problems = []

    cat_counts = {}
    protected = set()
    for cat in codex["categories"]:
        slots = cat.get("slots") or []
        cat_counts[cat["key"]] = len(slots)
        for slot in slots:
            if not slot or not slot.get("sci"):
                continue
            protected.add(slot["sci"].lower())
            sp = by_sci.get(slot["sci"].lower())
            if not sp:
                problems.append(f"codex {cat['key']} / {slot.get('name')} missing from species")
                continue
            if not sp.get("genus") or sp["genus"] not in tree:
                problems.append(f"{slot['sci']} has no genus in tree")
            if not sp.get("img") or not os.path.exists(os.path.join(ROOT, sp["img"])):
                problems.append(f"{slot['sci']} image missing: {sp.get('img')}")
            else:
                used.add(os.path.basename(sp["img"]))
            if not slot.get("img") or not os.path.exists(os.path.join(ROOT, slot["img"])):
                problems.append(f"codex image missing: {slot['sci']}")

    for sid, entry in manifest.get("species", {}).items():
        for img in entry.get("images") or []:
            if img.get("file") not in used:
                continue
            lic = (img.get("license") or "").lower()
            if lic not in ALLOWED:
                problems.append(f"bad license {sid}: {lic}")

    no_chinese = [s for s in species if not CJK.search((s.get("name") or "").strip())]
    for sp in no_chinese[:30]:
        problems.append(f"species without Chinese name: {sp.get('id')} / {sp.get('sci')}")

    print(f"tree nodes: {len(tree)}")
    print(f"species:    {len(species)}")
    print(f"codex:      {sum(cat_counts.values())} {cat_counts}")
    print(f"protected:  {len(protected & set(by_sci))} / {len(protected)}")
    print(f"non-protected species: {len(species) - len(protected & set(by_sci))}")
    print(f"non-Chinese names: {len(no_chinese)}")
    print(f"problems:   {len(problems)}")
    for p in problems[:30]:
        print("  -", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
