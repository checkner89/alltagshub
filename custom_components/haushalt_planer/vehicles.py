"""Vehicles: fuel log and car maintenance by date or odometer.

Everything is stored locally with the household data. The optional Spritmonitor
link only adds the remote ids needed to import fuel ups and send new ones once.
"""
from datetime import date, timedelta
from uuid import uuid4
import re

MAX_VEHICLES=10
MAX_FUELINGS=3000
MAX_SERVICES=60
FUELS=('petrol','diesel','electric','lpg','cng','hydrogen','other')
UNITS={'petrol':'l','diesel':'l','electric':'kWh','lpg':'l','cng':'kg','hydrogen':'kg','other':'l'}
FILLS=('full','partial','first')
ACTIONS=('vehicle_add','vehicle_edit','vehicle_delete','fuel_add','fuel_edit','fuel_delete',
         'vehicle_service_add','vehicle_service_edit','vehicle_service_done','vehicle_service_delete',
         'vehicle_contract','vehicle_contract_check','vehicle_odometer','vehicle_odometer_delete')
MEMBER_ACTIONS=('fuel_add','vehicle_service_done','vehicle_contract_check','vehicle_odometer')
MAX_READINGS=240
KINDS=('owned','finance','lease')
# Preparing the return of a leased car, and the reminder somebody has seen.
CHECKS=('appointment','damage','papers','keys','wheels','next','noted')
AMOUNTS=('rate_cents','down_cents','final_cents','extra_cents','credit_cents')
SERVICE_TEMPLATES={
    'oil':('Ölwechsel','Oil change',12,15000),
    'inspection':('Inspektion','Service inspection',24,30000),
    'mot':('Hauptuntersuchung (TÜV)','Roadworthiness test',24,0),
    'tyres':('Reifenwechsel','Tyre change',6,0),
    'brake_fluid':('Bremsflüssigkeit','Brake fluid',24,0),
}
ENTITY=re.compile(r'^sensor\.[a-z0-9_]+$')


def txt(v,n,required=False):
    if v is None: v=''
    if not isinstance(v,str) or len(v)>n or required and not v.strip(): raise ValueError('Ungültiger Text.')
    return v.strip()

def day(v,required=False):
    v=txt(v,10,required)
    if not v: return ''
    d=date.fromisoformat(v)
    if d.isoformat()!=v or not 1990<=d.year<=2200: raise ValueError('Ungültiges Datum.')
    return v

def number(v,low,high,required=True,integer=False):
    if v in (None,'') and not required: return None
    if type(v) is bool or not isinstance(v,(int,float)) or v!=v: raise ValueError('Ungültige Zahl.')
    if integer and int(v)!=v: raise ValueError('Ungültige Zahl.')
    if not low<=v<=high: raise ValueError('Zahl außerhalb des Bereichs.')
    return int(v) if integer else round(float(v),3)

def flag(v):
    if type(v) is not bool: raise ValueError('Ungültiger Schalter.')
    return v

def version(v):
    if type(v) is not int or not 1<=v<=10**9: raise ValueError('Ungültige Version.')
    return v

def vehicles(data): return data.setdefault('vehicles',[])
def fuelings(data): return data.setdefault('fuelings',[])
def services(data): return data.setdefault('vehicle_services',[])

def find(items,ident,label):
    item=next((x for x in items if x.get('id')==ident),None)
    if item is None: raise ValueError(label+' nicht gefunden.')
    return item

def clean_link(value):
    if not value: return {}
    if not isinstance(value,dict): raise ValueError('Ungültige Spritmonitor-Verknüpfung.')
    out={'vehicle':number(value.get('vehicle'),1,10**12,integer=True),'tank':number(value.get('tank'),1,10**6,integer=True)}
    for key,high in (('fuelsortid',1000),('quantityunitid',1000),('currencyid',1000)):
        if value.get(key) is not None: out[key]=number(value.get(key),0,high,integer=True)
    return out

def clean_vehicle(data,p,current=None):
    fuel=p.get('fuel','petrol')
    if fuel not in FUELS: raise ValueError('Ungültige Antriebsart.')
    entity=txt(p.get('odometer_entity',''),150)
    if entity and not ENTITY.match(entity): raise ValueError('Bitte einen Kilometerstand-Sensor wählen.')
    out={'name':txt(p.get('name'),60,True),'plate':txt(p.get('plate',''),20),'fuel':fuel,'unit':UNITS[fuel],
         'odometer_entity':entity,'finance':flag(p.get('finance',False)),
         'spritmonitor':clean_link(p.get('spritmonitor',current.get('spritmonitor',{}) if current else {}))}
    for key in ('profile_entity','range_entity','level_entity','status_entity'):
        value=txt(p.get(key,(current or {}).get(key,'')),150)
        if value and not re.fullmatch(r'(?:sensor|binary_sensor|device_tracker|image|lock|switch|number|button|climate)\.[a-z0-9_]+',value):
            raise ValueError('Ungültige Fahrzeugentität.')
        if value: out[key]=value
        elif current: out[key]=''
    if 'photo' in p:
        from .planner import clean_avatar
        out['photo']=clean_avatar(p['photo'])
    start=number(p.get('start_odometer'),0,5_000_000,required=False,integer=True)
    if start is not None: out['start_odometer']=start
    return out

# Optional parameters documented by Spritmonitor's Add_Fuel_Entry sample.
OPTIONS={'tires':('summertires','wintertires','allyeartires'),'style':('slow','normal','fast'),
         'current':('ac','dc'),'source':('source_wallbox','source_vehicle')}
EXTRAS=('ac','heating','trailer')
ROADS=('city','autobahn','land')
LIMITS={'trip':5000000,'country':1000,'fuelsortid':1000,'percent':100,
        'charging_power':10000,'charging_duration':100000}
def fuel_details(values):
    if not isinstance(values,dict): raise ValueError('Invalid fueling details')
    result={}
    for key,choices in OPTIONS.items():
        value=values.get(key,'')
        if value not in ('',*choices): raise ValueError('Invalid fueling option')
        if value: result[key]=value
    for key,choices in [('extras',EXTRAS),('streets',ROADS)]:
        flags=values.get(key,[])
        if not isinstance(flags,list) or len(flags)>len(choices) or any(x not in choices for x in flags):
            raise ValueError('Invalid driving attributes')
        if flags: result[key]=[x for x in choices if x in flags]
    for key,high in LIMITS.items():
        if values.get(key) not in ('',None):
            result[key]=number(values[key],0,high,integer=key not in ('trip','charging_power'))
    if values.get('location'): result['location']=txt(values['location'],120)
    return result

def remote_details(row):
    def flags(key):
        value=row.get(key,'')
        return value if isinstance(value,list) else str(value).split(',')
    attrs=flags('attributes')
    result={'extras':[x for x in EXTRAS if x in attrs],'streets':[x for x in ROADS if x in flags('streets')],
            'location':str(row.get('location') or '')[:120]}
    for key,options in OPTIONS.items():
        raw=attrs if key in ('style','tires') else flags('charge_info')
        result[key]=next((x for x in options if x in raw),'')
    for key,high in LIMITS.items():
        value=remote_number(row,key)
        if value is not None and 0<=value<=high and (key in ('trip','charging_power') or int(value)==value):
            result[key]=value
    return fuel_details(result)

def clean_fueling(data,p,vehicle):
    fill=p.get('fill','full')
    if fill not in FILLS: raise ValueError('Ungültige Tankart.')
    out={'vehicle':vehicle['id'],'date':day(p.get('date'),True),'odometer':number(p.get('odometer'),0,5_000_000,integer=True),
         'quantity':number(p.get('quantity'),0.01,10_000),'price_cents':number(p.get('price_cents'),0,1_000_000_000,integer=True),
         'fill':fill,'station':txt(p.get('station',''),80),'note':txt(p.get('note',''),300)}
    if 'details' in p: out['details']=fuel_details(p['details'])
    return out

def clean_service(data,p,vehicle):
    months=number(p.get('interval_months',0),0,120,integer=True)
    km=number(p.get('interval_km',0),0,500_000,integer=True)
    out={'vehicle':vehicle['id'],'title':txt(p.get('title'),80,True),'interval_months':months,'interval_km':km,
         'last_date':day(p.get('last_date','')),'last_odometer':number(p.get('last_odometer'),0,5_000_000,required=False,integer=True),
         'next_date':day(p.get('next_date','')),'next_odometer':number(p.get('next_odometer'),0,5_000_000,required=False,integer=True),
         'note':txt(p.get('note',''),300)}
    template=p.get('template','')
    if template:
        if template not in SERVICE_TEMPLATES: raise ValueError('Unbekannte Vorlage.')
        out['template']=template
    return schedule(out)

def clean_contract(p,current=None):
    """Paid, financed or leased. Distances in kilometres, amounts in cents, prices per kilometre may have fractions."""
    if not isinstance(p,dict): raise ValueError('Ungültiger Vertrag.')
    kind=p.get('kind')
    if kind not in KINDS: raise ValueError('Bitte wählen: bezahlt, finanziert oder geleast.')
    if kind=='owned': return {'kind':kind}
    # Said during the setup: how the car is held is known, the dates follow later.
    if flag(p.get('open',False)): return {'kind':kind,'open':True}
    start,end=day(p.get('start'),True),day(p.get('end'),True)
    if not start<end: raise ValueError('Das Vertragsende muss nach dem Beginn liegen.')
    if (date.fromisoformat(end)-date.fromisoformat(start)).days>366*15: raise ValueError('Ein Vertrag kann höchstens 15 Jahre laufen.')
    km=number(p.get('km'),0,5_000_000,required=False,integer=True) or None
    per=p.get('km_per','year')
    if per not in ('year','total'): raise ValueError('Ungültige Zahl.')
    if kind=='lease' and km is None: raise ValueError('Bitte die vereinbarten Kilometer eintragen.')
    out={'kind':kind,'start':start,'end':end,'partner':txt(p.get('partner',''),80),'number':txt(p.get('number',''),60),'note':txt(p.get('note',''),300),
         'km':km,'km_per':per,'tolerance':number(p.get('tolerance'),0,100_000,required=False,integer=True) or 0,
         'remind_days':number(p.get('remind_days',90),0,365,integer=True),'share_costs':flag(p.get('share_costs',False))}
    # Without a limit the odometer at the start is optional. With one it counts from zero unless stated.
    first=number(p.get('start_odometer'),0,5_000_000,required=False,integer=True)
    out['start_odometer']=0 if first is None and km else first
    for key in ('rate_cents','down_cents','final_cents'): out[key]=number(p.get(key),0,1_000_000_000,required=False,integer=True)
    for key in ('extra_cents','credit_cents'): out[key]=number(p.get(key),0,100_000,required=False)
    checks=p.get('checks',[])
    if not isinstance(checks,list) or any(x not in CHECKS for x in checks): raise ValueError('Ungültiger Schalter.')
    out['checks']=[x for x in CHECKS if x in checks]
    # What somebody ticked belongs to this return. Another end date starts again.
    if current is not None: out['checks']=current.get('checks',[]) if (current.get('kind'),current.get('end'))==(kind,end) else []
    return out

def clean_reading(p):
    return {'id':txt(p.get('id') or uuid4().hex,64,True),'date':day(p.get('date'),True),'odometer':number(p.get('odometer'),0,5_000_000,integer=True)}

def restore_extra(x):
    """Contract and odometer readings of a vehicle from a backup."""
    out={}
    if x.get('contract'): out['contract']=clean_contract(x['contract'])
    rows=x.get('readings') or []
    if not isinstance(rows,list) or len(rows)>MAX_READINGS or any(not isinstance(r,dict) for r in rows): raise ValueError('Ungültige Zahl.')
    if rows: out['readings']=[clean_reading(r) for r in rows]
    if len({r['id'] for r in out.get('readings',[])})!=len(rows): raise ValueError('Ungültige Zahl.')
    return out

def fits(data,vehicle,reading):
    """A car never drives backwards. Compared with every dated entry, so a slip of the finger shows at once."""
    points=[(f['date'],f['odometer']) for f in fuelings(data) if f['vehicle']==vehicle['id']]+[(r['date'],r['odometer']) for r in vehicle.get('readings',[])]
    contract=vehicle.get('contract') or {}
    if contract.get('start') and contract.get('start_odometer') is not None: points.append((contract['start'],contract['start_odometer']))
    return not any(d<reading['date'] and o>reading['odometer'] or d>reading['date'] and o<reading['odometer'] for d,o in points)

def without_costs(rows):
    """What a car costs per month stays with the admins, unless they share it."""
    return [{**v,'contract':{**{k:x for k,x in v['contract'].items() if k not in AMOUNTS and k!='number'},'costs_hidden':True}} if v.get('contract',{}).get('start') and not v['contract'].get('share_costs') else v for v in rows]

def add_months(value,months):
    d=date.fromisoformat(value); month=d.month-1+months; year=d.year+month//12; month=month%12+1
    last=[31,29 if year%4==0 and (year%100 or year%400==0) else 28,31,30,31,30,31,31,30,31,30,31][month-1]
    return date(year,month,min(d.day,last)).isoformat()

def schedule(item):
    """Next due date and odometer follow from the last service unless set by hand."""
    if item.get('last_date') and item['interval_months'] and not item.get('next_date'):
        item['next_date']=add_months(item['last_date'],item['interval_months'])
    if item.get('last_odometer') is not None and item['interval_km'] and item.get('next_odometer') is None:
        item['next_odometer']=item['last_odometer']+item['interval_km']
    return item

def known_odometer(data,vehicle_id):
    values=[f['odometer'] for f in fuelings(data) if f['vehicle']==vehicle_id]
    vehicle=next((v for v in vehicles(data) if v['id']==vehicle_id),{})
    values+=[r['odometer'] for r in vehicle.get('readings') or []]
    values+=[x for x in (vehicle.get('start_odometer'),vehicle.get('reported_odometer')) if isinstance(x,int)]
    return max(values) if values else None

def change_vehicles(data,p,today,actor=''):
    action=p.get('action')
    if action=='vehicle_add':
        if len(vehicles(data))>=MAX_VEHICLES: raise ValueError('Höchstens zehn Fahrzeuge.')
        item={'id':uuid4().hex,'version':1,**clean_vehicle(data,p)}
        if p.get('held'): item['contract']=clean_contract({'kind':p['held'],'open':True})
        vehicles(data).append(item); return item['id']
    if action=='vehicle_edit':
        item=find(vehicles(data),p.get('id'),'Fahrzeug')
        if version(p.get('version'))!=item['version']: raise ValueError('Fahrzeug wurde geändert. Bitte neu laden.')
        item.update(clean_vehicle(data,p,item)); item['version']+=1; return item['id']
    if action=='vehicle_delete':
        item=find(vehicles(data),p.get('id'),'Fahrzeug')
        if p.get('confirmation')!='DELETE': raise ValueError('Löschen muss bestätigt werden.')
        data['vehicles']=[v for v in vehicles(data) if v['id']!=item['id']]
        data['fuelings']=[f for f in fuelings(data) if f['vehicle']!=item['id']]
        data['vehicle_services']=[s for s in services(data) if s['vehicle']!=item['id']]
        return item['id']
    if action=='vehicle_contract':
        item=find(vehicles(data),p.get('vehicle'),'Fahrzeug')
        if version(p.get('version'))!=item['version']: raise ValueError('Fahrzeug wurde geändert. Bitte neu laden.')
        item['contract']=clean_contract(p.get('contract'),item.get('contract') or {}); item['version']+=1; return item['id']
    if action=='vehicle_contract_check':
        item=find(vehicles(data),p.get('vehicle'),'Fahrzeug'); contract=item.get('contract') or {}
        if not contract.get('start') or p.get('key') not in CHECKS: raise ValueError('Für dieses Fahrzeug ist kein Vertrag eingetragen.')
        done=set(contract.get('checks',[])); (done.add if flag(p.get('done')) else done.discard)(p['key'])
        contract['checks']=[x for x in CHECKS if x in done]; item['version']+=1; return item['id']
    if action=='vehicle_odometer':
        item=find(vehicles(data),p.get('vehicle'),'Fahrzeug')
        reading={**clean_reading({'date':p.get('date'),'odometer':p.get('odometer')}),'by':actor}
        if reading['date']>(today+timedelta(days=1)).isoformat(): raise ValueError('Datum liegt in der Zukunft.')
        kept=[r for r in item.get('readings',[]) if r['date']!=reading['date']]
        if not fits(data,{**item,'readings':kept},reading): raise ValueError('Der Kilometerstand passt nicht zu den anderen Einträgen. Bitte Datum und Zahl prüfen.')
        item['readings']=sorted((*kept,reading),key=lambda r:r['date'])[-MAX_READINGS:]; item['version']+=1; return reading['id']
    if action=='vehicle_odometer_delete':
        item=find(vehicles(data),p.get('vehicle'),'Fahrzeug'); find(item.get('readings',[]),p.get('id'),'Kilometerstand')
        item['readings']=[r for r in item['readings'] if r['id']!=p['id']]; item['version']+=1; return item['id']
    if action=='fuel_add':
        vehicle=find(vehicles(data),p.get('vehicle'),'Fahrzeug')
        if len(fuelings(data))>=MAX_FUELINGS: raise ValueError('Das Tankbuch ist voll.')
        entry={'id':uuid4().hex,'version':1,'client_id':uuid4().hex,**clean_fueling(data,p,vehicle),'created_by':actor}
        if entry['date']>(today+timedelta(days=1)).isoformat(): raise ValueError('Datum liegt in der Zukunft.')
        fuelings(data).append(entry); return entry['id']
    if action=='fuel_edit':
        entry=find(fuelings(data),p.get('id'),'Tankung')
        if version(p.get('version'))!=entry['version']: raise ValueError('Tankung wurde geändert. Bitte neu laden.')
        vehicle=find(vehicles(data),entry['vehicle'],'Fahrzeug')
        entry.update(clean_fueling(data,p,vehicle)); entry['version']+=1; return entry['id']
    if action=='fuel_delete':
        entry=find(fuelings(data),p.get('id'),'Tankung')
        data['fuelings']=[f for f in fuelings(data) if f['id']!=entry['id']]; return entry['id']
    if action=='vehicle_service_add':
        vehicle=find(vehicles(data),p.get('vehicle'),'Fahrzeug')
        if len(services(data))>=MAX_SERVICES: raise ValueError('Zu viele Wartungspunkte.')
        item={'id':uuid4().hex,'version':1,**clean_service(data,p,vehicle)}
        services(data).append(item); return item['id']
    if action=='vehicle_service_edit':
        item=find(services(data),p.get('id'),'Wartungspunkt')
        if version(p.get('version'))!=item['version']: raise ValueError('Wartungspunkt wurde geändert. Bitte neu laden.')
        vehicle=find(vehicles(data),item['vehicle'],'Fahrzeug')
        item.update(clean_service(data,p,vehicle)); item['version']+=1; return item['id']
    if action=='vehicle_service_done':
        item=find(services(data),p.get('id'),'Wartungspunkt')
        done_on=day(p.get('date',today.isoformat()),True)
        odo=number(p.get('odometer'),0,5_000_000,required=False,integer=True)
        if odo is None: odo=known_odometer(data,item['vehicle'])
        item.update(last_date=done_on,last_odometer=odo,next_date='',next_odometer=None)
        schedule(item)
        history=item.setdefault('history',[]); history.append({'date':done_on,'odometer':odo,'by':actor}); del history[:-20]
        item['version']+=1; return item['id']
    if action=='vehicle_service_delete':
        item=find(services(data),p.get('id'),'Wartungspunkt')
        data['vehicle_services']=[s for s in services(data) if s['id']!=item['id']]; return item['id']
    raise ValueError('Unbekannte Aktion.')


def consumption(entries):
    """Full-to-full consumption: quantity since the previous full fill over the distance between them."""
    rows=sorted(entries,key=lambda f:(f['odometer'],f['date']))
    out=[];last_full=None;pending=0.0;cost=0
    for f in rows:
        if last_full is not None:
            pending+=f['quantity'];cost+=f['price_cents']
        if f['fill']=='full':
            if last_full is not None and f['odometer']>last_full['odometer']:
                km=f['odometer']-last_full['odometer']
                out.append({'id':f['id'],'km':km,'per_100':round(pending/km*100,2),'cost_per_100_cents':round(cost/km*100)})
            last_full=f;pending=0.0;cost=0
        elif f['fill']=='first':
            last_full=f;pending=0.0;cost=0
    return out

def service_status(item,today,odometer):
    days=(date.fromisoformat(item['next_date'])-today).days if item.get('next_date') else None
    km=(item['next_odometer']-odometer) if item.get('next_odometer') is not None and odometer is not None else None
    if (days is not None and days<0) or (km is not None and km<0): state='overdue'
    elif (days is not None and days<=30) or (km is not None and km<=1000): state='soon'
    else: state='ok'
    return {'state':state,'days_left':days,'km_left':km}

def vehicles_view(data,today):
    out=[]
    year_ago=(today-timedelta(days=365)).isoformat()
    for v in vehicles(data):
        entries=sorted((f for f in fuelings(data) if f['vehicle']==v['id']),key=lambda f:(f['date'],f['odometer']),reverse=True)
        cons=consumption(entries)
        odo=known_odometer(data,v['id'])
        total_km=sum(c['km'] for c in cons)
        avg=round(sum(c['per_100']*c['km'] for c in cons)/total_km,2) if total_km else None
        year=[f for f in entries if f['date']>=year_ago]
        qty=sum(f['quantity'] for f in entries)
        svc=[{**{k:s.get(k) for k in ('id','version','title','interval_months','interval_km','last_date','last_odometer','next_date','next_odometer','note','template')},**service_status(s,today,odo)}
             for s in services(data) if s['vehicle']==v['id']]
        svc.sort(key=lambda s:({'overdue':0,'soon':1,'ok':2}[s['state']],s.get('next_date') or '9999'))
        link=v.get('spritmonitor') or {}
        out.append({**{k:v.get(k) for k in ('id','version','name','plate','fuel','unit','odometer_entity','finance','start_odometer','profile_entity','range_entity','level_entity','status_entity','photo')},
            'spritmonitor':{'vehicle':link.get('vehicle'),'tank':link.get('tank')} if link else {},
            **({'contract':dict(v['contract'])} if v.get('contract') else {}),**({'readings':[{k:r[k] for k in ('id','date','odometer')} for r in v['readings']]} if v.get('readings') else {}),
            **({'reported_on':v['reported_on'],'reported_odometer':v['reported_odometer']} if v.get('reported_on') and isinstance(v.get('reported_odometer'),int) else {}),
            'odometer':odo,'average_per_100':avg,'year_cost_cents':sum(f['price_cents'] for f in year),
            'average_price_cents':round(sum(f['price_cents'] for f in entries)/qty) if qty else None,
            'fuelings':[{**{k:f.get(k) for k in ('id','version','date','odometer','quantity','price_cents','fill','station','note','details')},'synced':bool(f.get('remote_id')),
                         **next(({'per_100':c['per_100']} for c in cons if c['id']==f['id']),{})} for f in entries[:100]],
            'fueling_count':len(entries),'services':svc})
    return out

def due_services(data,today):
    """Due and overdue car maintenance for hints and notifications."""
    rows=[]
    for v in vehicles_view(data,today):
        for s in v['services']:
            if s['state']!='ok': rows.append({'vehicle':v['name'],'vehicle_id':v['id'],**s})
    return rows

def services_due(data,today):
    """Name and job of what has to be done now: the day has come or the distance is reached."""
    return [r['vehicle']+': '+r['title'] for r in due_services(data,today) if any(r[k] is not None and r[k]<=0 for k in ('days_left','km_left'))]


# Spritmonitor mapping. The API answers DD.MM.YYYY dates and plain numbers.
def remote_date(value):
    m=re.fullmatch(r'(\d{1,2})\.(\d{1,2})\.(\d{4})',str(value or '').strip())
    if m: return date(int(m.group(3)),int(m.group(2)),int(m.group(1))).isoformat()
    return day(str(value or '')[:10],True)

def remote_number(row,*keys):
    for key in keys:
        value=row.get(key)
        if isinstance(value,(int,float)) and not isinstance(value,bool): return value
        if isinstance(value,str):
            try: return float(value.replace(',','.'))
            except ValueError: continue
    return None

def import_remote(data,vehicle_id,rows,today):
    """Add remote fuel ups that are not yet stored. Returns the number of new entries."""
    vehicle=find(vehicles(data),vehicle_id,'Fahrzeug')
    known={str(f.get('remote_id')) for f in fuelings(data) if f.get('remote_id')}
    added=0
    for row in rows[:1000]:
        if not isinstance(row,dict) or row.get('id') in (None,'') or str(row['id']) in known: continue
        try:
            odo=remote_number(row,'odometer'); qty=remote_number(row,'quantity'); price=remote_number(row,'price','cost','costs')
            kind=str(row.get('type','full'))
            if kind=='invalid' or odo is None or qty is None: continue
            entry={'id':uuid4().hex,'version':1,'client_id':uuid4().hex,'remote_id':str(row['id']),'vehicle':vehicle['id'],
                   'date':remote_date(row.get('date')),'odometer':int(odo),'quantity':round(float(qty),3),
                   'price_cents':int(round((price or 0)*100)),'fill':'partial' if kind=='notfull' else 'first' if kind=='first' else 'full',
                   'station':txt(str(row.get('stationname') or row.get('location') or '')[:80],80),'note':txt(str(row.get('note') or '')[:300],300),'details':remote_details(row),'created_by':'spritmonitor'}
        except (ValueError,TypeError): continue
        if len(fuelings(data))>=MAX_FUELINGS: break
        fuelings(data).append(entry); known.add(entry['remote_id']); added+=1
    return added

def pending_push(data,vehicle_id):
    return [f for f in fuelings(data) if f['vehicle']==vehicle_id and not f.get('remote_id')]

def push_params(entry,link,previous_odometer=None):
    """Query parameters for adding a fuel up; the client id makes a retry store it only once."""
    y,m,d=entry['date'].split('-')
    params={'date':f'{d}.{m}.{y}','type':{'full':'full','partial':'notfull','first':'first'}[entry['fill']],
            'odometer':str(entry['odometer']),'quantity':str(entry['quantity']),'price':f"{entry['price_cents']/100:.2f}",
            'clientid':entry['client_id']}
    if previous_odometer is not None and entry['odometer']>previous_odometer: params['trip']=str(entry['odometer']-previous_odometer)
    for key in ('fuelsortid','quantityunitid','currencyid'):
        if link.get(key) is not None: params[key]=str(link[key])
    if entry.get('station'): params['stationname']=entry['station']
    if entry.get('note'): params['note']=entry['note']
    details=entry.get('details') or {}
    for key in ('location','country','trip','fuelsortid','charging_power','charging_duration'):
        if key in details: params[key]=str(details[key])
    if 'percent' in details and entry['fill']=='partial': params['percent']=str(details['percent'])
    for key,values in [('attributes',[details.get('tires'),details.get('style'),*details.get('extras',[])]),
                       ('streets',details.get('streets',[])),('charge_info',[details.get('current'),details.get('source')])]:
        if any(values): params[key]=','.join(filter(None,values))
    return params

def link_defaults(fuel,rows):
    """Fuel sort, unit and currency from the newest remote fuel up, else sensible defaults."""
    for row in rows or []:
        if isinstance(row,dict) and row.get('fuelsortid') is not None:
            out={}
            for key in ('fuelsortid','quantityunitid','currencyid'):
                value=remote_number(row,key)
                if value is not None: out[key]=int(value)
            if out: return out
    return {'diesel':{'fuelsortid':1,'quantityunitid':1,'currencyid':0},'electric':{'fuelsortid':19,'quantityunitid':5,'currencyid':0}}.get(fuel,{'fuelsortid':6,'quantityunitid':1,'currencyid':0})
