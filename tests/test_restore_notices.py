"""Importing a household backup: what is still to come is announced once, what went out is not announced again."""
import json,sys,types,unittest
from copy import deepcopy
from datetime import date,datetime,timedelta,timezone
from pathlib import Path

package=types.ModuleType('restore_tests'); package.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]; sys.modules['restore_tests']=package
from restore_tests import backup,living,trips,planner,pets,timetable

TODAY=date(2026,12,27); BASE=datetime(2026,12,27,12,tzinfo=timezone.utc)
PEOPLE={'a':'Alex','s':'Sam','m':'Mia'}; PHONES={k:'notify.'+k for k in PEOPLE}; ON={'booking_enabled':True,'polls_enabled':True}
def at(day,hour,minute=0): return datetime(2026,12,day,hour,minute,tzinfo=timezone.utc)
def home():
    data=planner.initial(); data['people'],data['tasks']=planner.clean([{'id':k,'name':v,'days':list(range(7))} for k,v in PEOPLE.items()],[{'id':'bath','name':'Bad','minutes':20,'count':1,'days':[6],'fixed':'a','checklist':['Waschbecken','Dusche','Spiegel']}],TODAY)
    planner.ensure(data,TODAY); return data
def filled():
    data=home()
    trips.change_trips(data,{'action':'trip_save','title':'Harz','start':'2026-12-31','end':'2027-01-03','people':['a','s'],'remind':3,'suggest':False,'words':['Schal','Mütze']},BASE,'ua','Alex','a',PEOPLE)
    living.change_bookings(data,{'action':'booking_place_save','name':'Bad'},BASE,'ua','Alex','a',PEOPLE)
    place=data['bookings']['places'][0]['id']
    data['bookings']['rows'].append({'id':'b1','place':place,'person':'a','start':'2026-12-28T06:30','end':'2026-12-28T07:00','note':'','remind':10,'by':'ua','sent':False})
    living.change_polls(data,{'action':'poll_add','question':'Pizza?','options':['Ja','Nein'],'until':'2026-12-28T19:00'},BASE,'ua','Alex','a',PEOPLE)
    data['polls'][0]['votes']={'a':[data['polls'][0]['options'][0]['id']]}
    living.notices(data,BASE,PHONES,ON)
    return data
def moved(data,into=None): return backup.validated(json.loads(json.dumps(backup.export_data(data,'all'))),'all',into or planner.initial(),TODAY)
def ring(data,now): return [x.get('type','trip') for x in [*trips.notices(data,now,PHONES),*living.notices(data,now,PHONES,ON)]]

class Notices(unittest.TestCase):
    TIMES=((at(28,6,20),'booking'),(at(28,16,30),'poll_last'),(at(28,19,10),'poll_result'),(at(30,19),'trip'))
    def test_everything_still_to_come_arrives_once_after_an_import(self):
        for same in (False,True):
            source=filled(); target=moved(source,source if same else None)
            for now,kind in self.TIMES:
                before=[x for x in ring(source,now) if x==kind]; after=[x for x in ring(target,now) if x==kind]
                self.assertTrue(before,kind); self.assertEqual(after,before,(kind,same))
                # The same minute again, also after a restart that reads everything from the disk.
                target=json.loads(json.dumps(target)); self.assertEqual(ring(target,now),[],kind)
    def test_first_reminder_of_a_trip(self):
        target=moved(filled()); self.assertEqual(ring(target,at(28,19)).count('trip'),2); self.assertEqual(ring(target,at(28,19,1)),[]); self.assertEqual(ring(target,at(29,19)),[]); self.assertEqual(ring(target,at(30,19)).count('trip'),2)
    def test_what_went_out_is_not_repeated(self):
        source=filled()
        for now,_ in self.TIMES: ring(source,now)
        target=moved(source)
        for now,_ in self.TIMES: self.assertEqual(ring(target,now),[])
        # An older backup returns to the same household: it knows what was sent in between.
        old=filled(); archive=json.loads(json.dumps(backup.export_data(old,'all')))
        for now,_ in self.TIMES[:2]: ring(old,now)
        target=backup.validated(archive,'all',old,TODAY); self.assertEqual([ring(target,now) for now,_ in self.TIMES[:2]],[[],[]]); self.assertEqual(set(ring(target,at(28,19,10))),{'trip','poll_result'})
        # Moved to another time after the backup: the time in the backup was never announced.
        old=filled(); archive=json.loads(json.dumps(backup.export_data(old,'all'))); old['bookings']['rows'][0].update(start='2026-12-28T05:00',end='2026-12-28T05:30',sent=True)
        self.assertEqual(ring(backup.validated(archive,'all',old,TODAY),at(28,6,20)),['booking'])
    def test_past_and_switched_off_stay_silent(self):
        source=filled(); target=moved(source); self.assertEqual(living.notices(target,at(28,6,20),PHONES,{'booking_enabled':False,'polls_enabled':False}),[])
        late=moved(source); self.assertEqual([x for x in ring(late,at(28,8)) if x=='booking'],[]); self.assertEqual(ring(late,at(31,19)),[],'a poll that ended long ago and a trip that began')
        source['bookings']['rows'][0]['remind']=0; source['trips']['rows'][0]['remind']=0; self.assertEqual([x for x in ring(moved(source),at(28,6,20))+ring(moved(source),at(30,19)) if x in ('booking','trip')],[])
    def test_nothing_counts_as_sent_before_a_device_is_chosen(self):
        target=moved(filled()); self.assertFalse(any(p['reminder']['enabled'] for p in target['people']))
        self.assertEqual(trips.notices(target,at(28,19),{}),[]); self.assertEqual(living.notices(target,at(28,6,20),{},ON),[]); self.assertEqual(ring(target,at(28,6,25)),['booking']); self.assertEqual(ring(target,at(28,20)).count('trip'),2)
    def test_damaged_marks_are_refused(self):
        archive=json.loads(json.dumps(backup.export_data(filled(),'all')))
        for change in (lambda x: x['trips']['rows'][0].update(told='early'),lambda x: x['polls'][0].update(told={})):
            bad=deepcopy(archive); change(bad); self.assertRaises(ValueError,backup.validated,bad,'all',planner.initial(),TODAY)
        archive['trips']['rows'][0]['told']=['early','other']; self.assertEqual(backup.validated(archive,'all',planner.initial(),TODAY)['trips']['rows'][0]['told'],['early'])
    def test_daily_messages_of_pets_and_timetables_keep_their_marks(self):
        data=home(); data['pets']=[pets.fresh(pets.clean_pet({'name':'Rex','kind':'dog'}))]; data['pets'][0]['sent']={'care:x:2026-12-27:day':'2026-12-27'}
        data['timetables']=[timetable.fresh(timetable.clean_plan({'name':'5b','type':'school','start':'2026-08-01'}),'ua')]; data['timetables'][0]['grid']=timetable.clean_grid([{'start':'08:00','end':'08:45'}]); data['timetables'][0]['sent']={'work:2026-12-27':'2026-12-27'}
        out=moved(data); self.assertEqual((out['pets'][0]['sent'],out['timetables'][0]['sent']),(data['pets'][0]['sent'],data['timetables'][0]['sent']))

class Checklist(unittest.TestCase):
    def reopened(self,manual=(),change=None):
        data=home(); row=next(r for r in data['weeks']['2026-12-21'] if r['task']=='bath')
        for item in manual: planner.toggle_checklist(row,item,True,TODAY)
        planner.toggle_done(row,True,BASE,data); archive=json.loads(json.dumps(backup.export_data(data,'all')))
        kept=next(r for r in archive['weeks']['2026-12-21'] if r['task']=='bath')
        if change: change(kept)
        out=backup.validated(archive,'all',planner.initial(),TODAY); row=next(r for r in out['weeks']['2026-12-21'] if r['task']=='bath'); self.assertEqual(len(row['checklist_done']),3)
        planner.toggle_done(row,False,BASE,out); return row['checklist_done']
    def test_reopening_after_an_import_only_opens_what_was_closed_with_the_task(self):
        self.assertEqual(self.reopened(),[]); self.assertEqual(self.reopened(['Dusche']),['Dusche']); self.assertEqual(self.reopened(['Waschbecken','Dusche','Spiegel']),['Waschbecken','Dusche','Spiegel'])
    def test_older_and_damaged_archives(self):
        self.assertEqual(len(self.reopened(change=lambda r: r.pop('checklist_auto'))),3)
        for value in (['Fenster'],'Dusche',[1]):
            with self.assertRaises(ValueError): self.reopened(change=lambda r,v=value: r.update(checklist_auto=v))

if __name__=='__main__': unittest.main()
