import datetime as dt
import json
from pathlib import Path
import sys
import tempfile
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from sync_abilities import sync,parse_page,merge_page,pack,dump,load_state,manifest_for

OLD = [["1","進化:テスト","保留繁中譯文","敵出現時、回復","最初から","人工參考譯文"]]
SOUL = [["2","HP+50","SOUL2で解放"]]
def page(effect="敵出現時、回復",name="進化：テスト",aid="1",soul=True):
    return f'''<article class="monsterDetail"><header class="monsterDetail_header"></header>
    <section class="monsterDetail_ability"><div class="ability-detail"><div class="ability-annotation">
    <a href="/ability_{aid}/" class="name">{name}</a><p class="m0">{effect}</p></div>
    <div class="open-condition disable">最初から</div></div></section></article>''' + ('''<table class="modal-table"><tr><td class="name"><a href="/ability_2/" class="name">HP+50</a></td><td class="condition">SOUL2で解放</td></tr></table>''' if soul else "")

class AbilitySyncTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name)
        self.folder=self.root/"abilities-zh";self.folder.mkdir()
        self.old={"1":(OLD,SOUL)}
        (self.folder/"20270102-0.json").write_bytes(dump(pack(self.old)))
        (self.folder/"manifest.json").write_bytes(dump(manifest_for({"0":["20270102-0.json"]},self.old)))
        self.db([1])
    def tearDown(self): self.tmp.cleanup()
    def db(self, ids):
        (self.root/"db.v9.js").write_text("const DB="+json.dumps({"CH":[{"i":ids}],"SUP":[]})+";")
    def snap(self): return {p.name:p.read_bytes() for p in self.folder.iterdir()}
    def run_sync(self,reader,**kw): return sync(self.root,reader=reader,recheck=kw.pop("recheck",0),**kw)
    def test_unchanged_translation(self):
        self.assertEqual(merge_page((OLD,SOUL),parse_page(page()),{}),(OLD,SOUL))
    def test_new_form_reuses_translation_and_new_group(self):
        self.db([1,6501]);before=self.snap()
        stats=self.run_sync(lambda i:page())
        self.assertEqual((stats["newForms"],stats["covered"]),(1,2))
        m,g,d=load_state(self.folder)
        self.assertIn("13",g);self.assertEqual(d["6501"][0][0][2],OLD[0][2])
        self.assertEqual(d["1"],self.old["1"])
        self.assertEqual(before["20270102-0.json"],self.snap()["20270102-0.json"])
        after=self.snap()
        self.run_sync(lambda i:self.fail("no new IDs should be requested"))
        self.assertEqual(after,self.snap())
    def test_changed_effect_not_old_translation(self):
        new,_=merge_page((OLD,SOUL),parse_page(page("新効果")), {})
        self.assertEqual(new[0][2:4],["新効果","新効果"])
        self.assertEqual(new[0][-1],"待翻譯")
    def test_dry_run_and_fail_closed(self):
        self.db([1,6501]);before=self.snap()
        self.run_sync(lambda i:page(),dry_run=True)
        self.assertEqual(before,self.snap())
        with self.assertRaises(ValueError): self.run_sync(lambda i:"gateway error")
        self.assertEqual(before,self.snap())
    def test_missing_soul_and_parse_failure(self):
        with self.assertRaises(ValueError): merge_page((OLD,SOUL),parse_page(page(soul=False)),{})
        with self.assertRaises(ValueError): parse_page(page().replace('class="ability-annotation"','class="unknown"'))
    def test_manifest_corruption(self):
        p=self.folder/"manifest.json";v=json.loads(p.read_text());v["forms"]=99;p.write_bytes(dump(v))
        before=self.snap()
        with self.assertRaises(ValueError): self.run_sync(lambda i:page())
        self.assertEqual(before,self.snap())
    def test_rotation_rechecks_old_without_changing_version(self):
        before=self.snap();seen=[]
        self.run_sync(lambda i:(seen.append(i) or page()),recheck=1)
        self.assertEqual(seen,["1"]);self.assertEqual(before,self.snap())
    def test_support_coverage(self):
        (self.root/"db.v9.js").write_text('const DB={"CH":[{"i":[1]}],"SUP":[{"i":501}]};')
        s=self.run_sync(lambda i:page()); self.assertEqual(s["covered"],2)

if __name__=="__main__": unittest.main()
