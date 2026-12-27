"""Small, read-only household metrics; no I/O and no personal identifiers."""
from datetime import date,timedelta
from .planner import monday, preferences, closed
from .meals import SLOTS
from .challenges import challenge_summary

SENSOR_DEFS=(
    ('open_tasks','offene_aufgaben','mdi:clipboard-list-outline','measurement'),
    ('tasks_today','aufgaben_heute','mdi:calendar-today','measurement'),
    ('tasks_completed_today','aufgaben_heute_erledigt','mdi:check-circle-outline','measurement'),
    ('overdue_tasks','uberfallige_aufgaben','mdi:clock-alert-outline','measurement'),
    ('shopping_items','einkaufsartikel','mdi:cart-outline','measurement'),
    ('low_stock','niedrige_vorrate','mdi:package-variant','measurement'),
    ('due_maintenance','fallige_wartungen','mdi:wrench-clock','measurement'),
    ('next_meal','nachste_mahlzeit','mdi:food-fork-drink',None),
    ('next_meal_date','nachste_mahlzeit_datum','mdi:calendar',None),
    ('completion_rate','erledigungsquote','mdi:chart-donut','measurement'),
    ('recipes_count','rezepte','mdi:book-open-variant','measurement'),
    ('meals_today','mahlzeiten_heute','mdi:food','measurement'),
    ('expired_stock','abgelaufene_vorrate','mdi:calendar-alert','measurement'),
    ('weekly_xp','wochen_xp','mdi:star-four-points','measurement'),
    ('weekly_xp_goal','wochen_xp_ziel','mdi:target','measurement'),
    ('challenges_completed','challenges_erreicht','mdi:trophy-outline','measurement'),
    ('reminders_due_by_date','erinnerungen_bis_heute','mdi:bell-outline','measurement'),
    ('unassigned_due','aufgaben_ohne_zuweisung','mdi:account-question-outline','measurement'),
    ('warranties_30d','garantien_30_tage','mdi:shield-clock-outline','measurement'),
)
BINARY_DEFS=(
    ('has_overdue','aufgaben_uberfallig','mdi:clock-alert-outline'),
    ('has_low_stock','vorrate_niedrig','mdi:package-variant'),
    ('has_due_maintenance','wartung_fallig','mdi:wrench-clock'),
    ('has_shopping','einkauf_offen','mdi:cart-outline'),
    ('has_expired_stock','vorrate_abgelaufen','mdi:calendar-alert'),
    ('weekly_goal_met','wochenziel_erreicht','mdi:check-circle-outline'),
    ('meal_plan_gap','essensplan_lucke','mdi:food-off-outline'),
    ('vacation_mode','urlaubsmodus','mdi:beach'),
)

def metrics(data,today,signals=None):
    p=preferences(data); day=today.isoformat(); week=monday(today).isoformat()
    weeks=data.get('weeks',{})
    current=[r for r in weeks.get(week,[]) if not r.get('skipped')]
    active=[r for k,rows in weeks.items() if k<=week for r in rows if not closed(r)]
    overdue=sum(r['date']<day for r in active)
    result={'vacation_mode':p['vacation_mode'],'open_tasks':len(active),'tasks_today':sum(r['date']==day for r in active),
            'overdue_tasks':overdue,'has_overdue':overdue>0,
            'tasks_completed_today':sum(r.get('done') is True and r['date']==day for r in current),
            'completion_rate':round(100*sum(bool(r['done']) for r in current)/len(current),1) if current else None}
    # Date-based counts deliberately include today's timed reminders, without claiming their time has arrived.
    result['reminders_due_by_date']=sum(not x.get('done') and max(x['date'],x.get('snooze_date',''))<=day for x in data.get('household_reminders',[]))
    result['unassigned_due']=sum(not r.get('person') and r.get('assignment_kind')!='device' and r['date']<=day for r in active)
    if p['shopping_enabled']:
        result['shopping_items']=sum(not x['done'] for x in data.get('shopping',[]))
        result['has_shopping']=result['shopping_items']>0
    if p['pantry_enabled']:
        count=sum(x['quantity']<x['minimum'] for x in data.get('pantry',[]) if not x.get('owner'))
        result.update(low_stock=count,has_low_stock=count>0)
        expired=sum(bool(x.get('expiry')) and x['expiry']<day for x in data.get('pantry',[]) if not x.get('owner'))
        result.update(expired_stock=expired,has_expired_stock=expired>0)
    if p['maintenance_enabled']:
        count=sum(not x['archived'] and not x['completed'] and x['due']<=day for x in data.get('maintenance',[]))
        result.update(due_maintenance=count,has_due_maintenance=count>0)
        cutoff=(today+timedelta(days=30)).isoformat()
        result['warranties_30d']=sum(day<=x.get('warranty_until','')<=cutoff for x in data.get('inventory',[]))
    if p['recipes_enabled']:
        result['recipes_count']=len(data.get('recipes',[]))
    if p['meals_enabled']:
        result['meals_today']=sum(m['date']==day for m in data.get('meals',[]))
        result['meal_plan_gap']=not any(m['date']==day and m['slot'] in ('lunch','dinner') for m in data.get('meals',[]))
        # Meal slots have no clock time. Pick first scheduled slot from today onwards,
        # not a guessed time or a claim that a meal has been eaten.
        meals=(m for m in data.get('meals',[]) if m['date']>=day)
        meal=min(meals,key=lambda m:(m['date'],SLOTS.index(m['slot']),m['id']),default=None)
        recipes={r['id']:r['title'] for r in data.get('recipes',[])}
        result['next_meal']=(recipes.get(meal['recipe_id'],meal['title'])[:255] if meal else None)
        result['next_meal_date']=date.fromisoformat(meal['date']) if meal else None
    if p['challenges_enabled']:
        challenge=challenge_summary(data,today,signals=signals)
        if p['progress_ha'] and challenge.get('shared'):
            shared=challenge['shared']
            result['progress_attributes']={'household_level':shared['level'],'household_xp':shared['xp'],
                'xp_remaining':shared['next_level_xp']-shared['level_xp'],**shared.get('automation',{})}
            if 'series' in shared:result['progress_attributes']['household_series']=shared['series']['current']
        result.update(weekly_xp=challenge['household']['points'],weekly_xp_goal=challenge['household']['target'],challenges_completed=sum(g['complete'] for g in challenge['goals']),weekly_goal_met=challenge['household']['goal_met'])
    return result


def household_milestone(runtime, previous, current):
    """Emit once per newly reached level, including across undo/redo within this session."""
    if not current:
        runtime.pop('highest_household_level',None)
        return None
    level=current['household_level']
    high=runtime.get('highest_household_level',level if not previous else previous['household_level'])
    runtime['highest_household_level']=max(high,level)
    if previous and level>high and current['household_xp']>previous['household_xp']:
        return {'level':level}
    return None


def progress_events(runtime,signals):
    """Compare consent-scoped markers. Never emit account, title, amount or task details."""
    previous=runtime.get('progress_signals',{})
    events=set()
    next_state={}
    for key,markers in signals.items():
        seen=previous.get(key,{})
        state=dict(seen)
        for kind,value in markers:
            if key in previous:
                if isinstance(value,int) and value>seen.get(kind,0):events.add('alltagshub_'+kind)
                if isinstance(value,str) and value!=seen.get(kind):events.add('alltagshub_'+kind)
            state[kind]=max(value,seen.get(kind,0)) if isinstance(value,int) else value
        next_state[key]=state
    runtime['progress_signals']=next_state
    return sorted(events)
