"""Portable, versioned Alltagshub ZIP backups. Never extracts arbitrary paths."""
import base64, hashlib, io, json, math, shutil, tempfile, zipfile
from copy import deepcopy
from datetime import date, datetime, timedelta
from time import monotonic
from uuid import uuid4
from PIL import Image
from .planner import clean, clean_preferences, initial, ensure, clean_priority, clean_checklist, clean_project, clean_avatar
from .rooms import clean_rooms, assign_rooms, task_room_fields
from .shopping import clean_item,clean_completed_lists
from .pantry import clean_stock, amount, UNITS
from .household_sources import FACTS
from . import store_pictures,item_pictures
from .kitchen_catalog import clean_list, clean_store, barcode, clean_price_history
from .recipes import clean_recipe
from .recipe_library import clean_cookbook,clean_ratings
from .kitchen_foods import clean_food,validate_foods
from .meals import clean_diners,clean_servings, SLOTS,batch_fields,validate_batches
from .maintenance import clean_entry, counter_number
from .organization import clean_inventory,clean_reminder
from .rewards import clean_reward_shop,restore_reward_requests
from .recipe_media import REF

LIMIT=1280*1024*1024
JSON_LIMIT=128*1024*1024
BLOCK=256*1024
EXTRA={'all':('progress_preferences','year_tally','year_counts','points_reset','missions','progress_activity','progress_awards','shopping_completed_lists','child_reward_requests','device_records','work_files','work_bundles','shopping_lists','shopping_stores','store_pictures','item_pictures','shopping_waiting','shopping_products','shopping_spend','shopping_budget','pantry_history','pantry_monthly','meal_templates','recipe_cookbooks','kitchen_foods','inventory','household_reminders','vehicles','fuelings','vehicle_services','pets','timetables','kitty','bookings','polls','board','moves','trips'),'shopping':('shopping_lists','shopping_stores','store_pictures','item_pictures','shopping_waiting','shopping_products','shopping_spend','shopping_budget'),'pantry':('pantry_history','pantry_monthly'),'kitchen':('meal_templates','recipe_cookbooks'),'maintenance':(),'avatars':()}
SCOPES={'all':('people','tasks','rooms','weeks','shopping','pantry','recipes','meals','maintenance','settings','xp_archive','reward_shop'),
        'shopping':('shopping',),'pantry':('pantry',),'kitchen':('recipes','meals'),'maintenance':('maintenance',),'avatars':('avatars',)}
def check(ok):
    if not ok: raise ValueError('Ungültige oder nicht unterstützte Alltagshub-Sicherung.')
def txt(v,n=200,required=False):
    check(isinstance(v,str) and len(v)<=n and (not required or bool(v.strip())))
    return v
def integer(v,a,b):
    check(type(v) is int and a<=v<=b); return v
def flag(v):
    check(type(v) is bool); return v
def day(v):
    d=date.fromisoformat(txt(v,10)); check(d.isoformat()==v and 1900<=d.year<=2200); return d
def shopping_row(rid,x):
    result={'id':rid,**clean_item(x),'done':flag(x['done'])}
    if 'ingredient_week' in x or 'ingredient_unit' in x:
        week=day(x.get('ingredient_week'))
        unit=x.get('ingredient_unit')
        check(unit in ('g','ml','piece'))
        result.update(ingredient_week=week.isoformat(),ingredient_unit=unit)
    if result.get('repeat')=='recurring' and result['done'] and 'repeat_from' in x: result['repeat_from']=day(x['repeat_from']).isoformat()
    return result
def rows(v,n):
    check(isinstance(v,list) and len(v)<=n and all(isinstance(x,dict) for x in v))
    return v
def identified(v,n):
    seen=set()
    for x in rows(v,n):
        rid=txt(x.get('id'),240,True); check(rid not in seen); seen.add(rid)
        yield rid,x
def refs(data):
    return {s for r in data.get('recipes',[]) for s in r['images'] if REF.fullmatch(s)}
def export_data(data,scope):
    check(scope in SCOPES)
    if scope=='avatars':
        return {'avatars':[{'id':p['id'],'avatar':clean_avatar(p.get('avatar',''))} for p in data.get('people',[]) if p.get('avatar')]}
    result={k:deepcopy(data.get(k,{} if k in ('weeks','settings','xp_archive','reward_shop') else [])) for k in SCOPES[scope]}
    for key in EXTRA[scope]:
        if key in data: result[key]=deepcopy(data[key])
    if 'work_files' in result:
        kept={row['id'] for group in result.get('weeks',{}).values() for row in group}
        result['work_files']={key:files for key,files in result['work_files'].items() if key in kept and files}
    if 'settings' in result:
        result['settings']=clean_preferences(result['settings'])
        # Private records have a separate, owner-scoped export/restore path.
        for key in ('family_enabled','finance_enabled','ai_enabled','ai_text_entity','ai_image_entity'): result['settings'].pop(key,None)
    return result
def summary(data):
    return {k:sum(len(v) for v in x.values()) if k=='weeks' else len(x) for k,x in data.items() if k!='settings'}
def create_archive(data,scope,media,file):
    payload=export_data(data,scope)
    raw=json.dumps({'format':'alltagshub','schema':1,'scope':scope,'data':payload},ensure_ascii=False,allow_nan=False).encode()
    check(len(raw)<=JSON_LIMIT)
    image_paths=[media.file(ref) for ref in refs(payload)]
    check(all(p.is_file() and p.stat().st_size<=1536*1024 for p in image_paths))
    estimate=len(raw)+sum(p.stat().st_size for p in image_paths)+2*1024*1024
    check(estimate<=LIMIT and shutil.disk_usage(media.path).free>estimate+128*1024*1024)
    with zipfile.ZipFile(file,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3,allowZip64=True) as z:
        z.writestr('alltagshub.json',raw)
        for ref in sorted(refs(payload)):
            p=media.file(ref); check(p.is_file() and p.stat().st_size<=1536*1024)
            z.write(p,'media/'+ref[6:]+'.jpg',compress_type=zipfile.ZIP_STORED)
    check(file.tell()<=LIMIT)
    return file.tell()
def carry_marks(out,data,current):
    """What was already sent stays sent, what is still to come stays due.

    Known are the backup and, when it returns to the same household, what went out since then."""
    def rows(source,key,inner=''):
        found=(source.get(key) or ({} if inner else []))
        found=found.get(inner,[]) if inner and isinstance(found,dict) else found
        return {x['id']:x for x in found if isinstance(x,dict) and isinstance(x.get('id'),str)} if isinstance(found,list) else {}
    known=[data,current]
    for key,inner,allowed in (('trips','rows',('early','start')),('polls','',('new','last','result'))):
        for old in (rows(x,key,inner) for x in known if key in data):
            for rid,row in rows(out,key,inner).items():
                before=old.get(rid,{}); told=before.get('told',[]) if all(before.get(k)==row.get(k) for k in ('start','until')) else []; check(isinstance(told,list))
                row['told']=[x for x in allowed if x in row['told'] or x in told]
                for part,same,marks in (('pays',('due',),('early','due','late','back')),('rentals',('start','end','start_at','end_at'),('start','end'))) if key=='trips' else ():
                    was={x['id']:x for x in before.get(part,[])} if isinstance(before.get(part,[]),list) else {}
                    for x in row.get(part,[]):
                        y=was.get(x['id'],{}); x['told']=[m for m in marks if m in x['told'] or m in y.get('told',[]) and all(y.get(k)==x.get(k) for k in same)]
    if 'bookings' in data:
        for old in (rows(x,'bookings','rows') for x in known):
            for rid,row in rows(out,'bookings','rows').items():
                # Moved to another time since the backup: that one was not announced yet.
                if old.get(rid,{}).get('sent') is True and old[rid].get('start')==row['start']: row['sent']=True
    for key in ('pets','timetables'):
        if key not in data: continue
        for old in (rows(x,key) for x in known):
            for rid,row in rows(out,key).items():
                sent=old.get(rid,{}).get('sent',{}); check(isinstance(sent,dict) and len(sent)<=5000)
                row['sent']={**row['sent'],**{txt(k,300,True):day(v).isoformat() for k,v in sent.items()}}

def validated(data,scope,current,today):
    check(isinstance(data,dict))
    expected=set(SCOPES[scope])
    base=set(data)-set(EXTRA[scope])
    legacy=scope=='all' and base in (expected-{'reward_shop'},expected-{'xp_archive'},expected-{'xp_archive','reward_shop'})
    check(base==expected or legacy)
    out=deepcopy(current) if scope!='all' else initial()
    if scope=='avatars':
        people={p['id']:p for p in out.get('people',[])}
        for rid,row in identified(data['avatars'],100):
            check(set(row)=={'id','avatar'} and rid in people and bool(row['avatar']))
            people[rid]['avatar']=clean_avatar(row['avatar'])
        out['revision']=current['revision']+1
        return out
    if scope=='all':
        out['rooms']=clean_rooms(data['rooms'])
        pp,tt=clean(data['people'],assign_rooms(data['tasks'],out['rooms']),today)
        # Imported links cannot silently resume side effects.
        for p in pp: p['reminder']['enabled']=False; p['calendar']={}
        for t in tt:
            if 'device' in t: t['device']={}
            if 'create_trigger' in t: t['create_trigger']={}
        out.update(people=pp,tasks=tt)
        out['settings']={**clean_preferences(data['settings']),'password_hash':current.get('settings',{}).get('password_hash',''),'wall_pin_hash':current.get('settings',{}).get('wall_pin_hash','')}
        out['settings'].update(recall_recipient='',receipt_ai=False,recalls_enabled=False,forecast_entity='',warning_entities=[])
        if current.get('settings',{}).get('meal_calendar'): out['settings']['meal_calendar']=current['settings']['meal_calendar']
        check(isinstance(data['weeks'],dict) and len(data['weeks'])<=600)
        seen=set()
        for week,items in data['weeks'].items():
            start=day(week); check(start.weekday()==0)
            cleanrows=[]
            for rid,x in identified(items,700):
                # Private records belong to the separate account store. Never
                # strip their privacy marker and turn them into shared tasks.
                check(not x.get('private') and x.get('visibility') not in ('private','confidential'))
                check(rid not in seen); seen.add(rid)
                check(start<=day(x['date'])<=start+timedelta(days=6))
                row={k:txt(x.get(k,''),4000 if k=='description' else 240,k in ('id','task','name')) for k in ('id','task','name','description','room_id','room_name','date','person','person_name')}
                if 'room_ids' in x: row.update(task_room_fields(x))
                row['minutes']=integer(x['minutes'],0 if x.get('assignment_kind')=='device' else 1,480); row['done']=flag(x['done'])
                if x.get('done_by') and (row['done'] or x.get('review_pending')): row['done_by']=txt(x['done_by'],240); row['done_by_name']=txt(x.get('done_by_name',''),240)
                if 'progress_xp' in x: row['progress_xp']=integer(x['progress_xp'],0,1000)
                if 'progress_units' in x:
                    units=integer(x['progress_units'],0,4320)
                    check(row.get('progress_xp')==(units+19)//20)
                    row['progress_units']=units
                if x.get('progress_paused') is True:
                    check('progress_xp' in row)
                    row['progress_paused']=True
                if 'reward_points' in x: row['reward_points']=integer(x['reward_points'],-1,1000)
                for field,maximum in (('xp_difficulty',2),('xp_responsibility',1)):
                    if field in x: row[field]=integer(x[field],0,maximum)
                if 'routine_period' in x:
                    check(x['routine_period'] in ('','morning','evening'));row['routine_period']=x['routine_period']
                if x.get('assignment_kind')=='device':
                    row['assignment_kind']='device'; row['assigned_device']=txt(x.get('assigned_device'),150)
                    row['machine_minutes']=integer(x.get('machine_minutes',0),0,1440)
                if x.get('backlog_archived') is True: row['backlog_archived']=True
                row['priority']=clean_priority(x.get('priority','normal')); row['project']=clean_project(x.get('project','')); row['checklist']=clean_checklist(x.get('checklist',[])); row['checklist_done']=clean_checklist(x.get('checklist_done',[]))
                check(set(row['checklist_done'])<=set(row['checklist']))
                if x.get('checklist_days'):
                    check(isinstance(x['checklist_days'],dict) and set(x['checklist_days'])<=set(row['checklist_done']))
                    row['checklist_days']={k:day(v).isoformat() for k,v in x['checklist_days'].items()}
                if x.get('checklist_auto') and row['done']:
                    # Points closed together with the task. Reopening it opens exactly these again, archives from before 0.92 have none.
                    auto=clean_checklist(x['checklist_auto']); check(set(auto)<=set(row['checklist_done']))
                    row['checklist_auto']=auto
                for k in ('manual','manual_date','skipped','one_time','event_created','after_next'):
                    if k in x: row[k]=flag(x[k])
                if x.get('superseded') is True and row.get('skipped'): row['superseded']=True
                if x.get('gap_skip') and row.get('skipped'): row['gap_skip']=txt(x['gap_skip'],240)
                if x.get('early_for'):
                    check(day(x['early_for'])==start+timedelta(days=7)); row['early_for']=day(x['early_for']).isoformat()
                if 'postponed_from' in x:
                    original=day(x['postponed_from']); check(original<day(row['date']))
                    row['postponed_from']=original.isoformat()
                    if x.get('postponement_pending') is True: row['postponement_pending']=True
                if 'actual_minutes' in x: row['actual_minutes']=integer(x['actual_minutes'],1,1440)
                if 'completed_at' in x:
                    v=txt(x['completed_at'],100); datetime.fromisoformat(v); row['completed_at']=v
                if 'completion_source' in x: row['completion_source']=txt(x['completion_source'],100)
                if 'completion_entity' in x: row['completion_entity']=txt(x['completion_entity'],150)
                if x.get('device_suppressed') is True: row['device_suppressed']=True
                if 'allocation_info' in x:
                    row['allocation_info']={k:integer(x['allocation_info'][k],0,10**9) for k in ('choices','week_before','day_before','rotations','budget')}
                if 'slot' in x:
                    from .availability import clock_minutes
                    start_at,end_at=x['slot']
                    check(clock_minutes(start_at)<clock_minutes(end_at))
                    row['slot']=[start_at,end_at]
                for key in ('slot_unavailable','review_returned'):
                    if key in x: row[key]=flag(x[key])
                # Never resume a pending sign-off under a different HA identity.
                if x.get('review_pending'): row['review_returned']=True
                cleanrows.append(row)
            out['weeks'][week]=cleanrows
    if 'shopping' in data: out['shopping']=[shopping_row(rid,x) for rid,x in identified(data['shopping'],500)]
    if 'pantry' in data: out['pantry']=[{'id':rid,**clean_stock(x)} for rid,x in identified(data['pantry'],500)]
    if 'recipes' in data:
        out['recipes']=[]; known=set()
        for rid,x in identified(data['recipes'],2000):
            mid=txt(x.get('mela_id'),2000,True); check(mid not in known); known.add(mid)
            photos=x.get('images',[]); check(isinstance(photos,list) and len(photos)<=10)
            r=clean_recipe({**x,'images':[]})
            for img in photos:
                check(isinstance(img,str))
                if not REF.fullmatch(img): clean_recipe({'title':'image','images':[img]})
                r['images'].append(img)
            if 'ratings' in x: r['ratings']=clean_ratings(x['ratings'])
            out['recipes'].append({'id':rid,'mela_id':mid,**r})
    if 'meals' in data:
        out['meals']=[]
        for rid,x in identified(data['meals'],3000):
            day(x['date']); check(x['slot'] in SLOTS)
            out['meals'].append({'id':rid,'date':x['date'],'slot':x['slot'],'servings':clean_servings(x['servings']),'base_servings':integer(x.get('base_servings',0),0,100),'recipe_id':txt(x['recipe_id'],100),'title':txt(x['title'],160,True),'note':txt(x['note'],500),**({'cook_id':txt(x['cook_id'],100)} if 'cook_id' in x else {}),**({'diners':clean_diners(x['diners'])} if 'diners' in x else {}),**batch_fields(x)})
        validate_batches(out['meals'])
    if 'shopping_lists' in data: out['shopping_lists']=[{'id':rid,**clean_list(x)} for rid,x in identified(data['shopping_lists'],30)]
    if 'shopping_stores' in data: out['shopping_stores']=[{'id':rid,**clean_store({**x,'enabled':False})} for rid,x in identified(data['shopping_stores'],30)]
    if 'item_pictures' in data: out['item_pictures']=item_pictures.restore(data['item_pictures'])
    if 'shopping_waiting' in data:
        out['shopping_waiting']=[{**shopping_row(rid,{**x,'done':False}),'due':day(x['due']).isoformat()} for rid,x in identified(data['shopping_waiting'],200)]
        check(all(x.get('repeat')=='recurring' for x in out['shopping_waiting']))
    if 'store_pictures' in data: out['store_pictures']=store_pictures.restore(data['store_pictures'])
    if 'shopping_products' in data:
        out['shopping_products']=[{'id':rid,**clean_item(x),'barcode':barcode(x.get('barcode','')),'favorite':flag(x.get('favorite',True)),'price_cents':integer(x.get('price_cents',0),0,100000000),'source':x['source'] if x.get('source') in FACTS.values() else '',**({'price_history':clean_price_history(x['price_history'])} if 'price_history' in x else {})} for rid,x in identified(data['shopping_products'],500)]
        codes=[x['barcode'] for x in out['shopping_products'] if x['barcode']]; check(len(codes)==len(set(codes)))
    if 'pantry_history' in data:
        out['pantry_history']=[]
        for rid,x in identified(data['pantry_history'],1000):
            check(x['unit'] in UNITS); day(x['date'])
            out['pantry_history'].append({'id':rid,'stock_id':txt(x['stock_id'],100,True),'date':x['date'],'before':amount(x['before']),'after':amount(x['after']),'unit':x['unit'],**({'kind':x['kind']} if x.get('kind') in ('consume','discard','add','edit','delete','move','count') else {}),
                **{k:txt(x[k],120) for k in ('name','location','origin','destination','owner') if k in x}})
    if 'shopping_budget' in data:
        b=data['shopping_budget']; check(isinstance(b,dict)); out['shopping_budget']={'monthly_cents':integer(b.get('monthly_cents',0),0,100000000)}
    if 'shopping_spend' in data:
        out['shopping_spend']=[]
        for rid,x in identified(data['shopping_spend'],2000):
            day(x['date']); spent=integer(x['cents'],-10000000,10000000); check(spent!=0)
            out['shopping_spend'].append({'id':rid,'date':x['date'],'cents':spent,'note':txt(x.get('note',''),120),'actor':txt(x.get('actor',''),100)})
            if 'lines' in x:
                from .household_tools import receipt_lines
                lines=receipt_lines(x['lines'])
                adjustment=integer(x.get('adjustment',0),-10000000,10000000)
                check(sum(r['cents'] for r in lines)+adjustment==spent)
                out['shopping_spend'][-1].update(lines=lines,store=txt(x.get('store',''),100),adjustment=adjustment)
    if 'pantry_monthly' in data:
        months=data['pantry_monthly']; check(isinstance(months,dict) and len(months)<=60)
        out['pantry_monthly']={}
        for month,units in months.items():
            check(isinstance(month,str) and len(month)==7 and isinstance(units,dict) and set(units)<={'g','ml','piece','pack'}); day(month+'-01')
            out['pantry_monthly'][month]={u:{k:float(amount(v.get(k,0))) for k in ('consume','discard')} for u,v in units.items() if isinstance(v,dict)}
    if 'kitchen_foods' in data:
        out['kitchen_foods']=[{'id':rid,**clean_food(x)} for rid,x in identified(data['kitchen_foods'],500)]
        validate_foods(out['kitchen_foods'])
    if 'recipe_cookbooks' in data:
        out['recipe_cookbooks']=[{'id':rid,**clean_cookbook(x)} for rid,x in identified(data['recipe_cookbooks'],50)]
    if 'meal_templates' in data:
        out['meal_templates']=[]
        for rid,x in identified(data['meal_templates'],30):
            entries=[]
            for row in rows(x['rows'],100):
                check(row['slot'] in SLOTS)
                entries.append({'slot':row['slot'],'offset':integer(row['offset'],0,6),'servings':clean_servings(row['servings']),'recipe_id':txt(row.get('recipe_id',''),100),'base_servings':integer(row.get('base_servings',0),0,100),'title':txt(row['title'],160,True),'note':txt(row.get('note',''),500),'cook_id':txt(row.get('cook_id',''),100)})
                if 'diners' in row: entries[-1]['diners']=clean_diners(row['diners'])
                if 'batch_extra' in row: entries[-1]['batch_extra']=integer(row['batch_extra'],0,100)
                if 'batch_index' in row: entries[-1]['batch_index']=integer(row['batch_index'],0,len(entries)-2)
            check(bool(entries)); out['meal_templates'].append({'id':rid,'name':txt(x['name'],80,True),'rows':entries})
    valid_lists={x['id'] for x in out.get('shopping_lists',[])}
    for group in ('shopping','shopping_waiting','shopping_products','pantry'):
        for row in out.get(group,[]):
            if row.get('list_id') and row['list_id'] not in valid_lists: row['list_id']=''
            if group=='pantry' and 'pantry' in data and row.get('auto_restock'): row['auto_restock']=False
    if 'maintenance' in data:
        out['maintenance']=[]; roomids={r['id'] for r in out.get('rooms',[])}
        for rid,x in identified(data['maintenance'],200):
            value=clean_entry(out,{**x,'room_id':x['room_id'] if x['room_id'] in roomids else ''})
            hist=[]
            for h in rows(x['history'],200):
                day(h['completed_on']); day(h['scheduled_due'])
                hist.append({k:txt(h[k],1000 if k=='note' else 255) for k in ('completed_on','scheduled_due','name','room_name','entity','note','actor')})
            count=integer(x['history_count'],len(hist),10**9)
            out['maintenance'].append({'id':rid,**value,'archived':flag(x['archived']),'completed':flag(x['completed']),'history':hist,'history_count':count,'version':integer(x['version'],1,10**9)+1,**({'counter_last':counter_number(x['counter_last'])} if counter_number(x.get('counter_last')) is not None else {})})
    if 'work_files' in data:
        from .work_planning import attachment
        files=data['work_files']
        check(isinstance(files,dict) and len(files)<=40)
        out['work_files']={}
        for owner,group in files.items():
            check(owner in seen)
            out['work_files'][owner]=[{**attachment(x),'id':rid} for rid,x in identified(group,4)]
        check(sum(len(group) for group in out['work_files'].values())<=40)
    if 'work_bundles' in data:
        from .availability import clock_minutes
        out['work_bundles']=[]
        for rid,b in identified(data['work_bundles'],50):
            items=[]
            for item in rows(b['items'],40):
                entry={'name':txt(item['name'],100,True),'minutes':integer(item['minutes'],1,480),
                       'description':txt(item.get('description',''),4000),'checklist':clean_checklist(item.get('checklist',[]))}
                if item.get('reviewer'): entry['reviewer']=txt(item['reviewer'],100,True)
                if item.get('window'):
                    left,right=item['window']
                    check(clock_minutes(right)-clock_minutes(left)>=entry['minutes'])
                    entry['window']=[left,right]
                items.append(entry)
            check(bool(items))
            out['work_bundles'].append({'id':rid,'name':txt(b['name'],80,True),'items':items})
    if 'inventory' in data:
        roomids={r['id'] for r in out.get('rooms',[])}
        out['inventory']=[{'id':rid,**clean_inventory(out,{**x,'room_id':x.get('room_id','') if x.get('room_id') in roomids else ''}),'version':integer(x['version'],1,10**9)+1} for rid,x in identified(data['inventory'],300)]
    if 'device_records' in data:
        from .work_planning import attachment
        records=data['device_records']
        check(isinstance(records,dict) and set(records)<={x['id'] for x in out.get('inventory',[])})
        out['device_records']={}
        for key,record in records.items():
            events=[]
            for e in rows(record.get('events',[]),1000):
                day(e['date'])
                entry={k:txt(e[k],200) for k in ('date','task','maintenance','part')}
                if 'shopping_id' in e: entry['shopping_id']=txt(e['shopping_id'],100,True)
                else: entry.update(provider=txt(e['provider'],120),cents=integer(e['cents'],0,10**11))
                events.append(entry)
            files=[{**attachment(x),'id':rid} for rid,x in identified(record.get('files',[]),10)]
            out['device_records'][key]=dict(events=events,files=files,purchase=integer(record.get('purchase',0),0,10**11))
        check(sum(len(x['files']) for x in out['device_records'].values())<=40)
    if 'household_reminders' in data:
        out['household_reminders']=[{'id':rid,**clean_reminder(x),'version':integer(x['version'],1,10**9)+1} for rid,x in identified(data['household_reminders'],300)]
    if 'vehicles' in data:
        from .vehicles import clean_vehicle,clean_fueling,clean_service,restore_extra,MAX_VEHICLES,MAX_FUELINGS,MAX_SERVICES
        out['vehicles']=[{'id':rid,'version':integer(x.get('version',1),1,10**9),**clean_vehicle(out,x),**restore_extra(x)} for rid,x in identified(data['vehicles'],MAX_VEHICLES)]
        by_id={v['id']:v for v in out['vehicles']}
        out['fuelings']=[]
        for rid,x in identified(data.get('fuelings',[]),MAX_FUELINGS):
            check(x.get('vehicle') in by_id)
            entry={'id':rid,'version':integer(x.get('version',1),1,10**9),'client_id':txt(x.get('client_id') or rid,64,True),**clean_fueling(out,x,by_id[x['vehicle']])}
            if x.get('remote_id'): entry['remote_id']=txt(str(x['remote_id']),40,True)
            out['fuelings'].append(entry)
        out['vehicle_services']=[]
        for rid,x in identified(data.get('vehicle_services',[]),MAX_SERVICES):
            check(x.get('vehicle') in by_id)
            item={'id':rid,'version':integer(x.get('version',1),1,10**9),**clean_service(out,x,by_id[x['vehicle']])}
            item['history']=[{'date':day(h['date']).isoformat(),'odometer':h.get('odometer') if isinstance(h.get('odometer'),int) else None,'by':txt(h.get('by',''),100)} for h in rows(x.get('history',[]),20)]
            out['vehicle_services'].append(item)
    if 'pets' in data:
        from .pets import restore as restore_pets
        out['pets']=restore_pets(data['pets'])
    if 'timetables' in data:
        from .timetable import restore as restore_timetables
        out['timetables']=restore_timetables(data['timetables'])
    if any(k in data for k in ('kitty','bookings','polls','board','moves','trips')):
        from . import kitty,living,moves,trips
        known={x['id'] for x in out.get('people',[])}
        for key,build in (('kitty',lambda x:kitty.restore(x,known)),('bookings',living.restore_bookings),('polls',living.restore_polls),('board',living.restore_board),('moves',moves.restore),('trips',trips.restore)):
            if key in data: check(isinstance(data[key],list if key=='polls' else dict)); out[key]=build(data[key])
    carry_marks(out,data,current)
    if scope=='all':
        # Restoring a backup must not opt another installation into HA history.
        out['settings']['progress_ha']=False
    if 'progress_preferences' in data:
        from .challenges import clean_progress_preferences
        out['progress_preferences']=clean_progress_preferences(data['progress_preferences'])
        for options in out['progress_preferences'].values():
            options['compare']=False
            options['automation_events']=False
            options['success_push']=False
    if 'progress_awards' in data:
        from .progress_awards import clean_awards
        out['progress_awards']=clean_awards(data['progress_awards'])
    if 'progress_activity' in data:
        from .progress_evidence import clean_activity
        out['progress_activity']=clean_activity(data['progress_activity'])
    if 'shopping_completed_lists' in data:
        out['shopping_completed_lists']=clean_completed_lists(data['shopping_completed_lists'])
    if 'points_reset' in data:
        from .points_reset import clean_points_reset
        out['points_reset']=clean_points_reset(data['points_reset'])
    elif scope=='all' and legacy and 'points_reset' in current:
        out['points_reset']=deepcopy(current['points_reset'])
    if 'year_tally' in data:
        from .year_review import clean_year_tally
        out['year_tally']=clean_year_tally(data['year_tally'])
    if 'year_counts' in data:
        from .year_review import clean_year_counts
        out['year_counts']=clean_year_counts(data['year_counts'])
    if 'missions' in data:
        from .challenges import clean_missions
        out['missions']=clean_missions(data['missions'])
    if 'xp_archive' in data:
        archive=data['xp_archive']; check(isinstance(archive,dict) and len(archive)<=3000)
        out['xp_archive']={}
        for week,people in archive.items():
            check(day(week).weekday()==0 and isinstance(people,dict) and len(people)<=700)
            out['xp_archive'][week]={}
            for person,value in people.items():
                check(isinstance(value,dict) and {'xp','completed'}<=set(value)<={'xp','completed','earned_points','routines','completion_days','routine_days','covered_days','full_week','goal_day'})
                count=integer(value['completed'],1,700)
                out['xp_archive'][week][txt(person,240,True)]={'xp':integer(value['xp'],0,count*1000),'completed':count}
                if 'earned_points' in value:
                    out['xp_archive'][week][person]['earned_points']=integer(value['earned_points'],0,count*1000)
                if 'routines' in value:
                    routines=value['routines'];check(isinstance(routines,list) and len(routines)<=count)
                    routines=[txt(x,240,True) for x in routines];check(len(set(routines))==len(routines))
                    out['xp_archive'][week][person]['routines']=routines
                if 'full_week' in value:out['xp_archive'][week][person]['full_week']=flag(value['full_week'])
                if 'goal_day' in value:out['xp_archive'][week][person]['goal_day']=day(value['goal_day']).isoformat()
                if 'covered_days' in value:
                    check(isinstance(value['covered_days'],list) and len(value['covered_days'])<=count)
                    out['xp_archive'][week][person]['covered_days']=[day(k).isoformat() for k in value['covered_days']]
                if 'routine_days' in value:
                    rd=value['routine_days'];check(isinstance(rd,dict) and set(rd)<= {'morning','evening'})
                    for period,dates in rd.items():
                        check(isinstance(dates,list) and len(dates)<=count and len(set(dates))==len(dates))
                        out['xp_archive'][week][person].setdefault('routine_days',{})[period]=[day(k).isoformat() for k in dates]
                if 'completion_days' in value:
                    days=value['completion_days'];check(isinstance(days,dict) and len(days)<=count)
                    dates={day(k).isoformat():integer(v,1,count) for k,v in days.items()};check(sum(dates.values())<=count)
                    out['xp_archive'][week][person]['completion_days']=dates
    elif legacy:
        out['xp_archive']=deepcopy(current.get('xp_archive',{}))
    if 'reward_shop' in data:
        out['reward_shop']=clean_reward_shop(data['reward_shop'])
        # Imported links cannot silently resume side effects.
        for shop in out['reward_shop'].values():
            for row in shop['rewards']: row.pop('device',None)
    elif legacy:
        out['reward_shop']=deepcopy(current.get('reward_shop',{}))
        out['settings']['rewards_enabled']=current.get('settings',{}).get('rewards_enabled',False)
    if scope=='all':
        # Retain closed reward requests from the local installation and never
        # replay an open approval after a portable restore.
        if 'child_reward_requests' in data or 'child_reward_requests' in current:
            out['child_reward_requests']=restore_reward_requests(data.get('child_reward_requests',{}),current.get('child_reward_requests',{}),today)
        # A restored backup must not make lights flash or announce names in another home.
        out['settings'].update(reward_events=False,celebrations={**out['settings'].get('celebrations',{}),'enabled':False})
        if current.get('reward_sessions'): out['reward_sessions']=deepcopy(current['reward_sessions'])
        for key in ('family_enabled','finance_enabled','ai_enabled'): out['settings'][key]=current.get('settings',{}).get(key,False)
        for key in ('ai_text_entity','ai_image_entity'): out['settings'][key]=current.get('settings',{}).get(key,'')
    if scope=='all':
        # Import tombstones and audit metadata are local operational state, not portable data.
        for key in ('tandoor_baseline','grocy_imports','connected_todo_ledger','connected_audit','connected_mcp_enabled'):
            if key in current: out[key]=deepcopy(current[key])
    # Older amounts must not be booked in Grocy as if somebody had used them up. Grocy leads again.
    if 'pantry' in data:
        from .grocy_import import forget_amounts
        forget_amounts(out,{x['id'] for x in current.get('pantry',[])})
    out['revision']=current['revision']+1
    ensure(out,today)
    return out
def _unique_json_object(pairs):
    out={}
    for key,value in pairs:
        check(key not in out)
        out[key]=value
    return out

def _reject_json_constant(value):
    raise ValueError('Ungültiger numerischer Wert in Sicherung.')

def _finite_json_float(value):
    number=float(value)
    check(math.isfinite(number))
    return number

def _archive_document(raw):
    try:
        doc=json.loads(raw,object_pairs_hook=_unique_json_object,parse_constant=_reject_json_constant,parse_float=_finite_json_float)
    except (UnicodeError,RecursionError) as err:
        raise ValueError('Ungültige JSON-Sicherung.') from err
    check(isinstance(doc,dict) and set(doc)=={'format','schema','scope','data'})
    check(doc['format']=='alltagshub' and type(doc['schema']) is int and doc['schema']==1)
    check(isinstance(doc['scope'],str) and doc['scope'] in SCOPES and isinstance(doc['data'],dict))
    return doc

def rests(file,new):
    """Whether something that rang or ordered by itself is quiet after the restore, so that somebody has to switch it on again."""
    on=lambda d:(any(x.get('reminder',{}).get('enabled') for x in d.get('people',[])),any(x.get('auto_restock') for x in d.get('pantry',[])))
    file.seek(0)
    with zipfile.ZipFile(file) as z: old=_archive_document(z.read('alltagshub.json'))['data']
    return any(a and not b for a,b in zip(on(old),on(new)))
def read_archive(file,current,today):
    file.seek(0)
    with zipfile.ZipFile(file) as z:
        entries=z.infolist(); names=[e.filename for e in entries]
        check(len(names)==len(set(names)) and len(names)<=20001 and 'alltagshub.json' in names)
        check(sum(e.file_size for e in entries)<=LIMIT)
        info=z.getinfo('alltagshub.json'); check(info.file_size<=JSON_LIMIT)
        doc=_archive_document(z.read(info))
        scope=doc['scope']
        candidate=validated(doc['data'],scope,current,today)
        expected={'media/'+r[6:]+'.jpg' for r in refs(doc['data'])}
        check(set(names)==expected|{'alltagshub.json'})
        for name in expected:
            check(z.getinfo(name).file_size<=1536*1024)
            raw=z.read(name); check(hashlib.sha256(raw).hexdigest()==name[6:-4])
            with Image.open(io.BytesIO(raw)) as im:
                check(im.format=='JPEG' and max(im.size)<=1600); im.verify()
    return candidate,scope,summary(doc['data'])
def install_media(file,media):
    file.seek(0)
    with zipfile.ZipFile(file) as z:
        for name in z.namelist():
            if name=='alltagshub.json': continue
            raw=z.read(name); ref='media:'+name[6:-4]
            check(hashlib.sha256(raw).hexdigest()==ref[6:])
            target=media.file(ref)
            if target.exists():
                check(target.stat().st_size==len(raw) and hashlib.sha256(target.read_bytes()).hexdigest()==ref[6:])
            media._write(target,raw)
            if not media.file(ref,True).exists():
                with Image.open(io.BytesIO(raw)) as im:
                    im.thumbnail((240,240)); b=io.BytesIO(); im.convert('RGB').save(b,'JPEG',quality=70)
                media._write(media.file(ref,True),b.getvalue())

async def commit_archive_restore(candidate,current,file,media,save,run_sync):
    """Return only after durable save. A failed cleanup never hides the original error."""
    try:
        await run_sync(install_media,file,media)
        await save(candidate)
    except Exception:
        try: await run_sync(media.collect,current.get('recipes',[]))
        except Exception: pass
        raise

async def finish_archive_restore(candidate,media,run_sync):
    """The household has already committed; media housekeeping is best effort."""
    try:
        await run_sync(media.collect,candidate.get('recipes',[]))
    except Exception:
        return False
    return True

class Backup:
    def __init__(self,path): self.path=path; self.current=None
    def close(self):
        if self.current: self.current['file'].close(); self.current=None
    def expire(self):
        if self.current and monotonic()-self.current['last']>900: self.close()
    def start(self,user,mode,size=0):
        self.expire(); check(not self.current)
        check(mode in ('export','import'))
        if mode=='import':
            integer(size,1,LIMIT); check(shutil.disk_usage(self.path).free>size+128*1024*1024)
        self.current={'user':user,'session':uuid4().hex,'mode':mode,'file':tempfile.TemporaryFile(dir=self.path),'size':size,'offset':0,'last':monotonic()}
        return self.current
    def get(self,user,session):
        self.expire(); c=self.current
        check(c and c['user']==user and c['session']==session); return c
    def touch(self,c):
        c['last']=monotonic()
    def chunk(self,c,offset,encoded=None):
        check(type(offset) is int and 0<=offset<c['size'])
        if c['mode']=='export':
            check(offset==c['offset'] or offset==c.get('last_offset'))
            c['file'].seek(offset); raw=c['file'].read(min(BLOCK,c['size']-offset))
            check(bool(raw))
            c['offset']=offset+len(raw); c['last_offset']=offset; self.touch(c)
            return {'chunk':base64.b64encode(raw).decode(),'received':c['offset']}
        check('candidate' not in c and isinstance(encoded,str) and len(encoded)<=349528)
        raw=base64.b64decode(encoded,validate=True)
        check(0<len(raw)<=BLOCK and offset+len(raw)<=c['size'])
        digest=hashlib.sha256(raw).digest()
        if offset!=c['offset']:
            check(c.get('last_block')==(offset,len(raw),digest) and offset+len(raw)==c['offset'])
            self.touch(c)
            return {'received':c['offset']}
        c['file'].write(raw); c['offset']+=len(raw); c['last_block']=(offset,len(raw),digest)
        self.touch(c)
        return {'received':c['offset']}
