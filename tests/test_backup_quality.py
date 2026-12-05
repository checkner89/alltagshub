"""Malformed backup documents must fail before any state is imported."""
import io,json,unittest,zipfile
from copy import deepcopy
from datetime import date
from test_planner import planner
from household_test.backup import read_archive

def archive(raw):
    f=io.BytesIO()
    with zipfile.ZipFile(f,'w') as z:
        z.writestr('alltagshub.json',raw)
    return f

class BackupQualityTests(unittest.TestCase):
    def test_strict_envelope_and_duplicate_keys(self):
        current=planner.initial()
        before=deepcopy(current)
        today=date(2026,12,4)
        valid={"format":"alltagshub","schema":1,"scope":"shopping","data":{"shopping":[]}}
        bad=[json.dumps({**valid,"schema":True}),json.dumps({**valid,"schema":1.0}),
             json.dumps({**valid,"scope":[]}),json.dumps({**valid,"data":None}),
             json.dumps({**valid,"unknown":"ignored"}),json.dumps({k:v for k,v in valid.items() if k!="data"}),
             '{"format":"alltagshub","schema":1,"schema":2,"scope":"shopping","data":{"shopping":[]}}',
             '{"format":"alltagshub","schema":1,"scope":"shopping","data":{"shopping":[],"shopping":[]}}',
             '{"format":"alltagshub","schema":1,"scope":"shopping","data":{"shopping":NaN}}',
             '{"format":"alltagshub","schema":1,"scope":"shopping","data":{"shopping":1e309}}']
        for raw in bad:
            with self.subTest(raw=raw),self.assertRaises(ValueError):
                read_archive(archive(raw),current,today)
            self.assertEqual(current,before)
        out,scope,counts=read_archive(archive(json.dumps(valid)),current,today)
        self.assertEqual(scope,'shopping')
        self.assertEqual(out['shopping'],[])
        self.assertEqual(current,before)
