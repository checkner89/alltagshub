"""Opens the invented household in the browser, and prepares it when the website is built.

Filling the household takes a few seconds, so it happens once at build time, for every day of the week.
A visitor gets the one for today's weekday, moved on by whole weeks. Chores and lessons then still fit their days.
"""
import json,re,sys,tempfile
from datetime import date,datetime,time,timedelta,timezone
import home,household

DAY=re.compile(r'(?<![0-9A-Za-z-])(20[0-9]{2})-(0[1-9]|1[0-2])-([0-3][0-9])(?![0-9])')
MONTH=re.compile(r'"(20[0-9]{2})-(0[1-9]|1[0-2])"')
def moved(text,days,day):
    """Every date in the text, later by the given number of days."""
    def later(m):
        try: return (date(*map(int,m.groups()))+timedelta(days=days)).isoformat()
        except ValueError: return m[0]
    goal=day+timedelta(days=days); months=(goal.year-day.year)*12+goal.month-day.month
    def month(m):
        n=int(m[1])*12+int(m[2])-1+months; return f'"{n//12}-{n%12+1:02d}"'
    return MONTH.sub(month,DAY.sub(later,text))

def plain(calendars):
    write=lambda v:v.replace(tzinfo=None).isoformat() if isinstance(v,datetime) else v.isoformat()
    return {key:{'name':c.name,'rows':[{**r,'start':write(r['start']),'end':write(r['end'])} for r in c.rows]} for key,c in calendars.items()}
def calendars(saved):
    read=lambda v:datetime.fromisoformat(v).replace(tzinfo=home.Clock.zone) if 'T' in v else date.fromisoformat(v); found=home.Calendars()
    for key,c in saved.items(): found[key]=home.Calendar(key,c['name'],[{**r,'start':read(r['start']),'end':read(r['end'])} for r in c['rows']])
    return found
def people(): return {key:home.User(key,*row) for key,row in household.USERS.items()}

async def prepare(language,day):
    """Used by build.py: the filled household as it is on the morning of that day."""
    from zoneinfo import ZoneInfo
    zone=ZoneInfo('Europe/Berlin'); home.Clock.zone=zone; home.Clock.fixed=moment=datetime.combine(day,time(6,30),zone); home.Store.kept={}
    users=people(); hass=home.Home(language,users.values(),tempfile.mkdtemp()); household.states(hass,language=='de'); household.calendars(hass,language=='de')
    import haushalt_planer
    home.Clock.fixed=moment-timedelta(days=day.weekday()+household.BEFORE)
    await home.start(hass,haushalt_planer); problems=[]; await household.fill(hass,language=='de',users,problems,moment)
    if problems: raise RuntimeError(f'The demo household has mistakes: {problems}')
    # The backup of the settings carries a checksum that moved dates would break. The demo starts without one.
    home.Store.kept.pop('haushalt_planer_settings_recovery',None)
    return {'day':day.isoformat(),'kept':home.Store.kept,'calendars':plain(hass.data['calendars'])}

class Demo:
    """One visit. `ask` answers what the interface asks, exactly like Home Assistant would."""
    async def open(self,text,language,today,minutes):
        home.install(timezone(timedelta(minutes=minutes))); day=date.fromisoformat(json.loads(text)['day'])
        saved=json.loads(moved(text,(date.fromisoformat(today)-day).days,day)); home.Store.kept=saved['kept']
        self.users=people(); self.hass=home.Home(language,self.users.values(),tempfile.mkdtemp()); household.states(self.hass,language=='de'); self.hass.data['calendars']=calendars(saved['calendars'])
        for key in self.hass.data['calendars']: self.hass.states.put(key,'off',{'friendly_name':self.hass.data['calendars'][key].name,'supported_features':7})
        self.changed={}; self.hass.states.moved=lambda state:self.changed.update({state.entity_id:state.as_dict()})
        import haushalt_planer
        await home.start(self.hass,haushalt_planer)
        return json.dumps({key:state.as_dict() for key,state in self.hass.states.items()},default=str)
    async def ask(self,text):
        asked=json.loads(text); user=self.users[asked['user']]; message=asked['message']
        if message.get('type')=='call_service':
            try: await self.hass.services.async_call(message['domain'],message['service'],message.get('service_data'),target=message.get('target')); answer={'result':None}
            except Exception as err: answer={'error':{'code':'failed','message':str(err)}}
        else: answer=await home.call(self.hass,user,message)
        if self.changed: answer['states']=self.changed; self.changed={}
        return json.dumps(answer,default=str)
