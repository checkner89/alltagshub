"""Local shopping destinations, product favourites and reusable meal weeks."""
from uuid import uuid4
from datetime import date, timedelta
from .shopping import CATEGORIES, clean_text, clean_item, change_shopping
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

def change_catalog(data,p,today):
    action=p.get("action")
    lists=data.setdefault("shopping_lists",[])
    products=data.setdefault("shopping_products",[])
    templates=data.setdefault("meal_templates",[])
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
        for group in ("shopping","shopping_products","pantry"):
            for item in data.get(group,[]):
                if item.get("list_id")==row["id"]: item["list_id"]=""
        lists.remove(row)
    elif action in ("product_add","product_edit"):
        row=clean_item(p)
        validate_list(data,row.get("list_id",""))
        row["barcode"]=barcode(p.get("barcode",""))
        row["favorite"]=p.get("favorite",True)
        cents=p.get("price_cents",0)
        if type(cents) is not int or not 0<=cents<=100000000: raise ValueError("Invalid price")
        row["price_cents"]=cents
        source=p.get("source","")
        if source not in ("","Open Food Facts"): raise ValueError("Invalid source")
        row["source"]=source
        if type(row["favorite"]) is not bool: raise ValueError("Invalid favourite")
        if row["barcode"] and any(x.get("barcode")==row["barcode"] and x["id"]!=p.get("id") for x in products): raise ValueError("Duplicate barcode")
        if action=="product_add":
            if len(products)>=500: raise ValueError("Product limit")
            products.append({"id":uuid4().hex,**row})
        else: lookup(products,p.get("id")).update(row)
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
        rows=[{**{k:x[k] for k in ("slot","servings","recipe_id","base_servings","title","note")},"cook_id":x.get("cook_id",""),"offset":(date.fromisoformat(x["date"])-start).days} for x in data.get("meals",[]) if start.isoformat()<=x["date"]<(start+timedelta(days=7)).isoformat()]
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
        existing={(x["date"],x["slot"],x["recipe_id"],x["title"]) for x in data.get("meals",[])}
        for row in template["rows"]:
            values={**row,"date":(start+timedelta(days=row["offset"])).isoformat(),"action":"meal_add"}
            if values["recipe_id"] not in recipes: values.update(recipe_id="",base_servings=0)
            if values.get("cook_id") not in people: values["cook_id"]=""
            key=(values["date"],values["slot"],values["recipe_id"],values["title"])
            if key not in existing: change_meals(data,values,today); existing.add(key)
    else: raise ValueError("Unknown catalog action")

def validate_list(data,rid):
    if rid and not any(x["id"]==rid for x in data.get("shopping_lists",[])): raise ValueError("Unknown shopping list")
