"""On a Sunday, Monday's chore belongs to a week that is not written down yet. It can be done all the same."""
import sys,pathlib,datetime;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from test_personal_live import household


async def test_mondays_chore_is_done_on_sunday(hass,hass_ws_client,hass_admin_user,freezer):
    rt,entry,erna,alex_calls,erna_calls,ws,pushes=await household(hass,hass_admin_user,hass_ws_client,None)
    # The clock is set after signing in, otherwise the sign-in itself would not be valid.
    # The next Sunday from today on: a clock that runs backwards would find a week that is already written down.
    today=datetime.datetime.now(datetime.timezone.utc).date(); sunday=today+datetime.timedelta(days=(6-today.weekday()) or 7); on=lambda n:(sunday+datetime.timedelta(days=n)).isoformat()
    freezer.move_to(on(0)+'T12:00:00+00:00')
    async def get(): await ws.send_json_auto_id({'type':'haushalt_planer/get'}); return (await ws.receive_json())['result']
    now=await get(); base={'minutes':15,'count':1,'mode':'weekly'}
    tasks=[{**base,'id':'vacuum','name':'Vacuum','days':[0],'fixed':'alex','checklist':['Hall','Kitchen']},{**base,'id':'windows','name':'Windows','days':[1],'fixed':'alex'},{**base,'id':'fridge','name':'Fridge','days':[0,1,2,3,4,5,6],'fixed':'alex','start_date':on(0)}]
    saved=await alex_calls('change',action='configure',revision=now['revision'],people=now['people'],tasks=tasks,preferences=now['preferences']); assert saved['success'],saved
    now=saved['result']; assert [x['date'] for x in now['rows'] if x['task']=='fridge']==[on(0)] and all(x['date']>=on(5) for x in now['next_rows'] if x['task']=='fridge')
    rows={x['task']:x for x in now['next_rows']}; vacuum=rows['vacuum']; assert vacuum['date']==on(1)
    # An account that may only tick its own tasks cannot reach somebody else's a day early either. Nobody gets the day after tomorrow.
    rt['policy']={**rt['policy'],'profiles':{**rt['policy'].get('profiles',{}),erna.id:{'role':'member','others':False}}}
    denied=await erna_calls('change',action='toggle',id=vacuum['id'],done=True); assert denied['error']['code']=='unauthorized',denied
    assert not (await alex_calls('change',action='toggle',id=rows['windows']['id'],done=True))['success']
    assert not any(x['task'] in ('vacuum','windows') for week in rt['data']['weeks'].values() for x in week)
    step=await alex_calls('change',action='checklist_toggle',id=vacuum['id'],item='Hall',done=True); assert step['success'],step
    started=next(x for x in step['result']['rows'] if x['id']==vacuum['id']); assert started['date']==on(0) and not started['done'] and started['checklist_done']==['Hall']
    done=await alex_calls('change',action='toggle',id=vacuum['id'],done=True); assert done['success'],done
    row=next(x for x in done['result']['rows'] if x['id']==vacuum['id']); assert row['done'] and row['date']==on(0)
    assert not any(x['task']=='vacuum' for x in done['result']['next_rows'])
    # Unticked, it is Monday's chore again.
    back=await alex_calls('change',action='toggle',id=vacuum['id'],done=False); assert back['success'],back
    assert not any(x['id']==vacuum['id'] for x in back['result']['rows']) and any(x['id']==vacuum['id'] for x in back['result']['next_rows'])
    again=await alex_calls('change',action='toggle',id=vacuum['id'],done=True); assert again['success'],again
    freezer.move_to(on(1)+'T08:00:00+00:00'); monday=await get(); assert monday['today']==on(1),monday['today']
    assert not any(x['task']=='vacuum' for x in monday['rows']) and any(x['task']=='windows' for x in monday['rows'])
