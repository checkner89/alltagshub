"""PIN-gated wall action payloads, intentionally outside preferences/exports."""
import base64
import io
import re
from .planner import preferences

def action_key(scope, aid):
    if not isinstance(scope,str) or (scope and not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,39}',scope)): raise ValueError('Invalid profile')
    if not isinstance(aid,str) or not re.fullmatch(r'[a-z0-9_-]{1,40}',aid): raise ValueError('Invalid action')
    return ('profile:'+scope if scope else 'global')+':'+aid

def action_lookup(data,scope,aid):
    action_key(scope,aid)
    prefs=preferences(data)
    if scope:
        profile=next((x for x in prefs['wall_profiles'] if x['id']==scope),None)
        if not profile or 'experience' not in profile: return None
        cfg=profile['experience']
    else: cfg=prefs['wall_experience']
    return next((x for x in cfg.get('actions',[]) if x['id']==aid),None)

def clean_secret(kind,value):
    if kind=='private':
        if not isinstance(value,str) or not value.strip() or len(value)>2000: raise ValueError('Invalid note')
        return value
    if kind!='wifi_local' or not isinstance(value,dict): raise ValueError('Invalid network')
    ssid,password,auth=value.get('ssid'),value.get('password',''),value.get('auth','WPA')
    hidden=value.get('hidden',False)
    if not isinstance(ssid,str) or not 1<=len(ssid.encode('utf-8'))<=32 or any(ord(x)<32 for x in ssid): raise ValueError('Invalid network')
    if auth not in ('WPA','WEP','nopass') or type(hidden) is not bool: raise ValueError('Invalid network')
    if not isinstance(password,str) or len(password.encode('utf-8'))>128 or any(ord(x)<32 for x in password) or (auth!='nopass' and not password): raise ValueError('Invalid network')
    return {'ssid':ssid,'password':password if auth!='nopass' else '','auth':auth,'hidden':hidden}

def wifi_payload(value):
    def esc(s): return ''.join(('\\'+c if c in '\\;,:"' else c) for c in s)
    value=clean_secret('wifi_local',value)
    return 'WIFI:T:'+value['auth']+';S:'+esc(value['ssid'])+';P:'+esc(value['password'])+';H:'+('true' if value['hidden'] else 'false')+';;'

def picture(text):
    import qrcode
    qr=qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,box_size=6,border=4)
    qr.add_data(text);qr.make(fit=True)
    out=io.BytesIO();qr.make_image(fill_color='black',back_color='white').save(out,format='PNG')
    return base64.b64encode(out.getvalue()).decode('ascii')

def address_qr(url):
    """Only an address of the web, without a user name or password in it."""
    from urllib.parse import urlsplit
    if not isinstance(url,str) or len(url)>500 or any(c.isspace() or ord(c)<32 for c in url): raise ValueError('Invalid address')
    parts=urlsplit(url)
    if parts.scheme not in ('http','https') or not parts.hostname or parts.username or parts.password: raise ValueError('Invalid address')
    return picture(url)

def action_response(kind,value):
    if kind=='private': return {'text':clean_secret(kind,value)}
    if kind!='wifi_local': raise ValueError('Invalid action')
    return {'qr':picture(wifi_payload(value))}

def prune_secrets(data):
    settings=data.setdefault('settings',{})
    secrets=settings.get('wall_action_secrets',{})
    if not isinstance(secrets,dict): settings.pop('wall_action_secrets',None); return
    prefs=preferences(data)
    scopes=[('',prefs['wall_experience'])]+[(p['id'],p['experience']) for p in prefs['wall_profiles'] if 'experience' in p]
    allowed={action_key(scope,a['id']):a['kind'] for scope,cfg in scopes for a in cfg.get('actions',[]) if a['kind'] in ('private','wifi_local')}
    settings['wall_action_secrets']={k:v for k,v in secrets.items() if isinstance(v,dict) and allowed.get(k)==v.get('kind')}
