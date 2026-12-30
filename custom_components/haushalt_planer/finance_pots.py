"""The household account of a finance book: a cost plan, pots that carry on from year to year, and the check against the bank.

Money is integer minor units. Nothing here moves money or adds a second booking: a pot is a purpose for money that is
already on the account, a carry-over is computed and never stored, and a plan never counts as money that has arrived.

Four things stay apart:
- who carries a cost and who pays in (the shares of a cost, per person and month),
- when a bill is due (the due months of a cost),
- what really happened on the account (the entries of the book) and which pots it belongs to (links),
- what the bank says (statements).
"""
from calendar import monthrange
from copy import deepcopy
from datetime import date
import re

from .private_records import day, identifier, integer, require, text

SCHEMA=1
BUFFER="buffer"
MONEY=10**11
SUM=10**13
MODES=("one","equal","fixed","percent")
USES=("due","flex","reserve")
IN_KINDS=("contribution","refund","other")
OUT_KINDS=("payment","chargeback")
LIMITS={"people":21,"pots":200,"costs":300,"versions":60,"due":24,"parts":60,"moves":5000,"statements":1200,"buffer":1200,"log":5000}
AHEAD=360


class Problem(ValueError):
    """Something the person can fix. The code tells the interface what to say."""
    def __init__(self,code,**more):
        super().__init__(code); self.code=code; self.more=more


# ---- Months and cents ------------------------------------------------------------------------------------------------

def number(month):
    month=text(month,7,True); day(month+"-01")
    return int(month[:4])*12+int(month[5:])-1

def name_of(index):
    return f"{index//12:04d}-{index%12+1:02d}"

def spread(total,k):
    """The part of a yearly amount for the k-th month. The first cents come early, so a bill never misses one."""
    return -(-total*k//12)+(-total*(k-1)//12)

def share_out(totals,weights):
    """Split every total by the weights, exact to the cent. Whoever got too little so far gets the next odd cent."""
    whole=sum(weights.values()); credit=dict.fromkeys(weights,0); rows=[]
    for total in totals:
        row={k:total*w//whole for k,w in weights.items()}
        for k,w in weights.items(): credit[k]+=total*w-row[k]*whole
        rest=total-sum(row.values())
        for k in sorted((k for k in weights if weights[k]),key=lambda k:(-credit[k],k))[:rest]: row[k]+=1; credit[k]-=whole
        rows.append(row)
    return rows

def matrix(version):
    """Twelve months, each with the amount per person and pot. The same year always gives the same cents."""
    amount=version["amount"]; yearly=version["kind"]=="year"; shares=version["shares"]
    totals=[spread(amount,k) if yearly else amount for k in range(1,13)]
    if version["mode"]=="fixed": people=[{p:spread(v,k) if yearly else v for p,v in shares.items()} for k in range(1,13)]
    else: people=share_out(totals,shares)
    split={p:share_out([row[p] for row in people],version["pots"]) for p in shares}
    return [{p:split[p][m] for p in shares} for m in range(12)]


class Plan:
    """The cost plan, month by month."""
    def __init__(self,account):
        self.account=account; self.first=number(account["start"]["plan_from"]); self.cache={}; self.months={}; self.spans={}
    def version(self,cost,index):
        if index<self.first: return None
        span=self.spans.get(cost["id"])
        if not span: span=self.spans[cost["id"]]=(number(cost["closed"]) if cost.get("closed") else None,[(number(v["from"]),v) for v in reversed(cost["versions"])])
        if span[0] is not None and index>=span[0]: return None
        for begins,version in span[1]:
            if begins<=index: return version
        return None
    def month(self,cost,index):
        version=self.version(cost,index)
        if not version: return {}
        key=(cost["id"],version["from"])
        if key not in self.cache: self.cache[key]=matrix(version)
        return self.cache[key][index%12]
    def paying(self,index,cost=None):
        """Rows of cost, person, pot and amount that should arrive in this month."""
        return [(c["id"],person,pot,cents) for c in ([cost] if cost else self.account["costs"].values()) for person,pots in self.month(c,index).items() for pot,cents in pots.items() if cents]
    def spending(self,index,cost=None):
        """Rows of cost, pot, date and amount that leave the account in this month. A flexible cost has no date."""
        rows=[]
        for c in ([cost] if cost else self.account["costs"].values()):
            version=self.version(c,index)
            if not version: continue
            if version["use"]=="flex":
                sums={}
                for pots in self.month(c,index).values():
                    for pot,cents in pots.items(): sums[pot]=sums.get(pot,0)+cents
                rows+=[(c["id"],pot,"",cents) for pot,cents in sums.items() if cents]
            elif version["use"]=="due":
                for d in version["due"]:
                    if d["month"]!=index%12+1 or d["year"] not in (0,index//12) or not d["amount"]: continue
                    when=f"{name_of(index)}-{min(d['day'],monthrange(index//12,index%12+1)[1]):02d}" if d["day"] else ""
                    parts={d["pot"]:d["amount"]} if d["pot"] else share_out([d["amount"]],version["pots"])[0]
                    rows+=[(c["id"],pot,when,cents) for pot,cents in parts.items() if cents]
        return rows
    def pot(self,index,pot):
        """What comes in and goes out for one pot in a month. The month is worked out once for all pots."""
        if index not in self.months:
            coming,going={},{}
            for cost,person,p,cents in self.paying(index): coming.setdefault(p,[]).append({"cost":cost,"person":person,"amount":cents})
            for cost,p,when,cents in self.spending(index): going.setdefault(p,[]).append({"cost":cost,"date":when,"amount":-cents})
            self.months[index]=(coming,going)
        coming,going=self.months[index]
        return coming.get(pot,[]),going.get(pot,[])


# ---- What happened -----------------------------------------------------------------------------------------------------

def signed(entry):
    return entry["amount"] if entry["direction"]=="income" else -entry["amount"]

def included(entry,statement):
    """True when the balance of the statement already holds this booking, also on the very same day."""
    return entry["date"]<statement["date"] or entry["date"]==statement["date"] and entry["id"] in statement["included"]

def sound(account,entry,link):
    """An older version may have changed or removed a booking that is assigned. Such a link counts for nothing until it is fixed."""
    if link.get("outside"): return True
    kinds=IN_KINDS if entry["direction"]=="income" else OUT_KINDS
    return entry["status"]=="booked" and sum(p["amount"] for p in link["parts"])<=entry["amount"] and all(p["kind"] in kinds and (p["pot"]==BUFFER or p["pot"] in account["pots"]) for p in link["parts"])

class Book:
    """One pass over the bookings: what every pot got and gave, what has been paid for which month, what belongs nowhere yet."""
    def __init__(self,book):
        self.book=book; account=self.account=book["account"]; start=account["start"]; self.plan=Plan(account)
        self.moves={pot:[] for pot in (*account["pots"],BUFFER)}; self.paid={}; self.settled={}; self.settled_by_cost={}; self.prepaid={}
        self.held={}; self.free=[]; self.broken=[]; self.after=0; self.last=self.latest(); self.since=0
        for entry in book["entries"].values():
            if entry["status"]!="booked": continue
            link=account["links"].get(entry["id"]); inside=included(entry,start)
            if link and not sound(account,entry,link): self.broken.append(entry["id"]); link=None
            if link and link.get("outside"): continue
            if not inside: self.after+=signed(entry)
            if not included(entry,self.last): self.since+=signed(entry)
            sign=1 if entry["direction"]=="income" else -1; rest=entry["amount"]
            for part in (link or {"parts":()})["parts"]:
                rest-=part["amount"]; cents=sign*part["amount"]
                if part["kind"] in ("contribution","chargeback"):
                    key=(part["pot"],part["person"],part["month"]); self.paid[key]=self.paid.get(key,0)+cents
                    if inside: self.prepaid[part["pot"]]=self.prepaid.get(part["pot"],0)+(cents if number(part["month"])>=self.plan.first else 0)
                elif part["kind"]=="payment":
                    key=(part["pot"],part["month"]); self.settled[key]=self.settled.get(key,0)+part["amount"]
                    if part["cost"]:
                        key=(part["cost"],part["pot"],part["month"])
                        self.settled_by_cost[key]=self.settled_by_cost.get(key,0)+part["amount"]
                if inside and part["month"] and number(part["month"])>=self.plan.first:
                    self.held.setdefault(part["pot"],[]).append({**part,"entry":entry["id"],"date":entry["date"],"amount":cents,"note":entry["note"] or entry["category"]})
                if not inside: self.moves[part["pot"]].append({"date":entry["date"],"amount":cents,"entry":entry["id"],"note":entry["note"] or entry["category"],**{k:part[k] for k in ("kind","person","month","cost") if part[k]}})
            if rest and not inside: self.free.append((entry,sign*rest))
        for move in account["moves"].values():
            for pot,cents in ((move["from"],-move["amount"]),(move["to"],move["amount"])):
                if pot in self.moves: self.moves[pot].append({"date":move["date"],"amount":cents,"move":move["id"],"note":move["note"],"other":move["to"] if cents<0 else move["from"]})
        for row in account["buffer"]["rows"].values(): self.moves[BUFFER].append({"date":row["date"],"amount":row["amount"],"buffer":row["id"],"note":row["note"]})
        for rows in self.moves.values(): rows.sort(key=lambda r:(r["date"],r.get("entry") or r.get("move") or r.get("buffer")))
    def latest(self):
        account=self.account
        return max(account["statements"],key=lambda s:s["date"],default=account["start"])
    def opening(self,pot):
        return self.account["buffer"]["opening"] if pot==BUFFER else self.account["pots"][pot]["opening"]
    def balance(self,pot):
        return self.opening(pot)+sum(r["amount"] for r in self.moves[pot])

    def check(self):
        """Bank balance minus every single pot minus the confirmed buffer. A new pot counts by itself, an archived one with a rest as well."""
        account=self.account; start=account["start"]
        pots={pot:self.balance(pot) for pot in account["pots"]}; bank=self.last["balance"]+self.since; buffer=self.balance(BUFFER)
        gap=bank-sum(pots.values())-buffer; free=sum(cents for _,cents in self.free)
        return {"bank":bank,"date":self.last["date"],"stated":self.last["balance"],"since":self.since,"pots":sum(pots.values()),"plus":sum(v for v in pots.values() if v>0),"minus":sum(v for v in pots.values() if v<0),"count":len(pots),
                "buffer":buffer,"gap":gap,"unassigned":free,"unclear":gap-free,"expected":start["balance"]+self.after,"safe":gap==0 and min(pots.values(),default=0)>=0 and buffer>=0 and not self.broken}

    def forecast(self,pot,today,months):
        """Plan and forecast per month. The forecast starts with what is really there and adds only what is still open."""
        now=number(today[:7]); first=min(number(self.account["start"]["date"][:7]),self.plan.first); last=max(months)
        target=self.opening(pot)-self.prepaid.get(pot,0); ahead=self.opening(pot); actual=self.opening(pot); real={}
        for row in self.moves[pot]: real.setdefault(number(row["date"][:7]),[]).append(row)
        rows={}; late=0
        for index in range(first,last+1):
            plan_in,plan_out=self.plan.pot(index,pot); open_in=[]; open_out=[]
            left=self.settled.get((pot,name_of(index)),0)
            for row in plan_out:
                used=min(left,-row["amount"]); left-=used
                if -row["amount"]-used: open_out.append({**row,"amount":row["amount"]+used})
            if index>=now:
                open_people={}
                for row in plan_in: open_people[row["person"]]=open_people.get(row["person"],0)+row["amount"]
                for person,cents in open_people.items():
                    still=cents-self.paid.get((pot,person,name_of(index)),0)
                    if still>0: open_in.append({"person":person,"amount":still})
            elif open_out: late+=sum(r["amount"] for r in open_out if r["date"] or not self.flexible(r["cost"],index))
            done=real.get(index,[]); target+=sum(r["amount"] for r in plan_in)+sum(r["amount"] for r in plan_out)
            actual+=sum(r["amount"] for r in done); ahead+=sum(r["amount"] for r in done)
            expected=[]
            if index>=now: expected=open_in+open_out+([{"late":True,"amount":late}] if index==now and late else []); ahead+=sum(r["amount"] for r in expected)
            if index in months:
                rows[index]={"month":name_of(index),"target":self.line(plan_in+plan_out,target),"actual":self.line(done,actual) if index<=now or done else None,"forecast":self.line(done+expected,ahead)}
        return rows
    def flexible(self,cost,index):
        version=self.plan.version(self.account["costs"][cost],index)
        return bool(version) and version["use"]=="flex"
    @staticmethod
    def line(rows,balance):
        return {"in":sum(r["amount"] for r in rows if r["amount"]>0),"out":-sum(r["amount"] for r in rows if r["amount"]<0),"net":sum(r["amount"] for r in rows),"balance":balance,"rows":rows}

    def course(self,pot,today,year=None):
        """A year of one pot with the carry-over on both sides, or the last twelve months. Computed every time, never stored."""
        now=number(today[:7]); start=number(self.account["start"]["date"][:7])
        if year is None: months=list(range(now-11,now+1))
        else: months=list(range(integer(year,start//12,start//12+AHEAD//12)*12,year*12+12))
        first=min(start,self.plan.first); wanted=[m for m in months if m>=first]; rows=self.forecast(pot,today,{*wanted,months[0]-1,months[-1]}) if wanted else {}
        before=rows.get(months[0]-1); opening=self.opening(pot)
        def carry(kind,row,fallback): return row[kind]["balance"] if row and row[kind] else fallback
        fresh=opening if not before and wanted else None; plan=None if fresh is None else opening-self.prepaid.get(pot,0)
        # A separate statement by contribution month. Reconstruct the carry before
        # included payments, then show each allocation once, keeping the bank ledger intact.
        held=self.held.get(pot,[])
        running=opening-sum(x["amount"] for x in held)
        grouped={}
        for move in [*held,*self.moves[pot]]:
            when=number(move.get("month") or move["date"][:7])
            if when<months[0]: running+=move["amount"]
            elif when<=months[-1]: grouped.setdefault(max(when,first),[]).append(move)
        carry_in=running
        for index in wanted:
            movements=grouped.get(index,[])
            running+=sum(x["amount"] for x in movements)
            rows[index]["allocated"]=self.line(movements,running) if index<=now or movements else None
        end=rows.get(months[-1]); return {"months":[rows[m] for m in wanted],"since":self.account["start"]["date"] if not before and wanted else "",
            "before":{"allocated":carry_in,"target":carry("target",before,plan),"actual":carry("actual",before,fresh),"forecast":carry("forecast",before,fresh)},
            "after":{"allocated":running if months[-1]<=now else None,"target":carry("target",end,None),"actual":carry("actual",end,None),"forecast":carry("forecast",end,None)}}

    def next_due(self,pot,today):
        """The next bill of a pot and whether the money will be there by then."""
        now=number(today[:7]); horizon=set(range(now,now+25)); rows=self.forecast(pot,today,horizon); low=None
        found=None
        for index in sorted(rows):
            line=rows[index]["forecast"]; low=line["balance"] if low is None else min(low,line["balance"])
            due=[r for r in line["rows"] if r.get("cost") and r["amount"]<0 and not r.get("entry") and not self.flexible(r["cost"],index)]
            if due and not found:
                due.sort(key=lambda r:r["date"] or "9"); found={"month":name_of(index),"date":due[0]["date"],"amount":-sum(r["amount"] for r in due),"cost":due[0]["cost"],"after":line["balance"],"covered":line["balance"]>=0}
        short=next((rows[i]["month"] for i in sorted(rows) if rows[i]["forecast"]["balance"]<0),"")
        return found,short

    def people_month(self,index):
        """Per person what should arrive in a month and what has arrived for it, whenever it was booked."""
        due={}; paid={}
        for _,person,_,cents in self.plan.paying(index): due[person]=due.get(person,0)+cents
        for (_,person,month),cents in self.paid.items():
            if month==name_of(index): paid[person]=paid.get(person,0)+cents
        return due,paid

    def open_pots(self,person,index):
        """What one person still owes the pots for a month."""
        due={}
        for cost,who,pot,cents in self.plan.paying(index):
            if who==person: due[pot]=due.get(pot,0)+cents
        return {pot:cents-self.paid.get((pot,person,name_of(index)),0) for pot,cents in due.items() if cents>self.paid.get((pot,person,name_of(index)),0)}


# ---- Reading -----------------------------------------------------------------------------------------------------------

def words(value):
    return set(re.findall(r"[^\W\d_]{3,}",str(value or "").casefold()))

def suggestion(state,entry,rest,today):
    """One clear idea for a booking without a pot, or nothing. It is only ever shown, never applied by itself."""
    account=state.account; index=number(entry["date"][:7]); note=words(entry["note"])
    if entry["direction"]=="income":
        found=[]
        for person in account["people"].values():
            for month in (index,index+1,index-1):
                due=state.open_pots(person["id"],month)
                if due and sum(due.values())==rest: found.append((not words(person["name"])<=note or not words(person["name"]),month!=index,month,person["id"])); break
        found.sort()
        if found and (len(found)==1 or found[0][0]!=found[1][0]): return {"kind":"contribution","person":found[0][3],"month":name_of(found[0][2])}
        return None
    found=[]
    for month in (index,index-1,index+1):
        for cost,pot,when,cents in state.plan.spending(month):
            if not when and state.flexible(cost,month): continue
            open_=cents-state.settled.get((pot,name_of(month)),0)
            if open_==-rest: found.append((not words(account["costs"][cost]["name"])&note,abs(month-index),cost,pot,month))
    found.sort()
    if found and (len(found)==1 or found[0][:2]!=found[1][:2]): return {"kind":"payment","cost":found[0][2],"pot":found[0][3],"month":name_of(found[0][4])}
    # The same text as last time goes where it went last time, if that was one single pot.
    if note:
        same=[l["parts"][0] for i,l in account["links"].items() if not l.get("outside") and len(l["parts"])==1 and l["parts"][0]["kind"]=="payment" and i in state.book["entries"] and words(state.book["entries"][i]["note"])==note]
        if same and len({p["pot"] for p in same})==1: return {"kind":"payment","cost":same[-1]["cost"],"pot":same[-1]["pot"],"month":name_of(index)}
    return None

# What a person earns is kept beside the books, never inside one: a book travels to everybody it is shared with, and
# 0.92.1 hands over parts of it that it does not know.
def incomes(data): return data.get("account_income",{})
def income_of(data,rid,user): return deepcopy(incomes(data).get(rid,{}).get(user))

def change_income(data,rid,p,user):
    if p.get("monthly") is None:
        rows=incomes(data).get(rid,{}); gone=rows.pop(user,None) is not None; forget(data); return gone
    extra=p.get("extra") or {}
    if not isinstance(extra,dict) or len(extra)>60: raise ValueError("Invalid income")
    row={"monthly":cents(p["monthly"],0,MONEY),"extra":{name_of(number(k)):cents(v,0,MONEY) for k,v in extra.items()}}
    if income_of(data,rid,user)==row: return False
    data.setdefault("account_income",{}).setdefault(rid,{})[user]=row; return True

def forget(data):
    """Drop the income of people who left a book, and of books without a household account."""
    for rid,rows in list(incomes(data).items()):
        book=data.get("books",{}).get(rid)
        for user in list(rows):
            if not book or not book.get("account") or user not in (book["owner"],*book.get("members",[])): del rows[user]
        if not rows: del data["account_income"][rid]
    if not incomes(data): data.pop("account_income",None)

def own_income(mine,month):
    return None if not mine else {**deepcopy(mine),"month":mine["monthly"]+mine["extra"].get(month,0)}

def overview(account,state,today,year):
    """The cost plan of a year: every cost with its months and people, and per person what to pay in."""
    base=year*12; costs=[]; people={p:{"months":[0]*12,"paid":[0]*12} for p in account["people"]}; totals={"in":[0]*12,"out":[0]*12}
    for cost in account["costs"].values():
        months=[0]*12; shares={}; out=[0]*12
        for m in range(12):
            for _,person,_,cents in state.plan.paying(base+m,cost):
                months[m]+=cents; shares.setdefault(person,[0]*12)[m]+=cents; people[person]["months"][m]+=cents
            for _,_,_,cents in state.plan.spending(base+m,cost): out[m]+=cents
        totals["in"]=[a+b for a,b in zip(totals["in"],months)]; totals["out"]=[a+b for a,b in zip(totals["out"],out)]
        costs.append({**deepcopy(cost),"months":months,"people":shares,"out":out,"total":sum(months),"spent":sum(out)})
    for (_,person,month),cents in state.paid.items():
        if number(month)//12==year and person in people: people[person]["paid"][number(month)%12]+=cents
    now=number(today[:7])
    return {"year":year,"costs":costs,"totals":totals,"people":[{"id":p,**row,"total":sum(row["months"]),"paid_total":sum(row["paid"]),"now":row["months"][now%12] if now//12==year else 0} for p,row in people.items()]}

def reserve_groups(account,pots):
    """Group each actual pot balance exactly once, including a nonempty archived pot."""
    hints={}
    for cost in account["costs"].values():
        if not cost.get("category"): continue
        category=cost["category"]
        for version in cost["versions"]:
            for pot in version["pots"]:
                hints.setdefault(pot,{})[category.casefold()]=category
    groups={}
    for pot in pots:
        if pot["archived"] and not pot["balance"]: continue
        options=hints.get(pot["id"],{})
        category=pot.get("category") or (next(iter(options.values())) if len(options)==1 else "")
        group=groups.setdefault(category.casefold(),{"category":category,"balance":0,"pots":[]})
        group["balance"]+=pot["balance"]
        group["pots"].append({"id":pot["id"],"name":pot["name"],"balance":pot["balance"]})
    return sorted(groups.values(),key=lambda g:(not bool(g["category"]),g["category"].casefold()))

def summary(book,month):
    state=Book(book)
    first=state.account["start"]["plan_from"]
    last=name_of((number(state.account["start"]["date"][:7])//12+AHEAD//12)*12+11)
    target=min(last,max(month,first))
    selected=month_overview(state,month+"-01")
    start=number(target)
    next_month=next((name_of(i) for i in (start,start+1) if name_of(i)<=last and
                     any(state.open_pots(who,i) for who in state.account["people"])),"")
    return {"bank":state.last["balance"]+state.since,"date":state.last["date"],"target":target,"first":first,
            "due":selected["due"],"paid":selected["paid"],"expenses":selected["expenses"],"next":next_month}


def month_overview(state,today):
    """The current month's plan, not a balance or a second set of bookings."""
    index=number(today[:7]); due,paid=state.people_month(index)
    people=[{"id":person,"due":due.get(person,0),"paid":paid.get(person,0),
             "open":sum(state.open_pots(person,index).values())}
            for person in state.account["people"] if due.get(person) or paid.get(person)]
    spending=state.plan.spending(index)
    # Settled money is counted exactly once per pot and target month.
    open_by_pot={}
    for _,pot,_,amount in spending:
        open_by_pot[pot]=open_by_pot.get(pot,0)+amount
    remaining=sum(max(0,n-state.settled.get((pot,today[:7]),0)) for pot,n in open_by_pot.items())
    # A payment attributed to a different cost in the same pot is not evidence
    # that this bill was paid. Allocate explicitly assigned receipts earliest-first.
    # Unassigned payments still affect the pot forecast, but not individual bill rows.
    dates={}; assigned=dict(state.settled_by_cost)
    for cost,pot,when,n in sorted(spending,key=lambda r:(r[2] or "9999",r[0],r[1])):
        if not when: continue
        key=(cost,pot,today[:7])
        matched=min(n,assigned.get(key,0)); assigned[key]=assigned.get(key,0)-matched
        row=dates.setdefault((cost,when),{"id":cost,"date":when,"amount":0,"assigned":0})
        row["amount"]+=n; row["assigned"]+=matched
    upcoming=[{**row,"remaining":row["amount"]-row["assigned"]} for row in dates.values()]
    net=sum(signed(e) for e in state.book["entries"].values()
            if e["status"]=="booked" and e["date"][:7]==today[:7] and not state.account["links"].get(e["id"],{}).get("outside"))
    expenses=sum(n for (_,month),n in state.settled.items() if month==today[:7])
    return {"month":today[:7],"expenses":expenses,"booked_net":net,"people":people,"due":sum(x["due"] for x in people),
            "paid":sum(x["paid"] for x in people),"open":sum(x["open"] for x in people),
            "planned_out":sum(n for *_,n in spending),"remaining_out":remaining,
            "upcoming":sorted(upcoming,key=lambda x:(x["date"],x["id"]))}

def view(book,user,payload,now,income=None):
    """Everything the three pages show. No other part of the household ever gets to see any of it."""
    account=book.get("account"); today=now.date().isoformat()
    wanted=day(payload["day"]) if payload.get("day") else ""
    on_day=[{k:e[k] for k in ("id","date","amount","direction","note","category")} for e in book["entries"].values() if e["status"]=="booked" and e["date"]==wanted][:200]
    if not account: return {"ready":False,"today":today,"on_day":on_day,"entries":len(book["entries"])}
    start=account["start"]
    selected=name_of(number(payload.get("month",today[:7])))
    selected=max(start["date"][:7],selected)
    integer(number(selected)//12,number(start["date"][:7])//12,number(start["date"][:7])//12+AHEAD//12)
    state=Book(book); year=integer(payload.get("year",now.year),number(start["date"][:7])//12,number(start["date"][:7])//12+AHEAD//12)
    pots=[]
    for pot in account["pots"].values():
        due,short=state.next_due(pot["id"],today); pots.append({**pot,"balance":state.balance(pot["id"]),"due":due,"short":short,"used":bool(state.moves[pot["id"]])})
    me=next((p["id"] for p in account["people"].values() if p["user"]==user),"")
    names={p["user"]:p["name"] for p in account["people"].values() if p["user"]}
    def entry(e,rest=None): return {**{k:e[k] for k in ("id","date","amount","direction","note","category")},**({"rest":rest,"idea":suggestion(state,e,rest,today)} if rest is not None else {})}
    free=sorted(state.free,key=lambda x:(x[0]["date"],x[0]["id"]),reverse=True)
    linked=[{"entry":entry(book["entries"][i]),"parts":link.get("parts",[]),"outside":bool(link.get("outside")),"held":included(book["entries"][i],start)} for i,link in account["links"].items() if i in book["entries"]]
    linked.sort(key=lambda x:(x["entry"]["date"],x["entry"]["id"]),reverse=True)
    result={"ready":True,"today":today,"start":deepcopy(start),"closed_until":account["closed_until"],"me":me,"plan":overview(account,state,today,year),
            "month_overview":month_overview(state,selected+"-01"),"reserve_groups":reserve_groups(account,pots),"people":[{**{k:v for k,v in p.items() if k!="user"},"mine":p["user"]==user,"taken":bool(p["user"])} for p in account["people"].values()],"pots":pots,
            "check":{**state.check(),"free":[entry(e,r) for e,r in free[:100]],"free_count":len(free),"broken":[entry(book["entries"][i]) for i in state.broken][:100],"statements":deepcopy(sorted(account["statements"],key=lambda s:s["date"],reverse=True))[:60]},"on_day":on_day,
            "linked":linked[:100],"linked_count":len(linked),"planned":[entry(e) for e in sorted(book["entries"].values(),key=lambda e:e["date"]) if e["status"]=="planned"][:200],
            "moves":deepcopy(sorted(account["moves"].values(),key=lambda m:(m["date"],m["id"]),reverse=True))[:100],"buffer":{**deepcopy(account["buffer"]),"rows":sorted(deepcopy(list(account["buffer"]["rows"].values())),key=lambda r:r["date"],reverse=True)[:100]},
            "log":[{**{k:v for k,v in row.items() if k!="by"},"by":names.get(row["by"],"")} for row in reversed(account["log"][-200:])],"income":own_income(income,today[:7])}
    if me:
        due,_=state.people_month(number(today[:7])); result["mine"]=due.get(me,0)
    if payload.get("pot"):
        pot=payload["pot"]
        if pot!=BUFFER and pot not in account["pots"]: raise Problem("pot")
        result["pot"]={"id":pot,"year":None if payload.get("span")=="last" else year,**state.course(pot,today,None if payload.get("span")=="last" else year)}
    if payload.get("open"):
        wanted=payload["open"]; result["open"]=state.open_pots(wanted["person"],number(wanted["month"]))
    if payload.get("preview"): result["preview"]=preview(book,payload["preview"],user,now)
    return result

def preview(book,payload,user,now):
    """What a change would do per person and month, without saving anything."""
    today=now.date().isoformat(); copy={**book,"account":deepcopy(book["account"]),"entries":dict(book["entries"])}
    apply(copy,{**payload,"reason":payload.get("reason") or "?"},user,now)
    first=max(number(payload["from"]) if payload.get("from") else number(today[:7]),number(book["account"]["start"]["plan_from"])); old,new=Book(book),Book(copy); months=[]
    for index in range(first,first+12):
        a,_=old.people_month(index); b,_=new.people_month(index); months.append({"month":name_of(index),"before":a,"after":b})
    people=sorted({p for m in months for p in (*m["before"],*m["after"])}); hints=[]
    for pot in copy["account"]["pots"].values():
        _,was=old.next_due(pot["id"],today) if pot["id"] in book["account"]["pots"] else (None,""); _,short=new.next_due(pot["id"],today)
        if short: hints.append({"kind":"short","pot":pot["id"],"name":pot["name"],"month":short,"new":short!=was})
    cost=copy["account"]["costs"].get(payload.get("id"))
    if cost and cost["versions"]:
        paid=sum(c for i in range(first,first+12) for *_,c in new.plan.paying(i,cost)); used=sum(c for i in range(first,first+12) for *_,c in new.plan.spending(i,cost))
        if new.plan.version(cost,first) and new.plan.version(cost,first)["use"]=="due" and paid!=used: hints.append({"kind":"uneven","in":paid,"out":used})
    return {"months":months,"people":[{"id":p,"before":sum(m["before"].get(p,0) for m in months),"after":sum(m["after"].get(p,0) for m in months)} for p in people],"hints":hints}


# ---- Checking what comes in ----------------------------------------------------------------------------------------------

def cents(value,low,high,code="amount"):
    """An empty field is a question, never a zero."""
    if value is None or value=="": raise Problem(code)
    return integer(value,low,high)

def clean_version(p,people,pots):
    kind,mode,use=p.get("kind"),p.get("mode"),p.get("use")
    if kind not in ("year","month") or mode not in MODES or use not in USES: raise ValueError("Invalid cost")
    amount=cents(p.get("amount"),0,MONEY)
    if not amount and p.get("zero") is not True: raise Problem("zero")
    shares=p.get("shares")
    if not isinstance(shares,dict) or not 1<=len(shares)<=LIMITS["people"] or not set(shares)<=set(people): raise Problem("people")
    if mode=="one":
        if len(shares)!=1: raise Problem("people")
        shares=dict.fromkeys(shares,1)
    elif mode=="equal": shares=dict.fromkeys(sorted(shares),1)
    else:
        shares={k:cents(shares[k],0,10000 if mode=="percent" else MONEY,"shares") for k in sorted(shares)}
        if sum(shares.values())!=(10000 if mode=="percent" else amount): raise Problem("shares")
    split=p.get("pots")
    if not isinstance(split,dict) or not 1<=len(split)<=20 or not set(split)<=set(pots): raise Problem("pots")
    split={k:integer(split[k],1,MONEY) for k in sorted(split)}
    if len(split)==1: split=dict.fromkeys(split,1)
    elif amount and sum(split.values())!=amount: raise Problem("pots")
    due=[]; rows=p.get("due") or []
    if not isinstance(rows,list) or len(rows)>LIMITS["due"]: raise ValueError("Invalid due dates")
    if use=="due":
        if not rows: raise Problem("due")
        for row in rows:
            pot=row.get("pot") or ""
            if pot and pot not in split: raise Problem("pots")
            due.append({"year":integer(row["year"],1900,2200) if row.get("year") else 0,"month":integer(row.get("month"),1,12),"day":integer(row.get("day",0),0,31),"amount":cents(row.get("amount"),1,MONEY,"due_amount"),"pot":pot})
        due.sort(key=lambda d:(d["year"],d["month"],d["day"],d["pot"]))
    start=name_of(number(p.get("from")))
    return {"from":start,"kind":kind,"amount":amount,"mode":mode,"shares":shares,"use":use,"due":due,"pots":split}

def clean_part(p,entry,account):
    kinds=IN_KINDS if entry["direction"]=="income" else OUT_KINDS; kind=p.get("kind") or kinds[0]; pot=p.get("pot")
    if kind not in kinds: raise ValueError("Invalid kind")
    if pot!=BUFFER and pot not in account["pots"]: raise Problem("pot")
    person,cost=p.get("person") or "",p.get("cost") or ""
    if kind in ("contribution","chargeback") and pot!=BUFFER and not person: raise Problem("people")
    if person and person not in account["people"] or cost and cost not in account["costs"]: raise ValueError("Unknown reference")
    return {"pot":pot,"amount":cents(p.get("amount"),1,entry["amount"]),"kind":kind,"person":person,"month":name_of(number(p.get("month") or entry["date"][:7])),"cost":cost}

def clean_statement(p,book,first=""):
    when=day(p.get("date")); ids=p.get("included",[])
    if first and when<first: raise Problem("before_start")
    same={e["id"] for e in book["entries"].values() if e["date"]==when and e["status"]=="booked"}
    if not isinstance(ids,list) or not set(ids)<=same: raise ValueError("Unknown booking")
    return {"date":when,"balance":cents(p.get("balance"),-SUM,SUM,"balance"),"included":sorted(set(ids))}

def fresh(rows,rid,limit):
    if identifier(rid) in rows: return False
    if len(rows)>=LIMITS[limit]: raise Problem("limit")
    return True


# ---- Changing ------------------------------------------------------------------------------------------------------------

def note_down(account,now,user,what,name,reason="",old=None,new=None):
    account["log"].append({"at":now.isoformat(timespec="seconds"),"by":user,"what":what,"name":name,"reason":reason,"old":deepcopy(old),"new":deepcopy(new)})
    del account["log"][:-LIMITS["log"]]

def reason_for(account,months,p,past=None):
    """A closed month, or a plan that already applied, only changes with a reason. The reason stays in the history."""
    reason=text(p.get("reason") or "",200)
    if not reason and account["closed_until"] and any(m<=account["closed_until"] for m in months): raise Problem("closed",month=account["closed_until"])
    if not reason and past and any(m<past for m in months): raise Problem("reason")
    return reason

def setup(book,p,user,now):
    """The first setup in one go: nothing is saved before all of it fits, and stopping leaves nothing behind."""
    if book.get("account"): raise Problem("exists")
    start={**clean_statement(p.get("start") or {},book)}; start["plan_from"]=name_of(number(p["start"].get("plan_from")))
    if start["plan_from"]<start["date"][:7]: raise Problem("plan_from")
    account={"schema":SCHEMA,"start":start,"people":{},"pots":{},"costs":{},"links":{},"moves":{},"buffer":{"opening":cents(p.get("buffer",0),-SUM,SUM),"rows":{}},"statements":[],"closed_until":"","log":[]}
    for group in ("people","pots","costs"):
        if not isinstance(p.get(group),list): raise ValueError("Invalid setup")
    if not p["people"] or not p["pots"]: raise Problem("people" if not p["people"] else "pots")
    for row in p["people"]: change_person(account,{**row,"action":"person"},user,now,True)
    for row in p["pots"]: change_pot(account,{**row,"action":"pot"},user,now,True)
    for row in p["costs"]: change_cost(account,{**row,"action":"cost"},user,now,True)
    if sum(x["opening"] for x in account["pots"].values())+account["buffer"]["opening"]!=start["balance"] and p.get("difference") is not True: raise Problem("control",difference=start["balance"]-account["buffer"]["opening"]-sum(x["opening"] for x in account["pots"].values()))
    note_down(account,now,user,"setup",start["date"],new={"balance":start["balance"],"pots":len(account["pots"])}); book["account"]=account
    return True

def change_person(account,p,user,now,silent=False):
    rows=account["people"]; rid=identifier(p.get("id")); name=text(p.get("name"),60,True); old=rows.get(rid)
    if not old and not fresh(rows,rid,"people"): return False
    if any(x["id"]!=rid and x["name"].casefold()==name.casefold() for x in rows.values()): raise Problem("name")
    mine=p.get("mine"); who=(old or {}).get("user","")
    if mine is True:
        if who and who!=user: raise Problem("taken")
        for x in rows.values(): x["user"]="" if x["user"]==user else x["user"]
        who=user
    elif mine is False and who==user: who=""
    row={"id":rid,"name":name,"user":who,"until":(old or {}).get("until","")}
    if old==row and mine is None: return False
    if old and old["name"]!=name: note_down(account,now,user,"person",name,old=old["name"],new=name)
    rows[rid]=row
    return True

def leave(account,p,user,now):
    """Somebody stops paying in from a month on. Earlier months keep their shares, the others take over from then."""
    person=account["people"].get(p.get("id")); index=number(p.get("from")); month=name_of(index)
    if not person: raise Problem("people")
    reason=reason_for(account,[month],p,now.date().isoformat()[:7]); plan=Plan(account); touched=[]
    for cost in account["costs"].values():
        starts=[v for v in cost["versions"] if v["from"]>month]; current=plan.version(cost,max(index,plan.first)) or next(iter(cost["versions"]),None)
        for version in ([{**current,"from":month}] if current and current["from"]<=month else [])+starts:
            if person["id"] not in version["shares"] or cost.get("closed") and cost["closed"]<=version["from"]: continue
            rest={k:v for k,v in version["shares"].items() if k!=person["id"]}; mode=version["mode"]
            if not rest or not sum(rest.values()):
                takes=p.get("takes_over")
                if takes not in account["people"] or takes==person["id"]: raise Problem("takes_over",cost=cost["name"])
                rest={takes:1}; mode="one"
            elif mode in ("fixed","percent"):
                whole=version["amount"] if mode=="fixed" else 10000; rest=share_out([whole],rest)[0]
            put_version(cost,{**deepcopy(version),"shares":rest,"mode":mode}); touched.append(cost["name"])
    note_down(account,now,user,"leave",person["name"],reason,old="",new={"from":month,"costs":touched}); person["until"]=month
    return True

def change_pot(account,p,user,now,silent=False):
    rows=account["pots"]; rid=identifier(p.get("id")); name=text(p.get("name"),80,True); old=rows.get(rid)
    if any(x["id"]!=rid and x["name"].casefold()==name.casefold() and not x["archived"] for x in rows.values()): raise Problem("name")
    if old:
        category=text(p.get("category",old.get("category","")),80)
        if old["name"]==name and old.get("category","")==category: return False
        if old["name"]!=name: note_down(account,now,user,"pot",name,old=old["name"],new=name)
        if old.get("category","")!=category: note_down(account,now,user,"pot_category",name,old=old.get("category",""),new=category)
        old["name"]=name; old["category"]=category
        return True
    if not fresh(rows,rid,"pots"): return False
    opening=cents(p.get("opening",0),-SUM,SUM,"opening")
    if opening and not silent: raise Problem("opening")
    rows[rid]={"id":rid,"name":name,"category":text(p.get("category",""),80),"opening":opening,"archived":""}
    return True

def put_version(cost,version):
    cost["versions"]=sorted([v for v in cost["versions"] if v["from"]!=version["from"]]+[version],key=lambda v:v["from"])
    if len(cost["versions"])>LIMITS["versions"]: raise Problem("limit")

def change_cost(account,p,user,now,silent=False):
    rows=account["costs"]; rid=identifier(p.get("id")); name=text(p.get("name"),80,True); old=rows.get(rid)
    for row in p.get("new_pots") or []: change_pot(account,{"id":row.get("id"),"name":row.get("name"),"category":p.get("category","")},user,now)
    open_pots=[k for k,v in account["pots"].items() if not v["archived"]]; version=clean_version(p,account["people"],open_pots)
    for person in version["shares"]:
        until=account["people"][person]["until"]
        if until and version["from"]>=until: raise Problem("left",name=account["people"][person]["name"])
    if any(x["id"]!=rid and x["name"].casefold()==name.casefold() and not x["closed"] for x in rows.values()): raise Problem("name")
    details={"id":rid,"name":name,"category":text(p.get("category",""),80),"note":text(p.get("note",""),500)}
    if not old:
        if not fresh(rows,rid,"costs"): return False
        reason=reason_for(account,[version["from"]],p) if not silent else ""
        rows[rid]={**details,"closed":"","versions":[version]}
        if not silent: note_down(account,now,user,"cost",name,reason,new=version)
        return True
    before=next((v for v in reversed(old["versions"]) if v["from"]<=version["from"]),None); same=before and {**before,"from":""}=={**version,"from":""}
    if same and all(old[k]==details[k] for k in details): return False
    if not same:
        reason=reason_for(account,[version["from"]],p,now.date().isoformat()[:7]); note_down(account,now,user,"cost",name,reason,old=before,new=version); put_version(old,version)
    elif old["name"]!=name: note_down(account,now,user,"cost_name",name,old=old["name"],new=name)
    old.update(details)
    return True

def distribute(state,person,month,limit):
    """A payment of one person for one month goes to the pots as planned, exact to the cent."""
    open_=state.open_pots(person,number(month))
    if not open_: raise Problem("already_paid" if state.people_month(number(month))[0].get(person) else "nothing_due")
    amount=min(limit,sum(open_.values())); parts=share_out([amount],open_)[0]
    return [{"pot":pot,"amount":value,"kind":"contribution","person":person,"month":month,"cost":""} for pot,value in parts.items() if value]

def give_back(state,entry,person,month):
    """A returned payment leaves the pots the same way it came in."""
    paid={pot:cents for (pot,who,when),cents in state.paid.items() if (who,when)==(person,month) and cents>0}
    if entry["amount"]>sum(paid.values()): raise Problem("not_paid")
    return [{"pot":pot,"amount":value,"kind":"chargeback","person":person,"month":month,"cost":""} for pot,value in share_out([entry["amount"]],paid)[0].items() if value]

def change_link(book,p,user,now,entry):
    account=book["account"]; old=account["links"].get(entry["id"])
    if entry["status"]!="booked": raise Problem("planned")
    if old and p.get("replace") is not True: raise Problem("linked")
    if old: account["links"].pop(entry["id"])
    if p.get("outside") is True: link={"outside":True,"parts":[]}
    elif p.get("auto") is True:
        if p.get("person") not in account["people"]: raise Problem("people")
        month=name_of(number(p.get("month"))); link={"parts":distribute(Book(book),p["person"],month,entry["amount"]) if entry["direction"]=="income" else give_back(Book(book),entry,p["person"],month)}
    else:
        rows=p.get("parts")
        if not isinstance(rows,list) or not 1<=len(rows)<=LIMITS["parts"]: raise ValueError("Invalid parts")
        link={"parts":[clean_part(r,entry,account) for r in rows]}
        if sum(r["amount"] for r in link["parts"])>entry["amount"]: raise Problem("too_much")
        if p.get("again") is not True:
            state=Book(book)
            for part in link["parts"]:
                if part["kind"]=="contribution" and part["pot"]!=BUFFER:
                    due=sum(c for _,who,pot,c in state.plan.paying(number(part["month"])) if (who,pot)==(part["person"],part["pot"]))
                    if due and state.paid.get((part["pot"],part["person"],part["month"]),0)>=due: raise Problem("already_paid")
    months=[entry["date"][:7]]; reason=reason_for(account,months,p)
    planned=p.get("planned")
    if planned:
        row=book["entries"].get(identifier(planned))
        if not row or row["status"]!="planned" or row["direction"]!=entry["direction"]: raise Problem("planned_gone")
        link["planned"]={k:row[k] for k in ("id","date","amount","category","note")}; del book["entries"][planned]
    elif old and old.get("planned"): link["planned"]=old["planned"]
    account["links"][entry["id"]]=link
    if old or reason: note_down(account,now,user,"link",entry["note"] or entry["category"],reason,old=(old or {}).get("parts"),new=link["parts"])
    return True

def apply(book,p,user,now):
    action=p.get("action"); today=now.date().isoformat()
    if action=="setup": return setup(book,p,user,now)
    account=book.get("account")
    if not account: raise Problem("missing")
    if action=="person": return change_person(account,p,user,now)
    if action=="leave": return leave(account,p,user,now)
    if action=="pot": return change_pot(account,p,user,now)
    if action=="cost": return change_cost(account,p,user,now)
    if action=="opening":
        pot=account["buffer"] if p.get("id")==BUFFER else account["pots"].get(p.get("id"))
        if not pot: raise Problem("pot")
        value=cents(p.get("opening"),-SUM,SUM,"opening"); reason=text(p.get("reason") or "",200)
        if value==pot["opening"]: return False
        if not reason: raise Problem("reason")
        note_down(account,now,user,"opening",pot.get("name",""),reason,old=pot["opening"],new=value); pot["opening"]=value
        return True
    if action=="archive":
        pot=account["pots"].get(p.get("id")); on=p.get("on")
        if not pot or type(on) is not bool: raise Problem("pot")
        if bool(pot["archived"])==on: return False
        month=number(today[:7]); plan=Plan(account)
        if on and any(pot["id"] in v["pots"] for c in account["costs"].values() for v in [plan.version(c,max(month,plan.first)),*(x for x in c["versions"] if number(x["from"])>month and not (c["closed"] and c["closed"]<=x["from"]))] if v): raise Problem("pot_in_use")
        pot["archived"]=today if on else ""; note_down(account,now,user,"archive" if on else "unarchive",pot["name"])
        return True
    if action=="pot_delete":
        pot=account["pots"].get(p.get("id"))
        if not pot: raise Problem("pot")
        used=pot["opening"] or any(pot["id"] in v["pots"] for c in account["costs"].values() for v in c["versions"]) or any(x["pot"]==pot["id"] for l in account["links"].values() for x in l["parts"]) or any(pot["id"] in (m["from"],m["to"]) for m in account["moves"].values())
        if used: raise Problem("pot_has_history")
        del account["pots"][pot["id"]]
        return True
    if action=="cost_close":
        cost=account["costs"].get(p.get("id"))
        if not cost: raise ValueError("Unknown cost")
        month=name_of(number(p["from"])) if p.get("from") else ""
        if cost["closed"]==month: return False
        reason=reason_for(account,[x for x in (month,cost["closed"]) if x],p,today[:7]); note_down(account,now,user,"cost_close" if month else "cost_open",cost["name"],reason,old=cost["closed"],new=month); cost["closed"]=month
        return True
    if action=="cost_delete":
        cost=account["costs"].get(p.get("id"))
        if not cost or p.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        if any(x["cost"]==cost["id"] for l in account["links"].values() for x in l["parts"]): raise Problem("cost_has_history")
        reason=reason_for(account,[cost["versions"][0]["from"]],p,today[:7]); note_down(account,now,user,"cost_delete",cost["name"],reason,old=cost["versions"][-1]); del account["costs"][cost["id"]]
        return True
    if action=="book_contributions":
        # The existing revision/copy transaction covers the entire group. This never transfers money.
        # Only the owner may bulk-confirm other people's contributions; use the existing single form otherwise.
        if book["owner"]!=user: raise PermissionError("Owner required")
        if p.get("confirmation")!="RECEIVED": raise ValueError("Confirmation required")
        rows=p.get("rows")
        if not isinstance(rows,list) or not 1<=len(rows)<=LIMITS["people"]: raise ValueError("Invalid contribution group")
        month=name_of(number(p.get("month")))
        people=set(); used=set()
        for row in rows:
            if not isinstance(row,dict): raise ValueError("Invalid contribution")
            person=row.get("person")
            if person not in account["people"] or person in people: raise Problem("people")
            people.add(person)
            amount=cents(row.get("amount"),1,MONEY)
            state=Book(book); left=sum(state.open_pots(person,number(month)).values())
            if not left: raise Problem("already_paid")
            if amount>left: raise Problem("too_much")
            if row.get("entry"):
                rid=identifier(row["entry"])
                old=book["entries"].get(rid)
                if rid in used or not old or old["direction"]!="income" or old["status"]!="booked" or old["amount"]!=amount or rid in account["links"]:
                    raise Problem("booking_gone")
                if old["date"]>today: raise Problem("future")
                # Only a genuinely unassigned transaction in the account's free
                # list can be used by this bulk workflow. Earlier opening-balance
                # transactions need the explicit single-booking assignment flow.
                if not any(e["id"]==rid and rest==amount for e,rest in state.free):
                    raise Problem("booking_gone")
                used.add(rid)
                change_link(book,{"person":person,"month":month,"auto":True,"reason":p.get("reason","")},user,now,old)
            else:
                rid=identifier(row.get("id")); when=day(row.get("date"))
                if rid in book["entries"] or rid in used: raise Problem("changed")
                if when<account["start"]["date"]: raise Problem("before_start")
                if when>today: raise Problem("future")
                # A plausible already imported credit must be explicitly assigned, not duplicated.
                if any(e["direction"]=="income" and e["date"]<=today and rest==amount and abs((date.fromisoformat(e["date"])-date.fromisoformat(when)).days)<=5 for e,rest in state.free):
                    raise Problem("match_exists")
                used.add(rid)
                apply(book,{"action":"book","id":rid,"direction":"income","amount":amount,"date":when,
                            "category":text(p.get("category") or "Household contribution",80,True),
                            "person":person,"month":month,"auto":True,"reason":p.get("reason","")},user,now)
        return True
    if action=="book":
        rid=identifier(p.get("id"))
        if rid in book["entries"]: return False
        if len(book["entries"])>=10000: raise Problem("entries_full")
        if p.get("direction") not in ("income","expense"): raise ValueError("Invalid booking")
        entry={"id":rid,"amount":cents(p.get("amount"),1,MONEY),"direction":p["direction"],"status":"booked","date":day(p.get("date")),"category":text(p.get("category"),80,True),"note":text(p.get("note",""),1000),"author":user}
        if entry["date"]>today: raise Problem("future")
        book["entries"][rid]=entry
        return change_link(book,p,user,now,entry)
    if action=="link":
        entry=book["entries"].get(identifier(p.get("entry")))
        if not entry: raise Problem("booking_gone")
        return change_link(book,p,user,now,entry)
    if action=="unlink":
        rid=identifier(p.get("entry")); link=account["links"].get(rid); entry=book["entries"].get(rid)
        if not link: raise Problem("booking_gone")
        reason=reason_for(account,[entry["date"][:7]] if entry else [],p); del account["links"][rid]; back=link.get("planned")
        if entry and back and back["id"] not in book["entries"]: book["entries"][back["id"]]={**back,"direction":entry["direction"],"status":"planned","author":user}
        note_down(account,now,user,"unlink",(entry or {}).get("note") or (entry or {}).get("category",""),reason,old=link["parts"])
        return True
    if action=="move":
        rid=identifier(p.get("id"))
        if not fresh(account["moves"],rid,"moves"): return False
        source,target=p.get("from"),p.get("to"); when=day(p.get("date"))
        if source==target or any(x!=BUFFER and x not in account["pots"] for x in (source,target)): raise Problem("pot")
        if when>today: raise Problem("future")
        if when<account["start"]["date"]: raise Problem("before_start")
        reason_for(account,[when[:7]],p); account["moves"][rid]={"id":rid,"from":source,"to":target,"amount":cents(p.get("amount"),1,MONEY),"date":when,"note":text(p.get("note",""),200)}
        return True
    if action=="unmove":
        move=account["moves"].get(identifier(p.get("id")))
        if not move: raise Problem("booking_gone")
        reason=reason_for(account,[move["date"][:7]],p); note_down(account,now,user,"unmove",move["note"],reason,old=move); del account["moves"][move["id"]]
        return True
    if action=="statement":
        row=clean_statement(p,book,account["start"]["date"])
        if row["date"]>today: raise Problem("future")
        reason=reason_for(account,[row["date"][:7]],p); old=next((s for s in account["statements"] if s["date"]==row["date"]),None)
        if old and {k:old[k] for k in row}==row: return False
        if old and not reason: raise Problem("reason")
        if not old and len(account["statements"])>=LIMITS["statements"]: raise Problem("limit")
        # What the bookings say up to that day stays with the statement, so an old deviation can still be seen later.
        said=account["start"]["balance"]+sum(signed(e) for e in book["entries"].values() if e["status"]=="booked" and not included(e,account["start"]) and included(e,row) and not account["links"].get(e["id"],{}).get("outside"))
        account["statements"]=[s for s in account["statements"] if s is not old]+[{**row,"expected":said}]
        note_down(account,now,user,"statement",row["date"],reason,old=old and old["balance"],new=row["balance"])
        return True
    if action=="statement_delete":
        old=next((s for s in account["statements"] if s["date"]==p.get("date")),None); reason=text(p.get("reason") or "",200)
        if not old: raise Problem("booking_gone")
        if not reason: raise Problem("reason")
        account["statements"].remove(old); note_down(account,now,user,"statement_delete",old["date"],reason,old=old["balance"])
        return True
    if action=="buffer":
        rid=identifier(p.get("id")); rows=account["buffer"]["rows"]
        if not fresh(rows,rid,"buffer"): return False
        amount=cents(p.get("amount"),-SUM,SUM); unclear=Book(book).check()["unclear"]
        if not amount or amount!=unclear: raise Problem("changed")
        rows[rid]={"id":rid,"date":today,"amount":amount,"note":text(p.get("note",""),200)}; note_down(account,now,user,"buffer","",text(p.get("note",""),200),new=amount)
        return True
    if action=="buffer_delete":
        row=account["buffer"]["rows"].get(p.get("id")); reason=text(p.get("reason") or "",200)
        if not row: raise Problem("booking_gone")
        if not reason: raise Problem("reason")
        del account["buffer"]["rows"][row["id"]]; note_down(account,now,user,"buffer_delete","",reason,old=row["amount"])
        return True
    if action=="close":
        month=name_of(number(p["month"])) if p.get("month") else ""; reason=text(p.get("reason") or "",200)
        if month and month>=today[:7]: raise Problem("month_running")
        if month==account["closed_until"]: return False
        if month<account["closed_until"] and not reason: raise Problem("reason")
        note_down(account,now,user,"close" if month>account["closed_until"] else "reopen",month,reason,old=account["closed_until"],new=month); account["closed_until"]=month
        return True
    if action=="remove":
        if book["owner"]!=user: raise PermissionError("Owner required")
        if p.get("confirmation")!="DELETE": raise ValueError("Confirmation required")
        del book["account"]
        return True
    raise ValueError("Unknown account action")

def change(data,p,user,now):
    book=require(data.get("books",{}),p.get("book_id"),user)
    if integer(p.get("revision"),0,10**9)!=book["revision"]: raise Problem("reload")
    if p.get("action")=="income":
        if not book.get("account"): raise Problem("missing")
        if not change_income(data,book["id"],p,user): return False
        book["revision"]+=1; return True
    # Every step works on a copy. A mistake in the middle leaves the book exactly as it was.
    copy={**book,"entries":dict(book["entries"])}
    if "account" in book: copy["account"]=deepcopy(book["account"])
    if not apply(copy,p,user,now): return False
    book.pop("account",None); book.update({k:v for k,v in copy.items() if k in ("entries","account")}); book["revision"]+=1; forget(data)
    return True


# ---- Together with the rest of the book ------------------------------------------------------------------------------------

def guard_entry(book,old,row=None):
    """A booking that belongs to pots keeps its amount. Its day may change, but not across a closed month or the start."""
    account=book.get("account")
    if not account or old["id"] not in account["links"]: return
    if row is None or any(row[k]!=old[k] for k in ("amount","direction","status")): raise Problem("linked")
    if row["date"]!=old["date"]:
        if account["closed_until"] and min(row["date"],old["date"])[:7]<=account["closed_until"]: raise Problem("closed",month=account["closed_until"])
        if included(old,account["start"])!=included(row,account["start"]): raise Problem("linked")

def entered_by_hand(book,rows):
    """Imported rows that are already in the book because somebody entered and assigned them. Every booking is used once."""
    links=(book.get("account") or {}).get("links",{}); left=[e for i,e in book["entries"].items() if i in links and not e.get("import_key") and e["status"]=="booked"]; found={}
    for row in sorted(rows,key=lambda r:r["date"]):
        when=date.fromisoformat(row["date"]); near=sorted((abs((date.fromisoformat(e["date"])-when).days),e["id"]) for e in left if e["amount"]==row["amount"] and e["direction"]==row["direction"])
        if near and near[0][0]<=5: found[row["import_key"]]=near[0][1]; left=[e for e in left if e["id"]!=near[0][1]]
    return found

def attach_import(book,rid,row,source):
    entry={**book["entries"][rid],"import_key":row["import_key"],"source":source}; account=book["account"]
    moved={**entry,"date":row["date"]}
    try: guard_entry(book,book["entries"][rid],moved); entry=moved
    except Problem: pass
    if not entry["note"]: entry["note"]=text(row.get("note",""),1000)
    book["entries"][rid]=entry

def hand_over(book,old,new):
    """A booking that another one replaces passes its pots on."""
    links=(book.get("account") or {}).get("links",{})
    if old in links:
        if new in links: raise Problem("linked")
        links[new]=links.pop(old)

def export(account,user,mine=None):
    """Everything needed to go on elsewhere. Accounts and the income of other people stay here."""
    result=deepcopy(account); result["income"]={"me":mine} if mine else {}
    for person in result["people"].values(): person["user"]="me" if person["user"]==user else ""
    for row in result["log"]: row.pop("by",None)
    return result

def restore(book,raw,user):
    """Rebuild a household account from a backup, checking every single value. Returns the income of the owner, if there is one."""
    if not isinstance(raw,dict) or raw.get("schema")!=SCHEMA: raise ValueError("Invalid household account")
    def group(name,limit):
        rows=raw.get(name,{})
        if not isinstance(rows,dict) or len(rows)>limit: raise ValueError("Invalid household account")
        for key,row in rows.items():
            if identifier(key)!=key or not isinstance(row,dict): raise ValueError("Invalid household account")
        return rows
    def month(value): return name_of(number(value)) if value else ""
    def known(ids): return [i for i in ids if i in book["entries"]]
    begin=raw["start"]; account={"schema":SCHEMA,"start":{**clean_statement({**begin,"included":known(begin["included"])},book),"plan_from":month(begin["plan_from"])},"people":{},"pots":{},"costs":{},"links":{},"moves":{},"buffer":{"opening":integer(raw["buffer"]["opening"],-SUM,SUM),"rows":{}},"statements":[],"closed_until":month(raw.get("closed_until","")),"log":[]}
    for key,row in group("people",LIMITS["people"]).items(): account["people"][key]={"id":key,"name":text(row["name"],60,True),"user":user if row.get("user")=="me" else "","until":month(row.get("until",""))}
    for key,row in group("pots",LIMITS["pots"]).items(): account["pots"][key]={"id":key,"name":text(row["name"],80,True),"category":text(row.get("category",""),80),"opening":integer(row["opening"],-SUM,SUM),"archived":day(row["archived"]) if row.get("archived") else ""}
    for key,row in group("costs",LIMITS["costs"]).items():
        versions=[clean_version({**v,"zero":True},account["people"],account["pots"]) for v in row["versions"]]
        if not 1<=len(versions)<=LIMITS["versions"] or [v["from"] for v in versions]!=sorted({v["from"] for v in versions}): raise ValueError("Invalid cost")
        account["costs"][key]={"id":key,"name":text(row["name"],80,True),"category":text(row.get("category",""),80),"note":text(row.get("note",""),500),"closed":month(row.get("closed","")),"versions":versions}
    for key,row in group("links",10000).items():
        entry=book["entries"].get(key)
        if not entry: continue
        link={"outside":True,"parts":[]} if row.get("outside") is True else {"parts":[clean_part(x,entry,account) for x in row["parts"]]}
        if len(link["parts"])>LIMITS["parts"] or sum(x["amount"] for x in link["parts"])>entry["amount"]: raise ValueError("Invalid parts")
        if row.get("planned"): plan=row["planned"]; link["planned"]={"id":identifier(plan["id"]),"date":day(plan["date"]),"amount":integer(plan["amount"],1,MONEY),"category":text(plan["category"],80,True),"note":text(plan["note"],1000)}
        account["links"][key]=link
    places={*account["pots"],BUFFER}
    for key,row in group("moves",LIMITS["moves"]).items():
        if row["from"]==row["to"] or not {row["from"],row["to"]}<=places: raise ValueError("Invalid move")
        account["moves"][key]={"id":key,"from":row["from"],"to":row["to"],"amount":integer(row["amount"],1,MONEY),"date":day(row["date"]),"note":text(row.get("note",""),200)}
    rows=raw["buffer"].get("rows",{})
    if not isinstance(rows,dict) or len(rows)>LIMITS["buffer"]: raise ValueError("Invalid buffer")
    for key,row in rows.items(): account["buffer"]["rows"][identifier(key)]={"id":key,"date":day(row["date"]),"amount":integer(row["amount"],-SUM,SUM),"note":text(row.get("note",""),200)}
    if not isinstance(raw.get("statements"),list) or len(raw["statements"])>LIMITS["statements"]: raise ValueError("Invalid statements")
    account["statements"]=[{**clean_statement({**s,"included":known(s["included"])},book,account["start"]["date"]),"expected":integer(s["expected"],-SUM,SUM)} for s in raw["statements"]]
    if not isinstance(raw.get("log"),list) or len(raw["log"])>LIMITS["log"]: raise ValueError("Invalid history")
    account["log"]=[{"at":text(x["at"],40,True),"by":"","what":text(x["what"],20,True),"name":text(x["name"],1000),"reason":text(x["reason"],200),"old":deepcopy(x["old"]),"new":deepcopy(x["new"])} for x in raw["log"]]
    mine=(raw.get("income") or {}).get("me")
    if mine: mine={"monthly":integer(mine["monthly"],0,MONEY),"extra":{month(k):integer(v,0,MONEY) for k,v in mine["extra"].items()}}
    book["account"]=account; return mine or None
