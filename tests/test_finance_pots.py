"""The household account: cost plan, pots over the years and the check against the bank. All people and amounts are invented."""
import sys, types, unittest
from copy import deepcopy
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

name="finance_pots_test_package"
package=types.ModuleType(name)
package.__path__=[str(Path(__file__).resolve().parents[1]/"custom_components"/"haushalt_planer")]
sys.modules[name]=package
from finance_pots_test_package import bank_import, finance_pots as pots, private_hub as hub

def at(day): return datetime.fromisoformat(day+"T09:00:00+00:00")
def rid(n): return f"{n:032x}"
KIM,ROBIN=rid(1),rid(2)


class Household:
    """One book, two people and the steps a person would take in the app."""
    def __init__(self,start="2027-01-01",balance=0,pot_rows=(),costs=(),plan_from=None,entries=(),buffer=0,today=None,people=(("Kim",KIM),("Robin",ROBIN)),**more):
        self.data={}; self.user="kim"; self.today=today or start; self.book_id=uuid4().hex; self.count=1000
        hub.mutate(self.data,"finance",{"action":"create","id":self.book_id,"name":"Haushalt","currency":"EUR"},"kim",{"kim","robin"},at(self.today))
        self.call(area="record",action="share",members=["robin"],id=self.book_id)
        for row in entries: self.entry(**row)
        held=[r["id"] for r in entries if r["date"]==start and r.get("held",True) and r.get("id")]
        self.do("setup",start={"date":start,"balance":balance,"included":held,"plan_from":plan_from or start[:7]},people=[{"id":i,"name":n,**({"mine":True} if n=="Kim" else {})} for n,i in people],pots=[{"id":i,"name":n,"opening":o} for n,i,o in pot_rows],costs=list(costs),buffer=buffer,**more)
    @property
    def book(self): return self.data["books"][self.book_id]
    @property
    def account(self): return self.book["account"]
    def next(self): self.count+=1; return rid(self.count)
    def call(self,**p): return hub.mutate(self.data,"finance",{"book_id":self.book_id,"revision":self.book["revision"],**p},self.user,{"kim","robin"},at(self.today))
    def do(self,action,**p): return self.call(area="account",action=action,**p)
    def entry(self,date,amount,direction="income",note="",id=None,status="booked",held=None):
        i=id or self.next(); self.call(area="entry",action="add",id=i,date=date,amount=amount,direction=direction,category="Bank",note=note,status=status); return i
    def pay_in(self,person,month,amount,date=None,**p):
        i=self.next(); self.do("book",id=i,direction="income",amount=amount,date=date or month+"-01",category="Beitrag",person=person,month=month,auto=True,**p); return i
    def pay_out(self,pot,amount,date,**p):
        i=self.next(); self.do("book",id=i,direction="expense",amount=amount,date=date,category="Rechnung",parts=[{"pot":pot,"amount":amount,"kind":"payment","month":date[:7],**p}]); return i
    def view(self,**p): return hub.detail(self.data,"finance",self.user,{"id":self.book_id,"account":p},at(self.today))["account"]
    def course(self,pot,year): return self.view(pot=pot,year=year)["pot"]
    def balance(self,pot): return next(p["balance"] for p in self.view()["pots"] if p["id"]==pot)

def cost(i,name,amount,pot,since="2027-01",kind="month",mode="one",shares=None,use="flex",due=(),**more):
    return {"id":i,"name":name,"category":"","from":since,"kind":kind,"amount":amount,"mode":mode,"shares":shares or {KIM:1},"use":use,"due":[dict(zip(("month","day","amount"),d)) for d in due],"pots":pot if isinstance(pot,dict) else {pot:1},**more}


class Cents(unittest.TestCase):
    def test_odd_cents_go_round(self):
        rows=pots.share_out([1599]*12,{"a":1,"b":1})
        self.assertEqual(rows[:3],[{"a":800,"b":799},{"a":799,"b":800},{"a":800,"b":799}])
        self.assertEqual([sum(r[k] for r in rows) for k in "ab"],[9594,9594])
    def test_a_year_is_exact(self):
        months=[pots.spread(10000,k) for k in range(1,13)]
        self.assertEqual((sorted(months),sum(months)),([833]*8+[834]*4,10000))
        for total in (1,7,11,12,13,9999,123457): self.assertEqual(sum(pots.spread(total,k) for k in range(1,13)),total)
    def test_year_month_person_and_pot_agree(self):
        for mode,shares in (("equal",{KIM:1,ROBIN:1}),("percent",{KIM:3333,ROBIN:6667}),("fixed",{KIM:1,ROBIN:9999}),("one",{ROBIN:1})):
            version=pots.clean_version(cost(rid(9),"x",10000,{rid(3):4001,rid(4):5999},kind="year",mode=mode,shares=shares),{KIM:1,ROBIN:1},{rid(3):1,rid(4):1}); rows=pots.matrix(version)
            self.assertEqual(sum(c for m in rows for who in m.values() for c in who.values()),10000,mode); self.assertTrue(all(c>=0 for m in rows for who in m.values() for c in who.values()))
            if mode=="fixed": self.assertEqual([sum(sum(m[p].values()) for m in rows) for p in (KIM,ROBIN)],[1,9999])


class Acceptance(unittest.TestCase):
    def test_1_saving_for_two_bills_a_year(self):
        home=Household(balance=8000,pot_rows=[("Versicherung",rid(3),8000)],costs=[cost(rid(5),"Versicherung",2000,rid(3),use="due",due=[(2,15,12000),(8,15,12000)])])
        year=home.course(rid(3),2027); self.assertEqual([m["target"]["balance"] for m in year["months"]],[10000,0,2000,4000,6000,8000,10000,0,2000,4000,6000,8000])
        self.assertEqual([m["month"] for m in year["months"] if m["target"]["out"]],["2027-02","2027-08"]); self.assertEqual((year["before"]["target"],year["after"]["target"]),(8000,8000))
        self.assertEqual([m["forecast"]["balance"] for m in year["months"]],[m["target"]["balance"] for m in year["months"]])
        due=home.view()["pots"][0]["due"]; self.assertEqual((due["month"],due["date"],due["amount"],due["after"],due["covered"]),("2027-02","2027-02-15",12000,0,True))
        for month in range(1,13):
            home.today=f"2027-{month:02d}-28"; home.pay_in(KIM,f"2027-{month:02d}",2000)
            if month in (2,8): home.pay_out(rid(3),12000,f"2027-{month:02d}-15",cost=rid(5))
        self.assertEqual([m["actual"]["balance"] for m in home.course(rid(3),2027)["months"]],[10000,0,2000,4000,6000,8000,10000,0,2000,4000,6000,8000])

    def test_2_two_contributions_one_pot(self):
        home=Household(pot_rows=[("Essen",rid(3),0)],costs=[cost(rid(5),"Essen Kim",23000,rid(3)),cost(rid(6),"Essen Robin",12000,rid(3),shares={ROBIN:1})],today="2027-01-20")
        home.pay_in(KIM,"2027-01",23000); home.pay_in(ROBIN,"2027-01",12000); self.assertEqual(home.balance(rid(3)),35000)
        self.assertEqual([e["direction"] for e in home.book["entries"].values()],["income","income"])
        home.pay_out(rid(3),9000,"2027-01-12"); self.assertEqual(home.balance(rid(3)),26000); self.assertEqual(home.view()["check"]["gap"],0); self.assertEqual(hub.totals(home.book)["booked"],{"income":35000,"expense":9000,"balance":26000})
        self.assertFalse(home.book.get("splits")); self.assertFalse(home.book.get("settlements"))

    def test_3_net_change_and_rest_are_two_numbers(self):
        home=Household(balance=6000,pot_rows=[("Auto",rid(3),6000)],costs=[cost(rid(5),"Auto",65000,rid(3))],today="2027-01-31")
        home.pay_in(KIM,"2027-01",65000); home.pay_out(rid(3),51000,"2027-01-15"); line=home.course(rid(3),2027)["months"][0]["actual"]; self.assertEqual((line["in"],line["out"],line["net"],line["balance"]),(65000,51000,14000,20000))

    def test_4_a_minus_carries_on(self):
        home=Household(balance=-1100,pot_rows=[("Strom",rid(3),-1100)],today="2027-01-31"); i=home.entry("2027-01-10",700); home.do("link",entry=i,parts=[{"pot":rid(3),"amount":700,"kind":"other"}])
        year=home.course(rid(3),2027); self.assertEqual((year["before"]["actual"],year["months"][0]["actual"]["balance"]),(-1100,-400)); check=home.view()["check"]; self.assertEqual((check["minus"],check["gap"],check["safe"]),(-400,0,False))
        home.today="2028-01-02"; self.assertEqual(home.course(rid(3),2028)["before"]["actual"],-400)

    def test_5_every_pot_counts(self):
        rows=[(f"Topf {n}",rid(100+n),n*100) for n in range(1,43)]; total=sum(r[2] for r in rows); home=Household(balance=total,pot_rows=rows); check=home.view()["check"]; self.assertEqual((check["count"],check["pots"],check["gap"]),(42,total,0))
        home.do("pot",id=rid(143),name="Topf 43"); home.do("move",id=home.next(),**{"from":rid(142)},to=rid(143),amount=500,date="2027-01-01"); check=home.view()["check"]; self.assertEqual((check["count"],check["pots"],check["gap"],home.balance(rid(143))),(43,total,0,500))

    def test_6_paid_early_and_already_in_the_balance(self):
        early=rid(77); home=Household(start="2026-12-29",balance=10000,pot_rows=[("Miete",rid(3),10000)],costs=[cost(rid(5),"Miete",2000,rid(3),use="reserve")],plan_from="2027-01",entries=[dict(id=early,date="2026-12-29",amount=2000,note="Kim Januar")])
        home.do("link",entry=early,person=KIM,month="2027-01",auto=True); view=home.view(); self.assertEqual((view["check"]["bank"],view["check"]["gap"],home.balance(rid(3))),(10000,0,10000))
        home.today="2027-01-03"; year=home.course(rid(3),2027); january=year["months"][0]; self.assertEqual((year["before"]["target"],january["target"]["balance"],january["actual"]["in"],january["forecast"]["balance"],year["months"][1]["forecast"]["balance"]),(8000,10000,0,10000,12000))
        kim=next(p for p in home.view(year=2027)["plan"]["people"] if p["id"]==KIM); self.assertEqual((kim["months"][0],kim["paid"][0]),(2000,2000))
        with self.assertRaisesRegex(ValueError,"already_paid"): home.pay_in(KIM,"2027-01",2000)
        before=deepcopy(home.data); home.course(rid(3),2027); home.course(rid(3),2028); self.assertEqual(home.data,before,"reading never books anything")

    def test_7_more_from_july_and_somebody_leaves_in_october(self):
        home=Household(pot_rows=[("Haushalt",rid(3),0)],costs=[cost(rid(5),"Haushalt",10000,rid(3),mode="equal",shares={KIM:1,ROBIN:1})],today="2027-06-15")
        first=home.view()["plan"]["costs"][0]["people"]; home.do("cost",**cost(rid(5),"Haushalt",12001,rid(3),since="2027-07",mode="equal",shares={KIM:1,ROBIN:1})); home.do("leave",id=ROBIN,**{"from":"2027-10"})
        after=home.view()["plan"]["costs"][0]; self.assertEqual([after["people"][p][:6] for p in (KIM,ROBIN)],[first[p][:6] for p in (KIM,ROBIN)]); self.assertEqual(after["months"],[10000]*6+[12001]*6); self.assertEqual(after["people"][ROBIN][9:],[0,0,0]); self.assertEqual(after["people"][KIM][9:],[12001]*3)
        self.assertEqual(sum(after["people"][ROBIN][6:9])+sum(after["people"][KIM][6:9]),36003); self.assertIn(ROBIN,[p["id"] for p in home.view()["people"]])
        with self.assertRaisesRegex(ValueError,"left"): home.do("cost",**cost(rid(8),"Neu",100,rid(3),since="2027-11",shares={ROBIN:1}))

    def test_8_two_devices_and_a_later_import(self):
        home=Household(pot_rows=[("Miete",rid(3),0)],costs=[cost(rid(5),"Miete",50000,rid(3))],today="2027-01-10"); old=home.book["revision"]; i=home.pay_in(KIM,"2027-01",50000,"2027-01-03")
        with self.assertRaisesRegex(ValueError,"reload"): hub.mutate(home.data,"finance",{"area":"account","action":"book","book_id":home.book_id,"revision":old,"id":rid(99),"direction":"income","amount":50000,"date":"2027-01-03","category":"Beitrag","person":KIM,"month":"2027-01","auto":True},"robin",{"kim","robin"},at(home.today))
        with self.assertRaisesRegex(ValueError,"already_paid"): home.pay_in(KIM,"2027-01",50000)
        self.assertEqual(len(home.book["entries"]),1); csv="Buchungstag;Betrag;Verwendungszweck\n04.01.2027;500,00;Kim Miete\n"; seen=bank_import.preview(home.data,"kim",{"book_id":home.book_id,"document":csv}); self.assertEqual((seen["new"],seen["matched"],seen["duplicates"]),(0,1,0))
        for _ in range(2): home.call(area="import",document=csv,confirmation="IMPORT_BANK")
        row,=home.book["entries"].values(); self.assertEqual((row["id"],row["date"],row["source"]),(i,"2027-01-04","file")); self.assertEqual((home.balance(rid(3)),home.view()["check"]["gap"]),(50000,0))
        with self.assertRaisesRegex(ValueError,"linked"): home.do("link",entry=i,parts=[{"pot":rid(3),"amount":1,"kind":"other"}])

    def test_9_three_new_years_then_export_and_restore(self):
        home=Household(balance=4321,pot_rows=[("Auto",rid(3),5000),("Urlaub",rid(4),-679)],costs=[cost(rid(5),"Auto",25001,rid(3),kind="year",mode="equal",shares={KIM:1,ROBIN:1},use="due",due=[(3,1,15000),(9,1,10001)]),cost(rid(6),"Urlaub",3333,rid(4),mode="percent",shares={KIM:6000,ROBIN:4000},use="reserve")])
        for index in range(2027*12,2030*12+1):
            month=pots.name_of(index); home.today=month+"-28"
            for person in (KIM,ROBIN): home.pay_in(person,month,sum(home.view(open={"person":person,"month":month})["open"].values()))
            for day,amount in (("03",15000),("09",10001)):
                if month[5:]==day: home.pay_out(rid(3),amount,month+"-01",cost=rid(5))
        home.do("move",id=home.next(),**{"from":rid(4)},to=rid(3),amount=777,date="2029-05-05"); home.do("cost",**cost(rid(6),"Urlaub",4000,rid(4),since="2028-01",mode="percent",shares={KIM:6000,ROBIN:4000},use="reserve"),reason="Vergessen"); home.do("statement",date="2029-12-31",balance=home.view()["check"]["bank"]-7,included=[],reason="") if False else None
        home.do("close",month="2029-12"); self.assertFalse(home.book.get("planned")); self.assertEqual(sum(1 for e in home.book["entries"].values()),37*2+6)
        before={(p,y):home.course(p,y) for p in (rid(3),rid(4)) for y in range(2027,2031)}
        for p in (rid(3),rid(4)):
            for y in range(2028,2031): self.assertEqual(before[p,y]["before"],before[p,y-1]["after"])
        document=hub.export_record(home.data,"finance","kim",home.book_id); self.assertNotIn("robin",str(document["record"]["account"])); restored=hub.restore_record(home.data,"finance","kim",{"kim"},document,at(home.today)); check=home.view()["check"]; log=home.view()["log"]
        old,home.book_id=home.book_id,restored
        for (p,y),value in before.items(): self.assertEqual(home.course(p,y),value)
        self.assertEqual(home.view()["check"],check); self.assertEqual([{**r,"by":""} for r in log],home.view()["log"]); self.assertEqual(home.account["links"],home.data["books"][old]["account"]["links"])


class Rules(unittest.TestCase):
    def home(self,**more): return Household(**{"balance":10000,"pot_rows":[("Haus",rid(3),6000),("Auto",rid(4),4000)],"costs":[cost(rid(5),"Haus",3000,rid(3),mode="equal",shares={KIM:1,ROBIN:1}),cost(rid(6),"Auto",1000,rid(4),use="reserve")],"today":"2027-01-20",**more})
    def fails(self,code,call,*a,**p):
        with self.assertRaises(ValueError) as e: call(*a,**p)
        self.assertEqual(getattr(e.exception,"code",str(e.exception)),code)

    def test_setup_is_all_or_nothing(self):
        self.fails("control",Household,balance=100,pot_rows=[("A",rid(3),90)]); self.fails("pots",Household,balance=0); home=Household(balance=100,pot_rows=[("A",rid(3),90)],difference=True); check=home.view()["check"]; self.assertEqual((check["unclear"],check["safe"]),(10,False))
        home=self.home(); data=deepcopy(home.data); data["books"][home.book_id].pop("account"); fresh=deepcopy(data)
        self.fails("amount",hub.mutate,data,"finance",{"area":"account","action":"setup","book_id":home.book_id,"revision":home.book["revision"],"start":{"date":"2027-01-01","balance":0,"plan_from":"2027-01"},"people":[{"id":KIM,"name":"Kim"}],"pots":[{"id":rid(3),"name":"A","opening":0}],"costs":[cost(rid(5),"X",None,rid(3))]},"kim",{"kim"},at("2027-01-01")); self.assertEqual(data,fresh)
        self.fails("balance",Household,balance=None,pot_rows=[("A",rid(3),0)]); self.fails("zero",Household,pot_rows=[("A",rid(3),0)],costs=[cost(rid(5),"X",0,rid(3))]); self.fails("due",Household,pot_rows=[("A",rid(3),0)],costs=[cost(rid(5),"X",10,rid(3),use="due")])

    def test_a_plan_changes_nothing_real(self):
        home=self.home(); self.assertEqual((home.balance(rid(3)),home.view()["check"]["gap"]),(6000,0)); planned=home.entry("2027-01-25",3000,"expense",status="planned"); self.assertEqual(home.view()["check"]["gap"],0); self.fails("planned",home.do,"link",entry=planned,parts=[{"pot":rid(3),"amount":3000}])
        real=home.entry("2027-01-26",3000,"expense",note="Rechnung"); home.do("link",entry=real,parts=[{"pot":rid(3),"amount":3000}],planned=planned); self.assertNotIn(planned,home.book["entries"]); self.assertEqual(home.balance(rid(3)),3000); home.do("unlink",entry=real); self.assertEqual(home.book["entries"][planned]["status"],"planned")

    def test_one_transfer_for_many_pots_and_one_bill_from_two(self):
        home=self.home(); i=home.pay_in(KIM,"2027-01",2500); self.assertEqual({p["pot"]:p["amount"] for p in home.account["links"][i]["parts"]},{rid(3):1500,rid(4):1000}); bill=home.entry("2027-01-12",900,"expense"); home.do("link",entry=bill,parts=[{"pot":rid(3),"amount":500},{"pot":rid(4),"amount":400}]); self.assertEqual((home.balance(rid(3)),home.balance(rid(4)),home.view()["check"]["gap"]),(7000,4600,0))
        self.fails("too_much",home.do,"link",entry=bill,replace=True,parts=[{"pot":rid(3),"amount":500},{"pot":rid(4),"amount":401}]); self.assertEqual(home.balance(rid(3)),7000,"a refused change leaves everything as it was")

    def test_part_payment_refund_and_returned_debit(self):
        home=self.home(); home.pay_in(KIM,"2027-01",1000); self.assertEqual(sum(home.view(open={"person":KIM,"month":"2027-01"})["open"].values()),1500); i=home.pay_in(KIM,"2027-01",2000); self.assertEqual(sum(p["amount"] for p in home.account["links"][i]["parts"]),1500); check=home.view()["check"]; self.assertEqual((check["unassigned"],check["gap"],check["free_count"]),(500,500,1))
        back=home.entry("2027-01-15",1500,"expense"); home.do("link",entry=back,parts=[{"pot":p["pot"],"amount":p["amount"],"kind":"chargeback","person":KIM,"month":"2027-01"} for p in home.account["links"][i]["parts"]]); self.assertEqual(sum(home.view(open={"person":KIM,"month":"2027-01"})["open"].values()),1500)
        other=home.entry("2027-01-19",400,"expense"); home.do("link",entry=other,person=KIM,month="2027-01",auto=True); self.assertEqual(sum(p["amount"] for p in home.account["links"][other]["parts"]),400); self.fails("not_paid",home.do,"link",entry=home.entry("2027-01-19",700,"expense"),person=KIM,month="2027-01",auto=True); home.do("unlink",entry=other)
        bill=home.pay_out(rid(4),800,"2027-01-16"); refund=home.entry("2027-01-18",300); home.do("link",entry=refund,parts=[{"pot":rid(4),"amount":300,"kind":"refund"}]); self.assertEqual(home.course(rid(4),2027)["months"][0]["actual"]["out"]>=800,True); self.fails("linked",home.call,area="entry",action="delete",id=bill,confirmation="DELETE")
        self.fails("linked",home.call,area="entry",action="edit",id=bill,date="2027-01-16",amount=801,direction="expense",category="Rechnung",note="",status="booked")

    def test_the_bank_has_the_last_word(self):
        home=self.home(); same=home.entry("2027-01-15",1000); later=home.entry("2027-01-15",250); home.do("statement",date="2027-01-15",balance=11500,included=[same]); check=home.view()["check"]; self.assertEqual((check["bank"],check["unassigned"],check["unclear"]),(11750,1250,500))
        self.fails("changed",home.do,"buffer",id=home.next(),amount=400); home.do("buffer",id=home.next(),amount=500); self.assertEqual(home.view()["check"]["unclear"],0); self.fails("reason",home.do,"statement",date="2027-01-15",balance=11400,included=[same]); home.do("statement",date="2027-01-15",balance=11400,included=[same],reason="Vertippt")
        self.assertEqual((home.view()["check"]["unclear"],home.account["statements"][0]["expected"]),(-100,11000)); self.assertEqual([r["what"] for r in home.view()["log"]][:3],["statement","buffer","statement"]); home.do("link",entry=later,outside=True); self.assertEqual(home.view()["check"]["bank"],11400)

    def test_closed_months_and_the_past_need_a_reason(self):
        home=self.home(today="2027-04-10"); i=home.pay_in(KIM,"2027-02",2500); home.do("close",month="2027-03"); self.fails("closed",home.do,"unlink",entry=i); self.fails("closed",home.pay_out,rid(3),100,"2027-02-02"); self.fails("month_running",home.do,"close",month="2027-04"); self.fails("reason",home.do,"close",month="")
        self.fails("closed",home.do,"cost",**cost(rid(6),"Auto",1100,rid(4),since="2027-03",use="reserve")); home.do("cost",**cost(rid(6),"Auto",1100,rid(4),since="2027-03",use="reserve"),reason="Neuer Tarif"); row=home.view()["log"][0]; self.assertEqual((row["reason"],row["old"]["amount"],row["new"]["amount"],row["by"]),("Neuer Tarif",1000,1100,"Kim"))
        self.fails("closed",home.call,area="entry",action="edit",id=i,date="2027-04-02",amount=2500,direction="income",category="Beitrag",note="",status="booked"); home.do("unlink",entry=i,reason="Falsche Person"); self.assertEqual(home.balance(rid(3)),6000)

    def test_archived_pots_with_a_rest_still_count(self):
        home=self.home(); self.fails("pot_in_use",home.do,"archive",id=rid(4),on=True); home.do("cost_close",id=rid(6),**{"from":"2027-01"}); home.do("archive",id=rid(4),on=True); check=home.view()["check"]; self.assertEqual((check["pots"],check["gap"],check["count"]),(10000,0,2)); self.fails("pot_has_history",home.do,"pot_delete",id=rid(4))
        home.do("move",id=home.next(),**{"from":rid(4)},to=rid(3),amount=4000,date="2027-01-20"); self.assertEqual((home.balance(rid(4)),home.balance(rid(3)),home.view()["check"]["bank"]),(0,10000,10000)); self.assertEqual(home.view()["plan"]["costs"][1]["months"],[0]*12)

    def test_a_cost_brings_its_new_pot(self):
        home=self.home(); self.fails("due",home.do,"cost",**cost(rid(8),"Kfz",100,rid(9),use="due"),new_pots=[{"id":rid(9),"name":"Kfz"}]); self.assertNotIn(rid(9),home.account["pots"]); home.do("cost",**cost(rid(8),"Kfz",100,rid(9)),new_pots=[{"id":rid(9),"name":"Kfz"}]); self.assertEqual(home.balance(rid(9)),0); self.assertEqual(home.view()["check"]["count"],3)

    def test_missing_payment_shows_in_the_forecast(self):
        home=Household(balance=1000,pot_rows=[("Strom",rid(3),1000)],costs=[cost(rid(5),"Strom",1000,rid(3),use="due",due=[(3,1,6000)])],today="2027-01-05"); pot=home.view()["pots"][0]; self.assertEqual((pot["due"]["covered"],pot["due"]["after"],pot["short"]),(False,-2000,"2027-03"))
        home.today="2027-04-02"; self.assertEqual(home.course(rid(3),2027)["months"][3]["forecast"]["rows"][-1],{"late":True,"amount":-6000}); home.pay_out(rid(3),6000,"2027-04-02",month="2027-03",cost=rid(5)); self.assertFalse(any(r.get("late") for r in home.course(rid(3),2027)["months"][3]["forecast"]["rows"]))

    def test_ideas_are_clear_or_missing(self):
        home=self.home(costs=[cost(rid(5),"Haus",3000,rid(3),use="due",due=[(1,15,3000)]),cost(rid(6),"Auto",1000,rid(4),shares={ROBIN:1},use="due",due=[(1,15,3000)])]); a=home.entry("2027-01-15",3000,"expense",note="Autowerkstatt"); b=home.entry("2027-01-15",3000,"expense",note="Rate Auto Januar"); c=home.entry("2027-01-02",1000,note="Dauerauftrag"); ideas={e["id"]:e["idea"] for e in home.view()["check"]["free"]}
        self.assertIsNone(ideas[a]); self.assertEqual((ideas[b]["pot"],ideas[c]["person"],ideas[c]["month"]),(rid(4),ROBIN,"2027-01")); self.assertEqual(home.balance(rid(4)),4000)

    def test_preview_saves_nothing(self):
        home=self.home(); before=deepcopy(home.data); seen=home.view(preview={"action":"cost",**cost(rid(5),"Haus",4001,rid(3),since="2027-03",mode="equal",shares={KIM:1,ROBIN:1})})["preview"]; self.assertEqual(home.data,before); self.assertEqual((sum(seen["months"][0]["before"].values()),sum(seen["months"][0]["after"].values())),(4000,5001)); self.assertEqual(seen["months"][0]["month"],"2027-03")
        seen=home.view(preview={"action":"leave","id":ROBIN,"from":"2027-05"})["preview"]; self.assertNotIn(ROBIN,seen["months"][0]["after"]); self.assertEqual(sum(seen["months"][0]["after"].values()),4000)

    def test_access_income_and_nothing_outside(self):
        home=self.home(); home.do("income",monthly=250000,extra={"2027-01":10000}); self.assertEqual(home.view()["income"]["month"],260000); home.user="robin"; self.assertIsNone(home.view()["income"]); self.assertNotIn("250000",str(home.view())); home.do("person",id=ROBIN,name="Robin",mine=True); self.assertEqual(home.view()["me"],ROBIN); self.fails("taken",home.do,"person",id=KIM,name="Kim",mine=True)
        with self.assertRaises(PermissionError): home.do("remove",confirmation="DELETE")
        # Not a single figure of it is inside the book, because older versions hand over what they do not know.
        self.assertNotIn("250000",str(home.data["books"])); home.do("income",monthly=310000); home.user="kim"; self.assertEqual(home.view()["income"]["monthly"],250000); self.assertNotIn("310000",str(home.view()))
        with self.assertRaises(PermissionError): hub.detail(home.data,"finance","alex",{"id":home.book_id,"account":{}},at(home.today))
        plain=hub.detail(home.data,"finance","robin",{"id":home.book_id},at(home.today)); self.assertNotIn("account",plain); self.assertTrue(plain["has_account"]); self.assertNotIn("account",str(hub.catalog(home.data,"finance","robin")))
        document=str(hub.export_record(home.data,"finance","kim",home.book_id)["record"]["account"]); self.assertNotIn("'kim'",document); self.assertIn("250000",document)

    def test_income_goes_with_the_person_and_the_book(self):
        home=self.home(); home.do("income",monthly=250000); home.user="robin"; home.do("income",monthly=310000); home.user="kim"
        copy=hub.restore_record(home.data,"finance","kim",{"kim"},hub.export_record(home.data,"finance","kim",home.book_id),at(home.today)); self.assertEqual(home.data["account_income"][copy],{"kim":{"monthly":250000,"extra":{}}})
        home.call(area="record",action="share",members=[],id=home.book_id); self.assertEqual(set(home.data["account_income"][home.book_id]),{"kim"})
        home.do("remove",confirmation="DELETE"); self.assertNotIn(home.book_id,home.data["account_income"]); home.book_id=copy; home.do("income"); self.assertNotIn("account_income",home.data)

    def test_an_older_version_may_have_touched_a_booking(self):
        home=self.home(); i=home.pay_in(KIM,"2027-01",2500); home.book["entries"][i]["amount"]=2000; view=home.view(); self.assertEqual(([e["id"] for e in view["check"]["broken"]],view["check"]["unassigned"],view["check"]["safe"]),([i],2000,False)); del home.book["entries"][i]; self.assertEqual(home.view()["check"]["gap"],0); hub.restore_record(home.data,"finance","kim",{"kim"},hub.export_record(home.data,"finance","kim",home.book_id),at(home.today))

    def test_five_years_stay_quick(self):
        import time
        rows=[(f"Topf {n}",rid(100+n),0) for n in range(42)]; home=Household(pot_rows=rows,costs=[cost(rid(200+n),f"Kosten {n}",1000+n,rid(100+n),mode="equal",shares={KIM:1,ROBIN:1},use="due",due=[(1+n%12,0,5000)]) for n in range(42)])
        book=home.book; book["entries"]={}; links=home.account["links"]
        for n in range(9000):
            month=pots.name_of(2027*12+n%60); i=rid(10000+n); book["entries"][i]={"id":i,"amount":500,"direction":"expense" if n%3 else "income","status":"booked","date":f"{month}-{1+n%28:02d}","category":"Bank","note":"","author":"kim"}; links[i]={"parts":[{"pot":rid(100+n%42),"amount":500,"kind":"payment" if n%3 else "other","person":"","month":month,"cost":""}]}
        home.today="2031-12-15"; start=time.perf_counter(); view=home.view(year=2031,pot=rid(101)); took=time.perf_counter()-start; self.assertEqual(view["check"]["gap"],0); print(f"\nhousehold account, 5 years, 42 pots, 9000 bookings: {took*1000:.0f} ms"); self.assertLess(took,3)

if __name__=="__main__": unittest.main()
