import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
from datetime import date,timedelta
from test_care_live import start


async def test_the_look_back_adds_up_and_keeps_to_the_rights(hass,hass_ws_client,hass_admin_user,freezer):
    hass.states.async_set('person.alex','home',{'user_id':hass_admin_user.id})
    rt,entry=await start(hass); client=await hass_ws_client(hass)  # sign in before the clock is moved
    year=date.today().year+1; freezer.move_to(f'{year}-12-31T12:00:00+00:00')  # always ahead, a clock never runs backwards
    mine,other='alex','mila'
    from custom_components.haushalt_planer.planner import configure,ensure,monday
    base={'days':[0,1,2,3,4,5,6],'budget':0,'absences':[]}
    await rt['apply'](lambda d,t:configure(d,[{**base,'id':mine,'name':'Alex','entity':'person.alex'},{**base,'id':other,'name':'Mila'}],[],t),'test'); data=rt['data']
    for i in range(60):
        day=date(year,3,2)+timedelta(days=i); who=mine if i%3 else other
        data['weeks'].setdefault(monday(day).isoformat(),[]).append({'id':'y'+str(i),'task':'t'+who,'name':'Mine' if who==mine else 'Other','date':day.isoformat(),'person':who,'person_name':'','minutes':10,'done':True,'skipped':False,'completed_at':day.isoformat()+'T18:00:00+01:00'})
    ensure(data,date(year,12,31)); assert not [k for k in data['weeks'] if k<f'{year}-06'] and data['year_tally']['years'][str(year)]
    async def ask():
        await client.send_json_auto_id({'type':'haushalt_planer/home','payload':{'action':'year_review'}}); return await client.receive_json()
    answer=await ask(); view=answer['result']; assert answer['success'] and view['ready'] and view['year']==year and view['household']['total']==60
    assert [x['name'] for x in view['household']['tasks']]==['Mine','Other']
    assert view['personal']['total']==40 and [x['name'] for x in view['personal']['tasks']]==['Mine']
    # Reading changes nothing.
    revision=data['revision']; await ask(); assert rt['data']['revision']==revision
