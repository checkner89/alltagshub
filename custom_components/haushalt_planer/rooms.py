"""Local room labels with optional read-only HA area links."""
def clean_rooms(value):
    if not isinstance(value,list) or len(value)>100: raise ValueError('Maximal 100 Räume möglich.')
    result=[]; ids=set(); names=set(); areas=set()
    for r in value:
        if not isinstance(r,dict): raise ValueError('Ungültiger Raum.')
        rid=r.get('id'); name=r.get('name')
        if not isinstance(rid,str) or not rid.strip() or len(rid)>100 or not isinstance(name,str) or not name.strip() or len(name.strip())>100: raise ValueError('Ungültiger Raum.')
        rid=rid.strip(); name=name.strip()
        if rid in ids or name.casefold() in names: raise ValueError('Doppelter Raum.')
        ids.add(rid); names.add(name.casefold())
        row={'id':rid,'name':name}
        area=r.get('ha_area_id','')
        if not isinstance(area,str) or len(area)>255: raise ValueError('Ungültiger HA-Bereich.')
        if area:
            if area in areas: raise ValueError('HA-Bereich bereits verknüpft.')
            areas.add(area); row['ha_area_id']=area
            for key in ('ha_floor_id','ha_floor_name'):
                v=r.get(key,'')
                if not isinstance(v,str) or len(v)>255: raise ValueError('Ungültige HA-Etage.')
                if v: row[key]=v
        result.append(row)
    return result

def assign_rooms(tasks,rooms):
    names={r['id']:r['name'] for r in rooms}
    if not isinstance(tasks,list): raise ValueError('Ungültige Aufgaben.')
    result=[]
    for t in tasks:
        if not isinstance(t,dict): raise ValueError('Ungültige Aufgabe.')
        room=t.get('room_id','')
        if not isinstance(room,str) or (room and room not in names): raise ValueError('Aufgabenraum nicht gefunden.')
        result.append({**t,'room_id':room,'room_name':names.get(room,'')})
    return result

def resolve_room_links(rooms,previous,areas):
    """Refresh floor metadata from HA; retain unresolved pre-existing links."""
    old={r['id']:r for r in previous}
    result=[]
    for room in rooms:
        row=dict(room); aid=row.get('ha_area_id')
        if aid:
            area=areas.get(aid)
            if area is None:
                saved=old.get(row['id'],{})
                if saved.get('ha_area_id')!=aid: raise ValueError('HA-Bereich nicht gefunden.')
                for key in ('ha_floor_id','ha_floor_name'):
                    row.pop(key,None)
                    if saved.get(key): row[key]=saved[key]
            else:
                for key in ('ha_floor_id','ha_floor_name'):
                    row.pop(key,None)
                    if area.get(key): row[key]=area[key]
        result.append(row)
    return result

def grouped_entity_ids(entries,devices,allowed,area_ids):
    """Explicit entity areas override device areas; disabled/unreadable omitted."""
    result={aid:[] for aid in area_ids}
    for e in entries:
        if e.disabled_by is not None or not allowed(e.entity_id): continue
        aid=e.area_id or devices.get(e.device_id)
        if aid in result: result[aid].append(e.entity_id)
    return {aid:sorted(ids) for aid,ids in result.items()}
