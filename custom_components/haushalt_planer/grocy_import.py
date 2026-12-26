"""Grocy stock: a one-time import, or a lasting connection that also books changes back when that is switched on."""
import hashlib
from decimal import Decimal
from uuid import uuid4
from .home_server import Refused,ServerError,clean_address,clean_key,request
from .pantry import ARCHIVE_UNITS,amount,auto_restock_group,clean_stock,ingredient_key,stock_group,trim_history

UNITS={"g":"g","gram":"g","grams":"g","gramm":"g","kg":"kg","kilo":"kg","kilogram":"kg","kilograms":"kg","kilogramm":"kg","ml":"ml","milliliter":"ml","millilitre":"ml","l":"l","liter":"l","litre":"l","liters":"l","litres":"l",
    "piece":"piece","pieces":"piece","stück":"piece","stk":"piece","stk.":"piece","pack":"pack","packs":"pack","packung":"pack","packungen":"pack","pck":"pack","pck.":"pack","päckchen":"pack","package":"pack"}
NO_DATE="2999-12-31"
STOCK_LIMIT=500

def ident(value):
    if type(value) is int and value>0: return str(value)
    if isinstance(value,str) and value.isascii() and value.isdigit() and 0<int(value)<=10**12: return str(int(value))
    raise ValueError("Invalid Grocy ID")

def mapping(rows):
    if not isinstance(rows,list) or len(rows)>5000: raise ValueError("Invalid Grocy catalog")
    return {ident(x["id"]):x for x in rows if isinstance(x,dict) and "id" in x}

def map_stock(stock,products,units,locations,namespace):
    product=products[ident(stock["product_id"])]
    unit=units[ident(product["qu_id_stock"])]
    label=str(unit.get("name","")).strip()[:60]; code=UNITS.get(label.casefold())
    expiry=stock.get("best_before_date") or ""
    if expiry==NO_DATE: expiry=""
    place=locations.get(str(stock.get("location_id")),{}); location=str(place.get("name") or "")[:100]
    # A can or a bottle is counted like a piece. The word itself stays in the note.
    value=clean_stock({"name":str(product["name"])[:120],"quantity":stock["amount"],"unit":code or "piece","expiry":expiry,"location":location,"note":"" if code else label,"minimum":0,
        **({"storage":"freezer","frozen_on":""} if place.get("is_freezer") in (1,"1",True) else {})})
    if value["quantity"]<=0: raise ValueError("Empty stock")
    return "grocy:"+namespace+":"+ident(stock["id"]),value

def sync_stock(data,incoming,namespace):
    rows=data.setdefault("pantry",[])
    ledger=data.setdefault("grocy_imports",{})
    report={"added":0,"updated":0,"unchanged":0,"missing":0,"conflicts":[]}
    seen=set()
    for source,value in incoming:
        if source in seen: continue
        seen.add(source)
        known=ledger.get(source)
        if known:
            local=next((x for x in rows if x["id"]==known["id"]),None)
            if local is None: reason="local_deleted"
            elif all(local.get(k)==v for k,v in value.items()): report["unchanged"]+=1;continue
            else: reason="stock_changed_review_manually"
            report["conflicts"].append({"title":value["name"],"reason":reason});continue
        if len(rows)>=500 or len(ledger)>=5000:
            report["conflicts"].append({"title":value["name"],"reason":"capacity"});continue
        # An existing manually entered stock lot must not silently double count.
        if any(x.get("ingredient_key")==value["ingredient_key"] and x.get("unit")==value["unit"] and x.get("expiry","")==value["expiry"] and x.get("location","")==value["location"] for x in rows if not any(k in seen and v["id"]==x["id"] for k,v in ledger.items())):
            report["conflicts"].append({"title":value["name"],"reason":"possible_duplicate"});continue
        rid=uuid4().hex;rows.append({"id":rid,**value});ledger[source]={"id":rid};report["added"]+=1
    report["missing"]=sum(k.startswith("grocy:"+namespace+":") and k not in seen for k in ledger)
    return report

def namespace_of(address): return hashlib.sha256(address.encode()).hexdigest()[:20]

async def read_stock(session,url,token):
    """Every stock entry with what is needed to change it again. Unreadable entries only count."""
    address=clean_address(url); headers={"GROCY-API-KEY":clean_key(token)}; namespace=namespace_of(address)
    async def get(entity): return await request(session,"GET",address+"/api/objects/"+entity,headers)
    try:
        products=mapping(await get("products"));units=mapping(await get("quantity_units"));locations=mapping(await get("locations"));stock=await get("stock")
    except ServerError: raise
    except (ValueError,TypeError): raise ServerError("wrong") from None
    if not isinstance(stock,list): raise ServerError("wrong")
    if len(stock)>STOCK_LIMIT: raise ServerError("too_many")
    lots=[];failed=0;seen=set()
    for row in stock:
        try:
            pid=ident(row["product_id"]); seen.add("grocy:"+namespace+":"+ident(row["id"]))
            if amount(row["amount"])<=0: continue
            source,value=map_stock(row,products,units,locations,namespace)
            product=products[pid]; minimum=product.get("min_stock_amount") or 0
            lots.append({"source":source,"value":value,"product":pid,"minimum":amount(minimum),"tare":product.get("enable_tare_weight_handling") in (1,"1",True),"raw":row})
        except (ValueError,TypeError,KeyError): failed+=1
    names={}
    for pid,x in products.items():
        if x.get("active") in (0,"0",False): continue
        unit=units.get(str(x.get("qu_id_stock")),{})
        names.setdefault((ingredient_key(str(x.get("name",""))),UNITS.get(str(unit.get("name","")).strip().casefold(),"piece")),pid)
    return {"namespace":namespace,"lots":lots,"seen":seen,"products":names,"failed":failed}

async def fetch_stock(session,url,token):
    stock=await read_stock(session,url,token)
    return stock["namespace"],[(x["source"],x["value"]) for x in stock["lots"]],stock["failed"]

# The lasting connection. The ledger remembers for every stock entry what both sides knew at the last sync. Only the
# difference to that is booked back, so a change on either side counts once.

def number(value): return Decimal(str(value))
def rounded(value): return amount(str(max(Decimal(0),value)))

def booked(data,row,before,today,kind):
    data.setdefault("pantry_history",[]).append({"id":uuid4().hex,"stock_id":row["id"],"date":today.isoformat(),"kind":kind,"before":before,"after":row["quantity"],"unit":row["unit"],"name":row["name"],"location":row.get("location",""),"source":"grocy"})
    trim_history(data)

def set_quantity(data,row,value,today):
    before=row["quantity"]
    if before==value: return False
    row["quantity"]=value; booked(data,row,before,today,"consume" if value<before else "edit"); return True

def keep_row(row): return row.get("minimum",0)>0 or row.get("target",0)>0 or row.get("auto_restock") is True

def merge_stock(data,stock,today,write=False,restock=False,added=()):
    """Bring the pantry to the state of Grocy. With write, what changed here since the last sync stays on top."""
    rows=data.setdefault("pantry",[]);ledger=data.setdefault("grocy_imports",{});prefix="grocy:"+stock["namespace"]+":"
    report={"added":0,"updated":0,"linked":0,"unchanged":0,"removed":0,"kept_out":0,"conflicts":[]}
    by_id={x["id"]:x for x in rows}; touched=[]
    known=[k for k in ledger if k.startswith(prefix)]
    if not stock["seen"] and sum(1 for k in known if not ledger[k].get("gone") and by_id.get(ledger[k]["id"],{}).get("quantity",0)>0)>3: raise ServerError("empty")
    def own(entry,row): return number(row["quantity"])-number(entry["amount"]) if write and "amount" in entry else Decimal(0)
    # New entries we have just booked ourselves. Grocy may put them together with an equal one it already has.
    for rid,stock_id in added:
        row=by_id.get(rid);lot=next((x for x in stock["lots"] if stock_id and x["raw"].get("stock_id")==stock_id),None);old=next((k for k in known if ledger[k]["id"]==rid),None)
        if row is None or lot is not None and lot["source"] not in ledger and old: continue
        if lot is not None and lot["source"] not in ledger: ledger[lot["source"]]={"id":rid,"amount":row["quantity"],"expiry":lot["value"]["expiry"],"product":lot["product"]};continue
        if old and keep_row(row): row["quantity"]=0.0;ledger[old]["amount"]=0.0;continue
        rows.remove(row);del by_id[rid]
        if old: del ledger[old];known.remove(old)
    # Used up in Grocy: the entry disappears there. Here the row stays only when somebody watches its minimum.
    free={}
    for source in known:
        if source in stock["seen"]: continue
        entry=ledger[source]; row=by_id.get(entry["id"])
        if row is None: del ledger[source]; continue
        if not entry.get("gone"):
            entry_own=own(entry,row); left=rounded(entry_own)
            if set_quantity(data,row,left,today): touched.append(row)
            entry.update(gone=True,amount=0.0)
        free.setdefault((entry.get("product",""),row["unit"]),[]).append((source,row))
    linked={v["id"] for k,v in ledger.items() if k.startswith("grocy:")}
    for lot in stock["lots"]:
        source=lot["source"];value=lot["value"];entry=ledger.get(source);fresh=False
        if entry:
            row=by_id.get(entry["id"])
            # Deleted here on purpose: it does not come back, and Grocy keeps it.
            if row is None: report["kept_out"]+=1;continue
        else:
            again=free.get((lot["product"],value["unit"]))
            if again:
                old,row=again.pop(0); entry=ledger.pop(old); entry.pop("gone",None)
            else:
                row=next((x for x in rows if x["id"] not in linked and x.get("ingredient_key")==value["ingredient_key"] and x["unit"]==value["unit"] and x.get("expiry","") in ("",value["expiry"])),None)
                entry={}
                if row is not None:
                    report["linked"]+=1
                    if not keep_row(row) and not any(stock_group(x)==stock_group(row) and keep_row(x) for x in rows): row["minimum"]=lot["minimum"]
                elif len(rows)>=500: report["conflicts"].append({"title":value["name"],"reason":"capacity"});continue
                else:
                    watched=any(stock_group(x)==(value["ingredient_key"],ARCHIVE_UNITS[value["unit"]][0]) and keep_row(x) for x in rows)
                    row={"id":uuid4().hex,**value,"minimum":0.0 if watched else lot["minimum"],"quantity":0.0}
                    rows.append(row);by_id[row["id"]]=row;fresh=True;report["added"]+=1
            entry={**entry,"id":row["id"]}; ledger[source]=entry; linked.add(row["id"])
        if row["unit"]!=value["unit"]: report["conflicts"].append({"title":row["name"],"reason":"unit"});continue
        remote=value["quantity"]; changed=False
        if fresh: row["quantity"]=remote; booked(data,row,0,today,"add"); touched.append(row)
        else:
            if "amount" not in entry: wanted=remote
            elif write: wanted=rounded(number(remote)+own(entry,row))
            else: wanted=remote if remote!=entry["amount"] else row["quantity"]
            if set_quantity(data,row,wanted,today): changed=True;touched.append(row)
            for key in ("name","expiry","location"):
                if entry.get(key)!=value[key] and row.get(key,"")!=value[key]:
                    row[key]=value[key]; changed=True
                    if key=="name": row["ingredient_key"]=value["ingredient_key"]
            report["updated" if changed else "unchanged"]+=1
        entry.update(amount=remote,name=value["name"],expiry=value["expiry"],location=value["location"],product=lot["product"])
    for group in free.values():
        for source,row in group:
            if row["quantity"]>0 or keep_row(row): continue
            rows.remove(row);del ledger[source];report["removed"]+=1
    if restock:
        for row in touched:
            if row in rows: auto_restock_group(data,row,today)
    return report

def plan_writes(data,stock):
    """What has to be booked in Grocy. The ledger counts it as done before it is sent: rather once too few than twice."""
    rows=data.get("pantry",[]);ledger=data.get("grocy_imports",{})
    if "grocy_local" not in data: return [],[]
    by_id={x["id"]:x for x in rows};ops=[];blocked=[];prefix="grocy:"+stock["namespace"]+":"
    lots={x["source"]:x for x in stock["lots"]};linked={v["id"] for k,v in ledger.items() if k.startswith("grocy:")}
    last={}
    for x in data.get("pantry_history",[]): last[x.get("stock_id")]=x.get("kind")
    def undo(source,entry): return {"source":source,"before":{k:entry[k] for k in ("amount","expiry") if k in entry}}
    for source,entry in ledger.items():
        if not source.startswith(prefix) or "amount" not in entry: continue
        row=by_id.get(entry["id"])
        if row is None: continue
        delta=number(row["quantity"])-number(entry["amount"]); expiry=row.get("expiry","")
        if source not in stock["seen"]:
            # Bought again here, and Grocy has none left: a new entry for the same product.
            if delta>0 and entry.get("product"):
                ops.append({"kind":"add","title":row["name"],"product":entry["product"],"amount":rounded(delta),"expiry":expiry,"row":row["id"],"undo":undo(source,entry)}); entry["amount"]=row["quantity"]
            continue
        lot=lots.get(source)
        if lot is None or lot["value"]["unit"]!=row["unit"]: continue
        moved=expiry!=entry.get("expiry","") and lot["value"]["expiry"]==entry.get("expiry","")
        if not delta and not moved: continue
        if lot["tare"]: blocked.append({"title":row["name"],"reason":"tare"}); continue
        remote=number(lot["value"]["quantity"]); left=max(Decimal(0),remote+delta); back=undo(source,entry)
        if delta<0 and (not moved or left==0):
            ops.append({"kind":"consume","title":row["name"],"product":lot["product"],"entry":lot["raw"].get("stock_id"),"amount":rounded(min(-delta,remote)),"spoiled":last.get(row["id"])=="discard","undo":back})
        else: ops.append({"kind":"edit","title":row["name"],"id":ident(lot["raw"]["id"]),"raw":lot["raw"],"amount":rounded(left),"expiry":expiry,"undo":back})
        entry.update(amount=row["quantity"],expiry=expiry)
    local=set(data["grocy_local"]);waiting={(x["value"]["ingredient_key"],x["value"]["unit"]):x["value"]["expiry"] for x in stock["lots"] if x["source"] not in ledger}
    for row in rows:
        if row["id"] in linked or row["id"] in local or row["quantity"]<=0: continue
        # Bought and booked in Grocy as well: both are the same entry and are linked, not booked twice.
        if waiting.get((row.get("ingredient_key",""),row["unit"])) in (row.get("expiry",""),) or not row.get("expiry") and (row.get("ingredient_key",""),row["unit"]) in waiting: continue
        product=stock["products"].get((row.get("ingredient_key",""),row["unit"]))
        if product: ops.append({"kind":"add","title":row["name"],"product":product,"amount":row["quantity"],"expiry":row.get("expiry",""),"row":row["id"],"undo":None})
    return ops,blocked

def take_back(data,ops):
    """Not booked after all: the difference stays open for the next sync."""
    ledger=data.get("grocy_imports",{})
    for op in ops:
        if op["undo"] and op["undo"]["source"] in ledger: ledger[op["undo"]["source"]].update(op["undo"]["before"])

async def write_stock(session,url,token,ops):
    """Send the changes one after the other. Returns the new entries and what Grocy did not take; nothing is ever sent twice."""
    address=clean_address(url)+"/api/stock"; headers={"GROCY-API-KEY":clean_key(token)}; open_ops=[]; sent=0; added=[]
    for index,op in enumerate(ops):
        if op["kind"]=="consume": call=("POST","/products/"+op["product"]+"/consume",{"amount":op["amount"],"spoiled":op["spoiled"],"transaction_type":"consume",**({"stock_entry_id":op["entry"]} if op["entry"] else {})})
        elif op["kind"]=="add": call=("POST","/products/"+op["product"]+"/add",{"amount":op["amount"],"best_before_date":op["expiry"] or NO_DATE,"transaction_type":"purchase"})
        else:
            raw=op["raw"]
            call=("PUT","/entry/"+op["id"],{**{k:raw.get(k) for k in ("location_id","shopping_location_id","price","purchased_date","note")},"open":raw.get("open") in (1,"1",True),"amount":op["amount"],"best_before_date":op["expiry"] or NO_DATE})
        try: answer=await request(session,call[0],address+call[1],headers,call[2]); sent+=1
        except Refused: open_ops.append(op)
        except ServerError: open_ops.extend(ops[index+1:]); break
        else:
            if op["kind"]=="add": added.append((op["row"],next((x.get("stock_id") for x in answer if isinstance(x,dict)),None) if isinstance(answer,list) else None))
    return sent,open_ops,added

def start_connection(data,today):
    """From now on new pantry rows go to Grocy, those that were there before stay local."""
    linked={v["id"] for k,v in data.get("grocy_imports",{}).items() if k.startswith("grocy:")}
    data["grocy_local"]=[x["id"] for x in data.get("pantry",[]) if x["id"] not in linked]

def forget_amounts(data,before=()):
    """After a disconnect or a restored backup Grocy leads again, nothing old is booked.

    `before` are the items that existed until the restore. What only the backup lacks may come from Grocy again;
    what somebody deleted on purpose stays away."""
    if "grocy_imports" not in data: return
    lost=set(before)-{x["id"] for x in data.get("pantry",[])}
    data["grocy_imports"]={k:{f:v for f,v in entry.items() if f in ("id","product","gone")} for k,entry in data.get("grocy_imports",{}).items() if entry.get("id") not in lost}
    data.pop("grocy_local",None)
