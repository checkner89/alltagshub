"""Optional room labels, independent from HA area registry."""
def clean_rooms(value):
    if not isinstance(value,list) or len(value)>100: raise ValueError('Maximal 100 Räume möglich.')
    result=[]; ids=set(); names=set()
    for r in value:
        if not isinstance(r,dict): raise ValueError('Ungültiger Raum.')
        rid=r.get('id'); name=r.get('name')
        if not isinstance(rid,str) or not rid.strip() or len(rid)>100 or not isinstance(name,str) or not name.strip() or len(name.strip())>100: raise ValueError('Ungültiger Raum.')
        rid=rid.strip(); name=name.strip()
        if rid in ids or name.casefold() in names: raise ValueError('Doppelter Raum.')
        ids.add(rid); names.add(name.casefold()); result.append({'id':rid,'name':name})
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
