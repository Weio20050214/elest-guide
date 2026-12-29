"""Read cached official monster pages; emit ONLY the missing skill descriptions.

Usage: python scripts/skill_descriptions.py CACHE > /tmp/skill-effects.v1.js
CACHE contains UTF-8 monster_<id> pages named <id> or m<id>. No sync or network.
Only move output into the site after complete verification.
"""
import argparse
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / "public" / "assets"


def read_object(name, prefix):
    body = (ASSETS / name).read_text(encoding="utf-8").split(prefix, 1)[1]
    return json.JSONDecoder().raw_decode(body)[0]


def normalize(value):
    return "".join(unicodedata.normalize("NFKC", value.replace("゛", "\u3099").replace("゜", "\u309a")).split())


def plain(value):
    return html.unescape(re.sub(r"<[^>]*>", "", value)).strip()


def rows(page):
    for sid, body in re.findall(r'<a\s+href="/actionskill_(\d+)/"\s+class="skill-detail">(.*?)</a>', page, re.S):
        info = re.search(r"<dt>(.*?)</dt>\s*<dd>(.*?)</dd>", body, re.S)
        slot = re.search(r"/skill_(\d+)\.png", body)
        if info and slot:
            yield int(slot[1]), int(sid), plain(info[1]), plain(info[2])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--missing", type=Path, help="write IDs still needed for a retry")
    args = parser.parse_args()
    audit = read_object("skill-audit.v1.js", "globalThis.EL_AUDIT=")
    db = read_object("db.v9.js", "const DB=")
    slots = {i: row[0] for i, row in audit["f"].items()}
    names = {int(sid): row[0] for sid, row in audit["s"].items()}
    existing = {}
    for group in db["CH"]:
        for form, skills, *_ in group.get("sk", []):
            for sid, (name, translated, original, *_) in zip(slots.get(str(form), []), skills):
                if sid and normalize(name) == normalize(names[sid]) and original and translated:
                    existing[str(form), sid] = original
    needed = {sid for form, ids in slots.items() for sid in ids if sid and (form, sid) not in existing}
    descriptions = {}
    issues = []
    for form in sorted(slots, key=int):
        path = args.cache / form
        if not path.exists():
            path = args.cache / ("m" + form)
        if not path.is_file():
            continue
        for slot, sid, name, text in rows(path.read_text(encoding="utf-8")):
            if not 1 <= slot <= len(slots[form]) or slots[form][slot - 1] != sid:
                issues.append((form, slot, sid, "slot mismatch"))
                continue
            if normalize(name) != normalize(names[sid]) or not text:
                issues.append((form, slot, sid, "name or text mismatch"))
                continue
            if sid in descriptions and normalize(descriptions[sid]) != normalize(text):
                raise ValueError(f"Conflicting descriptions at {form}, skill {sid}")
            descriptions[sid] = text
    for (_, sid), original in existing.items():
        descriptions.setdefault(sid, original)
    missing = needed - descriptions.keys()
    forms = [i for i, ids in slots.items() if missing.intersection(ids)]
    print(f"{len(needed)-len(missing)}/{len(needed)} supplemental skills, {len(forms)} forms missing, {len(issues)} ignored rows {issues[:4]}", file=sys.stderr)
    if args.missing:
        args.missing.write_text("\n".join(forms), encoding="utf-8")
    if missing:
        sys.exit(1)
    out = {k: descriptions[k] for k in sorted(needed)}
    print("// Read-only effects keyed by official actionskill ID. See scripts/skill_descriptions.py.")
    print("globalThis.EL_SKILL_TEXT=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";")


if __name__ == "__main__":
    main()
