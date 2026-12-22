"""Kitchen 0.80.1: conservative structured quantities and atomic planning."""
import unittest
from datetime import date
from copy import deepcopy
from test_planner import planner
from household_test.recipes import clean_recipe
from household_test.recipe_library import recipe_page, save_recipe, recipe_minutes
from household_test.ingredients import ingredient_report
from household_test.meals import apply_week_suggestion
from household_test.weekly_suggestions import suggest_week
from household_test.access_policy import can_change

WEEK=date(2026,12,14)

def ingredient(name,quantity='1',unit='kg',**kw):
    return {'name':name,'quantity':quantity,'unit':unit,**kw}

def recipe(rid='r',**kw):
    raw={'title':'Rice','yield':'2','instructions':'Wash\nCook','ingredient_rows':[ingredient('Rice','0.2','kg',steps=[2])],**kw}
    return {'id':rid,'mela_id':rid,**clean_recipe(raw)}

def meal(day='2026-12-14',rid='r',servings=4,slot='dinner'):
    return {'date':day,'slot':slot,'recipe_id':rid,'title':'Rice','servings':servings,'base_servings':0,'note':''}

class KitchenStudioTests(unittest.TestCase):
    def test_explicit_decimals_and_step_links(self):
        r=recipe(ingredient_rows=[ingredient('Rice','0,25','kg',steps=[2,2],group='Base'),ingredient('Salt','1','g',pantry_staple=True)])
        self.assertEqual(r['ingredient_rows'][0]['quantity'],'0.25')
        self.assertEqual(r['ingredient_rows'][0]['steps'],[2])
        self.assertIn('0.25 kg Rice',r['ingredients'])
        self.assertIn('Grundvorrat',r['ingredients'])
        self.assertEqual(recipe(nutrition_values={'fat_g':'0'})['nutrition_values'],{'fat_g':'0'})
        for row in [ingredient('Rice','1,000,2'),ingredient('Rice','0'),ingredient('Rice','1',steps=[3]),ingredient('Rice','1',optional='yes')]:
            with self.assertRaises(ValueError): recipe(ingredient_rows=[row])

    def test_old_text_preserved_and_stale_rows_cleared(self):
        old=clean_recipe({'title':'Old','ingredients':'1.000 g Rice\nsalt to taste'})
        self.assertNotIn('ingredient_rows',old)
        self.assertEqual(old['ingredients'],'1.000 g Rice\nsalt to taste')
        data={'recipes':[recipe()]}
        save_recipe(data,{'action':'recipe_edit','id':'r','title':'Rice','ingredients':'300 g Rice','instructions':'Cook','yield':'2'},None)
        self.assertEqual(data['recipes'][0]['ingredient_rows'],[])
        self.assertEqual(data['recipes'][0]['ingredients'],'300 g Rice')

    def test_stock_matching_and_provenance(self):
        r=recipe(ingredient_rows=[ingredient('Rice','0.2','kg'),ingredient('Salt','1','g',pantry_staple=True),ingredient('Herbs','5','g',optional=True),ingredient('Oil','1','EL')])
        data={'recipes':[r],'meals':[{'id':'m',**meal()}],'pantry':[{'name':'Rice','unit':'g','quantity':100,'category':'other'}]}
        report=ingredient_report(data,WEEK)
        self.assertEqual(len(report['items']),1)
        item=report['items'][0]
        self.assertEqual((item['needed'],item['missing']),(400,300))
        self.assertEqual(item['sources'],[{'recipe':'Rice','date':'2026-12-14','meal_id':'m'}])
        self.assertEqual(report['unresolved_count'],1)

    def test_explicit_imperial_units_and_ambiguous_volume(self):
        from household_test.ingredients import recipe_ingredients, parse_line
        from decimal import Decimal
        r=recipe(ingredient_rows=[ingredient('Flour','1','lb'),ingredient('Milk','2','US fl oz'),ingredient('Water','2','UK fl oz'),ingredient('Oil','1','cup')])
        rows=list(recipe_ingredients(r))
        self.assertEqual(rows[0][1],('Flour','g',Decimal('453.59237')))
        self.assertEqual(rows[1][1],('Milk','ml',Decimal('59.1470591250')))
        self.assertEqual(rows[2][1],('Water','ml',Decimal('56.8261250')))
        self.assertIsNone(rows[3][1])
        self.assertIsNone(parse_line('1 cup Oil'))
        data={'recipes':[r],'meals':[{'id':'m',**meal(servings=2)}],'pantry':[{'name':'Flour','unit':'g','quantity':500,'category':'other'}]}
        report=ingredient_report(data,WEEK)
        flour=next(x for x in report['items'] if x['name']=='Flour')
        self.assertEqual(flour['missing'],0)
        self.assertEqual(report['unresolved_count'],1)

    def test_recipe_filters_and_cooking_history(self):
        items=[recipe('r',tags=['Quick'],cookbooks=['Family'],rating=5,totalTime='PT25M'),recipe('s',title='Slow',tags=['Quick'],rating=2,totalTime='1 h 15 min'),recipe('u',title='Unknown',tags=['Quick'])]
        result=recipe_page(items,None,filters={'tag':'quick','cookbook':'family','min_rating':4,'max_minutes':30,'sort':'rating'})
        self.assertEqual([x['id'] for x in result['items']],['r'])
        self.assertEqual(result['tags'],['Quick'])
        self.assertEqual(recipe_minutes(items[1]),75)
        self.assertIsNone(recipe_minutes(items[2]))
        data={'recipes':items}
        for _ in range(2): save_recipe(data,{'action':'recipe_cooked','id':'r','date':'2026-12-14'},None)
        self.assertEqual(items[0]['cooked_dates'],['2026-12-14'])
        with self.assertRaises(ValueError): recipe_page(items,None,filters={'max_minutes':True})

    def test_cooking_statistics_ignore_recipe_filter_and_count_recorded_days(self):
        items=[recipe('r',cooked_dates=['2026-12-14','2026-12-15']),recipe('s',title='Soup',cooked_dates=['2026-12-15']),recipe('u',title='Uncooked')]
        result=recipe_page(items,None,query='Soup',thumbnails=False)
        self.assertEqual(result['total'],1)
        self.assertEqual(result['statistics'],{'recipes':3,'cooked_recipes':2,'recipe_days':3,'top':[{'title':'Rice','days':2},{'title':'Soup','days':1}]})

    def test_batch_is_atomic_and_vacation_safe(self):
        data={'recipes':[recipe()],'meals':[{'id':'existing',**meal('2026-12-15')}],'settings':{'vacations':[{'start':'2026-12-16','end':'2026-12-17'}]}}
        original=deepcopy(data)
        for day in ['2026-12-15','2026-12-16']:
            with self.assertRaises(ValueError): apply_week_suggestion(data,{'week':WEEK.isoformat(),'rows':[meal(),meal(day)]},WEEK)
            self.assertEqual(data,original)
        apply_week_suggestion(data,{'week':WEEK.isoformat(),'rows':[meal()]},WEEK)
        self.assertEqual(len(data['meals']),2)
        self.assertEqual(data['meals'][0],original['meals'][0])

    def test_week_rules_vacation_and_repetition(self):
        r=recipe(tags=['Quick'],totalTime='20 min')
        data={'recipes':[r],'meals':[],'pantry':[],'settings':{'vacations':[{'start':'2026-12-15','end':'2026-12-15'}]}}
        result=suggest_week(data,WEEK,WEEK,2,allow_shopping=True,rules={'max_minutes':30,'max_repeats':2,'weekdays':{'0':{'tag':'Other'}}})
        self.assertEqual(result['vacation_days'],['2026-12-15'])
        self.assertEqual([x['date'] for x in result['items']],['2026-12-16','2026-12-17'])
        self.assertEqual(suggest_week(data,WEEK,WEEK,2,allow_shopping=True,rules={'max_minutes':10})['items'],[])
        self.assertEqual(data['meals'],[])

    def test_new_writes_are_not_available_to_restricted_roles(self):
        for action in ('recipe_cooked','meal_batch_add'):
            self.assertFalse(can_change({'role':'guest'},action))
            self.assertFalse(can_change({'role':'child'},action))
            self.assertTrue(can_change({'role':'admin'},action))


class KitchenCollectionsTests(unittest.TestCase):
    def test_smart_cookbook_and_bulk_updates(self):
        from household_test.recipe_library import change_recipe_collections
        data={'recipes':[recipe('r',tags=['Quick']),recipe('s',title='Pasta')]}
        change_recipe_collections(data,{'action':'recipe_cookbook_add','name':'Fast','filters':{'tag':'Quick'},'query':'','category':'','favorites':False})
        book=data['recipe_cookbooks'][0]
        self.assertEqual(recipe_page(data['recipes'],None,filters=book['filters'])['total'],1)
        change_recipe_collections(data,{'action':'recipe_bulk_edit','ids':['r','s'],'patch':{'tags':['Quick'],'cookbooks':['Family']}})
        self.assertEqual(recipe_page(data['recipes'],None,filters=book['filters'])['total'],2)
        original=deepcopy(data)
        with self.assertRaises(ValueError):
            change_recipe_collections(data,{'action':'recipe_bulk_edit','ids':['r','unknown'],'patch':{'tags':['Broken']}})
        self.assertEqual(data,original)
        change_recipe_collections(data,{'action':'recipe_cookbook_delete','id':book['id']})
        self.assertEqual(len(data['recipes']),2)

    def test_duplicate_candidates_never_remove_recipes(self):
        data=[recipe('r'),recipe('s',title='Rice variant'),recipe('u',title='Soup',ingredient_rows=[ingredient('Carrot')],instructions='Cut')]
        self.assertEqual({x['id'] for x in recipe_page(data,None,filters={'duplicates':True})['items']},{'r','s'})
        self.assertEqual(len(data),3)


class FoodCatalogTests(unittest.TestCase):
    def test_explicit_alias_resolution_and_merge(self):
        from household_test.kitchen_foods import change_food_catalog,food_resolver
        data={'recipes':[],'pantry':[{'name':'scallion','unit':'g','quantity':200,'category':'produce','expiry':'2026-12-20'}]}
        change_food_catalog(data,{'action':'recipe_food_add','name':'Spring onion','aliases':['scallion']})
        first=data['kitchen_foods'][0]['id']
        change_food_catalog(data,{'action':'recipe_food_add','name':'Frühlingszwiebel','aliases':[]})
        second=data['kitchen_foods'][1]['id']
        data['recipes']=[recipe(ingredient_rows=[ingredient('Frühlingszwiebel','0.2','kg',food_id=second)])]
        data['meals']=[{'id':'m',**meal(servings=2)}]
        before=deepcopy(data)
        with self.assertRaises(ValueError):
            change_food_catalog(data,{'action':'recipe_food_add','name':'Unrelated','aliases':['scallion']})
        self.assertEqual(data,before)
        change_food_catalog(data,{'action':'recipe_food_merge','id':second,'target_id':first})
        self.assertEqual(data['recipes'][0]['ingredient_rows'][0]['food_id'],first)
        self.assertEqual(data['pantry'],before['pantry'])
        self.assertEqual(food_resolver(data)('Frühlingszwiebel'),'Spring onion')
        self.assertEqual(ingredient_report(data,WEEK)['items'][0]['missing'],0)


class ShoppingAndStepTests(unittest.TestCase):
    def test_recipe_sources_and_step_metadata(self):
        from household_test.shopping import change_shopping
        data={'shopping':[]}
        sources=[{'recipe_id':'r','title':'Rice'}]
        change_shopping(data,{'action':'shopping_add_many','items':[{'name':'Rice','quantity':'100 g','recipe_sources':sources}]})
        self.assertEqual(data['shopping'][0]['recipe_sources'],sources)
        change_shopping(data,{'action':'shopping_edit','id':data['shopping'][0]['id'],'name':'Rice','quantity':'200 g'})
        self.assertNotIn('recipe_sources',data['shopping'][0])
        self.assertEqual(recipe(step_details=[{'step':2,'note':'Stir gently','image':-1}])['step_details'][0]['note'],'Stir gently')
        with self.assertRaises(ValueError): recipe(step_details=[{'step':3,'note':'Missing step'}])


class KitchenPlanningRulesTests(unittest.TestCase):
    def test_budget_and_individual_absences(self):
        data={'recipes':[recipe(estimated_cost_cents=500,totalTime='20 min')],'pantry':[],
              'people':[{'id':'p','absences':[{'start':'2026-12-14','end':'2026-12-15'}]}]}
        result=suggest_week(data,WEEK,WEEK,4,allow_shopping=True,rules={'budget_cents':1500,'max_repeats':7,'diner_ids':['p']})
        self.assertEqual(result['absence_days'],['2026-12-14','2026-12-15'])
        self.assertEqual(len(result['items']),1)
        self.assertEqual(result['items'][0]['estimated_cost_cents'],1000)
        self.assertEqual(result['items'][0]['diners'],['p'])
        self.assertEqual(result['proposed_cost_cents'],1000)
        data['meals']=[{'id':'m',**meal(rid='')}]
        blocked=suggest_week(data,WEEK,WEEK,2,allow_shopping=True,rules={'budget_cents':2000})
        self.assertEqual(blocked['unknown_cost_meals'],1)
        self.assertEqual(blocked['items'],[])

class RecipeExportAdapterTests(unittest.TestCase):
    def test_paprika_gzip_and_tandoor_text(self):
        import gzip,json
        from household_test.recipe_import_formats import decode_recipe
        paprika={'uid':'p1','name':'Pasta','ingredients':'200 g pasta','directions':'Boil','servings':'2','categories':['Dinner']}
        p=decode_recipe(gzip.compress(json.dumps(paprika).encode()))
        self.assertEqual(p['id'],'paprika:p1')
        self.assertEqual(clean_recipe(p)['instructions'],'Boil')
        t=decode_recipe(json.dumps({'id':5,'name':'Soup','servings':4,'steps':[{'instruction':'Cook','ingredients':[{'amount':2,'unit':{'name':'g'},'food':{'name':'salt'}}]}]}).encode())
        self.assertEqual(t['id'],'tandoor:5')
        self.assertEqual(clean_recipe(t)['ingredients'],'2 g salt')
        with self.assertRaises(ValueError): decode_recipe(b'{"unexpected":1}')
        with self.assertRaises(ValueError): decode_recipe(gzip.compress(json.dumps(paprika).encode()),[10])

    def test_nested_paprika_and_tandoor_archive(self):
        import gzip,io,json,zipfile
        from household_test.recipe_library import import_archive
        paprika={'uid':'pap-1','name':'Pasta','ingredients':'200 g pasta','directions':'Boil','servings':'2'}
        tandoor={'id':5,'name':'Soup','servings':4,'steps':[{'instruction':'Cook','ingredients':[{'amount':2,'unit':{'name':'g'},'food':{'name':'salt'}}]}]}
        nested=io.BytesIO()
        with zipfile.ZipFile(nested,'w') as archive: archive.writestr('folder/pasta.paprikarecipe',gzip.compress(json.dumps(paprika).encode()))
        outer=io.BytesIO()
        with zipfile.ZipFile(outer,'w') as archive:
            archive.writestr('export.paprikarecipes',nested.getvalue())
            archive.writestr('Tandoor/recipes.json',json.dumps({'recipes':[tandoor]}))
            archive.writestr('../unsafe.json',json.dumps(tandoor))
        data={'recipes':[]}; reports=[]
        result=import_archive(data,outer,None,False,reports.append)
        self.assertEqual(result['added'],2)
        self.assertEqual({r['mela_id'] for r in data['recipes']},{'paprika:pap-1','tandoor:5'})
        self.assertEqual(import_archive(data,outer,None,False,reports.append)['duplicates'],2)

class CookingJournalTests(unittest.TestCase):
    def test_journal_is_account_private_and_revision_checked(self):
        from household_test.cooking_journal import personal_cooking_notes
        data={}
        saved=personal_cooking_notes(data,'a','r',{'action':'personal_note_save','text':'My note'},WEEK)['items'][0]
        self.assertEqual(personal_cooking_notes(data,'b','r',{'action':'personal_notes'},WEEK)['items'],[])
        self.assertEqual(personal_cooking_notes(data,'a','other',{'action':'personal_notes'},WEEK)['items'],[])
        edit={'action':'personal_note_save','note_id':saved['id'],'version':1,'text':'Changed'}
        with self.assertRaises(ValueError): personal_cooking_notes(data,'b','r',edit,WEEK)
        updated=personal_cooking_notes(data,'a','r',edit,WEEK)['items'][0]
        self.assertEqual(updated['version'],2)
        with self.assertRaises(ValueError): personal_cooking_notes(data,'a','r',edit,WEEK)
        self.assertEqual(personal_cooking_notes(data,'a','r',{'action':'personal_note_delete','note_id':saved['id'],'version':2},WEEK)['items'],[])

class CookingConsumptionTests(unittest.TestCase):
    def test_explicit_revision_checked_lot_consumption(self):
        from household_test.cooking_consumption import consumption_preview,apply_consumption
        data={'recipes':[recipe()],'revision':3,'pantry':[{'id':'later','name':'Rice','unit':'g','quantity':200,'expiry':'2026-12-28'},{'id':'early','name':'Rice','unit':'kg','quantity':0.15,'expiry':'2026-12-16'}]}
        before=deepcopy(data)
        preview=consumption_preview(data,'r',2,today=WEEK)
        self.assertEqual([(r['stock_id'],r['amount']) for r in preview['allocations']],[('early',0.15),('later',50)])
        self.assertEqual(data,before)
        late=consumption_preview(data,'r',2,today=date(2026,12,17))
        self.assertEqual([(r['stock_id'],r['amount']) for r in late['allocations']],[('later',200)])
        payload={'id':'r','revision':3,'servings':2,'stock_ids':['early']}
        with self.assertRaises(ValueError): apply_consumption(data,payload,date(2026,12,17))
        self.assertEqual(data,before)
        with self.assertRaises(ValueError): apply_consumption(data,{**payload,'revision':2},WEEK)
        self.assertEqual(data,before)
        apply_consumption(data,payload,WEEK)
        self.assertEqual([r['quantity'] for r in data['pantry']],[200,0])
        self.assertEqual(data['recipes'][0]['cooked_dates'],[WEEK.isoformat()])
        self.assertEqual(data['pantry_history'][0]['kind'],'consume')
        self.assertNotIn('shopping',data)

class BatchMealsTests(unittest.TestCase):
    def test_batch_allocates_ingredients_once_and_rejects_overbooking(self):
        from household_test.meals import change_meals,batch_sources
        data={'recipes':[recipe()],'meals':[],'people':[]}
        first={**meal(servings=2),'action':'meal_add','title':'Rice','batch_extra':3}
        change_meals(data,first,WEEK)
        src=data['meals'][0]['id']
        leftover={**meal(day='2026-12-15',servings=2),'action':'meal_add','title':'Rice','leftover_source_id':src}
        change_meals(data,leftover,WEEK)
        report=ingredient_report(data,WEEK)
        self.assertEqual(report['items'][0]['needed'],500)
        self.assertEqual(batch_sources(data,WEEK)[0]['remaining'],1)
        before=deepcopy(data)
        with self.assertRaises(ValueError): change_meals(data,{**leftover,'date':'2026-12-16'},WEEK)
        with self.assertRaises(ValueError): change_meals(data,{'action':'meal_delete','id':src},WEEK)
        self.assertEqual(data,before)
        change_meals(data,{'action':'meal_delete','id':data['meals'][1]['id']},WEEK)
        change_meals(data,{'action':'meal_delete','id':src},WEEK)
        self.assertEqual(data['meals'],[])

class KitchenIntegrationTests(unittest.TestCase):
    def test_recipe_ha_actions_require_confirmed_configured_entity(self):
        from household_test.kitchen_recipe import recipe_ha_action
        r=recipe(ha_device_links=[{'entity_id':'sensor.oven','label':'Oven'}],ha_recipe_actions=[{'entity_id':'script.kitchen','label':'Kitchen'},{'entity_id':'automation.kitchen','label':'Automation'}])
        self.assertEqual(recipe_ha_action(r,'script.kitchen',True),('script','turn_on',{'entity_id':'script.kitchen'}))
        self.assertEqual(recipe_ha_action(r,'automation.kitchen',True)[2]['skip_condition'],False)
        for entity,confirm in [('script.kitchen',False),('script.other',True),('sensor.oven',True)]:
            with self.assertRaises(ValueError): recipe_ha_action(r,entity,confirm)
        with self.assertRaises(ValueError): recipe(ha_recipe_actions=[{'entity_id':'switch.oven','label':'Invalid'}])

    def test_store_order_and_zone_entry(self):
        from household_test.kitchen_catalog import change_catalog,store_zone_jobs
        from household_test.shopping import CATEGORIES
        data={'people':[{'id':'p','entity':'person.alex','reminder':{'enabled':True,'service':'mobile_app_alex'}}],'shopping':[{'name':'Milk','done':False}]}
        change_catalog(data,{'action':'store_add','name':'Market','order':list(reversed(CATEGORIES)),'zone':'zone.market','person':'p','enabled':True},WEEK)
        row=data['shopping_stores'][0];self.assertEqual(row['order'],list(reversed(CATEGORIES)))
        args=(data,lambda zone,entity:True)
        prev,jobs=store_zone_jobs(*args,{}, {},WEEK.isoformat(),'12:00',lambda cfg,clock:False)
        self.assertEqual(jobs,[])  # first observation inside is not an entry
        prev,_=store_zone_jobs(data,lambda z,e:False,prev,{},WEEK.isoformat(),'12:00',lambda cfg,clock:False)
        current,jobs=store_zone_jobs(*args,prev,{},WEEK.isoformat(),'12:00',lambda cfg,clock:False)
        self.assertEqual(jobs[0]['count'],1)
        self.assertEqual(store_zone_jobs(*args,prev,{row['id']:WEEK.isoformat()},WEEK.isoformat(),'12:00',lambda cfg,clock:False)[1],[])
        self.assertEqual(store_zone_jobs(*args,prev,{},WEEK.isoformat(),'12:00',lambda cfg,clock:True)[1],[])
        self.assertEqual(store_zone_jobs(*args,current,{},WEEK.isoformat(),'12:00',lambda cfg,clock:False)[1],[])

    def test_preparation_tasks(self):
        from household_test import planner
        from household_test.meals import change_meals
        data=planner.initial()
        payload=dict(action='meal_add',date='2026-12-15',slot='dinner',title='Sauce',servings=1,
                     prep_kind='side',prep_date=WEEK.isoformat(),prep_side='Pasta')
        with self.assertRaises(ValueError): change_meals(data,{**payload,'prep_side':''},WEEK)
        self.assertFalse(data['tasks'])
        change_meals(data,payload,WEEK)
        self.assertEqual([x['due_date'] for x in data['tasks']],[WEEK.isoformat(),'2026-12-15'])
        self.assertIn('Pasta',data['tasks'][1]['name'])
        change_meals(data,{**payload,'prep_kind':'batch','title':'Curry'},WEEK)
        self.assertEqual(len(data['meals']),2)
        change_meals(data,{**payload,'prep_kind':'thaw','title':'Soup'},WEEK)
        self.assertEqual(len(data['tasks']),4)
        self.assertEqual(data['tasks'][-1]['minutes'],5)
        self.assertEqual(data['tasks'][-2]['name'],'Meal Prep · Curry')

    def test_preparation_reminder_and_duplicate_validation(self):
        from household_test.meals import meal_prep_reminder
        data={'meals':[{'id':'m',**meal(day='2026-12-15')}]}
        p={'id':'m','kind':'thaw','date':WEEK.isoformat(),'time':'18:00','note':'Put in refrigerator'}
        meal_prep_reminder(data,p,WEEK)
        self.assertEqual(data['household_reminders'][0]['time'],'18:00')
        self.assertIn('Thaw',data['household_reminders'][0]['title'])
        with self.assertRaises(ValueError): meal_prep_reminder(data,p,WEEK)
        with self.assertRaises(ValueError): meal_prep_reminder(data,{**p,'date':'2026-12-16'},WEEK)
        self.assertEqual(len(data['household_reminders']),1)

    def test_mealie_three_way_sync_and_deleted_recipe(self):
        from household_test.mealie_sync import sync_recipes,public_status,clean_config
        source='mealie:one';r=clean_recipe({'title':'Soup','ingredients':'Tomato'})
        data={'recipes':[]}
        baseline,report=sync_recipes(data,[(source,r)],{})
        self.assertEqual(report['added'],1)
        local=data['recipes'][0];local['favorite']=True;local['images']=['media:local']
        updated={**r,'title':'New soup'}
        baseline,report=sync_recipes(data,[(source,updated)],baseline)
        self.assertEqual(report['updated'],1)
        self.assertTrue(local['favorite']);self.assertEqual(local['images'],['media:local'])
        local['title']='Local soup'
        baseline,report=sync_recipes(data,[(source,{**r,'title':'Remote soup'})],baseline)
        self.assertEqual(report['conflicts'][0]['reason'],'local_changes')
        self.assertEqual(local['title'],'Local soup')
        data['recipes']=[]
        baseline,report=sync_recipes(data,[(source,updated)],baseline)
        self.assertEqual(report['conflicts'][0]['reason'],'local_deleted')
        self.assertEqual(data['recipes'],[])
        self.assertNotIn('token',public_status(clean_config({'url':'https://mealie.local','token':'0123456789','confirmed':True,'interval':6},'owner')))


    def test_allergen_declarations_and_nutrition_sources(self):
        from household_test.intelligent_household import filtered_recipes
        milk=recipe('milk',allergens={'contains':['milk'],'may_contain':['milk','peanuts'],'source':'Label reviewed'},nutrition_values={'fat_g':'4.5'},nutrition_source={'kind':'label','reference':'Package'},household_comment='Try less salt')
        unknown=recipe('unknown')
        self.assertEqual(milk['allergens']['may_contain'],['peanuts'])
        self.assertEqual(milk['nutrition_source']['kind'],'label')
        self.assertEqual(milk['household_comment'],'Try less salt')
        data={'people':[{'id':'p','food':{'allergen_codes':['peanuts']}}],'recipes':[milk,unknown]}
        reviews=filtered_recipes(data,['p'])
        self.assertTrue(reviews['milk']['excluded'])
        self.assertTrue(reviews['milk']['allergen_conflict'])
        self.assertFalse(reviews['unknown']['excluded'])
        self.assertTrue(reviews['unknown']['allergen_review'])
        with self.assertRaises(ValueError): recipe(allergens={'contains':['invalid']})
        with self.assertRaises(ValueError): recipe(nutrition_source={'kind':'verified'})
        self.assertEqual(planner.clean_food({'allergen_codes':['milk','milk']})['allergen_codes'],['milk'])

    def test_past_date_stock_is_not_suggested(self):
        r=recipe()
        data={'recipes':[r],'pantry':[{'name':'Rice','unit':'g','quantity':200,'expiry':'2026-12-13'}],'meals':[]}
        result=suggest_week(data,WEEK,WEEK,2)
        self.assertEqual(result['items'],[])
        data['pantry'][0]['expiry']='2026-12-16'
        result=suggest_week(data,WEEK,WEEK,2)
        self.assertEqual(len(result['items']),1)
        self.assertEqual(result['items'][0]['uses_expiring'],['Rice'])

class TapWaterTests(unittest.TestCase):
    def test_tap_water_is_never_missing(self):
        from household_test.ingredients import TAP_WATER
        for name in ('Wasser','water','kaltes Wasser','Heißes Wasser','Nudelwasser','etwas Wasser','warm water','Leitungswasser'): self.assertTrue(TAP_WATER.fullmatch(name),name)
        for name in ('Mineralwasser','Wassermelone','Rosenwasser','Kokoswasser','sparkling water','Wasserkastanien','Wasser mit Kohlensäure'): self.assertFalse(TAP_WATER.fullmatch(name),name)
