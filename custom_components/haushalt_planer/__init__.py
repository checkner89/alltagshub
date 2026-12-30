import asyncio
import logging
from contextlib import suppress
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import quote
from datetime import timedelta,date,datetime,time,timezone
from uuid import uuid4
from homeassistant.exceptions import HomeAssistantError
import voluptuous as vol
from homeassistant.components import frontend,panel_custom,websocket_api
from homeassistant.components.calendar import DATA_COMPONENT as CALENDAR_COMPONENT, CalendarEntityFeature
from homeassistant.helpers.entity_component import async_update_entity
from homeassistant.helpers.storage import Store
from aiohttp import ClientSession, DummyCookieJar
from aiohttp import ClientError, ClientTimeout
from time import monotonic
import json
from homeassistant.helpers.event import async_call_later, async_track_time_change
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.const import Platform
from homeassistant.core import Context,SupportsResponse,callback
from homeassistant.auth.permissions.const import POLICY_READ,POLICY_CONTROL
from . import calendar_privacy as privacy, store_guard
from .calendar_read import clean_calendar_ids,clean_days,calendar_events,CalendarReadSlots,MAX_CALENDAR_SOURCES
from . import calendar_planning as cp
from .bridge_entity import DATA_SIGNAL,shared_identity
from .entity import CARE_SIGNAL
import homeassistant.helpers.config_validation as cv
from .ha_bridge import find_open_row,find_task_id,newly_completed,split_summary
from .holidays import HolidayCache, holiday_all, holiday_view, holiday_window, rolling_school_start
from .collection import clean_collection,collection_tasks,collection_plan,collection_prune
from homeassistant.util import dt as dt_util
from .security import Access,hash_password,verify_password,confirmed_password
from .shopping import change_shopping,offline_conflict
from .shopping_card import change_card
from .dashboard_cards import card_data
from . import family_circles, work_planning, household_tools, household_ledger
from . import household_sources as sources
from .kitchen_catalog import change_catalog, barcode, week_copy_preview,store_zone_jobs
from .pantry import change_pantry
from .undo import step as take_step,take_back
from .recipe_media import Media
from .cooking_journal import personal_cooking_notes
from . import mealie_sync,tandoor_sync,grocy_import
from .kitchen_recipe import HA_LINK_FIELDS,clean_ha_links,recipe_ha_action
from .cooking_consumption import consumption_preview,apply_consumption
from .kitchen_foods import change_food_catalog
from .recipe_library import recipe_page,recipe_detail,recipe_image,recipe_card_previews,save_recipe,rate_recipe,forget_ratings,import_archive,change_recipe_collections
from .recipe_upload import Upload
from .recipe_source import fetch_recipe_source,normalize_image,validate_url as validate_recipe_url,page_recipe
from .recipe_document import document_payload,extract_document
from .currency import household_currency,sensor_km
from .meals import save_generated_meal,change_meals,apply_week_suggestion,meal_week,week_start,clean_calendar_entity,batch_sources,meal_prep_reminder
from .rooms import clean_rooms,assign_rooms,resolve_room_links
from .ha_areas import area_catalog,area_entities
from .ingredients import ingredient_report,add_missing,meal_change_preview,shopping_sync_preview
from .meal_suggestions import suggest_recipes
from .weekly_suggestions import suggest_week
from .intelligent_household import filtered_recipes, shopping_preview, task_advice, device_signals, fairness_summary
from .shopping_budget import change_budget
from . import enable_banking as eb
from .bank_import import add_rows as bank_add_rows
from homeassistant.components.http import HomeAssistantView
from .health import problems as health_problems
from homeassistant.helpers import issue_registry as ir
ISSUE_KEYS=('ai_entity_missing_text','ai_entity_missing_image','collection_calendar_missing','device_link_missing')
from .maintenance import change_maintenance,counter_baselines,counter_update,item_by_id,unlink_rooms
from .organization import ACTIONS as organization_actions,change_organization,unlink_inventory_rooms,elapsed_timers
from .vehicles import ACTIONS as vehicle_actions,MEMBER_ACTIONS as vehicle_member_actions,change_vehicles,import_remote,pending_push,push_params,link_defaults,without_costs
from . import spritmonitor as sm
from .backup import Backup,create_archive,read_archive,rests as backup_rests,install_media,commit_archive_restore,finish_archive_restore
from . import settings_recovery
from .dashboard import clean_layout,user_layout
from .metrics import metrics,household_milestone,progress_events
from .search import search_household
from .snapshot import extra,snapshot
from .frontend_files import FrontendFiles
from . import connected_household
from .insights import project_insights
from .read_cache import ReadCache
from .rewards import reward_summary,change_reward,child_reward_summary,change_child_reward,adult_reward_summary,adjust_points,distribute_reward
from .child_wallet import wallet_view,change_wallet
from . import task_swaps,reward_devices,celebrations,household_actions,care,cycle,pets,timetable,todos,moving,links,messages,kitty,living,moves,trips,places,drive,vitals_service,outbox,store_pictures,item_pictures,trip_invoice,message_media
from .tomorrow import tomorrow_view,apply_tomorrow
from .year_review import year_review
from .family_plan import family_plan_view,change_family_plan,child_help_view,child_help_admin_view,change_child_help
from . import private_hub, ai_assistant, access_policy as policy
from . import vet_search
from .finance_templates import generate_due
from .sessions import Sessions
from . import platform_core as platform
from .private_records import require
from .wall import PinGuard,check_pin,clean_pin,hash_pin
from .wall_identity import WallSessions, wall_options, redact_calendar, kiosk_pin, append_wall_audit
from .wall_background import BackgroundError,WallBackgrounds,used as used_backgrounds
from .wall_actions import address_qr, action_key, action_lookup, clean_secret, action_response, prune_secrets
from .home_server import ServerError
from .importers import MAX_MEALIE,MAX_MEALIE_IMAGE,MAX_MEALIE_PHOTOS,add_recipes,clean_base_url,clean_token,mealie_image_path,mealie_recipe,shopping_rows
from . import voice
from .connections import Connections,MODULES,clean_config as clean_connection,clean_options
from .push_texts import push_language, push_date, tx
from functools import partial
from .entity import SIGNAL
from .availability import blocked_days,busy_intervals
from .planner import early_row,take_early,give_back,create_occurrence,assign_arrival,set_done_by,reschedule_slot,ensure_after,set_homeoffice,set_time_off,set_homeoffice_tasks,set_task_duration,task_conflict,ticked_at,presence_status,clean_reminder,quiet_at,preferences,clean_preferences,effective_people,device_complete,device_create,complete_checked,reset_household,initial,clean,ensure,generate,monday,closed,edit_occurrence,available_on,configure,add_task,add_absence,add_family_absence,preview_absence,recover_overdue,reminder_jobs,set_actual,toggle_done,toggle_checklist,claim_person,self_assign,archive_backlog
_LOGGER=logging.getLogger(__name__)
DOMAIN='haushalt_planer'; URL='/haushalt_planer_static'
PLATFORMS=[Platform.SENSOR,Platform.BINARY_SENSOR,Platform.TODO,Platform.CALENDAR,Platform.BUTTON]

def publish_metrics(hass,rt):
    if hass.data.get(DOMAIN) is not rt: return
    today=dt_util.now().date(); data=rt['data']; stamp=(data['revision'],today)
    rt['live'].publish(stamp)
    if stamp!=rt.get('data_stamp'):
        rt['data_stamp']=stamp; async_dispatcher_send(hass,DATA_SIGNAL)
    if stamp==rt.get('metrics_stamp'): return
    signals={}
    try: values=metrics(data,today,signals)
    except (ValueError,TypeError,KeyError):
        _LOGGER.exception('Alltagshub metric calculation failed')
        values={}
        signals.clear()
    rt['metrics_stamp']=stamp
    progressed=progress_events(rt,signals)
    for event_type in progressed:hass.bus.async_fire(event_type,{})
    if any(x in progressed for x in ('alltagshub_level_up','alltagshub_achievement_unlocked','alltagshub_challenge_completed')):celebrate(hass,rt,'progress')
    if values!=rt.get('metrics'):
        previous=(rt.get('metrics') or {}).get('progress_attributes')
        current=values.get('progress_attributes')
        rt['metrics']=values
        event=household_milestone(rt,previous,current)
        if event:hass.bus.async_fire('alltagshub_household_milestone',event)
        async_dispatcher_send(hass,SIGNAL)
def fire_pets(hass,before,after,source):
    """Somebody fed a pet or went for a walk. Notes are not part of the event."""
    known={x['id'] for pet in before.get('pets',[]) for x in pet['log']}
    for pet in after.get('pets',[]):
        for x in pet['log']:
            if x['id'] not in known and x['kind']!='note': hass.bus.async_fire('haushalt_planer_pet_logged',{'pet':pet['name'],'kind':x['kind'],'person':x['by'],'time':x['at'],'source':source})

def fire_changes(hass,before,after,source):
    """HA events for automations: completed tasks and new shopping items. No notes or private data."""
    for r in newly_completed(before,after):
        hass.bus.async_fire('haushalt_planer_task_completed',{'task':r.get('name',''),'person':r.get('person_name',''),'date':r.get('date',''),'source':source})
    known={x.get('id') for x in before.get('shopping',[])}
    for item in after.get('shopping',[]):
        if item.get('id') not in known:
            hass.bus.async_fire('haushalt_planer_shopping_item_added',{'name':item.get('name',''),'quantity':item.get('quantity',''),'source':source})
    fire_pets(hass,before,after,source)
    rt=hass.data.get(DOMAIN)
    if rt and source!='grocy' and before.get('pantry')!=after.get('pantry') and 'connections' in rt: rt['connections'].pantry_changed()
    if rt and preferences(after)['celebrations']['enabled'] and (reached:=celebrations.finished(before,after,dt_util.now().date().isoformat())):
        celebrate(hass,rt,*reached)

def light_state(state):
    """What it takes to put a light back the way it was."""
    if state.state!='on': return None
    a=state.attributes; mode=a.get('color_mode'); out={}
    if a.get('brightness') is not None: out['brightness']=a['brightness']
    key={'color_temp':'color_temp_kelvin','rgb':'rgb_color','rgbw':'rgbw_color','rgbww':'rgbww_color','xy':'xy_color','hs':'hs_color'}.get(mode)
    if key and a.get(key) is not None: out[key]=a[key]
    if a.get('effect') not in (None,'','None','off'): out['effect']=a['effect']
    return out

async def flash_lights(hass,lights,color,pause=0.9):
    """Three short flashes, then every light goes back to exactly what it showed before."""
    found=[(e,s) for e in lights if (s:=hass.states.get(e)) is not None and s.state in ('on','off')]
    async def switch(entity,service,values=None):
        try:
            async with asyncio.timeout(5): await hass.services.async_call('light',service,{'entity_id':entity,**(values or {})},blocking=True)
        except Exception: _LOGGER.debug('Celebration light unavailable',exc_info=True)
    async def all_lights(level):
        def values(state):
            modes=set(state.attributes.get('supported_color_modes') or [])
            return {**({'brightness':level} if modes-{'onoff'} else {}),**({'rgb_color':color} if modes&{'rgb','rgbw','rgbww','xy','hs'} else {})}
        await asyncio.gather(*(switch(e,'turn_on',values(s)) for e,s in found))
    try:
        for level in (255,70,255,70,255):
            await all_lights(level); await asyncio.sleep(pause)
    finally:
        await asyncio.shield(asyncio.gather(*(switch(e,'turn_off') if (old:=light_state(s)) is None else switch(e,'turn_on',old) for e,s in found)))

def celebrate(hass,rt,occasion,person='',force=False):
    """Start a celebration in the background. Returns whether there is something to do."""
    prefs=preferences(rt['data']); cfg=celebrations.clean_celebrations(prefs['celebrations']); now=dt_util.now(); day=now.date().isoformat()
    seen=rt.setdefault('celebrated',{})
    if not force:
        if prefs['vacation_mode'] or not celebrations.allowed(cfg,occasion,now.strftime('%H:%M')): return False
        # Undoing and ticking again must not start the party a second time.
        if occasion in ('day','person') and seen.get((occasion,person))==day: return False
    elif not (cfg['lights'] or cfg['tts'] and cfg['speakers']): return False
    if rt.get('celebrating'): return False
    seen[(occasion,person)]=day; rt['celebrating']=True
    name=next((p['name'] for p in rt['data']['people'] if p['id']==person),'') if cfg['names'] else ''
    message=celebrations.line(push_language(hass.config.language),occasion,name)
    async def speak():
        if not cfg['tts'] or not cfg['speakers'] or not hass.services.has_service('tts','speak'): return
        try:
            async with asyncio.timeout(20): await hass.services.async_call('tts','speak',{'entity_id':cfg['tts'],'media_player_entity_id':cfg['speakers'],'message':message},blocking=True)
        except Exception: _LOGGER.warning('Celebration announcement could not be played')
    async def run():
        try: await asyncio.gather(flash_lights(hass,cfg['lights'],celebrations.COLORS[cfg['color']]),speak())
        finally: rt['celebrating']=False
    hass.async_create_background_task(run(),'alltagshub celebration')
    return True

def presence_now(hass,data):
    return {p['entity']:state.state for p in data['people'] if p.get('entity','').startswith('person.') and (state:=hass.states.get(p['entity'])) is not None}

async def notify_assigned(hass,rt,before,after):
    """Tell whoever just got a task from a device. Personal reminder settings and quiet hours apply."""
    old={r['id']:r.get('person') for items in before['weeks'].values() for r in items}
    wanted={t['id'] for t in after['tasks'] if t.get('event_notify')}
    if not wanted or preferences(after)['vacation_mode']: return
    people={p['id']:p for p in after['people']}; clock=dt_util.now().strftime('%H:%M')
    for r in [r for items in after['weeks'].values() for r in items if r['task'] in wanted and r.get('event_created') and r.get('person') and not closed(r) and old.get(r['id'])!=r['person']]:
        cfg=clean_reminder(people.get(r['person'],{}).get('reminder',{}))
        if not cfg['enabled'] or quiet_at(cfg,clock) or not hass.services.has_service('notify',cfg['service']): continue
        lang=cfg['language'] if cfg['language']!='auto' else push_language(hass.config.language)
        message=tx(lang,'Bitte öffne Alltagshub für deine Erinnerungen.','Open Alltagshub to review your reminders.') if cfg.get('private_push') else r['name'][:100]
        try: await hass.services.async_call('notify',cfg['service'],{'title':tx(lang,'Neue Aufgabe für dich','New task for you'),'message':message},blocking=True)
        except Exception: _LOGGER.warning('New task notification could not be delivered')

async def switch_reward(hass,entity,on):
    async with asyncio.timeout(10): await hass.services.async_call(entity.split('.')[0],'turn_on' if on else 'turn_off',{'entity_id':entity},blocking=True)

async def start_rewards(hass,data):
    """Switch on what was just redeemed. A device that does not answer refuses the reward, so no points are lost."""
    started=[]
    for row in reward_devices.waiting(data):
        state=hass.states.get(row['entity'])
        if state is None or state.state in ('unavailable','unknown'): raise ValueError('Reward device unavailable')
        try: await switch_reward(hass,row['entity'],True)
        except Exception as err: raise ValueError('Reward device unavailable') from err
        started.append(reward_devices.begin(data,row['id'],dt_util.now()))
    return started

def announce_rewards(hass,rt,before,after):
    """Celebrate new redemptions and, only if an administrator allowed it, name them in an HA event."""
    prefs=preferences(after)
    for person,shop in after.get('reward_shop',{}).items():
        known={x['id'] for x in before.get('reward_shop',{}).get(person,{}).get('redemptions',[])}
        for row in shop['redemptions']:
            if row['id'] in known: continue
            session=next((x for x in reward_devices.open_sessions(after) if x['id']==row['id']),{})
            if prefs['reward_events']:
                hass.bus.async_fire('alltagshub_reward_granted',{'person':next((p['name'] for p in after['people'] if p['id']==person),''),'reward':row['title'],'points':row['cost'],
                    'entity_id':session.get('entity',''),'minutes':session.get('minutes',0),'until':session.get('until','')})
            celebrate(hass,rt,'reward',person)

async def async_setup(hass,config):
    files=await hass.async_add_executor_job(FrontendFiles,Path(__file__).parent/'static','0.93.0-beta.7')
    hass.http.register_view(FrontendFilesView(files)); hass.data[DOMAIN+'_frontend']=files
    websocket_api.async_register_command(hass,ws_get); websocket_api.async_register_command(hass,ws_home); websocket_api.async_register_command(hass,ws_vet); websocket_api.async_register_command(hass,ws_care); websocket_api.async_register_command(hass,ws_cycle); websocket_api.async_register_command(hass,ws_todos); websocket_api.async_register_command(hass,ws_change); websocket_api.async_register_command(hass,ws_unlock); websocket_api.async_register_command(hass,ws_lock); websocket_api.async_register_command(hass,ws_recipe_upload); websocket_api.async_register_command(hass,ws_recipe_read); websocket_api.async_register_command(hass,ws_recipe_source); websocket_api.async_register_command(hass,ws_recipe_document); websocket_api.async_register_command(hass,ws_ai_draft); websocket_api.async_register_command(hass,ws_meal_read); websocket_api.async_register_command(hass,ws_maintenance_history); websocket_api.async_register_command(hass,ws_spritmonitor); websocket_api.async_register_command(hass,ws_backup); websocket_api.async_register_command(hass,ws_dashboard); websocket_api.async_register_command(hass,ws_room_catalog); websocket_api.async_register_command(hass,ws_search); websocket_api.async_register_command(hass,ws_reward); websocket_api.async_register_command(hass,ws_private); websocket_api.async_register_command(hass,ws_access); websocket_api.async_register_command(hass,ws_platform); websocket_api.async_register_command(hass,ws_product_lookup); websocket_api.async_register_command(hass,ws_calendar_read); websocket_api.async_register_command(hass,ws_calendar_plan); websocket_api.async_register_command(hass,ws_wall); websocket_api.async_register_command(hass,ws_import); websocket_api.async_register_command(hass,ws_bank); hass.http.register_view(BankCallbackView())
    from . import link_service
    link_service.register(hass)
    async def log_care(call):
        await async_log_care(hass,call)
    async def authorize_action(call,rt):
        # A HA automation with no user context remains a trusted system action.
        # Direct user calls must obey the same restrictions as connected actions.
        if call.context.user_id is not None:
            await connected_identity(call,rt)
    vitals_service.register(hass,authorize_action)
    async def complete_task(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        def mutate(data,today):
            task=call.data.get('task_id') or call.data.get('task','')
            if not task: raise ValueError('Specify task_id or task.')
            due=call.data.get('date')
            if due: due=due.isoformat()
            person=call.data.get('person','')
            exact=find_task_id(data,task)
            if exact is not None and exact.get('done'):
                if (due and exact.get('date')!=due) or (person and exact.get('person')!=person and str(exact.get('person_name','')).casefold()!=person.casefold()):
                    raise ValueError('Occurrence does not match the requested date or person.')
                return {'task':exact.get('name',''),'person':exact.get('person_name',''),'date':exact.get('date',''),'id':exact['id'],'already_done':True}
            if call.data.get('task_id') and exact is None: raise ValueError('Occurrence not found.')
            row=find_open_row(data,today,task,person,due,call.data.get('strict',False))
            if row is None: raise ValueError('No unique matching open task.')
            complete_checked(data,row,True,dt_util.now()); row['completion_source']='action'
            return {'task':row.get('name',''),'person':row.get('person_name',''),'date':row.get('date',''),'id':row['id'],'already_done':False}
        try: return await rt['apply'](mutate,'action',guard=lambda:authorize_action(call,rt))
        except ValueError as err: raise HomeAssistantError(str(err)) from err
    async def add_shopping_item(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        def mutate(data,today):
            if not preferences(data)['shopping_enabled']: raise ValueError('Shopping list is disabled.')
            name,quantity=split_summary(call.data['name'])
            change_shopping(data,{'action':'shopping_add','name':name,'quantity':call.data.get('quantity') or quantity})
        try: await rt['apply'](mutate,'action',guard=lambda:authorize_action(call,rt))
        except ValueError as err: raise HomeAssistantError(str(err)) from err
    async def add_packing_item(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        def mutate(data,today):
            if not preferences(data)['trips_enabled']: raise ValueError('Trips are switched off in Alltagshub.')
            return trips.add_action(data,call.data,dt_util.now(),people_names(data),household_actions.find_person(data,call.data.get('person','')))
        try: return await rt['apply'](mutate,'action',guard=lambda:authorize_action(call,rt))
        except ValueError as err: raise HomeAssistantError(str(err)) from err
    async def add_task_action(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        try: return await rt['apply'](lambda data,today:household_actions.create_task(data,call.data,today),'action',guard=lambda:authorize_action(call,rt),in_executor=True)
        except (ValueError,TypeError) as err: raise HomeAssistantError(str(err)) from err
    async def add_recipe_action(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        await authorize_action(call,rt)
        try:
            url=validate_recipe_url(call.data['url']) if call.data.get('url') else ''
            if not url and not call.data.get('title','').strip(): raise ValueError('Specify url or title.')
            found={}
            if url and not any(r.get('link')==url for r in rt['data'].get('recipes',[])):
                if not preferences(rt['data'])['recipes_enabled']: raise ValueError('Recipe module disabled')
                if rt.get('recipe_source_busy'): raise ValueError('Another recipe is being imported. Please retry shortly.')
                rt['recipe_source_busy']=True
                try: page=await fetch_recipe_source(url)
                except (ClientError,OSError,asyncio.TimeoutError): raise ValueError('Recipe page unavailable') from None
                finally: rt['recipe_source_busy']=False
                found=await hass.async_add_executor_job(page_recipe,page['source'])
                found['image']=page.get('image','')
            image=found.pop('image','')
            typed={k:call.data[k] for k in ('title','ingredients','instructions') if call.data.get(k)}
            if 'servings' in call.data: typed['yield']=str(call.data['servings'])
            if 'minutes' in call.data: typed['totalTime']=str(call.data['minutes'])+' min'
            def mutate(data,today):
                result=household_actions.create_recipe(data,{**found,**typed},url)
                if result['created'] and image:
                    # The picture is optional: a full or unwritable store keeps the text.
                    try: data['recipes'][-1]['images']=[rt['media'].save(image)]
                    except (ValueError,OSError): pass
                return result
            return await rt['apply'](mutate,'action',with_media=True,guard=lambda:authorize_action(call,rt))
        except (ValueError,TypeError,UnicodeError) as err: raise HomeAssistantError(str(err)) from err
    async def plan_meal_action(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        try: return await rt['apply'](lambda data,today:household_actions.create_meal(data,call.data,today),'action',guard=lambda:authorize_action(call,rt))
        except (ValueError,TypeError) as err: raise HomeAssistantError(str(err)) from err
    async def connected_identity(call,rt):
        return await shared_identity(hass,rt,call.context.user_id)
    async def connected_overview(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        async with rt['lock']:
            await connected_identity(call,rt)
            return connected_household.week_overview(rt['data'],dt_util.now().date())
    async def connected_preview(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        async with rt['lock']:
            user,role=await connected_identity(call,rt)
            try:
                preview=connected_household.task_preview(rt['data'],call.data['task_id'])
                row=find_task_id(rt['data'],preview['id'])
                if not policy.can_change(role,'toggle',linked_person(hass,rt['data'],user),row): raise PermissionError()
            except (ValueError,PermissionError): raise HomeAssistantError('Task unavailable or unauthorized') from None
            tokens=rt.setdefault('connected_previews',{})
            now=monotonic()
            for key in list(tokens):
                if tokens[key][0]<=now: del tokens[key]
            if len(tokens)>=100: raise HomeAssistantError('Too many pending previews')
            token=uuid4().hex;tokens[token]=(now+120,user.id,preview)
            return {**preview,'confirmation_token':token,'expires_in':120}
    async def connected_confirm(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        async with rt['lock']:
            user,role=await connected_identity(call,rt)
            record=rt.get('connected_previews',{}).get(call.data['confirmation_token'])
            if not record or record[0]<=monotonic() or record[1]!=user.id or call.data['confirmed'] is not True:
                raise HomeAssistantError('Valid explicit confirmation required')
            previous=rt['data'];updated=deepcopy(previous)
            try:
                row=connected_household.verify_preview(updated,record[2])
                if not policy.can_change(role,'toggle',linked_person(hass,updated,user),row): raise PermissionError()
                complete_checked(updated,row,True,dt_util.now());row['completion_source']='action'
                await hass.async_add_executor_job(ensure_after,updated,dt_util.now().date())
            except (ValueError,PermissionError): raise HomeAssistantError('Task changed or unauthorized') from None
            connected_household.record_audit(updated,'task_completed',user.id,dt_util.now(),record[2]['id'])
            updated['revision']+=1
            await rt['store'].async_save(updated);rt['data']=updated
            del rt['connected_previews'][call.data['confirmation_token']]
            publish_metrics(hass,rt)
        fire_changes(hass,previous,updated,'action')
        return {'completed':True,'id':record[2]['id']}
    async def connected_audit(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        async with rt['lock']:
            user,role=await connected_identity(call,rt)
            if not user.is_admin: raise HomeAssistantError('Administrator required')
            return {'events':connected_household.audit_view(rt['data'])}
    async def connected_mcp_configure(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        async with rt['lock']:
            user,role=await connected_identity(call,rt)
            if not user.is_admin: raise HomeAssistantError('Administrator required')
            updated=deepcopy(rt['data']);updated['connected_mcp_enabled']=call.data['enabled']
            updated['revision']+=1
            await rt['store'].async_save(updated);rt['data']=updated;publish_metrics(hass,rt)
        return {'enabled':call.data['enabled']}
    async def connected_calendar_overview(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        try: ids=clean_calendar_ids(call.data['calendars'])
        except (ValueError,TypeError): raise HomeAssistantError('Invalid calendar selection') from None
        async with rt['lock']:
            user,role=await connected_identity(call,rt)
            if any(not user.permissions.check_entity(entity,POLICY_READ) for entity in ids):
                raise HomeAssistantError('Calendar access denied')
            if not rt['calendar_reads'].acquire(user.id): raise HomeAssistantError('Calendar request busy')
        today=dt_util.now().date();tz=dt_util.get_default_time_zone()
        args={'start_date_time':datetime.combine(today,time.min,tz).isoformat(),'end_date_time':datetime.combine(today+timedelta(days=7),time.min,tz).isoformat()}
        rows=[];failed=0
        try:
            for entity in ids:
                try:
                    async with asyncio.timeout(12):
                        response=await hass.services.async_call('calendar','get_events',args,target={'entity_id':entity},blocking=True,return_response=True,context=call.context)
                        rows.extend(await shown_events(hass,rt,calendar_events(response,entity),entity,today,today+timedelta(days=7),tz,user))
                except (HomeAssistantError,TimeoutError,ValueError,TypeError): failed+=1
        finally: rt['calendar_reads'].release(user.id)
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: raise HomeAssistantError('Integration unavailable')
            user,role=await connected_identity(call,rt)
            if any(not user.permissions.check_entity(entity,POLICY_READ) for entity in ids): raise HomeAssistantError('Calendar access denied')
            return {'days':connected_household.calendar_counts(rows,today,tz),'failed_sources':failed,'complete':failed==0}
    async def connected_todo_preview(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        entity=call.data['entity_id']
        if not entity.startswith('todo.') or entity.startswith('todo.alltagshub_'): raise HomeAssistantError('Select an external to-do list')
        async with rt['lock']:
            user,role=await connected_identity(call,rt)
            if not user.is_admin or not preferences(rt['data'])['shopping_enabled'] or not user.permissions.check_entity(entity,POLICY_READ): raise HomeAssistantError('List unavailable')
        try:
            async with asyncio.timeout(20):
                response=await hass.services.async_call('todo','get_items',{'entity_id':entity,'status':'needs_action'},blocking=True,return_response=True,context=call.context)
            rows=connected_household.todo_import_rows(entity,response)
        except (HomeAssistantError,TimeoutError,ValueError,TypeError): raise HomeAssistantError('To-do list unavailable') from None
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: raise HomeAssistantError('Integration unavailable')
            user,role=await connected_identity(call,rt)
            if not user.is_admin or not preferences(rt['data'])['shopping_enabled'] or not user.permissions.check_entity(entity,POLICY_READ): raise HomeAssistantError('List unavailable')
            list_id=call.data['list_id']
            try: report=connected_household.sync_todo(deepcopy(rt['data']),rows,list_id)
            except ValueError: raise HomeAssistantError('Invalid shopping list') from None
            previews=rt.setdefault('connected_todo_previews',{})
            now=monotonic()
            for key in list(previews):
                if previews[key][0]<=now: del previews[key]
            if len(previews)>=10: raise HomeAssistantError('Too many pending previews')
            ticket=uuid4().hex;previews[ticket]=(now+120,user.id,rt['data']['revision'],entity,list_id,rows)
            return {'ticket':ticket,'report':report,'expires_in':120}
    async def connected_todo_apply(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up')
        async with rt['lock']:
            user,role=await connected_identity(call,rt)
            record=rt.get('connected_todo_previews',{}).get(call.data['ticket'])
            if not user.is_admin or not record or record[0]<=monotonic() or record[1]!=user.id or record[2]!=rt['data']['revision'] or call.data['confirmed'] is not True: raise HomeAssistantError('Valid explicit confirmation required')
            if not preferences(rt['data'])['shopping_enabled'] or not user.permissions.check_entity(record[3],POLICY_READ): raise HomeAssistantError('List unavailable')
            previous=rt['data'];updated=deepcopy(previous)
            report=connected_household.sync_todo(updated,record[5],record[4])
            connected_household.record_audit(updated,'todo_import',user.id,dt_util.now())
            updated['revision']+=1;await rt['store'].async_save(updated);rt['data']=updated
            del rt['connected_todo_previews'][call.data['ticket']];publish_metrics(hass,rt)
        fire_changes(hass,previous,updated,'import')
        return report
    hass.services.async_register(DOMAIN,'connected_mcp_configure',connected_mcp_configure,schema=vol.Schema({vol.Required('enabled'):bool}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'connected_calendar_overview',connected_calendar_overview,schema=vol.Schema({vol.Required('calendars'):vol.All([str],vol.Length(min=1,max=MAX_CALENDAR_SOURCES))}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'connected_todo_preview',connected_todo_preview,schema=vol.Schema({vol.Required('entity_id'):cv.entity_id,vol.Optional('list_id',default=''):vol.All(str,vol.Length(max=100))}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'connected_todo_apply',connected_todo_apply,schema=vol.Schema({vol.Required('ticket'):vol.All(str,vol.Length(min=32,max=32)),vol.Required('confirmed'):bool}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'connected_audit',connected_audit,schema=vol.Schema({}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'connected_overview',connected_overview,schema=vol.Schema({}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'connected_preview',connected_preview,schema=vol.Schema({vol.Required('task_id'):vol.All(str,vol.Length(min=1,max=200))}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'connected_confirm',connected_confirm,schema=vol.Schema({vol.Required('confirmation_token'):vol.All(str,vol.Length(min=32,max=32)),vol.Required('confirmed'):bool}),supports_response=SupportsResponse.ONLY)
    hass.services.async_register(DOMAIN,'complete_task',complete_task,schema=vol.Schema({vol.Optional('task'):vol.All(str,vol.Length(min=1,max=200)),vol.Optional('task_id'):vol.All(str,vol.Length(min=1,max=200)),vol.Optional('date'):cv.date,vol.Optional('strict',default=False):bool,vol.Optional('person'):vol.All(str,vol.Length(max=120))}),supports_response=SupportsResponse.OPTIONAL)
    hass.services.async_register(DOMAIN,'add_shopping_item',add_shopping_item,schema=vol.Schema({vol.Required('name'):vol.All(str,vol.Length(min=1,max=120)),vol.Optional('quantity'):vol.All(str,vol.Length(max=60))}))
    async def call_help(call):
        """Any automation may call for help for a person, for example a radio button beside the bed."""
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        await authorize_action(call,rt)
        wish=call.data['person'].strip().casefold(); found=[p['id'] for p in rt['data']['people'] if wish in (p['id'].casefold(),p['name'].casefold(),p.get('entity','').casefold())]
        if len(found)!=1: raise HomeAssistantError('Person not found.')
        try: await rt['link_service'].call_help(found[0])
        except ValueError as err: raise HomeAssistantError(str(err)) from err
    hass.services.async_register(DOMAIN,'call_help',call_help,schema=vol.Schema({vol.Required('person'):vol.All(str,vol.Length(min=1,max=150))}))
    text=lambda high,low=1:vol.All(str,vol.Length(min=low,max=high))
    number=lambda low,high:vol.All(vol.Coerce(int),vol.Range(min=low,max=high))
    hass.services.async_register(DOMAIN,'add_task',add_task_action,schema=vol.Schema({vol.Required('name'):text(100),vol.Optional('person'):text(150,0),vol.Optional('date'):cv.date,vol.Optional('minutes'):number(1,480),vol.Optional('description'):text(4000,0),vol.Optional('priority'):vol.In(('low','normal','high')),
        vol.Optional('checklist'):vol.All(cv.ensure_list,[text(120,0)],vol.Length(max=50)),vol.Optional('repeat_days'):number(1,365),vol.Optional('skip_if_open',default=True):cv.boolean}),supports_response=SupportsResponse.OPTIONAL)
    hass.services.async_register(DOMAIN,'add_recipe',add_recipe_action,schema=vol.Schema({vol.Optional('url'):text(2000),vol.Optional('title'):text(160),vol.Optional('ingredients'):text(16000,0),vol.Optional('instructions'):text(32000,0),vol.Optional('servings'):number(1,100),vol.Optional('minutes'):number(1,1440)}),supports_response=SupportsResponse.OPTIONAL)
    hass.services.async_register(DOMAIN,'plan_meal',plan_meal_action,schema=vol.Schema({vol.Required('title'):text(160),vol.Optional('date'):cv.date,vol.Optional('slot'):vol.In(('breakfast','lunch','dinner','snack')),vol.Optional('servings'):number(1,100)}),supports_response=SupportsResponse.OPTIONAL)
    hass.services.async_register(DOMAIN,'add_packing_item',add_packing_item,schema=vol.Schema({vol.Required('name'):text(120),vol.Optional('person'):text(150,0),vol.Optional('trip'):text(80,0)}),supports_response=SupportsResponse.OPTIONAL)
    async def log_pet_action(call):
        rt=hass.data.get(DOMAIN)
        if not rt: raise HomeAssistantError('Alltagshub is not set up.')
        def mutate(data,today):
            if not preferences(data)['pets_enabled']: raise ValueError('Pets are switched off in Alltagshub.')
            return pets.log_action(data,call.data,dt_util.now(),people_names(data))
        try: return await rt['apply'](mutate,'action',guard=lambda:authorize_action(call,rt))
        except ValueError as err: raise HomeAssistantError(str(err)) from err
    hass.services.async_register(DOMAIN,'log_pet',log_pet_action,schema=vol.Schema({vol.Required('pet'):text(100),vol.Required('kind'):vol.In(pets.DUTIES),vol.Optional('person'):text(150,0),vol.Optional('note'):text(500,0)}),supports_response=SupportsResponse.OPTIONAL)
    hass.services.async_register(DOMAIN,'log_care',log_care,schema=vol.Schema({vol.Required('profile_id'):str,vol.Required('kind'):vol.In(('diaper_wet','diaper_dirty','diaper_mixed','care'))}))
    return True
async def async_setup_entry(hass,entry):
    store=Store(hass,1,DOMAIN,private=True)
    raw=await store.async_load()
    data=store_guard.checked(raw,initial,store_guard.household,"household")
    private_store=Store(hass,1,DOMAIN+'_private',private=True)
    private_data=store_guard.checked(await private_store.async_load(),dict,store_guard.private,"private")
    bank_store=Store(hass,1,DOMAIN+'_bank',private=True)
    bank_data=store_guard.checked(await bank_store.async_load(),eb.initial,eb.valid_store,"bank")
    calendar_privacy_store=Store(hass,1,DOMAIN+'_calendar_privacy',private=True)
    calendar_rules=store_guard.checked(await calendar_privacy_store.async_load(),privacy.initial,store_guard.calendars,"calendar privacy")
    if 'settings' not in data:
        data['settings']={**preferences(data),'password_hash':entry.data.get('password_hash','')}
        if raw is None: data['settings']['facts_enabled']=False
        await store.async_save(data)
    if 'password_hash' in entry.data:
        hass.config_entries.async_update_entry(entry,data={k:v for k,v in entry.data.items() if k!='password_hash'})
    media=await hass.async_add_executor_job(Media,hass.config.path('alltagshub_media'))
    if await hass.async_add_executor_job(media.migrate,data.get('recipes',[])):
        await store.async_save(data)
    policy_store=Store(hass,1,DOMAIN+'_access',private=True)
    access_data=await policy_store.async_load()
    if access_data is None: access_data=policy.initial_policy()
    if not isinstance(access_data,dict) or access_data.get('schema')!=1 or not isinstance(access_data.get('profiles'),dict) or not isinstance(access_data.get('devices'),dict) or type(access_data.get('revision')) is not int:
        raise ValueError('Invalid Alltagshub access store; refusing unsafe fallback')
    mealie_store=Store(hass,1,DOMAIN+'_mealie_sync',private=True)
    spritmonitor_store=Store(hass,1,DOMAIN+'_spritmonitor',private=True)
    vet_store=Store(hass,1,DOMAIN+'_vet_search',private=True); vet_config=vet_search.stored(await vet_store.async_load())
    spritmonitor_config=await spritmonitor_store.async_load() or {}
    mealie_config=await mealie_store.async_load() or {}
    sources_store=Store(hass,1,DOMAIN+'_connections',private=True); sources_config=await sources_store.async_load()
    care_store=Store(hass,1,DOMAIN+'_care',private=True); care_data=await care_store.async_load()
    if care_data is None: care_data=care.initial()
    # Never replace an unreadable file with an empty one: it may hold someone's medicines.
    if not care.valid(care_data): raise ValueError('Invalid Alltagshub care store; refusing unsafe fallback')
    cycle_store=Store(hass,1,DOMAIN+'_cycle',private=True); cycle_data=await cycle_store.async_load()
    if cycle_data is None: cycle_data=cycle.initial()
    if not cycle.valid(cycle_data): raise ValueError('Invalid Alltagshub cycle store; refusing unsafe fallback')
    todo_store=Store(hass,1,DOMAIN+'_todos',private=True); todo_data=await todo_store.async_load()
    if todo_data is None: todo_data=todos.initial()
    if not todos.valid(todo_data): raise ValueError('Invalid Alltagshub to-do store; refusing unsafe fallback')
    links_store=Store(hass,1,DOMAIN+'_links',private=True); links_data=await links_store.async_load()
    if links_data is None: links_data=links.initial()
    if not links.valid(links_data): raise ValueError('Invalid Alltagshub connections store; refusing unsafe fallback')
    messages_store=Store(hass,1,DOMAIN+'_messages',private=True); messages_data=await messages_store.async_load()
    if messages_data is None: messages_data=messages.initial()
    if not messages.valid(messages_data): raise ValueError('Invalid Alltagshub messages store; refusing unsafe fallback')
    journal_store=Store(hass,1,DOMAIN+'_cooking_journal')
    journals=await journal_store.async_load() or {}
    recovery_store=Store(hass,1,DOMAIN+'_settings_recovery',private=True)
    recovery_error=False
    try: recovery_history=settings_recovery.state(await recovery_store.async_load())
    except (ValueError,TypeError,KeyError,OSError):
        recovery_history=None;recovery_error=True
        _LOGGER.warning('Alltagshub settings backup history could not be validated; existing history is not overwritten')
    layout_recovery_store=Store(hass,1,DOMAIN+'_layout_recovery',private=True)
    try: layout_recovery_history=settings_recovery.layout_history(await layout_recovery_store.async_load())
    except (ValueError,TypeError,KeyError,OSError):
        layout_recovery_history=None
        _LOGGER.warning('Alltagshub personal layout history invalid; existing history preserved')
    dashboard_store=Store(hass,1,DOMAIN+'_dashboard')
    layouts=await dashboard_store.async_load() or {}
    rt={'calendar_privacy_store':calendar_privacy_store,'calendar_privacy':calendar_rules,'layout_recovery_store':layout_recovery_store,'layout_recovery_history':layout_recovery_history,'recovery_store':recovery_store,'recovery_history':recovery_history,'recovery_error':recovery_error,'mealie_store':mealie_store,'vet_store':vet_store,'vet_search':vet_config,'vet_asking':set(),'spritmonitor_store':spritmonitor_store,'spritmonitor':spritmonitor_config if isinstance(spritmonitor_config,dict) else {},'spritmonitor_lock':asyncio.Lock(),'mealie_config':mealie_config if isinstance(mealie_config,dict) else {},'mealie_lock':asyncio.Lock(),'bank_store':bank_store,'bank':bank_data,'product_lookup_at':None,'live':platform.LiveHub(),'policy_store':policy_store,'policy':access_data,'sessions':Sessions(),'private_store':private_store,'private_data':private_data,'journal_store':journal_store,'journals':journals if isinstance(journals,dict) else {},'dashboard_store':dashboard_store,'layouts':layouts if isinstance(layouts,dict) else {},'dashboard_lock':asyncio.Lock(),'media':media,'store':store,'data':data,'lock':asyncio.Lock(),'read_cache':ReadCache(),'access':Access(),'calendar_lock':asyncio.Lock(),'collection_lock':asyncio.Lock(),'calendar_reads':CalendarReadSlots(),'holiday_cache':HolidayCache(),'pin_guard':PinGuard(),'wall_sessions':WallSessions(),'upload':Upload(media.path),'backup':Backup(media.path)}
    rt['wall_background_lock']=asyncio.Lock(); rt['care']=care_data; rt['care_store']=care_store; await vitals_service.async_open(hass,rt)
    rt['cycle']=cycle_data; rt['cycle_store']=cycle_store; rt['cycle_lock']=cycle.Lock(); rt['todos']=todo_data; rt['todos_store']=todo_store
    rt['links']=links_data; rt['links_store']=links_store; rt['messages']=messages_data; rt['messages_store']=messages_store
    rt['wall_backgrounds']=WallBackgrounds(hass.config.path('alltagshub_media','wall'))
    # The last confirmed school holidays survive a restart, so that lessons pause without opening the calendar first.
    rt['school_breaks']=[{'start':x['start'],'end':x['end']} for x in timetable.free_of(data)['school']]
    hass.data[DOMAIN]=rt
    async def apply_change(mutate,source,with_media=False,guard=None,*,in_executor=False):
        """Single entry point for changes from HA (to-do lists, actions); same lock and storage as the panel."""
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: raise HomeAssistantError('Alltagshub is not ready.')
            if guard is not None: await guard()
            previous=rt['data']; updated=deepcopy(previous); today=dt_util.now().date(); await hass.async_add_executor_job(ensure,updated,today)
            try:
                result=await hass.async_add_executor_job(mutate,updated,today) if with_media or in_executor else mutate(updated,today)
                await hass.async_add_executor_job(ensure_after,updated,today)
                updated['revision']+=1; await store.async_save(updated); rt['data']=updated
            except BaseException:
                if with_media: await hass.async_add_executor_job(rt['media'].collect,previous.get('recipes',[]))
                raise
            if with_media: await hass.async_add_executor_job(rt['media'].collect,updated.get('recipes',[]))
            publish_metrics(hass,rt)
        fire_changes(hass,previous,updated,source)
        return result
    rt['apply']=apply_change
    async def run_mealie_sync(now,force=False):
        if rt['mealie_lock'].locked(): return {'busy':True}
        async with rt['mealie_lock']:
            cfg=rt['mealie_config']
            if not cfg.get('token') or not preferences(rt['data'])['recipes_enabled']: return mealie_sync.public_status(cfg)
            stamp=dt_util.now().timestamp()
            if not force and stamp-cfg.get('last_attempt',0)<cfg.get('interval',24)*3600: return mealie_sync.public_status(cfg)
            owner=await hass.auth.async_get_user(cfg.get('owner',''))
            if not policy.valid_user(owner) or not owner.is_admin:
                rt['mealie_config']={};await mealie_store.async_save({});return {'enabled':False}
            next_cfg={**cfg,'last_attempt':stamp}
            try:
                from homeassistant.helpers.aiohttp_client import async_get_clientsession
                incoming,failed=await asyncio.wait_for(mealie_sync.fetch_recipes(async_get_clientsession(hass),cfg),timeout=300)
                owner=await hass.auth.async_get_user(cfg['owner'])
                if not policy.valid_user(owner) or not owner.is_admin or hass.data.get(DOMAIN) is not rt: raise ValueError('Sync authorization revoked')
                def mutate(data,today):
                    if not preferences(data)['recipes_enabled']: raise ValueError('Recipe module disabled')
                    return mealie_sync.sync_recipes(data,incoming,cfg.get('baseline',{}))
                baseline,report=await rt['apply'](mutate,'import',in_executor=True)
                next_cfg.update(baseline=baseline,last_run=dt_util.now().isoformat(),report={**report,'failed':failed,'found':len(incoming)})
            except (ValueError,TypeError,ClientError,OSError,asyncio.TimeoutError,HomeAssistantError):
                next_cfg['report']={'error':'Mealie sync failed; check connection and token'}
            await mealie_store.async_save(next_cfg);rt['mealie_config']=next_cfg
            return mealie_sync.public_status(next_cfg)
    rt['run_mealie_sync']=run_mealie_sync
    async def connection_owner(uid):
        owner=await hass.auth.async_get_user(uid)
        return policy.valid_user(owner) and owner.is_admin
    rt['connections']=Connections(hass,rt,sources_store,sources_config,connection_owner,lambda source:preferences(rt['data'])[MODULES[source]],dt_util.now,lambda:hass.data.get(DOMAIN) is rt)
    async def refresh_week(now):
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            updated,changed=rt['read_cache'].prepare(rt['data'],dt_util.now().date())
            prefs=preferences(updated)
            if prefs['shopping_enabled'] and prefs['pantry_enabled'] and updated.get('pantry'):
                candidate=deepcopy(updated)
                if await hass.async_add_executor_job(household_tools.expire,candidate,now.date()):
                    updated,changed=candidate,True
            from .challenges import reconcile_missions
            if prefs['challenges_enabled'] and (updated.get('missions') or prefs['weekly_bonus'] or prefs['series_bonus'] or updated.get('progress_awards')):
                candidate=deepcopy(updated)
                if await hass.async_add_executor_job(reconcile_missions,candidate,now.date()):updated,changed=candidate,True
            if changed:
                updated['revision']+=1
                await store.async_save(updated)
                rt['data']=updated
            publish_metrics(hass,rt)
    await refresh_week(dt_util.now())
    async def refresh_free_days():
        """School and public holidays for the timetables, once a day. Only the region chosen in the settings is sent."""
        today=dt_util.now().date(); region=preferences(rt['data'])['holiday_region']; tried=rt.setdefault('free_tried',{})
        for kind in timetable.wants_free(rt['data'],today):
            key=(region,kind); last=tried.get(key)
            if last and last[0]==today and (last[1] or monotonic()-last[2]<3600): continue
            tried[key]=(today,False,monotonic())
            try: found=await fetch_holidays(hass,{'region':region,'kind':kind,'consent':True},today)
            except HOLIDAY_ERRORS: continue
            tried[key]=(today,True,monotonic())
            async with rt['lock']:
                if hass.data.get(DOMAIN) is not rt: return
                data=rt['data']; free=timetable.learn_free(data.get('free_days') or {},region,kind,found)
                if free==data.get('free_days') or preferences(data)['holiday_region']!=region: continue
                updated={**data,'free_days':free,'revision':data['revision']+1}; await store.async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
                if kind=='school': rt['school_breaks']=[{'start':x['start'],'end':x['end']} for x in free['school']]
    rt['free_tick']=refresh_free_days
    async def refresh_sources(now):
        if rt.get('sources_busy') or hass.data.get(DOMAIN) is not rt:return
        rt['sources_busy']=True
        try:
            cfg=preferences(rt['data'])
            dates=rt.setdefault('source_dates',{})
            entity=cfg['forecast_entity']
            if entity and monotonic()-rt.setdefault('weather_times',{}).get(entity,-1801)>=1800:
                rt['weather_times'][entity]=monotonic()
                try:
                    state=hass.states.get(entity); kind=sources.forecast_kind(state.attributes.get('supported_features') if state else 0)
                    async with asyncio.timeout(12):
                        response=await hass.services.async_call('weather','get_forecasts',{'type':kind},target={'entity_id':entity},blocking=True,return_response=True)
                    rows=sources.by_day(response[entity]['forecast'],kind,dt_util.DEFAULT_TIME_ZONE)
                    rt['forecast']=(entity,sources.daily(rows,state.attributes))
                    dates['weather']=dt_util.now().isoformat()
                except Exception:
                    rt.pop('forecast',None)
            source,forecast=rt.get('forecast',(None,{}))
            if entity and source==entity and forecast:
                async with rt['lock']:
                    if hass.data.get(DOMAIN) is not rt:return
                    if preferences(rt['data'])['forecast_entity']==entity and any(t.get('conditions',{}).get('event') for t in rt['data']['tasks']):
                        before=rt['data']
                        today=dt_util.now().date()
                        def plan_weather():
                            updated=deepcopy(before)
                            ensure(updated,today)
                            return updated,sources.events(updated,today,forecast,device_create)
                        updated,created=await hass.async_add_executor_job(plan_weather)
                        if created or updated.get('weather_events')!=before.get('weather_events'):
                            old_ids={r['id'] for r in before['weeks'].get(monday(today).isoformat(),[])}
                            times={p['id']:clean_reminder(p.get('reminder',{}))['time'] for p in updated['people']}
                            for row in updated['weeks'][monday(today).isoformat()]:
                                if row['id'] not in old_ids and row.get('event_created') and dt_util.now().strftime('%H:%M')>=times.get(row['person'],'24:00'):
                                    row['weather_late']=True
                            updated['revision']+=1
                            await store.async_save(updated)
                            rt['data']=updated
                            publish_metrics(hass,rt)
                            fire_changes(hass,before,updated,'device')
            await refresh_free_days()
            if cfg['recalls_enabled'] and monotonic()-rt.get('feed_at',-21601)>=21600:
                rt['feed_at']=monotonic()
                region=cfg['recall_region']
                try:
                    async with ClientSession(cookie_jar=DummyCookieJar(),trust_env=False,timeout=ClientTimeout(total=15)) as client:
                        async with client.get(sources.FEED,params={'state':region} if region else {},allow_redirects=False) as res:
                            if res.status!=200:return
                            raw=await sources.limited(res,5000000)
                    feed=await hass.async_add_executor_job(sources.parse_feed,raw)
                    rt.pop('recall_key',None)
                    rt['feed']=(region,feed)
                    dates['recalls']=dt_util.now().isoformat()
                except Exception:
                    return
        finally:
            rt['sources_busy']=False

    async def dispatch_reminders(now):
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            await hass.async_add_executor_job(rt['upload'].expire)
            await hass.async_add_executor_job(rt['backup'].expire)
            local=dt_util.now(); updated,changed=rt['read_cache'].prepare(rt['data'],local.date())
            presence={p['entity']: state.state for p in updated['people'] if p.get('entity','').startswith('person.') and p.get('reminder',{}).get('home_only') is True and (state:=hass.states.get(p['entity'])) is not None}
            jobs=await hass.async_add_executor_job(reminder_jobs,updated,local.date(),local.strftime('%H:%M'),hass.config.language,presence)
            cfg=preferences(updated)
            region,feed=rt.get('feed',(None,[]))
            recipient=cfg['recall_recipient']
            if recipient and cfg['recalls_enabled'] and region==cfg['recall_region'] and not cfg['vacation_mode']:
                person=next((x for x in updated['people'] if x['id']==recipient),None)
                if person and person.get('entity'):
                    state=hass.states.get(person['entity'])
                    uid=state.attributes.get('user_id') if state else None
                    user=await hass.auth.async_get_user(uid) if uid else None
                    reminder=clean_reminder(person.get('reminder',{}))
                    clock=local.strftime('%H:%M')
                    if (user and policy.profile_for(rt['policy'],user)['role'] in ('admin','member','legacy')
                        and reminder['enabled'] and reminder['time']==clock and not quiet_at(reminder,clock)
                        and not any(a['start']<=local.date().isoformat()<=a['end'] for a in person.get('absences',[]))
                        and (not reminder.get('home_only') or presence_status(person,presence)=='home')):
                        items={k:updated.get(k,[]) for k in ('shopping_products','pantry') if cfg['shopping_enabled' if k=='shopping_products' else 'pantry_enabled']}
                        hits=await hass.async_add_executor_job(sources.matches,items,feed)
                        keys=[recipient+':recall-'+h['id'] for h in hits if recipient+':recall-'+h['id'] not in updated.get('recall_sent',{})]
                        if keys:
                            if not changed:updated=deepcopy(updated)
                            updated['recall_sent']=dict(list(updated.get('recall_sent',{}).items())[-450:]+[(k,True) for k in keys])
                            jobs.append(dict(key=keys[0],service=reminder['service'],title='Alltagshub',message='Möglicher Produktrückruf. Bitte prüfen.' if hass.config.language=='de' else 'Possible product recall. Please check.'))
            if jobs:
                if not changed: updated=deepcopy(updated)
                sent=updated.setdefault('reminder_sent',{})
                sent.update({key:local.date().isoformat() for job in jobs for key in job.get('keys',[job['key']])})
                cutoff=(local.date()-timedelta(days=2)).isoformat()
                updated['reminder_sent']={k:v for k,v in sent.items() if v>=cutoff}
            if changed: updated['revision']+=1
            if changed or jobs:
                await store.async_save(updated); rt['data']=updated
            publish_metrics(hass,rt)
        for job in jobs:
            if hass.data.get(DOMAIN) is not rt: return
            if preferences(rt['data'])['vacation_mode']: continue
            if rt['data'].get('reminder_sent',{}).get(job['key'])!=local.date().isoformat(): continue
            # A recipient may have disabled or changed notifications since the batch was prepared.
            who=job['key'].rsplit(':',1)[0]
            before=next((p for p in updated['people'] if p['id']==who),None)
            current=next((p for p in rt['data']['people'] if p['id']==who),None)
            if not before or not current or clean_reminder(before.get('reminder',{}))!=clean_reminder(current.get('reminder',{})) or any(a['start']<=local.date().isoformat()<=a['end'] for a in current.get('absences',[])): continue
            if current.get('reminder',{}).get('home_only'):
                state=hass.states.get(current.get('entity','')) if current.get('entity','').startswith('person.') else None
                if state is None or presence_status(current,{current['entity']:state.state})!='home': continue
            if not hass.services.has_service('notify',job['service']):
                _LOGGER.warning('Configured household mobile notification action is unavailable'); continue
            try:
                await hass.services.async_call('notify',job['service'],{'title':job['title'],'message':job['message']},blocking=True)
            except Exception:
                _LOGGER.exception('Household reminder delivery failed')
    async def dispatch_shopping_zones(now):
        local=dt_util.now(); day=local.date().isoformat()
        def inside(zone,entity):
            state=hass.states.get(zone); person=hass.states.get(entity) if entity else None
            if state is None or person is None or person.state in ('unknown','unavailable'): return None
            members=state.attributes.get('persons')
            return entity in members if isinstance(members,(list,tuple)) else None
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            data=rt['data']
            if not preferences(data)['shopping_enabled'] or preferences(data)['vacation_mode']:
                rt['store_zone_previous']={}; return
            sent={k:v for k,v in data.get('store_zone_sent',{}).items() if v==day}
            current,jobs=store_zone_jobs(data,inside,rt.get('store_zone_previous',{}),sent,day,local.strftime('%H:%M'),lambda cfg,clock:quiet_at(clean_reminder(cfg),clock))
            rt['store_zone_previous']=current
            if not jobs: return
            updated={**data,'store_zone_sent':{**sent,**{j['store_id']:day for j in jobs}}}
            await store.async_save(updated);rt['data']=updated
        for j in jobs:
            if hass.data.get(DOMAIN) is not rt or preferences(rt['data'])['vacation_mode']: return
            profile=next((x for x in rt['data'].get('shopping_stores',[]) if x['id']==j['store_id']),None)
            person=next((x for x in rt['data'].get('people',[]) if x['id']==j['person']),None)
            if not profile or not profile.get('enabled') or profile.get('zone')!=j['zone'] or profile.get('person')!=j['person'] or profile.get('list_id')!=j['list_id'] or not person or person.get('entity')!=j['entity'] or not person.get('reminder',{}).get('enabled') or person['reminder'].get('service')!=j['service'] or inside(j['zone'],j['entity']) is not True: continue
            if not hass.services.has_service('notify',j['service']): continue
            lang=push_language(hass.config.language if j['language']=='auto' else j['language'])
            try: await hass.services.async_call('notify',j['service'],{'title':tx(lang,'Einkaufserinnerung','Shopping reminder'),'message':j['name']+' · '+str(j['count'])+' '+tx(lang,'offene Artikel','open items')},blocking=True)
            except Exception: _LOGGER.warning('Shopping zone reminder delivery failed')
    async def dispatch_timers(now):
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt or not any(x['status']=='running' for x in rt['data'].get('household_timers',[])): return
            updated={**rt['data'],'household_timers':[dict(x) for x in rt['data']['household_timers']]}
            due=elapsed_timers(updated,dt_util.now())
            if not due: return
            updated['revision']+=1
            await store.async_save(updated); rt['data']=updated
            publish_metrics(hass,rt)
        for rid in due:
            if hass.data.get(DOMAIN) is rt:
                hass.bus.async_fire('alltagshub_timer_finished',{'timer_id':rid})
                await tell_cook(hass,updated,next(x for x in updated['household_timers'] if x['id']==rid))
    async def dispatch_care(now):
        """Medicine reminders. A fixed dose rings in quiet hours and on holiday too, because someone set that time."""
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt or not rt['care']['medicines'] and not rt['care'].get('outbox') or not preferences(rt['data'])['medicine_enabled']: return
            clock=dt_util.now(); updated=deepcopy(rt['care']); services=care_services(hass,rt['data']); sending=rt.setdefault('care_sending',set())
            new=care.notices(updated,clock,services)
            rows=outbox.left(updated,clock,sending,lambda job:care.wanted(updated,job,clock),lambda job:job['service'] in services.values())+outbox.put(updated,new,clock)
            if updated!=rt['care']: await rt['care_store'].async_save(updated); rt['care']=updated
            names=people_names(rt['data']); languages=person_languages(hass,rt['data']); ids={x['id'] for x in rows}
            if not ids: return
            sending|=ids
        try:
            handed,failed=set(),[]
            for job in (x['job'] for x in rows):
                lang=languages.get(job['to'],'en'); title,text=care.message(job,lang,names,tx)
                extra={'tag':'alltagshub-medicine-'+job['token'],'actions':[{'action':care.MED_ACTION+job['token'],'title':tx(lang,'Genommen','Taken')}]} if job['token'] else {'tag':'alltagshub-refill-'+job['medicine'][:24]}
                if await care_push(hass,job['service'],title,text,extra): handed.add((job['medicine'],job['slot'],job['type']))
                else: failed.append(job)
            # One phone that took it is enough. When none did, the dose must not look as if somebody had been told.
            failed=[x for x in failed if (x['medicine'],x['slot'],x['type']) not in handed]
            async with rt['lock']:
                if hass.data.get(DOMAIN) is not rt: return
                updated=deepcopy(rt['care']); outbox.done(updated,ids); care.refused(updated,failed)
                await rt['care_store'].async_save(updated); rt['care']=updated
        finally: sending-=ids
    async def dispatch_personal(now):
        """Messages from the cycle diaries and the personal to-do lists."""
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            prefs=preferences(rt['data']); services=care_services(hass,rt['data']); names=people_names(rt['data']); clock=dt_util.now(); out=[]
            languages=person_languages(hass,rt['data'])
            async def cycle_notes():
                if prefs['cycle_enabled'] and rt['cycle']['diaries']:
                    updated=deepcopy(rt['cycle']); jobs=cycle.notices(updated,clock,services)
                    if updated!=rt['cycle']: await rt['cycle_store'].async_save(updated); rt['cycle']=updated
                    out.extend([(x['service'],*cycle.message(x,languages.get(x['to'],'en'),names,tx)) for x in jobs])
            async def todos_notes():
                if prefs['todos_enabled'] and rt['todos']['lists']:
                    updated=deepcopy(rt['todos']); jobs=todos.notices(updated,clock,services)
                    if updated!=rt['todos']: await rt['todos_store'].async_save(updated); rt['todos']=updated
                    out.extend([(x['service'],x['title'],x['text']) for x in jobs])
            async def pets_notes():
                if prefs['pets_enabled'] and rt['data'].get('pets'):
                    data=rt['data']; updated={**data,'pets':deepcopy(data['pets']),'shopping':list(data.get('shopping',[]))}
                    # First the shopping list, so that the message can say that the food is on it.
                    listed=pets.low_foods(updated,clock.date(),prefs['shopping_enabled']); jobs=pets.notices(updated,clock,services)
                    if listed or updated['pets']!=data['pets']:
                        if listed: updated['revision']+=1
                        await store.async_save(updated); rt['data']=updated
                        if listed: publish_metrics(hass,rt); fire_changes(hass,data,updated,'app')
                    for x in jobs:
                        lang=languages.get(x['to'],'en'); out.append((x['service'],*pets.message(x,lang,tx,partial(push_date,lang))))
            async def timetable_notes():
                if prefs['timetable_enabled'] and rt['data'].get('timetables'):
                    data=rt['data']; updated={**data,'timetables':deepcopy(data['timetables'])}; jobs=timetable.notices(updated,clock,services,timetable.free_of(data))
                    if updated['timetables']!=data['timetables']: await store.async_save(updated); rt['data']=updated
                    for x in jobs:
                        lang=languages.get(x['to'],'en'); out.append((x['service'],*timetable.message(x,lang,tx,partial(push_date,lang))))
            # Each kind on its own: when one of them fails, the others still arrive.
            async def flat_notes():
                keys=[k for k,switch in (('kitty','kitty_enabled'),('bookings','booking_enabled'),('polls','polls_enabled'),('trips','trips_enabled')) if prefs[switch] and rt['data'].get(k)]
                if not keys: return
                data=rt['data']; updated={**data,**{k:deepcopy(data[k]) for k in keys}}; adults=await share_people(hass,rt)
                if 'trips' in keys: trips.trip_entry.tidy(updated,clock.date())
                paid=kitty.notices(updated,clock,{k:v for k,v in services.items() if k in adults}) if 'kitty' in keys else []; jobs=living.notices(updated,clock,services,prefs); away=trips.notices(updated,clock,services) if 'trips' in keys else []
                due,rented=[part.notices(updated['trips']['rows'],clock,{k:v for k,v in services.items() if k in adults}) if 'trips' in keys else [] for part in (trips.trip_pays,trips.trip_rentals)]
                if any(updated.get(k)!=data.get(k) for k in (*keys,trips.trip_entry.STORE)): await store.async_save(updated); rt['data']=updated
                code=household_currency(prefs['currency'],hass.config.currency)
                amount=lambda lang,c:f'{c/100:.2f} {code}'.replace('.',',' if lang!='en' else '.')
                for x in paid: lang=languages.get(x['to'],'en'); out.append((x['service'],*kitty.message(x,lang,tx,partial(amount,lang),{**rt['data']['kitty'].get('names',{}),**names})))
                for x in jobs: lang=languages.get(x['to'],'en'); out.append((x['service'],*living.message(x,lang,tx,partial(push_date,lang))))
                for x in away: lang=languages.get(x['to'],'en'); out.append((x['service'],*trips.message(x,lang,tx)))
                for x in due: lang=languages.get(x['to'],'en'); out.append((x['service'],*trips.trip_pays.message(x,lang,tx,partial(amount,lang))))
                for x in rented: lang=languages.get(x['to'],'en'); out.append((x['service'],*trips.trip_rentals.message(x,lang,tx)))
            for part in (cycle_notes,todos_notes,pets_notes,timetable_notes,flat_notes):
                try: await part()
                except Exception as err:
                    if part.__name__ in rt.setdefault('notes_failed',set()): continue
                    # Nothing from a diary may end up in the log, not even inside an error text.
                    rt['notes_failed'].add(part.__name__); _LOGGER.error('Alltagshub reminders failed: %s, %s',part.__name__,type(err).__name__,exc_info=part is not cycle_notes)
        for service,title,text in out: await care_push(hass,service,title,text)
    async def forget_account(event):
        """A deleted Home Assistant account takes its diary and its own lists along."""
        uid=event.data.get('user_id')
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt or not uid: return
            await rt['vitals'].forget(uid,claim_person(rt['data']['people'],uid,lambda entity:(state.attributes.get('user_id') if (state:=hass.states.get(entity)) else None)) or '')
            if uid in rt['cycle']['diaries']:
                updated=deepcopy(rt['cycle']); del updated['diaries'][uid]; await rt['cycle_store'].async_save(updated); rt['cycle']=updated
            if any(x['owner']==uid for x in rt['todos']['lists']):
                updated=deepcopy(rt['todos']); updated['lists']=[x for x in updated['lists'] if x['owner']!=uid]; await rt['todos_store'].async_save(updated); rt['todos']=updated
            if any(x['owner']==uid for link in rt['links']['links'].values() for x in link['shares'].values()):
                updated=deepcopy(rt['links'])
                for link in updated['links'].values(): link['shares']={k:x for k,x in link['shares'].items() if x['owner']!=uid}
                await rt['links_store'].async_save(updated); rt['links']=updated
    async def care_answer(event):
        """The buttons inside a push. The phone's Home Assistant account must be allowed to do this."""
        action=event.data.get('action'); user_id=event.context.user_id
        if not isinstance(action,str) or not action.startswith((care.MED_ACTION,care.HELP_ACTION)) or not user_id: return
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            user=await hass.auth.async_get_user(user_id)
            if not policy.valid_user(user): return
            role=policy.profile_for(rt['policy'],user)['role']; person=linked_person(hass,rt['data'],user); names=people_names(rt['data'])
            updated=deepcopy(rt['care']); services=[]
            if action.startswith(care.HELP_ACTION):
                called=care.answer_help(updated,action[len(care.HELP_ACTION):],names.get(person) or user.name or '')
                if called is None or role in policy.RESTRICTED: return
            else:
                found=care.by_token(updated,action[len(care.MED_ACTION):])
                if found is None or role in policy.RESTRICTED and role!='child' or not preferences(rt['data'])['medicine_enabled']: return
                try: row,entry=care.take(updated,found[0]['id'],{'slot':found[1]},user_id,person,names.get(person) or user.name or '',dt_util.now(),role=='child')
                except ValueError: return
                services=care_recipients(hass,rt['data'],row)
            await rt['care_store'].async_save(updated); rt['care']=updated
        async_dispatcher_send(hass,CARE_SIGNAL)
        if action.startswith(care.HELP_ACTION): await rt['link_service'].help_told(called,updated['help'][called]['token'],coming=updated['help'][called]['coming'],kind='coming')
        for service in services: await care_push(hass,service,'','clear_notification',{'tag':'alltagshub-medicine-'+found[0]['sent'][found[1]]['token']})
    async def private_reminders(now):
        if hass.data.get(DOMAIN) is not rt: return
        local=dt_util.now(); deliveries=[]
        async with rt['lock']:
            enabled=[m for m in ('family','finance') if preferences(rt['data'])[m+'_enabled']]
            due=private_hub.due_reminders(rt['private_data'],local,enabled,rt.get('school_breaks',()))
            if not due: return
            candidate=deepcopy(rt['private_data']); delivered=set()
            for module,rid,owner in due:
                user=await hass.auth.async_get_user(owner)
                if not policy.valid_user(user) or policy.profile_for(rt['policy'],user)['role'] in policy.RESTRICTED: continue
                person_id=linked_person(hass,rt['data'],user)
                person=next((p for p in rt['data']['people'] if p['id']==person_id),None)
                if not person: continue
                cfg=person.get('reminder',{})
                service=cfg.get('service','')
                if not cfg.get('enabled') or cfg.get('time')!=local.strftime('%H:%M') or quiet_at(cfg,local.strftime('%H:%M')) or not hass.services.has_service('notify',service): continue
                candidate[private_hub.MODULES[module]][rid]['reminder_sent']=local.date().isoformat()
                if owner not in delivered:
                    deliveries.append((owner,service)); delivered.add(owner)
            if not deliveries: return
            await rt['private_store'].async_save(candidate); rt['private_data']=candidate
        for owner,service in deliveries:
            if hass.data.get(DOMAIN) is not rt: return
            try:
                user=await hass.auth.async_get_user(owner)
                if not policy.valid_user(user) or policy.profile_for(rt['policy'],user)['role'] in policy.RESTRICTED: continue
                person_id=linked_person(hass,rt['data'],user)
                person=next((p for p in rt['data']['people'] if p['id']==person_id),None)
                if not person or not person.get('reminder',{}).get('enabled') or person['reminder'].get('service')!=service: continue
                await hass.services.async_call('notify',service,{'title':'Alltagshub','message':'Alltagshub: '+tx(push_language(hass.config.language),'Bitte prüfe deine privaten Erinnerungen.','Please check your private reminders.')},blocking=True)
            except Exception:
                _LOGGER.warning('Private reminder delivery failed')
    async def recurring_finance(now):
        if hass.data.get(DOMAIN) is not rt: return
        async with rt['lock']:
            if not preferences(rt['data'])['finance_enabled']: return
            candidate=deepcopy(rt['private_data']); changed=False
            today=dt_util.now().date().isoformat()
            for book_id,book in candidate.get('books',{}).items():
                if not any(row.get('automatic') for row in book.get('templates',{}).values()): continue
                owner=await hass.auth.async_get_user(book['owner'])
                if not policy.valid_user(owner) or policy.profile_for(rt['policy'],owner)['role'] in policy.RESTRICTED: continue
                try:
                    updated=deepcopy(book)
                    if generate_due(updated,today,owner.id,automatic_only=True):
                        candidate['books'][book_id]=updated; changed=True
                except (ValueError,TypeError,KeyError,OverflowError):
                    _LOGGER.warning('Alltagshub recurring finance planning skipped invalid record')
            if changed:
                await rt['private_store'].async_save(candidate); rt['private_data']=candidate
    async def calendar_sync(now):
        if rt['calendar_lock'].locked() or hass.data.get(DOMAIN) is not rt: return
        async with rt['calendar_lock']:
            async with rt['lock']:
                configs={p['id']:p['calendar'] for p in rt['data']['people'] if p.get('calendar',{}).get('entity')}
            if not configs: return
            today=dt_util.now().date(); start=today; end=today+timedelta(days=91); tz=dt_util.get_default_time_zone()
            results={}
            for who,cfg in configs.items():
                entity=cfg['entity']
                try:
                    response=await hass.services.async_call('calendar','get_events',{'start_date_time':datetime.combine(start,time.min,tz).isoformat(),'end_date_time':datetime.combine(end,time.min,tz).isoformat()},target={'entity_id':entity},blocking=True,return_response=True)
                    days=blocked_days(response[entity]['events'],start,end,tz,cfg['limit'])
                    results[who]={'config':cfg,'days':days,'start':start.isoformat(),'end':end.isoformat(),
                                  'busy':await hass.async_add_executor_job(busy_intervals,response[entity]['events'],start,end,tz)}
                except Exception:
                    results[who]={'config':cfg,'days':[],'unavailable':True}
                    _LOGGER.warning('Household calendar availability could not be updated for %s',entity)
            async with rt['lock']:
                if hass.data.get(DOMAIN) is not rt: return
                updated=deepcopy(rt['data']); cache=updated.setdefault('calendar_cache',{})
                current={p['id']:p.get('calendar',{}) for p in updated['people']}
                changed=False
                for who,value in results.items():
                    if current.get(who)==value['config'] and cache.get(who)!=value:
                        cache[who]=value; changed=True
                if changed:
                    # Recalculate remaining open work only; retain past and completed rows.
                    await hass.async_add_executor_job(ensure,updated,today); week=monday(today); key=week.isoformat()
                    updated['weeks'][key]=generate(updated,week,updated['weeks'][key],today)
                    updated['revision']+=1; await store.async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
    async def collection_sync(now,manual=None):
        if rt['collection_lock'].locked() or hass.data.get(DOMAIN) is not rt: return {'status':'busy'}
        async with rt['collection_lock']:
            async with rt['lock']:
                raw=deepcopy(rt['data'].get('settings',{}).get('collection',{}))
                if raw.get('enabled') is not True: return {'status':'inactive'}
                if manual and not await manual(raw): return {'status':'unauthorized'}
                def report(status,**details):
                    # Keep the last successful run so the panel can show how old the pickup data is.
                    previous=rt.get('collection_report'); last_ok=previous[1].get('last_success') if previous and previous[0]==raw else None
                    now=dt_util.now().isoformat()
                    result={'status':status,'checked_at':now,'last_success':now if status=='ok' else last_ok,**details}
                    if hass.data.get(DOMAIN) is rt and rt['data'].get('settings',{}).get('collection',{})==raw:
                        rt['collection_report']=(raw,result)
                    return result
                try: cfg=clean_collection({**raw,'confirmation':True},raw.get('owner'))
                except (ValueError,TypeError): return report('invalid')
                user=await hass.auth.async_get_user(cfg['owner'])
                if not policy.valid_user(user) or not user.is_admin or not user.permissions.check_entity(cfg['calendar'],POLICY_READ): return report('permission')
            today=dt_util.now().date(); tz=dt_util.get_default_time_zone()
            args={'start_date_time':datetime.combine(today,time.min,tz).isoformat(),'end_date_time':datetime.combine(today+timedelta(days=15),time.min,tz).isoformat()}
            try:
                async with asyncio.timeout(12):
                    response=await hass.services.async_call('calendar','get_events',args,target={'entity_id':cfg['calendar']},blocking=True,return_response=True,context=Context(user_id=cfg['owner']))
                events=calendar_events(response,cfg['calendar'],allow_instant=True)
            except TimeoutError:
                _LOGGER.warning('Alltagshub collection calendar timed out; next automatic try in 30 minutes'); return report('calendar_error',reason='timeout')
            except HomeAssistantError as err:
                _LOGGER.warning('Alltagshub collection calendar unavailable (%s); next automatic try in 30 minutes',type(err).__name__); return report('calendar_error',reason='unavailable')
            except (ValueError,TypeError):
                _LOGGER.warning('Alltagshub collection calendar returned an unreadable answer'); return report('calendar_error',reason='invalid')
            async with rt['lock']:
                if hass.data.get(DOMAIN) is not rt or rt['data'].get('settings',{}).get('collection',{})!=raw: return {'status':'changed'}
                if manual and not await manual(raw): return {'status':'unauthorized'}
                user=await hass.auth.async_get_user(cfg['owner'])
                if not policy.valid_user(user) or not user.is_admin or not user.permissions.check_entity(cfg['calendar'],POLICY_READ): return report('permission')
                updated=deepcopy(rt['data']); today=dt_util.now().date()
                try:
                    _,_,preview=collection_plan(updated,events,cfg,today,tz)
                    count=await hass.async_add_executor_job(collection_tasks,updated,events,cfg,today,tz)
                except (ValueError,TypeError):
                    _LOGGER.warning('Alltagshub collection tasks could not be generated'); return report('generation_error')
                try: pruned=await hass.async_add_executor_job(collection_prune,updated,today)
                except (ValueError,TypeError): pruned=0
                if count or pruned:
                    updated['revision']+=1
                    await store.async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
                limited=sum(row['status']=='limit' for row in preview)
                existing=sum(row['status']=='existing' for row in preview)
                rows=[{**row,'status':'created' if row['status']=='new' else row['status']} for row in preview[:10]]
                return report('ok',found=len(preview),created=count,existing=existing,limited=limited,preview=rows)
    async def pet_pressed(entity):
        """A button at the door or a sensor at the cupboard writes down a walk or a meal."""
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            before=rt['data']; updated={**before,'pets':deepcopy(before['pets'])}; now=dt_util.now(); state=hass.states.get(entity)
            label=(state.name if state else entity)[:80]; done=False
            for pet in updated['pets']:
                for x in pet['triggers']:
                    if x['entity']==entity and not pet['archived'] and pets.press(pet,x['kind'],now,label): done=True
            if not done: return
            updated['revision']+=1; await store.async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
            fire_changes(hass,before,updated,'device')
    async def state_changed(event):
        old=event.data.get('old_state'); new=event.data.get('new_state')
        if new is None: return
        if old is not None and old.state==new.state and old.attributes.get('unit_of_measurement')==new.attributes.get('unit_of_measurement'): return
        entity=event.data.get('entity_id')
        if any(m.get('entity')==entity and (m.get('counter_every') or m.get('threshold_mode','none')!='none') for m in rt['data'].get('maintenance',[])):
            async with rt['lock']:
                if hass.data.get(DOMAIN) is not rt: return
                candidate=deepcopy(rt['data'])
                if counter_update(candidate,entity,new.state,dt_util.now().date(),new.attributes.get('unit_of_measurement','')):
                    candidate['revision']+=1; await store.async_save(candidate); rt['data']=candidate; publish_metrics(hass,rt)
        watch_reading(entity,new.state)
        if old is None or old.state==new.state: return
        if preferences(rt['data'])['pets_enabled'] and any(x['entity']==entity for pet in rt['data'].get('pets',[]) for x in pet['triggers']) and care.pressed(entity,old.state,new.state): await pet_pressed(entity)
        arrived=new.state=='home' and entity.startswith('person.') and any(r.get('wait_home') for items in rt['data']['weeks'].values() for r in items)
        if not arrived and not any(t.get('device',{}).get('entity')==entity or t.get('create_trigger',{}).get('entity')==entity for t in rt['data']['tasks']): return
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            updated=deepcopy(rt['data']); now=dt_util.now()
            await hass.async_add_executor_job(ensure,updated,now.date())
            completed=device_complete(updated,entity,old.state,new.state,now.date(),now)
            presence=presence_now(hass,updated)
            created=device_create(updated,entity,old.state,new.state,now.date(),presence=presence)
            if arrived: created+=assign_arrival(updated,entity,now.date(),{**presence,entity:new.state})
            if completed or created:
                await hass.async_add_executor_job(ensure_after,updated,now.date())
                before=rt['data']
                updated['revision']+=1; await store.async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
                fire_changes(hass,before,updated,'device')
                hass.async_create_background_task(notify_assigned(hass,rt,before,updated),'alltagshub new task')
    readings=rt['readings']={}
    def watch_reading(entity,value):
        """A machine counts as finished when its reading was above the limit and then stays below it for a while."""
        tasks=[t for t in rt['data']['tasks'] if t.get('event_only') and t.get('create_trigger',{}).get('kind')=='below' and t['create_trigger']['entity']==entity]
        if not tasks: return
        try: number=float(value)
        except (TypeError,ValueError): return
        for t in tasks:
            rule=t['create_trigger']; state=readings.setdefault(t['id'],{'running':False,'cancel':None})
            if number>=rule['below']:
                state['running']=True
                if state['cancel']: state['cancel'](); state['cancel']=None
            elif state['running'] and not state['cancel']:
                state['cancel']=async_call_later(hass,rule['hold']*60,lambda now,tid=t['id'],rule=rule:hass.async_create_task(reading_finished(tid,rule)))
    async def reading_finished(tid,rule):
        state=readings.get(tid)
        if hass.data.get(DOMAIN) is not rt or not state or not state['cancel']: return
        state.update(running=False,cancel=None)
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            updated=deepcopy(rt['data']); today=dt_util.now().date()
            task=next((t for t in updated['tasks'] if t['id']==tid and t.get('create_trigger')==rule),None)
            if task is None: return
            await hass.async_add_executor_job(ensure,updated,today)
            if not create_occurrence(updated,task,today,presence_now(hass,updated)): return
            before=rt['data']; updated['revision']+=1
            await store.async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
        await notify_assigned(hass,rt,before,updated)
    @callback
    def stop_readings():
        for state in readings.values():
            if state['cancel']: state['cancel']()
    entry.async_on_unload(stop_readings)
    async def end_rewards(now):
        """Switch off what a reward had switched on, also after a restart of Home Assistant."""
        if not reward_devices.open_sessions(rt['data']): return
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt: return
            now=dt_util.now(); over,entities=reward_devices.due(rt['data'],now)
            if not over: return
            failed=set()
            for entity in entities:
                state=hass.states.get(entity)
                try:
                    if state is None or state.state=='unavailable': raise HomeAssistantError('unavailable')
                    await switch_reward(hass,entity,False)
                except Exception: failed.add(entity)
            done=[x for x in over if x['entity'] not in failed or reward_devices.abandoned(x,now)]
            for x in done:
                if x['entity'] in failed: _LOGGER.warning('A reward ended but its device could not be switched off')
            if not done: return
            updated={**rt['data'],'reward_sessions':[x for x in reward_devices.open_sessions(rt['data']) if x not in done]}
            updated['revision']+=1; await store.async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
    entry.async_on_unload(async_track_time_change(hass,end_rewards,second=list(range(3,60,10))))
    await hass.config_entries.async_forward_entry_setups(entry,PLATFORMS)
    if entry.title == 'Haushalt Planer':
        hass.config_entries.async_update_entry(entry,title='Alltagshub')
    await panel_custom.async_register_panel(hass,frontend_url_path=DOMAIN,webcomponent_name='haushalt-planer-panel-v049',sidebar_title='Alltagshub',sidebar_icon='mdi:home-variant-outline',module_url=URL+('/app' if hass.data[DOMAIN+'_frontend'].app else '')+'/panel.js?v=0.93.0-beta.7',require_admin=False)
    start_url=URL+'/start.js?v=0.93.0-beta.7'; frontend.add_extra_js_url(hass,start_url)
    entry.async_on_unload(lambda:frontend.remove_extra_js_url(hass,start_url))
    async def refresh_issues(now=None):
        # HA repair issues for settings that point to entities HA no longer has. Ids only, no content.
        if hass.data.get(DOMAIN) is not rt: return
        found=health_problems(hass.states.get,rt['data'])
        for key in ISSUE_KEYS:
            if key in found: ir.async_create_issue(hass,DOMAIN,key,is_fixable=False,severity=ir.IssueSeverity.WARNING,translation_key=key,translation_placeholders=found[key])
            else: ir.async_delete_issue(hass,DOMAIN,key)
    async def recover_settings_tick(now):
        async with rt['lock']:
            if hass.data.get(DOMAIN) is not rt or rt['recovery_error']: return
            try:
                history,changed=await hass.async_add_executor_job(settings_recovery.capture,rt['recovery_history'],rt['data'].get('settings',{}),dt_util.now())
                if changed:
                    await recovery_store.async_save(history);rt['recovery_history']=history
            except (ValueError,TypeError,KeyError,OSError):
                _LOGGER.warning('Alltagshub automatic settings backup failed')
    async def recover_layout_tick(now):
        async with rt['lock'],rt['dashboard_lock']:
            if hass.data.get(DOMAIN) is not rt or rt['layout_recovery_history'] is None: return
            history=rt['layout_recovery_history']; changed=False
            for account in await hass.auth.async_get_users():
                if not policy.valid_user(account) or policy.profile_for(rt['policy'],account)['role'] in policy.RESTRICTED or account.id not in rt['layouts']: continue
                try:
                    history,added=settings_recovery.capture_layout(history,account.id,user_layout(rt['layouts'],account.id,rt['data']['people']),rt['data']['people'],dt_util.now())
                    changed=changed or added
                except (ValueError,TypeError,KeyError):
                    _LOGGER.warning('Alltagshub personal layout snapshot skipped')
            if changed:
                try:
                    await layout_recovery_store.async_save(history);rt['layout_recovery_history']=history
                except (OSError,ValueError): _LOGGER.warning('Alltagshub personal layout history save failed')
    await recover_settings_tick(dt_util.now())
    await recover_layout_tick(dt_util.now())
    entry.async_on_unload(async_track_time_change(hass,recover_layout_tick,minute=1,second=5))
    entry.async_on_unload(async_track_time_change(hass,recover_settings_tick,minute=0,second=5))
    entry.async_on_unload(async_track_time_change(hass,refresh_issues,minute=10,second=0))
    entry.async_on_unload(async_call_later(hass,120,refresh_issues))
    rt['refresh_issues']=refresh_issues
    entry.async_on_unload(async_track_time_change(hass,refresh_week,hour=0,minute=5,second=0))
    entry.async_on_unload(async_track_time_change(hass,refresh_sources,second=40))
    entry.async_on_unload(async_call_later(hass,5,refresh_sources))
    entry.async_on_unload(async_track_time_change(hass,dispatch_reminders,second=0))
    entry.async_on_unload(async_track_time_change(hass,dispatch_shopping_zones,second=20))
    entry.async_on_unload(async_track_time_change(hass,run_mealie_sync,minute=35,second=0))
    entry.async_on_unload(async_track_time_change(hass,rt['connections'].tick,minute=20,second=0)); entry.async_on_unload(rt['connections'].stop)
    entry.async_on_unload(async_track_time_change(hass,dispatch_timers,second=list(range(0,60,5))))
    entry.async_on_unload(async_track_time_change(hass,private_reminders,second=30))
    rt['care_tick']=dispatch_care; rt['personal_tick']=dispatch_personal
    entry.async_on_unload(async_track_time_change(hass,dispatch_personal,second=20))
    entry.async_on_unload(hass.bus.async_listen('user_removed',forget_account)); vitals_service.start(hass,entry,rt)
    entry.async_on_unload(async_track_time_change(hass,dispatch_care,second=10))
    entry.async_on_unload(hass.bus.async_listen('mobile_app_notification_action',care_answer))
    entry.async_on_unload(async_track_time_change(hass,recurring_finance,hour=0,minute=15,second=0))
    hass.async_create_task(recurring_finance(dt_util.now()))
    entry.async_on_unload(hass.bus.async_listen('state_changed',state_changed))
    entry.async_on_unload(async_track_time_change(hass,calendar_sync,minute=[0,30],second=15))
    entry.async_on_unload(async_track_time_change(hass,collection_sync,minute=[0,30],second=45))
    await register_voice(hass,rt,entry)
    try:
        from .connected_llm import register_api
        entry.async_on_unload(register_api(hass))
    except (ImportError,AttributeError,TypeError):
        _LOGGER.debug('Optional Alltagshub LLM API unavailable on this HA version',exc_info=True)
    from . import link_service
    link_service.attach(hass,rt,entry)
    # Invoices nobody knows any more, for example after a backup was taken back.
    if await hass.async_add_executor_job(Path(hass.config.path('alltagshub_media','trips')).is_dir): await hass.async_add_executor_job((await trip_files(hass,rt)).sweep,trip_invoice.ids(rt['data']))
    rt['collection_sync']=collection_sync
    hass.async_create_task(collection_sync(dt_util.now()))
    rt['calendar_sync']=calendar_sync
    hass.async_create_task(calendar_sync(dt_util.now()))
    return True
async def async_unload_entry(hass,entry):
    if not await hass.config_entries.async_unload_platforms(entry,PLATFORMS): return False
    rt=hass.data.get(DOMAIN)
    if rt:
        if rt.get('link_service'): await rt['link_service'].close()
        async with rt['lock']:
            rt['live'].close()
            await hass.async_add_executor_job(rt['upload'].close)
            await hass.async_add_executor_job(rt['backup'].close)
    frontend.async_remove_panel(hass,DOMAIN); hass.data.pop(DOMAIN,None); return True
def people_names(data): return {p['id']:p['name'] for p in data['people']}

def care_services(hass,data):
    """The phone chosen under Members, Reminders. It is used even while the daily overview is off."""
    found={p['id']:p.get('reminder',{}).get('service','') for p in data['people']}
    return {k:v for k,v in found.items() if v and hass.services.has_service('notify',v)}

def person_languages(hass,data):
    return {p['id']:push_language(hass.config.language if p.get('reminder',{}).get('language','auto')=='auto' else p['reminder']['language']) for p in data['people']}

async def share_people(hass,rt):
    """People with their own account that may see shared things. Children and wall displays may not."""
    found=set()
    for user in await hass.auth.async_get_users():
        if policy.valid_user(user) and policy.profile_for(rt['policy'],user)['role'] not in policy.RESTRICTED:
            person=linked_person(hass,rt['data'],user)
            if person: found.add(person)
    rt['adults']=[p['id'] for p in rt['data']['people'] if p['id'] in found]; return list(rt['adults'])

async def account_people(hass,rt):
    """People who can answer for themselves, children included."""
    found=set()
    for user in await hass.auth.async_get_users():
        if policy.valid_user(user) and policy.profile_for(rt['policy'],user)['role'] in ('admin','member','legacy','child'): found.add(linked_person(hass,rt['data'],user))
    return found-{'',None}

async def tell_swaps(hass,data,told):
    services,languages=care_services(hass,data),person_languages(hass,data); people={p['id']:p for p in data['people']}; clock=dt_util.now().strftime('%H:%M')
    for to,kind,swap in told:
        cfg=people.get(to,{}).get('reminder',{})
        if to not in services or cfg.get('quiet') and quiet_at(cfg,clock): continue
        lang=languages.get(to,'en'); other=people.get(swap['by' if kind=='ask' else 'to'],{}).get('name','')
        await care_push(hass,services[to],*task_swaps.message(kind,swap,other,lang,tx,partial(push_date,lang)))

async def tell_cook(hass,data,timer):
    """Somebody asked to be told when to start a dish. That time was chosen, so quiet hours do not hold it back."""
    service=care_services(hass,data).get(timer.get('person','')) if timer.get('kind')=='cook' else None
    if service: await care_push(hass,service,timer['title'],tx(person_languages(hass,data).get(timer['person'],'en'),'Jetzt anfangen','Start now'))

def care_recipients(hass,data,row):
    services=care_services(hass,data)
    return list(dict.fromkeys(services[x] for x in (row['person'],*row['carers']) if x in services))

async def care_push(hass,service,title,text,extra=None):
    try:
        await hass.services.async_call('notify',service,{**({'title':title} if title else {}),'message':text,**({'data':extra} if extra else {})},blocking=True)
        return True
    except Exception:
        # Never log the text: it may name a person or a medicine.
        _LOGGER.warning('Alltagshub care notification could not be delivered'); return False

def linked_person(hass,data,user):
    def owner(entity):
        state=hass.states.get(entity)
        return state.attributes.get('user_id') if state is not None else None
    return claim_person(data['people'],user.id,owner)


async def identified_events(hass,entity,start,end,tz):
    """The same events with their identity, which the calendar service does not return."""
    component=hass.data.get(CALENDAR_COMPONENT); source=component.get_entity(entity) if component else None
    if source is None: raise HomeAssistantError('Calendar unavailable')
    rows=await source.async_get_events(hass,datetime.combine(start,time.min,tz),datetime.combine(end,time.min,tz))
    return [row for e in rows if (row:=cp.event_row(e,entity)) is not None]

async def shown_events(hass,rt,rows,entity,start,end,tz,user,wall=False):
    """Drop what others hid from this account. Without rules nothing extra is read."""
    state,person=rt['calendar_privacy'],linked_person(hass,rt['data'],user)
    if not privacy.relevant(state,entity,user.id,person,wall): return rows
    if privacy.calendar_hidden(state,entity,user.id,person,wall): return []
    return privacy.project(state,rows,await identified_events(hass,entity,start,end,tz),user.id,person,wall)

async def authorize(hass,rt,connection,msg,endpoint):
    # Re-resolve the HA identity on every call, including after revocation.
    user=await hass.auth.async_get_user(connection.user.id)
    if not policy.valid_user(user) or bool(user.is_admin)!=bool(connection.user.is_admin):
        connection.send_error(msg['id'],'unauthorized','Not authorized'); return None
    profile=policy.profile_for(rt['policy'],user)
    if not policy.can_endpoint(profile,endpoint,msg.get('payload')):
        connection.send_error(msg['id'],'unauthorized','Not authorized'); return None
    payload=msg.get('payload',{})
    read_circle=payload.get('action')=='circle' and payload.get('op') in ('list','open','accounts','download')
    touch=endpoint in ('change','recipe_upload','calendar_plan') or (endpoint=='private' and payload.get('action') not in ('list','detail','agenda') and not read_circle)
    if not rt['sessions'].allowed(rt['policy'],user,msg.get('session'),touch=touch):
        connection.send_error(msg['id'],'session_required','Personal session required'); return None
    return profile

def flat_views(data,now,uid,person,admin,adults=()):
    """Kitty, bookings, polls, board, moves and trips. They depend on the clock and on who asks, so they are never cached."""
    prefs=preferences(data); today=now.date()
    parts=(('kitty','kitty_enabled',lambda:kitty.kitty_view(data,today,uid,person,admin)),('bookings','booking_enabled',lambda:living.bookings_view(data,now,uid,person,admin)),
        ('polls','polls_enabled',lambda:living.polls_view(data,now,uid,person,admin)),('board','board_enabled',lambda:living.board_view(data,today)),('moves','moves_enabled',lambda:moves.moves_view(data,person,admin)),('trips','trips_enabled',lambda:trips.trips_view(data,today,uid,person,admin,adults)))
    return {key:extra(key,make,fallback=None) for key,switch,make in parts if prefs[switch]}

def projected(rt,data,today,profile,person,requested=None,unlocked=False,cache=None,user=None):
    clock=dt_util.now()
    if profile['role'] in policy.RESTRICTED: return policy.restricted_snapshot(data,today,profile,person,clock,user.id if user else '')
    base=cache.view(data,today,requested,user.id,user.is_admin,unlocked,person) if cache else snapshot(data,today,requested,unlocked,person)
    # The view is shared by the cache, so amounts are taken out of a copy.
    if base.get('vehicles') and profile['role']!='admin': base={**base,'vehicles':without_costs(base['vehicles'])}
    base={**base,**flat_views(data,clock,user.id if user else '',person or '',bool(user and user.is_admin),rt.get('adults',()))}
    return {**base,'insights':project_insights(base.get('insights',{}),profile),'access':policy.access_view(profile,person)}

@websocket_api.websocket_command({'type':'haushalt_planer/get',vol.Optional('session'):str,vol.Optional('week'):str,vol.Optional('token'):str})
@websocket_api.async_response
async def ws_get(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'get')
        if profile is None: return
        today=dt_util.now().date(); cache=rt['read_cache']
        data,changed=cache.prepare(rt['data'],today)
        if changed: data['revision']+=1; await rt['store'].async_save(data); rt['data']=data; publish_metrics(hass,rt)
        try:
            unlocked=rt['access'].allowed(connection.user,msg.get('token'),bool(data.get('settings',{}).get('password_hash')))
            person=linked_person(hass,data,connection.user)
            # Who is grown up decides who sees a payment of a trip that only children go on.
            if data.get('trips') and preferences(data)['trips_enabled']: await share_people(hass,rt)
            result=projected(rt,data,today,profile,person,msg.get('week'),unlocked,cache,connection.user)
            if person and person in rt['care']['rooms'] and (profile['role']=='child' or profile['role'] not in policy.RESTRICTED): result['room_display']=person
            if profile['role'] not in policy.RESTRICTED:
                prefs=preferences(data)
                result['source_dates']=dict(rt.get('source_dates',{}))
                source,forecast=rt.get('forecast',(None,{}))
                reader=await hass.auth.async_get_user(connection.user.id)
                allowed=lambda e:bool(e and policy.valid_user(reader) and reader.permissions.check_entity(e,POLICY_READ))
                if source!=prefs['forecast_entity'] or not allowed(source):forecast={}
                if forecast:result['daily_forecast']=forecast
                rules={t['id']:t['conditions'] for t in data['tasks'] if t.get('conditions')}
                result['conditions']={}
                for row in result.get('rows',[]):
                    r=rules.get(row['task'])
                    if not r or row.get('done'):continue
                    entity=r.get('entity')
                    state=hass.states.get(entity) if allowed(entity) else None
                    result['conditions'][row['id']]=sources.advice(r,row['date'],forecast,state.state if state else None)
                region,feed=rt.get('feed',(None,[]))
                if prefs['recalls_enabled'] and region==prefs['recall_region']:
                    items={k:result.get(k,[]) for k in ('shopping_products','pantry')}
                    cache_key=(data['revision'],rt.get('feed_at'),region)
                    if rt.get('recall_key')!=cache_key:
                        rt['recall_matches']=await hass.async_add_executor_job(sources.matches,items,feed)
                        rt['recall_key']=cache_key
                    result['recalls']=rt['recall_matches']
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        connection.send_result(msg['id'],result)
@websocket_api.websocket_command({'type':'haushalt_planer/unlock',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_unlock(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt or not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Nur Administratoren dürfen Einstellungen ändern.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'unlock')
        if profile is None: return
        encoded=rt['data'].get('settings',{}).get('password_hash','')
        access=rt['access']
        if not access.permit_attempt(connection.user): connection.send_error(msg['id'],'rate_limit','Zu viele Versuche. Bitte später erneut versuchen.'); return
        if encoded and not await hass.async_add_executor_job(verify_password,msg['payload'].get('password'),encoded):
            connection.send_error(msg['id'],'invalid_password','Falsches Passwort.'); return
        connection.send_result(msg['id'],{'token':access.issue(connection.user)})
@websocket_api.websocket_command({'type':'haushalt_planer/lock',vol.Optional('session'):str,vol.Optional('token'):str})
@websocket_api.async_response
async def ws_lock(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt or not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Nur Administratoren dürfen Einstellungen ändern.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'lock')
        if profile is None: return
        rt['access'].revoke(connection.user,msg.get('token'))
        rt['read_cache'].invalidate_user(connection.user.id)
        connection.send_result(msg['id'],{})

# The setup assistant sends these with a number of their own. Sent again after a lost answer, they count once.
SETUP_ACTIONS=('configure','vehicle_add','pet_add','timetable_add','maintenance_add','booking_place_save')

@websocket_api.websocket_command({'type':'haushalt_planer/change',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_change(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action')
    shopping_actions=('shopping_add','shopping_add_many','shopping_edit','shopping_card','shopping_wake','shopping_toggle','shopping_delete','shopping_clear')
    pantry_actions=('pantry_add','pantry_edit','pantry_delete','pantry_restock','pantry_consume','pantry_discard','pantry_thaw_reminder','pantry_inventory')
    recipe_actions=('recipe_add','recipe_edit','recipe_rate','recipe_delete','recipe_favorite','recipe_import','recipe_yield','recipe_cooked','recipe_cook_consume','recipe_bulk_edit','recipe_cookbook_add','recipe_cookbook_delete','recipe_food_add','recipe_food_edit','recipe_food_merge')
    meal_actions=('meal_prep_reminder','meal_confirm_leftovers','meal_add','meal_edit','meal_delete','meal_shop','meal_recipe_add','meal_batch_add','meal_breakfast')
    catalog_actions=('store_add','store_edit','store_delete','store_picture','list_add','list_edit','list_delete','product_add','product_edit','product_delete','product_shop','template_save','template_apply','template_delete','template_copy_previous')
    maintenance_actions=('maintenance_add','maintenance_edit','maintenance_complete','maintenance_archive','maintenance_delete')
    budget_actions=('shopping_budget_set','shopping_spend_add','shopping_spend_delete')
    if not isinstance(action,str): connection.send_error(msg['id'],'invalid_input','Invalid action'); return
    # Phones with little reception tick off without receiving the whole household each time.
    brief=action in ('shopping_add','shopping_toggle','toggle') and payload.get('brief') is True
    payload={k:v for k,v in payload.items() if k!='brief'}
    if action not in ('toggle','actual','checklist_toggle','self_assign','task_add','absence_add','homeoffice_set','time_off_set','undo',*task_swaps.ACTIONS,*budget_actions,*shopping_actions,*pantry_actions,*recipe_actions,*meal_actions,*maintenance_actions,*catalog_actions,*organization_actions,*vehicle_member_actions,*(x for x in pets.ACTIONS if x!='pet_triggers'),*timetable.ACTIONS,*kitty.ACTIONS,*living.ACTIONS,*trips.ACTIONS) and not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Nur Administratoren dürfen Einstellungen ändern.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'change')
        if profile is None: return
        if action=='absence_preview':
            data=rt['data']
            if not connection.user.is_admin or not rt['access'].allowed(connection.user,payload.get('token'),bool(data.get('settings',{}).get('password_hash'))):
                connection.send_error(msg['id'],'unauthorized','Einstellungen sind gesperrt.'); return
            try:
                result=await hass.async_add_executor_job(preview_absence,data,payload.get('start'),payload.get('end'),dt_util.now().date(),payload.get('person'))
            except (ValueError,TypeError) as err:
                connection.send_error(msg['id'],'invalid_input',str(err)); return
            connection.send_result(msg['id'],result); return
        person=linked_person(hass,rt['data'],connection.user)
        row=next((r for rows in rt['data']['weeks'].values() for r in rows if r['id']==payload.get('id')),None) if action in ('toggle','actual','checklist_toggle') else None
        if row is None and action in ('toggle','checklist_toggle'): row=await hass.async_add_executor_job(early_row,rt['data'],dt_util.now().date(),payload.get('id'))
        if not policy.can_change(profile,action,person,row): connection.send_error(msg['id'],'unauthorized','Not authorized'); return
        previous=rt['data']
        try: payload=policy.guest_shopping_payload(previous,profile,payload)
        except PermissionError: connection.send_error(msg['id'],'unauthorized','List not shared'); return
        today=dt_util.now().date(); rid=payload.get('request_id') if action in ('shopping_add','shopping_toggle','toggle')+SETUP_ACTIONS else None
        try:
            if platform.receipt(previous,connection.user.id,rid,payload):
                if brief: connection.send_result(msg['id'],{'revision':previous['revision']}); return
                unlocked=rt['access'].allowed(connection.user,payload.get('token'),bool(previous.get('settings',{}).get('password_hash')))
                connection.send_result(msg['id'],projected(rt,previous,today,profile,person,unlocked=unlocked,user=connection.user)); return
            if task_conflict(previous,payload,today) if action=='toggle' else offline_conflict(previous,payload):
                connection.send_error(msg['id'],'conflict','Entry changed; refresh before retrying'); return
            if 'expected_revision' in payload and (type(payload['expected_revision']) is not int or payload['expected_revision']!=previous['revision']):
                connection.send_error(msg['id'],'conflict','Data changed; refresh before retrying'); return
        except (ValueError,TypeError): connection.send_error(msg['id'],'invalid_input','Invalid request ID'); return
        data=deepcopy(previous); await hass.async_add_executor_job(ensure,data,today); week=monday(today); key=week.isoformat(); told=[]
        try:
            protected=bool(data.get('settings',{}).get('password_hash'))
            unlocked=rt['access'].allowed(connection.user,payload.get('token'),protected)
            if action in ('configure','password','reset','collection_config','archive_backlog','family_absence_add','overdue_recover','homeoffice_tasks','task_duration') and not unlocked: raise ValueError('Einstellungen sind gesperrt.')
            if action in organization_actions:
                if action.startswith('inventory_') and not preferences(data)['maintenance_enabled']: raise ValueError('Maintenance disabled')
                change_organization(data,payload,today,connection.user.name or '',now=dt_util.now(),person=linked_person(hass,data,connection.user) if action=='timer_plan' else '')
            elif action in catalog_actions:
                module='meals' if action.startswith('template_') else 'shopping'
                if not preferences(data)[module+'_enabled']: raise ValueError('Module disabled')
                if action.startswith('store_'):
                    if not connection.user.is_admin: raise ValueError('Administrator required')
                    if payload.get('enabled') is True:
                        user=await hass.auth.async_get_user(connection.user.id)
                        zone=payload.get('zone'); person=next((x for x in data.get('people',[]) if x['id']==payload.get('person')),None)
                        if not user or not isinstance(zone,str) or not person or hass.states.get(zone) is None or not user.permissions.check_entity(zone,POLICY_READ) or not user.permissions.check_entity(person.get('entity',''),POLICY_READ): raise ValueError('Zone or recipient unavailable')
                if action=='store_picture': await hass.async_add_executor_job(change_catalog,data,payload,today)
                else: change_catalog(data,payload,today)
                if action in ('template_apply','template_copy_previous'):
                    from .progress_evidence import record_meal_plans
                    existing={m['id'] for m in previous.get('meals',[])}
                    dates={r['date'] for r in data['meals'] if r['id'] not in existing}
                    record_meal_plans(data,today,dates)
            elif action in vehicle_actions:
                if not preferences(data)['vehicles_enabled']: raise ValueError('Fahrzeuge sind deaktiviert.')
                if action in ('vehicle_add','vehicle_edit') and payload.get('odometer_entity'):
                    user=await hass.auth.async_get_user(connection.user.id); entity=payload['odometer_entity']
                    if not user or not isinstance(entity,str) or hass.states.get(entity) is None or not user.permissions.check_entity(entity,POLICY_READ): raise ValueError('Kilometerstand-Sensor nicht verfügbar.')
                await hass.async_add_executor_job(change_vehicles,data,payload,today,connection.user.name or '')
                for vehicle in data.get('vehicles',[]):
                    sensor=hass.states.get(vehicle.get('odometer_entity') or '')
                    try: value=sensor_km(float(sensor.state),sensor.attributes.get('unit_of_measurement'))
                    except (AttributeError,TypeError,ValueError,OverflowError): continue
                    if 0<=value<=5_000_000: vehicle['reported_odometer']=value; vehicle['reported_on']=today.isoformat()
            elif action in pets.ACTIONS:
                if not preferences(data)['pets_enabled']: raise ValueError('Haustiere sind deaktiviert.')
                now=dt_util.now(); names=people_names(data)
                if action=='pet_import':
                    source,ref=payload.get('source'),payload.get('ref')
                    if source=='inventory': record=next((x for x in data.get('inventory',[]) if x['id']==ref and x['category']=='pet'),None)
                    elif source=='family':
                        # Only the owner may decide that the whole household sees this area from now on.
                        record=private_hub.collection(rt['private_data'],'family').get(ref) if isinstance(ref,str) and preferences(data)['family_enabled'] else None
                        if record and (record.get('owner')!=connection.user.id or record.get('profile_type')!='pet' or payload.get('confirmation')!='SHARE_WITH_HOUSEHOLD'): record=None
                    else: record=None
                    if not record: raise ValueError('Eintrag nicht gefunden.')
                    await hass.async_add_executor_job(pets.bring,data,source,record,now,payload.get('id') or '')
                else: await hass.async_add_executor_job(partial(pets.change_pets,data,payload,now,names.get(person) or connection.user.name or '',person or '',names,preferences(data)['shopping_enabled'],profile['role'] in policy.RESTRICTED))
            elif action in timetable.ACTIONS:
                if not preferences(data)['timetable_enabled']: raise ValueError('Der Stundenplan ist deaktiviert.')
                now=dt_util.now(); names=people_names(data); options={'user':connection.user.id,'person':person or '','people':set(names)}
                if action=='timetable_family':
                    ref=payload.get('ref'); record=private_hub.collection(rt['private_data'],'family').get(ref) if isinstance(ref,str) and preferences(data)['family_enabled'] else None
                    # Only the owner may decide that others see these lessons from now on.
                    if not record or record.get('owner')!=connection.user.id or payload.get('confirmation')!='SHARE_WITH_HOUSEHOLD': raise ValueError('Eintrag nicht gefunden.')
                    await hass.async_add_executor_job(partial(timetable.from_family,data,record,now,zone=now.tzinfo,**options))
                else: await hass.async_add_executor_job(partial(timetable.change_timetables,data,payload,now,child=profile['role'] in policy.RESTRICTED,**options))
            elif action in kitty.ACTIONS:
                if not preferences(data)['kitty_enabled']: raise ValueError('Die gemeinsame Kasse ist ausgeschaltet.')
                names=people_names(data); await hass.async_add_executor_job(partial(kitty.change_kitty,data,payload,dt_util.now(),connection.user.id,names.get(person) or connection.user.name or '',person or '',names,connection.user.is_admin))
            elif action in living.ACTIONS:
                area,run=('booking',living.change_bookings) if action in living.BOOKING_ACTIONS else ('polls',living.change_polls) if action in living.POLL_ACTIONS else ('board',living.change_board)
                if not preferences(data)[area+'_enabled']: raise ValueError('Dieser Bereich ist ausgeschaltet.')
                # A child votes as itself, never for somebody else.
                if 'voter' in payload and profile['role']=='child': raise PermissionError()
                names=people_names(data); await hass.async_add_executor_job(partial(run,data,payload,dt_util.now(),connection.user.id,names.get(person) or connection.user.name or '',person or '',names,admin=connection.user.is_admin,child=profile['role'] in policy.RESTRICTED))
            elif action in trips.ACTIONS:
                if not preferences(data)['trips_enabled']: raise ValueError('Dieser Bereich ist ausgeschaltet.')
                names=people_names(data); buy=(lambda name:change_shopping(data,{'action':'shopping_add','name':name,'quantity':''})) if preferences(data)['shopping_enabled'] else None
                pool=partial(trips.book,data,payload,dt_util.now(),connection.user.id,names.get(person) or connection.user.name or '',person or '',names) if preferences(data)['kitty_enabled'] else None
                payload={k:v for k,v in payload.items() if k not in ('stored','upload')}; upload=msg['payload'].get('upload')
                if upload is not None:
                    if action not in ('trip_pay_save','trip_file_add') or not isinstance(upload,dict) or profile['role'] in policy.RESTRICTED: raise ValueError('Ungültige Eingabe.')
                    raw,payload['stored']=await hass.async_add_executor_job(trip_invoice.new_file,upload)
                    await hass.async_add_executor_job((await trip_files(hass,rt)).save,payload['stored']['id'],raw)
                try: await hass.async_add_executor_job(partial(trips.change_trips,data,payload,dt_util.now(),connection.user.id,names.get(person) or connection.user.name or '',person or '',names,admin=connection.user.is_admin,child=profile['role']=='child',shopping=buy,pool=pool))
                except Exception:
                    if payload.get('stored'): await hass.async_add_executor_job(rt['trip_files'].drop,[payload['stored']['id']])
                    raise
            elif action in moves.ACTIONS:
                if not preferences(data)['moves_enabled']: raise ValueError('Dieser Bereich ist ausgeschaltet.')
                if action=='move_in' and payload.get('entity') and hass.states.get(str(payload['entity'])) is None: raise ValueError('Ungültige HA-Person.')
                if action=='move_out' and payload.get('person')==person: raise ValueError('Dein eigenes Konto kannst du hier nicht abmelden.')
                leaving=[u for u in await hass.auth.async_get_users() if payload.get('person') and linked_person(hass,data,u)==payload['person']] if action=='move_out' and payload.get('block') is True else []
                await hass.async_add_executor_job(moves.change_moves,data,payload,dt_util.now(),configure)
                forget_ratings(data)
                for gone in leaving:
                    # Home Assistant itself keeps the account. Only an administrator there can delete it.
                    if gone.is_admin or not policy.valid_user(gone): continue
                    candidate=deepcopy(rt['policy']); policy.shut_out(candidate,gone.id)
                    await rt['policy_store'].async_save(candidate); rt['policy']=candidate; rt['sessions'].revoke_user(gone.id); rt['read_cache'].invalidate_user(gone.id)
            elif action in maintenance_actions:
                if not preferences(data)['maintenance_enabled']: raise ValueError('Hauswartung ist deaktiviert.')
                change_maintenance(data,payload,today,connection.user.name or '')
                if action in ('maintenance_add','maintenance_edit'): counter_baselines(data,lambda entity:getattr(hass.states.get(entity),'state',None))
            elif action in meal_actions:
                if not preferences(data)['meals_enabled']: raise ValueError('Essensplanung ist deaktiviert.')
                if action=='meal_breakfast':
                    # One tap from the menu of the meal plan. It is the same choice as in the settings, for the whole household.
                    if not connection.user.is_admin or profile['role'] in policy.RESTRICTED: raise PermissionError()
                    if type(payload.get('enabled')) is not bool: raise ValueError('Ungültige Einstellungen.')
                    data.setdefault('settings',{})['meal_breakfast']=payload['enabled']
                elif action=='meal_prep_reminder':
                    if type(payload.get('revision')) is not int or payload['revision']!=previous['revision']: raise ValueError('Meal changed; reload')
                    meal_prep_reminder(data,payload,today)
                elif action=='meal_confirm_leftovers':
                    from .progress_evidence import confirm_leftover_use
                    if not preferences(data)['challenges_enabled']:raise ValueError('Progress disabled')
                    confirm_leftover_use(data,payload,today)
                elif action=='meal_shop':
                    if not preferences(data)['shopping_enabled'] or not preferences(data)['pantry_enabled'] or not preferences(data)['recipes_enabled']: raise ValueError('Benötigte Module sind deaktiviert.')
                    if type(payload.get('revision')) is not int or payload['revision']!=rt['data']['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                    add_missing(data,week_start(payload.get('week'),today),payload.get('list_id',''))
                elif action=='meal_batch_add':
                    if not preferences(data)['recipes_enabled']: raise ValueError('Recipe library disabled')
                    if type(payload.get('revision')) is not int or payload['revision']!=previous['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                    apply_week_suggestion(data,payload,today)
                elif action=='meal_recipe_add':
                    if not preferences(data)['recipes_enabled']: raise ValueError('Recipe library disabled')
                    if type(payload.get('revision')) is not int or payload['revision']!=previous['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                    if 'weekly_revision' in payload:
                        if type(payload['weekly_revision']) is not int or payload['weekly_revision']!=previous['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                        if any(r['date']==payload.get('date') and r['slot']==payload.get('slot') for r in data.get('meals',[])): raise ValueError('Mahlzeit bereits geplant. Bitte neu laden.')
                    image_ref=''
                    if payload.get('generated_image') is not None:
                        try: image_ref=await hass.async_add_executor_job(rt['media'].save,payload['generated_image'])
                        except (ValueError,OSError): raise ValueError('Rezeptbild konnte nicht gespeichert werden.')
                    try: save_generated_meal(data,payload,today,image_ref)
                    except ValueError:
                        if image_ref: await hass.async_add_executor_job(rt['media'].collect,rt['data'].get('recipes',[]))
                        raise
                else:
                    if action=='meal_add' and 'weekly_revision' in payload:
                        if type(payload['weekly_revision']) is not int or payload['weekly_revision']!=previous['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                        if any(r['date']==payload.get('date') and r['slot']==payload.get('slot') for r in data.get('meals',[])): raise ValueError('Mahlzeit bereits geplant. Bitte neu laden.')
                    change_meals(data,payload,today)
                if action in ('meal_add','meal_edit','meal_batch_add','meal_recipe_add'):
                    from .progress_evidence import record_meal_plans
                    record_meal_plans(data,today,[payload['date']] if action!='meal_batch_add' else [r['date'] for r in payload['rows']])
            elif action in recipe_actions:
                if not preferences(data)['recipes_enabled']: raise ValueError('Rezeptverwaltung ist deaktiviert.')
                try:
                    if action in ('recipe_add','recipe_edit') and any(f in payload for f in HA_LINK_FIELDS):
                        user=await hass.auth.async_get_user(connection.user.id)
                        current=recipe_detail(data.get('recipes',[]),payload.get('id')) if action=='recipe_edit' else {}
                        for field in HA_LINK_FIELDS:
                            if field not in payload: continue
                            links=clean_ha_links(payload[field],field)
                            if links==current.get(field,[]): continue
                            if not user or not user.is_admin: raise ValueError('HA link configuration requires administrator')
                            for row in links:
                                entity=row['entity_id']
                                if hass.states.get(entity) is None or not user.permissions.check_entity(entity,POLICY_READ) or field=='ha_recipe_actions' and not user.permissions.check_entity(entity,POLICY_CONTROL): raise ValueError('HA entity unavailable')
                    if action=='recipe_rate': rate_recipe(data,payload,linked_person(hass,data,connection.user) or '',await share_people(hass,rt))
                    elif action=='recipe_cook_consume':
                        if not preferences(data)['pantry_enabled'] or payload.get('revision')!=previous['revision']: raise ValueError('Stock changed; recalculate')
                        await hass.async_add_executor_job(apply_consumption,data,payload,today)
                    elif action in ('recipe_bulk_edit','recipe_cookbook_add','recipe_cookbook_delete','recipe_food_add','recipe_food_edit','recipe_food_merge'):
                        if type(payload.get('revision')) is not int or payload['revision']!=previous['revision']: raise ValueError('Recipe library changed')
                        if action.startswith('recipe_food_'): change_food_catalog(data,payload)
                        else: change_recipe_collections(data,payload)
                    else: await hass.async_add_executor_job(save_recipe,data,{**payload,'date':today.isoformat()} if action=='recipe_cooked' else payload,rt['media'])
                except (ValueError,OSError):
                    await hass.async_add_executor_job(rt['media'].collect,rt['data'].get('recipes',[])); raise ValueError('Rezept konnte nicht gespeichert werden. Bitte Felder und Speicher prüfen.')
            elif action in pantry_actions:
                if not preferences(data)['pantry_enabled']: raise ValueError('Vorratsverwaltung ist deaktiviert.')
                change_pantry(data,payload,preferences(data)['shopping_enabled'],today)
            elif action in shopping_actions:
                if not preferences(data)['shopping_enabled']: raise ValueError('Einkaufsliste ist deaktiviert.')
                if action=='shopping_card': await hass.async_add_executor_job(change_card,data,payload,today)
                else: change_shopping(data,payload,today)
            elif action=='toggle':
                row=next((r for rows in data['weeks'].values() for r in rows if r['id']==payload.get('id')),None)
                if row is None and payload.get('done') is True: row=await hass.async_add_executor_job(take_early,data,today,payload.get('id'))
                if row is None or row.get('skipped') or row.get('backlog_archived') or type(payload.get('done')) is not bool: raise ValueError('Aufgabe nicht gefunden.')
                actor=None
                if payload.get('wall_view') is True or 'wall_kiosk_token' in payload:
                    options=wall_options(previous,payload.get('wall_profile',''))
                    if options['privacy']=='locked' and not rt['wall_sessions'].valid(payload.get('wall_privacy_token'),connection.user.id,msg.get('session'),payload.get('wall_profile',''),'privacy',previous): raise ValueError('Wanddisplay gesperrt.')
                    if options['kiosk']:
                        actor=rt['wall_sessions'].valid(payload.get('wall_kiosk_token'),connection.user.id,msg.get('session'),payload.get('wall_profile',''),'kiosk',previous)
                        if not actor: raise ValueError('Kiosk-Anmeldung erforderlich.')
                changed=bool(row.get('done'))!=payload['done']
                if actor and payload['done'] and not row.get('done') and not row.get('review_pending'):
                    member=next((x for x in data['people'] if x['id']==actor),None)
                    set_done_by(row,actor,member['name'] if member else '')
                await hass.async_add_executor_job(complete_checked,data,row,payload['done'],ticked_at(payload.get('offline_at'),dt_util.now()),connection.user.id,payload.get('proof')); give_back(data,row,today); await hass.async_add_executor_job(ensure_after,data,today)
                if actor and changed: append_wall_audit(data,actor,connection.user.id,row['id'],payload['done'],dt_util.now())
            elif action=='self_assign':
                self_assign(data,payload.get('id'),linked_person(hass,data,connection.user),payload.get('release'),today)
            elif action in task_swaps.ACTIONS:
                for to,kind,swap in await hass.async_add_executor_job(task_swaps.change_swaps,data,payload,linked_person(hass,data,connection.user),dt_util.now(),await account_people(hass,rt)):
                    told.append((to,kind,swap))
            elif action=='checklist_toggle':
                row=next((r for rows in data['weeks'].values() for r in rows if r['id']==payload.get('id')),None)
                if row is None and payload.get('done') is True: row=await hass.async_add_executor_job(take_early,data,today,payload.get('id'))
                if row is None: raise ValueError('Aufgabe nicht gefunden.')
                toggle_checklist(row,payload.get('item'),payload.get('done'),today)
            elif action=='actual':
                if not preferences(data)['actual_time']: raise ValueError('Ist-Zeiterfassung ist deaktiviert.')
                row=next((r for rows in data['weeks'].values() for r in rows if r['id']==payload.get('id')),None)
                if row is None: raise ValueError('Aufgabe nicht gefunden.')
                if 'minutes' not in payload: raise ValueError('Ist-Zeit muss zwischen 1 und 1440 Minuten liegen.')
                set_actual(row,payload['minutes'])
            elif action=='reset':
                if type(payload.get('revision')) is not int or payload['revision']!=rt['data']['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                data=reset_household(data,payload.get('confirmation'))
                await hass.async_add_executor_job(rt['backup'].close)
                await hass.async_add_executor_job(rt['upload'].close)
                await hass.async_add_executor_job(ensure,data,today)
                rt['access'].reset(); unlocked=not protected
            elif action=='password':
                mode=payload.get('mode')
                if mode not in ('set','remove'): raise ValueError('Ungültige Einstellungen.')
                data.setdefault('settings',{} )['password_hash']=await hass.async_add_executor_job(confirmed_password,payload.get('password'),payload.get('password_confirmation')) if mode=='set' else ''
                rt['access'].reset(); unlocked=not bool(data['settings']['password_hash'])
            elif action=='collection_config':
                if type(payload.get('expected_revision')) is not int or payload['expected_revision']!=rt['data']['revision']: raise ValueError('Data changed; refresh before retrying')
                cfg=clean_collection(payload.get('config'),connection.user.id)
                user=await hass.auth.async_get_user(connection.user.id)
                if cfg['enabled'] and (not policy.valid_user(user) or not user.is_admin or not user.permissions.check_entity(cfg['calendar'],POLICY_READ) or hass.states.get(cfg['calendar']) is None): raise ValueError('Calendar not available')
                data.setdefault('settings',{})['collection']=cfg
            elif action in budget_actions:
                if not preferences(data)['shopping_enabled']: raise ValueError('Module disabled')
                change_budget(data,payload,today,connection.user.name or '')
                if action=='shopping_spend_add' and payload.get('kitty') is not None:
                    # One entry, two uses: the budget knows what was spent, the kitty who gets something back.
                    if not preferences(data)['kitty_enabled'] or not isinstance(payload['kitty'],dict): raise ValueError('Die gemeinsame Kasse ist ausgeschaltet.')
                    spent=data['shopping_spend'][-1]; names=people_names(data)
                    kitty.add(data,{**payload['kitty'],'cents':spent['cents'],'date':spent['date'],'category':'food','spend':spent['id']},dt_util.now(),connection.user.id,names.get(person) or connection.user.name or '',names)
            elif action=='overdue_recover':
                if type(payload.get('expected_revision')) is not int or payload['expected_revision']!=previous['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                await hass.async_add_executor_job(recover_overdue,data,today,{'id':payload.get('id'),'action':payload.get('recovery')})
            elif action=='family_absence_add':
                if not connection.user.is_admin: raise ValueError('Nur Administratoren dürfen Familienabwesenheiten ändern.')
                await hass.async_add_executor_job(add_family_absence,data,payload.get('start'),payload.get('end'),today)
            elif action=='absence_add':
                await hass.async_add_executor_job(add_absence,data,linked_person(hass,data,connection.user),payload.get('start'),payload.get('end'),today)
            elif action=='homeoffice_set':
                await hass.async_add_executor_job(set_homeoffice,data,payload,today,linked_person(hass,data,connection.user),connection.user.is_admin)
            elif action=='time_off_set':
                await hass.async_add_executor_job(set_time_off,data,payload,today,linked_person(hass,data,connection.user),connection.user.is_admin)
            elif action=='task_duration':
                await hass.async_add_executor_job(set_task_duration,data,payload,today)
            elif action=='undo':
                saved=rt.setdefault('undo',{}).get(connection.user.id)
                if saved and not policy.can_change(profile,saved['action'],person): raise ValueError('Not authorized')
                take_back(data,saved,payload.get('token'),dt_util.utcnow())
            elif action=='homeoffice_tasks':
                await hass.async_add_executor_job(set_homeoffice_tasks,data,payload.get('ids'),today)
            elif action=='task_add':
                await hass.async_add_executor_job(add_task,data,payload.get('task'),today)
            elif action=='configure':
                if type(payload.get('revision')) is not int or payload['revision']!=rt['data']['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                previous_reminders={p['id']:p.get('reminder',{}) for p in data['people']}
                old_vacations=preferences(data)['vacations']
                prefs=clean_preferences(payload.get('preferences',preferences(data)))
                data.setdefault('settings',{}).update(prefs)
                prune_secrets(data)
                if 'meal_calendar' in payload:
                    entity=clean_calendar_entity(payload['meal_calendar'])
                    if entity and entity!=data['settings'].get('meal_calendar') and hass.states.get(entity) is None: raise ValueError('Essenskalender nicht verfügbar.')
                    data['settings']['meal_calendar']=entity
                rooms=clean_rooms(payload.get('rooms',data.get('rooms',[])))
                rooms=resolve_room_links(rooms,data.get('rooms',[]),area_catalog(hass))
                data['rooms']=rooms
                unlink_rooms(data,rooms); unlink_inventory_rooms(data,rooms)
                # Avatar decoding and planning work run outside the HA event loop.
                await hass.async_add_executor_job(configure,data,payload.get('people'),assign_rooms(payload.get('tasks'),rooms),today,old_vacations!=prefs['vacations'])
                forget_ratings(data)
                for person in data['people']:
                    cfg=person['reminder']; old=previous_reminders.get(person['id'],{})
                    if cfg['enabled'] and (not old.get('enabled') or old.get('service')!=cfg['service']) and not hass.services.has_service('notify',cfg['service']): raise ValueError('Benachrichtigungsgerät nicht verfügbar.')
            elif action=='reassign':
                if 'advice_revision' in payload:
                    if type(payload['advice_revision']) is not int or payload['advice_revision']!=previous['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                    presence={p['entity']:s.state for p in previous['people'] if p.get('presence_planning') and (s:=hass.states.get(p.get('entity',''))) is not None and connection.user.permissions.check_entity(p['entity'],POLICY_READ)}
                    proposed=next((r for r in task_advice(previous,today,30,presence) if r['id']==payload.get('id')),None)
                    if not proposed or not proposed['suggested'] or proposed['suggested']['id']!=payload.get('person'): raise ValueError('Vorschlag nicht mehr verfügbar.')
                row=next((r for r in data['weeks'][key] if r['id']==payload.get('id')),None); who=payload.get('person'); person=next((p for p in effective_people(data) if p['id']==who),None)
                if not row or row.get('review_pending') or closed(row) or (row.get('assignment_kind')=='device' and not row['minutes'] and who) or (who and (not person or not available_on(person,date.fromisoformat(row['date'])))): raise ValueError('Ungültige Zuweisung.')
                row['person']=who or ''; row['person_name']=person['name'] if person else 'Nicht zugeteilt'; row['manual']=True
                reschedule_slot(data,row,data['weeks'][key])
            elif action=='archive_backlog':
                archive_backlog(data,today,payload.get('month'),payload.get('archived'),payload.get('confirmation'))
            elif action in ('move','swap','skip'):
                edit_occurrence(data,week,today,payload)
            else: raise ValueError('Unbekannte Aktion.')
        except (ValueError,TypeError,AttributeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        except (LookupError,ArithmeticError): connection.send_error(msg['id'],'invalid_input','Ungültige Eingabe.'); return
        if action=='configure' and payload.get('preview') is True:
            # The setup shows who gets the first tasks before anything is saved.
            ahead=sorted((r for rows in data['weeks'].values() for r in rows if not closed(r) and r['date']>=today.isoformat()),key=lambda r:(r['date'],r['name']))
            soon,share=(today+timedelta(days=7)).isoformat(),{}
            for r in ahead:
                if r['date']<soon and r['person']: share.setdefault(r['person'],[r['person_name'],0])[1]+=int(r['minutes'] or 0)
            connection.send_result(msg['id'],{'rows':[{k:r[k] for k in ('name','person_name','date')} for r in ahead[:2]],'share':[{'name':n,'minutes':m} for n,m in share.values()]}); return
        from .challenges import reconcile_missions
        await hass.async_add_executor_job(reconcile_missions,data,today)
        data['revision']+=1
        if action=='reset': platform.preserve_receipts(previous,data)
        platform.record_receipt(data,connection.user.id,rid,payload)
        platform.record_audit(previous,data,action,connection.user.id,payload.get('id'),dt_util.now().astimezone(timezone.utc))
        await rt['store'].async_save(data); rt['data']=data; publish_metrics(hass,rt)
        if (gone:=trip_invoice.ids(previous)-trip_invoice.ids(data)): await hass.async_add_executor_job((await trip_files(hass,rt)).drop,gone)
        if action in ('pet_log','toggle','shopping_add','shopping_add_many','meal_shop','pantry_consume','pantry_discard'): fire_changes(hass,previous,data,'app')
        # The last step of each account, only in memory. A step that cannot be taken back ends the offer.
        rt.setdefault('undo',{}).pop(connection.user.id,None)
        if (back:=take_step(previous,data,action,dt_util.utcnow())): rt['undo'][connection.user.id]=back
        if action=='reset':
            rt['undo'].clear()
            await hass.async_add_executor_job(rt['wall_backgrounds'].clear)
            rt['calendar_privacy']=privacy.tighten(rt['calendar_privacy']); await rt['calendar_privacy_store'].async_save(rt['calendar_privacy'])
        if action in recipe_actions or action=='reset': await hass.async_add_executor_job(rt['media'].collect,data.get('recipes',[]))
        connection.send_result(msg['id'],{'revision':data['revision']} if brief else {**projected(rt,data,today,profile,linked_person(hass,data,connection.user),unlocked=unlocked,user=connection.user),**({'undo':back['token']} if back else {})})
    if action=='configure': hass.async_create_task(rt['calendar_sync'](dt_util.now()))
    if told: hass.async_create_task(tell_swaps(hass,data,told))
    if action=='collection_config': hass.async_create_task(rt['collection_sync'](dt_util.now()))

@websocket_api.websocket_command({'type':'haushalt_planer/recipe_upload',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_recipe_upload(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    p=msg['payload']; action=p.get('action'); user=connection.user.id; upload=rt['upload']
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'recipe_upload')
        if profile is None: return
        if action=='status':
            c=upload.current
            if not c or c['user']!=user or c['session']!=p.get('session'): connection.send_error(msg['id'],'invalid_input','Import-Sitzung nicht verfügbar.'); return
            connection.send_result(msg['id'],upload.progress or {'processed':0,'total':0}); return
        try:
            if action!='cancel' and not preferences(rt['data'])['recipes_enabled']: raise ValueError('Rezeptverwaltung ist deaktiviert.')
            if action=='start':
                await hass.async_add_executor_job(rt['backup'].expire)
                if rt['backup'].current: raise ValueError('Eine Datensicherung läuft bereits. Bitte zuerst abschließen oder verwerfen.')
                result=await hass.async_add_executor_job(upload.start,user,p.get('size'),p.get('images'))
            elif action=='chunk':
                result=await hass.async_add_executor_job(upload.chunk,user,p.get('session'),p.get('offset'),p.get('chunk'))
            elif action in ('finish','cancel'):
                c=await hass.async_add_executor_job(upload.get,user,p.get('session'))
                try:
                    if action=='cancel': result={}
                    else:
                        if c['offset']!=c['size']: raise ValueError('Import unvollständig.')
                        data=deepcopy(rt['data'])
                        try:
                            result=await hass.async_add_executor_job(import_archive,data,c['file'],rt['media'],c['images'],lambda status:setattr(upload,'progress',status))
                        except Exception as err:
                            await hass.async_add_executor_job(rt['media'].collect,rt['data'].get('recipes',[]))
                            raise ValueError('Mela-Archiv konnte nicht verarbeitet werden.') from err
                        data['revision']+=1
                        try:
                            await rt['store'].async_save(data)
                        except Exception:
                            await hass.async_add_executor_job(rt['media'].collect,rt['data'].get('recipes',[]))
                            raise
                        rt['data']=data; publish_metrics(hass,rt)
                        await hass.async_add_executor_job(rt['media'].collect,data.get('recipes',[]))
                finally: await hass.async_add_executor_job(upload.close)
            else: raise ValueError('Unbekannte Aktion.')
        except (ValueError,TypeError,OSError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/recipe_read',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_recipe_read(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    p=msg['payload']; action=p.get('action')
    if action=='run_ha_action':
        try:
            async with rt['lock']:
                profile=await authorize(hass,rt,connection,msg,'recipe_read')
                if profile is None: return
                if profile['role'] in policy.RESTRICTED or not preferences(rt['data'])['recipes_enabled'] or p.get('revision')!=rt['data']['revision']: raise ValueError('Not authorized or recipe changed')
                recipe=recipe_detail(rt['data'].get('recipes',[]),p.get('id'))
                domain,service,params=recipe_ha_action(recipe,p.get('entity_id'),p.get('confirmed'))
                user=await hass.auth.async_get_user(connection.user.id)
                entity=params['entity_id']
                if not user or not user.permissions.check_entity(entity,POLICY_READ) or not user.permissions.check_entity(entity,POLICY_CONTROL) or hass.states.get(entity) is None or not hass.services.has_service(domain,service): raise ValueError('HA action unavailable')
            await hass.services.async_call(domain,service,params,blocking=True,context=Context(user_id=connection.user.id))
            connection.send_result(msg['id'],{'executed':True})
        except (ValueError,TypeError,HomeAssistantError) as err: connection.send_error(msg['id'],'invalid_input',str(err))
        return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'recipe_read')
        if profile is None: return
        if not preferences(rt['data'])['recipes_enabled']:
            connection.send_error(msg['id'],'invalid_input','Recipe module disabled'); return
        items=rt['data'].get('recipes',[])
        if action=='consumption_preview':
            try:
                if not preferences(rt['data'])['pantry_enabled'] or not policy.can_change(profile,'recipe_cook_consume'): raise ValueError('Pantry module unavailable')
                result=await hass.async_add_executor_job(consumption_preview,rt['data'],p.get('id'),p.get('servings'),p.get('base_servings',0),dt_util.now().date())
                connection.send_result(msg['id'],result)
            except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err))
            return
        if action in ('personal_notes','personal_note_save','personal_note_delete'):
            try:
                recipe_detail(items,p.get('id'))
                if profile['role'] in policy.RESTRICTED: raise ValueError('Not authorized')
                journals=rt['journals'] if action=='personal_notes' else deepcopy(rt['journals'])
                result=personal_cooking_notes(journals,connection.user.id,p['id'],p,dt_util.now().date())
                if action!='personal_notes':
                    await rt['journal_store'].async_save(journals);rt['journals']=journals
                connection.send_result(msg['id'],result)
            except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err))
            return
        if action=='detail':
            try: result=recipe_detail(items,p.get('id'))
            except (ValueError,TypeError): connection.send_error(msg['id'],'invalid_input','Recipe not found'); return
            own=linked_person(hass,rt['data'],connection.user); busy=await share_people(hass,rt)
            connection.send_result(msg['id'],{**result,'rate_for':[x['id'] for x in rt['data']['people'] if x['id']==own or x['id'] not in busy]}); return
        if action not in ('list','image','meal_cards'):
            connection.send_error(msg['id'],'invalid_input','Unknown recipe action'); return
        # The published state is copy-on-write. Bound expensive media reads without
        # blocking household mutations; verify the same snapshot and access again.
        if rt.get('recipe_reads',0)>=3:
            connection.send_error(msg['id'],'rate_limit','Too many recipe reads'); return
        rt['recipe_reads']=rt.get('recipe_reads',0)+1
        revision=rt['data']['revision']
    try:
        if action=='list': result=await hass.async_add_executor_job(recipe_page,items,rt['media'],p.get('query',''),p.get('favorites',False),p.get('page',0),p.get('thumbnails',True),p.get('category',''),p.get('filters'),p.get('date'))
        elif action=='meal_cards': result=await hass.async_add_executor_job(recipe_card_previews,items,rt['media'],p.get('ids'))
        else: result=await hass.async_add_executor_job(recipe_image,items,rt['media'],p.get('id'),p.get('ref'))
    except (ValueError,TypeError,OSError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    finally:
        rt['recipe_reads']-=1
    async with rt['lock']:
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not configured'); return
        if await authorize(hass,rt,connection,msg,'recipe_read') is None: return
        if not preferences(rt['data'])['recipes_enabled']:
            connection.send_error(msg['id'],'unauthorized','Recipe module disabled'); return
        if rt['data']['revision']!=revision and rt['data'].get('recipes',[])!=items:
            connection.send_error(msg['id'],'conflict','Recipe library changed; refresh'); return
        connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/recipe_source',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_recipe_source(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    p=msg['payload']
    async with rt['lock']:
        if await authorize(hass,rt,connection,msg,'recipe_source') is None: return
        if not preferences(rt['data'])['recipes_enabled'] or p.get('consent') is not True:
            connection.send_error(msg['id'],'unauthorized','Explicit lookup consent required'); return
        try: url=validate_recipe_url(p.get('url'))
        except (ValueError,TypeError,UnicodeError):
            connection.send_error(msg['id'],'invalid_input','Public HTTPS URL required'); return
        now=monotonic()
        if rt.get('recipe_source_at',-100)+10>now or rt.get('recipe_source_busy'):
            connection.send_error(msg['id'],'rate_limit','Please retry later'); return
        rt['recipe_source_at']=now; rt['recipe_source_busy']=True
    try:
        result=await fetch_recipe_source(url)
    except (ValueError,TypeError,ClientError,OSError,asyncio.TimeoutError):
        connection.send_error(msg['id'],'unavailable','Recipe lookup unavailable; use local HTML or enter manually'); return
    finally:
        rt['recipe_source_busy']=False
    async with rt['lock']:
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not configured'); return
        if await authorize(hass,rt,connection,msg,'recipe_source') is None: return
        if not preferences(rt['data'])['recipes_enabled']:
            connection.send_error(msg['id'],'unauthorized','Module disabled'); return
        connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/recipe_document',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_recipe_document(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    p=msg['payload']
    module='vehicles_enabled' if p.get('fuel_receipt') is True else 'shopping_enabled' if p.get('receipt') is True else 'recipes_enabled'
    async with rt['lock']:
        if await authorize(hass,rt,connection,msg,'recipe_document') is None: return
        if not preferences(rt['data'])[module] or p.get('consent') is not True:
            connection.send_error(msg['id'],'unauthorized','Explicit document processing consent required'); return
        try: raw=document_payload(p.get('kind'),p.get('file'))
        except (ValueError,TypeError) as err:
            connection.send_error(msg['id'],'invalid_input',str(err)); return
        now=monotonic()
        if rt.get('recipe_document_busy') or rt.get('recipe_document_at',-100)+5>now:
            connection.send_error(msg['id'],'rate_limit','Please retry later'); return
        rt['recipe_document_busy']=True; rt['recipe_document_at']=now
    try:
        structured=None
        cfg=preferences(rt['data'])
        entity=cfg['ai_text_entity']
        if cfg['receipt_ai'] and not p.get('fuel_receipt') and p.get('receipt') is True and p.get('ai_consent') is True and p.get('entity')==entity and cfg['ai_enabled'] and entity:
            user=await hass.auth.async_get_user(connection.user.id)
            state=hass.states.get(entity)
            if await authorize(hass,rt,connection,msg,'ai_draft') is None:return
            if (policy.valid_user(user)
                and user.permissions.check_entity(entity,POLICY_READ) and user.permissions.check_entity(entity,POLICY_CONTROL)
                and state and (state.attributes.get('supported_features',0) or 0)&3==3):
                try:
                    structured=await sources.ai_receipt(hass,entity,raw,Context(user_id=user.id))
                    rt.setdefault('source_dates',{})['ai']=dt_util.now().isoformat()
                except Exception as err:
                    # Without the reason nobody can tell why a receipt was not read. Never log its content.
                    _LOGGER.warning('Alltagshub receipt could not be read by %s (%s)',entity,type(err).__name__)
                    structured=None
        result='' if structured else await extract_document(p['kind'],raw,p.get('language'))
    except (ValueError,OSError,asyncio.TimeoutError) as err:
        connection.send_error(msg['id'],'invalid_input',str(err) if isinstance(err,ValueError) else 'Document extraction unavailable or timed out'); return
    finally:
        rt['recipe_document_busy']=False
    async with rt['lock']:
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not configured'); return
        if await authorize(hass,rt,connection,msg,'recipe_document') is None: return
        if not preferences(rt['data'])[module]:
            connection.send_error(msg['id'],'unauthorized','Module disabled'); return
        connection.send_result(msg['id'],{'text':result,**({'receipt':structured} if structured else {})})

@websocket_api.websocket_command({'type':'haushalt_planer/ai_draft',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_ai_draft(hass,connection,msg):
    """AI Task only; no conversation tools, automatic data extraction or writes."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    async with rt['lock']:
        if await authorize(hass,rt,connection,msg,'ai_draft') is None: return
        if not preferences(rt['data'])['ai_enabled']:
            connection.send_error(msg['id'],'unauthorized','AI module disabled'); return
        try: mode,entity,args=ai_assistant.request_data(msg['payload'])
        except (ValueError,TypeError):
            connection.send_error(msg['id'],'invalid_input','Invalid request or consent missing'); return
        module={'recipe_image':'recipes_enabled','recipe':'recipes_enabled','meals':'meals_enabled','meal_recipes':'meals_enabled','shopping':'shopping_enabled','todos':'family_enabled','daily_brief':'ai_enabled','weekly_brief':'ai_enabled','test':'ai_enabled'}[mode]
        if mode=='weekly_brief' and not policy.profile_for(rt['policy'],connection.user).get('others'):
            connection.send_error(msg['id'],'unauthorized','Household-wide access required'); return
        if mode=='test' and not connection.user.is_admin:
            connection.send_error(msg['id'],'unauthorized','Administrator required'); return
        if not preferences(rt['data'])[module] or mode=='meal_recipes' and not preferences(rt['data'])['recipes_enabled']:
            connection.send_error(msg['id'],'unauthorized','Target module disabled'); return
        user=await hass.auth.async_get_user(connection.user.id)
        if not policy.valid_user(user) or not user.permissions.check_entity(entity,POLICY_READ) or not user.permissions.check_entity(entity,POLICY_CONTROL):
            connection.send_error(msg['id'],'unauthorized','AI Task entity access denied'); return
        if mode=='recipe_image' and not connection.user.is_admin:
            connection.send_error(msg['id'],'unauthorized','Administrator required'); return
        service='generate_image' if mode=='recipe_image' else 'generate_data'
        state=hass.states.get(entity)
        if state is None or state.state=='unavailable' or not hass.services.has_service('ai_task',service):
            connection.send_error(msg['id'],'unavailable','Configure an AI Task data generator in Home Assistant'); return
        features=state.attributes.get('supported_features')
        if (mode=='recipe_image' and (not isinstance(features,int) or not features & 4)) or (mode!='recipe_image' and isinstance(features,int) and not features & 1):
            connection.send_error(msg['id'],'unsupported','AI Task does not support data generation'); return
        now=monotonic()
        if rt.get('ai_busy') or rt.get('ai_last',-100)+10>now:
            connection.send_error(msg['id'],'rate_limit','Please retry later'); return
        rt['ai_busy']=True; rt['ai_last']=now
    try:
        async with asyncio.timeout(90 if mode=='recipe_image' else 45):
            response=await hass.services.async_call('ai_task',service,args,blocking=True,return_response=True,context=Context(user_id=connection.user.id))
        result=ai_assistant.parse_result(mode,response)
    except TimeoutError:
        connection.send_error(msg['id'],'timeout','AI Task timed out'); return
    except (ValueError,TypeError):
        connection.send_error(msg['id'],'invalid_response','AI Task returned invalid structured content'); return
    except Exception:
        connection.send_error(msg['id'],'unavailable','AI Task unavailable; try again or use manual entry'); return
    finally:
        rt['ai_busy']=False
    async with rt['lock']:
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not configured'); return
        if await authorize(hass,rt,connection,msg,'ai_draft') is None: return
        user=await hass.auth.async_get_user(connection.user.id)
        if not preferences(rt['data'])['ai_enabled'] or not preferences(rt['data'])[module] or not policy.valid_user(user) or not user.permissions.check_entity(entity,POLICY_READ) or not user.permissions.check_entity(entity,POLICY_CONTROL):
            connection.send_error(msg['id'],'unauthorized','AI access no longer available'); return
        if mode=='recipe_image' and not user.is_admin:
            connection.send_error(msg['id'],'unauthorized','Administrator required'); return
        connection.send_result(msg['id'],{'mode':mode,'draft':result})

@websocket_api.websocket_command({'type':'haushalt_planer/search',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_search(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    p=msg['payload']
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'search')
        if profile is None: return
        try: result=await hass.async_add_executor_job(search_household,rt['data'],p.get('query',''),dt_util.now().date(),p.get('kind','all'))
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/meal_read',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_meal_read(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    p=msg['payload']
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'meal_read')
        if profile is None: return
        try:
            if not preferences(rt['data'])['meals_enabled']: raise ValueError('Essensplanung ist deaktiviert.')
            start=week_start(p.get('week'),dt_util.now().date())
            rows=meal_week(rt['data'],start)
            if p.get('action')=='preview_copy_previous':
                if not policy.can_change(profile,'template_copy_previous'):
                    connection.send_error(msg['id'],'unauthorized','Not allowed'); return
                connection.send_result(msg['id'],week_copy_preview(rt['data'],start,dt_util.now().date())); return
            if p.get('action')=='suggest_week':
                if not preferences(rt['data'])['pantry_enabled'] or not preferences(rt['data'])['recipes_enabled']: raise ValueError('Benötigte Module sind deaktiviert.')
                ids=p.get('food_ids',[])
                if ids and (not connection.user.is_admin or not rt['access'].allowed(connection.user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash')))):
                    connection.send_error(msg['id'],'unauthorized','Administrator required'); return
                reviews=await hass.async_add_executor_job(filtered_recipes,rt['data'],ids)
                result=await hass.async_add_executor_job(suggest_week,rt['data'],start,dt_util.now().date(),p.get('servings'),p.get('slot','dinner'),p.get('excluded_dates',[]),reviews,p.get('allow_shopping',False),p.get('rules'))
                if preferences(rt['data'])['shopping_enabled']:
                    try: result['shopping_preview']=await hass.async_add_executor_job(shopping_preview,rt['data'],start,dt_util.now().date(),result['items'])
                    except ValueError: result['shopping_preview']=None
                result['revision']=rt['data']['revision']
                connection.send_result(msg['id'],result); return
            if p.get('action')=='suggest_recipes':
                if not preferences(rt['data'])['pantry_enabled'] or not preferences(rt['data'])['recipes_enabled']: raise ValueError('Benötigte Module sind deaktiviert.')
                result=await hass.async_add_executor_job(suggest_recipes,rt['data'],p.get('servings'),p.get('limit',8),p.get('date'))
                connection.send_result(msg['id'],{'items':result,'revision':rt['data']['revision']}); return
            if p.get('action')=='preview_shopping':
                if not all(preferences(rt['data'])[key] for key in ('shopping_enabled','pantry_enabled','recipes_enabled')): raise ValueError('Benötigte Module sind deaktiviert.')
                if not policy.can_change(profile,'meal_shop'):
                    connection.send_error(msg['id'],'unauthorized','Not authorized'); return
                result=await hass.async_add_executor_job(shopping_sync_preview,rt['data'],start,p.get('list_id',''))
                connection.send_result(msg['id'],result); return
            if p.get('action')=='preview_edit':
                if not preferences(rt['data'])['pantry_enabled'] or not preferences(rt['data'])['recipes_enabled'] or not preferences(rt['data'])['shopping_enabled']: raise ValueError('Benötigte Module sind deaktiviert.')
                changes=p.get('changes')
                if not isinstance(changes,dict) or changes.get('action') not in ('meal_add','meal_edit','meal_delete'): raise ValueError('Invalid meal preview')
                if not policy.can_change(profile,changes['action']): connection.send_error(msg['id'],'unauthorized','Not authorized'); return
                result=await hass.async_add_executor_job(meal_change_preview,rt['data'],start,dt_util.now().date(),changes)
                connection.send_result(msg['id'],result); return
            if p.get('action') in ('ingredients','today_ingredients'):
                if not preferences(rt['data'])['pantry_enabled'] or not preferences(rt['data'])['recipes_enabled']: raise ValueError('Benötigte Module sind deaktiviert.')
                day=dt_util.now().date() if p.get('action')=='today_ingredients' else None
                result=await hass.async_add_executor_job(ingredient_report,rt['data'],start,day)
                if day is not None:
                    result={'missing':sum(1 for x in result['items'] if x['missing']>0 and not x['unit_conflict']), 'manual':result['manual_count']+len(result['missing_recipes']), 'matched':len(result['items'])}
                result['revision']=rt['data']['revision']
                connection.send_result(msg['id'],result); return
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        connection.send_result(msg['id'],{'week':start.isoformat(),'items':rows,'batch_sources':batch_sources(rt['data'],start)})

@websocket_api.websocket_command({'type':'haushalt_planer/maintenance_history',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_maintenance_history(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'maintenance_history')
        if profile is None: return
        try:
            if not preferences(rt['data'])['maintenance_enabled']: raise ValueError('Hauswartung ist deaktiviert.')
            item=item_by_id(rt['data'],msg['payload'].get('id'))
            connection.send_result(msg['id'],{'items':list(reversed(item['history'])),'total':item['history_count']})
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err))

@websocket_api.websocket_command({'type':'haushalt_planer/care',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_care(hass,connection,msg):
    """Medicines and the display beside someone's bed. Kept apart from the household snapshot."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action'); cleared=[]; over=None; who=''
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'care')
        if profile is None: return
        from .link_service import room_extra,room_media,room_message
        far=rt['link_service']
        now=dt_util.now(); data=rt['data']; names=people_names(data); user=connection.user
        person=linked_person(hass,data,user); child=profile['role']=='child'; breaks=rt.get('school_breaks',())
        medicines=preferences(data)['medicine_enabled']; updated=deepcopy(rt['care'])
        try:
            if action not in care.ACTIONS or child and action not in care.CHILD_ACTIONS: raise ValueError('Ungültige Aktion.')
            if action in ('list','save','delete','take','undo','restock','history') and not medicines: raise ValueError('Medikamente sind ausgeschaltet.')
            if action in ('room_save','room_list','room_delete','alarm_save'):
                if not user.is_admin or not rt['access'].allowed(user,payload.get('token'),bool(data.get('settings',{}).get('password_hash'))): raise ValueError('Einstellungen sind gesperrt.')
            if action=='save': care.save(updated,payload,user.id,person,names,now)
            elif action=='delete':
                row=care.find(updated,payload.get('id'),user.id,person)
                if payload.get('confirmation')!='DELETE_MEDICINE': raise ValueError('Bestätigung fehlt.')
                updated['medicines'].remove(row)
            elif action=='take':
                room=payload.get('room')
                if room is not None:
                    # The display shows this dose to everyone in the room, so everyone there may tick it off.
                    shown=next((x for x in updated['medicines'] if x['id']==payload.get('id') and x['person']==room and x['self_take']),None) if room in updated['rooms'] and not child else None
                    if shown is None or payload.get('status','taken')!='taken': raise ValueError('Medikament nicht gefunden.')
                    row,entry=care.take(updated,shown['id'],{'slot':payload.get('slot')},shown['owner'],room,'',now)
                else: row,entry=care.take(updated,payload.get('id'),payload,user.id,person,names.get(person) or user.name or '',now,child)
                token=row['sent'].get(payload.get('slot') or '',{}).get('token')
                if token: cleared=[(x,token) for x in care_recipients(hass,data,row)]
            elif action=='undo': care.undo(updated,payload.get('id'),payload.get('entry'),user.id,person,now,child)
            elif action=='restock': care.restock(updated,payload.get('id'),payload.get('amount'),user.id,person)
            elif action=='room_save': care.save_room(updated,payload.get('person'),payload.get('room'),names,far.help_far(now))
            elif action=='room_delete': updated['rooms'].pop(payload.get('person'),None); updated['help'].pop(payload.get('person'),None)
            elif action=='alarm_save': care.save_alarm(updated,payload.get('alarm'),names,far.help_far(now))
            elif action in ('room_read','help','help_done','room_reply','room_seen','room_media'):
                who=payload.get('person') or person
                if who not in updated['rooms'] or who not in names or child and who!=person: raise ValueError('Für diese Person ist keine Anzeige eingerichtet.')
                if action=='help_done': over=updated['help'].pop(who,None)
                elif action in ('room_reply','room_seen'): await room_message(far,who,payload,action=='room_reply')
            if updated!=rt['care']:
                await rt['care_store'].async_save(updated); rt['care']=updated; async_dispatcher_send(hass,CARE_SIGNAL)
            if action=='history':
                row=care.find(updated,payload.get('id'),user.id,person); result={'log':[{k:x[k] for k in ('id','slot','at','status','by_name')} for x in reversed(row['log'])]}
            elif action in ('room_save','room_list','room_delete','alarm_save'): result={'rooms':deepcopy(updated['rooms']),'alarm':deepcopy(care.alarm(updated)),'far':sorted(far.help_far(now)),'phones':sorted(care_services(hass,data))}
            elif action=='room_media': result=await room_media(far,who,payload)
            elif action in ('room_read','help','help_done','room_reply','room_seen') or payload.get('room') is not None: result=None
            elif child: result={'medicines':[care.child_view(x,now) for x in updated['medicines'] if x['person']==person and x['self_take'] and x['kind']!='needed']}
            else: result={'medicines':[care.view(x,now,user.id,names) for x in updated['medicines'] if care.may_see(x,user.id,person)],'person':person or '','phones':sorted(care_services(hass,data))}
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    for service,token in cleared: await care_push(hass,service,'','clear_notification',{'tag':'alltagshub-medicine-'+token})
    if action=='help':
        try: await far.call_help(who)
        except ValueError as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    if over: await far.help_told(who,over['token'],over=True)
    if result is None:
        try: result=care.room_view(rt['care'],payload.get('room') or payload.get('person') or person,dt_util.now(),breaks)
        except ValueError as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        if not medicines: result['medicines']=[]
        await room_extra(far,result['person'],result)
        result['name']=names.get(result['person'],'')
    connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/cycle',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_cycle(hass,connection,msg):
    """The cycle diary of the signed-in account, and what others released for it."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action')
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'cycle')
        if profile is None: return
        now=dt_util.now(); today=now.date(); data=rt['data']; names=people_names(data); user=connection.user; person=linked_person(hass,data,user) or ''
        updated=deepcopy(rt['cycle']); lock=rt['cycle_lock']; key=''
        try:
            if not preferences(data)['cycle_enabled']: raise ValueError('Der Zykluskalender ist ausgeschaltet.')
            if action not in cycle.ACTIONS: raise ValueError('Ungültige Aktion.')
            diary=updated['diaries'].get(user.id); people=await share_people(hass,rt)
            if action=='start': diary=cycle.start(updated,payload,user.id,person,names.get(person) or user.name or '',today)
            elif diary is not None:
                cycle.settle(diary,now)
                if person and diary['person']!=person: diary['person']=person
                if action=='unlock' and diary['pin']:
                    if not lock.permit_attempt(user): raise ValueError('Zu viele Versuche. Bitte in fünf Minuten erneut versuchen.')
                    if not await hass.async_add_executor_job(cycle.pin_ok,diary,payload.get('pin')): raise ValueError('Die PIN stimmt nicht.')
                    lock.attempts.pop(user.id,None); key=lock.issue(user)
                elif action=='lock': lock.close(user)
                elif action=='pin_forgot' and diary['pin'] and not diary['pin_reset']: diary['pin_reset']=(now+cycle.PIN_RESET).isoformat(timespec='seconds')
                opened=not diary['pin'] or bool(key) or lock.open(user,payload.get('key'))
                if action not in cycle.OPEN_ACTIONS:
                    if not opened: raise ValueError('locked')
                    if action=='delete':
                        if payload.get('confirmation')!='DELETE_DIARY': raise ValueError('Bestätigung fehlt.')
                        del updated['diaries'][user.id]; lock.close(user); diary=None
                    elif action=='pin':
                        diary['pin']=await hass.async_add_executor_job(cycle.pin_hash,payload.get('pin')); diary['pin_reset']=''; lock.close(user)
                        if diary['pin']: key=lock.issue(user)
                    else: cycle.change(diary,action,payload,people,person,today)
            elif action not in ('read','lock'): raise ValueError('Es gibt noch kein Tagebuch.')
            if updated!=rt['cycle']: await rt['cycle_store'].async_save(updated); rt['cycle']=updated
            result={'person':person,'people':[x for x in people if x!=person],'phones':sorted(care_services(hass,data)),'today':today.isoformat(),'shared':cycle.shared_with(updated,person,user.id,today,names)}
            if diary is None: result['diary']=None
            elif not (not diary['pin'] or key or lock.open(user,payload.get('key'))): result.update(locked=True,reset_at=diary['pin_reset'])
            else: result['diary']=cycle.view(diary,today)
            if key: result['key']=key
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/todos',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_todos(hass,connection,msg):
    """Personal to-do lists of the signed-in account and lists shared with it."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action')
    async with rt['lock']:
        if await authorize(hass,rt,connection,msg,'todos') is None: return
        data=rt['data']; names=people_names(data); user=connection.user; person=linked_person(hass,data,user) or ''; updated=deepcopy(rt['todos'])
        try:
            if not preferences(data)['todos_enabled']: raise ValueError('To-do-Listen sind ausgeschaltet.')
            if action not in todos.ACTIONS: raise ValueError('Ungültige Aktion.')
            people=await share_people(hass,rt)
            if action!='read':
                row=todos.change(updated,action,payload,user.id,person,names.get(person) or user.name or '',people,dt_util.now())
                if updated!=rt['todos']: await rt['todos_store'].async_save(updated); rt['todos']=updated
            result={'lists':todos.view(updated,user.id,person,names),'person':person,'people':[x for x in people if x!=person],'phones':sorted(care_services(hass,data))}
            if action=='list_save': result['id']=row['id']
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/vet',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_vet(hass,connection,msg):
    """The vet nearby that is open now. Reads only; the settings of the household are for administrators."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    p=msg['payload']; action=p.get('action'); user=connection.user
    async def allowed():
        profile=await authorize(hass,rt,connection,msg,'vet')
        if profile is None: return False
        if profile['role'] in policy.RESTRICTED or not preferences(rt['data'])['pets_enabled']:
            connection.send_error(msg['id'],'unauthorized','Not authorized'); return False
        return True
    if not await allowed(): return
    cfg=rt['vet_search']
    from homeassistant.helpers.aiohttp_client import async_get_clientsession
    try:
        if action=='status': result=vet_search.public(cfg)
        elif action=='configure':
            if not user.is_admin or not rt['access'].allowed(user,p.get('unlock'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise PermissionError()
            async with rt['lock']:
                next_cfg=vet_search.configure(rt['vet_search'],p); await rt['vet_store'].async_save(next_cfg); rt['vet_search']=next_cfg
            result=vet_search.public(next_cfg)
        elif action=='mine':
            # Only the position of the person who asks, and only when that person belongs to this very account.
            mine=linked_person(hass,rt['data'],user); entity=next((x.get('entity') for x in rt['data']['people'] if mine and x['id']==mine),'')
            result={'spot':vet_search.position(hass.states.get,entity,user.id,dt_util.utcnow()) if entity and user.permissions.check_entity(entity,'read') else None}
        elif action=='place':
            # The words go to the address search only. The search for a practice gets nothing but the point.
            if cfg['provider']=='off': raise ValueError(vet_search.OFF)
            result={'places':await places.find(async_get_clientsession(hass),p.get('words'),p.get('lang'),hass.config.country)}
        elif action=='search':
            if p.get('consent')!=cfg['provider']: raise ValueError('Bestätigung fehlt.')
            if user.id in rt['vet_asking']: raise ValueError(vet_search.BUSY)
            rt['vet_asking'].add(user.id)
            try: result=await vet_search.search(async_get_clientsession(hass),cfg,p.get('geo'),p.get('km'),dt_util.utcnow(),(hass.config.country,(hass.config.latitude,hass.config.longitude),hass.config.time_zone),dt_util.async_get_time_zone)
            finally: rt['vet_asking'].discard(user.id)
        else: raise ValueError('Ungültige Aktion.')
        if action in ('mine','place','search'):
            # The rights may have been taken away while the service was thinking.
            if not await allowed(): return
            if action=='search' and rt['vet_search']['provider']!=cfg['provider']: raise ValueError(vet_search.OFF)
    except PermissionError: connection.send_error(msg['id'],'unauthorized','Not authorized'); return
    except (ValueError,TypeError,KeyError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/spritmonitor',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_spritmonitor(hass,connection,msg):
    """Optional Spritmonitor link for the fuel log. Administrators only; the token stays in a private HA store."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    payload=msg['payload']; action=payload.get('action')
    profile=await authorize(hass,rt,connection,msg,'spritmonitor')
    if profile is None: return
    if not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Administrator erforderlich.'); return
    if not preferences(rt['data'])['vehicles_enabled']: connection.send_error(msg['id'],'invalid_input','Fahrzeuge sind deaktiviert.'); return
    from homeassistant.helpers.aiohttp_client import async_get_clientsession
    session=async_get_clientsession(hass); cfg=rt['spritmonitor']
    async def save(next_cfg):
        rt['spritmonitor']=next_cfg; await rt['spritmonitor_store'].async_save(next_cfg)
    try:
        if action=='status': connection.send_result(msg['id'],sm.public_status(cfg)); return
        if action=='configure':
            protected=bool(rt['data'].get('settings',{}).get('password_hash'))
            if not rt['access'].allowed(connection.user,payload.get('token_unlock'),protected): raise ValueError('Einstellungen sind gesperrt.')
            next_cfg=sm.clean_config(payload,connection.user.id)
            await sm.remote_vehicles(session,next_cfg)
            await save(next_cfg); connection.send_result(msg['id'],sm.public_status(next_cfg)); return
        if action=='disable':
            await save({}); connection.send_result(msg['id'],sm.public_status({})); return
        if not cfg.get('token'): raise ValueError('Spritmonitor ist nicht verbunden.')
        if action=='vehicles':
            connection.send_result(msg['id'],{'vehicles':await sm.remote_vehicles(session,cfg)}); return
        vehicle_id=payload.get('vehicle')
        local=next((v for v in rt['data'].get('vehicles',[]) if v['id']==vehicle_id),None)
        if local is None: raise ValueError('Fahrzeug nicht gefunden.')
        if action in ('link','unlink'):
            link={}
            if action=='link':
                remote=payload.get('remote_vehicle'); tank=payload.get('tank')
                if type(remote) is not int or type(tank) is not int: raise ValueError('Bitte Fahrzeug und Tank wählen.')
                sample=await sm.remote_fuelings(session,cfg,remote,tank,limit=50)
                link={'vehicle':remote,'tank':tank,**link_defaults(local['fuel'],sample)}
            def mutate(data,today):
                item=next(v for v in data['vehicles'] if v['id']==vehicle_id)
                from .vehicles import clean_link
                item['spritmonitor']=clean_link(link); item['version']+=1
                return item['spritmonitor']
            await rt['apply'](mutate,'app'); connection.send_result(msg['id'],sm.public_status(cfg)); return
        if action=='sync':
            if rt['spritmonitor_lock'].locked(): raise ValueError('Abgleich läuft bereits.')
            async with rt['spritmonitor_lock']:
                link=local.get('spritmonitor') or {}
                if not link: raise ValueError('Fahrzeug ist nicht mit Spritmonitor verknüpft.')
                rows=await sm.remote_fuelings(session,cfg,link['vehicle'],link['tank'])
                imported=await rt['apply'](lambda data,today:import_remote(data,vehicle_id,rows,today),'import',in_executor=True)
                sent=0;failed=0
                for entry in pending_push(rt['data'],vehicle_id)[:50]:
                    before=[f['odometer'] for f in rt['data'].get('fuelings',[]) if f['vehicle']==vehicle_id and f['odometer']<entry['odometer']]
                    try: remote_id=await sm.add_fueling(session,cfg,link['vehicle'],link['tank'],push_params(entry,link,max(before) if before else None))
                    except sm.SpritmonitorError: failed+=1; continue
                    def mark(data,today,entry_id=entry['id'],rid=remote_id):
                        row=next((f for f in data.get('fuelings',[]) if f['id']==entry_id),None)
                        if row is not None: row['remote_id']=rid
                    await rt['apply'](mark,'app'); sent+=1
                report={'imported':imported,'sent':sent,'failed':failed}
                await save({**cfg,'last_run':dt_util.now().isoformat(),'report':report})
            connection.send_result(msg['id'],report); return
        raise ValueError('Unbekannte Aktion.')
    except sm.SpritmonitorError as err: connection.send_error(msg['id'],'spritmonitor',str(err))
    except (ValueError,TypeError,KeyError) as err: connection.send_error(msg['id'],'invalid_input',str(err))
    except (ClientError,OSError,asyncio.TimeoutError): connection.send_error(msg['id'],'spritmonitor','Spritmonitor ist nicht erreichbar.')

@websocket_api.websocket_command({'type':'haushalt_planer/backup',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_backup(hass,connection,msg):
    rt=hass.data.get(DOMAIN); p=msg['payload']; action=p.get('action')
    if not rt or not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Nur Administratoren dürfen Sicherungen verwalten.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'backup')
        if profile is None: return
        current=rt['data']; b=rt['backup']; media=rt['media']; user=connection.user.id
        if not rt['access'].allowed(connection.user,p.get('token'),bool(current.get('settings',{}).get('password_hash'))):
            connection.send_error(msg['id'],'unauthorized','Einstellungen sind gesperrt.'); return
        try:
            if action in ('settings_history','settings_capture','settings_retention','settings_download','settings_preview','settings_restore','settings_file_preview','settings_file_restore'):
                if rt['recovery_error']: raise ValueError('Settings history is invalid; existing data preserved')
                history=rt['recovery_history']
                if action=='settings_history': result=settings_recovery.listing(history)
                elif action=='settings_capture':
                    if p.get('confirmation')!='BACKUP': raise ValueError('Confirmation required')
                    history,_=settings_recovery.capture(history,current.get('settings',{}),dt_util.now(),True)
                    await rt['recovery_store'].async_save(history);rt['recovery_history']=history
                    result=settings_recovery.listing(history)
                elif action=='settings_retention':
                    if p.get('confirmation')!='RETENTION': raise ValueError('Confirmation required')
                    keep=settings_recovery.retention(p.get('retention'))
                    history={'retention':keep,'snapshots':history['snapshots'][-keep:]}
                    await rt['recovery_store'].async_save(history);rt['recovery_history']=history
                    result=settings_recovery.listing(history)
                else:
                    record=settings_recovery.validate(p.get('document')) if action in ('settings_file_preview','settings_file_restore') else settings_recovery.find(history,p.get('id'))
                    if action=='settings_download': result={'snapshot':record}
                    elif action in ('settings_preview','settings_file_preview'):
                        previews=rt.setdefault('recovery_previews',{})
                        now=monotonic()
                        for key in list(previews):
                            if previews[key][0]<=now: del previews[key]
                        if len(previews)>=10: raise ValueError('Too many previews')
                        ticket=uuid4().hex
                        previews[ticket]=(now+300,user,current['revision'],record['id'],record['checksum'])
                        result={'ticket':ticket,'revision':current['revision'],'changes':settings_recovery.preview(current.get('settings',{}),record)}
                    else:
                        ticket=p.get('ticket')
                        if not isinstance(ticket,str): raise ValueError('Invalid ticket')
                        pending=rt.get('recovery_previews',{}).get(ticket)
                        if not pending or pending[0]<=monotonic() or pending[1:]!=(user,current['revision'],record['id'],record['checksum']) or p.get('confirmation')!='RESTORE': raise ValueError('Review current preview and confirm restore')
                        # Save a recovery point before changing settings; leave all other household sections intact.
                        history,_=settings_recovery.capture(history,current.get('settings',{}),dt_util.now(),True)
                        await rt['recovery_store'].async_save(history);rt['recovery_history']=history
                        candidate=deepcopy(current);candidate['settings']=settings_recovery.restored(current.get('settings',{}),record)
                        ensure_after(candidate,dt_util.now().date(),settle_progress=False);candidate['revision']+=1
                        await rt['store'].async_save(candidate);rt['data']=candidate
                        del rt['recovery_previews'][ticket];publish_metrics(hass,rt)
                        result={'restored':True,'revision':candidate['revision']}
            elif action in ('export','import'):
                await hass.async_add_executor_job(rt['upload'].expire)
                if rt['upload'].current: raise ValueError('Ein Rezeptimport läuft bereits.')
                c=await hass.async_add_executor_job(b.start,user,action,p.get('size',0))
                try:
                    if action=='export': c['size']=await hass.async_add_executor_job(create_archive,current,p.get('scope'),media,c['file'])
                    b.touch(c)
                    result={'session':c['session'],'size':c['size']}
                except Exception:
                    await hass.async_add_executor_job(b.close); raise
            else:
                c=await hass.async_add_executor_job(b.get,user,p.get('session'))
                if action=='chunk': result=await hass.async_add_executor_job(b.chunk,c,p.get('offset'),p.get('chunk'))
                elif action=='close': await hass.async_add_executor_job(b.close); result={}
                elif action=='preview' and c['mode']=='import' and c['offset']==c['size']:
                    candidate,scope,counts=await hass.async_add_executor_job(read_archive,c['file'],current,dt_util.now().date())
                    quiet=await hass.async_add_executor_job(backup_rests,c['file'],candidate); c.update(candidate=candidate,revision=current['revision'],scope=scope,rests=quiet)
                    b.touch(c)
                    result={'scope':scope,'counts':counts,'revision':current['revision']}
                elif action=='restore' and c['mode']=='import' and 'candidate' in c:
                    if p.get('confirmation')!='RESTORE' or c['revision']!=current['revision']: raise ValueError('Daten wurden geändert oder Bestätigung fehlt. Bitte erneut prüfen.')
                    await hass.async_add_executor_job(rt['upload'].expire)
                    if rt['upload'].current: raise ValueError('Ein Rezeptimport läuft bereits.')
                    candidate=c['candidate']
                    platform.preserve_receipts(current,candidate)
                    candidate.pop('_audit',None)
                    if c['scope']!='all':
                        for key in ('reminder_sent','calendar_cache'):
                            if key in current: candidate[key]=deepcopy(current[key])
                    await commit_archive_restore(candidate,current,c['file'],media,rt['store'].async_save,hass.async_add_executor_job)
                    rt['data']=candidate
                    # A post-commit notification or cleanup error must not invite a second restore.
                    warnings=[]
                    try: publish_metrics(hass,rt)
                    except Exception:
                        warnings.append('metrics_refresh')
                        _LOGGER.warning('Alltagshub restored data; metrics refresh failed')
                    if not await finish_archive_restore(candidate,media,hass.async_add_executor_job):
                        warnings.append('media_cleanup')
                        _LOGGER.warning('Alltagshub restored data; media cleanup failed')
                    try: await hass.async_add_executor_job(b.close)
                    except Exception:
                        warnings.append('session_cleanup')
                        _LOGGER.warning('Alltagshub restored data; backup session cleanup failed')
                    result={'restored':True,'warnings':warnings,'rests':c['rests']}
                else: raise ValueError('Ungültige Sicherungsaktion.')
        except Exception as err:
            _LOGGER.warning('Alltagshub backup operation failed: %s',type(err).__name__)
            connection.send_error(msg['id'],'invalid_input','Sicherung konnte nicht verarbeitet werden. Datei, Speicher, Freigabe und Datenstand prüfen.'); return
        connection.send_result(msg['id'],result)

async def async_work(hass,connection,msg,rt):
    """Dashboard workbench. Recheck permissions after HA provider I/O."""
    p=msg['payload']; user=connection.user; op=p.get('op')
    entity=p.get('entity','')
    external=op in ('remote','import','sync','push','pull','unlink')
    async def allowed():
        if hass.data.get(DOMAIN) is not rt: raise PermissionError()
        profile=await authorize(hass,rt,connection,msg,'dashboard')
        if profile is None: return None
        if external and op!='unlink':
            active=await hass.auth.async_get_user(user.id)
            if (not isinstance(entity,str) or not entity.startswith('todo.') or entity.startswith('todo.alltagshub_')
                or hass.states.get(entity) is None or not active.permissions.check_entity(entity,POLICY_READ)):
                raise PermissionError()
        return profile
    try:
        if external and op!='unlink':
            async with rt['lock']:
                if not await allowed(): return
            async with asyncio.timeout(15):
                response=await hass.services.async_call('todo','get_items',{'entity_id':entity,'status':['needs_action','completed']},
                    blocking=True,return_response=True,context=Context(user_id=user.id))
            remote=work_planning.remote_rows(response,entity)
        async with rt['lock']:
            profile=await allowed()
            if not profile: return
            original=rt['data']; now=dt_util.now(); person=linked_person(hass,original,user)
            unlocked=rt['access'].allowed(user,p.get('token'),bool(original.get('settings',{}).get('password_hash')))
            if op=='view':
                result=await hass.async_add_executor_job(work_planning.overview,original,now,user.id,person,user.is_admin,profile)
                if not await allowed(): return
                connection.send_result(msg['id'],result); return
            if op=='file':
                if p['id'] not in work_planning.occurrences(original): raise PermissionError()
                result=next(x for x in original['work_files'][p['id']] if x['id']==p['file_id'])
                connection.send_result(msg['id'],result); return
            if op=='remote':
                from homeassistant.components.todo import TodoListEntityFeature
                features=hass.states.get(entity).attributes.get('supported_features',0)
                active=await hass.auth.async_get_user(user.id)
                writable=bool(features & TodoListEntityFeature.UPDATE_TODO_ITEM and active.permissions.check_entity(entity,POLICY_CONTROL))
                connection.send_result(msg['id'],{'items':list(remote.values()),'writable':writable}); return
            data=deepcopy(original)
            outbound=None
            if external:
                item={'uid':p['uid']} if op=='unlink' else remote[p['uid']]
                outbound=work_planning.reconcile(data,p,item,now,user.id,person,profile)
                if outbound:
                    from homeassistant.components.todo import TodoListEntityFeature
                    active=await hass.auth.async_get_user(user.id)
                    if (not active.permissions.check_entity(entity,POLICY_CONTROL)
                        or not hass.states.get(entity).attributes.get('supported_features',0)&TodoListEntityFeature.UPDATE_TODO_ITEM):
                        raise PermissionError()
            else:
                await hass.async_add_executor_job(work_planning.apply,data,p,now,user.id,person,profile,unlocked)
        if outbound:
            async with asyncio.timeout(15):
                await hass.services.async_call('todo','update_item',outbound,blocking=True,context=Context(user_id=user.id))
        async with rt['lock']:
            current=await allowed()
            if not current:return
            if current!=profile or person!=linked_person(hass,original,user):raise PermissionError()
            if rt['data'] is not original: raise ValueError('Refresh and compare')
            data['revision']+=1
            await rt['store'].async_save(data)
            rt['data']=data
            publish_metrics(hass,rt)
            fire_changes(hass,original,data,'app')
            connection.send_result(msg['id'],{'saved':True})
    except PermissionError:
        connection.send_error(msg['id'],'unauthorized','Not authorized')
    except (HomeAssistantError,TimeoutError,KeyError,ValueError,TypeError,AttributeError,StopIteration,RuntimeError,OverflowError,OSError):
        connection.send_error(msg['id'],'invalid_input','Refresh and check the selection or external list')


@websocket_api.websocket_command({'type':'haushalt_planer/dashboard',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_dashboard(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    p=msg['payload']; user=connection.user.id
    if p.get('action')=='household_tools':
        async with rt['lock']:
            profile=await authorize(hass,rt,connection,msg,'dashboard')
            if not profile: return
            try:
                if profile['role'] in policy.RESTRICTED: raise PermissionError()
                original=rt['data']
                read=p.get('op') in ('view','file','recipe','shortlist','stats')
                data=original if read else deepcopy(original)
                # Who entered it is known here, the browser does not get to say.
                if isinstance(p.get('kitty'),dict): p={**p,'kitty':{**p['kitty'],'actor':linked_person(hass,data,connection.user) or ''}}
                result=await hass.async_add_executor_job(household_tools.shared,data,p,dt_util.now().date(),user,
                    connection.user.name or '',{**preferences(data),'currency':household_currency(preferences(data)['currency'],hass.config.currency)})
                if not await authorize(hass,rt,connection,msg,'dashboard'): return
                if hass.data.get(DOMAIN) is not rt or rt['data'] is not original: raise PermissionError()
                if not read:
                    data['revision']+=1
                    await rt['store'].async_save(data)
                    rt['data']=data
                    publish_metrics(hass,rt)
                    fire_changes(hass,original,data,'app')
                connection.send_result(msg['id'],result)
            except PermissionError:
                connection.send_error(msg['id'],'unauthorized','Not authorized')
            except (ValueError,TypeError,KeyError,AttributeError,ArithmeticError,IndexError):
                connection.send_error(msg['id'],'invalid_input','Refresh and check input')
        return
    if p.get('action')=='work':
        await async_work(hass,connection,msg,rt);return
    async with rt['lock'],rt['dashboard_lock']:
        profile=await authorize(hass,rt,connection,msg,'dashboard')
        if profile is None: return
        try:
            people=rt['data']['people']
            if p.get('action')=='get': result=user_layout(rt['layouts'],user,people)
            elif p.get('action')=='cards':
                person=linked_person(hass,rt['data'],connection.user)
                calendars=user_layout(rt['layouts'],user,people).get('calendars',{}).get('ids',[])
                result=await hass.async_add_executor_job(card_data,rt['data'],dt_util.now().date(),person,p.get('views'),calendars,connection.user.id)
                if await authorize(hass,rt,connection,msg,'dashboard') is None: return
            elif p.get('action')=='layout_history':
                history=rt['layout_recovery_history']
                if history is None: raise ValueError('Personal history unavailable')
                result={'snapshots':[{'id':x['id'],'created':x['created']} for x in reversed(history.get(user,[]))]}
            elif p.get('action')=='layout_snapshot':
                if rt['layout_recovery_history'] is None: raise ValueError('Personal history unavailable')
                result=settings_recovery.find_layout(rt['layout_recovery_history'],user,p.get('id'))
            elif p.get('action')=='layout_export':
                result=settings_recovery.layout_document(user_layout(rt['layouts'],user,people),user,people)
            elif p.get('action')=='layout_preview':
                proposed=settings_recovery.validate_layout(p.get('document'),user,people)
                before=user_layout(rt['layouts'],user,people)
                result={'changes':[k for k in sorted(set(before)|set(proposed)) if before.get(k)!=proposed.get(k)],'before_hash':settings_recovery.digest(before),'document_hash':p['document']['checksum']}
            elif p.get('action')=='layout_restore':
                before=user_layout(rt['layouts'],user,people)
                proposed=settings_recovery.validate_layout(p.get('document'),user,people)
                if p.get('confirmation')!='RESTORE' or p.get('before_hash')!=settings_recovery.digest(before) or p.get('document_hash')!=p['document']['checksum']: raise ValueError('Review current layout preview and confirm restore')
                if rt['layout_recovery_history'] is None: raise ValueError('Personal history unavailable')
                history,_=settings_recovery.capture_layout(rt['layout_recovery_history'],user,before,people,dt_util.now(),True)
                await rt['layout_recovery_store'].async_save(history);rt['layout_recovery_history']=history
                layouts={**rt['layouts'],user:proposed}
                if len(layouts)>1000: raise ValueError('Too many layouts')
                await rt['dashboard_store'].async_save(layouts);rt['layouts']=layouts;result=proposed
            elif p.get('action')=='save':
                result=clean_layout(p.get('layout'),people)
                previous=rt['layouts'].get(user)
                if 'calendars' not in result and isinstance(previous,dict) and isinstance(previous.get('calendars'),dict): result['calendars']=previous['calendars']
                # Older clients do not know page layouts; keep them unless a save sends them.
                for kept in ('pages','custom_pages'):
                    if kept not in result and isinstance(previous,dict) and kept in previous: result[kept]=previous[kept]
                layouts={**rt['layouts'],user:result}
                if len(layouts)>1000: raise ValueError('Zu viele persönliche Dashboards.')
                await rt['dashboard_store'].async_save(layouts); rt['layouts']=layouts
            else: raise ValueError('Ungültige Dashboard-Aktion.')
        except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/room_catalog',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_room_catalog(hass,connection,msg):
    rt=hass.data.get(DOMAIN); p=msg['payload']; user=connection.user
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'room_catalog')
        if profile is None: return
        action=p.get('action')
        if action=='catalog':
            if not user.is_admin or not rt['access'].allowed(user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))):
                connection.send_error(msg['id'],'unauthorized','Einstellungen sind gesperrt.'); return
            areas=area_catalog(hass)
            result={'areas':sorted(areas.values(),key=lambda x:(x['ha_floor_name'].casefold(),x['name'].casefold())),'entities':area_entities(hass,user,set(areas))}
        elif action=='entities':
            ids={r['ha_area_id'] for r in rt['data'].get('rooms',[]) if r.get('ha_area_id')}
            result={'entities':area_entities(hass,user,ids)}
        else: connection.send_error(msg['id'],'invalid_input','Ungültige Raumaktion.'); return
        connection.send_result(msg['id'],result)

def set_reward_network(data,p,admin):
    if p.get('network') and not admin: raise PermissionError()
    if admin: reward_devices.set_network(data,p)

def check_reward_device(hass,p):
    entity=reward_devices.clean_reward_device(p.get('device')).get('entity')
    if entity and hass.states.get(entity) is None: raise ValueError('Reward device unavailable')

async def stop_reward(hass,data,p,person):
    row=next((x for x in reward_devices.open_sessions(data) if x['id']==p.get('id') and x['person']==person),None)
    if row is None or type(p.get('revision')) is not int or p['revision']!=data['revision']: raise ValueError('Reward is not running')
    try: await switch_reward(hass,row['entity'],False)
    except Exception as err: raise ValueError('Reward device unavailable') from err
    reward_devices.stop(data,row['id'])

async def trip_files(hass,rt):
    """The folder with the invoices of the trips, made when somebody needs it."""
    if rt.get('trip_files') is None: rt['trip_files']=await hass.async_add_executor_job(message_media.Files,hass.config.path('alltagshub_media','trips'))
    return rt['trip_files']

async def read_invoice(p,today,currency):
    """What the form can take over. Nothing is stored and nothing leaves Home Assistant."""
    if isinstance(p.get('text'),str): text=p['text']
    else:
        try: text=await extract_document('pdf',document_payload('pdf',p.get('file')),'de')
        except (ValueError,OSError,asyncio.TimeoutError): return {'rows':[],'due':'','iban':'','ref':'','currency':''}
    return await asyncio.to_thread(trip_invoice.read,text,today,currency)

@websocket_api.websocket_command({'type':'haushalt_planer/home',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_home(hass,connection,msg):
    """Tomorrow at a glance, the look back on the year and the celebration test."""
    rt=hass.data.get(DOMAIN); p=msg['payload']; action=p.get('action')
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not ready'); return
    lookup=False; ride=None; bill=''
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'home')
        if profile is None: return
        data=rt['data']; today=dt_util.now().date()
        try:
            if action=='place_find':
                if not policy.can_change(profile,'trip_save') or not preferences(data)['trips_enabled']: raise PermissionError()
                lookup=True
            elif action in ('trip_file','trip_invoice','trip_transfer'):
                if profile['role'] in policy.RESTRICTED or not policy.can_change(profile,'trip_save') or not preferences(data)['trips_enabled']: raise PermissionError()
                if action=='trip_invoice': bill=preferences(data)['currency'] or hass.config.currency or 'EUR'
                elif action=='trip_transfer':
                    pay=next((y for x in data['trips']['rows'] if x['id']==p.get('id') for y in x.get('pays',[]) if y['id']==p.get('pay')),None)
                    if pay is None: raise ValueError('Eintrag nicht gefunden.')
                    result={'qr':await hass.async_add_executor_job(trip_invoice.transfer_code,pay,preferences(data)['currency'] or hass.config.currency or 'EUR')}
                else:
                    meta=trip_invoice.find(data,p.get('id'),p.get('pay'),p.get('file'))
                    result=trip_invoice.answer(meta,await hass.async_add_executor_job((await trip_files(hass,rt)).read,meta['id']))
            elif action=='trip_entry':
                # Children and displays never get here. Of the adults only those who come along, and administrators.
                if profile['role'] in policy.RESTRICTED or not policy.can_change(profile,'trip_entry_save') or not preferences(data)['trips_enabled']: raise PermissionError()
                result={'code':trips.trip_entry.read(data,p.get('id'),p.get('place'),linked_person(hass,data,connection.user) or '',connection.user.is_admin,today)}
            elif action=='trip_drive':
                if not policy.can_change(profile,'trip_save') or not preferences(data)['trips_enabled']: raise PermissionError()
                ride=next((x for x in (data.get('trips') or trips.empty())['rows'] if x['id']==p.get('id')),None)
                if ride is None or not ride.get('drive') or not isinstance(p.get('way'),str) or p['way'] not in {y['id'] for y in trips.trip_route.legs(ride)} or ride['transport'] not in ('','car') or ride['end']<today.isoformat(): raise ValueError('Reise nicht gefunden.')
                ride={**ride,'stops':[dict(y) for y in ride.get('stops',[])]}
            elif action=='tomorrow':
                reviews=None
                if all(preferences(data)[k] for k in ('meals_enabled','recipes_enabled','pantry_enabled')): reviews=await hass.async_add_executor_job(filtered_recipes,data,[x['id'] for x in data['people'] if x.get('food')])
                result=await hass.async_add_executor_job(lambda:tomorrow_view(data,today,quick=p.get('quick',False),skip=p.get('skip'),reviews=reviews))
                if not profile['others']:
                    mine=linked_person(hass,data,connection.user)
                    result['tasks']=[r for r in result['tasks'] if not r['person'] or r['person']==mine]; result.pop('away_tasks',None)
            elif action=='store_pictures':
                if not preferences(data)['shopping_enabled']: raise PermissionError()
                result={'items':store_pictures.read(data,p.get('names'))}
            elif action=='item_pictures':
                if not preferences(data)['shopping_enabled']: raise PermissionError()
                result={'items':item_pictures.read(data,p.get('names'))}
            elif action=='year_review':
                child=profile['role'] in policy.RESTRICTED
                mine=linked_person(hass,data,connection.user)
                result=await hass.async_add_executor_job(lambda:year_review(data,today,mine or '',household=not child and bool(profile['others']),shared=not child,year=p.get('year'),now=dt_util.now()))
            elif action=='tomorrow_plan':
                if type(p.get('revision')) is not int or p['revision']!=data['revision']: raise ValueError('Plan wurde geändert. Bitte neu laden.')
                if p.get('recipe_id') and not policy.can_change(profile,'meal_add') or p.get('shop') is True and not policy.can_change(profile,'shopping_add'): raise PermissionError()
                updated=deepcopy(data)
                result=await hass.async_add_executor_job(apply_tomorrow,updated,p,today)
                if result['planned']:
                    from .progress_evidence import record_meal_plans
                    record_meal_plans(updated,today,[p['date']])
                updated['revision']+=1; await rt['store'].async_save(updated); rt['data']=updated; publish_metrics(hass,rt)
                fire_changes(hass,data,updated,'app')
            elif action=='kitty_period':
                if profile['role'] in policy.RESTRICTED or not preferences(data)['kitty_enabled']: raise PermissionError()
                result=await hass.async_add_executor_job(kitty.period,data,p.get('from'),p.get('to'),connection.user.id,linked_person(hass,data,connection.user) or '',connection.user.is_admin)
            elif action=='board_secret':
                if profile['role'] in policy.RESTRICTED or not preferences(data)['board_enabled']: raise PermissionError()
                result=living.board_secret(data,p.get('id'))
                if result['ssid']: result.update(await hass.async_add_executor_job(action_response,'wifi_local',result))
            elif action=='celebrate_test':
                if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(data.get('settings',{}).get('password_hash'))): raise PermissionError()
                result={'started':celebrate(hass,rt,'day',force=True)}
            elif action in ('points_read','points_reset','points_restore'):
                if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(data.get('settings',{}).get('password_hash'))): raise PermissionError()
                from .points_reset import change_points,points_view
                if not preferences(data)['challenges_enabled']: raise ValueError('Die Erfolgswelt ist ausgeschaltet.')
                if action!='points_read':
                    updated=deepcopy(data); change_points(updated,p,today)
                    updated['revision']+=1; await rt['store'].async_save(updated); rt['data']=data=updated
                    # A lower level is a new start: the next level up counts as one again.
                    rt.pop('progress_signals',None); publish_metrics(hass,rt); rt.pop('highest_household_level',None)
                result=points_view(data,today)
            else: raise ValueError('Unknown action')
        except PermissionError: connection.send_error(msg['id'],'unauthorized','Not authorized'); return
        except (ValueError,TypeError,KeyError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    if bill: result=await read_invoice(p,today,bill)
    if lookup:
        # Asks another service, so nobody else has to wait for the answer.
        from homeassistant.helpers.aiohttp_client import async_get_clientsession
        try: result={'places':await places.find(async_get_clientsession(hass),p.get('words'),p.get('lang'),hass.config.country)}
        except ValueError as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    if ride:
        # The free days are fetched once a day at most, and only for the region chosen in the settings.
        if rt.get('free_tick'): await rt['free_tick']()
        try: result={'drive':await drive.for_trip(hass,rt,ride,p['way'],dt_util.now(),timetable.free_of(rt['data']),p.get('again') is True)}
        except ValueError as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
    connection.send_result(msg['id'],result)

@websocket_api.websocket_command({'type':'haushalt_planer/reward',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_reward(hass,connection,msg):
    rt=hass.data.get(DOMAIN); p=msg['payload']
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'reward')
        if profile is None: return
        current=rt['data']; today=dt_util.now().date()
        person=linked_person(hass,current,connection.user)
        try:
            action=p.get('action')
            if action in ('progress_preferences','child_progress_preferences'):
                if action=='child_progress_preferences':
                    if profile['role']!='child' or current.get('settings',{}).get('progress_mode')!='family':raise PermissionError()
                    p={k:p[k] for k in ('revision','icon') if k in p}
                from .challenges import update_progress_preferences
                data=deepcopy(current)
                update_progress_preferences(data,p,today,person)
                data['revision']+=1
                await rt['store'].async_save(data)
                rt['data']=data
                publish_metrics(hass,rt)
                result={'revision':data['revision']}
            elif action in ('mission','mission_reply'):
                if action=='mission_reply' and (profile['role']!='child' or current.get('settings',{}).get('progress_mode')!='family' or p.get('op') not in ('accept','decline')):raise PermissionError()
                from .challenges import change_mission
                admin=profile['role']=='admin' and rt['access'].allowed(connection.user,p.get('token'),bool(current.get('settings',{}).get('password_hash')))
                data=deepcopy(current)
                change_mission(data,p,today,person,admin)
                from .challenges import reconcile_missions
                await hass.async_add_executor_job(reconcile_missions,data,today)
                data['revision']+=1
                await rt['store'].async_save(data)
                rt['data']=data
                publish_metrics(hass,rt)
                result={'revision':data['revision']}
            elif action in ('wallet_read','wallet_wish_add','wallet_wish_remove','wallet_admin_read','wallet_admin_schedule','wallet_admin_credit','wallet_admin_debit','wallet_admin_period','wallet_admin_wish_done','wallet_admin_wish_reopen','wallet_admin_wish_remove','wallet_admin_wish_add'):
                admin=action.startswith('wallet_admin_')
                if admin:
                    if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(current.get('settings',{}).get('password_hash'))): raise PermissionError()
                    target=await hass.auth.async_get_user(p.get('user_id')) if isinstance(p.get('user_id'),str) else None
                    if not policy.valid_user(target): raise PermissionError()
                    child=policy.profile_for(rt['policy'],target)
                    account=target.id
                    person=linked_person(hass,current,target)
                else:
                    child=profile
                    account=connection.user.id
                if child['role']!='child' or child.get('child_wallet') is not True or child.get('child_dashboard') not in ('adventure','explorer','teen') or not person: raise PermissionError()
                if action in ('wallet_read','wallet_admin_read'):
                    result=wallet_view(rt['policy'],account,person,today)
                else:
                    candidate=deepcopy(rt['policy'])
                    operation={'wallet_admin_wish_add':'wallet_wish_add','wallet_admin_wish_remove':'wallet_wish_remove'}.get(action,action)
                    change_wallet(candidate,{**p,'action':operation},account,person,today,admin)
                    result=wallet_view(candidate,account,person,today)
                    await rt['policy_store'].async_save(candidate); rt['policy']=candidate
            elif action=='catalog_group_add':
                if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(current.get('settings',{}).get('password_hash'))):raise PermissionError()
                ids=p.get('target_ids')
                if not isinstance(ids,list) or not 2<=len(ids)<=30 or not all(isinstance(uid,str) for uid in ids) or len(set(ids))!=len(ids) or p.get('user_id') not in ids:raise ValueError('Choose distinct recipients')
                targets=[];selected=None
                for uid in ids:
                    recipient=await hass.auth.async_get_user(uid)
                    if not policy.valid_user(recipient):raise PermissionError()
                    role=policy.profile_for(rt['policy'],recipient)
                    child=role['role']=='child'
                    if role['role'] not in ('legacy','member','child') or child and role.get('child_dashboard') not in ('adventure','explorer','teen'):raise PermissionError()
                    recipient_person=linked_person(hass,current,recipient)
                    if not recipient_person:raise PermissionError()
                    targets.append((recipient_person,child))
                    if uid==p['user_id']:selected=(recipient_person,child)
                data=deepcopy(current)
                check_reward_device(hass,p)
                set_reward_network(data,p,True)
                await hass.async_add_executor_job(distribute_reward,data,p,today,targets)
                data['revision']+=1
                result=(child_reward_summary if selected[1] else adult_reward_summary)(data,today,p['user_id'],selected[0],True)
                await rt['store'].async_save(data);rt['data']=data
                publish_metrics(hass,rt)
            elif action in ('child_read','child_request','child_cancel','child_admin_read','child_admin_add','child_admin_edit','child_admin_delete','child_admin_archive','child_admin_restore','child_admin_adjust','child_admin_approve','child_admin_reject','child_admin_stop'):
                admin=action.startswith('child_admin_')
                if admin:
                    if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(current.get('settings',{}).get('password_hash'))): raise PermissionError()
                    target=await hass.auth.async_get_user(p.get('user_id')) if isinstance(p.get('user_id'),str) else None
                    if not policy.valid_user(target): raise PermissionError()
                    target_profile=policy.profile_for(rt['policy'],target)
                    if target_profile['role']!='child' or target_profile.get('child_dashboard') not in ('adventure','explorer','teen'): raise PermissionError()
                    account=target.id
                    person=linked_person(hass,current,target)
                else:
                    if profile['role']!='child' or profile.get('child_dashboard') not in ('adventure','explorer','teen'): raise PermissionError()
                    account=connection.user.id
                if not person: raise PermissionError()
                if action in ('child_read','child_admin_read'):
                    result=child_reward_summary(current,today,account,person,admin)
                else:
                    data=deepcopy(current)
                    check_reward_device(hass,p)
                    set_reward_network(data,p,admin)
                    if action=='child_admin_adjust':adjust_points(data,p,today,person,connection.user.id)
                    elif action=='child_admin_stop':await stop_reward(hass,data,p,person)
                    else:change_child_reward(data,p,today,account,person,admin,actor=connection.user.id)
                    data['revision']+=1
                    await start_rewards(hass,data)
                    if admin: reward_devices.prune_networks(data)
                    result=child_reward_summary(data,today,account,person,admin)
                    await rt['store'].async_save(data); rt['data']=data
                    publish_metrics(hass,rt)
                    announce_rewards(hass,rt,current,data)
            elif action in ('adult_request','adult_cancel','adult_admin_read','adult_admin_add','adult_admin_edit','adult_admin_archive','adult_admin_restore','adult_admin_adjust','adult_admin_approve','adult_admin_reject','adult_admin_stop'):
                admin=action.startswith('adult_admin_')
                account=connection.user.id
                if admin:
                    if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(current.get('settings',{}).get('password_hash'))):raise PermissionError()
                    target=await hass.auth.async_get_user(p.get('user_id')) if isinstance(p.get('user_id'),str) else None
                    if not policy.valid_user(target) or policy.profile_for(rt['policy'],target)['role'] not in ('legacy','member'):raise PermissionError()
                    account=target.id
                    person=linked_person(hass,current,target)
                elif profile['role'] not in ('admin','legacy','member'):raise PermissionError()
                if not person:raise PermissionError()
                if action=='adult_admin_read':result=adult_reward_summary(current,today,account,person,True)
                else:
                    data=deepcopy(current)
                    check_reward_device(hass,p)
                    set_reward_network(data,p,admin)
                    if action=='adult_admin_adjust':adjust_points(data,p,today,person,connection.user.id)
                    elif action=='adult_admin_stop':await stop_reward(hass,data,p,person)
                    else:change_child_reward(data,{**p,'action':action.replace('adult_','child_',1)},today,account,person,admin,adult=True,actor=connection.user.id)
                    data['revision']+=1
                    await start_rewards(hass,data)
                    if admin: reward_devices.prune_networks(data)
                    result=adult_reward_summary(data,today,account,person,admin)
                    await rt['store'].async_save(data);rt['data']=data
                    publish_metrics(hass,rt)
                    announce_rewards(hass,rt,current,data)
            elif action=='wifi_read':
                # Restricted accounts never get this far, except a child with its own reward world.
                if not person or profile['role'] not in ('admin','legacy','member','child'): raise PermissionError()
                reward_summary(current,today,person)
                network=reward_devices.session_network(current,person,p.get('id'),dt_util.now())
                if network is None: raise PermissionError()
                result={'ssid':network['ssid'],'password':network['password'],**await hass.async_add_executor_job(action_response,'wifi_local',network)}
            elif action=='read':
                result=adult_reward_summary(current,today,connection.user.id,person)
            else:
                data=deepcopy(current)
                if action=='adjust':
                    if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(current.get('settings',{}).get('password_hash'))):raise PermissionError()
                    adjust_points(data,p,today,person,connection.user.id)
                else:
                    change_reward(data,p,today,person)
                data['revision']+=1
                await start_rewards(hass,data)
                result=adult_reward_summary(data,today,connection.user.id,person)
                await rt['store'].async_save(data); rt['data']=data
                publish_metrics(hass,rt)
                announce_rewards(hass,rt,current,data)
            connection.send_result(msg['id'],result)
        except PermissionError:
            connection.send_error(msg['id'],'unauthorized','Not authorized')
        except (ValueError,TypeError) as err:
            connection.send_error(msg['id'],'invalid_input',str(err))

@websocket_api.websocket_command({'type':'haushalt_planer/private',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_private(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    p=msg['payload']; module=p.get('module'); action=p.get('action'); user=connection.user
    if module not in ('family','finance') or not user.is_active:
        connection.send_error(msg['id'],'unauthorized','Not authorized'); return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'private')
        if profile is None: return
        current=rt['data']
        if not preferences(current).get(module+'_enabled'):
            connection.send_error(msg['id'],'unauthorized','Module disabled'); return
        private=rt['private_data']
        now=dt_util.now()
        try:
            if action=='ledger' and module=='finance':
                if profile['role'] in policy.RESTRICTED: raise PermissionError()
                spending=current.get('shopping_spend',[]) if preferences(current)['shopping_enabled'] else []
                read=p.get('op')=='view'
                store=private if read else deepcopy(private)
                result=await hass.async_add_executor_job(household_ledger.perform,store,p,user.id,spending)
                if not await authorize(hass,rt,connection,msg,'private'): return
                if not read:
                    await rt['private_store'].async_save(store)
                    rt['private_data']=store
            elif action=='circle' and module=='family':
                accounts={}
                if p.get('op') in ('accounts','grant') and profile['role'] not in policy.RESTRICTED:
                    accounts={u.id:{'name':u.name or u.id,'role':policy.profile_for(rt['policy'],u)['role']}
                              for u in await hass.auth.async_get_users() if policy.valid_user(u)}
                read=p.get('op') in ('list','open','accounts','download')
                store=private if read else deepcopy(private)
                result=await hass.async_add_executor_job(family_circles.perform,store,p,user.id,user.name or user.id,profile['role'],now,accounts)
                if not read:
                    await rt['private_store'].async_save(store)
                    rt['private_data']=store
            elif action=='list': result=private_hub.catalog(private,module,user.id)
            elif action=='detail':
                result=await hass.async_add_executor_job(private_hub.detail,private,module,user.id,p,now)
                cfg=preferences(current)
                if module=='finance' and (not cfg['challenges_enabled'] or not cfg['progress_badges'] or cfg['progress_mode']=='minimal'):
                    result.pop('private_milestones',None);result.pop('budget_reviewed',None)
            elif action=='agenda' and module=='family': result=private_hub.shared_agenda(private,user.id,now)
            elif action=='members':
                require(private_hub.collection(private,module),p.get('id'),user.id,True)
                users=await hass.auth.async_get_users()
                result=[{'id':u.id,'name':u.name or u.id} for u in users if policy.valid_user(u) and policy.profile_for(rt['policy'],u)['role'] not in policy.RESTRICTED and u.id!=user.id]
            elif action=='export': result=private_hub.export_record(private,module,user.id,p.get('id'))
            elif action=='bank_preview' and module=='finance':
                result=await hass.async_add_executor_job(private_hub.bank_import.preview,private,user.id,p)
            else:
                active={user.id}
                if action=='share':
                    active={u.id for u in await hass.auth.async_get_users() if policy.valid_user(u) and policy.profile_for(rt['policy'],u)['role'] not in policy.RESTRICTED}
                store=deepcopy(private)
                if action=='restore':
                    if p.get('confirmation')!='IMPORT': raise ValueError('Confirmation required')
                    rid=private_hub.restore_record(store,module,user.id,active,p.get('document'),now)
                    changed=True
                else:
                    if module=='finance' and p.get('area')=='budget_review' and (not preferences(current)['challenges_enabled'] or not preferences(current)['progress_badges'] or preferences(current)['progress_mode']=='minimal'):raise PermissionError()
                    if module=='finance' and p.get('area') in ('import','account'):
                        changed=await hass.async_add_executor_job(private_hub.mutate,store,module,p,user.id,active,now)
                    else:
                        changed=private_hub.mutate(store,module,p,user.id,active,now)
                    rid=p.get('profile_id') or p.get('book_id') or p.get('id')
                if changed:
                    await rt['private_store'].async_save(store)
                    rt['private_data']=store
                result={'id':rid,'changed':changed}
            connection.send_result(msg['id'],result)
        except PermissionError:
            connection.send_error(msg['id'],'unauthorized','Record not accessible')
        except private_hub.finance_pots.Problem as err:
            # A code and at most a month or a name, for the person who is changing exactly this book.
            connection.send_error(msg['id'],'account_'+err.code,str(next(iter(err.more.values()),'')))
        except (ValueError,TypeError,KeyError,AttributeError,OverflowError,StopIteration):
            connection.send_error(msg['id'],'invalid_input','Invalid input or outdated revision; refresh and check values')

def bank_redirect_url(hass):
    from homeassistant.helpers.network import get_url,NoURLAvailableError
    try: return get_url(hass,allow_internal=False,prefer_external=True,require_ssl=True)+eb.CALLBACK_PATH
    except NoURLAvailableError: return ''

async def bank_api(hass,rt,method,path,payload=None,params=None):
    """One call to Enable Banking with a fresh JWT; never logs keys or bank data."""
    from homeassistant.helpers.aiohttp_client import async_get_clientsession
    cfg=rt['bank']
    if not cfg.get('app_id') or not cfg.get('key'): raise ValueError('Bank sync is not set up')
    jwt_token=await hass.async_add_executor_job(eb.token,cfg['app_id'],cfg['key'])
    session=async_get_clientsession(hass)
    try:
        async with session.request(method,eb.API+path,json=payload,params=params,headers={'Authorization':'Bearer '+jwt_token,'Accept':'application/json'},timeout=ClientTimeout(total=20),allow_redirects=False) as response:
            body=await response.json(content_type=None) if response.status!=204 else {}
            if response.status>=400:
                message=(body or {}).get('message') if isinstance(body,dict) else ''
                raise ValueError('Bank service error: '+str(message or response.status)[:160])
            return body if isinstance(body,dict) else {'items':body}
    except (ClientError,asyncio.TimeoutError) as err:
        raise ValueError('Bank service not reachable') from err

def bank_book(rt,user_id,book_id,owner=True):
    return private_hub.require(private_hub.collection(rt['private_data'],'finance'),book_id,user_id,owner)

@websocket_api.websocket_command({'type':'haushalt_planer/bank','payload':dict,vol.Optional('session'):str})
@websocket_api.async_response
async def ws_bank(hass,connection,msg):
    """Optional Enable Banking link for finance books. Network calls run outside the data lock."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    p=msg['payload']; action=p.get('action'); user=connection.user
    profile=await authorize(hass,rt,connection,msg,'bank')
    if profile is None: return
    if profile['role'] in policy.RESTRICTED or not preferences(rt['data']).get('finance_enabled'):
        connection.send_error(msg['id'],'unauthorized','Not authorized'); return
    cfg=rt['bank']; now=dt_util.utcnow()
    try:
        if action=='status':
            book=p.get('book_id')
            links=[]
            if book:
                bank_book(rt,user.id,book,False)
                links=[{k:v for k,v in x.items() if k not in ('session','owner')} for x in eb.links_for(cfg,book)]
            result={'configured':bool(cfg.get('app_id') and cfg.get('key')),'admin':user.is_admin,'redirect_url':bank_redirect_url(hass),'links':links}
        elif action=='configure':
            if not user.is_admin: raise PermissionError()
            app_id=eb.clean_app_id(p.get('app_id')); key=eb.clean_key(p.get('private_key'))
            try: await hass.async_add_executor_job(eb.token,app_id,key)
            except Exception as err: raise ValueError('Invalid private key') from err
            async with rt['lock']:
                cfg.update(app_id=app_id,key=key); await rt['bank_store'].async_save(cfg)
            result={'configured':True}
        elif action=='clear':
            if not user.is_admin: raise PermissionError()
            if p.get('confirmation')!='DELETE': raise ValueError('Confirmation required')
            async with rt['lock']:
                rt['bank']=eb.initial(); await rt['bank_store'].async_save(rt['bank'])
            result={'configured':False}
        elif action=='banks':
            country=str(p.get('country','DE')).upper()[:2]
            if not country.isalpha(): raise ValueError('Invalid country')
            body=await bank_api(hass,rt,'GET','/aspsps',params={'country':country,'psu_type':'personal'})
            result={'banks':sorted({str(x.get('name',''))[:120] for x in body.get('aspsps',[]) if x.get('name')})[:2000]}
        elif action=='connect':
            book=p.get('book_id'); bank_book(rt,user.id,book)
            name=str(p.get('bank','')).strip()[:120]; country=str(p.get('country','DE')).upper()[:2]
            redirect=bank_redirect_url(hass)
            if not name or not redirect: raise ValueError('Bank or external HTTPS address missing')
            async with rt['lock']:
                state=eb.new_pending(cfg,user.id,book,now); await rt['bank_store'].async_save(cfg)
            body=await bank_api(hass,rt,'POST','/auth',payload={'access':{'valid_until':(now+timedelta(days=eb.CONSENT_DAYS)).isoformat()},'aspsp':{'name':name,'country':country},'state':state,'redirect_url':redirect,'psu_type':'personal'})
            url=str(body.get('url',''))
            if not url.startswith('https://'): raise ValueError('Bank service error')
            result={'url':url}
        elif action=='sync':
            book_id=p.get('book_id'); bank_book(rt,user.id,book_id)
            today=dt_util.now().date(); rows=[]; synced=[]
            for link in eb.links_for(cfg,book_id):
                page=None; params={'date_from':eb.sync_start(link,today)}
                for _ in range(eb.MAX_PAGES):
                    body=await bank_api(hass,rt,'GET','/accounts/'+link['uid']+'/transactions',params={**params,**({'continuation_key':page} if page else {})})
                    rows+=eb.transaction_rows(link['uid'],body.get('transactions',[]))
                    page=body.get('continuation_key')
                    if not page: break
                synced.append(link['uid'])
            async with rt['lock']:
                store=deepcopy(rt['private_data']); book=private_hub.require(private_hub.collection(store,'finance'),book_id,user.id,True)
                before=book['revision']; added=bank_add_rows(book,rows,user.id,'bank')
                if book['revision']!=before:
                    await rt['private_store'].async_save(store); rt['private_data']=store
                for link in cfg.get('links',{}).get(book_id,[]):
                    if link['uid'] in synced: link['last_sync']=now.isoformat()
                await rt['bank_store'].async_save(cfg)
            result={'added':added,'accounts':len(synced)}
        elif action=='unlink':
            book_id=p.get('book_id'); bank_book(rt,user.id,book_id)
            async with rt['lock']:
                links=cfg.get('links',{}).get(book_id,[])
                cfg.setdefault('links',{})[book_id]=[x for x in links if x['uid']!=p.get('uid')]
                if not cfg['links'][book_id]: cfg['links'].pop(book_id,None)
                await rt['bank_store'].async_save(cfg)
            result={'removed':True}
        else: raise ValueError('Unknown bank action')
        connection.send_result(msg['id'],result)
    except PermissionError:
        connection.send_error(msg['id'],'unauthorized','Not authorized')
    except (ValueError,TypeError,KeyError) as err:
        connection.send_error(msg['id'],'invalid_input',str(err)[:200])

class FrontendFilesView(HomeAssistantView):
    """The interface itself. Like every Home Assistant panel it is public code without household data."""
    url=URL+'/{name:.+}'
    name='haushalt_planer:frontend'
    requires_auth=False
    cors_allowed=False
    def __init__(self,files): self.files=files
    async def get(self,request,name):
        from aiohttp import web
        if not self.files.known(name): raise web.HTTPNotFound
        try: entry=await request.app['hass'].async_add_executor_job(self.files.load,name)
        except OSError: raise web.HTTPNotFound from None
        headers=self.files.headers(entry,request.query.get('v'),name); accepts=request.headers.get('Accept-Encoding','')
        if entry['etag'] in request.headers.get('If-None-Match',''): return web.Response(status=304,headers=headers)
        body,encoding=await request.app['hass'].async_add_executor_job(self.files.body,entry,accepts)
        if encoding: headers['Content-Encoding']=encoding
        return web.Response(body=body,content_type=entry['type'],headers=headers)

class BankCallbackView(HomeAssistantView):
    """The bank sends the browser back here after login. Only a valid, unexpired state is accepted."""
    url=eb.CALLBACK_PATH
    name='api:haushalt_planer:bank_callback'
    requires_auth=False
    async def get(self,request):
        from aiohttp import web
        hass=request.app['hass']; rt=hass.data.get(DOMAIN)
        target='/haushalt_planer?bank='
        if not rt: raise web.HTTPFound(target+'error')
        query=request.query; now=dt_util.utcnow()
        async with rt['lock']:
            pending=eb.take_pending(rt['bank'],query.get('state'),now)
            await rt['bank_store'].async_save(rt['bank'])
        if not pending or query.get('error') or not query.get('code'): raise web.HTTPFound(target+'cancelled')
        try:
            session=await bank_api(hass,rt,'POST','/sessions',payload={'code':str(query.get('code'))[:500]})
            async with rt['lock']:
                bank_book(rt,pending['user'],pending['book'])
                eb.add_session(rt['bank'],pending['book'],pending['user'],session,now)
                await rt['bank_store'].async_save(rt['bank'])
        except (ValueError,PermissionError,KeyError):
            raise web.HTTPFound(target+'error')
        raise web.HTTPFound(target+'linked')

async def async_log_care(hass,call):
    """Authenticated, explicit opt-in only. Anonymous automations cannot write."""
    rt=hass.data.get(DOMAIN)
    user_id=call.context.user_id
    if not rt or not user_id: raise HomeAssistantError("Authenticated user required")
    user=await hass.auth.async_get_user(user_id)
    if not user or not user.is_active or user.system_generated: raise HomeAssistantError("Not authorized")
    async with rt['lock']:
        role=policy.profile_for(rt['policy'],user)
        if role['role'] in policy.RESTRICTED or role['managed']: raise HomeAssistantError('Not authorized for service; use personal session')
        if not preferences(rt['data'])['family_enabled']: raise HomeAssistantError("Module disabled")
        store=deepcopy(rt['private_data'])
        try:
            profile=require(private_hub.collection(store,'family'),call.data['profile_id'],user_id)
            if not profile.get('quick_actions',False): raise PermissionError()
            payload={'area':'event','action':'add','profile_id':profile['id'],'revision':profile['revision'],'id':uuid4().hex,'kind':call.data['kind']}
            if private_hub.mutate(store,'family',payload,user_id,{user_id},dt_util.now()):
                await rt['private_store'].async_save(store)
                rt['private_data']=store
        except (ValueError,TypeError,KeyError,PermissionError):
            raise HomeAssistantError("Private action not authorized or invalid") from None

@websocket_api.websocket_command({'type':'haushalt_planer/access','payload':dict,vol.Optional('session'):str})
@websocket_api.async_response
async def ws_access(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    p=msg['payload']; action=p.get('action')
    async with rt['lock']:
        user=await hass.auth.async_get_user(connection.user.id)
        if not policy.valid_user(user) or bool(user.is_admin)!=bool(connection.user.is_admin):
            connection.send_error(msg['id'],'unauthorized','Not authorized'); return
        current=rt['policy']; profile=policy.profile_for(current,user); sessions=rt['sessions']
        try:
            if action=='status':
                result={**policy.access_view(profile,linked_person(hass,rt['data'],user)),'has_password':bool(current['profiles'].get(user.id,{}).get('password_hash')),'session_valid':sessions.allowed(current,user,msg.get('session'))}
            elif action=='touch':
                if not sessions.allowed(current,user,msg.get('session'),touch=True): raise PermissionError()
                candidate=deepcopy(current); rid=sessions.device_of(user,msg.get('session'))
                if rid and policy.device_used(candidate,rid): await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                result={'session_valid':True}
            elif action=='lock':
                sessions.revoke_token(user,msg.get('session'))
                rt['read_cache'].invalidate_user(user.id)
                result={'locked':True}
            elif action=='self_password':
                if not profile['managed'] or not sessions.allowed(current,user,msg.get('session')) or not sessions.permit(user): raise PermissionError()
                old=current['profiles'].get(user.id,{}).get('password_hash','')
                if not await hass.async_add_executor_job(verify_password,p.get('current_password'),old): raise PermissionError()
                encoded=await hass.async_add_executor_job(confirmed_password,p.get('password'),p.get('password_confirmation'))
                candidate=deepcopy(current); policy.set_personal_hash(candidate,user,encoded)
                await rt['policy_store'].async_save(candidate); rt['policy']=candidate; sessions.revoke_user(user.id)
                rt['read_cache'].invalidate_user(user.id)
                result={'locked':True}
            elif action in ('register','device_status','open'):
                if not profile['managed']: raise PermissionError()
                if action=='device_status':
                    row=policy.verify_device(current,user,p.get('device'),p.get('credential'))
                    result={'status':row['status'],'name':row['name']}
                elif action=='register':
                    candidate=deepcopy(current)
                    result=policy.new_device(candidate,user,p.get('name'))
                    await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                else:
                    if not sessions.permit(user): connection.send_error(msg['id'],'rate_limit','Too many attempts'); return
                    row=policy.verify_device(current,user,p.get('device'),p.get('credential'))
                    if row['status']!='approved': raise PermissionError()
                    encoded=current['profiles'].get(user.id,{}).get('password_hash','')
                    if not encoded or not await hass.async_add_executor_job(verify_password,p.get('password'),encoded): raise PermissionError()
                    result={'session':sessions.issue(current,user,p.get('device'),p.get('credential')),'idle_seconds':900}
                    candidate=deepcopy(current)
                    if policy.device_used(candidate,p.get('device')): await rt['policy_store'].async_save(candidate); rt['policy']=candidate
            elif action in ('admin_list','set_profile','set_password','approve','revoke','forget','forget_revoked'):
                if not rt['access'].allowed(user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise PermissionError()
                if action=='admin_list':
                    users=[u for u in await hass.auth.async_get_users() if policy.valid_user(u)]
                    active=sessions.active_devices()
                    result={'revision':current['revision'],'profiles':[policy.public_profile(current,u) for u in users],
                            'devices':[{**d,'active':d['id'] in active} for d in policy.list_devices(current)],'device_limit':policy.MAX_USER_DEVICES,'forget_revoked':current.get('forget_revoked') is True,'shopping_lists':[{'id':x['id'],'name':x['name']} for x in rt['data'].get('shopping_lists',[])]}
                else:
                    candidate=deepcopy(current)
                    if action in ('set_profile','set_password'):
                        target=await hass.auth.async_get_user(p.get('user_id')) if isinstance(p.get('user_id'),str) else None
                        if not policy.valid_user(target) or target.is_admin: raise PermissionError()
                        if action=='set_profile':
                            policy.set_profile(candidate,target,p)
                            if p.get('role')=='guest' and not policy.guest_list_available(rt['data'],policy.profile_for(candidate,target)): raise ValueError('Guest list unavailable')
                            # Enabling managed mode without a personal password would lock the account.
                            row=candidate['profiles'][target.id]
                            if row.get('managed') and not row.get('password_hash'): raise ValueError('Set a personal password first')
                        else:
                            if type(p.get('revision')) is not int or p['revision']!=current['revision']: raise ValueError('Access policy changed; reload')
                            encoded=await hass.async_add_executor_job(confirmed_password,p.get('password'),p.get('password_confirmation'))
                            policy.set_personal_hash(candidate,target,encoded)
                        await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                        sessions.revoke_user(target.id)
                        rt['read_cache'].invalidate_user(target.id)
                    elif action=='forget_revoked':
                        policy.set_cleanup(candidate,p.get('on'),p.get('revision'))
                        await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                    elif action=='forget':
                        policy.forget_device(candidate,p.get('device'),p.get('revision'))
                        await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                        sessions.revoke_device(p['device'])
                        rt['read_cache'].invalidate_views()
                    else:
                        policy.device_status(candidate,p.get('device'),'approved' if action=='approve' else 'revoked',p.get('revision'))
                        await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                        sessions.revoke_device(p['device'])
                        rt['read_cache'].invalidate_views()
                    result={'revision':candidate['revision']}
            else: raise ValueError('Unknown access action')
            connection.send_result(msg['id'],result)
        except PermissionError:
            connection.send_error(msg['id'],'unauthorized','Not authorized')
        except policy.DeviceLimit as err:
            connection.send_error(msg['id'],'device_limit',f'{err.count}/{err.limit}')
        except (ValueError,TypeError,KeyError,AttributeError,OverflowError):
            connection.send_error(msg['id'],'invalid_input','Invalid input or outdated access revision; refresh and check values')

@websocket_api.websocket_command({'type':'haushalt_planer/platform','payload':dict,vol.Optional('session'):str})
@websocket_api.async_response
async def ws_platform(hass,connection,msg):
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    p=msg['payload']; action=p.get('action')
    if action in ('collection_status','collection_check'):
        async def allowed(raw):
            user=await hass.auth.async_get_user(connection.user.id)
            return bool(policy.valid_user(user) and user.is_admin and policy.profile_for(rt['policy'],user)['role']=='admin' and rt['sessions'].allowed(rt['policy'],user,msg.get('session')) and rt['access'].allowed(user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))) and (not raw.get('enabled') or user.permissions.check_entity(raw.get('calendar',''),POLICY_READ)))
        async with rt['lock']:
            profile=await authorize(hass,rt,connection,msg,'platform')
            if profile is None: return
            raw=rt['data'].get('settings',{}).get('collection',{})
            if not await allowed(raw):
                connection.send_error(msg['id'],'unauthorized','Administrator required'); return
            if action=='collection_status':
                cached=rt.get('collection_report')
                result={'status':'inactive'} if raw.get('enabled') is not True else {'status':'busy'} if rt['collection_lock'].locked() else cached[1] if cached and cached[0]==raw else {'status':'not_checked'}
                connection.send_result(msg['id'],result); return
        result=await rt['collection_sync'](dt_util.now(),allowed)
        async with rt['lock']:
            if not await allowed(rt['data'].get('settings',{}).get('collection',{})) or result.get('status')=='unauthorized':
                connection.send_error(msg['id'],'unauthorized','Administrator required'); return
            if rt['data'].get('settings',{}).get('collection',{})!=raw:
                result={'status':'changed'}
            connection.send_result(msg['id'],result)
        return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'platform')
        if profile is None: return
        if action=='subscribe':
            def invalidate():
                if hass.data.get(DOMAIN) is rt and rt['sessions'].allowed(rt['policy'],connection.user,msg.get('session')):
                    connection.send_event(msg['id'],{'refresh':True})
            try:
                cancel=rt['live'].subscribe(invalidate)
            except ValueError:
                connection.send_error(msg['id'],'limit','Subscription limit'); return
            connection.subscriptions[msg['id']]=cancel
            connection.send_result(msg['id'])
            # Something changed between reading the household and listening for changes.
            if type(p.get('revision')) is int and p['revision']!=rt['data']['revision']: invalidate()
            return
        if action in ('child_help_read','child_help_request','child_help_cancel','child_help_admin_read','child_help_ack'):
            try:
                if not preferences(rt['data'])['family_enabled']: raise PermissionError()
                admin=action in ('child_help_admin_read','child_help_ack')
                if admin:
                    if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise PermissionError()
                    account=p.get('user_id',''); person=''
                else:
                    if profile['role']!='child' or profile.get('child_help') is not True or profile.get('child_dashboard') not in ('adventure','explorer','teen'): raise PermissionError()
                    account=connection.user.id; person=linked_person(hass,rt['data'],connection.user)
                    if not person: raise PermissionError()
                candidate=deepcopy(rt['policy'])
                if action not in ('child_help_read','child_help_admin_read'):
                    change_child_help(candidate,p,account,person,dt_util.now().date(),admin)
                    await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                result=child_help_admin_view(candidate) if admin else child_help_view(candidate,account,person)
                connection.send_result(msg['id'],result)
            except PermissionError:
                connection.send_error(msg['id'],'unauthorized','Not authorized')
            except (ValueError,TypeError):
                connection.send_error(msg['id'],'invalid_input','Invalid or outdated help request')
            return
        if action in ('family_plan_read','family_goal_add','family_goal_progress','family_goal_reward','family_goal_remove','family_activity_add','family_activity_done','family_activity_remove','family_activity_edit','family_milestone_add','family_milestone_edit','family_milestone_remove','family_trip_add','family_trip_edit','family_trip_remove','family_trip_pack_add','family_trip_pack_toggle','family_trip_pack_remove','family_notice_add','family_notice_edit','family_notice_remove'):
            try:
                if not preferences(rt['data'])['family_enabled']: raise PermissionError()
                child=profile['role']=='child'
                if profile['role'] in policy.RESTRICTED and not (child and profile.get('child_dashboard') in ('adventure','explorer','teen') and linked_person(hass,rt['data'],connection.user)): raise PermissionError()
                if action=='family_plan_read':
                    result=family_plan_view(rt['policy'],child,dt_util.now().date())
                else:
                    if profile['role']!='admin' or not rt['access'].allowed(connection.user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise PermissionError()
                    candidate=deepcopy(rt['policy'])
                    change_family_plan(candidate,p,dt_util.now().date())
                    result=family_plan_view(candidate,today=dt_util.now().date())
                    await rt['policy_store'].async_save(candidate); rt['policy']=candidate
                connection.send_result(msg['id'],result)
            except PermissionError:
                connection.send_error(msg['id'],'unauthorized','Not authorized')
            except (ValueError,TypeError):
                connection.send_error(msg['id'],'invalid_input','Invalid or outdated family plan')
            return
        if action=='status':
            connection.send_result(msg['id'],platform.protocol_status('0.93.0-beta.7')); return
        if action=='capabilities':
            connection.send_result(msg['id'],{'modules':policy.capability_view(profile,preferences(rt['data']))}); return
        if not rt['access'].allowed(connection.user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))):
            connection.send_error(msg['id'],'unauthorized','Administrator required'); return
        now=dt_util.now().astimezone(timezone.utc)
        try:
            if action=='household_advice':
                if not connection.user.is_admin:
                    connection.send_error(msg['id'],'unauthorized','Administrator required'); return
                presence={p['entity']:s.state for p in rt['data']['people'] if p.get('presence_planning') and (s:=hass.states.get(p.get('entity',''))) is not None and connection.user.permissions.check_entity(p['entity'],POLICY_READ)}
                result={'items':task_advice(rt['data'],dt_util.now().date(),presence=presence),'fairness':fairness_summary(rt['data'],dt_util.now().date()),'revision':rt['data']['revision']}
                if p.get('include_devices') is True:
                    user=await hass.auth.async_get_user(connection.user.id)
                    if not policy.valid_user(user) or not user.is_admin:
                        connection.send_error(msg['id'],'unauthorized','Administrator required'); return
                    def read_state(entity):
                        state=hass.states.get(entity)
                        return state.state if state is not None else None
                    result['devices']=device_signals(rt['data'],read_state,lambda entity:user.permissions.check_entity(entity,POLICY_READ))
            elif action=='diagnostics':
                result={'version':'0.93.0-beta.7','storage_schema':1,'cache_entries':len(rt['read_cache'].views),**rt['live'].diagnostics()}
            elif action=='history':
                result={'items':platform.audit_view(rt['data'],now)}
            elif action=='undo':
                if not preferences(rt['data'])['shopping_enabled']: raise ValueError('Module disabled')
                current=rt['data']; data=deepcopy(current)
                platform.undo_shopping(data,p.get('id'),now)
                data['revision']+=1
                platform.record_audit(current,data,'undo',connection.user.id,None,now)
                await rt['store'].async_save(data); rt['data']=data; publish_metrics(hass,rt)
                result={'items':platform.audit_view(data,now)}
            else: raise ValueError('Unknown platform action')
            connection.send_result(msg['id'],result)
        except (ValueError,TypeError,KeyError):
            connection.send_error(msg['id'],'invalid_input','Action unavailable or record changed')

@websocket_api.websocket_command({'type':'haushalt_planer/product_lookup','payload':dict,vol.Optional('session'):str})
@websocket_api.async_response
async def ws_product_lookup(hass,connection,msg):
    """Explicit, single-barcode read from approved hosts without cookies."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not configured'); return
    p=msg['payload']
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'product_lookup')
        if profile is None: return
        if not (preferences(rt['data'])['shopping_enabled'] or preferences(rt['data'])['pantry_enabled']) or p.get('consent') is not True:
            connection.send_error(msg['id'],'unauthorized','Explicit lookup consent required'); return
        try:
            code=barcode(p.get('barcode',''))
            if not code: raise ValueError()
        except (ValueError,TypeError):
            connection.send_error(msg['id'],'invalid_input','Invalid barcode'); return
        if not preferences(rt['data'])['facts_enabled']:
            connection.send_result(msg['id'],{'found':False});return
        language=p.get('language') if p.get('language') in sources.NAME_LANGUAGES else 'en'
        key=(code,language)
        cache=rt.setdefault('facts_cache',{})
        if key in cache and monotonic()-cache[key][0]<3600:
            connection.send_result(msg['id'],cache[key][1]);return
        last=rt.get('product_lookup_at'); now=monotonic()
        if last is not None and now-last<2:
            connection.send_error(msg['id'],'rate_limit','Please retry later'); return
        rt['product_lookup_at']=now
    result=None
    try:
        async with ClientSession(cookie_jar=DummyCookieJar(),trust_env=False) as client:
            result=await sources.lookup(client,code,language,'Alltagshub/0.93.0-beta.7 (https://github.com/checkner89/alltagshub)')
        if len(cache)>=256:cache.pop(next(iter(cache)))
        cache[key]=(monotonic(),result)
        rt.setdefault('source_dates',{})['facts']=dt_util.now().isoformat()
    except (ValueError,TypeError,AttributeError,ClientError,asyncio.TimeoutError):
        # Not the same as unknown: the page says that it could not ask.
        result={'found':False,'failed':True}
    async with rt['lock']:
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not configured'); return
        if await authorize(hass,rt,connection,msg,'product_lookup') is None: return
        now_on=preferences(rt['data'])
        if not (now_on['shopping_enabled'] or now_on['pantry_enabled']) or not now_on['facts_enabled']:
            connection.send_error(msg['id'],'unauthorized','Module disabled'); return
        connection.send_result(msg['id'],result)

HOLIDAY_ERRORS=(ValueError,TypeError,KeyError,OverflowError,ClientError,asyncio.TimeoutError)
async def fetch_holidays(hass,payload,start):
    """One bounded request for a region and a kind of free days. No household data leaves Home Assistant."""
    endpoint,params=holiday_window(payload,start)
    async with ClientSession(cookie_jar=DummyCookieJar(),trust_env=False) as client, client.get('https://openholidaysapi.org/'+endpoint,params=params,headers={'Accept':'application/json','User-Agent':'Alltagshub/0.51 (https://github.com/checkner89/alltagshub)'},timeout=ClientTimeout(total=10),allow_redirects=False) as response:
        if response.status!=200: raise ValueError('Holiday provider unavailable')
        chunks=bytearray()
        async for chunk in response.content.iter_chunked(8192):
            chunks.extend(chunk)
            if len(chunks)>524288: raise ValueError('Holiday response limit')
        doc=await hass.async_add_executor_job(json.loads,chunks)
        return await hass.async_add_executor_job(holiday_all,doc,payload['kind'])

async def async_regional_holidays(hass,connection,msg,rt):
    payload=msg['payload']
    async with rt['lock']:
        if await authorize(hass,rt,connection,msg,'calendar_read') is None: return
        try:
            today=dt_util.now().date()
            start=rolling_school_start(payload,today) if 'period' in payload else week_start(payload.get('week'),today)
            holiday_window(payload,start)
        except (ValueError,TypeError):
            connection.send_error(msg['id'],'invalid_input','Invalid holiday selection or missing consent'); return
        key=(payload['region'],payload['kind'],str(start.year))
        cache=rt['holiday_cache']; now=monotonic()
        cached=cache.get(key,now)
        if cached is not None:
            if key[1]=='school': rt['school_breaks']=[{'start':r['start'],'end':r['end']} for r in cached if isinstance(r,dict)][:200]
            week,upcoming=holiday_view(cached,start)
            connection.send_result(msg['id'],{'week':start.isoformat(),'region':key[0],'kind':key[1],'events':week,'upcoming':upcoming,'source':'OpenHolidays API'});return
    async def fetch():
        found=await fetch_holidays(hass,payload,start)
        cache.put(key,found,monotonic());return found
    try:
        # Nobody waits with the shared lock in hand. The same question from another page or device joins this one.
        rows=await cache.shared(key,connection.user.id,now,lambda:hass.async_create_background_task(fetch(),'alltagshub holidays'))
        if rows is None: connection.send_error(msg['id'],'busy','Holiday lookup busy; retry shortly');return
        # Public school-break dates (no household data) let lesson reminders pause on confirmed break days.
        if payload['kind']=='school': rt['school_breaks']=[{'start':r['start'],'end':r['end']} for r in rows if isinstance(r,dict)][:200]
    except HOLIDAY_ERRORS:
        connection.send_error(msg['id'],'unavailable','Regional holidays unavailable');return
    async with rt['lock']:
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not ready');return
        if await authorize(hass,rt,connection,msg,'calendar_read') is None: return
        week,upcoming=holiday_view(rows,start)
        connection.send_result(msg['id'],{'week':start.isoformat(),'region':key[0],'kind':key[1],'events':week,'upcoming':upcoming,'source':'OpenHolidays API'})

@websocket_api.websocket_command({'type':'haushalt_planer/calendar_read',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_calendar_read(hass,connection,msg):
    """Use HA calendar read permissions and revalidate the app session after I/O."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not ready'); return
    if msg['payload'].get('mode')=='regional_holidays':
        await async_regional_holidays(hass,connection,msg,rt);return
    async with rt['lock']:
        profile=await authorize(hass,rt,connection,msg,'calendar_read')
        if profile is None: return
        try:
            ids=clean_calendar_ids(msg['payload'].get('calendars'))
            today=dt_util.now().date()
            start=today if msg['payload'].get('rolling') is True else week_start(msg['payload'].get('week'),today)
            days=clean_days(msg['payload'].get('days'))
        except (ValueError,TypeError) as err:
            connection.send_error(msg['id'],'invalid_input',str(err)); return
        user=await hass.auth.async_get_user(connection.user.id)
        if not policy.valid_user(user) or any(not user.permissions.check_entity(entity,POLICY_READ) for entity in ids):
            connection.send_error(msg['id'],'unauthorized','Calendar access denied'); return
        slots=rt['calendar_reads']
        uid=connection.user.id
        if not slots.acquire(uid):
            connection.send_error(msg['id'],'busy','Calendar request already running; retry shortly'); return
    try:
        tz=dt_util.get_default_time_zone()
        args={'start_date_time':datetime.combine(start,time.min,tz).isoformat(),'end_date_time':datetime.combine(start+timedelta(days=days),time.min,tz).isoformat()}
        semaphore=asyncio.Semaphore(4)
        async def read(entity):
            try:
                async with semaphore, asyncio.timeout(12):
                    response=await hass.services.async_call('calendar','get_events',args,target={'entity_id':entity},blocking=True,return_response=True,context=Context(user_id=connection.user.id))
                async with asyncio.timeout(12):
                    return await shown_events(hass,rt,calendar_events(response,entity),entity,start,start+timedelta(days=days),tz,user,msg['payload'].get('wall_view') is True),None
            except (HomeAssistantError,TimeoutError,ValueError,TypeError,AttributeError,OSError):
                return [],entity
        results=await asyncio.gather(*(read(entity) for entity in ids))
    finally:
        slots.release(uid)
    async with rt['lock']:
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not ready'); return
        profile=await authorize(hass,rt,connection,msg,'calendar_read')
        if profile is None: return
        user=await hass.auth.async_get_user(connection.user.id)
        if not policy.valid_user(user) or any(not user.permissions.check_entity(entity,POLICY_READ) for entity in ids):
            connection.send_error(msg['id'],'unauthorized','Calendar access denied'); return
        events=[row for rows,_ in results for row in rows]
        if msg['payload'].get('wall_view') is True:
            try: options=wall_options(rt['data'],msg['payload'].get('wall_profile',''))
            except ValueError: connection.send_error(msg['id'],'invalid_input','Invalid wall profile'); return
            if options['privacy']=='locked' and not rt['wall_sessions'].valid(msg['payload'].get('wall_privacy_token'),connection.user.id,msg.get('session'),msg['payload'].get('wall_profile',''),'privacy',rt['data']):
                connection.send_error(msg['id'],'unauthorized','Wall locked'); return
            if options['kiosk'] and not rt['wall_sessions'].valid(msg['payload'].get('wall_kiosk_token'),connection.user.id,msg.get('session'),msg['payload'].get('wall_profile',''),'kiosk',rt['data']):
                connection.send_error(msg['id'],'unauthorized','Wall login required'); return
            if options['privacy']=='discreet': events=redact_calendar(events)
        connection.send_result(msg['id'],{'week':start.isoformat(),'events':events,'failed':[err for _,err in results if err]})


@websocket_api.websocket_command({'type':'haushalt_planer/calendar_plan',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_calendar_plan(hass,connection,msg):
    """Authenticated planning on native calendars. No event content is persisted here."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration not ready'); return
    async with rt['lock']:
        if await authorize(hass,rt,connection,msg,'calendar_plan') is None: return
    p=msg['payload']; action=p.get('action'); uid=connection.user.id
    tz=dt_util.get_default_time_zone()
    async def keep_rules(state):
        await rt['calendar_privacy_store'].async_save(state); rt['calendar_privacy']=state
    if action=='privacy':
        # Own rules only. Administrators learn how many rules others have, never what they hide.
        async with rt['lock']:
            if await authorize(hass,rt,connection,msg,'calendar_plan') is None: return
            user=await hass.auth.async_get_user(uid); state=rt['calendar_privacy']
            try:
                if p.get('op')=='set':
                    rule=privacy.clean_rule(p,uid,rt['data']['people'])
                    if not user.permissions.check_entity(rule['calendar'],POLICY_READ): raise PermissionError()
                    await keep_rules(privacy.upsert(state,rule))
                elif p.get('op')=='remove':
                    await keep_rules({**state,'rules':[x for x in state['rules'] if x['owner']!=uid or x['id']!=p.get('id')]})
                elif p.get('op')=='clear' and user.is_admin and isinstance(p.get('owner'),str):
                    await keep_rules({**state,'rules':[x for x in state['rules'] if x['owner']!=p['owner']]})
                elif p.get('op')!='list': raise ValueError('Unknown calendar plan action.')
            except PermissionError: connection.send_error(msg['id'],'unauthorized','Calendar access denied'); return
            except (ValueError,TypeError) as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
            state=rt['calendar_privacy']; others=[]
            if user.is_admin:
                for owner,count in privacy.counts(state,uid).items():
                    account=await hass.auth.async_get_user(owner); others.append({'owner':owner,'name':account.name if account else '','count':count})
            connection.send_result(msg['id'],{'rules':privacy.own_rules(state,uid),'others':others,'person':linked_person(hass,rt['data'],user)})
        return
    slots=rt.setdefault('calendar_plan_slots',CalendarReadSlots(2))
    async def allowed(ids, *, write=False):
        if hass.data.get(DOMAIN) is not rt:
            connection.send_error(msg['id'],'not_ready','Integration not ready'); return None
        if await authorize(hass,rt,connection,msg,'calendar_plan') is None: return None
        user=await hass.auth.async_get_user(uid)
        if not policy.valid_user(user) or any(not user.permissions.check_entity(e,POLICY_READ) or write and not user.permissions.check_entity(e,POLICY_CONTROL) for e in ids):
            connection.send_error(msg['id'],'unauthorized','Calendar access denied'); return None
        return user
    def entity_for(id):
        component=hass.data.get(CALENDAR_COMPONENT)
        return component.get_entity(id) if component else None
    def capabilities(entity,user):
        features=entity.supported_features or 0
        control=user.permissions.check_entity(entity.entity_id,POLICY_CONTROL)
        # Only what the calendar entity itself offers. Its integration, client and coordinator are none of our business.
        return {key:bool(control and features & flag) for key,flag in (
            ('create',CalendarEntityFeature.CREATE_EVENT),('update',CalendarEntityFeature.UPDATE_EVENT),('delete',CalendarEntityFeature.DELETE_EVENT))}
    try:
        if action=='read':
            ids=[] if p.get('include_tasks') is True and p.get('calendars')==[] else clean_calendar_ids(p.get('calendars')); start,end=cp.date_window(p)
        elif action in ('create','update','delete'):
            ids=clean_calendar_ids([p.get('calendar')])
            event=await hass.async_add_executor_job(cp.prepare_event,p.get('event'),tz) if action!='delete' else None
            if action!='create':
                expected=p.get('expected')
                if not isinstance(expected,dict) or not cp.event_date(expected.get('start')): raise ValueError('Reload event first.')
                start=cp.wall_time(expected['start'],tz)
                if isinstance(start,datetime): start=start.date()
        elif action=='import':
            ids=[]
            if p.get('consent') is not True: raise ValueError('Confirm local document processing.')
        else: raise ValueError('Unknown calendar plan action.')
    except (ValueError,TypeError,OverflowError):
        connection.send_error(msg['id'],'invalid_input','Invalid calendar input. Check dates, times and recurrence.'); return
    async with rt['lock']:
        user=await allowed(ids,write=action in ('create','update','delete'))
        if user is None: return
        if not slots.acquire(uid): connection.send_error(msg['id'],'busy','Calendar request already running'); return
    try:
        if action=='read':
            # Small waves keep many connected calendars from flooding the event loop/provider.
            semaphore=asyncio.Semaphore(4)
            async def read(id):
                entity=entity_for(id)
                if not entity or not entity.available: return id,[],{},True
                caps=capabilities(entity,user)
                try:
                    async with semaphore, asyncio.timeout(15):
                        rows=await entity.async_get_events(hass,datetime.combine(start,time.min,tz),datetime.combine(end,time.min,tz))
                    clipped=len(rows)>cp.MAX_EVENTS
                    events=[row for e in rows[:cp.MAX_EVENTS] if (row:=cp.event_row(e,id)) is not None]
                    return id,events,caps,clipped or len(events)!=len(rows)
                except (HomeAssistantError,TimeoutError,ValueError,TypeError,AttributeError,OSError):
                    return id,[],caps,True
            results=await asyncio.gather(*(read(id) for id in ids))
            result={'events':privacy.visible(rt['calendar_privacy'],[row for _,rows,_,_ in results for row in rows],uid,linked_person(hass,rt['data'],user)),
                    'capabilities':{id:caps for id,_,caps,_ in results},'incomplete':[id for id,_,_,bad in results if bad],
                    'start':start.isoformat(),'end':end.isoformat()}
        elif action=='import':
            kind=p.get('kind','text')
            if kind in ('pdf','image'):
                raw=document_payload(kind,p.get('file'))
                source=await extract_document(kind,raw,p.get('language'))
            elif kind in ('ics','eml','text') and p.get('file'):
                source=await hass.async_add_executor_job(cp.decode_invitation_file,kind,p['file'])
            else: source=p.get('text','')
            drafts=await hass.async_add_executor_job(cp.import_drafts,source,tz)
            result={'drafts':drafts,'text':source[:cp.MAX_TEXT]}
        else:
            id=ids[0]; entity=entity_for(id)
            if not entity or not entity.available or not capabilities(entity,user).get(action):
                connection.send_error(msg['id'],'unsupported','Calendar does not support this change'); return
            identity=None
            if action!='create':
                # Read again before writing, to reject stale forms and avoid a wrong occurrence.
                async with asyncio.timeout(15):
                    rows=await entity.async_get_events(hass,datetime.combine(start,time.min,tz),datetime.combine(start+timedelta(days=1),time.min,tz))
                if len(rows)>cp.MAX_EVENTS: raise ValueError('Too many events; reload.')
                seen=privacy.visible(rt['calendar_privacy'],[row for e in rows if (row:=cp.event_row(e,id))],uid,linked_person(hass,rt['data'],user))
                match=next((row for row in seen if row.get('uid')==p.get('uid') and row.get('recurrence_id')==p.get('recurrence_id','') and row['start']==expected.get('start')),None)
                if match is None or any(match.get(k)!=expected.get(k) for k in ('summary','start','end','description','location','rrule')):
                    connection.send_error(msg['id'],'conflict','Event changed. Reload before editing.'); return
                identity=cp.mutation_identity(p,match)
                if event is not None and identity[1]['recurrence_id'] and not identity[1]['recurrence_range']:
                    # A single occurrence is an exception, not a second recurrence series.
                    event.pop('rrule',None)
            async with rt['lock']:
                user=await allowed(ids,write=True)
                if user is None: return
                if entity_for(id) is not entity or not capabilities(entity,user).get(action):
                    connection.send_error(msg['id'],'unsupported','Calendar changed'); return
            # Do not retry an uncertain mutating request or hold the household lock over provider I/O.
            # Rules come first, so a hidden event is never visible in between, not even for a moment.
            pending=[]
            if event is not None:
                async with rt['lock']:
                    # Providers may change the event while saving it, so its day is noted before.
                    title=event.get('summary',''); day=cp.event_date(event['dtstart'])[:10]
                    pending=privacy.follow(rt['calendar_privacy'],id,match if action=='update' else None,title)
                    if action=='create' and p.get('hide'): pending=[privacy.clean_rule({'calendar':id,'title':title,'hide':p['hide']},uid,rt['data']['people'])]
                    if pending: await keep_rules({**rt['calendar_privacy'],'rules':[*rt['calendar_privacy']['rules'],*pending]})
            if action=='create': await entity.async_create_event(**event)
            elif action=='update': await entity.async_update_event(identity[0],event,**identity[1])
            else: await entity.async_delete_event(identity[0],**identity[1])
            # Some calendars only look again after minutes. The change is saved either way.
            with suppress(HomeAssistantError,TimeoutError):
                async with asyncio.timeout(15): await async_update_entity(hass,id)
            result={'saved':True}
            if pending:
                try:
                    async with asyncio.timeout(15): rows=await identified_events(hass,id,date.fromisoformat(day),date.fromisoformat(day)+timedelta(days=1),tz)
                except (HomeAssistantError,TimeoutError,ValueError,TypeError,AttributeError,OSError): rows=[]
                async with rt['lock']: await keep_rules(privacy.settle(rt['calendar_privacy'],pending,rows,day))
    except (ValueError,TypeError,OverflowError,UnicodeError,KeyError,OSError,TimeoutError,HomeAssistantError):
        connection.send_error(msg['id'],'calendar_error','Calendar request could not be completed. Refresh before retrying.'); return
    finally:
        slots.release(uid)
    async with rt['lock']:
        if await allowed(ids,write=action in ('create','update','delete')) is None: return
        if action=='read' and p.get('include_tasks') is True:
            from .planner import month_task_rows
            result['tasks']=month_task_rows(rt['data'],dt_util.now().date(),start,end)
        connection.send_result(msg['id'],result)


async def register_voice(hass,rt,entry):
    """Assist answers: meals, tasks, shopping list and 'X ist erledigt'. Optional; never blocks setup."""
    if 'conversation' not in hass.config.components:
        _LOGGER.debug('Assist not available; voice sentences skipped'); return
    from homeassistant.helpers.script import ScriptRunResult
    from homeassistant.helpers.trigger import async_initialize_triggers,async_validate_trigger_config
    def german(user_input): return voice.language(getattr(user_input,'language','') or hass.config.language or 'en')
    def slot(slots,key): return str(slots.get(key) or '').strip()
    def ready(): return hass.data.get(DOMAIN) is rt
    async def voice_identity(user_input):
        if not ready(): return None
        context=getattr(user_input,'context',None)
        uid=getattr(context,'user_id',None)
        user=await hass.auth.async_get_user(uid) if uid else None
        if not policy.valid_user(user): return None
        role=policy.profile_for(rt['policy'],user)
        if role['role'] in policy.RESTRICTED or role['managed'] or not role['others'] or rt['data'].get('settings',{}).get('password_hash'): return None
        return user
    def denied(user_input):
        return voice.connected_answer('denied',german(user_input))
    async def meals(user_input,result):
        async with rt['lock']:
            if not await voice_identity(user_input) or not preferences(rt['data'])['meals_enabled']: return denied(user_input)
            return voice.meals_answer(rt['data'],dt_util.now().date(),german(user_input))
    async def tasks(user_input,result):
        async with rt['lock']:
            if not await voice_identity(user_input): return denied(user_input)
            return voice.tasks_answer(rt['data'],dt_util.now().date(),german(user_input))
    async def person(user_input,result):
        async with rt['lock']:
            if not await voice_identity(user_input): return denied(user_input)
            return voice.person_answer(rt['data'],dt_util.now().date(),slot(result,'name'),german(user_input))
    async def shopping(user_input,result):
        async with rt['lock']:
            if not await voice_identity(user_input) or not preferences(rt['data'])['shopping_enabled']: return denied(user_input)
            return voice.shopping_answer(rt['data'],german(user_input))
    async def overview(user_input,result):
        async with rt['lock']:
            if not await voice_identity(user_input): return denied(user_input)
            report=connected_household.week_overview(rt['data'],dt_util.now().date())
            return voice.connected_answer('overview',german(user_input),n=sum(x['open_tasks'] for x in report['days']))
    async def complete(user_input,result):
        conversation_id=getattr(user_input,'conversation_id',None)
        spoken=slot(result,'task')[:120]
        async with rt['lock']:
            user=await voice_identity(user_input)
            if not user or not isinstance(conversation_id,str) or not conversation_id: return denied(user_input)
            row=voice.unique_today_task(rt['data'],dt_util.now().date(),spoken)
            if not row: return voice.connected_answer('stale',german(user_input))
            rid=row['id']
        try:
            preview=await hass.services.async_call(DOMAIN,'connected_preview',{'task_id':rid},blocking=True,return_response=True,context=user_input.context)
        except HomeAssistantError: return voice.connected_answer('stale',german(user_input))
        async with rt['lock']:
            if not await voice_identity(user_input): return denied(user_input)
            pending=rt.setdefault('voice_previews',{})
            now=monotonic()
            for key in list(pending):
                if pending[key][0]<=now: del pending[key]
            if len(pending)>=100: return voice.connected_answer('stale',german(user_input))
            pending[(user.id,conversation_id)]=(now+120,preview['confirmation_token'],preview['name'],preview['date'])
        return voice.connected_answer('preview',german(user_input),name=preview['name'],date=preview['date'])
    async def confirm(user_input,result):
        conversation_id=getattr(user_input,'conversation_id',None)
        async with rt['lock']:
            user=await voice_identity(user_input)
            if not user or not isinstance(conversation_id,str) or not conversation_id: return denied(user_input)
            record=rt.get('voice_previews',{}).pop((user.id,conversation_id),None)
            if not record or record[0]<=monotonic(): return voice.connected_answer('stale',german(user_input))
        try:
            await hass.services.async_call(DOMAIN,'connected_confirm',{'confirmation_token':record[1],'confirmed':True},blocking=True,return_response=True,context=user_input.context)
        except HomeAssistantError: return voice.connected_answer('stale',german(user_input))
        return voice.completed_answer({'name':record[2]},record[2],german(user_input))
    def answering(handler):
        # The same sentence trigger that automations use. It hands over plain data, so the caller is put together again.
        async def action(variables,context=None):
            trigger=variables['trigger']; said=trigger['user_input']; who=said.get('context') or {}
            user_input=SimpleNamespace(language=said.get('language'),conversation_id=said.get('conversation_id'),
                                       context=Context(id=who.get('id'),user_id=who.get('user_id'),parent_id=who.get('parent_id')))
            return ScriptRunResult(await handler(user_input,trigger.get('slots') or {}),None,{})
        return action
    try:
        for key,handler in (('meals',meals),('tasks',tasks),('person',person),('shopping',shopping),('overview',overview),('confirm',confirm),('complete',complete)):
            config=await async_validate_trigger_config(hass,[{'platform':'conversation','command':voice.SENTENCES[key]}])
            remove=await async_initialize_triggers(hass,config,answering(handler),DOMAIN,'Alltagshub',_LOGGER.log)
            if remove: entry.async_on_unload(remove)
    except Exception:  # noqa: BLE001 - Assist is optional; the integration works without it
        _LOGGER.warning('Alltagshub voice sentences not registered',exc_info=True)


@websocket_api.websocket_command({'type':'haushalt_planer/wall',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_wall(hass,connection,msg):
    """Wall tablet child lock: status, verify and (admins) set or remove the PIN."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    profile=await authorize(hass,rt,connection,msg,'wall')
    if profile is None: return
    p=msg['payload']; action=p.get('action'); user=connection.user.id; guard=rt['pin_guard']
    stored=rt['data'].get('settings',{}).get('wall_pin_hash','')
    if action=='status':
        connection.send_result(msg['id'],{'pin':bool(stored),'wait':guard.blocked_for(user)}); return
    if action=='verify':
        if not stored: connection.send_result(msg['id'],{'ok':True}); return
        wait=guard.blocked_for(user)
        if wait: connection.send_result(msg['id'],{'ok':False,'wait':wait}); return
        ok=await hass.async_add_executor_job(check_pin,p.get('pin'),stored)
        guard.record(user,ok)
        connection.send_result(msg['id'],{'ok':ok,'wait':guard.blocked_for(user)}); return
    if action in ('privacy_verify','kiosk_login','wall_logout','kiosk_pin_set','kiosk_pin_status','kiosk_audit'):
        try:
            sessions=rt['wall_sessions']; scope=p.get('profile','')
            if action=='wall_logout':
                sessions.revoke(p.get('lease'),user,msg.get('session')); connection.send_result(msg['id'],{'ok':True}); return
            if action in ('kiosk_pin_set','kiosk_pin_status','kiosk_audit'):
                if not connection.user.is_admin or not rt['access'].allowed(connection.user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise PermissionError()
                if action=='kiosk_audit':
                    connection.send_result(msg['id'],{'events':list(rt['data'].get('settings',{}).get('wall_kiosk_audit',[]))[-100:]}); return
                person=p.get('person')
                if not isinstance(person,str) or not any(x['id']==person for x in rt['data']['people']): raise ValueError()
                if action=='kiosk_pin_status':
                    connection.send_result(msg['id'],{'configured':bool(kiosk_pin(rt['data'],person))}); return
                pin=clean_pin(p.get('pin','')); value=await hass.async_add_executor_job(hash_pin,pin) if pin else ''
                def mutate(data,today):
                    if not any(x['id']==person for x in data['people']): raise ValueError()
                    hashes=data.setdefault('settings',{}).setdefault('wall_kiosk_pins',{})
                    if value: hashes[person]=value
                    else: hashes.pop(person,None)
                await rt['apply'](mutate,'app')
                connection.send_result(msg['id'],{'configured':bool(value)}); return
            options=wall_options(rt['data'],scope); kind='privacy' if action=='privacy_verify' else 'kiosk'
            person=p.get('person','') if kind=='kiosk' else ''
            if kind=='privacy' and options['privacy']!='locked' or kind=='kiosk' and not options['kiosk']: raise PermissionError()
            expected=stored if kind=='privacy' else kiosk_pin(rt['data'],person)
            quick=kind=='kiosk' and not expected and options.get('kiosk_quick') is True and any(x['id']==person for x in rt['data']['people'])
            wait=0 if quick else guard.blocked_for(user)
            if wait: connection.send_result(msg['id'],{'ok':False,'wait':wait}); return
            ok=quick or bool(expected) and await hass.async_add_executor_job(check_pin,p.get('pin'),expected)
            if not quick: guard.record(user,ok)
            if not ok: connection.send_result(msg['id'],{'ok':False,'wait':guard.blocked_for(user)}); return
            if await authorize(hass,rt,connection,msg,'wall') is None: return
            current=rt['data'].get('settings',{}).get('wall_pin_hash','') if kind=='privacy' else kiosk_pin(rt['data'],person)
            if expected!=current or wall_options(rt['data'],scope)!=options: raise PermissionError()
            lease=sessions.issue(user,msg.get('session'),scope,kind,person,expected,options['idle_lock']*60)
            connection.send_result(msg['id'],{'ok':True,'lease':lease,'seconds':options['idle_lock']*60}); return
        except (ValueError,TypeError,KeyError,PermissionError): connection.send_error(msg['id'],'unauthorized','Wall action unavailable'); return
    if action in ('secret_set','secret_clear','secret_read'):
        try:
            scope=p.get('profile',''); aid=p.get('id'); entry=action_lookup(rt['data'],scope,aid)
            if entry is None or entry['kind'] not in ('private','wifi_local'): raise ValueError('Aktion nicht verfügbar.')
            key=action_key(scope,aid)
            if action!='secret_read':
                if not connection.user.is_admin or not rt['access'].allowed(connection.user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise PermissionError('Not authorized')
                secret=clean_secret(entry['kind'],p.get('secret')) if action=='secret_set' else None
                def mutate(data,today):
                    current=action_lookup(data,scope,aid)
                    if not current or current['kind']!=entry['kind']: raise ValueError('Aktion nicht verfügbar.')
                    secrets=data.setdefault('settings',{}).setdefault('wall_action_secrets',{})
                    if secret is None: secrets.pop(key,None)
                    else: secrets[key]={'kind':entry['kind'],'value':secret}
                await rt['apply'](mutate,'app')
                connection.send_result(msg['id'],{'saved':secret is not None}); return
            if entry['kind']=='private' and not connection.user.is_admin: raise PermissionError('Not authorized')
            if not stored: raise PermissionError('PIN erforderlich.')
            wait=guard.blocked_for(user)
            if wait: connection.send_result(msg['id'],{'ok':False,'wait':wait}); return
            ok=await hass.async_add_executor_job(check_pin,p.get('pin'),stored)
            guard.record(user,ok)
            if not ok: connection.send_result(msg['id'],{'ok':False,'wait':guard.blocked_for(user)}); return
            if await authorize(hass,rt,connection,msg,'wall') is None: return
            current=action_lookup(rt['data'],scope,aid)
            if not current or current['kind']!=entry['kind'] or rt['data'].get('settings',{}).get('wall_pin_hash','')!=stored: raise PermissionError('Not authorized')
            item=rt['data'].get('settings',{}).get('wall_action_secrets',{}).get(key)
            if not item or item.get('kind')!=entry['kind']: raise ValueError('Inhalt nicht hinterlegt.')
            response=await hass.async_add_executor_job(action_response,entry['kind'],item['value'])
            if await authorize(hass,rt,connection,msg,'wall') is None: return
            if rt['data'].get('settings',{}).get('wall_pin_hash','')!=stored or rt['data'].get('settings',{}).get('wall_action_secrets',{}).get(key)!=item or action_lookup(rt['data'],scope,aid)!=current: raise PermissionError('Not authorized')
            connection.send_result(msg['id'],{'ok':True,**response}); return
        except PermissionError: connection.send_error(msg['id'],'unauthorized','Not authorized'); return
        except (ValueError,TypeError,KeyError): connection.send_error(msg['id'],'invalid_input','Geschützte Aktion nicht verfügbar.'); return
    if action=='address_qr':
        # The address of a display as a picture, so that nobody has to type it on the tablet.
        if not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Not authorized'); return
        try: qr=await hass.async_add_executor_job(address_qr,p.get('url'))
        except ValueError: connection.send_error(msg['id'],'invalid_input','Ungültige Adresse.'); return
        connection.send_result(msg['id'],{'qr':qr}); return
    if action in ('background_list','background_read','background_add','background_delete'):
        store=rt['wall_backgrounds']
        try:
            if action=='background_read':
                if not connection.user.is_admin and (not isinstance(p.get('id'),str) or p['id'] not in used_backgrounds(rt['data'].get('settings',{}))): raise PermissionError()
                result={'image':await hass.async_add_executor_job(store.read,p.get('id'))}
            else:
                if not connection.user.is_admin or not rt['access'].allowed(connection.user,p.get('token'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise PermissionError()
                async with rt['wall_background_lock']:
                    added=await hass.async_add_executor_job(store.add,p.get('image')) if action=='background_add' else ''
                    if action=='background_delete':
                        if not isinstance(p.get('id'),str): raise BackgroundError('image_missing')
                        if p.get('id') in used_backgrounds(rt['data'].get('settings',{})): raise BackgroundError('image_in_use')
                        await hass.async_add_executor_job(store.remove,p.get('id'))
                    result={'items':await hass.async_add_executor_job(store.list),**({'id':added} if added else {})}
            connection.send_result(msg['id'],result); return
        except PermissionError: connection.send_error(msg['id'],'unauthorized','Not authorized'); return
        except BackgroundError as err: connection.send_error(msg['id'],err.code,'Wall background unavailable'); return
        except OSError: connection.send_error(msg['id'],'storage_full','Wall background unavailable'); return
    if action=='set':
        if not connection.user.is_admin: connection.send_error(msg['id'],'unauthorized','Nur Administratoren dürfen die PIN ändern.'); return
        try: pin=clean_pin(p.get('pin',''))
        except ValueError as err: connection.send_error(msg['id'],'invalid_input',str(err)); return
        value=await hass.async_add_executor_job(hash_pin,pin) if pin else ''
        def mutate(data,today): data.setdefault('settings',{})['wall_pin_hash']=value
        await rt['apply'](mutate,'app')
        connection.send_result(msg['id'],{'pin':bool(value)}); return
    connection.send_error(msg['id'],'invalid_input','Unbekannte Aktion.')


@websocket_api.websocket_command({'type':'haushalt_planer/import',vol.Optional('session'):str,'payload':dict})
@websocket_api.async_response
async def ws_import(hass,connection,msg):
    """Bring data over: HA to-do lists and pasted lines into the shopping list, Mealie recipes into the library."""
    rt=hass.data.get(DOMAIN)
    if not rt: connection.send_error(msg['id'],'not_ready','Integration nicht eingerichtet.'); return
    profile=await authorize(hass,rt,connection,msg,'import')
    if profile is None: return
    p=msg['payload']; source=p.get('source')
    try:
        if source in ('todo','text'):
            if not preferences(rt['data'])['shopping_enabled']: raise ValueError('Einkaufsliste ist deaktiviert.')
            list_id=p.get('list_id','') if isinstance(p.get('list_id',''),str) else ''
            if source=='text':
                text=p.get('text')
                if not isinstance(text,str) or len(text)>20000: raise ValueError('Text zu lang.')
                lines=text.splitlines()
            else:
                entity=p.get('entity')
                if not isinstance(entity,str) or not entity.startswith('todo.') or entity.startswith('todo.alltagshub_') or hass.states.get(entity) is None: raise ValueError('Liste nicht verfügbar.')
                user=await hass.auth.async_get_user(connection.user.id)
                if not user.permissions.check_entity(entity,POLICY_READ): raise ValueError('Liste nicht verfügbar.')
                response=await hass.services.async_call('todo','get_items',{'entity_id':entity,'status':'needs_action'},blocking=True,return_response=True,context=Context(user_id=connection.user.id))
                lines=[x.get('summary','') for x in (response or {}).get(entity,{}).get('items',[]) if isinstance(x,dict)]
            rows=shopping_rows(lines,list_id)
            before=len([x for x in rt['data'].get('shopping',[]) if not x.get('done')])
            def mutate(data,today):
                change_shopping(data,{'action':'shopping_add_many','items':rows})
                return len([x for x in data.get('shopping',[]) if not x.get('done')])-before
            added=await rt['apply'](mutate,'import')
            connection.send_result(msg['id'],{'added':added,'found':len(rows)}); return
        if source=='move':
            if not connection.user.is_admin: raise ValueError('Nur Administratoren dürfen Daten übernehmen.')
            if not rt['access'].allowed(connection.user,p.get('unlock'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise ValueError('Einstellungen sind gesperrt.')
            action=p.get('action')
            if action not in ('preview','apply'): raise ValueError('Ungültige Auswahl.')
            entities={s.attributes['user_id']:s.entity_id for s in hass.states.async_all('person') if s.attributes.get('user_id')}
            names={u.id:u.name for u in await hass.auth.async_get_users() if not u.system_generated and u.is_active and u.name}
            names.update({u:hass.states.get(e).name for u,e in entities.items()})
            now=dt_util.now(); found=await hass.async_add_executor_job(moving.read,p.get('files'),names,now.tzinfo,now.date())
            if action=='preview':
                connection.send_result(msg['id'],await hass.async_add_executor_job(moving.preview,deepcopy(rt['data']),found,entities)); return
            if p.get('confirmed') is not True: raise ValueError('Bestätigung fehlt.')
            async def guard():
                user=await hass.auth.async_get_user(connection.user.id)
                if not policy.valid_user(user) or not user.is_admin: raise ValueError('Nur Administratoren dürfen Daten übernehmen.')
            def bring(data,today): return moving.move(data,found,p,entities,today,connection.user.id,lambda:uuid4().hex,'de' if p.get('language')=='de' else 'en')
            connection.send_result(msg['id'],await rt['apply'](bring,'import',guard=guard,in_executor=True)); return
        if source in MODULES and p.get('action') in ('status','connect','configure','run','disconnect'):
            # The lasting connection. The key goes in once and never comes back out.
            if not connection.user.is_admin: raise ValueError('Administrator erforderlich.')
            links=rt['connections']; action=p['action']
            if action!='status':
                if not rt['access'].allowed(connection.user,p.get('unlock'),bool(rt['data'].get('settings',{}).get('password_hash'))): raise ValueError('Einstellungen sind gesperrt.')
                if links.locks[source].locked(): raise ValueError('Der Abgleich läuft gerade. Bitte gleich noch einmal versuchen.')
                if action!='disconnect' and not preferences(rt['data'])[MODULES[source]]: raise ValueError('Dieser Bereich ist ausgeschaltet.')
                if action=='connect': await links.connect(source,clean_connection(source,p,connection.user.id))
                elif action=='configure': await links.configure(source,clean_options(source,p))
                elif action=='disconnect': await links.disconnect(source)
                if action in ('connect','run'):
                    # A first sync can take minutes. The page asks for the state while it runs.
                    hass.async_create_background_task(links.run(source,force=True),'alltagshub '+source)
                    await asyncio.sleep(0)
            connection.send_result(msg['id'],links.status(source)); return
        if source=='grocy':
            if not connection.user.is_admin or not preferences(rt['data'])['pantry_enabled']: raise ValueError('Administrator and pantry module required')
            action=p.get('action')
            if action=='preview':
                if p.get('confirmed') is not True: raise ValueError('Explicit connection consent required')
                from homeassistant.helpers.aiohttp_client import async_get_clientsession
                try: stock=await asyncio.wait_for(grocy_import.read_stock(async_get_clientsession(hass),p.get('url'),p.get('token')),timeout=90)
                except asyncio.TimeoutError: raise ServerError('unreachable') from None
                namespace,failed=stock['namespace'],stock['failed']; incoming=[(x['source'],x['value']) for x in stock['lots']]
                async with rt['lock']:
                    if await authorize(hass,rt,connection,msg,'import') is None: return
                    if not preferences(rt['data'])['pantry_enabled']: raise ValueError('Pantry disabled')
                    report=await hass.async_add_executor_job(grocy_import.sync_stock,deepcopy(rt['data']),incoming,namespace)
                    # What a lasting connection would do. Its first run links what is already here.
                    trial=deepcopy(rt['data']); grocy_import.forget_amounts(trial)
                    connect=await hass.async_add_executor_job(grocy_import.merge_stock,trial,stock,dt_util.now().date())
                    previews=rt.setdefault('grocy_previews',{})
                    now=monotonic()
                    for key in list(previews):
                        if previews[key][0]<=now: del previews[key]
                    if len(previews)>=5: raise ValueError('Too many pending imports')
                    ticket=uuid4().hex;previews[ticket]=(now+300,connection.user.id,rt['data']['revision'],namespace,incoming)
                    connection.send_result(msg['id'],{'ticket':ticket,'report':report,'connect':connect,'failed':failed,'found':len(incoming)});return
            if action!='apply' or p.get('confirmed') is not True: raise ValueError('Explicit import confirmation required')
            async with rt['lock']:
                if await authorize(hass,rt,connection,msg,'import') is None: return
                ticket=p.get('ticket')
                if not isinstance(ticket,str): raise ValueError('Invalid import ticket')
                preview=rt.get('grocy_previews',{}).get(ticket)
                if not preview or preview[0]<=monotonic() or preview[1]!=connection.user.id or preview[2]!=rt['data']['revision']: raise ValueError('Import preview expired or changed')
                previous=rt['data'];updated=deepcopy(previous)
                if not preferences(updated)['pantry_enabled']: raise ValueError('Pantry disabled')
                report=await hass.async_add_executor_job(grocy_import.sync_stock,updated,preview[4],preview[3]);connected_household.record_audit(updated,'grocy_import',connection.user.id,dt_util.now());updated['revision']+=1
                await rt['store'].async_save(updated);rt['data']=updated
                del rt['grocy_previews'][ticket];publish_metrics(hass,rt)
            fire_changes(hass,previous,updated,'import')
            connection.send_result(msg['id'],report);return
        if source=='tandoor':
            if not connection.user.is_admin or not preferences(rt['data'])['recipes_enabled']: raise ValueError('Administrator and recipe module required')
            action=p.get('action')
            if action=='preview':
                if p.get('confirmed') is not True: raise ValueError('Explicit connection consent required')
                from homeassistant.helpers.aiohttp_client import async_get_clientsession
                try: found=await asyncio.wait_for(tandoor_sync.fetch_recipes(async_get_clientsession(hass),p.get('url'),p.get('token')),timeout=300)
                except asyncio.TimeoutError: raise ServerError('unreachable') from None
                incoming,failed=found['incoming'],found['failed']
                async with rt['lock']:
                    if await authorize(hass,rt,connection,msg,'import') is None: return
                    if not preferences(rt['data'])['recipes_enabled']: raise ValueError('Recipe module disabled')
                    candidate=deepcopy(rt['data']); baseline=tandoor_sync.adopt(candidate,rt['data'].get('tandoor_baseline',{}),incoming)
                    _,report=await hass.async_add_executor_job(mealie_sync.sync_recipes,candidate,incoming,baseline)
                    previews=rt.setdefault('tandoor_previews',{})
                    now=monotonic()
                    for key in list(previews):
                        if previews[key][0]<=now: del previews[key]
                    if len(previews)>=5: raise ValueError('Too many pending imports')
                    ticket=uuid4().hex;previews[ticket]=(now+300,connection.user.id,rt['data']['revision'],incoming)
                    connection.send_result(msg['id'],{'ticket':ticket,'report':report,'failed':failed,'found':len(incoming)});return
            if action!='apply' or p.get('confirmed') is not True: raise ValueError('Explicit import confirmation required')
            async with rt['lock']:
                if await authorize(hass,rt,connection,msg,'import') is None: return
                ticket=p.get('ticket')
                if not isinstance(ticket,str): raise ValueError('Invalid import ticket')
                preview=rt.get('tandoor_previews',{}).get(ticket)
                if not preview or preview[0]<=monotonic() or preview[1]!=connection.user.id or preview[2]!=rt['data']['revision']: raise ValueError('Import preview expired or changed')
                previous=rt['data'];updated=deepcopy(previous)
                if not preferences(updated)['recipes_enabled']: raise ValueError('Recipe module disabled')
                baseline,report=await hass.async_add_executor_job(mealie_sync.sync_recipes,updated,preview[3],tandoor_sync.adopt(updated,updated.get('tandoor_baseline',{}),preview[3]))
                updated['tandoor_baseline']=baseline;connected_household.record_audit(updated,'tandoor_import',connection.user.id,dt_util.now());updated['revision']+=1
                await rt['store'].async_save(updated);rt['data']=updated
                del rt['tandoor_previews'][ticket];publish_metrics(hass,rt)
            fire_changes(hass,previous,updated,'import')
            connection.send_result(msg['id'],report);return
        if source=='mealie_sync':
            if not connection.user.is_admin: raise ValueError('Administrator required')
            action=p.get('action')
            if action=='status': connection.send_result(msg['id'],mealie_sync.public_status(rt['mealie_config']));return
            if action=='run':
                if await authorize(hass,rt,connection,msg,'import') is None: return
                result=await rt['run_mealie_sync'](dt_util.now(),True)
                connection.send_result(msg['id'],result);return
            if action not in ('configure','disable'): raise ValueError('Invalid sync action')
            if rt['mealie_lock'].locked(): raise ValueError('Sync running; retry after completion')
            async with rt['mealie_lock']:
                if await authorize(hass,rt,connection,msg,'import') is None: return
                if action=='disable': cfg={}
                else:
                    cfg=mealie_sync.clean_config(p,connection.user.id)
                    old=rt['mealie_config']
                    if old.get('url')==cfg['url']: cfg.update(baseline=old.get('baseline',{}))
                await rt['mealie_store'].async_save(cfg);rt['mealie_config']=cfg
                connection.send_result(msg['id'],mealie_sync.public_status(cfg));return
        if source=='mealie':
            if not connection.user.is_admin: raise ValueError('Nur Administratoren dürfen Rezepte importieren.')
            if not preferences(rt['data'])['recipes_enabled']: raise ValueError('Rezeptverwaltung ist deaktiviert.')
            base=clean_base_url(p.get('url')); token=clean_token(p.get('token'))
            keep_images=p.get('keep_images',False)
            if type(keep_images) is not bool: raise ValueError('Invalid photo option')
            from homeassistant.helpers.aiohttp_client import async_get_clientsession
            session=async_get_clientsession(hass); headers={'Authorization':'Bearer '+token,'Accept':'application/json'}
            async def fetch(path):
                async with session.get(base+path,headers=headers,timeout=ClientTimeout(total=20),allow_redirects=False) as res:
                    if res.status in (401,403): raise ValueError('Mealie hat den Token abgelehnt.')
                    if res.status!=200: raise ValueError(f'Mealie antwortet mit Status {res.status}.')
                    raw=bytearray()
                    async for chunk in res.content.iter_chunked(16384):
                        raw.extend(chunk)
                        if len(raw)>4*1024*1024: raise ValueError('Mealie response too large')
                    return await hass.async_add_executor_job(json.loads,raw)
            async def photo(raw):
                path=mealie_image_path(raw)
                if not path: return ''
                try:
                    async with session.get(base+path,headers={**headers,'Accept':'image/webp,image/jpeg,image/png','Accept-Encoding':'identity'},timeout=ClientTimeout(total=12),allow_redirects=False) as res:
                        if res.status!=200 or res.content_type not in ('image/webp','image/jpeg','image/png') or res.headers.get('Content-Encoding','identity').lower()!='identity':
                            return ''
                        if res.content_length is not None and res.content_length>MAX_MEALIE_IMAGE: return ''
                        raw_bytes=bytearray()
                        async for chunk in res.content.iter_chunked(16384):
                            raw_bytes.extend(chunk)
                            if len(raw_bytes)>MAX_MEALIE_IMAGE: return ''
                    return await hass.async_add_executor_job(normalize_image,bytes(raw_bytes))
                except (ClientError,asyncio.TimeoutError):
                    return ''
            slugs=[]; page=1
            try:
                while len(slugs)<MAX_MEALIE and page<=20:
                    listing=await fetch(f'/api/recipes?page={page}&perPage=50')
                    rows=listing.get('items',[]) if isinstance(listing,dict) else []
                    slugs+=[x.get('slug') for x in rows if isinstance(x,dict) and isinstance(x.get('slug'),str)]
                    if not rows or page>=int(listing.get('total_pages') or listing.get('totalPages') or 1): break
                    page+=1
                incoming=[]; failed=0; photos={}; photo_bytes=0; unavailable=0
                existing_covers={r.get('mela_id') for r in rt['data'].get('recipes',[]) if r.get('images')}
                for slug in list(dict.fromkeys(slugs))[:MAX_MEALIE]:
                    try:
                        raw=await fetch('/api/recipes/'+quote(slug,safe=''))
                        mapped=await hass.async_add_executor_job(mealie_recipe,raw); incoming.append(mapped)
                    except (ValueError,TypeError):
                        failed+=1; continue
                    source_id=mapped[0]
                    if keep_images and source_id not in existing_covers and source_id not in photos:
                        if photo_bytes>=MAX_MEALIE_PHOTOS:
                            unavailable+=1; continue
                        encoded=await photo(raw)
                        if encoded and photo_bytes+len(encoded)<=MAX_MEALIE_PHOTOS:
                            photos[source_id]=encoded; photo_bytes+=len(encoded)
                        else: unavailable+=1
            except (ClientError,asyncio.TimeoutError,json.JSONDecodeError) as err: raise ValueError('Mealie ist nicht erreichbar.') from err
            if await authorize(hass,rt,connection,msg,'import') is None: return
            def mutate(data,today):
                if not preferences(data)['recipes_enabled']: raise ValueError('Rezeptverwaltung ist deaktiviert.')
                return add_recipes(data,incoming,lambda:uuid4().hex,rt['media'] if keep_images else None,photos if keep_images else None)
            report=await rt['apply'](mutate,'import',keep_images,in_executor=True)
            if keep_images: report['images_unavailable']=unavailable
            connection.send_result(msg['id'],{**report,'failed':failed,'found':len(set(slugs[:MAX_MEALIE]))}); return
        raise ValueError('Unbekannte Quelle.')
    except (ValueError,TypeError,HomeAssistantError) as err:
        connection.send_error(msg['id'],'invalid_input',str(err))
