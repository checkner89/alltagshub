import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # the test package brings its own custom_components folder; ours has to be found first
from uuid import uuid4
from homeassistant.util import dt as dt_util
from test_personal_live import household


async def test_a_setup_sent_twice_after_a_lost_answer_counts_once(hass,hass_ws_client,hass_admin_user):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    today=dt_util.now().date().isoformat()
    await ws.send_json_auto_id({'type':'haushalt_planer/get'}); now=(await ws.receive_json())['result']
    prefs={**now['preferences'],'pets_enabled':True,'vehicles_enabled':True,'timetable_enabled':True,'maintenance_enabled':True,'booking_enabled':True}
    kid={'id':uuid4().hex[:16],'name':'Mia','days':[0,1,2,3,4,5,6],'budget':60,'absences':[],'entity':''}
    def step(**payload): return {**payload,'request_id':uuid4().hex}
    car=dict(action='vehicle_add',name='Car',plate='',fuel='petrol',odometer_entity='',finance=False,held='owned')
    steps=[step(action='configure',revision=now['revision'],people=[*now['people'],kid],tasks=now['tasks'],preferences=prefs),
           step(**car),step(**car),  # two cars with the same name are two cars
           step(action='pet_add',name='Luna',species='dog'),
           step(action='timetable_add',type='school',person=kid['id'],name='',start=today,end='',days=[0,1,2,3,4],rotation=1,pause_school=True,pause_public=True,grid=[{'kind':'lesson','start':'08:00','end':'08:45'}]),
           step(action='maintenance_add',name='Check smoke alarms',category='safety',unit='years',interval=1,due=today,room_id='',entity='',note=''),
           step(action='booking_place_save',name='Washing machine',icon='laundry',max_hours=0,note='')]
    # Every answer is lost, so everything is sent again, the first one with a revision that is long gone.
    for x in steps:
        for _ in range(2):
            saved=await alex_calls('change',**x); assert saved['success'],(x['action'],saved)
    data=rt['data']
    assert [p['name'] for p in data['people']].count('Mia')==1 and next(p for p in data['people'] if p['name']=='Mia')['id']==kid['id']
    assert [v['name'] for v in data['vehicles']]==['Car','Car'] and len(data['pets'])==1 and len(data['timetables'])==1
    assert [m['name'] for m in data['maintenance']].count('Check smoke alarms')==1 and len(data['bookings']['places'])==1
    # The number belongs to one content and one account.
    assert not (await alex_calls('change',**{**steps[1],'name':'Other'}))['success']
    assert not (await alex_calls('change',**{**steps[1],'request_id':'short'}))['success']
