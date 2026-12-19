"""Account-bound family progress. No private records or identities are projected."""
from .planner import monday, preferences
from .challenges import challenge_summary

def personal_week(data,today,person_id,include_rewards=True,summary=None):
    if not person_id or not any(p.get("id")==person_id for p in data.get("people",[])):
        return None
    week=monday(today).isoformat()
    rows=[r for r in data.get("weeks",{}).get(week,[]) if r.get("person")==person_id and not r.get("skipped")]
    complete=sum(bool(r.get("done")) for r in rows)
    today_rows=[r for r in rows if r.get("date")==today.isoformat()]
    result={"week":week,"total":len(rows),"done":complete,
            "today_total":len(today_rows),"today_done":sum(bool(r.get("done")) for r in today_rows),
            "upcoming":sum(not r.get("done") and r.get("date","")>today.isoformat() for r in rows)}
    prefs=preferences(data)
    participating=data.get('progress_preferences',{}).get(person_id,{}).get('participating',True)
    if include_rewards and participating and prefs['progress_mode']!='minimal' and prefs["challenges_enabled"] and prefs["rewards_enabled"]:
        summary=summary if summary is not None else challenge_summary(data,today,person_id)
        profile=summary.get("profile") or {}
        spent=sum(r.get("cost",0) for r in data.get("reward_shop",{}).get(person_id,{}).get("redemptions",[]))
        adjusted=sum(r['amount'] for r in data.get('reward_shop',{}).get(person_id,{}).get('adjustments',[]))
        result["reward_points"]=max(0,profile.get("earned_points",profile.get("xp",0))+adjusted-spent)
    return result

def family_focus(data,today,person_id,summary=None):
    """Shared members can see household aggregate progress and their own rewards."""
    result={"personal":personal_week(data,today,person_id,summary=summary),"goals":[]}
    prefs=preferences(data)
    if prefs["challenges_enabled"] and prefs['progress_mode']!='minimal' and data.get('progress_preferences',{}).get(person_id,{}).get('participating',True):
        summary=summary if summary is not None else challenge_summary(data,today,person_id)
        result["goals"]=[{k:g[k] for k in ("id","current","target","complete")} for g in summary["goals"]]
    return result
