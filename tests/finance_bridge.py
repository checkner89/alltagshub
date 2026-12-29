"""Lets the browser tests talk to the real finance rules: one JSON line in, one JSON line out. Only invented data."""
import json, sys, types
from copy import deepcopy
from datetime import datetime
from pathlib import Path

package=types.ModuleType("finance_bridge_package"); package.__path__=[str(Path(__file__).resolve().parents[1]/"custom_components"/"haushalt_planer")]; sys.modules[package.__name__]=package
from finance_bridge_package import private_hub as hub
from finance_bridge_package.finance_pots import Problem

data={}
for line in sys.stdin:
    ask=json.loads(line); p=ask["payload"]; now=datetime.fromisoformat(ask["today"]+"T09:00:00+00:00"); user=ask.get("user","alex")
    try:
        if p["action"]=="list": result=hub.catalog(data,p["module"],user)
        elif p["action"]=="detail": result=hub.detail(data,p["module"],user,p,now)
        else:
            copy=deepcopy(data); changed=hub.mutate(copy,p["module"],p,user,{"alex","sam"},now); data=copy; result={"id":p.get("book_id") or p.get("id"),"changed":changed}
        answer={"result":result}
    except Problem as err: answer={"error":{"code":"account_"+err.code,"message":str(next(iter(err.more.values()),""))}}
    except PermissionError: answer={"error":{"code":"unauthorized","message":"Record not accessible"}}
    except (ValueError,TypeError,KeyError,AttributeError,OverflowError,StopIteration) as err: answer={"error":{"code":"invalid_input","message":repr(err)}}
    print(json.dumps(answer),flush=True)
