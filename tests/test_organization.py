import sys,types,unittest
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
name='organization_test_package'
p=types.ModuleType(name);p.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[name]=p
from organization_test_package.organization import clean_inventory,clean_reminder,change_organization,inventory_view,unlink_inventory_rooms,elapsed_timers
from organization_test_package.access_policy import can_change
class OrganizationTests(unittest.TestCase):
    def setUp(self):
        self.data={'rooms':[{'id':'r','name':'Kitchen'}]}
        self.today=date(2026,12,1)
    def test_inventory_and_warranty(self):
        p={'action':'inventory_add','name':'Coffee machine','category':'appliance','room_id':'r','purchase_date':'2026-01-01','warranty_until':'2028-01-01','documents':[{'name':'Invoice','reference':'Binder 1'}]}
        change_organization(self.data,p,self.today)
        row=self.data['inventory'][0]
        self.assertEqual(inventory_view(self.data)[0]['room_name'],'Kitchen')
        with self.assertRaises(ValueError): clean_inventory(self.data,{**p,'warranty_until':'2025-01-01'})
        with self.assertRaises(ValueError): change_organization(self.data,{'action':'inventory_delete','id':row['id'],'version':row['version']},self.today)
        change_organization(self.data,{'action':'inventory_maintenance','id':row['id'],'version':row['version'],'template':'descale','title':'Descale coffee machine','due':'2027-01-01'},self.today)
        self.assertEqual(self.data['maintenance'][0]['unit'],'months')
        self.assertEqual(self.data['maintenance'][0]['interval'],3)
        unlink_inventory_rooms(self.data,[])
        self.assertEqual(row['room_id'],'')
    def test_inventory_entity_and_parts(self):
        p={'action':'inventory_add','name':'Filter','entity':'sensor.runtime','parts':[{'name':'Replacement','quantity':1,'minimum':2}]}
        change_organization(self.data,p,self.today)
        row=self.data['inventory'][0]
        self.assertEqual(row['parts'][0]['minimum'],2)
        change_organization(self.data,{'action':'inventory_maintenance','id':row['id'],'version':row['version'],'template':'filter','title':'Replace filter','due':'2027-01-01'},self.today)
        self.assertEqual(self.data['maintenance'][0]['entity'],'sensor.runtime')
        with self.assertRaises(ValueError): clean_inventory(self.data,{**p,'parts':[{'name':'Bad','quantity':-1}]})
        with self.assertRaises(ValueError): clean_inventory(self.data,{**p,'entity':'invalid'})

    def test_pet_care_and_tag_validation(self):
        p={'action':'inventory_add','name':'Bella','category':'pet','tag':'pet_1','care':[{'kind':'walk','date':'2026-12-01','caregiver':'Family','note':'Park'}]}
        change_organization(self.data,p,self.today)
        row=self.data['inventory'][0]
        self.assertEqual(row['care'][0]['kind'],'walk')
        self.assertEqual(row['tag'],'pet_1')
        with self.assertRaises(ValueError): clean_inventory(self.data,{**p,'category':'other'})
        with self.assertRaises(ValueError): clean_inventory(self.data,{**p,'tag':'https://example.com'})
        with self.assertRaises(ValueError): clean_inventory(self.data,{**p,'care':[{'kind':'unknown','date':'2026-12-01'}]})

    def test_adaptive_interval_suggestion(self):
        from organization_test_package.maintenance import suggested_interval
        item={'unit':'months','counter_every':100,'history':[{'completed_on':x} for x in ('2026-01-01','2026-01-31','2026-03-02','2026-04-11')]}
        self.assertEqual(suggested_interval(item),30)
        self.assertIsNone(suggested_interval({**item,'counter_every':0}))
        self.assertIsNone(suggested_interval({**item,'history':item['history'][:3]}))

    def test_counter_duplicate_and_invalid_values(self):
        from organization_test_package.maintenance import change_maintenance,counter_update
        change_maintenance(self.data,{'action':'maintenance_add','name':'Filter','due':'2027-01-01','entity':'sensor.hours','counter_every':10},self.today)
        row=self.data['maintenance'][0]
        self.assertFalse(counter_update(self.data,'sensor.hours','unavailable',self.today))
        self.assertFalse(counter_update(self.data,'sensor.hours',True,self.today))
        self.assertTrue(counter_update(self.data,'sensor.hours',100,self.today))
        self.assertTrue(counter_update(self.data,'sensor.hours',110,self.today))
        self.assertEqual(row['due'],self.today.isoformat())
        self.assertEqual(row['version'],2)
        self.assertFalse(counter_update(self.data,'sensor.hours',111,self.today))

    def test_absolute_threshold_unit_and_rearm(self):
        from organization_test_package.maintenance import change_maintenance,counter_update
        change_maintenance(self.data,{'action':'maintenance_add','name':'Filter','due':'2027-01-01','entity':'sensor.pressure','threshold_mode':'above','threshold_value':20,'threshold_unit':'Pa'},self.today)
        row=self.data['maintenance'][0]
        self.assertFalse(counter_update(self.data,'sensor.pressure',25,self.today,'kPa'))
        self.assertFalse(counter_update(self.data,'sensor.pressure','unavailable',self.today,'Pa'))
        self.assertTrue(counter_update(self.data,'sensor.pressure',20,self.today,'Pa'))
        self.assertEqual(row['due'],self.today.isoformat())
        self.assertFalse(counter_update(self.data,'sensor.pressure',30,self.today,'Pa'))
        self.assertTrue(counter_update(self.data,'sensor.pressure',19,self.today,'Pa'))
        self.assertTrue(counter_update(self.data,'sensor.pressure',22,self.today,'Pa'))

    def test_exact_reminder_and_version(self):
        change_organization(self.data,{'action':'reminder_add','title':'Pickup','date':'2026-12-01','time':'08:30'},self.today)
        r=self.data['household_reminders'][0]
        with self.assertRaises(ValueError): clean_reminder({'title':'Bad','date':'2026-12-01','time':'25:00'})
        with self.assertRaises(ValueError): change_organization(self.data,{'action':'reminder_done','id':r['id'],'version':0,'done':True},self.today)
        change_organization(self.data,{'action':'reminder_done','id':r['id'],'version':r['version'],'done':True},self.today)
        self.assertTrue(r['done'])
    def test_shared_timer_transitions_and_expiry_once(self):
        now=datetime(2026,12,6,9,0,tzinfo=timezone.utc)
        change_organization(self.data,{'action':'timer_start','title':'Laundry','seconds':60},self.today,now=now)
        timer=self.data['household_timers'][0]
        self.assertEqual(elapsed_timers(self.data,now+timedelta(seconds=59)),[])
        self.assertEqual(elapsed_timers(self.data,now+timedelta(seconds=60)),[timer['id']])
        self.assertEqual(elapsed_timers(self.data,now+timedelta(seconds=61)),[])
        with self.assertRaises(ValueError): change_organization(self.data,{'action':'timer_ack','id':timer['id'],'version':1},self.today,now=now)
        change_organization(self.data,{'action':'timer_ack','id':timer['id'],'version':2},self.today,now=now)
        self.assertEqual(timer['status'],'acknowledged')
        with self.assertRaises(ValueError): change_organization(self.data,{'action':'timer_start','title':'Bad','seconds':86401},self.today,now=now)
        for role in ('child','guest','kiosk','display','blocked'):
            self.assertFalse(can_change({'role':role},'timer_start'))

    def test_a_cooking_plan_replaces_the_own_one_only(self):
        now=datetime(2026,12,6,17,0,tzinfo=timezone.utc); plan=lambda who,*items: change_organization(self.data,{'action':'timer_plan','items':[{'title':t,'seconds':s} for t,s in items]},self.today,now=now,person=who)
        plan('a',('Rice',600),('Roast',60)); plan('b',('Soup',300)); plan('a',('Rice',900))
        self.assertEqual([(x['title'],x['person'],x['status']) for x in self.data['household_timers']],[('Soup','b','running'),('Rice','a','running')])
        self.assertEqual(elapsed_timers(self.data,now+timedelta(seconds=300)),[self.data['household_timers'][0]['id']])
        before=[dict(x) for x in self.data['household_timers']]
        for bad in ([],[('Rice',0)],[('',60)],[('x',60)]*9):
            with self.assertRaises(ValueError): plan('a',*bad)
        for x in range(8): change_organization(self.data,{'action':'timer_start','title':'T','seconds':60},self.today,now=now)
        with self.assertRaises(ValueError): plan('a',('Rice',60),('Roast',60))
        self.assertEqual(self.data['household_timers'][:2],before)
        for role in ('child','guest','kiosk','display','blocked'): self.assertFalse(can_change({'role':role},'timer_plan'))

    def test_no_restricted_role_access(self):
        for role in ('child','guest','kiosk','display','blocked'):
            self.assertFalse(can_change({'role':role},'inventory_add'))
            self.assertFalse(can_change({'role':role},'reminder_add'))
        self.assertTrue(can_change({'role':'admin'},'inventory_add'))
        self.assertTrue(can_change({'role':'member'},'reminder_add'))

    def test_recurring_reminder_snooze_preserves_anchor_and_skips_missed_cycles(self):
        change_organization(self.data,{'action':'reminder_add','title':'Bins','date':'2026-11-17','repeat':'weekly','time':'08:00'},self.today)
        row=self.data['household_reminders'][0]
        change_organization(self.data,{'action':'reminder_snooze','id':row['id'],'version':1},self.today)
        self.assertEqual(row['date'],'2026-11-17')
        self.assertEqual(row['snooze_date'],'2026-12-02')
        with self.assertRaises(ValueError):
            change_organization(self.data,{'action':'reminder_done','id':row['id'],'version':2,'done':True},self.today)
        change_organization(self.data,{'action':'reminder_done','id':row['id'],'version':2,'done':True},date(2026,12,2))
        self.assertEqual(row['date'],'2026-12-08')
        self.assertEqual(row['snooze_date'],'')
        self.assertFalse(row['done'])
        with self.assertRaises(ValueError): clean_reminder({'title':'Bad','date':'2026-12-01','repeat':'arbitrary'})
        for role in ('child','guest','kiosk','display','blocked'):
            self.assertFalse(can_change({'role':role},'reminder_snooze'))

class DocumentLinkTests(unittest.TestCase):
    def test_links_with_sign_in_tokens_are_refused(self):
        from organization_test_package.organization import doc_reference
        self.assertEqual(doc_reference('Ordner Keller'),'Ordner Keller')
        self.assertEqual(doc_reference('https://example.org/manual.pdf'),'https://example.org/manual.pdf')
        self.assertEqual(doc_reference('/media/local/manual.pdf'),'/media/local/manual.pdf')
        for bad in ('https://ha.example/api/x?token=abc','/media/local/x.pdf?authSig=1','https://d.example/f#access_token=z'):
            with self.assertRaises(ValueError): doc_reference(bad)
