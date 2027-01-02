"""Incremental official Ability supplement. Only the manifest selects live shards.

No external translation service: reuse exact Japanese source translations; new/changed
untranslated effects remain explicitly marked 待翻譯. Never overwrite older shards.
"""
import argparse
import datetime as dt
import hashlib
import html
import json
import os
from pathlib import Path
import re
import time
import unicodedata
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1] / "public/assets"
BASELINE = "20270102"
PART_RE = re.compile(r"^(?:20270102-[0-9]+[ab]?|g[0-9]+-[a-f0-9]{16})\.json$")
SITE = "https://elementalstory.com"


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def plain(s):
    s = re.sub(r"<br\s*/?>", " / ", s, flags=re.I)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def parse_page(source):
    if 'class="monsterDetail"' not in source or 'class="monsterDetail_header"' not in source:
        raise ValueError("not a monster detail page")
    section = re.search(r'<section\s+class="monsterDetail_ability"[^>]*>(.*?)</section>', source, re.S)
    if not section:
        raise ValueError("missing Ability section")
    body = section[1]
    chunks = re.split(r'<div\s+class="ability-detail"[^>]*>', body)[1:]
    if not chunks or len(chunks) != len(re.findall(r'class="ability-annotation"', body)):
        raise ValueError("unexpected Ability layout")
    rows = []
    for chunk in chunks:
        annotation = re.search(r'<div\s+class="ability-annotation"[^>]*>(.*?)</div>', chunk, re.S)
        unlock = re.search(r'<div\s+class="open-condition[^"]*"[^>]*>(.*?)</div>', chunk, re.S)
        if not annotation or not unlock:
            raise ValueError("incomplete Ability row")
        a = re.search(r'<a\s+href="/ability_(\d*)/"\s+class="name"[^>]*>(.*?)</a>', annotation[1], re.S)
        effect = re.search(r'<p\s+class="m0"[^>]*>(.*?)</p>', annotation[1], re.S)
        if not a or not effect:
            # The archive contains a few official empty entries. A missing link
            # with a nonempty effect is not safe to interpret.
            raise ValueError("missing Ability ID/effect")
        name, text, condition = plain(a[2]).replace("：", ":"), plain(effect[1]), plain(unlock[1])
        if not name or not condition or (not a[1] and text):
            raise ValueError("empty Ability name or unlock")
        rows.append([a[1], name, text, condition])
    souls = []
    table = re.search(r'<table\s+class="modal-table"[^>]*>(.*?)</table>', source, re.S)
    if table:
        for tr in re.findall(r'<tr\b[^>]*>(.*?)</tr>', table[1], re.S):
            condition = re.search(r'<td\s+class="condition"[^>]*>(.*?)</td>', tr, re.S)
            if not condition or not re.search(r"SOUL\s*\d+", plain(condition[1])):
                raise ValueError("unexpected SOUL condition")
            a = re.search(r'<a\s+href="/ability_(\d+)/"\s+class="name"[^>]*>(.*?)</a>', tr, re.S)
            if not a or not plain(a[2]):
                raise ValueError("missing SOUL ID/name")
            souls.append([a[1], plain(a[2]), plain(condition[1])])
    if '#full-width' in body and not souls:
        raise ValueError("missing SOUL unlock table")
    return rows, souls


def unpack(payload, group):
    if set(payload) != {"forms", "rows", "souls"}:
        raise ValueError("invalid shard keys")
    rows, souls = payload["rows"], payload["souls"]
    if not all(isinstance(r,list) and len(r)==6 and all(isinstance(v,str) for v in r) for r in rows):
        raise ValueError("invalid Ability row")
    if not all(isinstance(s,list) and all(isinstance(r,list) and len(r)==3 and all(isinstance(v,str) for v in r) for r in s) for s in souls):
        raise ValueError("invalid SOUL rows")
    result = {}
    for id_, (indices, soul) in payload["forms"].items():
        if not id_.isdigit() or int(id_)//500 != group or not indices or len(indices)!=len(set(indices)):
            raise ValueError(f"invalid form {id_}")
        if not all(type(i) is int and 0 <= i < len(rows) for i in indices) or type(soul) is not int or not 0 <= soul < len(souls):
            raise ValueError(f"invalid references {id_}")
        result[id_] = ([rows[i] for i in indices], souls[soul])
    return result


def pack(forms):
    rows, souls, rm, sm, idx = [], [], {}, {}, {}
    def intern(value, dest, mapping):
        key = dump(value)
        if key not in mapping:
            mapping[key] = len(dest)
            dest.append(value)
        return mapping[key]
    for id_, (abilities, stages) in sorted(forms.items(), key=lambda v:int(v[0])):
        idx[id_] = [[intern(r, rows, rm) for r in abilities], intern(stages, souls, sm)]
    return {"forms":idx,"rows":rows,"souls":souls}


def manifest_for(groups, data):
    version = sha(dump(groups))[:16]
    return {"schema":1,"version":version,"groups":groups,"forms":len(data),
            "rows":sum(len(v[0]) for v in data.values()),
            "translated":sum(bool(r[2]) and r[2]!=r[3] and r[5] not in ("待翻譯","官方未列效果") for v in data.values() for r in v[0])}


def load_state(folder):
    mf = folder / "manifest.json"
    if mf.exists():
        old = read(mf)
        if old.get("schema") != 1 or not isinstance(old.get("groups"),dict):
            raise ValueError("invalid manifest")
        groups = old["groups"]
    else:
        old = None
        groups = {}
        for p in sorted(folder.glob(BASELINE+"-*.json")):
            group = str(int(re.match(r"\d+",p.stem.split("-")[1])[0]))
            groups.setdefault(group,[]).append(p.name)
        if set(groups)!=set(map(str,range(13))):
            raise ValueError("baseline incomplete")
    result = {}
    for group, parts in groups.items():
        if not group.isdigit() or not isinstance(parts,list) or not parts:
            raise ValueError("invalid manifest group")
        for name in parts:
            if not isinstance(name,str) or not PART_RE.fullmatch(name):
                raise ValueError("unsafe filename")
            raw=(folder/name).read_bytes()
            if name.startswith("g") and name.split("-")[1].split(".")[0]!=sha(raw)[:16]:
                raise ValueError("shard hash mismatch")
            item = unpack(json.loads(raw),int(group))
            if result.keys() & item.keys():
                raise ValueError("duplicate form")
            result.update(item)
    if old is not None and old != manifest_for(groups,result):
        raise ValueError("manifest statistics/version mismatch")
    return old, groups, result


def roster_ids(db):
    return {str(i) for c in db["CH"] for i in c["i"] if str(i).isdigit()} | {str(s["i"]) for s in db.get("SUP",[]) if str(s["i"]).isdigit()} | (
            {"5996"} if any("c1" in c["i"] for c in db["CH"]) else set())


def canonical(s):
    return unicodedata.normalize("NFKC",s)


def translation_index(data, db):
    result = {}
    priority = {"人工參考譯文":3,"既有譯文":2,"機器參考譯文":1}
    def add(j,z,status):
        if j and z and j!=z and priority.get(status,0):
            key=canonical(j)
            if key not in result or priority[status] > priority[result[key][1]]:
                result[key] = (z,status)
    for abilities,_ in data.values():
        for _,_,z,j,_,status in abilities:
            add(j,z,status)
    for c in db["CH"]:
        for form in c.get("sk",[]):
            if len(form)>2:
                for n,z,j in form[2]:
                    add(j,z,"既有譯文")
    overrides=Path(__file__).with_name("ability_translation_overrides.json")
    if overrides.exists():
        for j,z in read(overrides).items():
            add(j,z,"人工參考譯文")
    return result


def merge_page(old, parsed, translations):
    rows, souls = parsed
    previous, previous_souls = old or ([],[])
    lookup = {tuple(map(canonical,(r[0],r[1],r[3],r[4]))):r for r in previous}
    # Fail closed on unexpectedly missing rows/stages; review real removals manually.
    if len(rows)<len(previous) or len(souls)<len(previous_souls):
        raise ValueError("Ability/SOUL coverage shrank")
    new = []
    for aid,n,j,u in rows:
        key=tuple(map(canonical,(aid,n,j,u)))
        if key in lookup:
            new.append(lookup[key])
        else:
            same = next((r for r in previous if r[0]==aid and canonical(r[1])==canonical(n) and canonical(r[3])==canonical(j)),None)
            z,status = (same[2],same[5]) if same else translations.get(canonical(j),(j,"待翻譯" if j else "官方未列效果"))
            new.append([aid,n,z,j,u,status])
    if [[canonical(v) for v in r] for r in souls]==[[canonical(v) for v in r] for r in previous_souls]:
        souls=previous_souls
    return new,souls


def fetch(id_):
    url = f"{SITE}/monster_{id_}/"
    for attempt in range(3):
        try:
            with urlopen(Request(url,headers={"User-Agent":"ElestGuide wiki ability sync","Accept-Language":"ja"}),timeout=15) as response:
                if response.status!=200 or response.geturl().rstrip("/")!=url.rstrip("/"):
                    raise ValueError("unexpected status/redirect")
                content = response.read(2_000_001)
                if len(content)>2_000_000:
                    raise ValueError("page too large")
                source=content.decode("utf-8")
                if not re.search(r"/QuestMonster/monster_"+re.escape(id_)+r"\.png",source):
                    raise ValueError("official monster ID mismatch")
                return source
        except Exception:
            if attempt==2: raise
            time.sleep(1+attempt)


def sync(root, *, dry_run=False, bootstrap=False, recheck=60, reader=fetch, now=None):
    folder=root/"abilities-zh"
    old, groups, before=load_state(folder)
    db=json.loads((root/"db.v9.js").read_text().split("=",1)[1].strip().rstrip(";"))
    required=roster_ids(db)
    if not required:
        raise ValueError("empty roster")
    missing=required-before.keys()
    if bootstrap and missing:
        raise ValueError(f"bootstrap missing {sorted(missing)}")
    current=before.copy()
    translations=translation_index(before,db)
    # Catch new forms immediately. Revisit existing ones in bounded rotating batches
    # based on the 12-hour schedule; plus the newest 8 IDs for recent corrections.
    eligible=sorted(before,key=int)
    if now is None: now=dt.datetime.now(dt.timezone.utc)
    slot=int(now.timestamp())//43200
    start=(slot*recheck)%len(eligible) if eligible else 0
    rechecks=[eligible[(start+i)%len(eligible)] for i in range(min(recheck,len(eligible)))] if eligible else []
    selected=sorted(missing,key=int)+list(dict.fromkeys(rechecks+(eligible[-8:] if recheck else [])))
    if bootstrap: selected=[]
    failures=[]
    for id_ in selected:
        try:
            current[id_]=merge_page(before.get(id_),parse_page(reader(id_)),translations)
        except Exception as exc:
            failures.append((id_,str(exc)))
        if reader is fetch: time.sleep(.25)
        if len(failures)>=5: break
    if failures:
        raise ValueError(f"Ability sync aborted; previous manifest untouched: {failures}")
    if not required<=current.keys() or not before.keys()<=current.keys():
        raise ValueError("coverage regression")
    changed=[i for i in current if current[i]!=before.get(i)]
    groups={k:list(v) for k,v in groups.items()}
    staged={}
    def shard(group, members):
        payload=pack(members)
        if unpack(payload,group)!=members:
            raise ValueError("pack round-trip mismatch")
        raw=dump(payload)
        name=f"g{group}-{sha(raw)[:16]}.json"
        staged[name]=raw
        return name
    for group in sorted({int(i)//500 for i in changed}):
        group_key=str(group)
        names=[]
        additions={i:current[i] for i in changed if i not in before and int(i)//500==group}
        for name in groups.get(group_key,[]):
            members=unpack(read(folder/name),group)
            updates={i:current[i] for i in members if i in changed}
            # Reuse a small generated shard for future new forms; don't rewrite
            # the dated baseline just to append a new character.
            if name.startswith("g") and len(members)<250 and additions:
                for i in sorted(additions,key=int)[:250-len(members)]:
                    updates[i]=additions.pop(i)
            names.append(shard(group,{**members,**updates}) if updates else name)
        items=sorted(additions.items(),key=lambda v:int(v[0]))
        for start in range(0,len(items),250):
            names.append(shard(group,dict(items[start:start+250])))
        groups[group_key]=names
    result=manifest_for(groups,current)
    # Do not publish any data unless all validation passes. Manifest is last,
    # old versioned shards are retained for already-open clients.
    if not dry_run:
        for name,raw in staged.items():
            target=folder/name
            if target.exists():
                if target.read_bytes()!=raw: raise ValueError("hash collision")
            else:
                tmp=target.with_suffix(".tmp")
                tmp.write_bytes(raw)
                os.replace(tmp,target)
        if result!=old:
            tmp=folder/"manifest.tmp"
            tmp.write_bytes(dump(result))
            os.replace(tmp,folder/"manifest.json")
    stats={"required":len(required),"covered":len(required&current.keys()),
           "catalogForms":len(current),"abilityRows":result["rows"],
           "translatedRows":result["translated"],"fetched":len(selected),
           "newForms":len(current.keys()-before.keys()),"changedForms":len(changed),
           "version":result["version"],"dryRun":dry_run}
    print(json.dumps(stats,ensure_ascii=False))
    if not dry_run and os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a",encoding="utf-8") as out:
            out.write("\n### Ability coverage\n\n```json\n"+json.dumps(stats,ensure_ascii=False,indent=2)+"\n```\n")
    return stats


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--dry-run",action="store_true")
    parser.add_argument("--bootstrap",action="store_true")
    parser.add_argument("--recheck",type=int,default=60)
    args=parser.parse_args()
    if not 0<=args.recheck<=250: parser.error("recheck must be 0–250")
    sync(ROOT,dry_run=args.dry_run,bootstrap=args.bootstrap,recheck=args.recheck)
