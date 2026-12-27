"""Minutes that have really gone by, also in the two nights when the clock changes."""
from datetime import datetime,timedelta,timezone


def moment(slot,now):
    """The moment a planned time is due. A time the clock skips in spring is due as soon as the clock has jumped over it."""
    wall=datetime.fromisoformat(slot)
    if now.tzinfo is None: return wall
    found=wall.replace(tzinfo=now.tzinfo).astimezone(timezone.utc)
    if found.astimezone(now.tzinfo).replace(tzinfo=None)==wall: return found
    # The skipped hour: step forward from before the jump to the first minute the clock shows after it.
    step=wall.replace(tzinfo=now.tzinfo,fold=1).astimezone(timezone.utc)
    while step.astimezone(now.tzinfo).replace(tzinfo=None)<wall: step+=timedelta(minutes=1)
    return step


def _exact(now): return now if now.tzinfo is None else now.astimezone(timezone.utc)
def minutes_after(slot,now): return (_exact(now)-moment(slot,now)).total_seconds()/60
def mark(now): return _exact(now).isoformat(timespec='seconds')
def minutes_since(stamp,now):
    then=datetime.fromisoformat(stamp); now=_exact(now)
    if (then.tzinfo is None)!=(now.tzinfo is None): then,now=then.replace(tzinfo=None),now.replace(tzinfo=None)
    return (now-then).total_seconds()/60
