"""Read-only Tandoor recipe mapping and bounded fetch; never writes upstream."""
import asyncio
import hashlib
import json
from decimal import Decimal, InvalidOperation
from .importers import clean_base_url,clean_token
from .recipes import clean_recipe,FIELDS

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
        instruction=string(step.get("instruction"),4000)
        if instruction: instructions.append(instruction)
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
    servings=raw.get("servings")
    value={"title":string(raw.get("name"),FIELDS["title"]),"text":string(raw.get("description"),FIELDS["text"]),"yield":str(servings) if type(servings) is int and 1<=servings<=1000 else string(raw.get("servings_text"),FIELDS["yield"]),"ingredients":"\n".join(ingredients)[:FIELDS["ingredients"]],"instructions":"\n\n".join(instructions)[:FIELDS["instructions"]],"tags":[x for x in map(named,tags[:30]) if x],"images":[]}
    return "tandoor:"+namespace+":"+str(raw["id"]),clean_recipe(value)

async def fetch_recipes(session,url,token):
    from aiohttp import ClientTimeout
    base=clean_base_url(url); token=clean_token(token)
    if not base.startswith("https://"): raise ValueError("Tandoor requires HTTPS")
    namespace=hashlib.sha256(base.encode()).hexdigest()[:20]
    headers={"Authorization":"Bearer "+token,"Accept":"application/json"}
    async def get(path):
        async with session.get(base+path,headers=headers,timeout=ClientTimeout(total=15),allow_redirects=False) as response:
            if response.status!=200: raise ValueError("Tandoor request failed")
            raw=bytearray()
            async for chunk in response.content.iter_chunked(16384):
                raw.extend(chunk)
                if len(raw)>4*1024*1024: raise ValueError("Tandoor response too large")
            return await asyncio.to_thread(json.loads,raw)
    ids=[];seen=set()
    for page in range(1,11):
        value=await get("/api/recipe/?page="+str(page)+"&page_size=50")
        rows=value.get("results") if isinstance(value,dict) else value
        if not isinstance(rows,list): raise ValueError("Invalid Tandoor list")
        new=[x["id"] for x in rows if isinstance(x,dict) and type(x.get("id")) is int and x["id"]>0 and x["id"] not in seen]
        if not new: break
        ids.extend(new);seen.update(new)
        if isinstance(value,list) or not value.get("next") or len(ids)>=500: break
    incoming=[];failed=0
    for rid in ids[:500]:
        try:
            raw=await get("/api/recipe/"+str(rid)+"/")
            if not isinstance(raw,dict) or raw.get("id")!=rid: raise ValueError("Recipe identity mismatch")
            incoming.append(map_recipe(raw,namespace))
        except (ValueError,TypeError): failed+=1
    return incoming,failed
