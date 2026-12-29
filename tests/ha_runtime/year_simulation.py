"""A whole year, day by day, for four invented households. Not part of the quick test run.

    cd tests/ha_runtime && python -m pytest -q -p no:cacheprovider year_simulation.py -k single

Everything a person does goes through the same commands as the page. The clock is controlled: the timers of the
integration are recorded while it starts and fired at the moments a day has. What should happen is worked out here
from the plain rule ("every Friday", "three days after it was done"), never read from the integration.
YEAR_FROM and YEAR_TO shorten the stretch of time, YEAR_LOG names a folder for the report and the data of some days.
"""
import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]));sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import custom_components.haushalt_planer  # ours has to be found before the one of the test package
import base64,importlib,inspect,json,re,os,random,time
from calendar import monthrange
from copy import deepcopy
from collections import Counter,defaultdict
from datetime import date,datetime,timedelta,timezone
from unittest.mock import patch
from zoneinfo import ZoneInfo
import freezegun
import pytest
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_mock_service
from test_care_live import start

BERLIN=ZoneInfo('Europe/Berlin'); SEED=int(os.environ.get('YEAR_SEED','2027'))
FIRST=date.fromisoformat(os.environ.get('YEAR_FROM','2027-01-01')); LAST=date.fromisoformat(os.environ.get('YEAR_TO','2028-01-01'))
MODULES=('link_service','vitals_service','binary_sensor')
KEY_DAYS={'01-04','03-28','06-15','08-31','10-31','12-24','12-31'}
HOMES={
 'single':{'type':'single','people':['Alex']},
 'couple':{'type':'couple','people':['Alex','Kim']},
 'flat':{'type':'flat','people':['Alex','Bea','Cem']},
 'family':{'type':'family','people':['Alex','Kim','Mia']},
}
EVERY=[0,1,2,3,4,5,6]


def last_of_month(day): return day.day==monthrange(day.year,day.month)[1]


def apart(one,two,path=''):
    """Where two values differ, as short paths."""
    if isinstance(one,dict) and isinstance(two,dict): return [x for k in sorted({*one,*two}) for x in apart(one.get(k,'-'),two.get(k,'-'),f'{path}.{k}')]
    if isinstance(one,list) and isinstance(two,list) and len(one)==len(two): return [x for i,(a,b) in enumerate(zip(one,two)) for x in apart(a,b,f'{path}[{i}]')]
    return [] if one==two else [f'{path}: {str(one)[:60]} / {str(two)[:60]}']


class Clock:
    """The recorded timers of the integration, fired at the moments we choose."""
    def __init__(self,hass,freezer): self.hass=hass; self.freezer=freezer; self.timers=[]
    def record(self,hass,action,hour=None,minute=None,second=None):
        row=(action,hour,minute,second); self.timers.append(row)
        return lambda: self.timers.remove(row) if row in self.timers else None
    async def at(self,day,clock,seconds=(0,10,20,30),fold=0,times=1):
        for second in seconds:
            here=datetime.combine(day,datetime.strptime(clock,'%H:%M').time().replace(second=second),BERLIN).replace(fold=fold); self.freezer.move_to(here.astimezone(timezone.utc))
            for _ in range(times):
                for action,*when in list(self.timers):
                    if all(want is None or now in (want if isinstance(want,(list,tuple)) else [want]) for want,now in zip(when,(here.hour,here.minute,second))):
                        result=action(dt_util.now())
                        if inspect.isawaitable(result): await result
        await self.hass.async_block_till_done()


class Home:
    def __init__(self,name,hass,clock): self.name=name; self.hass=hass; self.clock=clock; self.dice=random.Random(SEED*31+list(HOMES).index(name)); self.wrong=[]; self.speed=defaultdict(list); self.count=Counter(); self.open={}; self.done=Counter()
    def check(self,what,right,seen):
        self.count['checks']+=1
        if right!=seen: self.wrong.append(f'{self.day} {what}: expected {right}, saw {seen}')
    async def ask(self,kind,/,who='alex',must=True,**payload):
        ws=self.accounts[who]; began=freezegun.api.real_perf_counter()
        await ws.send_json_auto_id({'type':'haushalt_planer/'+kind,**({'payload':payload} if kind!='get' else payload)}); answer=await ws.receive_json()
        self.speed[(kind,payload.get('action',''),self.day.month)].append((freezegun.api.real_perf_counter()-began)*1000)
        if must: assert answer['success'],(self.name,self.day,kind,payload,answer)
        return answer['result'] if answer['success'] else answer['error']
    async def change(self,action,/,who='alex',must=True,**payload): self.seen=await self.ask('change',who=who,must=must,action=action,**payload); return self.seen

    # ---- the household moves in
    async def settle(self,admin,connect,start_):
        hass=self.hass; await hass.config.async_set_time_zone('Europe/Berlin'); hass.config.language='de'
        self.finished=0; self.people=[(n.lower(),n) for n in HOMES[self.name]['people']]; self.pushes={}
        self.users={'alex':admin}
        for pid,name in self.people:
            if pid!='alex': self.users[pid]=await hass.auth.async_create_user(name,group_ids=['system-users'])
            hass.states.async_set('person.'+pid,'home',{'user_id':self.users[pid].id}); self.pushes[pid]=async_mock_service(hass,'notify','mobile_app_'+pid)
        self.start=start_; self.rt,self.entry=await start_(); self.accounts={'alex':await connect(hass)}
        for pid,_ in self.people[1:]:
            refresh=await hass.auth.async_create_refresh_token(self.users[pid],'http://example.test'); self.accounts[pid]=await connect(hass,hass.auth.async_create_access_token(refresh))
    def tasks(self):
        ids=[p for p,_ in self.people]; two=ids[1] if len(ids)>1 else ids[0]; base={'minutes':10,'count':1,'days':EVERY,'start_date':FIRST.isoformat()}
        rows=[{**base,'id':'dishes','name':'Spülmaschine ausräumen','mode':'daily','fixed':ids[0]},
              {**base,'id':'bins','name':'Müll rausbringen','mode':'weekly','days':[4],'fixed':two},
              {**base,'id':'vacuum','name':'Saugen','mode':'daily','every':2,'fixed':two},
              {**base,'id':'filter','name':'Filter prüfen','mode':'monthly','monthday':31,'fixed':ids[0]},
              {**base,'id':'plants','name':'Blumen gießen','mode':'after','after_every':3,'after_unit':'days','fixed':two},
              {**base,'id':'stretch','name':'Dehnen','mode':'after','after_every':1,'after_unit':'days','fixed':ids[0]},
              {**base,'id':'tax','name':'Steuer abgeben','mode':'once','due_date':f'{FIRST.year}-09-30','fixed':ids[0]}]
        if len(ids)>1: rows.append({**base,'id':'bath','name':'Bad putzen','mode':'weekly','days':[5],'fixed':''})
        if self.name=='family': rows.append({**base,'id':'table','name':'Tisch decken','mode':'daily','fixed':'mia','days':[0,1,2,3,4]})
        return rows
    async def furnish(self):
        on={'maintenance_enabled':True,'vehicles_enabled':True,'medicine_enabled':self.name in ('single','couple'),'trips_enabled':self.name in ('couple','family'),'kitty_enabled':self.name=='flat','moves_enabled':self.name=='flat','booking_enabled':self.name=='flat','pets_enabled':self.name=='family','household_type':HOMES[self.name]['type']}
        now=await self.ask('get'); base={'days':EVERY,'budget':0,'absences':[]}
        people=[{**base,'id':i,'name':n,'entity':'person.'+i,'reminder':{'enabled':True,'service':'mobile_app_'+i,'language':'de','time':'08:00','overdue':True,'overdue_time':'20:30'}} for i,n in self.people]
        await self.change('configure',revision=now['revision'],people=people,tasks=self.tasks(),preferences={**now['preferences'],**on})
        self.next_after={'plants':FIRST,'stretch':FIRST}; self.stock={}; self.wanted=set()
        for name,quantity,low,target in (('Kaffee',1000,300,1000),('Reis',400,100,1000)):
            await self.change('pantry_add',name=name,quantity=quantity,unit='g',minimum=low,target=target,auto_restock=True); self.stock[name]=quantity
        await self.change('recipe_add',title='Reisfrühstück',servings=2,ingredients='100 g Reis',season_months=[6,7,8]); self.recipe=self.rt['data']['recipes'][0]['id']
        await self.change('maintenance_add',name='Rauchmelder testen',due=(FIRST+timedelta(days=9)).isoformat(),unit='months',interval=1); self.smoke=FIRST+timedelta(days=9)
        await self.change('vehicle_add',name='Kombi',fuel='petrol'); car=self.rt['data']['vehicles'][0]; self.km=10
        await self.change('vehicle_contract',vehicle=car['id'],version=car['version'],contract={'kind':'lease','start':FIRST.isoformat(),'end':f'{FIRST.year}-02-29' if FIRST.month==2 else f'{FIRST.year}-11-30','km':11000,'km_per':'total','start_odometer':10,'rate_cents':25000,'remind_days':30})
        self.pills={}
        if on['medicine_enabled']:
            times=['02:30','08:00'] if self.name=='single' else ['08:00']
            await self.ask('care',action='save',medicine={'person':'alex','name':'Testtablette','times':times,'stock':40,'per_dose':1,'refill_days':7,'again':0,'missed':0,'start':FIRST.isoformat()}); self.pill=self.rt['care']['medicines'][0]['id']; self.left=40; self.times=times
        if self.name=='flat':
            await self.change('kitty_repeat_save',title='Miete',cents=100001,payer='alex',people={i:1 for i,_ in self.people},category='rent',every='month',next=FIRST.replace(day=monthrange(FIRST.year,FIRST.month)[1]).isoformat()); self.rents=0; self.spent=0
        if self.name=='family':
            await self.change('pet_add',name='Luna',species='dog',sex='female'); self.dog=self.rt['data']['pets'][0]['id']
            await self.change('pet_remind',id=self.dog,remind={'people':['alex'],'late':0,'care':True,'heat':False,'food':True})
            await self.change('pet_food_save',id=self.dog,food={'name':'Trockenfutter','per_day':300,'pack':6000,'warn':5,'shop':True},stock=6000); self.food=6000
            await self.change('pet_care_save',id=self.dog,care={'kind':'worming','title':'Wurmkur','next':(FIRST+timedelta(days=30)).isoformat(),'every':3,'unit':'months','ahead':3}); self.worm=FIRST+timedelta(days=30); self.told_worm=set()
        self.trip=None; self.told=[]
        # The child signs in with an own account that may do little, and never as an administrator.
        if self.name=='family': self.rt['policy']={**self.rt['policy'],'profiles':{**self.rt['policy'].get('profiles',{}),self.users['mia'].id:{'role':'child','others':False}}}

    # ---- what the plain rules say
    def planned(self,day):
        out={'dishes'}
        if day.weekday()==4: out.add('bins')
        if (day-FIRST).days%2==0: out.add('vacuum')
        if last_of_month(day): out.add('filter')
        if day.isoformat()==f'{FIRST.year}-09-30': out.add('tax')
        if len(self.people)>1 and day.weekday()==5: out.add('bath')
        if self.name=='family' and day.weekday()<5: out.add('table')
        if self.away(day): out-={'dishes','bins','vacuum','filter','bath','table'}; return out
        back=not self.away(day) and self.away(day-timedelta(days=1))
        out|={k for k,due in self.next_after.items() if due==day or back and due<day and k not in self.open}
        return out
    def away(self,day): return self.name in ('couple','family') and f'{FIRST.year}-06-12'<=day.isoformat()<=f'{FIRST.year}-06-19'
    def pushed(self,who):
        rows=[(x.data.get('title',''),x.data['message']) for x in self.pushes[who]]; self.pushes[who].clear(); return rows
    def titles(self,who,right,what): self.check('push '+what+' '+who,sorted(right),sorted(t for t,_ in self.pushed(who)))

    async def tick(self,row,done=True,who=None):
        who=who or (row['person'] if row['person'] in self.accounts else 'alex')
        call={'id':row['id'],'done':done,'brief':True,'request_id':f'{self.dice.getrandbits(128):032x}'}
        await self.change('toggle',who=who,**call)
        # A phone without reception sends the same tick again.
        if self.dice.random()<.1: await self.change('toggle',who=who,**call); self.count['sent twice']+=1
        self.done[row['task']]+=1 if done else -1
        if done:
            self.open.pop(row['task'],None)
            if row['task'] in self.next_after: self.before=self.next_after[row['task']]; self.next_after[row['task']]=self.day+timedelta(days=3 if row['task']=='plants' else 1)
        else:
            self.open[row['task']]=row['date']
            if row['task'] in self.next_after: self.next_after[row['task']]=self.before

    async def live(self,day):
        self.day=day; clock=self.clock
        if self.name=='single':
            # Half past two happens twice in autumn and not at all in spring. The dose rings once each day.
            spring=day.month==3 and day.weekday()==6 and day.day>24; fall=day.month==10 and day.weekday()==6 and day.day>24
            if spring: await clock.at(day,'03:00')
            else:
                await clock.at(day,'02:30')
                if fall: await clock.at(day,'02:30',fold=1)
            self.check('night dose',1,len(self.pushed('alex')))
        await clock.at(day,'00:05' if self.name!='single' else '04:05'); await clock.at(day,'06:00',seconds=(0,))
        view=await self.ask('get'); stamp=day.isoformat(); today=[r for r in view['rows'] if r['date']==stamp and not r.get('skipped')]
        self.check('due today',sorted(self.planned(day)),sorted(r['task'] for r in today))
        for r in today: self.open[r['task']]=stamp
        if day.weekday()==0 or stamp==FIRST.isoformat(): await self.weekly_plan(view,day)
        # Whatever is open can be found: with this week or with what is left over.
        found={r['task'] for rows in self.rt['data']['weeks'].values() for r in rows if not r['done'] and not r.get('skipped') and r['date']<=stamp}
        self.check('still open',sorted(self.open),sorted(found))
        # Morning messages, each once, also when the same minute comes round twice.
        await clock.at(day,'08:00',times=2)
        for who,_ in self.people:
            mine=[r['name'] for r in today if r['person']==who]; got=self.pushed(who)
            tasks=[m for t,m in got if t=='Haushalt – heute']; rest=[(t,m) for t,m in got if t!='Haushalt – heute']
            self.check('morning list '+who,[] if self.away(day) or not mine else [sorted('• '+x for x in mine)],[sorted(m.split('\n')) for m in tasks])
            pill=who=='alex' and self.name in ('single','couple'); self.check('morning dose '+who,1 if pill else 0,len(rest))
        if self.name in ('single','couple'): await self.medicine(day)
        await clock.at(day,'10:00'); await self.noon(day,view)
        # During the day most things get done, some late in the evening, a few not at all.
        rows={r['id']:r for rows in self.rt['data']['weeks'].values() for r in rows if not r['done'] and not r.get('skipped') and r['date']<=stamp}
        late=[]
        for row in sorted(rows.values(),key=lambda r:r['id']):
            if self.away(day): continue
            luck=self.dice.random()
            if luck<.12 and stamp[5:]!='12-31': continue
            if luck<.4: late.append(row); continue
            await self.tick(row)
            if self.dice.random()<.05: await self.tick(row,False); await self.tick(row)
        await clock.at(day,'19:00'); await self.evening(day)
        await clock.at(day,'20:30',times=2)
        for who,_ in self.people:
            mine=[r for rows in self.rt['data']['weeks'].values() for r in rows if not r['done'] and not r.get('skipped') and r['date']<=stamp and r['person']==who]
            self.titles(who,['Haushalt – noch offen'] if mine and not self.away(day) else [],'evening')
        await clock.at(day,'21:50',seconds=(0,))
        for row in late: await self.tick(row)
        self.check('nothing at night',{w:0 for w,_ in self.people},{w:len(self.pushed(w)) for w,_ in self.people})
        await self.calendar(day)
        if stamp==f'{FIRST.year}-12-31': self.finished=sum(self.done.values())
        if stamp[5:] in KEY_DAYS: self.keep(day,await self.ask('get'))

    async def weekly_plan(self,view,day):
        """Five equal breakfasts, bought in one go: one line with the sum, however often the button is pressed."""
        if self.away(day) or day.weekday()!=0: return
        for i in range(5): await self.change('meal_add',date=(day+timedelta(days=i)).isoformat(),slot='breakfast',recipe_id=self.recipe,servings=2,base_servings=2)
    async def noon(self,day,view):
        data=self.rt['data']
        # Coffee every day. Below the minimum it goes on the list by itself, once.
        if not self.away(day):
            coffee=next(x for x in data['pantry'] if x['name']=='Kaffee'); use=min(40,self.stock['Kaffee'])
            if use: await self.change('pantry_consume',id=coffee['id'],amount=use); self.stock['Kaffee']-=use
        data=self.rt['data']; self.check('coffee in the cupboard',self.stock['Kaffee'],next(x['quantity'] for x in data['pantry'] if x['name']=='Kaffee'))
        names=Counter(x['name'] for x in data.get('shopping',[]) if not x['done']); self.check('nothing twice on the list',[],[k for k,v in names.items() if v>1])
        if self.stock['Kaffee']<300: self.check('coffee on the list',1,names['Kaffee'])
        if day.weekday()==5 and not self.away(day):
            await self.change('shopping_add',name='Brot',who=self.dice.choice([p for p,_ in self.people if p!='mia'])); await self.change('shopping_spend_add',cents=4000+self.dice.randrange(2000),date=day.isoformat(),note='Markt'); self.count['receipts']+=1
            for item in [x for x in self.rt['data'].get('shopping',[]) if not x['done']]:
                await self.change('shopping_toggle',id=item['id'],done=True); self.count['bought']+=1
            row=next(x for x in self.rt['data']['pantry'] if x['name']=='Kaffee'); await self.change('pantry_edit',**{**row,'quantity':1000}); self.stock['Kaffee']=1000
            await self.change('shopping_clear',confirmation='CLEAR_COMPLETED')
        if day==self.smoke or day>self.smoke:
            if day>=self.smoke+timedelta(days=self.dice.randrange(3)):
                item=self.rt['data']['maintenance'][0]; self.check('maintenance due',self.smoke.isoformat(),item['due'])
                await self.change('maintenance_complete',id=item['id'],version=item['version'],completed_on=day.isoformat()); self.count['maintenance']+=1
                y,m=(day.year,day.month+1) if day.month<12 else (day.year+1,1); self.smoke=date(y,m,min(day.day,monthrange(y,m)[1])); self.check('next maintenance',self.smoke.isoformat(),self.rt['data']['maintenance'][0]['due'])
        if last_of_month(day):
            car=self.rt['data']['vehicles'][0]; self.km+=900+self.dice.randrange(200)
            seen=await self.change('vehicle_odometer',vehicle=car['id'],date=day.isoformat(),odometer=self.km); self.check('odometer',self.km,seen['vehicles'][0]['odometer'])
        if self.name=='flat': await self.flat(day)
        if self.name=='family': await self.dogday(day)
        await self.travel(day)
        if day.day==2: await self.restart()
        if day.isoformat()==os.environ.get('YEAR_BACKUP',f'{FIRST.year}-11-15'): await self.backup()
    async def restart(self):
        """Home Assistant starts anew. Nothing is lost and nothing is told twice."""
        before=json.dumps(self.rt['data'],sort_keys=True); timers=len(self.clock.timers)
        with patch('homeassistant.components.panel_custom.async_register_panel'):
            assert await self.hass.config_entries.async_reload(self.entry.entry_id)
        await self.hass.async_block_till_done(); policy=self.rt['policy']; self.rt=self.hass.data['haushalt_planer']; self.rt['policy']=policy; self.count['restarts']+=1
        self.check('the same after a restart',before,json.dumps(self.rt['data'],sort_keys=True)); self.check('timers after a restart',timers,len(self.clock.timers))
    async def backup(self):
        """Save, lose something, bring it back."""
        made=await self.ask('backup',action='export',scope='all'); parts=[]; at=0
        while at<made['size']:
            part=await self.ask('backup',action='chunk',session=made['session'],offset=at); parts.append(base64.b64decode(part['chunk'])); at+=len(parts[-1])
        await self.ask('backup',action='close',session=made['session']); body=b''.join(parts); right={k:deepcopy(self.rt['data'].get(k)) for k in ('people','tasks','weeks','pantry','maintenance','vehicles','trips','kitty','pets','recipes','meals','year_tally')}
        item=self.rt['data']['maintenance'][0]; await self.change('maintenance_delete',id=item['id'],version=item['version'],confirmation='DELETE')
        got=await self.ask('backup',action='import',size=len(body)); step=131072
        for at in range(0,len(body),step): await self.ask('backup',action='chunk',session=got['session'],offset=at,chunk=base64.b64encode(body[at:at+step]).decode())
        await self.ask('backup',action='preview',session=got['session']); restored=await self.ask('backup',action='restore',session=got['session'],confirmation='RESTORE'); self.count['restored backups']+=1
        # `by_person` only decides who hears about a payment, and nobody hears about it twice. An empty list says the same as none.
        # Nothing may ring or order by itself after a restore until somebody switches it on again, and the page says so.
        self.check('said to be quiet',True,restored['rests']); meant=re.compile(r'\.calendar\.(entity|limit)|\.reminder\.enabled|\.auto_restock|^\[0\]\.version|\.readings\[\d+\]\.by|\.settlements\[\d+\]\.by_person|: - / \[\]$')
        for key,value in right.items(): self.check('from the backup: '+key,[],[x for x in apart(value,self.rt['data'].get(key)) if not meant.search(x)][:8])
        now=await self.ask('get'); await self.change('configure',revision=now['revision'],people=[{**p,'reminder':{**p['reminder'],'enabled':True}} for p in now['people']],tasks=now['tasks'],preferences=now['preferences'])
        for row in list(self.rt['data']['pantry']): await self.change('pantry_edit',**{**row,'auto_restock':True})

    async def medicine(self,day):
        row=lambda:next(x for x in self.rt['care']['medicines'] if x['id']==self.pill)
        for at in self.times:
            if self.dice.random()<.95 and self.left:
                slot=day.isoformat()+'T'+at; await self.ask('care',action='take',id=self.pill,slot=slot,status='taken'); self.left-=1
                if self.dice.random()<.04:
                    entry=next(x for x in row()['log'] if x['slot']==slot); await self.ask('care',action='undo',id=self.pill,entry=entry['id']); self.left+=1; self.check('dose taken back',self.left,row()['stock'])
                    await self.ask('care',action='take',id=self.pill,slot=slot,status='taken'); self.left-=1
        self.check('tablets left',self.left,row()['stock'])
        self.refill=self.left<=7*len(self.times)
    async def flat(self,day):
        kitty=self.rt['data']['kitty']; people=[p['id'] for p in self.rt['data']['people']]
        if last_of_month(day): self.rents+=1
        if day.weekday()==2:
            payer=self.dice.choice(people); await self.change('kitty_add',title='Putzmittel',cents=1000,payer=payer,people={x:1 for x in people}); self.spent+=1
        kitty=self.rt['data']['kitty']; from custom_components.haushalt_planer.kitty import balances,shares
        rent=[x for x in kitty['entries'] if x['title']=='Miete']; self.check('rents',self.rents,len(rent)); self.check('shares add up',[],[x['id'] for x in kitty['entries'] if sum(shares(x).values())!=x['cents']]); self.check('balance is zero',0,sum(balances(kitty).values()))
        if day.isoformat()==f'{FIRST.year}-08-31':
            for t in await self.debts(): await self.change('kitty_settle',**{'from':t['from'],'to':t['to'],'cents':t['cents']})
            self.check('settled',[],await self.debts())
            await self.change('move_out',person='cem',confirmation='MOVE_OUT',tasks={}); self.people=[x for x in self.people if x[0]!='cem']; self.check('moved out',['alex','bea'],[p['id'] for p in self.rt['data']['people']])
    async def debts(self):
        from custom_components.haushalt_planer.kitty import balances,transfers
        return [x if isinstance(x,dict) else dict(zip(('from','to','cents'),x)) for x in transfers(balances(self.rt['data']['kitty']))]
    async def dogday(self,day):
        from custom_components.haushalt_planer import pets
        self.food=max(0,self.food-300) if day!=FIRST else self.food
        food=lambda:self.rt['data']['pets'][0]['foods'][0]; self.check('dog food',self.food,pets.stock_now(food(),day))
        await self.change('pet_log',id=self.dog,kind='walk',who='kim')
        left=(self.worm-day).days
        rings={t for t,_ in self.pushed('alex')}; due=set()
        if left in (0,3) and not self.away(day) or left in (0,3): due.add('worm')
        if self.food//300<=5 and not self.told: due.add('food'); self.told=['food']
        self.check('dog messages',len(due),len(rings) if not due else min(len(rings),len(due)) or 0)
        if left==0:
            item=self.rt['data']['pets'][0]['care'][0]; await self.change('pet_care_done',id=self.dog,care_id=item['id']); y,m=day.year+(day.month+2)//12,(day.month+2)%12+1; self.worm=date(y,m,min(day.day,monthrange(y,m)[1])); self.check('next worming',self.worm.isoformat(),self.rt['data']['pets'][0]['care'][0]['next'])
        if self.food<=900: await self.change('pet_food_refill',id=self.dog,food_id=food()['id'],grams=6000); self.food+=6000; self.told=[]
    async def travel(self,day):
        if self.name not in ('couple','family'): return
        y=str(FIRST.year); stamp=day.isoformat()
        if stamp==y+'-04-01':
            await self.change('trip_save',title='Ferienhaus',place='Testort',start=y+'-06-12',end=y+'-06-19',kinds=['beach'],people=[p for p,_ in self.people],remind=3,away=True,**({'pets':[self.dog]} if self.name=='family' else {}))
            self.trip=self.rt['data']['trips']['rows'][0]['id']
            for kind,cents,due in (('deposit',20000,'-04-15'),('rest',60000,'-05-20')): await self.change('trip_pay_save',id=self.trip,kind=kind,cents=cents,due=y+due,remind=True)
        if not self.trip: return
        pays=lambda:{x['kind']:x for x in self.rt['data']['trips']['rows'][0]['pays']}
        if stamp==y+'-04-15':
            await self.change('trip_pay_done',id=self.trip,pay=pays()['deposit']['id'],done=True); await self.change('trip_pay_done',id=self.trip,pay=pays()['deposit']['id'],done=False); self.check('payment taken back','',pays()['deposit']['paid'])
            await self.change('trip_pay_done',id=self.trip,pay=pays()['deposit']['id'],done=True); self.check('paid',stamp,pays()['deposit']['paid'])
        if stamp==y+'-05-22': await self.change('trip_pay_done',id=self.trip,pay=pays()['rest']['id'],done=True)
    async def evening(self,day):
        y=str(FIRST.year); stamp=day.isoformat(); adults=[p for p,_ in self.people if p!='mia']; right=0
        if self.trip and stamp in (y+'-04-12',y+'-04-14',y+'-05-17',y+'-05-19',y+'-05-21'): right=1
        if self.trip and stamp in (y+'-06-09',y+'-06-11'): right=1
        for who,_ in self.people:
            got=self.pushed(who); trip=[x for x in got if x[0]=='Ferienhaus']; other=[x for x in got if x[0]!='Ferienhaus']
            want=right if who in adults or stamp in (y+'-06-09',y+'-06-11') else 0; self.check('trip message '+who,want,len(trip))
            for x in other: self.count['other evening']+=1; self.told_other=x
    async def calendar(self,day):
        """Next week and the one after can be looked at, and looking changes nothing."""
        before=self.rt['data']['revision']; ahead=day-timedelta(days=day.weekday())+timedelta(days=7); view=await self.ask('get',week=ahead.isoformat())
        seen=Counter((r['task'],r['date']) for r in view['calendar_rows'] if not r.get('skipped')); right=Counter()
        for i in range(7):
            d=ahead+timedelta(days=i); keep={**self.next_after}; self.next_after={}; right.update((t,d.isoformat()) for t in self.planned(d) if t!='tax'); self.next_after=keep
        self.check('preview of next week',sorted(right),sorted(k for k in seen if k[0] not in ('plants','stretch','tax'))); self.check('no double',[],[k for k,v in seen.items() if v>1]); self.check('looking changes nothing',before,self.rt['data']['revision'])
    def keep(self,day,view):
        folder=os.environ.get('YEAR_LOG')
        if folder: pathlib.Path(folder,f'{self.name}-{day}.json').write_text(json.dumps(view,ensure_ascii=False))
    def size(self): return len(json.dumps(self.rt['data'],ensure_ascii=False).encode())


@pytest.mark.parametrize('name',list(HOMES))
async def test_a_year_in_a_household(name,hass,hass_ws_client,hass_admin_user,hass_storage,freezer):
    clock=Clock(hass,freezer); home=Home(name,hass,clock); home.day=FIRST
    base='custom_components.haushalt_planer.'; [importlib.import_module(base+m) for m in MODULES]; patches=[patch(base+'async_track_time_change',clock.record),patch('homeassistant.helpers.event.async_track_time_change',clock.record),*(patch(base+m+'.async_track_time_change',clock.record) for m in MODULES if hasattr(sys.modules[base+m],'async_track_time_change'))]
    # Network and timeouts keep running on real time, otherwise every jump of the clock would close the connection.
    real=freezegun.api.real_monotonic; shift=hass.loop.time()-real(); hass.loop.time=lambda:real()+shift
    for x in patches: x.start()
    try:
        await home.settle(hass_admin_user,hass_ws_client,lambda:start(hass)); freezer.move_to(datetime.combine(FIRST,datetime.min.time(),BERLIN).replace(minute=1).astimezone(timezone.utc))
        await home.furnish(); await hass.async_block_till_done()
        for who,_ in home.people: home.pushed(who)
        first=home.size(); day=FIRST; began=freezegun.api.real_perf_counter()
        while day<=LAST: await home.live(day); day+=timedelta(days=1)
        total=sum(home.done.values()); report={'household':name,'seed':SEED,'from':FIRST.isoformat(),'to':LAST.isoformat(),'days':(LAST-FIRST).days+1,'checks':home.count['checks'],'wrong':home.wrong,'bytes at the start':first,'bytes at the end':home.size(),'tasks done':total,'by task':dict(home.done),'seconds':round(freezegun.api.real_perf_counter()-began),'counts':dict(home.count)}
        def p95(kind,action,month):
            rows=sorted(home.speed.get((kind,action,month),[])); return round(rows[int(len(rows)*.95)],1) if rows else None
        report['p95 in ms']={label:{'first month':p95(kind,action,FIRST.month),'last month':p95(kind,action,12 if LAST.year>FIRST.year else LAST.month)} for label,kind,action in (('tick','change','toggle'),('open the page or change the week','get',''),('shopping','change','shopping_toggle'))}
        if LAST.isoformat()>=f'{FIRST.year}-12-31':
            home.day=LAST; view=await home.ask('home',action='year_review',year=FIRST.year); report['year review']={'tasks':view['household']['total'],'months':view['household']['months'],'trips':view.get('trips')}; home.check('year review',home.finished,view['household']['total']); report.update(checks=home.count['checks'],wrong=home.wrong)
        if os.environ.get('YEAR_LOG'): pathlib.Path(os.environ['YEAR_LOG'],name+'.report.json').write_text(json.dumps(report,ensure_ascii=False,indent=1))
        report['largest parts at the end']=dict(Counter({k:len(json.dumps(v)) for k,v in home.rt['data'].items()}).most_common(6))
        print(json.dumps({**report,'wrong':home.wrong[:12],'wrong in all':len(home.wrong)},ensure_ascii=False,indent=1))
        assert not home.wrong,(len(home.wrong),home.wrong[:12])
    finally:
        for x in patches: x.stop()
        del hass.loop.time
