"""Short-lived display identity and privacy leases, not HA authorization."""
import secrets
from time import monotonic
from .planner import preferences,clean_wall_accessibility

def wall_options(data,scope):
    if not isinstance(scope,str): raise ValueError('Invalid wall profile')
    prefs=preferences(data)
    if scope:
        profile=next((x for x in prefs['wall_profiles'] if x['id']==scope),None)
        if profile is None: raise ValueError('Invalid wall profile')
        return clean_wall_accessibility(profile.get('accessibility',prefs['wall_accessibility']))
    return clean_wall_accessibility(prefs['wall_accessibility'])

def kiosk_pin(data,person):
    if not isinstance(person,str) or not any(x['id']==person for x in data.get('people',[])): return ''
    return data.get('settings',{}).get('wall_kiosk_pins',{}).get(person,'')

def redact_calendar(rows):
    return [{k:r[k] for k in ('calendar','start','end') if k in r} for r in rows]

class WallSessions:
    def __init__(self,clock=monotonic):
        self.clock=clock; self.leases={}
    def issue(self,user,session,scope,kind,person,pin,seconds):
        now=self.clock()
        self.leases={k:v for k,v in self.leases.items() if v['until']>now}
        while len(self.leases)>=256: self.leases.pop(next(iter(self.leases)))
        token=secrets.token_urlsafe(32)
        self.leases[token]={'user':user,'session':session,'scope':scope,'kind':kind,'person':person,'pin':pin,'seconds':seconds,'until':now+seconds}
        return token
    def valid(self,token,user,session,scope,kind,data,touch=False):
        if not isinstance(token,str) or len(token)!=43: return None
        row=self.leases.get(token)
        if not row or (row['user'],row['session'],row['scope'],row['kind'])!=(user,session,scope,kind): return None
        now=self.clock()
        pin=data.get('settings',{}).get('wall_pin_hash','') if kind=='privacy' else kiosk_pin(data,row['person'])
        try: options=wall_options(data,scope)
        except ValueError: options={}
        enabled=options.get('privacy')=='locked' if kind=='privacy' else options.get('kiosk') is True
        # A one-tap kiosk lease is only valid while quick switching is on and the person still has no PIN.
        quick=kind=='kiosk' and not pin and options.get('kiosk_quick') is True and any(x['id']==row['person'] for x in data.get('people',[]))
        if row['until']<=now or not (pin or quick) or row['pin']!=pin or not enabled or row['seconds']!=options.get('idle_lock',0)*60:
            self.leases.pop(token,None); return None
        if touch and kind=='kiosk': row['until']=now+row['seconds']
        return row['person'] if kind=='kiosk' else True
    def revoke(self,token,user,session):
        if isinstance(token,str):
            row=self.leases.get(token)
            if row and row['user']==user and row['session']==session: self.leases.pop(token,None)

def append_wall_audit(data,person,user,task,done,now):
    settings=data.setdefault('settings',{})
    events=settings.setdefault('wall_kiosk_audit',[])
    events.append({'person':person,'ha_user':user,'task':task,'done':done,'at':now.isoformat()})
    del events[:-500]
