from datetime import date,datetime,timedelta
from calendar import monthrange
from copy import deepcopy
from uuid import uuid4
from .kitty import run_due
from .currency import clean_currency,clean_units
from .availability import clean_calendar, clock_minutes, find_slot
from .holidays import REGIONS
from .shopping import wake_items
from .rooms import assign_rooms, task_room_fields
from .push_texts import PUSH_LANGUAGES, push_language, tx
from .celebrations import DEFAULTS as CELEBRATION_DEFAULTS, clean_celebrations
import re
import base64, io
from PIL import Image, ImageOps
DAYS=list(range(7))
def monday(day): return day-timedelta(days=day.weekday())
def initial(): return {'people':[],'tasks':[],'weeks':{},'revision':0}

MAX_TASKS=500
MAX_PEOPLE=30

def reset_household(data,confirmation):
    """Clear household content while retaining the administrator's password."""
    if confirmation!='RESET': raise ValueError('Löschen muss ausdrücklich bestätigt werden.')
    result=initial()
    result['revision']=data['revision']
    result['settings']={**preferences(result),'password_hash':data.get('settings',{}).get('password_hash','')}
    # A device a reward switched on still has to go off again.
    if data.get('reward_sessions'): result['reward_sessions']=deepcopy(data['reward_sessions'])
    return result

SEASON_IDS=('newyear','spring','easter','summer','autumn','halloween','advent','christmas','yearend')

LEVEL_TITLES=[[1,'Alltagsstarter','Getting started'],[3,'Routinenprofi','Routine pro'],[6,'Organisationstalent','Organiser'],[10,'Haushaltsheld','Household hero'],[20,'Alltagsmeister','Everyday expert'],[50,'Haushaltslegende','Household legend']]

# The first four widgets shipped first. Layouts saved before the others existed stay valid.
WALL_WIDGETS_090=('calendar','meals','shopping','weather','tomorrow','progress','missions','overdue','unassigned','pantry','maintenance','projects','pets')
WALL_EXTRA_SWITCHES=tuple('wall_'+k for k in WALL_WIDGETS_090[4:])
# Cards that came with 0.91. 0.90 refuses a layout that names them, so pack_wall keeps them apart.
WALL_WIDGETS_091=('timetable','waste','countdown','note','devices')
# The same for the cards that came with 0.92, see set_apart.
WALL_WIDGETS_092=('booking','polls','board','trips')
WALL_WIDGETS=(*WALL_WIDGETS_090,*WALL_WIDGETS_091,*WALL_WIDGETS_092)
WALL_NEW_SWITCHES=tuple('wall_'+k for k in (*WALL_WIDGETS_091,*WALL_WIDGETS_092))
WALL_SWITCHES=('wall_season','wall_clock','wall_date','wall_tasks','wall_empty_people','wall_calendar','wall_meals','wall_shopping','wall_weather','wall_forecast',*WALL_EXTRA_SWITCHES,*WALL_NEW_SWITCHES)

def preferences(data):
    settings=bring_back(unpack_wall(data.get('settings',{})))
    return {'currency':'','units':'','seasonal_greetings':True,'facts_enabled':True,'recall_recipient':'','receipt_ai':False,'recalls_enabled':False,'recall_region':'','warning_entities':[],'forecast_entity':'','progress_mode':'motivation','progress_ha':False,'progress_missions':True,'progress_badges':True,'progress_seasons':True,'season_ids':list(SEASON_IDS),'progress_compare':True,'level_step':100,'level_growth':0,'xp_weighted':True,'xp_fixed':1,'xp_pool':False,'xp_priority':False,'xp_substitute':False,'xp_difficulty':False,'xp_responsibility':False,'streak_enabled':True,'streak_target':1,'streak_frequency':'weekly','weekly_bonus':0,'series_bonus':0,'series_bonus_every':7,'level_titles':[list(t) for t in LEVEL_TITLES],'planned_time':True,'actual_time':True,'guide_done':False,'vacation_mode':False,'vacations':[],'shopping_enabled':True,'pantry_enabled':True,'recipes_enabled':True,'meals_enabled':True,'meal_breakfast':False,'maintenance_enabled':True,'challenges_enabled':False,'projects_enabled':True,'vehicles_enabled':False,'pets_enabled':False,'timetable_enabled':False,'household_type':'','home_type':'','welcome':False,'kitty_enabled':False,'booking_enabled':False,'polls_enabled':False,'board_enabled':False,'moves_enabled':False,'trips_enabled':False,'vitals_enabled':False,'homeoffice_enabled':any(x.get('homeoffice') or x.get('homeoffice_mode')=='weekly' or x.get('homeoffice_weeks') for x in data.get('people',[])),'medicine_enabled':False,'cycle_enabled':False,'todos_enabled':False,'messages_enabled':False,'connected_enabled':False,'rewards_enabled':False,'family_enabled':False,'finance_enabled':False,'ai_enabled':False,'ai_text_entity':'','ai_image_entity':'','holiday_region':'','holiday_school':False,'holiday_public':False,'ha_lists':True,'wall_idle':5,'wall_photos':'','wall_night':True,'wall_tasks':True,'wall_calendar':True,'wall_meals':True,'wall_shopping':True,'wall_weather':False,'wall_forecast':True,'wall_weather_entity':'','wall_clock':True,'wall_date':True,'wall_season':False,'wall_empty_people':False,**{k:False for k in (*WALL_EXTRA_SWITCHES,*WALL_NEW_SWITCHES)},'wall_options':{},'wall_layout':{},'wall_background':{},'wall_profile_switch':True,'wall_calendar_view':{},'wall_tick':{},'wall_keyboard':'','reward_events':False,'celebrations':dict(CELEBRATION_DEFAULTS),'wall_profiles':[],'wall_experience':clean_wall_experience({}),'wall_accessibility':clean_wall_accessibility({}),**{k:v for k,v in settings.items() if k in ('currency','units','seasonal_greetings','facts_enabled','reward_events','celebrations','recall_recipient','receipt_ai','recalls_enabled','recall_region','warning_entities','forecast_entity','progress_mode','progress_ha','progress_missions','progress_badges','progress_seasons','season_ids','progress_compare','level_step','level_growth','xp_weighted','xp_fixed','xp_pool','xp_priority','xp_substitute','xp_difficulty','xp_responsibility','streak_enabled','streak_target','streak_frequency','weekly_bonus','series_bonus','series_bonus_every','level_titles','planned_time','actual_time','guide_done','vacation_mode','vacations','shopping_enabled','pantry_enabled','recipes_enabled','meals_enabled','meal_breakfast','maintenance_enabled','challenges_enabled','projects_enabled','vehicles_enabled','pets_enabled','timetable_enabled','kitty_enabled','booking_enabled','polls_enabled','board_enabled','moves_enabled','trips_enabled','vitals_enabled','household_type','home_type','welcome','homeoffice_enabled','medicine_enabled','cycle_enabled','todos_enabled','messages_enabled','connected_enabled','rewards_enabled','family_enabled','finance_enabled','ai_enabled','ai_text_entity','ai_image_entity','holiday_region','holiday_school','holiday_public','ha_lists','wall_idle','wall_photos','wall_night','wall_tasks','wall_calendar','wall_meals','wall_shopping','wall_weather','wall_forecast','wall_weather_entity','wall_clock','wall_date','wall_season','wall_empty_people','wall_layout','wall_background','wall_profile_switch','wall_tick','wall_keyboard','wall_calendar_view',*WALL_EXTRA_SWITCHES,*WALL_NEW_SWITCHES,'wall_options','wall_profiles','wall_experience','wall_accessibility')}}

WALL_IDLE=(0,1,2,5,10,30)
def clean_avatar(value):
    """Small, metadata-free local profile photo; never retain an original upload."""
    if value=='': return ''
    if not isinstance(value,str) or len(value)>180000: raise ValueError('Profilbild zu groß oder ungültig.')
    try:
        raw=base64.b64decode(value,validate=True)
        if len(raw)>128*1024: raise ValueError()
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or im.width<1 or im.height<1 or im.width*im.height>512*512 or getattr(im,'is_animated',False): raise ValueError()
            photo=ImageOps.fit(ImageOps.exif_transpose(im).convert('RGB'),(128,128),method=Image.Resampling.LANCZOS)
            clean=Image.new('RGB',(128,128)); clean.paste(photo)
            out=io.BytesIO(); clean.save(out,format='PNG')
            if out.tell()>64*1024: raise ValueError()
        return base64.b64encode(out.getvalue()).decode('ascii')
    except (ValueError,TypeError,OSError,Image.DecompressionBombError) as err:
        raise ValueError('Profilbild nicht lesbar oder zu groß.') from err

def clean_wall_experience(value):
    """Wall-only presentation options. No network credentials or private records."""
    if not isinstance(value,dict) or set(value)-{'mode','source','position','fit','scale','overlays','actions'}: raise ValueError('Ungültige Wanddisplay-Erweiterung.')
    mode=value.get('mode','photos')
    if mode not in ('photos','video','camera','website','clock'): raise ValueError('Ungültiger Bildschirmschoner.')
    source=value.get('source','')
    if not isinstance(source,str) or len(source)>500 or any(ord(c)<32 for c in source): raise ValueError('Ungültige Medienquelle.')
    if source and mode=='video' and not re.fullmatch(r'media-source://[^\s]{1,480}',source): raise ValueError('Ungültiges Video.')
    if source and mode=='camera' and not re.fullmatch(r'camera\.[a-z0-9_]{1,150}',source): raise ValueError('Ungültige Kamera.')
    def https_url(url):
        from urllib.parse import urlsplit
        try:
            parts=urlsplit(url)
            return parts.scheme=='https' and bool(parts.hostname) and not parts.username and not parts.password and not parts.fragment and not parts.query and not any(c.isspace() for c in url)
        except ValueError: return False
    if source and mode=='website' and not https_url(source): raise ValueError('Nur HTTPS ohne Zugangsdaten, Query oder Fragment.')
    if mode in ('photos','clock'): source=''
    position=value.get('position','bottom-left')
    if position not in ('top-left','top-center','top-right','center-left','center','center-right','bottom-left','bottom-center','bottom-right'): raise ValueError('Ungültige Position.')
    fit=value.get('fit','cover')
    if fit not in ('cover','contain'): raise ValueError('Ungültige Bildgröße.')
    scale=value.get('scale',100)
    if type(scale) is not int or not 40<=scale<=100: raise ValueError('Ungültige Mediengröße.')
    overlays=value.get('overlays',['clock','tasks'])
    if not isinstance(overlays,list) or len(overlays)>4 or any(x not in ('clock','tasks','weather','next') for x in overlays) or len(set(overlays))!=len(overlays): raise ValueError('Ungültige Anzeigeelemente.')
    actions=value.get('actions',[])
    if not isinstance(actions,list) or len(actions)>8: raise ValueError('Ungültige Schnellaktionen.')
    cleaned=[]; seen=set()
    for a in actions:
        if not isinstance(a,dict) or set(a)-{'id','title','kind','content'}: raise ValueError('Ungültige Schnellaktion.')
        key,title,kind,content=a.get('id'),a.get('title'),a.get('kind'),a.get('content','')
        if not isinstance(key,str) or not re.fullmatch(r'[a-z0-9_-]{1,40}',key) or key in seen: raise ValueError('Ungültige Aktions-ID.')
        if not isinstance(title,str) or not title.strip() or len(title)>60 or kind not in ('info','contacts','babysitter','link','wifi','wifi_local','private'): raise ValueError('Ungültige Schnellaktion.')
        if not isinstance(content,str) or len(content)>2000: raise ValueError('Ungültiger Aktionsinhalt.')
        if kind in ('wifi_local','private') and content: raise ValueError('Geschützte Inhalte separat hinterlegen.')
        if kind=='link' and not https_url(content): raise ValueError('Nur HTTPS ohne Zugangsdaten, Query oder Fragment.')
        if kind=='wifi' and not re.fullmatch(r'image\.[a-z0-9_]{1,150}',content): raise ValueError('WLAN-QR als HA-Bildentität wählen.')
        seen.add(key);cleaned.append({'id':key,'title':title.strip(),'kind':kind,'content':content})
    return {'mode':mode,'source':source,'position':position,'fit':fit,'scale':scale,'overlays':list(overlays),'actions':cleaned}

def clean_wall_accessibility(value):
    """Display preferences only; never grant HA permissions."""
    if not isinstance(value,dict) or set(value)-{'privacy','kiosk','kiosk_quick','idle_lock','contrast','eink','patterns','font','text_scale','reduced_motion','large_targets','opacity','background'}: raise ValueError('Ungültige Wanddisplay-Bedienhilfen.')
    result={'privacy':'off','kiosk':False,'kiosk_quick':False,'idle_lock':5,'contrast':False,'eink':False,'patterns':False,'font':'system','text_scale':100,'reduced_motion':False,'large_targets':False,'opacity':100,'background':'theme',**value}
    for key in ('kiosk','kiosk_quick','contrast','eink','patterns','reduced_motion','large_targets'):
        if type(result[key]) is not bool: raise ValueError('Ungültige Bedienhilfe.')
    for key,allowed in (('privacy',('off','discreet','locked')),('font',('system','sans','serif','mono')),('background',('theme','calm','gradient','plain'))):
        if result[key] not in allowed: raise ValueError('Ungültige Anzeigeoption.')
    for key,lo,hi in (('idle_lock',1,30),('text_scale',100,160),('opacity',70,100)):
        if type(result[key]) is not int or not lo<=result[key]<=hi: raise ValueError('Ungültiger Anzeigewert.')
    return result

def clean_wall_keyboard(value):
    """How somebody types on a display: with the keyboard of its system, or with the one Alltagshub draws."""
    return value if value in ('system','own') else ''

def clean_wall_tick(value):
    """What a display shows when a task is ticked off there. Anything unknown means: nothing extra."""
    if not isinstance(value,dict) or not value: return {}
    return {'tick':value.get('tick') if value.get('tick') in ('off','confetti','seasonal') else 'off','tick_days':value.get('tick_days') is not False}

# Drawn scenes that ship with the frontend (static/wall-scenes.js).
WALL_SCENES=('hills','mountains','sea','forest','sunset','winter')

def clean_wall_background(value):
    """What is shown behind the wall cards. Empty means the default. Pictures are only named, never embedded."""
    if not isinstance(value,dict) or set(value)-{'mode','image','scene','dim'}: raise ValueError('Ungültiger Hintergrund.')
    if not value: return {}
    mode=value.get('mode')
    if mode not in ('theme','calm','gradient','plain','image','scene'): raise ValueError('Ungültiger Hintergrund.')
    if mode not in ('image','scene'): return {'mode':mode}
    image,dim=value.get('image',''),value.get('dim',30 if mode=='image' else 0)
    if type(dim) is not int or not 0<=dim<=80: raise ValueError('Ungültiger Anzeigewert.')
    if mode=='scene':
        if value.get('scene') not in WALL_SCENES: raise ValueError('Ungültiger Hintergrund.')
        return {'mode':mode,'scene':value['scene'],'dim':dim}
    if not isinstance(image,str) or not re.fullmatch(r'(?:[0-9a-f]{64})?',image): raise ValueError('Ungültiges Hintergrundbild.')
    return {'mode':mode,'image':image,'dim':dim}

def clean_wall_calendar(value):
    """Cards or a calendar over the whole wall. Display only: HA still checks every calendar on reading."""
    if not isinstance(value,dict) or set(value)-{'mode','range','group','tasks','calendars'}: raise ValueError('Ungültige Kalenderansicht.')
    out={}
    for key,allowed in (('mode',('cards','calendar')),('range',('day','week','month')),('group',('person','together'))):
        if key in value:
            if value[key] not in allowed: raise ValueError('Ungültige Kalenderansicht.')
            out[key]=value[key]
    if 'tasks' in value:
        if type(value['tasks']) is not bool: raise ValueError('Ungültige Kalenderansicht.')
        out['tasks']=value['tasks']
    if 'calendars' in value:
        rows=value['calendars']
        if not isinstance(rows,dict) or len(rows)>20 or any(not isinstance(k,str) or not re.fullmatch(r'calendar\.[a-z0-9_]{1,150}',k) or not isinstance(v,str) or len(v)>100 for k,v in rows.items()): raise ValueError('Ungültige Kalenderauswahl.')
        out['calendars']=dict(rows)
    return out

def without_092(value):
    """The same settings as 0.91 would know them."""
    if isinstance(value,dict): return {k:without_092(v) for k,v in value.items() if k not in WALL_WIDGETS_092 and k not in ('wall_'+x for x in WALL_WIDGETS_092)}
    return [without_092(x) for x in value if not (isinstance(x,str) and x in WALL_WIDGETS_092)] if isinstance(value,list) else value
def set_apart(prefs):
    """0.91 refuses a display that names the cards of 0.92. It gets a version it knows, the full one waits next to it."""
    out=dict(prefs); full={}
    for key in ('wall_layout','wall_options'):
        known=without_092(prefs[key])
        if known!=prefs[key]: full[key]=prefs[key]; out[key]=known
    known=without_092(prefs['wall_profiles']); rows={p['id']:p for p,q in zip(prefs['wall_profiles'],known) if p!=q}
    if rows: full['wall_profiles']=rows; out['wall_profiles']=known
    return {**out,'wall_new':full}
def bring_back(settings):
    """The full version again, as long as nobody changed the display with 0.91 in between."""
    full=settings.get('wall_new')
    if not isinstance(full,dict) or not full: return settings
    try:
        out=dict(settings)
        for key in ('wall_layout','wall_options'):
            if key in full and without_092(full[key])==settings.get(key,{}): out[key]=deepcopy(full[key])
        if full.get('wall_profiles'): out['wall_profiles']=[deepcopy(full['wall_profiles'][p['id']]) if without_092(full['wall_profiles'].get(p['id']))==p else p for p in settings.get('wall_profiles',[])]
        return out
    except (TypeError,KeyError,AttributeError): return settings

def pack_wall(prefs):
    """Store what 0.90 would refuse in a place of its own, so that going back to 0.90 keeps every display."""
    def split(layout,switches=None,options=None):
        old=dict(layout); extra={}
        if 'order' in layout:
            old['order']=[x for x in layout['order'] if x in WALL_WIDGETS_090]
            if old['order']!=layout['order']: extra['order']=list(layout['order'])
        for key in ('card_sizes','zones'):
            rows={k:v for k,v in layout.get(key,{}).items() if k in WALL_WIDGETS_091}
            if rows: extra[key]=rows; old[key]={k:v for k,v in layout[key].items() if k not in rows}
        if switches is not None:
            rows={k:v for k,v in switches.items() if k in WALL_NEW_SWITCHES}
            if rows: extra['settings']=rows; old['settings']={k:v for k,v in switches.items() if k not in rows}
        if options: extra['options']=options; old.pop('options',None)
        return old,extra
    out=dict(prefs); layout,first=split(prefs['wall_layout']); rows=[]; profiles={}
    for profile in prefs['wall_profiles']:
        row,extra=split(profile,profile.get('settings',{}),profile.get('options')); rows.append(row)
        if extra: profiles[profile['id']]=extra
    out.update(wall_layout=layout,wall_profiles=rows,wall_next={**({'layout':first} if first else {}),**({'profiles':profiles} if profiles else {})})
    return out

def unpack_wall(settings):
    """The settings with the parts from pack_wall in their place again."""
    extra=settings.get('wall_next')
    if not isinstance(extra,dict) or not extra: return settings
    def join(layout,add):
        out=deepcopy(layout)
        # An order changed by 0.90 in between wins. The new cards then follow at the end.
        if 'order' in add and [x for x in add['order'] if x in WALL_WIDGETS_090]==layout.get('order'): out['order']=list(add['order'])
        for key in ('card_sizes','zones','settings'):
            if key in add: out[key]={**out.get(key,{}),**add[key]}
        if 'options' in add: out['options']=deepcopy(add['options'])
        return out
    try:
        out={**settings}
        if extra.get('layout'): out['wall_layout']=join(settings.get('wall_layout',{}),extra['layout'])
        if extra.get('profiles'): out['wall_profiles']=[join(p,extra['profiles'].get(p['id'],{})) for p in settings.get('wall_profiles',[])]
        return out
    except (TypeError,KeyError,AttributeError): return settings

WALL_LAYOUT_KEYS=('order','size','width_percent','card_sizes','density','zones','side')

WALL_CLOCK=re.compile(r'(?:[01]\d|2[0-3]):[0-5]\d')
WALL_DEVICES=re.compile(r'(?:light|switch|input_boolean|fan|cover|climate|sensor|binary_sensor|scene|script|lock|media_player)\.[a-z0-9_]{1,150}')
WALL_PARTS=('morning','evening')
def clean_wall_options(value):
    """What a display shows and does since 0.91. Missing keys follow the default display, then the built-in values."""
    if not isinstance(value,dict): raise ValueError('Ungültige Einstellungen.')
    def text(x,most,empty=True):
        if not isinstance(x,str) or len(x)>most or any(ord(c)<32 and c!='\n' for c in x) or not empty and not x.strip(): raise ValueError('Ungültiger Text für das Wanddisplay.')
        return x.strip()
    def clock(x):
        if not isinstance(x,str) or not WALL_CLOCK.fullmatch(x): raise ValueError('Ungültige Uhrzeit.')
        return x
    out={}
    for key,v in value.items():
        if key in ('night','devices_tap','rest_first','home_only','burn_in'):
            if type(v) is not bool: raise ValueError('Ungültige Einstellungen.')
            out[key]=v
        elif key in ('night_from','night_to'): out[key]=clock(v)
        elif key in ('night_dim','photo_seconds','clock_size','idle','motion_dark'):
            lo,hi={'motion_dark':(0,240),'night_dim':(0,90),'photo_seconds':(5,3600),'clock_size':(50,200),'idle':(0,240)}[key]
            if type(v) is not int or not lo<=v<=hi: raise ValueError('Ungültiger Anzeigewert.')
            out[key]=v
        elif key in ('done_tasks','timetable_range'):
            if v not in {'done_tasks':('line','list','hide'),'timetable_range':('day','week')}[key]: raise ValueError('Ungültige Anzeigeoption.')
            out[key]=v
        elif key=='photos':
            v=text(v,320)
            if v and not re.fullmatch(r'media-source://[^\s]{1,300}',v): raise ValueError('Ungültiger Fotoordner.')
            out[key]=v
        elif key=='waste':
            if not isinstance(v,str) or v and not re.fullmatch(r'calendar\.[a-z0-9_]{1,150}',v): raise ValueError('Ungültige Kalenderauswahl.')
            out[key]=v
        elif key in ('note_title','note'): out[key]=text(v,60 if key=='note_title' else 500)
        elif key=='countdowns':
            if not isinstance(v,list) or len(v)>6: raise ValueError('Höchstens 6 Countdowns.')
            rows=[]
            for row in v:
                if not isinstance(row,dict) or set(row)-{'title','date','yearly'} or type(row.get('yearly',False)) is not bool: raise ValueError('Ungültiger Countdown.')
                try: day=date.fromisoformat(row.get('date'))
                except (ValueError,TypeError): raise ValueError('Ungültiger Countdown.')
                rows.append({'title':text(row.get('title'),60,False),'date':day.isoformat(),**({'yearly':True} if row.get('yearly') else {})})
            out[key]=rows
        elif key=='devices':
            if not isinstance(v,list) or len(v)>16 or any(not isinstance(x,str) or not WALL_DEVICES.fullmatch(x) for x in v) or len(set(v))!=len(v): raise ValueError('Ungültige Geräteauswahl.')
            out[key]=list(v)
        elif key=='motion':
            if not isinstance(v,list) or len(v)>4 or any(not isinstance(x,str) or not re.fullmatch(r'binary_sensor\.[a-z0-9_]{1,150}',x) for x in v) or len(set(v))!=len(v): raise ValueError('Ungültige Geräteauswahl.')
            out[key]=list(v)
        elif key=='home_cards':
            # Which card needs whom at home. A card without people has no rule.
            if not isinstance(v,dict) or set(v)-{'tasks',*WALL_WIDGETS}: raise ValueError('Ungültige Einstellungen.')
            for who in v.values():
                if not isinstance(who,list) or len(who)>20 or any(not isinstance(x,str) or not re.fullmatch(r'person\.[a-z0-9_]{1,150}',x) for x in who) or len(set(who))!=len(who): raise ValueError('Ungültige Einstellungen.')
            out[key]={k:list(who) for k,who in v.items() if who}
        elif key=='parts':
            if not isinstance(v,dict) or set(v)-set(WALL_PARTS): raise ValueError('Ungültige Tageszeit.')
            rows={}
            for part,row in v.items():
                if not isinstance(row,dict) or set(row)!={'from','to','cards'} or not isinstance(row['cards'],list) or any(x not in ('tasks',*WALL_WIDGETS) for x in row['cards']) or len(set(row['cards']))!=len(row['cards']): raise ValueError('Ungültige Tageszeit.')
                if clock(row['from'])==clock(row['to']): raise ValueError('Ungültige Uhrzeit.')
                rows[part]={'from':row['from'],'to':row['to'],'cards':list(row['cards'])}
            out[key]=rows
        else: raise ValueError('Ungültige Einstellungen.')
    return out

def clean_wall_layout(value):
    """Placement of wall widgets. Only the given keys are returned; missing ones use the defaults."""
    if not isinstance(value,dict) or set(value)-set(WALL_LAYOUT_KEYS): raise ValueError('Ungültige Wandanordnung.')
    out={}
    if 'order' in value:
        order=value['order']
        if not isinstance(order,list) or any(not isinstance(x,str) or x not in WALL_WIDGETS for x in order) or len(set(order))!=len(order): raise ValueError('Ungültige Widget-Reihenfolge.')
        out['order']=list(order)
    for key,allowed,error in (('size',('balanced','tasks','widgets','stacked'),'Ungültige Wandprofil-Größe.'),('density',('compact','normal','spacious'),'Ungültige Anzeigedichte.'),('side',('left','right'),'Ungültige Spaltenseite.')):
        if key in value:
            if value[key] not in allowed: raise ValueError(error)
            out[key]=value[key]
    if 'width_percent' in value:
        width=value['width_percent']
        if width is not None and (type(width) is not int or not 24<=width<=60): raise ValueError('Ungültige Spaltenbreite.')
        out['width_percent']=width
    for key,allowed,error in (('card_sizes',('compact','normal','large'),'Ungültige Kartengröße.'),('zones',('main','side'),'Ungültiger Widget-Bereich.')):
        if key in value:
            rows=value[key]
            if not isinstance(rows,dict) or set(rows)-set(WALL_WIDGETS) or any(v not in allowed for v in rows.values()): raise ValueError(error)
            out[key]=dict(rows)
    return out

def clean_wall_profiles(value):
    """Display-only overrides. Profiles never grant entity or user permissions."""
    if not isinstance(value,list) or len(value)>12: raise ValueError('Ungültige Wandprofile.')
    out=[]; seen=set()
    for profile in value:
        if not isinstance(profile,dict): raise ValueError('Ungültiges Wandprofil.')
        pid,name=profile.get('id'),profile.get('name')
        if not isinstance(pid,str) or not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,39}',pid) or pid in seen: raise ValueError('Ungültige Wandprofil-ID.')
        if not isinstance(name,str) or not name.strip() or len(name.strip())>60: raise ValueError('Ungültiger Wandprofilname.')
        seen.add(pid); settings=profile.get('settings',{})
        if not isinstance(settings,dict) or set(settings)-set(WALL_SWITCHES+('wall_weather_entity',)): raise ValueError('Ungültige Wandprofil-Einstellungen.')
        for k,v in settings.items():
            if k=='wall_weather_entity':
                if not isinstance(v,str) or (v and not re.fullmatch(r'weather\.[a-z0-9_]{1,150}',v)): raise ValueError('Ungültige Wetterentität.')
            elif type(v) is not bool: raise ValueError('Ungültige Wandprofil-Einstellungen.')
        layout=clean_wall_layout({k:profile[k] for k in WALL_LAYOUT_KEYS if k in profile})
        people=profile.get('people'); calendars=profile.get('calendars')
        if people is not None and (not isinstance(people,list) or len(people)>100 or any(not isinstance(x,str) or not x or len(x)>100 for x in people) or len(set(people))!=len(people)): raise ValueError('Ungültige Personenauswahl.')
        if calendars is not None and (not isinstance(calendars,list) or len(calendars)>20 or any(not isinstance(x,str) or not re.fullmatch(r'calendar\.[a-z0-9_]{1,150}',x) for x in calendars) or len(set(calendars))!=len(calendars)): raise ValueError('Ungültige Kalenderauswahl.')
        experience=clean_wall_experience(profile['experience']) if 'experience' in profile else None
        access=clean_wall_accessibility(profile['accessibility']) if 'accessibility' in profile else None
        background=clean_wall_background(profile.get('background') or {})
        calendar_view=clean_wall_calendar(profile.get('calendar_view') or {})
        options=clean_wall_options(profile.get('options') or {})
        tick=clean_wall_tick(profile.get('tick')); keyboard=clean_wall_keyboard(profile.get('keyboard'))
        out.append({**({'tick':tick} if tick else {}),**({'keyboard':keyboard} if keyboard else {}),**({'options':options} if options else {}),**({'calendar_view':calendar_view} if calendar_view else {}),**({'background':background} if background else {}),**({'accessibility':access} if access is not None else {}),**({'experience':experience} if experience is not None else {}),'id':pid,'name':name.strip(),'settings':dict(settings),'order':list(WALL_WIDGETS[:4]),'size':'balanced','width_percent':None,'card_sizes':{},'density':'normal',**layout,'people':None if people is None else list(people),'calendars':None if calendars is None else list(calendars)})
    return out

def clean_preferences(value):
    if not isinstance(value,dict): raise ValueError('Ungültige Einstellungen.')
    result=preferences({'settings':value})
    for k,v in result.items():
        if k=='progress_mode':
            if v not in ('minimal','motivation','family'): raise ValueError('Ungültiger Modus.')
        elif k=='household_type':
            if v not in ('','single','family','couple','flat'): raise ValueError('Ungültige Einstellungen.')
        elif k=='home_type':
            if v not in ('','house','apartment'): raise ValueError('Ungültige Einstellungen.')
        elif k=='currency': result[k]=clean_currency(v)
        elif k=='units': result[k]=clean_units(v)
        elif k=='season_ids':
            if not isinstance(v,list) or len(v)>len(SEASON_IDS) or any(x not in SEASON_IDS for x in v) or len(set(v))!=len(v):raise ValueError('Invalid seasonal events')
            result[k]=list(v)
        elif k=='streak_frequency':
            if v not in ('daily','weekly','monthly'):raise ValueError('Invalid streak frequency')
        elif k=='level_titles':
            if not isinstance(v,list) or not 1<=len(v)<=20:raise ValueError('Invalid level titles')
            last=0
            for item in v:
                if not isinstance(item,list) or len(item)!=3 or type(item[0]) is not int or not last<item[0]<=1000000 or any(not isinstance(x,str) or not x.strip() or len(x)>60 for x in item[1:]):raise ValueError('Invalid level titles')
                last=item[0]
            if v[0][0]!=1:raise ValueError('First title starts at level 1')
            result[k]=[[n,a.strip(),b.strip()] for n,a,b in v]
        elif k in ('level_step','level_growth','streak_target','weekly_bonus','series_bonus','series_bonus_every','xp_fixed'):
            if isinstance(v,str) and v.isdigit() and len(v)<=5: v=result[k]=int(v)
            limits={'level_step':(10,10000),'level_growth':(0,1000),'xp_fixed':(1,1000),'streak_target':(1,100),'weekly_bonus':(0,1000),'series_bonus':(0,1000),'series_bonus_every':(1,52)}[k]
            if type(v) is not int or not limits[0]<=v<=limits[1]: raise ValueError('Ungültiges Ziel.')
        elif k in ('ai_text_entity','ai_image_entity'):
            if not isinstance(v,str) or (v and not re.fullmatch(r'ai_task\.[a-z0-9_]{1,200}',v)):
                raise ValueError('Ungültiger KI-Anbieter.')
        elif k=='vacations':
            if not isinstance(v,list) or len(v)>100: raise ValueError('Ungültige Urlaubszeiträume.')
            periods=[]
            for item in v:
                if not isinstance(item,dict): raise ValueError('Ungültiger Urlaub.')
                try: a,b=date.fromisoformat(item['start']),date.fromisoformat(item['end'])
                except (ValueError,TypeError,KeyError): raise ValueError('Ungültiger Urlaub.')
                if b<a or (b-a).days>366: raise ValueError('Ungültiger Urlaubszeitraum.')
                periods.append({'start':a.isoformat(),'end':b.isoformat()})
            result[k]=sorted(periods,key=lambda x:(x['start'],x['end']))
        elif k=='holiday_region':
            if not isinstance(v,str) or (v and v not in REGIONS): raise ValueError('Ungültige Region.')
        elif k=='wall_idle':
            if isinstance(v,str) and v.isdigit(): v=result[k]=int(v)
            if type(v) is not int or v not in WALL_IDLE: raise ValueError('Ungültige Einstellungen.')
        elif k=='wall_options': result[k]=clean_wall_options(v)
        elif k=='wall_layout': result[k]=clean_wall_layout(v)
        elif k=='wall_background': result[k]=clean_wall_background(v)
        elif k=='wall_calendar_view': result[k]=clean_wall_calendar(v)
        elif k=='wall_tick': result[k]=clean_wall_tick(v)
        elif k=='wall_keyboard': result[k]=clean_wall_keyboard(v)
        elif k=='wall_profiles': result[k]=clean_wall_profiles(v)
        elif k=='wall_experience': result[k]=clean_wall_experience(v)
        elif k=='wall_accessibility': result[k]=clean_wall_accessibility(v)
        elif k=='wall_weather_entity':
            if not isinstance(v,str) or (v and not re.fullmatch(r'weather\.[a-z0-9_]{1,150}',v)): raise ValueError('Ungültige Wetterentität.')
        elif k=='forecast_entity':
            if not isinstance(v,str) or v and not re.fullmatch(r'weather\.[a-z0-9_]+',v):raise ValueError('Invalid forecast')
        elif k=='warning_entities':
            if not isinstance(v,list) or len(v)>20 or any(not isinstance(i,str) or not re.fullmatch(r'(?:binary_)?sensor\.[a-z0-9_]+',i) for i in v):raise ValueError('Invalid warnings')
        elif k=='recall_recipient':
            if not isinstance(v,str) or len(v)>100:raise ValueError('Invalid recipient')
        elif k=='celebrations': result[k]=clean_celebrations(v)
        elif k=='recall_region':
            from .household_sources import REGIONS as recall_regions
            if not isinstance(v,str) or v and v not in recall_regions:raise ValueError('Invalid region')
        elif k=='wall_photos':
            if not isinstance(v,str): raise ValueError('Ungültiger Fotoordner.')
            v=result[k]=v.strip()
            if v and not re.fullmatch(r'media-source://[^\s]{1,300}',v): raise ValueError('Ungültiger Fotoordner.')
        elif type(v) is not bool: raise ValueError('Ungültige Einstellungen.')
    if not result['holiday_region']: result['holiday_school']=result['holiday_public']=False
    return pack_wall(set_apart(result))

def clean_device(value):
    if not isinstance(value,dict): raise ValueError('Ungültige Geräteverknüpfung.')
    entity=value.get('entity',''); before=value.get('from',''); after=value.get('to','')
    if not entity: return {}
    if not isinstance(entity,str) or not re.fullmatch(r'[a-z0-9_]+\.[a-z0-9_]+',entity) or not all(isinstance(v,str) and 0<len(v)<=100 and v not in ('unknown','unavailable') for v in (before,after)) or before==after: raise ValueError('Ungültige Geräteverknüpfung.')
    return {'entity':entity,'from':before,'to':after}

def clean_trigger(value):
    """What starts an event-only task: a state change, or a reading that falls below a limit for a while."""
    if not isinstance(value,dict): raise ValueError('Ungültige Geräteverknüpfung.')
    entity=value.get('entity','')
    if not entity: return {}
    if value.get('kind')=='below':
        limit,hold=value.get('below'),value.get('hold')
        if not isinstance(entity,str) or not re.fullmatch(r'sensor\.[a-z0-9_]{1,200}',entity) or type(limit) not in (int,float) or not 0<limit<=100000 or type(hold) is not int or not 1<=hold<=120: raise ValueError('Ungültige Geräteverknüpfung.')
        return {'kind':'below','entity':entity,'below':limit,'hold':hold}
    # An empty previous state means: whatever it was before.
    if value.get('from')=='': return {**clean_device({**value,'from':'\0'}),'from':''}
    return clean_device(value)

def trigger_matches(trigger,entity,before,after):
    return bool(trigger) and trigger.get('kind')!='below' and trigger.get('entity')==entity and trigger.get('to')==after and trigger.get('from') in ('',before)

def on_vacation(data,day):
    """The whole household is away: entered for the family, or everybody on their own."""
    stamp=day.isoformat()
    return any(x['start']<=stamp<=x['end'] for x in preferences(data)['vacations']) or _all_away(data.get('people',[]),day)

def _all_away(people,day): return bool(people) and all(time_off(x,day)=='away' for x in people)

def tasks_rest(data,day):
    """Nobody who takes tasks is there. Otherwise they would stay in the calendar without a person."""
    return on_vacation(data,day) or _all_away([x for x in data.get('people',[]) if x.get('days')],day)

def missed_pickup(data,task):
    """Bins cannot be put out later: the task from the collection calendar falls away while everybody is gone."""
    return task.get('mode')=='once' and str(task.get('id','')).startswith('collection-') and tasks_rest(data,date.fromisoformat(task['due_date']))

def effective_people(data):
    cache=data.get('calendar_cache',{})
    return [dict(p,calendar_blocked=cache.get(p['id'],{}).get('days',[]) if cache.get(p['id'],{}).get('config')==p.get('calendar') else []) for p in data['people']]

def device_complete(data,entity,before,after,today,now):
    if before in ('unknown','unavailable',None) or after in ('unknown','unavailable',None) or before==after: return 0
    ids={t['id'] for t in data['tasks'] if is_planned(t) and t.get('device')=={'entity':entity,'from':before,'to':after}}
    # A shared transition cannot identify which task the device actually ran.
    if len(ids)!=1: return 0
    rows=[r for r in data['weeks'].get(monday(today).isoformat(),[]) if r['task'] in ids and r['date']==today.isoformat() and not closed(r) and not r.get('device_suppressed') and not r.get('backlog_archived')]
    if len(rows)!=1: return 0
    r=rows[0]
    if dependency_blockers(data,r): return 0
    if r.get('review_pending'): return 0
    complete_checked(data,r,True,now,'device'); r['completion_source']='device'; r['completion_entity']=entity
    return 1
def dependency_blockers(data,row):
    """Names of the tasks that have to be done first.

    The latest occurrence up to the day of this one counts, from this week or the one before.
    Without such an occurrence, or when it was skipped, nothing has to wait."""
    task=next((t for t in data.get('tasks',[]) if t['id']==row.get('task')),None)
    if not task or not task.get('depends_on'): return []
    week=monday(date.fromisoformat(row['date'])); weeks=data.get('weeks',{})
    rows=[r for key in (week-timedelta(days=7),week) for r in weeks.get(key.isoformat(),[])]
    catalog={t['id']:t for t in data['tasks']}
    blocked=[]
    for pid in task['depends_on']:
        matches=[r for r in rows if r.get('task')==pid and r['date']<=row['date'] and not r.get('backlog_archived') and not r.get('skipped')]
        latest=max((r['date'] for r in matches),default=None)
        if latest and any(not r.get('done') for r in matches if r['date']==latest):
            blocked.append(catalog.get(pid,{}).get('name',pid))
    return blocked

def day_partners(tasks):
    """Which tasks belong on the same day. It counts in both directions, whichever of the two it was set on."""
    known={t['id'] for t in tasks if is_planned(t) and not t.get('event_only')}; pairs={}
    for t in tasks:
        for other in t.get('same_day',[]):
            if t['id'] in known and other in known: pairs.setdefault(t['id'],set()).add(other); pairs.setdefault(other,set()).add(t['id'])
    return pairs

def in_order(data,rows):
    """Within one day whatever has to be done first stands first. Everything else keeps its place."""
    before={t['id']:t['depends_on'] for t in data.get('tasks',[]) if t.get('depends_on')}
    if not before: return rows
    result=[]; waiting=list(rows)
    while waiting:
        # Every row waits for the ones of the same day that it depends on; clean() rules circles out.
        r=next((x for x in waiting if not any(y['date']==x['date'] and y.get('task') in before.get(x.get('task'),()) for y in waiting)),waiting[0])
        waiting.remove(r); result.append(r)
    return result

def keep_together(data,today):
    """Bring open tasks that belong on one day back together, for example after the other one was moved."""
    pairs=day_partners(data.get('tasks',[]))
    if not pairs: return False
    week=monday(today); rows=data['weeks'].get(week.isoformat()); changed=False
    if not rows: return False
    tasks={t['id']:t for t in data['tasks']}; people={p['id']:p for p in effective_people(data)}
    count={}
    for r in rows:
        if not r.get('skipped') and not r.get('backlog_archived'): count[r['task']]=count.get(r['task'],0)+1
    for r in sorted(rows,key=lambda r:(r['date'],r['id'])):
        t=tasks.get(r['task']); others=pairs.get(r['task'])
        if not t or not others or closed(r) or r.get('manual') or r.get('review_pending') or r.get('one_time') or r['date']<today.isoformat(): continue
        def held(pid): return {x['date'] for x in rows if x['task']==pid and not x.get('skipped') and not x.get('backlog_archived')}
        # The one that comes more often sets the days. With equal numbers a day somebody chose by hand counts.
        # Whatever returns some days after it was done moves by itself and never pulls anybody along.
        def leads(pid): return tasks[pid].get('mode')!='after' and (count.get(pid,0),any(x.get('manual') for x in rows if x['task']==pid),pid)>(count.get(r['task'],0),False,r['task'])
        held=[{x['date'] for x in rows if x['task']==pid and not x.get('skipped') and not x.get('backlog_archived')} for pid in sorted(others) if leads(pid)]
        def met(d): return sum(d in days for days in held)
        own={x['date'] for x in rows if x is not r and x['task']==r['task'] and not x.get('skipped')}
        free=[d for d in set().union(*held) if d>=today.isoformat() and d not in own and met(d)>met(r['date']) and (day:=date.fromisoformat(d)).weekday() in t['days'] and d>=t.get('start_date','') and (t.get('mode')!='monthly' or d[:7]==r['date'][:7]) and (t.get('vacation_keep') or not on_vacation(data,day))]
        if not free: continue
        target=min(free,key=lambda d:(-met(d),abs((date.fromisoformat(d)-date.fromisoformat(r['date'])).days),d)); day=date.fromisoformat(target)
        if r['person'] and not (r['person'] in people and available_on(people[r['person']],day)):
            load={i:sum(x['minutes'] for x in rows if x['person']==i and not x.get('skipped')) for i in people}
            options=[p for _,p in choose_candidates(t,people,[day.weekday()],week,load)]
            if not options: continue
            who=min(options,key=lambda p:(load[p['id']],p['id'])); r.update(person=who['id'],person_name=who['name'])
        r['date']=target
        if t.get('window'): reschedule_slot(data,r,rows,strict=False)
        changed=True
    if changed: rows.sort(key=lambda x:(x['date'],x['name'],x['id']))
    return changed

MAX_PENDING_PROOFS=20

def clean_proof(value):
    """Photo proof for a review: re-encoded small JPEG without metadata, never the original upload."""
    if not isinstance(value,str) or not value or len(value)>4_000_000: raise ValueError('Foto als Nachweis fehlt oder ist zu groß.')
    try:
        raw=base64.b64decode(value,validate=True)
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or im.width<1 or im.height<1 or im.width*im.height>40_000_000 or getattr(im,'is_animated',False): raise ValueError()
            photo=ImageOps.exif_transpose(im).convert('RGB')
            photo.thumbnail((720,720),Image.Resampling.LANCZOS)
            clean=Image.new('RGB',photo.size); clean.paste(photo)
            out=io.BytesIO(); clean.save(out,format='JPEG',quality=70,optimize=True)
            if out.tell()>200*1024: raise ValueError()
    except (OSError,ValueError,Image.DecompressionBombError) as err:
        raise ValueError('Foto als Nachweis ist ungültig.') from err
    return base64.b64encode(out.getvalue()).decode('ascii')

def task_conflict(data,payload,today=None):
    """A tick from a device that was offline: does it still meet the state it was made for?"""
    if 'offline_base' not in payload: return False
    base=payload['offline_base']
    if not isinstance(base,dict) or set(base)!={'done'} or type(base['done']) is not bool or type(payload.get('done')) is not bool: raise ValueError('Invalid offline baseline')
    row=next((r for rows in data.get('weeks',{}).values() for r in rows if r['id']==payload.get('id')),None)
    if row is None and today is not None: row=early_row(data,today,payload.get('id'))
    return row is None or bool(row.get('done')) not in (base['done'],payload['done'])

def ticked_at(value,now):
    """When a task was really ticked. The clock of a device only counts for the last week and never for the future."""
    if value is None: return now
    if not isinstance(value,str) or len(value)>40: raise ValueError('Invalid time')
    at=datetime.fromisoformat(value.replace('Z','+00:00'))
    if at.tzinfo is None: raise ValueError('Invalid time')
    return at.astimezone(now.tzinfo) if now-timedelta(days=7)<at<now else now

def complete_checked(data,row,done,now,actor=None,proof=None):
    task=next((x for x in data.get('tasks',[]) if x['id']==row.get('task')), {})
    if row.get('review_pending'):
        if done and actor: return
        raise ValueError('Review pending')
    if done and not row.get('done') and task.get('reviewer'):
        if not actor: raise ValueError('Submit for review in Alltagshub')
        if dependency_blockers(data,row): raise ValueError('Prerequisites incomplete')
        request={'actor':actor,'reviewer':task['reviewer'],'at':now.isoformat()}
        if task.get('photo_proof'):
            requests=data.setdefault('review_requests',{})
            if sum(1 for r in requests.values() if r.get('proof'))>=MAX_PENDING_PROOFS: raise ValueError('Zu viele Fotos warten auf Freigabe.')
            request['proof']=clean_proof(proof)
        row['review_pending']=True
        row.pop('review_returned',None)
        data.setdefault('review_requests',{})[row['id']]=request
        return
    row.pop('review_returned',None)
    if done and not row.get('done') and dependency_blockers(data,row): raise ValueError('Vorher müssen die abhängigen Aufgaben erledigt sein.')
    toggle_done(row,done,now,data)

def device_create(data,entity,before,after,today,*,weather_task=None,presence=None):
    """Create the occurrences of event-only tasks that wait for this change."""
    if before in ('unknown','unavailable',None) or after in ('unknown','unavailable',None) or before==after: return 0
    tasks=[t for t in data['tasks'] if is_planned(t) and t.get('event_only') and trigger_matches(t.get('create_trigger'),entity,before,after)]
    if weather_task and is_planned(weather_task): tasks=[weather_task]
    return sum(create_occurrence(data,t,today,presence) for t in tasks)

def create_occurrence(data,t,today,presence=None):
    """At most one open occurrence per event-only template and, unless it may repeat, one creation per day."""
    if tasks_rest(data,today) or preferences(data)['vacation_mode']: return 0
    stamp=today.isoformat(); key=monday(today).isoformat()
    rows=data['weeks'].setdefault(key,[])
    own=[r for items in data['weeks'].values() for r in items if r.get('task')==t['id']]
    if any(not closed(r) and not r.get('backlog_archived') for r in own): return 0
    earlier=sum(r['date']==stamp for r in own)
    if earlier and (not t.get('event_repeat') or earlier>=20): return 0
    people={p['id']:p for p in effective_people(data)}
    load={pid:sum(r['minutes'] for r in rows if r.get('person')==pid and not r.get('skipped')) for pid in people}
    candidates=choose_candidates(t,people,[today.weekday()],monday(today),load)
    waits=waits_for_home(t,people)
    if waits: candidates=[c for c in candidates if presence_status(c[1],presence)=='home']
    rotations=rotation_counts(data,t,monday(today),rows)
    who=min(candidates,key=lambda x:(rotations.get(x[1]['id'],0),prefers_home(t) and not home_on(x[1],today),load[x[1]['id']],x[1]['id']))[1]['id'] if candidates else ''
    rows.append({'id':t['id']+':event:'+stamp+(':'+str(earlier+1) if earlier else ''),**({'wait_home':True} if waits and not who else {}),'event_created':True,'manual':True,'task':t['id'],'name':t['name'],'description':t.get('description',''),**task_room_fields(t),'minutes':t['minutes'],**device_assignment_fields(t),**checklist_fields(t),'date':stamp,'person':who,'person_name':people[who]['name'] if who else t.get('assigned_device','Nicht zugeteilt'),'done':False})
    rows.sort(key=lambda r:(r['date'],r['name'],r['id']))
    return 1

def waits_for_home(task,people):
    """Without any linked HA person nobody could ever arrive, so the task is shared fairly instead."""
    return task.get('allocation')=='home' and any(p.get('entity','').startswith('person.') for p in people.values())

def assign_arrival(data,entity,today,presence):
    """Whoever comes home first takes over what a device created while nobody was there."""
    people={p['id']:p for p in effective_people(data)}
    person=next((p for p in people.values() if p.get('entity')==entity),None)
    if person is None or presence_status(person,presence)!='home': return 0
    tasks={t['id']:t for t in data['tasks']}; count=0
    for items in data['weeks'].values():
        for r in items:
            if not r.get('wait_home') or closed(r) or r.get('person') or r.get('backlog_archived'): continue
            task=tasks.get(r['task'])
            if not task or not eligible_for(task,person,today): continue
            r.update(person=person['id'],person_name=person['name']); r.pop('wait_home'); count+=1
    return count

def clean_reminder(value):
    if not isinstance(value,dict): raise ValueError('Ungültige Erinnerung.')
    enabled=value.get('enabled',False)
    overdue=value.get('overdue',False)
    service=value.get('service','')
    language=value.get('language','auto')
    if type(enabled) is not bool or type(overdue) is not bool: raise ValueError('Ungültige Erinnerung.')
    if not isinstance(service,str) or (service and not re.fullmatch(r'mobile_app_[a-z0-9_]{1,120}',service)): raise ValueError('Ungültiger Benachrichtigungsdienst.')
    if enabled and not service: raise ValueError('Bitte ein Benachrichtigungsgerät auswählen.')
    if language not in ('auto',)+PUSH_LANGUAGES: raise ValueError('Ungültige Sprache.')
    def clock(v):
        if not isinstance(v,str) or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',v): raise ValueError('Ungültige Erinnerungszeit.')
        return v
    flags={k:value.get(k,k=='daily_tasks') for k in ('daily_tasks','maintenance','low_stock','expiry','digest','quiet','gamification','manual_reminders','warranty','meal_gap','unassigned','shopping_pending','home_only','priority_only','private_push','tomorrow')}
    if any(type(v) is not bool for v in flags.values()): raise ValueError('Ungültige Erinnerung.')
    start=clock(value.get('quiet_start','22:00')); end=clock(value.get('quiet_end','07:00'))
    if flags['quiet'] and start==end: raise ValueError('Ruhezeit benötigt unterschiedliche Uhrzeiten.')
    escalation=value.get('escalation_days',0)
    if type(escalation) is not int or not 0<=escalation<=30: raise ValueError('Ungültige Eskalationsfrist.')
    return {'tomorrow_time':clock(value.get('tomorrow_time','19:00')),'escalation_days':escalation,'escalation_time':clock(value.get('escalation_time','20:00')),'enabled':enabled,'overdue':overdue,'service':service,'language':language,'time':clock(value.get('time','08:00')),'overdue_time':clock(value.get('overdue_time','19:00')),**flags,'quiet_start':start,'quiet_end':end}

def quiet_at(cfg,clock):
    if not cfg['quiet']: return False
    start,end=cfg['quiet_start'],cfg['quiet_end']
    return start<=clock<end if start<end else clock>=start or clock<end

def reminder_summary(data, cfg, today, own, lang, clock='23:59', person=''):
    stamp=today.isoformat(); p=preferences(data)
    lines=[]
    def group(title,items):
        if not items: return
        lines.append(title+': '+str(len(items)))
        lines.extend('• '+str(x)[:100] for x in items[:5])
        if len(items)>5: lines.append('+'+str(len(items)-5)+(tx(lang,' weitere',' more')))
    if cfg['daily_tasks']:
        group(tx(lang,'Aufgaben heute','Tasks today'),[r['name'] for r in own if r['date']==stamp])
    if cfg['maintenance'] and p['maintenance_enabled']:
        group(tx(lang,'Fällige Wartungen','Due maintenance'),[r['name'] for r in data.get('maintenance',[]) if not r['archived'] and not r['completed'] and r['due']<=stamp])
    if cfg['maintenance'] and p.get('vehicles_enabled'):
        # A car that has to go to the garage: its day has come or the distance is reached.
        from .vehicles import services_due
        group(tx(lang,'Fällige Autowartung','Due car maintenance'),services_due(data,today))
    if p['pantry_enabled']:
        if cfg['low_stock']: group(tx(lang,'Niedrige Vorräte','Low stock'),[x['name'] for x in data.get('pantry',[]) if x['quantity']<x['minimum'] and x.get('owner','') in ('',person)])
        if cfg['expiry']:
            cutoff=(today+timedelta(days=3)).isoformat()
            group(tx(lang,'MHD prüfen (bis +3 Tage)','Check best-before (within 3 days)'),[x['name']+' · '+x['expiry'] for x in data.get('pantry',[]) if x['quantity']>0 and x.get('expiry') and x['expiry']<=cutoff and x.get('owner','') in ('',person)])
    # New cross-module rules are explicit opt-ins. Push only aggregate counts, never titles or notes.
    def count_line(title,count):
        if count: lines.append(title+': '+str(count))
    if cfg.get('manual_reminders'):
        count_line(tx(lang,'Fällige gemeinsame Erinnerungen','Due shared reminders'),
            sum(not x.get('done') and (max(x['date'],x.get('snooze_date',''))<stamp or max(x['date'],x.get('snooze_date',''))==stamp and (not x.get('time') or x['time']<=clock)) for x in data.get('household_reminders',[])))
    if cfg.get('warranty') and p['maintenance_enabled']:
        cutoff=(today+timedelta(days=30)).isoformat()
        count_line(tx(lang,'Garantien laufen in 30 Tagen ab','Warranties expiring within 30 days'),
            sum(stamp<=x.get('warranty_until','')<=cutoff for x in data.get('inventory',[])))
    if cfg.get('meal_gap') and p['meals_enabled'] and not any(x['date']==stamp and x['slot'] in ('lunch','dinner') for x in data.get('meals',[])):
        lines.append(tx(lang,'Kein Mittag- oder Abendessen geplant','No lunch or dinner planned'))
    if cfg.get('unassigned'):
        count_line(tx(lang,'Fällige Aufgaben ohne Zuweisung','Due unassigned tasks'),
            sum(not closed(r) and not r.get('backlog_archived') and not r.get('person') and r.get('assignment_kind')!='device' and r['date']<=stamp for rows in data['weeks'].values() for r in rows))
    if cfg.get('shopping_pending') and p['shopping_enabled'] and not cfg['digest']:
        count_line(tx(lang,'Offene Einkaufsartikel','Open shopping items'),sum(not x['done'] for x in data.get('shopping',[])))
    if cfg['digest']:
        counts=[(tx(lang,'Offene eigene Aufgaben','Own open tasks'),sum(r['date']<=stamp for r in own))]
        if p['shopping_enabled']: counts.append((tx(lang,'Einkaufsartikel','Shopping items'),sum(not x['done'] for x in data.get('shopping',[]))))
        if p['meals_enabled']: counts.append((tx(lang,'Mahlzeiten heute','Meals today'),sum(x['date']==stamp for x in data.get('meals',[]))))
        lines.extend(k+': '+str(v) for k,v in counts)
    return '\n'.join(lines)


def presence_status(person, states):
    """Coarse current status only; never persist zones or coordinates."""
    entity=person.get('entity','')
    if not entity.startswith('person.'): return 'unknown'
    state=(states or {}).get(entity)
    if state=='home': return 'home'
    if isinstance(state,str) and state not in ('unknown','unavailable',''): return 'away'
    return 'unknown'

def tomorrow_message(data,today,person_id,lang):
    """Evening push from household data only. Appointments stay in the app, where calendar visibility is checked."""
    from .tomorrow import tomorrow_view
    from .intelligent_household import filtered_recipes
    prefs=preferences(data)
    reviews=filtered_recipes(data,[p['id'] for p in data['people'] if p.get('food')]) if prefs['recipes_enabled'] else None
    view=tomorrow_view(data,today,reviews=reviews); lines=[]
    if view['vacation']: return ''
    def names(rows): return ', '.join(str(x)[:60] for x in rows[:5])+(' +'+str(len(rows)-5) if len(rows)>5 else '')
    meals=[m['title'] for m in view['meals']]
    if meals: lines.append(tx(lang,'Essen','Meals')+': '+names(meals))
    if view['suggestion']: lines.append(tx(lang,'Idee fürs Abendessen','Dinner idea')+': '+view['suggestion']['title'][:80])
    missing=[x['name'] for x in view['missing'] if not x['on_list']]
    if missing and prefs['shopping_enabled']: lines.append(tx(lang,'Fehlt noch','Still missing')+': '+names(missing))
    if view['expiring']: lines.append(tx(lang,'Bald verbrauchen','Use soon')+': '+names([x['name'] for x in view['expiring']]))
    own=[r['name'] for r in view['tasks'] if r['person']==person_id]
    if own: lines.append(tx(lang,'Deine Aufgaben','Your tasks')+': '+names(own))
    return '\n'.join(lines)

def full_week(data,today,person_id,lang):
    """On Sunday: a word of warning while there is still time to hand something over."""
    if today.weekday()!=6: return ''
    from .insights import heavy_weeks
    found=next((x for x in heavy_weeks(data,today,generate(data,monday(today)+timedelta(weeks=1))) if x['next'] and x['person']==person_id),None)
    return tx(lang,'Nächste Woche wird voll für dich: {n} Min. Aufgaben','Next week is getting full for you: {n} min of tasks').format(n=found['planned']) if found else ''

def reminder_jobs(data,today,clock,language='de',presence=None):
    """Pure selection; caller persists daily deduplication before dispatch."""
    if preferences(data)['vacation_mode'] or on_vacation(data,today): return []
    stamp=today.isoformat()
    sent=data.get('reminder_sent',{})
    jobs=[]
    rows=[r for items in data['weeks'].values() for r in items if not closed(r) and not r.get('backlog_archived') and not r.get('review_pending')]
    for person in data['people']:
        cfg=clean_reminder(person.get('reminder',{}))
        if not cfg['enabled'] or quiet_at(cfg,clock): continue
        if preferences(data)['progress_mode']=='minimal' or not data.get('progress_preferences',{}).get(person['id'],{}).get('participating',True):
            cfg['gamification']=False
        if cfg.get('home_only') and presence_status(person,presence)!='home': continue
        if any(a['start']<=stamp<=a['end'] for a in person.get('absences',[])): continue
        lang=cfg['language'] if cfg['language']!='auto' else push_language(language)
        task_priorities={t['id']:t.get('priority','normal') for t in data.get('tasks',[])}
        own=[r for r in rows if r['person']==person['id'] and (not cfg.get('priority_only') or task_priorities.get(r.get('task'))=='high')]
        weather_ids={t['id'] for t in data.get('tasks',[]) if t.get('conditions',{}).get('event')}
        if cfg['daily_tasks'] and clock>cfg['time']:
            for row in own:
                if row.get('event_created') and row['task'] in weather_ids and row['date']==stamp:
                    key=person['id']+':weather-'+row['task']
                    if sent.get(key)!=stamp and row.get('weather_late'):
                        jobs.append(dict(key=key,service=cfg['service'],title='Alltagshub',message=tx(lang,'Neue Wetteraufgabe','New weather task')))
        extra=any(cfg[k] for k in ('maintenance','low_stock','expiry','digest','manual_reminders','warranty','meal_gap','unassigned','shopping_pending')) or (cfg['gamification'] and preferences(data)['challenges_enabled'])
        if extra and clock==cfg['time']:
            key=person['id']+':daily'
            message='\n'.join(filter(None,[full_week(data,today,person['id'],lang),reminder_summary(data,cfg,today,own,lang,clock,person['id'])]))
            if cfg['gamification'] and preferences(data)['challenges_enabled'] and preferences(data)['progress_mode']!='minimal':
                from .challenges import challenge_summary
                progress=challenge_summary(data,today,person['id'])
                own_progress=progress['personal']; team=progress['household']
                line=(tx(lang,'Missionen: ','Missions: ')+str(sum(g['complete'] for g in progress['goals']))+'/3 · '+(tx(lang,'Mein Wochenfortschritt','My weekly progress'))+': '+str(own_progress['points'])+'/'+str(own_progress['target'])+' Hubits · '+'Team'+': '+str(team['points'])+'/'+str(team['target'])+' Hubits')
                message='\n'.join(filter(None,[message,line]))
            if message and sent.get(key)!=stamp:
                jobs.append({'key':key,'service':cfg['service'],'title':tx(lang,'Alltagshub – Tagesübersicht','Alltagshub – daily overview'),'message':message})
        options=data.get('progress_preferences',{}).get(person['id'],{})
        progress_cfg=preferences(data)
        feedback_quiet=quiet_at({'quiet':options.get('feedback_quiet',False),'quiet_start':options.get('feedback_start','22:00'),'quiet_end':options.get('feedback_end','07:00')},clock)
        if progress_cfg['challenges_enabled'] and options.get('participating',True) and options.get('success_push') and not feedback_quiet and clock==cfg['time']:
            from .challenges import challenge_summary
            progress=challenge_summary(data,today,person['id'])
            start=(monday(today) if options.get('weekly_only') else today-timedelta(days=1)).isoformat()
            end=(today if options.get('weekly_only') else today-timedelta(days=1)).isoformat()
            if not options.get('weekly_only') or today.weekday()==6:
                profile=progress['profile']
                milestones=any(b.get('date') and start<=b['date']<=end for b in profile.get('catalog',[]))
                missions=any(m.get('completed_on') and start<=m['completed_on']<=end for m in progress.get('missions',[]))
                goal=progress['personal']['goal_met'] and today.weekday()==6
                def recent(day):return bool(day and start<=day<=end)
                shared_milestone=any(recent(b.get('date')) for b in (progress.get('shared') or {}).get('badges',[]))
                earned_xp=sum(r['xp'] for r in profile.get('receipts',[]) if recent(r['day']))
                earned_points=sum(r['points'] for r in profile.get('receipts',[]) if recent(r['day']))
                earned_xp+=sum(r['amount'] for r in profile.get('bonuses',[]) if r['active'] and recent(r['day']))
                for mission in data.get('missions',[]) if progress_cfg['progress_mode']!='minimal' else []:
                    ids=sorted(mission['participants'])
                    if person['id'] not in ids or not recent(mission.get('awarded_on')):continue
                    i=ids.index(person['id'])
                    for field in ('bonus_xp','bonus_points'):
                        total=mission.get(field,0)
                        credit=total//len(ids)+int(i<total%len(ids))
                        if field=='bonus_xp':earned_xp+=credit
                        else:earned_points+=credit
                advanced=earned_xp>0 and earned_xp>profile['level_xp'] and profile['level']>1
                new_reward=False
                if progress_cfg['rewards_enabled'] and progress_cfg['progress_mode']!='minimal':
                    from .rewards import available_on
                    shop=data.get('reward_shop',{}).get(person['id'],{})
                    adjustments=shop.get('adjustments',[])
                    redemptions=shop.get('redemptions',[])
                    earned_points+=sum(r['amount'] for r in adjustments if recent(r['date']))
                    from .points_reset import balance as account
                    balance=account(data,person['id'],profile['earned_points'])[1]
                    new_reward=any(available_on(r,today) and (not r.get('cosmetic') or not any(x.get('cosmetic')==r['cosmetic'] for x in redemptions))
                                   and balance>=r['cost'] and (earned_points>0 and balance-earned_points<r['cost'] or recent(r.get('valid_from')))
                                   for r in shop.get('rewards',[]))
                key=person['id']+':success'
                if (milestones or missions or goal or shared_milestone or advanced or new_reward) and sent.get(key)!=stamp:
                    # Do not place task names, finance, personal figures or reward titles in a push.
                    message=tx(lang,'Du hast einen neuen Erfolg erreicht. Schau dir deinen Fortschritt in Alltagshub an.','You reached a new milestone. See your progress in Alltagshub.')
                    if advanced:message=tx(lang,'Ein neues Alltagslevel ist erreicht.','You reached a new everyday level.')
                    elif missions:message=tx(lang,'Eine Mission ist abgeschlossen.','A mission is complete.')
                    elif new_reward:message=tx(lang,'Eine Belohnung ist jetzt verfügbar.','A reward is now available.')
                    elif shared_milestone:message=tx(lang,'Euer Haushalt hat einen gemeinsamen Meilenstein erreicht.','Your household reached a shared milestone.')
                    elif goal:message=tx(lang,'Dein Wochenziel ist erreicht.','You reached your weekly goal.')
                    jobs.append({'key':key,'service':cfg['service'],'title':tx(lang,'Alltagshub','Alltagshub'),'message':message})
        for kind,when,selected in (
            ('daily',cfg['time'],[r for r in own if r['date']==stamp] if cfg['daily_tasks'] and not extra else []),
            ('overdue',cfg['overdue_time'],[r for r in own if r['date']<=stamp] if cfg['overdue'] else [])):
            key=person['id']+':'+kind
            if clock!=when or not selected or sent.get(key)==stamp: continue
            title=tx(lang,'Haushalt – heute','Household – today') if kind=='daily' else tx(lang,'Haushalt – noch offen','Household – still open')
            ordered=sorted(selected,key=lambda r:({'high':0,'normal':1,'low':2}.get(task_priorities.get(r.get('task'),'normal'),1),r['date'],r['name']))
            message='\n'.join('• '+r['name'][:100] for r in ordered[:10])
            if len(ordered)>10: message+='\n+'+str(len(ordered)-10)+(tx(lang,' weitere',' more'))
            jobs.append({'key':key,'service':cfg['service'],'title':title,'message':message})
        if person.get('homeoffice_mode')=='weekly' and person.get('homeoffice_ask') and today.weekday()==6 and clock==cfg['time'] and (today+timedelta(days=1)).isoformat() not in person.get('homeoffice_weeks',{}) and sent.get(person['id']+':homeoffice')!=stamp and not all(time_off(person,today+timedelta(days=n)) for n in range(1,6)):
            jobs.append({'key':person['id']+':homeoffice','service':cfg['service'],'title':tx(lang,'Homeoffice','Working from home'),'message':tx(lang,'An welchen Tagen arbeitest du nächste Woche zu Hause? Trag es in Alltagshub ein.','On which days do you work from home next week? Enter it in Alltagshub.')})
        if cfg['tomorrow'] and clock==cfg['tomorrow_time'] and sent.get(person['id']+':tomorrow')!=stamp:
            message=tomorrow_message(data,today,person['id'],lang)
            if message: jobs.append({'key':person['id']+':tomorrow','service':cfg['service'],'title':tx(lang,'Morgen im Blick','Tomorrow at a glance'),'message':message})
        escalation=cfg['escalation_days']
        cutoff=(today-timedelta(days=escalation)).isoformat()
        key=person['id']+':escalation'
        overdue=[r for r in own if r['date']<=cutoff and not dependency_blockers(data,r)] if escalation else []
        if escalation and clock==cfg['escalation_time'] and overdue and sent.get(key)!=stamp:
            jobs.append({'key':key,'service':cfg['service'],'title':tx(lang,'Haushalt – länger überfällig','Household – overdue escalation'),'message':tx(lang,'Länger überfällige Aufgaben','Long-overdue tasks')+': '+str(len(overdue))})
    for job in jobs:
        owner=next((x for x in data['people'] if x['id']==job['key'].rsplit(':',1)[0]),None)
        if owner and owner.get('reminder',{}).get('private_push'): job['message']=tx(owner['reminder'].get('language') if owner['reminder'].get('language') not in (None,'auto') else push_language(language),'Bitte öffne Alltagshub für deine Erinnerungen.','Open Alltagshub to review your reminders.')
    combined={}
    for job in jobs:
        who=job['key'].rsplit(':',1)[0]
        if who in combined:
            old=combined[who]; old.setdefault('keys',[old['key']]).append(job['key'])
            old['message']+='\n\n'+job['message']
        else: combined[who]=job
    return list(combined.values())

def is_planned(task):
    return task.get('planned','days' in task)

PRIORITIES=('low','normal','high')
def clean_priority(value):
    if value not in PRIORITIES: raise ValueError('Ungültige Priorität.')
    return value

def clean_project(value):
    if not isinstance(value,str) or len(value.strip())>100 or any(ord(x)<32 for x in value): raise ValueError('Ungültiger Projektname.')
    return ' '.join(value.split())

def project_summary(data,today):
    """Project progress counts tasks, not historical repetitions."""
    week=monday(today).isoformat()
    tasks={t['id']:t for t in data['tasks'] if t.get('project')}
    occurrences={}
    for key,rows in data['weeks'].items():
        for r in rows:
            t=tasks.get(r['task'])
            if not t or r.get('skipped'): continue
            if (t.get('mode')=='once' and r.get('one_time')) or (t.get('mode')!='once' and not r.get('one_time') and key==week):
                occurrences.setdefault(t['id'],[]).append(r)
    groups={}
    for t in tasks.values():
        name=t['project']; group=groups.setdefault(name.casefold(),{'name':name,'tasks':[],'done':0,'total':0,'open':0,'unscheduled':0})
        rows=occurrences.get(t['id'],[]) if is_planned(t) else []
        if rows and t.get('mode')=='once': rows=[max(rows,key=lambda x:x['date'])]
        complete=bool(rows) and all(r['done'] for r in rows)
        group['total']+=1; group['done']+=int(complete); group['open']+=int(bool(rows) and not complete); group['unscheduled']+=int(not rows)
        group['tasks'].append({'id':t['id'],'name':t['name'],'priority':t.get('priority','normal'),'done':complete,'scheduled':bool(rows),'due_date':min((r['date'] for r in rows if not r['done']),default='')})
    return sorted(groups.values(),key=lambda g:g['name'].casefold())

def claim_person(people,user_id,owner_for_entity):
    if not user_id: return ''
    matches=[p['id'] for p in people if p.get('entity') and owner_for_entity(p['entity'])==user_id]
    return matches[0] if len(matches)==1 else ''

def reschedule_slot(data,row,rows,*,strict=True):
    task=next((t for t in data['tasks'] if t['id']==row['task']),{})
    row.pop('slot',None)
    row.pop('slot_unavailable',None)
    row.pop('allocation_info',None)
    if not task.get('window'): return
    person=next((p for p in effective_people(data) if p['id']==row.get('person')),None)
    if not person:
        row['slot_unavailable']=True
        return
    result=find_slot(data,task,person,row['date'],rows)
    if result is None:
        if strict: raise ValueError('No available time in window')
        row['slot_unavailable']=True
    else: row.update(result)


def self_assign(data,row_id,person_id,release,today):
    if not person_id or type(release) is not bool: raise ValueError('Keine eindeutige HA-Person verknüpft.')
    people={p['id']:p for p in effective_people(data)}
    person=people.get(person_id)
    row=next((r for rows in data['weeks'].values() for r in rows if r['id']==row_id),None)
    if not person or not row or closed(row) or row.get('review_pending') or row.get('backlog_archived') or (row.get('assignment_kind')=='device' and not row['minutes']) or row['date']> (monday(today)+timedelta(days=6)).isoformat(): raise ValueError('Offene Aufgabe nicht gefunden.')
    task=next((t for t in data['tasks'] if t['id']==row['task']),None)
    day=max(today,date.fromisoformat(row['date'])); owner=people.get(task.get('fixed','')) if task else None
    # Somebody ill or away cannot do their own tasks. Then everybody may help out.
    helping=not release and owner is not None and time_off(owner,day) in ('away','sick')
    if not task or (task.get('fixed') and task['fixed']!=person_id and person_id not in task.get('substitutes',[]) and not helping): raise ValueError('Aufgabe ist fest zugeteilt.')
    if release:
        if row['person']!=person_id or task.get('fixed'): raise ValueError('Nur eigene flexibel zugeteilte Aufgaben können freigegeben werden.')
        row.update(person='',person_name='Nicht zugeteilt',manual=True)
    else:
        if row['person'] or not eligible_for({**task,'fixed':''} if helping else task,person,day,True): raise ValueError('Aufgabe bereits vergeben oder Person nicht verfügbar.')
        row.update(person=person_id,person_name=person['name'],manual=True)
    reschedule_slot(data,row,data['weeks'].get(monday(date.fromisoformat(row['date'])).isoformat(),[]))

def clean_checklist(value):
    if not isinstance(value,list) or len(value)>30: raise ValueError('Maximal 30 Checklistenpunkte.')
    result=[]
    for item in value:
        if not isinstance(item,str) or not item.strip() or len(item.strip())>160: raise ValueError('Ungültiger Checklistenpunkt.')
        item=item.strip()
        if item in result: raise ValueError('Checklistenpunkte müssen eindeutig sein.')
        result.append(item)
    return result

def checklist_fields(task,row=None):
    points=list(task.get('checklist',[]))
    checked=(row or {}).get('checklist_done',[])
    days={x:v for x,v in ((row or {}).get('checklist_days') or {}).items() if x in points and x in checked}
    return {**({'checklist_days':days} if days else {}),'priority':task.get('priority','normal'),'project':task.get('project',''),'checklist':points,'checklist_done':[x for x in points if x in checked],**({'routine_period':task.get('routine_period','')} if 'routine_period' in task or 'routine_period' in (row or {}) else {}),**{key:task.get(key,0) for key in ('xp_difficulty','xp_responsibility') if key in task or key in (row or {})},**({'reward_points':task.get('reward_points',-1)} if 'reward_points' in task or 'reward_points' in (row or {}) else {})}

def toggle_checklist(row,item,done,today=None):
    """Remember the day of every ticked point: the first one is the day the task was started."""
    if row.get('review_pending') or closed(row) or type(done) is not bool or not isinstance(item,str) or item not in row.get('checklist',[]): raise ValueError('Ungültiger Checklistenpunkt oder geschlossene Aufgabe.')
    checked=set(row.get('checklist_done',[]))
    if done: checked.add(item)
    else: checked.discard(item)
    row['checklist_done']=[x for x in row['checklist'] if x in checked]
    days={x:v for x,v in (row.get('checklist_days') or {}).items() if x in checked}
    if done and today is not None: days.setdefault(item,today.isoformat())
    if days: row['checklist_days']=days
    else: row.pop('checklist_days',None)

def clean_food(value):
    """Optional admin-managed dietary instructions, stored locally; no diagnosis fields."""
    if not isinstance(value,dict) or set(value)-{"avoid","dislike","prefer","style","allergen_codes"}:
        raise ValueError("Invalid food profile")
    result={}
    for key in ("avoid","dislike","prefer","style"):
        text=value.get(key,"")
        if not isinstance(text,str) or len(text)>500:
            raise ValueError("Invalid food profile field")
        if text.strip(): result[key]=text.strip()
    if "allergen_codes" in value:
        from .kitchen_recipe import clean_allergen_codes
        codes=clean_allergen_codes(value["allergen_codes"])
        if codes: result["allergen_codes"]=codes
    return result

def planning_tags(value):
    if not isinstance(value,list) or len(value)>20 or any(not isinstance(x,str) or not x.strip() or len(x.strip())>40 for x in value): raise ValueError('Ungültige Fähigkeiten.')
    return sorted(set(x.strip().casefold() for x in value))

def assignment_rule(task,ids):
    mode=task.get('allocation','fair')
    if mode not in ('fair','rotation','pool','home'): raise ValueError('Ungültige Aufgabenverteilung.')
    substitutes=task.get('substitutes',[])
    if not isinstance(substitutes,list) or len(substitutes)>MAX_PEOPLE or any(not isinstance(x,str) or x not in ids for x in substitutes) or len(set(substitutes))!=len(substitutes): raise ValueError('Ungültige Vertretung.')
    required=planning_tags(task.get('required_skills',[]))
    if mode in ('pool','home') and (task.get('fixed') or task.get('assignment_kind')=='device'): raise ValueError('Aufgabenpool benötigt flexible Personen-Zuordnung.')
    return {**({'allocation':mode} if mode!='fair' else {}),**({'substitutes':substitutes} if substitutes else {}),**({'required_skills':required} if required else {}),**({'prefer_home':True} if task.get('prefer_home') is True and mode!='pool' else {})}

def eligible_for(task,person,day,allow_substitute=False):
    if not available_on(person,day): return False
    if not set(task.get('required_skills',[]))<=set(person.get('skills',[])): return False
    return not task.get('fixed') or task['fixed']==person['id'] or allow_substitute and person['id'] in task.get('substitutes',[])

def choose_candidates(task,people,days,week,load):
    if task.get('allocation')=='pool' or task.get('assignment_kind')=='device' and not task['minutes']: return []
    def fits(person): return not person.get('budget') or load[person['id']]+task['minutes']<=person['budget']
    candidates=[(d,p) for d in days for p in people.values() if eligible_for(task,p,week+timedelta(days=d)) and fits(p)]
    if not candidates and task.get('fixed') and task.get('substitutes'):
        candidates=[(d,p) for d in days for p in people.values() if eligible_for(task,p,week+timedelta(days=d),True) and fits(p)]
    return candidates

def rotation_counts(data,task,week,rows):
    counts={}
    if task.get('allocation')!='rotation': return counts
    for key,items in data['weeks'].items():
        if (week-timedelta(weeks=12)).isoformat()<=key<week.isoformat():
            for r in items:
                if r['task']==task['id'] and not r.get('skipped') and r.get('person'): counts[r['person']]=counts.get(r['person'],0)+1
    for r in rows:
        if r['task']==task['id'] and not r.get('skipped') and r.get('person'): counts[r['person']]=counts.get(r['person'],0)+1
    return counts

def homeoffice_fields(x,days):
    """Optional: a new choice every week, weeks that differ and the question on Sunday."""
    weeks=x.get('homeoffice_weeks',{})
    if x.get('homeoffice_mode','fixed') not in ('fixed','weekly') or not isinstance(weeks,dict) or len(weeks)>60: raise ValueError('Ungültige Homeoffice-Tage.')
    clean_weeks={}
    for key,value in weeks.items():
        try: start=date.fromisoformat(key)
        except (ValueError,TypeError): raise ValueError('Ungültige Homeoffice-Tage.')
        if start.weekday() or start.isoformat()!=key: raise ValueError('Ungültige Homeoffice-Tage.')
        clean_weeks[key]=days(value)
    return {**({'homeoffice_mode':'weekly'} if x.get('homeoffice_mode')=='weekly' else {}),**({'homeoffice_weeks':dict(sorted(clean_weeks.items()))} if clean_weeks else {}),**({'homeoffice_ask':True} if x.get('homeoffice_ask') is True else {})}

def time_off(person,day):
    """'away' when the person is not there, 'sick' when ill at home, 'home' for days off spent at home, otherwise empty."""
    stamp=day.isoformat()
    def inside(rows): return any(x['start']<=stamp<=x['end'] for x in rows)
    return 'away' if inside(person.get('absences',[])) else 'sick' if inside(person.get('sick',[])) else 'home' if inside(person.get('leave',[])) else ''

def resting(person):
    """Days without tasks: away or ill. Streaks go on afterwards. Somebody ill still eats at home and takes medicine."""
    return [*person.get('absences',[]),*person.get('sick',[])]

def home_on(person,day):
    """Works from home on this day: a week entered on its own wins over the usual days, time off over both."""
    if time_off(person,day): return False
    entered=(person.get('homeoffice_weeks') or {}).get(monday(day).isoformat())
    if entered is not None: return day.weekday() in entered
    return person.get('homeoffice_mode')!='weekly' and day.weekday() in person.get('homeoffice',[])

TIME_OFF={'away':'absences','home':'leave','sick':'sick'}
SICK_KEPT=timedelta(days=400)
def set_time_off(data,payload,today,own,admin=False):
    """Add, change or remove time off. 'away' plans nothing for the person, 'home' only means no work from home."""
    who=payload.get('people') or [own]
    if not isinstance(who,list) or not who or len(set(map(str,who)))!=len(who) or any(not isinstance(x,str) or not x for x in who): raise ValueError('Kein Haushaltsmitglied verknüpft.')
    if who!=[own] and not admin: raise ValueError('Du kannst nur deinen eigenen Urlaub ändern.')
    def period(x):
        if not isinstance(x,dict) or x.get('kind') not in TIME_OFF: raise ValueError('Ungültiger Zeitraum.')
        try: a,b=date.fromisoformat(x.get('start')),date.fromisoformat(x.get('end'))
        except (ValueError,TypeError): raise ValueError('Ungültiges Abwesenheitsdatum.')
        if b<a or (b-a).days>366: raise ValueError('Ungültiger Zeitraum.')
        return TIME_OFF[x['kind']],{'start':a.isoformat(),'end':b.isoformat()}
    old,new=(period(payload[k]) if payload.get(k) else None for k in ('old','new'))
    if not old and not new or old and len(who)!=1: raise ValueError('Ungültiger Zeitraum.')
    people=deepcopy(data['people']); known={x['id']:x for x in people}
    if not set(who)<=set(known): raise ValueError('Haushaltsmitglied nicht gefunden.')
    for pid in who:
        person=known[pid]
        if old:
            if old[1] not in person.get(old[0],[]): raise ValueError('Der Zeitraum wurde inzwischen geändert. Bitte neu laden.')
            person[old[0]]=[x for x in person[old[0]] if x!=old[1]]
        if person.get('sick'): person['sick']=[x for x in person['sick'] if x['end']>=(today-SICK_KEPT).isoformat()]
        if new and new[1] not in person.get(new[0],[]): person[new[0]]=sorted([*person.get(new[0],[]),new[1]],key=lambda x:(x['start'],x['end']))
    configure(data,people,data['tasks'],today)

HOMEOFFICE_WEEKS=26
def set_homeoffice(data,payload,today,own,admin=False):
    """Everybody enters their own days, administrators those of others as well."""
    who=payload.get('person') or own
    if not isinstance(who,str) or not who: raise ValueError('Kein Haushaltsmitglied verknüpft.')
    if who!=own and not admin: raise ValueError('Du kannst nur deine eigenen Homeoffice-Tage ändern.')
    people=deepcopy(data['people'])
    person=next((x for x in people if x['id']==who),None)
    if person is None: raise ValueError('Haushaltsmitglied nicht gefunden.')
    this=monday(today); weeks={k:v for k,v in person.get('homeoffice_weeks',{}).items() if k>=(this-timedelta(weeks=5)).isoformat()}
    if 'mode' in payload:
        person.update(homeoffice_mode=payload['mode'],homeoffice=payload.get('days',person.get('homeoffice',[])),homeoffice_ask=payload.get('ask') is True)
    else:
        try: week=date.fromisoformat(payload.get('week'))
        except (ValueError,TypeError): raise ValueError('Ungültige Homeoffice-Tage.')
        if week.weekday() or not this<=week<=this+timedelta(weeks=HOMEOFFICE_WEEKS): raise ValueError('Diese Woche lässt sich nicht mehr ändern.')
        weeks.pop(week.isoformat(),None)
        if payload.get('days') is not None: weeks[week.isoformat()]=payload['days']
    person['homeoffice_weeks']=weeks
    configure(data,people,data['tasks'],today)

def set_homeoffice_tasks(data,ids,today):
    """Which tasks go to somebody at home first."""
    if not isinstance(ids,list) or any(not isinstance(x,str) for x in ids): raise ValueError('Ungültige Aufgaben.')
    known={t['id'] for t in data['tasks'] if prefers_home(t,True)}
    if not set(ids)<=known: raise ValueError('Ungültige Aufgaben.')
    configure(data,data['people'],[{**{k:v for k,v in t.items() if k!='prefer_home'},**({'prefer_home':True} if t['id'] in ids else {})} for t in data['tasks']],today)

def set_task_duration(data,payload,today):
    """Take over the time a task really needs, or keep the entered one and stop asking."""
    from .insights import duration_hints
    hint=next((x for x in duration_hints(data,today) if x['task']==payload.get('id')),None)
    if not hint or payload.get('minutes')!=hint['usual']: raise ValueError('Der Vorschlag passt nicht mehr. Bitte neu laden.')
    if payload.get('keep') is True:
        ids={t['id'] for t in data['tasks']}
        data['durations_kept']={**{k:v for k,v in data.get('durations_kept',{}).items() if k in ids},hint['task']:hint['usual']}
        return
    configure(data,data['people'],[{**t,'minutes':hint['usual']} if t['id']==hint['task'] else t for t in data['tasks']],today)

def prefers_home(task,possible=False):
    """Only planned tasks for people. A pool has no assignee and a device needs nobody."""
    return is_planned(task) and task.get('allocation')!='pool' and not (task.get('assignment_kind')=='device' and not task.get('minutes')) and (possible or task.get('prefer_home') is True)

def clean(people,tasks,today=None,*,stored_avatars=None):
    today=today or date.today()
    if not isinstance(people,list) or not isinstance(tasks,list) or len(people)>MAX_PEOPLE or len(tasks)>MAX_TASKS: raise ValueError(f'Maximal {MAX_PEOPLE} Personen und {MAX_TASKS} Aufgaben.')
    def label(v):
        if not isinstance(v,str) or not v.strip() or len(v.strip())>100: raise ValueError('Bitte gültige Namen eingeben.')
        return v.strip()
    def days(v):
        if not isinstance(v,list) or any(type(d) is not int or d not in DAYS for d in v): raise ValueError('Ungültige Tage.')
        return sorted(set(v))
    def num(v,a,b):
        if type(v) is not int or not a<=v<=b: raise ValueError(f'Wert muss zwischen {a} und {b} liegen.')
        return v
    def ident(x): return label(x.get('id') or uuid4().hex)
    def iso(v):
        try: return date.fromisoformat(v).isoformat()
        except (ValueError,TypeError): raise ValueError('Ungültiges Abwesenheitsdatum.')
    def avatar(x):
        value=x['avatar']
        # Only exact matches against the same member's already persisted avatar
        # are trusted. New uploads and standalone/backup validation stay strict.
        if stored_avatars is not None and isinstance(value,str) and stored_avatars.get(x.get('id'))==value:
            return value
        return clean_avatar(value)
    def person(x):
        def spans(rows):
            if not isinstance(rows,list) or len(rows)>100: raise ValueError('Maximal 100 Abwesenheiten je Person.')
            result=[]
            for a in rows:
                if not isinstance(a,dict): raise ValueError('Ungültiges Abwesenheitsdatum.')
                start,end=iso(a.get('start')),iso(a.get('end'))
                if end<start: raise ValueError('Abwesenheitsende liegt vor dem Beginn.')
                result.append({'start':start,'end':end})
            return result
        periods,leave,sick=(spans(x.get(k,[])) for k in ('absences','leave','sick'))
        entity=x.get('entity','')
        if not isinstance(entity,str) or (entity and (not entity.startswith('person.') or len(entity)>150)): raise ValueError('Ungültige HA-Person.')
        return {'id':ident(x),'name':label(x.get('name')),'days':days(x.get('days')),'budget':num(x.get('budget',0),0,10080),'absences':periods,'entity':entity,'reminder':clean_reminder(x.get('reminder',{})),'calendar':clean_calendar(x.get('calendar',{})),'homeoffice':days(x.get('homeoffice',[])),**({'leave':leave} if leave else {}),**({'sick':sick} if sick else {}),**homeoffice_fields(x,days),**({'skills':planning_tags(x['skills'])} if x.get('skills') else {}),**({'task_preferences':planning_tags(x['task_preferences'])} if x.get('task_preferences') else {}),**({'presence_planning':True} if x.get('presence_planning') is True else {}),**({'avatar':avatar(x)} if x.get('avatar') else {}),**({'food':clean_food(x['food'])} if 'food' in x else {}),**({'org_minutes':num(x['org_minutes'],0,1200)} if x.get('org_minutes') else {})}
    p=[person(x) for x in people]
    ids={x['id'] for x in p}; t=[]
    if len(ids)!=len(p): raise ValueError('Doppelte Personen-ID.')
    for x in tasks:
        description=x.get('description','')
        if not isinstance(description,str) or len(description)>4000: raise ValueError('Beschreibung darf maximal 4000 Zeichen enthalten.')
        planned=is_planned(x)
        if type(planned) is not bool: raise ValueError('Ungültiger Planungsstatus.')
        base={'id':ident(x),'name':label(x.get('name')),'description':description.strip(),'priority':clean_priority(x.get('priority','normal')),'project':clean_project(x.get('project','')),'checklist':clean_checklist(x.get('checklist',[])),'planned':planned,**task_room_fields(x)}
        if x.get('count_from','start') not in ('start','done'): raise ValueError('Ungültiger Zählbeginn für die Wiederholung.')
        if x.get('count_from')=='done' and base['checklist']: base['count_from']='done'
        points=x.get('reward_points',-1)
        if type(points) is not int or not -1<=points<=1000: raise ValueError('Invalid reward points')
        if points!=-1: base['reward_points']=points
        for key,maximum in (('xp_difficulty',2),('xp_responsibility',1)):
            if key in x: base[key]=num(x[key],0,maximum)
        if 'routine_period' in x:
            if x['routine_period'] not in ('','morning','evening'):raise ValueError('Invalid routine period')
            base['routine_period']=x['routine_period']
        if not planned:
            t.append(base)
            continue
        base.update(assignment_rule(x,ids))
        dependencies=x.get('depends_on',[])
        if not isinstance(dependencies,list) or len(dependencies)>20 or any(not isinstance(v,str) or not v for v in dependencies) or len(set(dependencies))!=len(dependencies): raise ValueError('Ungültige Aufgabenabhängigkeit.')
        if dependencies: base['depends_on']=dependencies
        together=x.get('same_day',[])
        if not isinstance(together,list) or len(together)>20 or any(not isinstance(v,str) or not v or v==base['id'] for v in together) or len(set(together))!=len(together): raise ValueError('Ungültige Aufgabenabhängigkeit.')
        if together: base['same_day']=together
        event_only=x.get('event_only',False)
        if type(event_only) is not bool: raise ValueError('Ungültiger Geräteauslöser.')
        if x.get('conditions'):
            from .household_sources import rule
            base['conditions']=rule(x['conditions'])
            if base['conditions'].get('event'):
                base['event_only']=True
                event_only=False
        if event_only: base.update(event_only=True,create_trigger=clean_trigger(x.get('create_trigger',{})))
        for key in ('event_repeat','event_notify'):
            if x.get(key) is True and base.get('event_only'): base[key]=True
        allowed=days(x.get('days',[])); count=num(x.get('count',1),1,7); fixed=x.get('fixed') or ''
        mode=x.get('mode','weekly')
        if mode not in ('weekly','daily','monthly','once','after'): raise ValueError('Ungültiges Wiederholungsintervall.')
        assignment=x.get('assignment_kind','person')
        if assignment not in ('person','device'): raise ValueError('Ungültige Zuständigkeitsart.')
        if assignment=='device':
            entity=x.get('assigned_device','')
            if not isinstance(entity,str) or not re.fullmatch(r'[a-z_][a-z0-9_]*\.[a-z0-9_]+',entity) or len(entity)>150:
                raise ValueError('Bitte ein gültiges Gerät auswählen.')
            base.update(assignment_kind='device',assigned_device=entity,machine_minutes=num(x.get('machine_minutes',0),0,1440))
        effort=num(x.get('minutes'),0 if assignment=='device' else 1,480)
        if assignment=='device' and not effort: fixed=''
        reviewer=x.get('reviewer','')
        if not isinstance(reviewer,str) or reviewer and reviewer!='@admin' and reviewer not in ids: raise ValueError('Invalid reviewer')
        if reviewer: base['reviewer']=reviewer
        if reviewer and x.get('photo_proof') is True: base['photo_proof']=True
        window=x.get('window',[])
        if not isinstance(window,list) or window and (len(window)!=2 or clock_minutes(window[1])-clock_minutes(window[0])<max(effort,1)): raise ValueError('Invalid task window')
        if window: base['window']=list(window)
        if mode=='once':
            due=date.fromisoformat(x.get('due_date',''))
            if not 1900<=due.year<=2200: raise ValueError('Ungültiges Fälligkeitsdatum.')
            if fixed and fixed not in ids: raise ValueError('Zuständige Person fehlt.')
            t.append({**base,'days':[due.weekday()],'count':1,'minutes':effort,'fixed':fixed,'mode':'once','every':1,'monthday':1,'anchor':monday(due).isoformat(),'due_date':due.isoformat(),'device':clean_device(x.get('device',{}))})
            continue
        recovery=x.get('overdue_policy','keep')
        if recovery not in ('keep','skip','move','redistribute'): raise ValueError('Ungültige Rückstandsregel.')
        if recovery!='keep' and assignment=='person' and not event_only: base['overdue_policy']=recovery
        vacation_keep=x.get('vacation_keep',False)
        monthly_flexible=x.get('monthly_flexible',False)
        if type(vacation_keep) is not bool or type(monthly_flexible) is not bool: raise ValueError('Ungültige Planungsoption.')
        every=num(x.get('every',1),1,52)
        monthday=num(x.get('monthday',1),1,31)
        monthly_unit=x.get('monthly_unit','months')
        if monthly_unit not in ('months','quarters','years'): raise ValueError('Ungültige Kalendereinheit.')
        if not allowed: raise ValueError('Mindestens einen erlaubten Tag auswählen.')
        if mode=='weekly' and count>len(allowed): raise ValueError('Häufigkeit darf Anzahl erlaubter Tage nicht überschreiten.')
        try:
            start_date=date.fromisoformat(x['start_date']) if x.get('start_date') else None
            if start_date and not 1900<=start_date.year<=2200: raise ValueError()
            anchor=monday(start_date or date.fromisoformat(x.get('anchor') or today.isoformat())).isoformat()
        except (ValueError,TypeError): raise ValueError('Ungültiger Intervallstart.')
        after={}
        if mode=='after':
            unit=x.get('after_unit','days')
            if unit not in AFTER_UNITS: raise ValueError('Ungültige Einheit für die Wiederholung.')
            after={'after_every':num(x.get('after_every',1),1,365),'after_unit':unit}
        if mode=='daily' and every>1:
            start_date=start_date or (date.fromisoformat(anchor) if x.get('anchor') else today)
            if every%7==0 and start_date.weekday() not in allowed:
                raise ValueError('Der Wochentag des Startdatums muss für diesen Abstand erlaubt sein.')
        if mode not in ('weekly','daily','monthly'): every=1
        gap=num(x.get('min_gap_days',0),0,365)
        if gap and mode!='after' and not base.get('event_only'): base['min_gap_days']=gap
        if mode!='weekly': count=len(allowed) if mode=='daily' else 1
        if fixed and fixed not in ids: raise ValueError('Zuständige Person fehlt.')
        t.append({**base,'days':allowed,'count':count,'minutes':effort,'fixed':fixed,'mode':mode,'every':every,'monthday':monthday,'anchor':anchor,**({'monthly_unit':monthly_unit} if mode=='monthly' else {}),**({'vacation_keep':True} if vacation_keep else {}),**({'monthly_flexible':True} if monthly_flexible and mode=='monthly' else {}),**({'start_date':start_date.isoformat()} if start_date else {}),**after,'device':clean_device(x.get('device',{}))})
    if len({x['id'] for x in t})!=len(t): raise ValueError('Doppelte Aufgaben-ID.')
    lookup={x['id']:x for x in t}
    remaining={x['id']:set(x.get('depends_on',[])) for x in t}
    for key,deps in remaining.items():
        if key in deps or any(d not in lookup or not is_planned(lookup[d]) for d in deps): raise ValueError('Abhängige Aufgabe fehlt oder ist nicht geplant.')
    # A partner for the same day may be gone, then the task simply goes its own way.
    for x in t:
        if 'same_day' in x:
            x['same_day']=[v for v in x['same_day'] if v in lookup and is_planned(lookup[v])]
            if not x['same_day']: del x['same_day']
    while remaining:
        ready={k for k,v in remaining.items() if not v}
        if not ready: raise ValueError('Zyklische Aufgabenabhängigkeit.')
        remaining={k:v-ready for k,v in remaining.items() if k not in ready}
    return p,t

def monthly_interval_active(task,year,month):
    interval=task.get('every',1)*{'months':1,'quarters':3,'years':12}.get(task.get('monthly_unit','months'),1)
    if interval==1: return True
    anchor=date.fromisoformat(task.get('start_date') or task.get('anchor') or date(year,month,1).isoformat())
    distance=(year-anchor.year)*12+month-anchor.month
    return distance>=0 and distance%interval==0

def last_occurrence(data,t,before):
    """Day this task was last due or done before a date. Skipped occurrences do not count."""
    days=[completion_day(r) if r.get('done') else date.fromisoformat(r['date']) for rows in data['weeks'].values() for r in rows if r['task']==t['id'] and not r.get('skipped') and r['date']<before.isoformat()]
    return max(days,default=None)

def pick_days(data,t,options,before,key=lambda x:x):
    """Narrow the days Alltagshub may choose from, so that a new period does not repeat a chore right after the last time.

    The first time is the start date the household chose. Without a better day the options stay as they are."""
    last=last_occurrence(data,t,before)
    if last is None:
        first=[x for x in options if key(x).isoformat()==t.get('start_date')]
        return first or options
    if t.get('mode')=='monthly': gap=15*t.get('every',1)*{'quarters':3,'years':12}.get(t.get('monthly_unit'),1)
    else: gap=21*t.get('every',1)//(4*max(1,t['count']))
    return [x for x in options if (key(x)-last).days>=gap] or options

def monthly_dates(data,year,month,start=None):
    """Deterministic month-wide balancing; fixed dates retain priority."""
    length=monthrange(year,month)[1]
    dates=[date(year,month,n) for n in range(1,length+1)]
    load={d:0 for d in dates}
    result={}
    tasks=sorted((t for t in data['tasks'] if is_planned(t) and not t.get('event_only')),key=lambda t:(bool(t.get('monthly_flexible')),-t['minutes'],t['id']))
    monthly={t['id']:t for t in tasks if t.get('mode')=='monthly' and monthly_interval_active(t,year,month)}
    if not monthly: return result
    # Pin occurrences already recorded in earlier weeks, or completed/manually moved in this week.
    for key,rows in data['weeks'].items():
        if key>dates[-1].isoformat() or key<(dates[0]-timedelta(days=6)).isoformat(): continue
        for row in rows:
            task=monthly.get(row['task'])
            if not task or row.get('one_time'): continue
            d=date.fromisoformat(row.get('early_for') or row['date'])
            if d not in load: continue
            if closed(row) or row.get('manual') or (start and d<start):
                result[task['id']]=d
                load[d]+=row['minutes']
    # Estimate non-monthly work per eligible day and preserve fixed monthly dates.
    for t in tasks:
        if t.get('mode')=='monthly': continue
        for d in dates:
            allowed,count=schedule(t,monday(d))
            if d.weekday() in allowed and (t.get('mode')=='once' or t.get('vacation_keep') or not tasks_rest(data,d)):
                load[d]+=t['minutes']*count/max(1,len(allowed))
    for t in tasks:
        if t['id'] not in monthly or t['id'] in result: continue
        candidates=[d for d in dates if d.weekday() in t['days'] and d.isoformat()>=t.get('start_date','') and (t.get('vacation_keep') or not tasks_rest(data,d))]
        if t.get('monthly_flexible') and start: candidates=[d for d in candidates if d>=start]
        if not candidates: continue
        target=min(t.get('monthday',1),length)
        if t.get('monthly_flexible'):
            # Balance against all other work and prefer a spread across the month.
            candidates=pick_days(data,t,candidates,dates[0])
            chosen=min(candidates,key=lambda d:(load[d],abs(d.day-(1+sum(ord(c) for c in t['id'])%length)),d.day))
        else:
            chosen=next((d for d in candidates if d.day>=target),candidates[-1])
        result[t['id']]=chosen
        load[chosen]+=t['minutes']
    return result

def schedule(t,week):
    """Return (allowed day indexes in this week, number of occurrences)."""
    if not is_planned(t) or t.get('event_only'): return [],0
    mode=t.get('mode','weekly')
    allowed=t['days']
    if mode=='once':
        due=date.fromisoformat(t['due_date'])
        return ([due.weekday()],1) if monday(due)==week else ([],0)
    if mode=='after': return [],0
    start=date.fromisoformat(t['start_date']) if t.get('start_date') else None
    eligible=[d for d in allowed if not start or week+timedelta(days=d)>=start]
    if mode=='daily':
        interval=t.get('every',1)
        if interval>1:
            origin=start or date.fromisoformat(t['anchor'])
            eligible=[d for d in eligible if ((week-origin).days+d)%interval==0 and week+timedelta(days=d)>=origin]
        return eligible,len(eligible)
    if mode=='monthly':
        # Month boundary is never crossed. If no allowed weekday remains after
        # the target, use the last allowed weekday before it.
        selected=[]
        months={(d.year,d.month) for d in (week,week+timedelta(days=6))}
        for year,month in months:
            if not monthly_interval_active(t,year,month): continue
            length=monthrange(year,month)[1]
            target=min(t.get('monthday',1),length)
            candidates=[date(year,month,n) for n in range(1,length+1) if date(year,month,n).weekday() in allowed]
            if not candidates: continue
            chosen=next((d for d in candidates if d.day>=target),candidates[-1])
            if week<=chosen<week+timedelta(days=7) and (not start or chosen>=start): selected.append(chosen.weekday())
        return sorted(selected),len(selected)
    anchor=date.fromisoformat(t.get('anchor') or week.isoformat())
    distance=(week-anchor).days//7
    if distance<0 or distance%t.get('every',1): return [],0
    return eligible,min(t['count'],len(eligible))

AFTER_UNITS=('days','weeks','months','quarters','years')

def add_interval(day,every,unit):
    if unit=='days': return day+timedelta(days=every)
    if unit=='weeks': return day+timedelta(weeks=every)
    month=day.month-1+every*({'quarters':3,'years':12}.get(unit,1)); year=day.year+month//12; month=month%12+1
    return date(year,month,min(day.day,monthrange(year,month)[1]))

def completion_day(row):
    try: return date.fromisoformat(str(row.get('completed_at') or '')[:10])
    except ValueError: return date.fromisoformat(row['date'])

def round_start(row):
    """Day the first checklist point was ticked; without ticked points the day of completion."""
    return min([completion_day(row),*(date.fromisoformat(v) for v in (row.get('checklist_days') or {}).values())])

def next_after(t,row,every,unit='days'):
    """Earliest next date after a completion. A task done over several days counts from its start,
    unless the household chose the completion, but never returns on the day it was finished."""
    end=completion_day(row)
    if t.get('count_from')=='done': return add_interval(end,every,unit)
    return max(add_interval(round_start(row),every,unit),end+timedelta(days=1))

def last_round(data,t):
    done=[r for rows in data['weeks'].values() for r in rows if r['task']==t['id'] and r.get('done') and not r.get('skipped')]
    return max(done,key=lambda r:(completion_day(r),round_start(r)),default=None)

def after_due(data,t):
    """Next due date of a task that repeats a fixed time after its last completion (#186)."""
    if row:=last_round(data,t): return next_after(t,row,t.get('after_every',1),t.get('after_unit','days'))
    return date.fromisoformat(t.get('start_date') or t.get('anchor'))

def recent_points(data):
    """Checklist points per task that were done after the last finished round had started.

    These are the stragglers, for example the mirror cleaned four days after the rest,
    and the points of a started round that a newer one replaced."""
    tasks={t['id'] for t in data.get('tasks',[]) if t.get('checklist')}; starts={}; last={}
    for rows in data['weeks'].values():
        for r in rows:
            tid=r.get('task')
            if tid not in tasks: continue
            days=dict(r.get('checklist_days') or {})
            if r.get('done') and not r.get('skipped'):
                starts[tid]=max(starts.get(tid,''),round_start(r).isoformat())
                for x in r.get('checklist_done') or []: days.setdefault(x,completion_day(r).isoformat())
            points=last.setdefault(tid,{})
            for x,v in days.items(): points[x]=max(points.get(x,''),v)
    return {tid:found for tid,points in last.items() if (found:={x:v for x,v in points.items() if v>starts.get(tid,'')})}

def with_recent_points(rows,recent):
    """Show at open points when they were last done, so nobody cleans the same mirror twice."""
    result=[]
    for r in rows:
        found={} if closed(r) else {x:v for x,v in recent.get(r.get('task'),{}).items() if x in (r.get('checklist') or []) and x not in (r.get('checklist_done') or [])}
        result.append({**r,'checklist_recent':found} if found else r)
    return result

def settle_gap(data,row,done):
    """Drop open occurrences that would follow too soon; undoing the completion brings them back."""
    rows=[r for items in data.get('weeks',{}).values() for r in items if r['task']==row['task'] and r is not row]
    if not done:
        for r in rows:
            if r.get('gap_skip')==row['id']: r['skipped']=False; r.pop('gap_skip')
        return
    task=next((t for t in data.get('tasks',[]) if t['id']==row['task']),{}); gap=task.get('min_gap_days',0)
    if not gap: return
    limit=next_after(task,row,gap).isoformat()
    for r in rows:
        if row['date']<=r['date']<limit and not closed(r) and not r.get('manual') and not r.get('review_pending') and not r.get('backlog_archived'):
            r['skipped']=True; r['gap_skip']=row['id']

def after_pending(data,t,before):
    """An open occurrence before this date is still due; nothing new is planned until it is done."""
    return any(r['task']==t['id'] and not closed(r) and not r.get('backlog_archived') and r['date']<before for rows in data['weeks'].values() for r in rows)

def after_days(data,t,week,start,preview=False):
    if after_pending(data,t,week.isoformat()): return [],0
    due=after_due(data,t)
    # A preview week only shows an occurrence that falls into it; an earlier one belongs to the current week.
    if preview and due<week: return [],0
    target=max(due,start,week)
    days=[d for d in t['days'] if week+timedelta(days=d)>=target and (not t.get('start_date') or week+timedelta(days=d)>=date.fromisoformat(t['start_date']))]
    return (days[:1],1) if days else ([],0)

def ensure_after(data,today,*,settle_progress=True):
    """Keep exactly the next occurrence of completion-based tasks in the current week."""
    week=monday(today); key=week.isoformat(); rows=data['weeks'].get(key)
    if rows is None: return False
    changed=False; people={p['id']:p for p in effective_people(data)}; pairs=day_partners(data['tasks'])
    for t in data['tasks']:
        if not is_planned(t) or t.get('event_only') or t.get('mode')!='after': continue
        own=[r for r in rows if r['task']==t['id'] and not closed(r) and not r.get('backlog_archived')]
        auto=[r for r in own if r.get('after_next')]
        if len(own)>len(auto) and auto:
            # A reopened earlier occurrence wins over the follow-up that its completion had planned.
            for r in auto: rows.remove(r)
            changed=True; continue
        if own or after_pending(data,t,key): continue
        target=max(after_due(data,t),today)
        day=next((d for d in sorted(t['days']) if week+timedelta(days=d)>=target),None)
        if day is not None and t['id'] in pairs:
            shared={date.fromisoformat(r['date']).weekday() for r in rows if r['task'] in pairs[t['id']] and not r.get('skipped') and not r.get('backlog_archived')}
            day=next((d for d in sorted(t['days']) if d in shared and week+timedelta(days=d)>=target),day)
        if day is None or (t.get('start_date') and week+timedelta(days=day)<date.fromisoformat(t['start_date'])): continue
        when=week+timedelta(days=day)
        if not t.get('vacation_keep') and tasks_rest(data,when): continue
        load={i:sum(r['minutes'] for r in rows if r['person']==i and not r.get('skipped')) for i in people}
        options=[p for _,p in choose_candidates(t,people,[day],week,load)]
        rotations=rotation_counts(data,t,week,rows)
        who=min(options,key=lambda p:(rotations.get(p['id'],0),prefers_home(t) and not home_on(p,when),load[p['id']],p['id']))['id'] if options else ''
        rid=f"{t['id']}:{key}:{day}:after:{target.isoformat()}"
        rows.append({'id':rid,'after_next':True,**checklist_fields(t),'task':t['id'],'name':t['name'],'description':t.get('description',''),**task_room_fields(t),'minutes':t['minutes'],**device_assignment_fields(t),'date':when.isoformat(),'person':who,'person_name':people[who]['name'] if who else t.get('assigned_device') or 'Nicht zugeteilt','done':False})
        rows.sort(key=lambda x:(x['date'],x['name'],x['id'])); changed=True
    changed=keep_together(data,today) or changed
    if settle_progress:
        from .challenges import reconcile_missions
        changed=reconcile_missions(data,today) or changed
    return changed

def available_on(person,day):
    return day.weekday() in person['days'] and day.isoformat() not in person.get('calendar_blocked',[]) and not any(a['start']<=day.isoformat()<=a['end'] for a in resting(person))

def closed(row):
    return row['done'] or row.get('skipped',False)

def edit_occurrence(data,week,today,payload):
    """Mutate a copy of the current plan; invalid edits raise ValueError."""
    rows=data['weeks'][week.isoformat()]
    row=next((r for r in rows if r['id']==payload.get('id')),None)
    action=payload.get('action')
    if not row or row['done'] or row.get('review_pending'): raise ValueError('Offene Aufgabe nicht gefunden.')
    if action=='skip':
        value=payload.get('skipped')
        if type(value) is not bool: raise ValueError('Ungültiger Status.')
        row['skipped']=value; row['manual']=True
        return
    if row.get('skipped'): raise ValueError('Aufgabe zuerst wieder aktivieren.')
    tasks={t['id']:t for t in data['tasks']}
    people={p['id']:p for p in effective_people(data)}
    def available(person,day):
        return not person or (person in people and available_on(people[person],day))
    if action=='move':
        target=date.fromisoformat(payload.get('date',''))
        task=tasks.get(row['task'])
        override=payload.get('single_occurrence') is True
        if not task or not is_planned(task) or not today<=target<week+timedelta(days=7) or (not override and (target.weekday() not in task['days'] or (task.get('start_date') and target.isoformat()<task['start_date']))):
            raise ValueError('Nur erlaubte, verbleibende Tage dieser Woche sind möglich.')
        if not override and task.get('mode')=='once' and target.isoformat()!=task['due_date']:
            raise ValueError('Fälligkeit einmaliger Aufgaben bitte in den Einstellungen ändern.')
        if task.get('mode')=='monthly' and target.month!=date.fromisoformat(row['date']).month:
            raise ValueError('Monatliche Aufgaben bleiben im selben Monat.')
        if any(r is not row and r['task']==row['task'] and r['date']==target.isoformat() for r in rows):
            raise ValueError('Diese Aufgabe ist an diesem Tag bereits eingeplant.')
        if not available(row['person'],target): raise ValueError('Person ist an diesem Tag nicht verfügbar. Bitte zuerst neu zuweisen.')
        if target.isoformat()!=row['date']:
            if override:
                row['manual_date']=True
                if task.get('mode')=='once':
                    task.update(due_date=target.isoformat(),days=[target.weekday()],anchor=week.isoformat())
            previous_id=row['id']
            row.update(date=target.isoformat(),id='moved:'+uuid4().hex,manual=True)
            if previous_id in data.get('work_files',{}):
                data['work_files'][row['id']]=data['work_files'].pop(previous_id)
            for link in data.get('work_links',[]):
                if link['id']==previous_id: link['id']=row['id']
            reschedule_slot(data,row,rows)
    elif action=='swap':
        other=next((r for r in rows if r['id']==payload.get('other')),None)
        if not other or other.get('review_pending') or other is row or closed(other) or not other['person'] or not row['person'] or row['person']==other['person']:
            raise ValueError('Zwei offene Aufgaben verschiedener Personen auswählen.')
        if not available(other['person'],date.fromisoformat(row['date'])) or not available(row['person'],date.fromisoformat(other['date'])):
            raise ValueError('Tausch nicht möglich: Person an diesem Tag nicht verfügbar.')
        a,b=row['person'],other['person']
        row.update(person=b,person_name=people[b]['name'],manual=True)
        other.update(person=a,person_name=people[a]['name'],manual=True)
        for changed in (row,other): reschedule_slot(data,changed,rows)
    else: raise ValueError('Unbekannte Aktion.')
    rows.sort(key=lambda r:(r['date'],r['name'],r['id']))

def set_actual(row,minutes):
    if not row.get('done') or row.get('skipped') or (row.get('assignment_kind')=='device' and not row['minutes']): raise ValueError('Nur erledigte Aufgaben mit menschlichem Aufwand können eine Ist-Zeit erhalten.')
    if minutes is None: row.pop('actual_minutes',None)
    elif type(minutes) is not int or not 1<=minutes<=1440: raise ValueError('Ist-Zeit muss zwischen 1 und 1440 Minuten liegen.')
    else: row['actual_minutes']=minutes

def credited(row):
    """Who gets credit: the active profile that completed the row, else the assignee."""
    if row.get('done') and isinstance(row.get('done_by'),str) and row['done_by']: return row['done_by']
    return row.get('person') or ''

def set_done_by(row,person,name):
    if person and person!=row.get('person'): row['done_by']=person; row['done_by_name']=name
    else: row.pop('done_by',None); row.pop('done_by_name',None)

def toggle_done(row,done,now,data=None):
    if type(done) is not bool or row.get('skipped'): raise ValueError('Ungültiger Status.')
    if done and not row.get('done'):
        # Keep the original basis on undo. Rechecking an occurrence cannot
        # increase its award after a settings change or a reassignment.
        if data is not None:
            cfg=preferences(data)
            if not data.get('progress_preferences',{}).get(row.get('done_by') or row.get('person'),{}).get('participating',True):
                cfg['challenges_enabled']=False
            if not cfg['challenges_enabled']:
                # A non-participating completion is not credited. Retain
                # any earlier occurrence basis so toggling the mode cannot
                # turn the same task into a new, more valuable occurrence.
                row['progress_paused']=True
                row.setdefault('progress_xp',0)
            elif 'progress_xp' not in row:
                from .challenges import xp_basis
                units,pool=xp_basis(row,cfg)
                row['progress_xp']=(units+19)//20
                if pool:row['progress_units']=units
        row['completed_at']=now.isoformat()
        # A finished task has no open points; remember which ones were closed with it so undo restores them.
        checklist=row.get('checklist') or []
        missing=[x for x in checklist if x not in (row.get('checklist_done') or [])]
        if missing:
            row['checklist_done']=list(checklist)
            row['checklist_auto']=missing
    if not done and row.get('done'):
        if 'progress_xp' not in row and data is not None:
            value=row.get('reward_points',-1)
            row['progress_xp']=value if value>=0 else (row.get('minutes',0)+4)//5
        if row.pop('progress_paused',False) and row.get('progress_xp')==0 and 'progress_units' not in row: row.pop('progress_xp',None)
        if row.get('completion_source')=='device': row['device_suppressed']=True
        auto=set(row.pop('checklist_auto',[]) or [])
        if auto: row['checklist_done']=[x for x in row.get('checklist_done',[]) if x not in auto]
    if not done:
        row.pop('completed_at',None)
        row.pop('done_by',None); row.pop('done_by_name',None)
        row.pop('actual_minutes',None)
        row.pop('completion_source',None); row.pop('completion_entity',None)
    row['done']=done
    if data is not None: settle_gap(data,row,done)

def statistics(data,today):
    """Report by scheduled date; actual duration is never inferred."""
    current=monday(today)
    rows=[r for items in data['weeks'].values() for r in items]
    result={}
    for period in (1,4,12):
        start=current-timedelta(weeks=period-1)
        end=current+timedelta(days=6)
        selected=[r for r in rows if start.isoformat()<=r['date']<=end.isoformat()]
        total={'planned':0,'actual':0,'recorded':0,'done':0,'open':0,'skipped':0}
        people={p['id']:{'id':p['id'],'name':p['name'],**total} for p in data['people']}
        # Planning and organising work is only what each person states (AH-026). No scores, no ranking.
        for p in data['people']:
            if p.get('org_minutes'): people[p['id']]['organisation']=p['org_minutes']*period
        def add(bucket,r):
            if r.get('skipped'):
                bucket['skipped']+=1
                return
            bucket['planned']+=r['minutes']
            if r['done']:
                bucket['done']+=1
                if type(r.get('actual_minutes')) is int:
                    bucket['actual']+=r['actual_minutes']
                    bucket['recorded']+=1
            else: bucket['open']+=1
        for r in selected:
            who=credited(r)
            if r.get('assignment_kind')=='device' and not who:
                add(total,r); continue
            if who not in people:
                people[who]={'id':who,'name':r.get('done_by_name') if who!=r['person'] else r['person_name'],**{k:0 for k in total}}
            add(people[who],r); add(total,r)
        recent=sorted((r for r in selected if r['done'] and not r.get('skipped')),key=lambda r:(r.get('completed_at') or r['date'],r['id']),reverse=True)
        result[str(period)]={'start':start.isoformat(),'end':end.isoformat(),'weeks_recorded':sum(1 for k in data['weeks'] if start.isoformat()<=k<=current.isoformat()),'total':total,'people':list(people.values()),'history':[{'id':r['id'],'name':r['name'],'person':r['person'],'person_name':r['person_name'],**({'done_by':r['done_by'],'done_by_name':r.get('done_by_name','')} if r.get('done_by') else {}),'date':r['date'],'minutes':r['minutes'],'actual_minutes':r.get('actual_minutes'),'completed_at':r.get('completed_at')} for r in recent[:100]],'history_total':len(recent)}
    return result

def device_assignment_fields(t):
    return {k:t[k] for k in ('assignment_kind','assigned_device','machine_minutes') if k in t}

def generate(data,week,existing=None,start=None):
    preview=start is None; start=start or week; people={p['id']:p for p in effective_people(data)}; load={i:0 for i in people}; history=dict(load); daily={}; used={}; rows=[]
    budgets=[p['budget'] for p in people.values() if p.get('budget',0)>0]
    default_budget=sum(budgets)/len(budgets) if budgets else 1
    capacity={k:p.get('budget',0) or default_budget for k,p in people.items()}
    for key,old in data['weeks'].items():
        if (week-timedelta(weeks=4)).isoformat()<=key<week.isoformat():
            for r in old:
                who=credited(r)
                if who in history and not r.get('skipped'): history[who]+=r.get('actual_minutes',r['minutes']) if r.get('done') else r['minutes']
    # Done on Sunday although it was only due in this week: that day is taken care of.
    for r in data['weeks'].get((week-timedelta(days=7)).isoformat(),[]):
        if r.get('early_for') and not r.get('skipped') and monday(ahead:=date.fromisoformat(r['early_for']))==week: used.setdefault(r['task'],set()).add(ahead.weekday())
    def preserve(r):
        rows.append(dict(r)); day=date.fromisoformat(r['date']).weekday(); task=tasks.get(r['task']);
        if not r.get('event_created') and (task is None or bool(r.get('one_time'))==(task.get('mode')=='once')): used.setdefault(r['task'],set()).add(day)
        who=r['person']
        if who in load and not r.get('skipped'): load[who]+=r['minutes']; daily[who,day]=daily.get((who,day),0)+r['minutes']
    tasks={t['id']:t for t in data['tasks']}
    months={(d.year,d.month) for d in (week,week+timedelta(days=6))}
    month_plans=[monthly_dates(data,y,m,start) for y,m in sorted(months)] if any(t.get('mode')=='monthly' for t in tasks.values()) else []
    def planned_days(t):
        if t.get('event_only') or missed_pickup(data,t): return [],0
        if t.get('mode')=='monthly':
            days=[d.weekday() for plan in month_plans if (d:=plan.get(t['id'])) and week<=d<week+timedelta(days=7)]
            return sorted(days),len(days)
        allowed,count=after_days(data,t,week,start,preview) if t.get('mode')=='after' else schedule(t,week)
        if t.get('mode')!='once' and not t.get('vacation_keep'):
            allowed=[d for d in allowed if not tasks_rest(data,week+timedelta(days=d))]
        if t.get('min_gap_days') and (last:=last_round(data,t)):
            free=next_after(t,last,t['min_gap_days']); allowed=[d for d in allowed if week+timedelta(days=d)>=free]
        return allowed,min(count,len(allowed))
    old_by_id={r['id']:r for r in existing or []}
    completed_once={r['task'] for items in data['weeks'].values() for r in items if r.get('one_time') and closed(r)}
    for r in existing or []:
        if closed(r) or r.get('review_pending') or r['date']<start.isoformat() or r.get('event_created') or r.get('original_due_date'): preserve(r)
    for r in existing or []:
        if closed(r) or r.get('review_pending') or r['date']<start.isoformat() or r.get('event_created') or r.get('original_due_date') or not r.get('manual'): continue
        t=tasks.get(r['task']); day=date.fromisoformat(r['date']).weekday(); who=r['person']; prev=used.setdefault(r['task'],set())
        if not t or not is_planned(t) or bool(r.get('one_time'))!=(t.get('mode')=='once') or day in prev or (not r.get('manual_date') and (day not in planned_days(t)[0] or len(prev)>=planned_days(t)[1])) or (who and who not in people): continue
        if who and time_off(people[who],date.fromisoformat(r['date'])) in ('away','sick'):
            # Given by hand before the time off was entered: the day stays, somebody else may take over.
            if not r.get('manual_date'): continue
            who=''; r={**{k:v for k,v in r.items() if k!='allocation_info'},'person':''}
        row=dict(r,name=t['name'],description=t.get('description',''),**task_room_fields(t,'room_ids' in r),minutes=t['minutes'],person_name=people[who]['name'] if who else t.get('assigned_device','Nicht zugeteilt'),**device_assignment_fields(t),**checklist_fields(t,r))
        reschedule_slot(data,row,rows,strict=False)
        preserve(row)
    pairs=day_partners(data['tasks'])
    def joint(t):
        """Days of the partners for the same day that already have their place in this week."""
        found=None
        for pid in pairs.get(t['id'],()):
            days=set(used.get(pid,()))|(ahead_days(tasks[pid]) if tasks[pid].get('mode')=='after' else set())
            if days: found=days if found is None else (found&days or found)
        return found
    def ahead_days(t):
        """A task that returns some days after it was done: the days it will probably fall on."""
        if t.get('after_unit','days')!='days': return set()
        first=min((d for d in used.get(t['id'],()) if week+timedelta(days=d)>=start),default=None)
        return set() if first is None else {d for d in range(first,7,max(1,t.get('after_every',1))) if d in t['days']}
    def own_days(t):
        return [d for d in t['days'] if week+timedelta(days=d)>=start and (week+timedelta(days=d)).isoformat()>=t.get('start_date','') and (t.get('vacation_keep') or not tasks_rest(data,week+timedelta(days=d)))]
    def together(t,allowed,count,prev):
        """Narrow the days to those of the partners. Moves by a few days at most and never drops a task."""
        shared=joint(t)
        if not shared or t.get('mode')=='once' or not count: return allowed
        best=[d for d in allowed if d in shared]
        if len(best)>=count: return best
        near=[d for d in own_days(t) if d in shared and d not in best]
        if t.get('mode')=='monthly' and allowed: near=[d for d in near if (week+timedelta(days=d)).month==(week+timedelta(days=allowed[0])).month]
        if t.get('mode')=='after' and allowed: near=[d for d in near if d>=min(allowed)]
        near.sort(key=lambda d:(min((abs(d-a) for a in allowed),default=0),d))
        rest=[d for d in allowed if d not in shared]
        return (best+near)[:max(count,len(best))]+(rest[:count-len(best)-len(near)] if len(best)+len(near)<count else [])
    def meets(t,allowed,count):
        """The one that comes more often keeps a day on which its partner is possible."""
        later=[tasks[p] for p in pairs.get(t['id'],()) if p not in placed]
        for other in later:
            days,n=planned_days(other)
            if not n or not days: continue
            reach=set(days)|({d for d in own_days(other) if other.get('mode')!='after' or d>=min(days)} if other.get('mode')!='once' else set())
            common=[d for d in allowed if d in reach]
            if common and len(allowed)<=count: continue
            if common: return [d for d in common if d in days][:1] or common[:1],allowed
            swap=next((d for d in sorted(days) if d in own_days(t)),None)
            if swap is not None and allowed:
                moved=min(allowed,key=lambda d:(abs(d-swap),d)); return [],sorted({swap,*(d for d in allowed if d!=moved)})
        return [],allowed
    placed=set()
    order=sorted((t for t in data['tasks'] if is_planned(t)),key=lambda t:(not bool(t['fixed']),not prefers_home(t),len(t['days']),-t['minutes'],t['id']))
    if pairs:
        # Partners for the same day: one-time tasks first, then whatever comes most often, because it sets the days.
        often={t['id']:(t.get('mode')!='once',-planned_days(t)[1]*(7 if t.get('mode')=='after' and t.get('after_unit','days')=='days' and t.get('after_every',1)<7 else 1),len(t['days'])) for t in order if t['id'] in pairs}
        linked=iter(sorted((t for t in order if t['id'] in pairs),key=lambda t:often[t['id']]))
        order=[next(linked) if t['id'] in pairs else t for t in order]
    for t in order:
        prev=used.setdefault(t['id'],set())
        allowed,count=planned_days(t)
        if t.get('mode')=='once' and t['id'] in completed_once: continue
        first=[]
        if t['id'] in pairs:
            allowed=together(t,allowed,count,prev)
            if not joint(t) and t.get('mode')!='once': first,allowed=meets(t,allowed,count)
            placed.add(t['id'])
        if t.get('depends_on') and t.get('mode','weekly')=='weekly' and len(allowed)>count:
            # Whatever comes first should also have its day first.
            since=max((min(d) for pid in t['depends_on'] if (d:=used.get(pid))),default=0); late=[d for d in allowed if d>=since]
            if len(late)>=count: allowed=late
        for _ in range(max(0,count-len(prev))):
            available=[d for d in allowed if d not in prev and (t.get('mode')=='once' or week+timedelta(days=d)>=start)]
            if first and set(first)&set(available): available=first
            if not available: break
            candidates=choose_candidates(t,people,available,week,load)
            slots={}
            if t.get('window'):
                def fit(options):
                    valid=[]
                    for day,member in options:
                        slot=find_slot(data,t,member,(week+timedelta(days=day)).isoformat(),rows)
                        if slot is not None:
                            slots[day,member['id']]=slot
                            valid.append((day,member))
                    return valid
                candidates=fit(candidates)
                if not candidates and t.get('fixed') and t.get('substitutes'):
                    candidates=fit(choose_candidates({**t,'fixed':'','substitutes':[]},
                        {k:v for k,v in people.items() if k in t['substitutes']},available,week,load))
            rotations=rotation_counts(data,t,week,rows)
            def at_home(person,d): return home_on(person,week+timedelta(days=d))
            def spacing(d): return min((abs(d-v) for v in prev),default=7)
            if t.get('mode','weekly')=='weekly' and len(t['days'])>t['count']:
                if candidates and not prev: candidates=pick_days(data,t,candidates,week,lambda x:week+timedelta(days=x[0]))
                elif not prev: available=pick_days(data,t,available,week,lambda x:week+timedelta(days=x))
            if candidates:
                d,p=min(candidates,key=lambda x:(rotations.get(x[1]['id'],0),prefers_home(t) and not at_home(x[1],x[0]),(load[x[1]['id']]+t['minutes'])/capacity[x[1]['id']],history[x[1]['id']]/capacity[x[1]['id']],0 if set(t.get('required_skills',[]))&set(x[1].get('task_preferences',[])) else 1,0 if at_home(x[1],x[0]) else 1,-spacing(x[0]),daily.get((x[1]['id'],x[0]),0),x[0],x[1]['id']))
                who=p['id']; name=p['name']; load[who]+=t['minutes']; daily[who,d]=daily.get((who,d),0)+t['minutes']
            else: d=max(available,key=lambda d:(spacing(d),-d)); who=''; name=t.get('assigned_device') or 'Nicht zugeteilt'
            prev.add(d); rid=f"{t['id']}:{week.isoformat()}:{d}"+(':once' if t.get('mode')=='once' else ''); rows.append({'id':rid,**({'one_time':True} if t.get('mode')=='once' else {}),**checklist_fields(t,old_by_id.get(rid)),**({'device_suppressed':True} if (old_by_id.get(rid) or {}).get('device_suppressed') else {}),'task':t['id'],'name':t['name'],'description':t.get('description',''),**task_room_fields(t),'minutes':t['minutes'],**device_assignment_fields(t),'date':(week+timedelta(days=d)).isoformat(),'person':who,'person_name':name,'done':False,**({'assignment_reason':'pool' if t.get('allocation')=='pool' else 'device' if t.get('assignment_kind')=='device' and not t['minutes'] else 'unavailable' if not who else 'substitute' if t.get('fixed') and who!=t['fixed'] else 'fixed' if t.get('fixed') else 'rotation' if t.get('allocation')=='rotation' else 'fair'} if t.get('allocation') or t.get('substitutes') or t.get('required_skills') else {})})
            if t.get('window'):
                rows[-1].update(slots.get((d,who),{'slot_unavailable':True}))
            if who:
                rows[-1]['allocation_info']={'choices':len(candidates),'week_before':load[who]-t['minutes'],
                    'day_before':daily[who,d]-t['minutes'],'rotations':rotations.get(who,0),'budget':p.get('budget',0),**({'home':True} if prefers_home(t) and at_home(p,d) else {})}
    return sorted(rows,key=lambda x:(x['date'],x['name'],x['id']))

MEMBER_TASK_FIELDS=('name','description','priority','project','checklist','planned','room_id','room_ids','days','count','fixed','mode','every','monthly_unit','monthday','due_date','start_date','vacation_keep','monthly_flexible','minutes','after_every','after_unit','overdue_policy','min_gap_days','count_from')

def add_task(data,task,today):
    """Add one task for household members without settings rights.

    Only content and scheduling fields are taken over; device links and other
    administrator-only settings are dropped. The server chooses the id.
    """
    if not isinstance(task,dict): raise ValueError('Ungültige Aufgabe.')
    row={k:task[k] for k in MEMBER_TASK_FIELDS if k in task}
    row['id']=uuid4().hex
    row=assign_rooms([row],data.get('rooms',[]))[0]
    configure(data,data['people'],data['tasks']+[row],today)
    return row['id']

def add_absence(data,person_id,start,end,today):
    """Copy only a confirmed date range into the linked person's planning absences."""
    if not isinstance(person_id,str) or not person_id: raise ValueError('Kein Haushaltsmitglied verknüpft.')
    try: a,b=date.fromisoformat(start),date.fromisoformat(end)
    except (ValueError,TypeError): raise ValueError('Ungültiges Abwesenheitsdatum.')
    if b<a or (b-a).days>366: raise ValueError('Ungültiger Zeitraum.')
    people=deepcopy(data['people'])
    person=next((x for x in people if x['id']==person_id),None)
    if person is None: raise ValueError('Kein Haushaltsmitglied verknüpft.')
    period={'start':a.isoformat(),'end':b.isoformat()}
    if period in person.get('absences',[]): return False
    person['absences']=person.get('absences',[])+[period]
    configure(data,people,data['tasks'],today)
    return True

def preview_absence(data,start,end,today,person_id=None):
    """Compare affected weekly plans on an isolated copy; never persist changes."""
    try: a,b=date.fromisoformat(start),date.fromisoformat(end)
    except (ValueError,TypeError): raise ValueError('Ungültiges Abwesenheitsdatum.')
    if b<a or (b-a).days>366: raise ValueError('Ungültiger Zeitraum.')
    candidate=deepcopy(data)
    if person_id is None: add_family_absence(candidate,start,end,today)
    else: add_absence(candidate,person_id,start,end,today)
    changes=[]
    week=monday(max(a,today))
    while week<=b:
        key=week.isoformat()
        before=data['weeks'].get(key)
        if before is None: before=generate(data,week)
        after=generate(candidate,week,candidate['weeks'].get(key,[]),max(week,today))
        candidate['weeks'][key]=after
        old={r['id']:r for r in before if not closed(r)}
        new={r['id']:r for r in after if not closed(r)}
        for rid in sorted(old.keys()|new.keys()):
            x,y=old.get(rid),new.get(rid)
            if x and y and (x['date'],x['person'])==(y['date'],y['person']): continue
            def summary(row):
                return {k:row.get(k) for k in ('id','task','name','date','person','person_name')} if row else None
            changes.append({'before':summary(x),'after':summary(y)})
        week+=timedelta(days=7)
    return {'total':len(changes),'changes':changes[:500],'truncated':len(changes)>500}

def add_family_absence(data,start,end,today):
    """Add an inclusive household vacation without changing personal absences."""
    try: a,b=date.fromisoformat(start),date.fromisoformat(end)
    except (ValueError,TypeError): raise ValueError('Ungültiges Abwesenheitsdatum.')
    if b<a or (b-a).days>366: raise ValueError('Ungültiger Zeitraum.')
    period={'start':a.isoformat(),'end':b.isoformat()}
    prefs=preferences(data)
    if period in prefs['vacations']: return False
    prefs['vacations']=[*prefs['vacations'],period]
    validated=clean_preferences(prefs)
    candidate=deepcopy(data)
    candidate.setdefault('settings',{}).update(validated)
    configure(candidate,candidate['people'],candidate['tasks'],today,True)
    data.update(candidate)
    return True

def configure(data,people,tasks,today,force_replan=False):
    """Update the catalog without reshuffling the plan for catalog-only changes."""
    stored_avatars={p['id']:p['avatar'] for p in data['people'] if p.get('avatar')}
    old_people,old_tasks=clean(data['people'],data['tasks'],today,stored_avatars=stored_avatars)
    previous={t['id']:t for t in old_tasks}
    tasks=[{**{k:v for k,v in previous.get(t.get('id'),{}).items() if k in ('window','reviewer','photo_proof')},**t} if isinstance(t,dict) else t for t in tasks] if isinstance(tasks,list) else tasks
    if isinstance(tasks,list):
        left={t.get('id') for t in tasks if isinstance(t,dict)}; gone={k for k in previous if k not in left}
        if gone: tasks=[{**t,'depends_on':[v for v in t['depends_on'] if v not in gone]} if isinstance(t,dict) and isinstance(t.get('depends_on'),list) else t for t in tasks]
    new_people,new_tasks=clean(people,tasks,today,stored_avatars=stored_avatars)
    # Older clients omit the optional avatar; only an explicit empty value removes it.
    old_by_id={p['id']:p for p in old_people}
    for incoming,member in zip(people,new_people):
        if 'avatar' not in incoming and old_by_id.get(member['id'],{}).get('avatar'):
            member['avatar']=old_by_id[member['id']]['avatar']
    # Older clients omit the optional scoring override; explicit -1 resets to automatic.
    old_scores={t['id']:t['reward_points'] for t in old_tasks if 'reward_points' in t}
    for incoming,task in zip(tasks,new_tasks):
        if 'reward_points' not in incoming and task['id'] in old_scores: task['reward_points']=old_scores[task['id']]
    def planning(items):
        return {t['id']:{k:v for k,v in t.items() if k not in ('name','description','device','room_id','room_name','room_ids','room_names','priority','checklist','project','reward_points')} for t in items if is_planned(t)}
    rest=[monday(today)+timedelta(days=n) for n in range(today.weekday(),7)]
    def availability(items): return [{**{k:v for k,v in x.items() if k not in ('reminder','name','entity','food','avatar','leave') and not k.startswith('homeoffice')},'home':[home_on(x,d) for d in rest]} for x in items]
    replan=force_replan or availability(old_people)!=availability(new_people) or planning(old_tasks)!=planning(new_tasks)
    old_once={t['id']:t for t in old_tasks if t.get('mode')=='once'}
    new_lookup={t['id']:t for t in new_tasks}
    for key,items in data['weeks'].items():
        for item in items:
            if not item.get('review_pending'): continue
            before=previous.get(item['task'],{})
            after=new_lookup.get(item['task'],{})
            if not after or any(before.get(k)!=after.get(k) for k in ('reviewer','due_date','mode','reward_points','depends_on')):
                raise ValueError('Review pending. Resolve it before changing the review or removing this task.')
        # Removing or rescheduling an open one-time task replaces its old occurrence.
        data['weeks'][key]=[r for r in items if closed(r) or not r.get('one_time') or r['task'] not in old_once or (new_lookup.get(r['task'],{}).get('mode')=='once' and new_lookup[r['task']]['due_date']==old_once[r['task']]['due_date'])]
    data['people'],data['tasks']=new_people,new_tasks
    week=monday(today)
    key=week.isoformat()
    rows=data['weeks'].get(key,[])
    if replan:
        data['weeks'][key]=generate(data,week,rows,today)
    # Update labels for remaining open occurrences; historical entries stay intact.
    lookup={t['id']:t for t in new_tasks}
    for r in data['weeks'].get(key,[]):
        t=lookup.get(r['task'])
        if t and not closed(r) and not r.get('review_pending') and r['date']>=today.isoformat():
            r.update(name=t['name'],description=t.get('description',''),**task_room_fields(t,'room_ids' in r),**checklist_fields(t,r))
            person=next((x for x in new_people if x['id']==r['person']),None)
            if person: r['person_name']=person['name']
    ensure_once(data,today)
    for items in data['weeks'].values():
        for r in items:
            t=lookup.get(r['task'])
            if r.get('one_time') and t and t.get('mode')=='once' and not closed(r) and not r.get('review_pending'):
                r.update(name=t['name'],description=t.get('description',''),**task_room_fields(t,'room_ids' in r),**checklist_fields(t,r))

def overdue_tasks(data,today):
    """Return actionable overdue occurrences, including previous weeks."""
    stamp=today.isoformat()
    ids={t['id'] for t in data.get('tasks',[])}
    return sorted(
        (r for rows in data['weeks'].values() for r in rows
         if r['date']<stamp and not closed(r) and not r.get('backlog_archived')
         and (r['task'] in ids or r.get('one_time'))),
        key=lambda r:(r['date'],r['id']))

def drop_superseded(data,today):
    """A recurring task that is due again replaces its older open occurrences: sweeping the stairs twice makes no sense.

    They stay in the history as skipped. Whoever reactivates one keeps it.
    """
    stamp=today.isoformat()
    recurring={t['id'] for t in data['tasks'] if t.get('mode')!='once' and not t.get('event_only')}
    latest={}
    for rows in data['weeks'].values():
        for r in rows:
            if r['task'] in recurring and not r.get('one_time') and not r.get('skipped') and not r.get('backlog_archived') and r['date']<=stamp:
                latest[r['task']]=max(latest.get(r['task'],''),r['date'])
    changed=False
    for r in overdue_tasks(data,today):
        if r.get('one_time') or r.get('review_pending') or r.get('superseded') or r['date']>=latest.get(r['task'],''): continue
        r.update(skipped=True,superseded=True); changed=True
    return changed

def recover_overdue(data,today,payload):
    """Recover a validated overdue occurrence without deleting history."""
    row=next((r for r in overdue_tasks(data,today) if r['id']==payload.get('id')),None)
    if row is None: raise ValueError('Überfällige Aufgabe nicht gefunden.')
    return _recover_overdue_row(data,today,row,payload.get('action'))

def _recover_overdue_row(data,today,row,action):
    """Internal recovery for an occurrence already selected by overdue_tasks."""
    if row.get('review_pending'): raise ValueError('Review pending')
    if action=='keep': return False
    if action=='skip':
        row.update(skipped=True,manual=True)
        return True
    if action not in ('move','redistribute'): raise ValueError('Unbekannte Aktion.')
    task=next((t for t in data['tasks'] if t['id']==row['task']),None)
    if not task or not is_planned(task) or task.get('mode')=='once' or task.get('event_only') or task.get('assignment_kind')=='device':
        raise ValueError('Aufgabe kann nicht automatisch verschoben werden.')
    people={p['id']:p for p in effective_people(data)}
    if action=='move':
        people={pid:p for pid,p in people.items() if pid==row.get('person')}
    all_rows=[r for rows in data['weeks'].values() for r in rows]
    # Only move within the materialized current week; future generation stays unchanged.
    week=monday(today)
    for offset in range((week+timedelta(days=6)-today).days+1):
        day=today+timedelta(days=offset)
        stamp=day.isoformat()
        if tasks_rest(data,day) or day.weekday() not in task['days']: continue
        if task.get('mode')=='monthly' and day.month!=date.fromisoformat(row['date']).month: continue
        if any(r is not row and r['task']==row['task'] and (r['date']==stamp or r['id']==f"{task['id']}:{week.isoformat()}:{day.weekday()}") for r in all_rows): continue
        load={pid:sum(r['minutes'] for r in data['weeks'].get(week.isoformat(),[]) if r is not row and r.get('person')==pid and not r.get('skipped')) for pid in people}
        candidates=choose_candidates(task,people,[day.weekday()],week,load)
        if not candidates: continue
        person=min(candidates,key=lambda x:(load[x[1]['id']],x[1]['id']))[1]
        source=next(rows for rows in data['weeks'].values() if any(r is row for r in rows))
        source.remove(row)
        row.setdefault('original_due_date',row['date'])
        row.update(date=stamp,person=person['id'],person_name=person['name'],manual=True)
        target=data['weeks'].setdefault(week.isoformat(),[])
        reschedule_slot(data,row,target)
        target.append(row)
        target.sort(key=lambda r:(r['date'],r['name'],r['id']))
        return True
    raise ValueError('Kein verfügbarer Termin in dieser Woche.')

def backlog_groups(data,today):
    """Old open occurrences remain in storage; only an explicit archive hides them."""
    cutoff=(monday(today)-timedelta(weeks=12)).isoformat()
    result={}
    for key,rows in data['weeks'].items():
        if key>=cutoff: continue
        for row in rows:
            if closed(row): continue
            month=row['date'][:7]
            group=result.setdefault(month,{'month':month,'open':0,'archived':0})
            group['archived' if row.get('backlog_archived') else 'open']+=1
    return sorted(result.values(),key=lambda g:g['month'],reverse=True)

def archive_backlog(data,today,month,archived,confirmation):
    if type(archived) is not bool or confirmation!='ARCHIVE_BACKLOG':
        raise ValueError('Archivierung ausdrücklich bestätigen.')
    if not isinstance(month,str) or not re.fullmatch(r'\d{4}-\d{2}',month):
        raise ValueError('Ungültiger Monat.')
    cutoff=(monday(today)-timedelta(weeks=12)).isoformat()
    changed=0
    for key,rows in data['weeks'].items():
        if key>=cutoff: continue
        for row in rows:
            if row.get('review_pending') or closed(row) or not row['date'].startswith(month+'-') or bool(row.get('backlog_archived'))==archived: continue
            if archived: row['backlog_archived']=True
            else: row.pop('backlog_archived',None)
            changed+=1
    return changed

def visible_rows(data,rows):
    """Rows of tasks deleted from the catalog stay in history and statistics but leave the day views (0.62.0).

    One-time tasks keep their rows, since a finished one-time task may be gone from the catalog."""
    ids={t['id'] for t in data.get('tasks',[])}
    return in_order(data,[{**r,'dependency_blockers':blocked} if (blocked:=dependency_blockers(data,r)) and not closed(r) else r for r in rows if not r.get('backlog_archived') and (r.get('task') in ids or r.get('one_time'))])

def month_task_rows(data,today,start,end):
    """Project saved household tasks only, within the week planner's access window."""
    current=monday(today)
    valid={t['id'] for t in data.get('tasks',[]) if not t.get('private') and t.get('visibility') not in ('private','confidential')}
    fields=('id','name','date','room_id','room_ids','person','priority','done','skipped')
    result=[]
    week=monday(start)
    while week<end:
        if abs((week-current).days)<=84:
            for row in data.get('weeks',{}).get(week.isoformat(),[]):
                if row.get('private') or row.get('visibility') in ('private','confidential') or row.get('backlog_archived'):continue
                if row.get('task') not in valid and not row.get('one_time'):continue
                if start.isoformat()<=row['date']<end.isoformat():
                    result.append({k:row[k] for k in fields if k in row})
        week+=timedelta(days=7)
    return result

def early_row(data,today,row_id):
    """Tomorrow's task when tomorrow belongs to a week that is not written down yet, which is the case on Sundays."""
    day=today+timedelta(days=1); week=monday(day)
    if not isinstance(row_id,str) or week.isoformat() in data['weeks']: return None
    return next((r for r in visible_rows(data,generate(data,week)) if r['id']==row_id and r['date']==day.isoformat() and not closed(r)),None)

def take_early(data,today,row_id):
    """Write tomorrow's task into today, so that it can be done a day early."""
    row=early_row(data,today,row_id)
    if row is None: return None
    row.pop('dependency_blockers',None)
    row.update(early_for=row['date'],date=today.isoformat(),manual=True)
    data['weeks'].setdefault(monday(today).isoformat(),[]).append(row)
    return row

def give_back(data,row,today):
    """An early task that was not done after all returns to its own day."""
    day=row.get('early_for')
    if not day or row.get('done') or row.get('review_pending'): return
    for rows in data['weeks'].values():
        if row in rows: rows.remove(row); break
    target=data['weeks'].get(monday(date.fromisoformat(day)).isoformat())
    if target is None: return
    row.pop('early_for'); row.pop('manual',None); row['date']=day
    if not any(r['id']==row['id'] for r in target): target.append(row); target.sort(key=lambda x:(x['date'],x['name'],x['id']))

def preview_week(data,week):
    """Rows of a future week. The weeks before it are planned first, so that one week knows what the last one brought."""
    stored=max((date.fromisoformat(k) for k in data['weeks'] if k<week.isoformat()),default=week-timedelta(days=7))
    ahead={**data,'weeks':dict(data['weeks'])}
    # Only tasks without fixed days depend on the weeks before; five of them also cover a whole month.
    flexible=any(t.get('monthly_flexible') or t.get('mode','weekly')=='weekly' and len(t['days'])>t['count'] for t in data['tasks'] if is_planned(t))
    step=max(stored,week-timedelta(weeks=6))+timedelta(days=7) if flexible else week
    while step<week:
        ahead['weeks'][step.isoformat()]=generate(ahead,step); step+=timedelta(days=7)
    return generate(ahead,week)

def calendar_view(data,today,requested=None):
    """Read-only calendar navigation, at most 12 weeks in either direction."""
    current=monday(today)
    selected=current if requested is None else date.fromisoformat(requested)
    delta=(selected-current).days
    if selected.weekday()!=0 or abs(delta)>84: raise ValueError('Bitte eine Woche innerhalb von zwölf Wochen wählen.')
    key=selected.isoformat()
    if selected>current:
        return {'calendar_week':key,'calendar_rows':preview_week(data,selected),'calendar_mode':'preview'}
    return {'calendar_week':key,'calendar_rows':data['weeks'].get(key,[]),'calendar_mode':'current' if selected==current else 'history','calendar_recorded':key in data['weeks']}

def ensure_once(data,today):
    """Materialize missed one-time tasks even if HA was offline on their due date."""
    changed=False
    seen={r['task'] for items in data['weeks'].values() for r in items if r.get('one_time')}
    people={p['id']:p for p in effective_people(data)}
    for t in data['tasks']:
        if not is_planned(t) or t.get('event_only') or t.get('mode')!='once' or t['id'] in seen or missed_pickup(data,t): continue
        due=date.fromisoformat(t['due_date'])
        if due>today: continue
        week=monday(due).isoformat()
        who=t['fixed'] if t['fixed'] in people and eligible_for(t,people[t['fixed']],due) else ''
        if not who and t.get('fixed') and t.get('substitutes'):
            load={pid:sum(r['minutes'] for r in data['weeks'].get(week,[]) if r['person']==pid and not r.get('skipped')) for pid in people}
            candidates=choose_candidates(t,people,[due.weekday()],monday(due),load)
            if candidates: who=min(candidates,key=lambda x:(load[x[1]['id']],x[1]['id']))[1]['id']
        row={'id':f"{t['id']}:{week}:{due.weekday()}:once",'one_time':True,**checklist_fields(t),'task':t['id'],'name':t['name'],'description':t.get('description',''),**task_room_fields(t),'minutes':t['minutes'],**device_assignment_fields(t),'date':due.isoformat(),'person':who,'person_name':people[who]['name'] if who else t.get('assigned_device','Nicht zugeteilt'),'done':False}
        reschedule_slot(data,row,data['weeks'].get(week,[]),strict=False)
        data['weeks'].setdefault(week,[]).append(row); changed=True
    return changed

def clear_time_away(data,today):
    """Plans from before everybody was away: what has no one to do it leaves those days, once."""
    key=monday(today).isoformat(); tasks={t['id']:t for t in data['tasks']}
    def stale(r):
        t=tasks.get(r['task'])
        if not t or closed(r) or r['date']<today.isoformat() or any(r.get(k) for k in ('manual','review_pending','event_created','original_due_date')): return False
        return missed_pickup(data,t) or t.get('mode')!='once' and not t.get('vacation_keep') and tasks_rest(data,date.fromisoformat(r['date']))
    if not any(stale(r) for r in data['weeks'].get(key,[])): return False
    data['weeks'][key]=generate(data,monday(today),data['weeks'][key],today)
    return True

def ensure(data,today):
    week=monday(today); key=week.isoformat()
    changed=run_due(data,today) if data.get('settings',{}).get('kitty_enabled') is True and data.get('kitty') else False
    if key not in data['weeks']:
        data['weeks'][key]=generate(data,week,start=today); changed=True
    for row in [r for r in data['weeks'].get((week-timedelta(days=7)).isoformat(),[]) if r.get('early_for') and not r['done'] and not r.get('review_pending')]:
        give_back(data,row,today); changed=True
    if data.get('shopping_waiting') or data.get('shopping'): changed=wake_items(data,today) or changed
    changed=clear_time_away(data,today) or changed
    changed=ensure_once(data,today) or changed
    changed=ensure_after(data,today,settle_progress=False) or changed
    changed=drop_superseded(data,today) or changed
    policies={t['id']:t.get('overdue_policy','keep') for t in data['tasks']}
    for row in overdue_tasks(data,today):
        if row.get('review_pending'): continue
        action=policies.get(row['task'],'keep')
        if action=='keep' or row.get('manual'): continue
        try:
            changed=_recover_overdue_row(data,today,row,action) or changed
        except ValueError:
            # No safe slot: retain the open occurrence for a later attempt.
            continue

    once_ids={t['id'] for t in data['tasks'] if t.get('mode')=='once'}
    for old in list(data['weeks']):
        if old<(week-timedelta(weeks=12)).isoformat() and all(closed(r) and not (r.get('one_time') and r['task'] in once_ids) for r in data['weeks'][old]):
            from .challenges import archive_week,mission_count,scored_rows
            for mission in data.get('missions',[]):
                if mission['status'] in ('active','paused'):
                    mission['archived']=min(7000,mission['archived']+mission_count(mission,scored_rows(data['weeks'][old],old),today.isoformat()))
            archive_week(data,old)
            from .year_review import archive_year
            archive_year(data,old)
            del data['weeks'][old]; changed=True
    return changed
