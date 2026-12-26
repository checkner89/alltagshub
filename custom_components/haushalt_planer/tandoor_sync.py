"""Read-only Tandoor recipe mapping and bounded fetch; never writes upstream."""
import asyncio
import hashlib
import re
from decimal import Decimal, InvalidOperation
from urllib.parse import urlsplit
from .home_server import ServerError,clean_address,clean_key,request
from .recipes import clean_recipe,FIELDS

LIMIT=500

def string(v,limit):
    return v.strip()[:limit] if isinstance(v,str) else ""

def named(v):
    return string(v.get("name"),100) if isinstance(v,dict) else ""

def map_recipe(raw,namespace):
    if not isinstance(raw,dict) or type(raw.get("id")) is not int or raw["id"]<=0: raise ValueError("Invalid Tandoor recipe ID")
    if raw.get("private") is True or raw.get("is_private") is True: raise ValueError("Private recipes are not imported")
    steps=raw.get("steps")
    if not isinstance(steps,list) or len(steps)>200: raise ValueError("Recipe details required")
    ingredients=[]; instructions=[]
    for step in steps:
        if not isinstance(step,dict): raise ValueError("Invalid recipe step")
        instruction=string(step.get("instruction"),4000); heading=string(step.get("name"),200)
        if instruction: instructions.append((heading+"\n" if heading else "")+instruction)
        rows=step.get("ingredients",[])
        if not isinstance(rows,list) or len(rows)>200: raise ValueError("Invalid ingredients")
        for row in rows:
            if not isinstance(row,dict): raise ValueError("Invalid ingredient")
            qty=""
            if row.get("no_amount") is not True and row.get("amount") not in (None,""):
                try:
                    n=Decimal(str(row["amount"]))
                    if n.is_finite() and 0<n<=1000000: qty=format(n.normalize(),"f")
                except InvalidOperation: pass
            food=named(row.get("food")); unit=named(row.get("unit")); note=string(row.get("note"),200)
            line=" ".join(x for x in (qty,unit,food,note) if x)
            if line: ingredients.append(line)
    tags=raw.get("keywords",[])
    if not isinstance(tags,list): tags=[]
    servings=raw.get("servings"); link=string(raw.get("source_url"),FIELDS["link"])
    minutes=lambda v:str(v)+" min" if type(v) is int and 0<v<=100000 else ""
    value={"title":string(raw.get("name"),FIELDS["title"]),"text":string(raw.get("description"),FIELDS["text"]),"yield":str(servings) if type(servings) is int and 1<=servings<=1000 else string(raw.get("servings_text"),FIELDS["yield"]),"ingredients":"\n".join(ingredients)[:FIELDS["ingredients"]],"instructions":"\n\n".join(instructions)[:FIELDS["instructions"]],"tags":[x for x in map(named,tags[:30]) if x],"images":[],
        "prepTime":minutes(raw.get("working_time")),"cookTime":minutes(raw.get("waiting_time")),"link":link if link.startswith(("http://","https://")) else ""}
    return "tandoor:"+namespace+":"+str(raw["id"]),clean_recipe(value)

def namespace_of(address): return hashlib.sha256(address.encode()).hexdigest()[:20]

def photo_path(raw,address):
    """The picture is read from the connected server only, whatever address Tandoor itself believes to have."""
    value=raw.get("image")
    if not isinstance(value,str) or len(value)>600: return ""
    path=urlsplit(value).path; below=urlsplit(address).path.rstrip("/")
    if below and path.startswith(below+"/"): path=path[len(below):]
    return path if re.fullmatch(r"/media/[^\\\s?#]+",path) and ".." not in path else ""

async def fetch_recipes(session,url,token,known=None):
    """All recipes. Those whose time stamp has not changed since the last run come without content."""
    address=clean_address(url); headers={"Authorization":"Bearer "+clean_key(token)}
    namespace=namespace_of(address); known=known or {}
    async def get(path): return await request(session,"GET",address+path,headers)
    listed={}
    for page in range(1,21):
        value=await get("/api/recipe/?page="+str(page)+"&page_size=50")
        rows=value.get("results") if isinstance(value,dict) else value
        if not isinstance(rows,list): raise ServerError("wrong")
        before=len(listed)
        for x in rows:
            if isinstance(x,dict) and type(x.get("id")) is int and x["id"]>0 and x.get("private") is not True: listed.setdefault(x["id"],x)
        if len(listed)==before or isinstance(value,list) or not value.get("next") or len(listed)>=LIMIT: break
    ids=list(listed)[:LIMIT]; gate=asyncio.Semaphore(4); stamps={}; photos={}
    async def one(rid):
        source="tandoor:"+namespace+":"+str(rid); stamp=string(listed[rid].get("updated_at"),60)
        path=photo_path(listed[rid],address)
        if path: photos[source]=path
        if stamp: stamps[source]=stamp
        if stamp and known.get(source)==stamp: return source,None
        async with gate:
            try:
                raw=await get("/api/recipe/"+str(rid)+"/")
                if not isinstance(raw,dict) or raw.get("id")!=rid: raise ValueError("Recipe identity mismatch")
                return map_recipe(raw,namespace)
            except ServerError as err:
                if err.code!="wrong": raise
            except (ValueError,TypeError): pass
            stamps.pop(source,None); return None
    results=await asyncio.gather(*(one(rid) for rid in ids))
    incoming=[x for x in results if x]
    return {"incoming":incoming,"failed":len(results)-len(incoming),"stamps":stamps,"photos":photos}

def adopt(data,baseline,incoming):
    """The same Tandoor under a new address keeps its recipes instead of bringing every one a second time."""
    known={r.get("mela_id") for r in data.get("recipes",[])}; result=dict(baseline)
    for source,value in incoming:
        if value is None or source in known or source in result: continue
        rid=source.rsplit(":",1)[1]
        row=next((r for r in data.get("recipes",[]) if re.fullmatch(r"tandoor:[0-9a-z]+:"+rid,str(r.get("mela_id"))) and r.get("title")==value["title"]),None)
        if row is None: continue
        old=row["mela_id"]; row["mela_id"]=source
        if old in result: result[source]=result.pop(old)
    return result

async def fetch_photo(session,address,token,path,limit):
    from aiohttp import ClientError,ClientTimeout
    try:
        async with session.get(address+path,headers={"Authorization":"Bearer "+token,"Accept":"image/webp,image/jpeg,image/png"},timeout=ClientTimeout(total=15),allow_redirects=False) as response:
            if response.status!=200 or response.content_type not in ("image/webp","image/jpeg","image/png"): return b""
            raw=bytearray()
            async for chunk in response.content.iter_chunked(16384):
                raw.extend(chunk)
                if len(raw)>limit: return b""
            return bytes(raw)
    except (ClientError,asyncio.TimeoutError,OSError): return b""
