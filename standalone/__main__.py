"""Run a synthetic, isolated feasibility smoke test: python -m standalone."""
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4
from .standalone_core import LocalStore, LocalPlatform

def main():
    with TemporaryDirectory(prefix="alltagshub-smoke-") as directory:
        path=Path(directory)/"prototype.sqlite"
        store=LocalStore(path)
        try:
            store.provision("synthetic")
            platform=LocalPlatform(store)
            session=platform.issue("synthetic")
            result=platform.request(session,"change",{
                "action":"shopping_add","name":"Sample apples","quantity":"2",
                "expected_revision":0,"request_id":uuid4().hex})
            assert result["revision"]==1 and len(result["shopping"])==1
            platform.revoke(session)
        finally:
            store.close()
        store=LocalStore(path)
        try:
            assert store.read("synthetic")["shopping"][0]["name"]=="Sample apples"
        finally:
            store.close()
    print("Standalone synthetic shopping persistence smoke test passed; no HA data used.")

if __name__=="__main__":
    main()
