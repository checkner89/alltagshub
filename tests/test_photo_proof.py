"""Photo proof for reviewed tasks: required, re-encoded, visible to reviewers only, gone after review."""
from datetime import datetime, timezone
from pathlib import Path
import base64, io, sys, types, unittest
from PIL import Image

pkg=types.ModuleType('proof_tests')
pkg.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[pkg.__name__]=pkg
from proof_tests import planner, work_planning as work, access_policy


def photo(size=(1600,1200),fmt='JPEG'):
    im=Image.new('RGB',size,(200,120,40)); out=io.BytesIO()
    exif=Image.Exif(); exif[0x010F]='SecretCam'
    im.save(out,format=fmt,exif=exif) if fmt=='JPEG' else im.save(out,format=fmt)
    return base64.b64encode(out.getvalue()).decode()


class PhotoProof(unittest.TestCase):
    def setUp(self):
        self.now=datetime(2026,12,14,8,tzinfo=timezone.utc); self.today=self.now.date()
        self.data=planner.initial()
        self.people=[dict(id=k,name=k,days=list(range(7)),budget=120) for k in ('kid','mum')]
        self.task=dict(id='room',name='Tidy room',planned=True,days=[0],minutes=15,fixed='kid',reviewer='mum',photo_proof=True)
        planner.configure(self.data,self.people,[self.task],self.today)
        self.row=next(iter(work.occurrences(self.data).values()))

    def test_flag_needs_reviewer(self):
        data=planner.initial()
        planner.configure(data,self.people,[{**self.task,'reviewer':''}],self.today)
        self.assertNotIn('photo_proof',data['tasks'][0])
        self.assertTrue(self.data['tasks'][0]['photo_proof'])

    def test_completion_requires_photo_and_strips_metadata(self):
        with self.assertRaises(ValueError): planner.complete_checked(self.data,self.row,True,self.now,'kid-user')
        self.assertFalse(self.row.get('review_pending'))
        planner.complete_checked(self.data,self.row,True,self.now,'kid-user',photo())
        self.assertTrue(self.row['review_pending'])
        stored=base64.b64decode(self.data['review_requests'][self.row['id']]['proof'])
        with Image.open(io.BytesIO(stored)) as im:
            self.assertEqual(im.format,'JPEG'); self.assertLessEqual(max(im.size),720)
            self.assertNotIn(0x010F,im.getexif())
        self.assertLessEqual(len(stored),200*1024)

    def test_invalid_photo_rejected(self):
        for bad in ('',base64.b64encode(b'not an image').decode(),'%%%'):
            with self.assertRaises(ValueError): planner.complete_checked(self.data,self.row,True,self.now,'kid-user',bad)

    def test_only_reviewers_see_photo_and_review_removes_it(self):
        planner.complete_checked(self.data,self.row,True,self.now,'kid-user',photo(fmt='PNG'))
        kid=work.overview(self.data,self.now,'kid-user','kid',False)['rows'][0]
        self.assertNotIn('proof',kid)
        mum=work.overview(self.data,self.now,'mum-user','mum',False)['rows'][0]
        self.assertTrue(mum['proof']); self.assertTrue(mum['photo_proof'])
        work.apply(self.data,{'op':'approve','revision':0,'ids':[self.row['id']]},self.now,'mum-user','mum',{'role':'member','others':True},False)
        self.assertTrue(self.row['done'])
        self.assertNotIn(self.row['id'],self.data['review_requests'])
        self.assertNotIn("'proof'",repr(self.data['weeks']))

    def test_child_view_flags_photo_tasks_without_any_photo(self):
        planner.complete_checked(self.data,self.row,True,self.now,'kid-user',photo())
        snap=access_policy.restricted_snapshot(self.data,self.today,{'role':'child','others':False,'managed':True,'child_dashboard':'adventure'},'kid')
        task=snap['tasks'][0] if isinstance(snap,dict) and snap.get('tasks') else None
        self.assertTrue(task and task.get('photo_proof'))
        self.assertNotIn("'proof'",repr(snap))

    def test_pending_photo_limit(self):
        self.data['review_requests']={str(i):{'proof':'x'} for i in range(planner.MAX_PENDING_PROOFS)}
        with self.assertRaises(ValueError): planner.complete_checked(self.data,self.row,True,self.now,'kid-user',photo())


if __name__=='__main__': unittest.main()
