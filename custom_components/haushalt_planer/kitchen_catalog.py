"""Local shopping destinations, product favourites and reusable meal weeks."""
import re
from uuid import uuid4
from datetime import date, timedelta
from . import store_pictures
from .household_sources import FACTS
from .shopping import CATEGORIES, SUPERMARKETS, clean_text, clean_item, change_shopping, set_repeat
from .meals import change_meals, week_start, meal_week

def lookup(rows,rid):
    row=next((x for x in rows if x["id"]==rid),None)
    if row is None: raise ValueError("Record not found")
    return row

def barcode(value):
    value=clean_text(value,14)
    if value and (not value.isascii() or not value.isdigit() or len(value) not in (8,12,13,14)):
        raise ValueError("Invalid GTIN")
    if value and (sum(int(n)*(3 if i%2==0 else 1) for i,n in enumerate(reversed(value[:-1])))+int(value[-1]))%10:
        raise ValueError("Invalid GTIN checksum")
    return value

PRICE_HISTORY_LIMIT = 40

def clean_price_history(value):
    """Bounded, validated catalog price observations, not purchase records."""
    if not isinstance(value,list) or len(value)>PRICE_HISTORY_LIMIT:
        raise ValueError("Invalid price history")
    rows=[]
    for row in value:
        if not isinstance(row,dict): raise ValueError("Invalid price history")
        day=row.get("date")
        try:
            if date.fromisoformat(day).isoformat()!=day: raise ValueError()
        except (ValueError,TypeError):
            raise ValueError("Invalid price history date")
        cents=row.get("price_cents")
        if type(cents) is not int or not 1<=cents<=100000000: raise ValueError("Invalid price history amount")
        rows.append({"date":day,"price_cents":cents,"quantity":clean_text(row.get("quantity",""),60),"list_name":clean_text(row.get("list_name",""),80)})
    return rows

def record_price(data,row,previous,today):
    history=clean_price_history(previous.get("price_history",[]))
    # A legacy catalog price has no observation date; never invent one.
    if row["price_cents"] and (not history or any(row.get(k)!=previous.get(k) for k in ("price_cents","quantity","list_id"))):
        list_name=next((x["name"] for x in data.get("shopping_lists",[]) if x["id"]==row.get("list_id")),"")
        observation={"date":today.isoformat(),"price_cents":row["price_cents"],"quantity":row["quantity"],"list_name":list_name}
        if not history or history[-1]!=observation: history.append(observation)
    if history: row["price_history"]=history[-PRICE_HISTORY_LIMIT:]

def clean_list(payload):
    name=clean_text(payload.get("name",""),80,True)
    order=payload.get("order",list(CATEGORIES))
    if not isinstance(order,list) or len(order)!=len(CATEGORIES) or any(not isinstance(x,str) for x in order) or set(order)!=set(CATEGORIES): raise ValueError("Invalid category order")
    return {"name":name,"order":order.copy()}

def week_copy_preview(data,start,today):
    """Previous week's meals into free future slots only; no writes."""
    source=start-timedelta(days=7)
    occupied={(x["date"],x["slot"]) for x in meal_week(data,start)}
    people={x["id"] for x in data.get("people",[])}
    recipes={x["id"] for x in data.get("recipes",[])}
    items=[]; skipped=0
    for row in meal_week(data,source):
        day=(date.fromisoformat(row["date"])+timedelta(days=7)).isoformat()
        key=(day,row["slot"])
        if day<today.isoformat() or key in occupied or len(items)>=100:
            skipped+=1; continue
        values={k:row[k] for k in ("slot","servings","recipe_id","base_servings","title","note")}
        values.update(date=day,cook_id=row.get("cook_id","") if row.get("cook_id") in people else "",diners=[x for x in row.get("diners",[]) if x in people])
        if values["recipe_id"] not in recipes: values.update(recipe_id="",base_servings=0)
        items.append(values); occupied.add(key)
    return {"items":items,"skipped":skipped,"revision":data["revision"],"week":start.isoformat(),"source_week":source.isoformat()}

def clean_store(payload):
    row=clean_list(payload)
    zone=clean_text(payload.get('zone',''),200)
    if zone and not re.fullmatch(r'zone\.[a-z0-9_]+',zone): raise ValueError('Invalid HA zone')
    person=clean_text(payload.get('person',''),100)
    list_id=clean_text(payload.get('list_id',''),100)
    enabled=payload.get('enabled',False)
    if type(enabled) is not bool or enabled and not (zone and person): raise ValueError('Zone and recipient required')
    return {**row,'zone':zone,'person':person,'list_id':list_id,'enabled':enabled}

def store_zone_jobs(data, inside, previous, sent, day, clock, quiet):
    """Observe entry transitions only. No location history is persisted."""
    people={p['id']:p for p in data.get('people',[])}
    jobs=[]; current={}
    for store in data.get('shopping_stores',[]):
        if not store.get('enabled'): continue
        person=people.get(store['person'],{}); entity=person.get('entity',''); cfg=person.get('reminder',{})
        key=(store['id'],store['zone'],entity)
        value=inside(store['zone'],entity)
        if value is None: continue
        current[key]=value
        if not value or previous.get(key) is not False or sent.get(store['id'])==day or not cfg.get('enabled') or cfg.get('home_only') or quiet(cfg,clock): continue
        if any(a['start']<=day<=a['end'] for a in person.get('absences',[])): continue
        count=sum(not x.get('done') and x.get('list_id','')==store['list_id'] for x in data.get('shopping',[]))
        if count and re.fullmatch(r'mobile_app_[a-z0-9_]{1,120}',cfg.get('service','')): jobs.append({'store_id':store['id'],'service':cfg['service'],'name':store['name'],'count':count,'person':person['id'],'zone':store['zone'],'entity':entity,'list_id':store['list_id'],'language':cfg.get('language','auto')})
    return current,jobs

def change_catalog(data,p,today):
    action=p.get("action")
    lists=data.setdefault("shopping_lists",[])
    products=data.setdefault("shopping_products",[])
    templates=data.setdefault("meal_templates",[])
    if action=='store_picture':
        store_pictures.set_picture(data,p); return
    if action in ('store_add','store_edit','store_delete'):
        stores=data.setdefault('shopping_stores',[])
        if action=='store_delete':
            if p.get('confirmation')!='DELETE': raise ValueError('Confirmation required')
            row=lookup(stores,p.get('id')); stores.remove(row)
            if row['name'].casefold() not in {x.casefold() for x in SUPERMARKETS}: store_pictures.set_picture(data,{'name':row['name'],'image':''})
            return
        row=clean_store(p)
        validate_list(data,row['list_id'])
        if row['enabled'] and not any(x['id']==row['person'] and x.get('entity','').startswith('person.') and x.get('reminder',{}).get('enabled') for x in data.get('people',[])): raise ValueError('Person requires HA entity and enabled notifications')
        if any(x['name'].casefold()==row['name'].casefold() and x['id']!=p.get('id') for x in stores): raise ValueError('Duplicate store')
        if action=='store_add':
            if len(stores)>=30: raise ValueError('Store limit')
            stores.append({'id':uuid4().hex,**row})
        else:
            store=lookup(stores,p.get('id'))
            if store['name']!=row['name']:
                store_pictures.renamed(data,store['name'],row['name'])
                for item in (*data.get('shopping',[]),*data.get('shopping_waiting',[]),*products):
                    if item.get('supermarket','').casefold()==store['name'].casefold():
                        item['supermarket']=row['name']
            store.update(row)
        return
    if action=="list_add":
        if len(lists)>=30: raise ValueError("List limit")
        row=clean_list(p)
        if any(x["name"].casefold()==row["name"].casefold() for x in lists): raise ValueError("Duplicate list")
        lists.append({"id":uuid4().hex,**row})
    elif action=="list_edit":
        row=lookup(lists,p.get("id")); values=clean_list(p)
        if any(x["id"]!=row["id"] and x["name"].casefold()==values["name"].casefold() for x in lists): raise ValueError("Duplicate list")
        row.update(values)
    elif action=="list_delete":
        if p.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        row=lookup(lists,p.get("id"))
        for group in ("shopping","shopping_waiting","shopping_products","pantry"):
            for item in data.get(group,[]):
                if item.get("list_id")==row["id"]: item["list_id"]=""
        lists.remove(row)
        for profile in data.get("shopping_stores",[]):
            if profile.get("list_id")==row["id"]: profile.update(list_id="",enabled=False)
    elif action in ("product_add","product_edit"):
        row=clean_item(p)
        validate_list(data,row.get("list_id",""))
        row["barcode"]=barcode(p.get("barcode",""))
        row["favorite"]=p.get("favorite",True)
        cents=p.get("price_cents",0)
        if type(cents) is not int or not 0<=cents<=100000000: raise ValueError("Invalid price")
        row["price_cents"]=cents
        source=p.get("source","")
        if not isinstance(source,str) or source and source not in FACTS.values(): raise ValueError("Invalid source")
        row["source"]=source
        if type(row["favorite"]) is not bool: raise ValueError("Invalid favourite")
        if row["barcode"] and any(x.get("barcode")==row["barcode"] and x["id"]!=p.get("id") for x in products): raise ValueError("Duplicate barcode")
        if action=="product_add":
            if len(products)>=500: raise ValueError("Product limit")
            record_price(data,row,{},today)
            products.append({"id":uuid4().hex,**row})
        else:
            previous=lookup(products,p.get("id"))
            record_price(data,row,previous,today)
            previous.update(row); set_repeat(previous,p)
    elif action=="product_delete":
        if p.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        products.remove(lookup(products,p.get("id")))
    elif action=="product_shop":
        product=lookup(products,p.get("id"))
        validate_list(data,product.get("list_id",""))
        change_shopping(data,{"action":"shopping_add_many","items":[product]})
    elif action=="template_save":
        if len(templates)>=30: raise ValueError("Template limit")
        start=week_start(p.get("week"),today)
        source=meal_week(data,start)
        positions={x["id"]:i for i,x in enumerate(source)}
        rows=[]
        for x in source:
            values={k:x[k] for k in ("slot","servings","recipe_id","base_servings","title","note")}
            values.update(cook_id=x.get("cook_id",""),offset=(date.fromisoformat(x["date"])-start).days,
                          diners=x.get("diners",[]),batch_extra=x.get("batch_extra",0))
            if x.get("leftover_source_id"):
                if x["leftover_source_id"] not in positions:
                    raise ValueError("A linked batch belongs to another week")
                values["batch_index"]=positions[x["leftover_source_id"]]
            rows.append(values)
        if not rows or len(rows)>100: raise ValueError("Template requires 1–100 meals")
        templates.append({"id":uuid4().hex,"name":clean_text(p.get("name",""),80,True),"rows":rows})
    elif action=="template_delete":
        if p.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        templates.remove(lookup(templates,p.get("id")))
    elif action=="template_copy_previous":
        if p.get("confirmation")!="COPY" or type(p.get("revision")) is not int or p["revision"]!=data["revision"]:
            raise ValueError("Confirm current preview")
        preview=week_copy_preview(data,week_start(p.get("week"),today),today)
        staged={**data,"meals":list(data.get("meals",[]))}
        for row in preview["items"]: change_meals(staged,{**row,"action":"meal_add"},today)
        data["meals"]=staged["meals"]
    elif action=="template_apply":
        template=lookup(templates,p.get("id")); start=week_start(p.get("week"),today)
        people={x["id"] for x in data.get("people",[])}
        recipes={x["id"] for x in data.get("recipes",[])}
        existing={(x["date"],x["slot"],x["recipe_id"],x["title"]):x for x in meal_week(data,start)}
        staged={**data,"meals":list(data.get("meals",[]))}
        created=[]
        for row in template["rows"]:
            values={**row,"date":(start+timedelta(days=row["offset"])).isoformat(),"action":"meal_add"}
            values["diners"]=[x for x in row.get("diners",[]) if x in people]
            if values["recipe_id"] not in recipes:
                values.update(recipe_id="",base_servings=0,batch_extra=0)
            elif "batch_index" in row:
                index=row["batch_index"]
                if not 0<=index<len(created): raise ValueError("Missing batch source")
                values["leftover_source_id"]=created[index]["id"]
            if values.get("cook_id") not in people: values["cook_id"]=""
            key=(values["date"],values["slot"],values["recipe_id"],values["title"])
            if key not in existing:
                change_meals(staged,values,today)
                existing[key]=staged["meals"][-1]
            created.append(existing[key])
        data["meals"]=staged["meals"]
    else: raise ValueError("Unknown catalog action")

def validate_list(data,rid):
    if rid and not any(x["id"]==rid for x in data.get("shopping_lists",[])): raise ValueError("Unknown shopping list")
