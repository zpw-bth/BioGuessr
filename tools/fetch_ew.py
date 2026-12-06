import io
import json
import os
import re
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("HTTP_PROXY", "http://127.0.0.1:7890")
os.environ.setdefault("HTTPS_PROXY", "http://127.0.0.1:7890")
API = "https://api.inaturalist.org/v1"
MAIN = {"kingdom", "phylum", "class", "order", "family", "genus"}
RANK_ZH = {"kingdom": "界", "phylum": "门", "class": "纲", "order": "目", "family": "科", "genus": "属"}

# name, scientific name, taxon id used for taxonomy
ITEMS = [
    ("麋鹿", "Elaphurus davidianus", 42230),
    ("普氏野马", "Equus przewalskii", 62628),
    ("弯角剑羚", "Oryx dammah", 42310),
    ("斯皮克斯金刚鹦鹉", "Cyanopsitta spixii", 19343),
    ("夏威夷乌鸦", "Corvus hawaiiensis", 8015),
    ("黑足雪貂", "Mustela nigripes", 41809),
    ("关岛翠鸟", "Todiramphus cinnamominus", 2454),
    ("索哥罗鸠", "Zenaida graysoni", 3464),
    ("关岛秧鸡", "Hypotaenidia owstoni", 435),
    ("伍德苏铁", "Encephalartos woodii", 135930),
]

COMMONS = {
    "Equus przewalskii": (
        "https://upload.wikimedia.org/wikipedia/commons/5/59/20150429_Schoeningen_PrzewalskiPferd_DSC05760_PtrQs.jpg",
        "CC BY-SA 4.0", "PtrQs"),
    "Hypotaenidia owstoni": (
        "https://upload.wikimedia.org/wikipedia/commons/5/5e/GuamRail02.jpg",
        "CC BY-SA 3.0", "Greg Hume"),
    "Encephalartos woodii": (
        "https://upload.wikimedia.org/wikipedia/commons/2/2f/Encephalartos_woodii%2C_Longwood_Gardens_2023_01.jpg",
        "CC BY 4.0", "Shuvaev"),
    "Cyanopsitta spixii": (
        "https://upload.wikimedia.org/wikipedia/commons/0/06/Spix%27s_Macaw_%28Cyanopsitta_spixii%29_at_Jurong_Bird_Park_in_Singapore.jpg",
        "CC BY-SA 4.0", "Evan Centanni"),
    "Corvus hawaiiensis": (
        "https://upload.wikimedia.org/wikipedia/commons/7/7a/Corvus_hawaiiensis.JPG",
        "Public domain", "U.S. Fish and Wildlife Service"),
}


def slug(sci):
    return re.sub(r"[^a-z0-9]+", "_", sci.lower()).strip("_")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "BioGuessr-EW/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


def taxon(tid):
    d = get(f"{API}/taxa/{tid}?locale=zh-CN")
    if isinstance(d, dict) and "results" in d:
        return d["results"][0]
    return d


def chain_of(t):
    out = []
    for a in t.get("ancestors") or []:
        if a.get("rank") in MAIN:
            out.append({"id": str(a["id"]), "name": a.get("preferred_common_name") or a.get("name"),
                        "rank": RANK_ZH.get(a.get("rank"), a.get("rank")), "obs": a.get("observations_count") or 0})
    if t.get("rank") in MAIN:
        out.append({"id": str(t["id"]), "name": t.get("preferred_common_name") or t.get("name"),
                    "rank": RANK_ZH.get(t.get("rank"), t.get("rank")), "obs": t.get("observations_count") or 0})
    return out


def save(url, sci):
    url = url.split("?")[0].replace("/square.", "/large.")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    raw = urllib.request.urlopen(req, timeout=120).read()
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    im.thumbnail((1280, 1280), Image.LANCZOS)
    fn = "ew_" + slug(sci) + "__pool1.jpg"
    im.save(os.path.join(ROOT, "assets", "images", fn), "JPEG", quality=88, optimize=True)
    return "assets/images/" + fn, im.size


def pick_photo(t):
    obs = get(f"{API}/observations?taxon_id={t['id']}&photo_license=cc0,cc-by,cc-by-sa&per_page=5&order_by=votes")
    for r in obs.get("results", []):
        for p in r.get("photos") or []:
            if p.get("license_code") and p.get("url"):
                return p["url"], p.get("license_code"), p.get("attribution") or ""
    p = t.get("default_photo")
    if p and (p.get("license_code") or "").lower() in ("cc0", "cc-by", "cc-by-sa", "pd"):
        return p["url"], p["license_code"], p.get("attribution") or ""
    return None, None, None


def main():
    out = []
    for name, sci, tid in ITEMS:
        print("==", name, sci, flush=True)
        t = taxon(tid)
        ch = chain_of(t)
        genus = next((x for x in reversed(ch) if x["rank"] == "属"), None)
        if not genus:
            raise RuntimeError("no genus " + sci)
        if sci in COMMONS:
            url, lic, credit = COMMONS[sci]
            img, size = save(url, sci)
            low = lic.lower()
            lic_key = "pd" if "public" in low else ("cc-by-sa" if "by-sa" in low else "cc-by")
        else:
            url, lic, attr = pick_photo(t)
            if not url:
                raise RuntimeError("no image " + sci)
            img, size = save(url, sci)
            lic_key = (lic or "").lower()
            credit = (attr or "").split(", some rights")[0].replace("(c) ", "").strip() or lic
        out.append({
            "name": name, "sci": sci, "genus_id": str(genus["id"]), "chain": ch,
            "image": {"file": img, "license": lic_key, "credit": credit, "source": "Wikimedia" if sci in COMMONS else "iNaturalist"},
        })
        print("  ->", genus["name"], img, lic_key, flush=True)
    json.dump(out, open(os.path.join(ROOT, "data", "ew.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print("saved", len(out))


if __name__ == "__main__":
    main()
