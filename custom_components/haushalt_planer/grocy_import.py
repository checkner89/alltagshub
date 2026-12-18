"""Explicitly confirmed Grocy stock import. No writes upstream or automatic consumption."""
import asyncio
import hashlib
import json
from uuid import uuid4
from .importers import clean_base_url,clean_token
from .pantry import clean_stock

UNITS={"g":"g","gram":"g","grams":"g","gramm":"g","kg":"kg","kilogram":"kg","kilogramm":"kg","ml":"ml","milliliter":"ml","l":"l","liter":"l","litre":"l","piece":"piece","pieces":"piece","stück":"piece","stk":"piece","pack":"pack","packung":"pack"}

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
    code=UNITS.get(str(unit.get("name","")).strip().casefold())
    if not code: raise ValueError("Unsupported stock unit")
    expiry=stock.get("best_before_date") or ""
    if expiry=="2999-12-31": expiry=""
    location=locations.get(str(stock.get("location_id")),{}).get("name","")
    value=clean_stock({"name":product["name"],"quantity":stock["amount"],"unit":code,"expiry":expiry,"location":location,"note":"","minimum":0})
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

async def fetch_stock(session,url,token):
    from aiohttp import ClientTimeout
    base=clean_base_url(url);token=clean_token(token)
    if not base.startswith("https://"): raise ValueError("Grocy requires HTTPS")
    namespace=hashlib.sha256(base.encode()).hexdigest()[:20]
    async def get(entity):
        async with session.get(base+"/api/objects/"+entity,headers={"GROCY-API-KEY":token,"Accept":"application/json"},timeout=ClientTimeout(total=20),allow_redirects=False) as response:
            if response.status!=200: raise ValueError("Grocy request failed")
            raw=bytearray()
            async for chunk in response.content.iter_chunked(16384):
                raw.extend(chunk)
                if len(raw)>4*1024*1024: raise ValueError("Grocy response too large")
            return await asyncio.to_thread(json.loads,raw)
    products=mapping(await get("products"));units=mapping(await get("quantity_units"));locations=mapping(await get("locations"));stock=await get("stock")
    if not isinstance(stock,list) or len(stock)>500: raise ValueError("Grocy stock exceeds import limit")
    incoming=[];failed=0
    for row in stock:
        try: incoming.append(map_stock(row,products,units,locations,namespace))
        except (ValueError,TypeError,KeyError): failed+=1
    return namespace,incoming,failed
