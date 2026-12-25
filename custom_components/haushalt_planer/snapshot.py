"""Read-only panel projection. The published household state is copy-on-write."""
from datetime import date,timedelta
from .planner import monday,generate,preferences,project_summary,statistics,calendar_view,closed,visible_rows,recent_points,with_recent_points,backlog_groups
from .challenges import challenge_summary,challenge_analytics
from .dashboard import today_meals
from .meals import meal_week
from .maintenance import maintenance_summary
from .organization import inventory_view
from .collection import collection_view
from .family_focus import family_focus
from .insights import household_insights

from .shopping_budget import budget_view
from .pantry import pantry_view

from .vehicles import vehicles_view
from .pets import pets_view
from .timetable import timetable_view,free_view
from .task_swaps import swaps_view
from .basket import item_prices
from .household_tools import measure

def snapshot(data,today,requested=None,unlocked=False,person_id='',user_id=''):
    prefs=preferences(data)
    key=monday(today).isoformat()
    next_week=monday(today)+timedelta(weeks=1)
    preview=generate(data,next_week)
    recent=recent_points(data)
    rows=with_recent_points(visible_rows(data,data['weeks'].get(key,[])),recent)
    protected=bool(data.get('settings',{}).get('password_hash'))
    people=data['people'] if unlocked else [{k:v for k,v in p.items() if k not in ('calendar','reminder','food')} for p in data['people']]
    tasks=data['tasks'] if unlocked else [{k:v for k,v in t.items() if k not in ('device','create_trigger','conditions')} for t in data['tasks']]
    calendar=calendar_view(data,today,requested)
    if calendar.get('calendar_mode')=='current': calendar['calendar_rows']=with_recent_points(visible_rows(data,calendar['calendar_rows']),recent)
    calendar_meals=[{k:r[k] for k in ('id','date','title','slot')} for r in meal_week(data,date.fromisoformat(calendar['calendar_week']))] if prefs['meals_enabled'] else []
    challenge=challenge_summary(data,today,person_id)
    if challenge:
        # Comparison is account-bound, voluntary and uses weekly goal ratios.
        settings=data.get('progress_preferences',{})
        opted={pid for pid,value in settings.items() if value.get('compare') and value.get('participating',True)}
        challenge['team']=[{'name':row['name'],'percent':min(100,round(row['points']*100/row['target']))}
                           for row in challenge['team'] if row['id'] in opted and row['target']] if person_id in opted and prefs['progress_compare'] and prefs['progress_mode']!='minimal' else []
        if len(challenge['team'])<2:challenge['team']=[]
    return {**({'shopping_budget':budget_view(data,today),'shopping_prices':item_prices(data,measure)} if prefs['shopping_enabled'] else {}),'insights':household_insights(data,today,person_id,preview),'swaps':swaps_view(data,person_id,today) if person_id else [],'family_focus':family_focus(data,today,person_id,challenge),'calendar_meals':calendar_meals,'inventory':inventory_view(data) if prefs['maintenance_enabled'] else [],'vehicles':vehicles_view(data,today) if prefs['vehicles_enabled'] else [],**({'pets':pets_view(data,today)} if prefs['pets_enabled'] else {}),**({'timetables':timetable_view(data,person_id,user_id),'free_days':free_view(data,today)} if prefs['timetable_enabled'] else {}),'kiosk_pin_people':sorted(k for k,v in data.get('settings',{}).get('wall_kiosk_pins',{}).items() if v),'household_reminders':data.get('household_reminders',[]),'household_timers':data.get('household_timers',[]),**({'collection':collection_view(data)} if unlocked else {}),'version':'0.91.0-beta.9','challenges':challenge,'challenge_analytics':challenge_analytics(data,today,person_id) if prefs['challenges_enabled'] else None,'projects':project_summary(data,today) if prefs['projects_enabled'] else [],'self_person':person_id,'today_meals':today_meals(data,today),'maintenance':maintenance_summary(data,today) if prefs['maintenance_enabled'] else [],'rooms':data.get('rooms',[]),'meal_calendar':data.get('settings',{}).get('meal_calendar',''),'kitchen_foods':data.get('kitchen_foods',[]) if prefs['recipes_enabled'] else [],'recipe_cookbooks':data.get('recipe_cookbooks',[]) if prefs['recipes_enabled'] else [],'recipe_count':len(data.get('recipes',[])) if prefs['recipes_enabled'] else 0,'pantry':pantry_view(data,today) if prefs['pantry_enabled'] else [],'shopping':data.get('shopping',[]) if prefs['shopping_enabled'] else [],'shopping_stores':data.get('shopping_stores',[]) if prefs['shopping_enabled'] else [],'shopping_lists':data.get('shopping_lists',[]) if prefs['shopping_enabled'] or prefs['pantry_enabled'] else [],'shopping_products':data.get('shopping_products',[]) if prefs['shopping_enabled'] else [],'pantry_history':data.get('pantry_history',[])[-100:] if prefs['pantry_enabled'] else [],'meal_templates':data.get('meal_templates',[]) if prefs['meals_enabled'] else [],'preferences':prefs,'protected':protected,'settings_unlocked':unlocked,'statistics':statistics(data,today),**calendar,'people':people,'tasks':tasks,'revision':data['revision'],'today':today.isoformat(),'week':key,'rows':rows,'overdue':with_recent_points([r for k,items in data['weeks'].items() if k<key for r in visible_rows(data,items) if not closed(r)],recent),'backlog_groups':backlog_groups(data,today) if unlocked else [],'next_week':next_week.isoformat(),'next_rows':preview}
