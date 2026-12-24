"""Regression coverage for HACS's 0.81.1 integration review."""
import ast
import asyncio
import threading
import unittest
from copy import deepcopy
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch
from uuid import uuid4
from zoneinfo import ZoneInfo

from test_planner import package
from household_test import access_policy, private_hub
from household_test.availability import blocked_days
from household_test.finance import change_finance
from household_test.ha_bridge import split_summary
from household_test.planner import preferences
from household_test.sessions import Sessions
from test_bank_import import CSV, CAMT

MODULE = Path(package.__path__[0]) / "__init__.py"
TREE = ast.parse(MODULE.read_text(encoding="utf-8"))


def function(name, parent=TREE):
    return next(node for node in parent.body if isinstance(node, ast.AsyncFunctionDef) and node.name == name)


def compile_function(node, namespace):
    """Run the actual handler with small HA substitutes, as in test_access_policy."""
    node = deepcopy(node)
    node.decorator_list = []
    exec(compile(ast.Module(body=[node], type_ignores=[]), str(MODULE), "exec"), namespace)
    return namespace[node.name]


class ReviewContractTests(unittest.TestCase):
    def test_calendar_uses_pre_resolved_zone(self):
        tz = ZoneInfo("Europe/Berlin")
        # A UTC event spans local midnight and the spring DST transition.
        events = [{"start": "2026-03-28T22:00:00+00:00", "end": "2026-03-29T04:00:00+00:00"}]
        self.assertEqual(blocked_days(events, date(2026, 3, 28), date(2026, 3, 30), tz, 60),
                         ["2026-03-28", "2026-03-29"])
        self.assertEqual(blocked_days(events, date(2026, 3, 28), date(2026, 3, 30), tz, 300),
                         ["2026-03-29"])
        calendar = function("calendar_sync", function("async_setup_entry"))
        calls = [node for node in ast.walk(calendar) if isinstance(node, ast.Call)]
        call = next(node for node in calls if ast.unparse(node.func) == "blocked_days")
        self.assertEqual(ast.unparse(call.args[3]), "tz")
        self.assertTrue(any(ast.unparse(node.func) == "dt_util.get_default_time_zone" for node in calls))

    def test_avatar_processing_is_offloaded_in_all_async_planning_paths(self):
        for endpoint, expected in (
            (function("ws_change"), {"add_task", "add_absence", "configure", "change_vehicles"}),
            (function("collection_sync", function("async_setup_entry")), {"collection_tasks"}),
        ):
            with self.subTest(endpoint=endpoint.name):
                calls = [node for node in ast.walk(endpoint) if isinstance(node, ast.Call)]
                offloaded = {ast.unparse(node.value.args[0]) for node in ast.walk(endpoint)
                             if isinstance(node, ast.Await) and isinstance(node.value, ast.Call)
                             and ast.unparse(node.value.func) == "hass.async_add_executor_job" and node.value.args}
                self.assertTrue(expected <= offloaded)
                self.assertFalse(expected & {ast.unparse(node.func) for node in calls})

    def test_external_imports_offload_parsing_and_reconciliation(self):
        imports=function("ws_import")
        calls=[node for node in ast.walk(imports) if isinstance(node,ast.Call)]
        offloaded=[ast.unparse(node.value.args[0]) for node in ast.walk(imports)
                   if isinstance(node,ast.Await) and isinstance(node.value,ast.Call)
                   and ast.unparse(node.value.func)=="hass.async_add_executor_job" and node.value.args]
        self.assertEqual(offloaded.count("grocy_import.sync_stock"),2)
        self.assertEqual(offloaded.count("mealie_sync.sync_recipes"),2)
        self.assertTrue({"json.loads","mealie_recipe"} <= set(offloaded))
        self.assertFalse({"grocy_import.sync_stock","mealie_sync.sync_recipes","mealie_recipe"} &
                         {ast.unparse(node.func) for node in calls})
        for module in ("grocy_import","mealie_sync","tandoor_sync"):
            tree=ast.parse((MODULE.parent/(module+".py")).read_text())
            self.assertTrue(any(isinstance(node,ast.Await) and isinstance(node.value,ast.Call)
                                and ast.unparse(node.value.func)=="asyncio.to_thread"
                                and ast.unparse(node.value.args[0])=="json.loads" for node in ast.walk(tree)),module)


class ReviewEndpointTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.actor = SimpleNamespace(id="owner", is_admin=False, is_active=True, system_generated=False)
        self.now = datetime(2026, 12, 18, tzinfo=timezone.utc)
        self.store = SimpleNamespace(async_save=AsyncMock())
        self.runtime = {"policy": access_policy.initial_policy(), "sessions": Sessions(), "lock": asyncio.Lock(),
                        "data": {"settings": {"finance_enabled": True}, "revision": 0}, "private_data": {},
                        "private_store": self.store}
        self.hass = SimpleNamespace(data={"haushalt_planer": self.runtime},
                                    auth=SimpleNamespace(async_get_user=AsyncMock(return_value=self.actor)),
                                    async_add_executor_job=asyncio.to_thread)
        self.namespace = {"hass": self.hass, "rt": self.runtime, "DOMAIN": "haushalt_planer",
                          "policy": access_policy, "dt_util": SimpleNamespace(now=lambda: self.now),
                          "private_hub": private_hub, "preferences": preferences, "deepcopy": deepcopy,
                          "HomeAssistantError": RuntimeError, "store": self.store}
        self.connection = SimpleNamespace(user=self.actor, send_result=Mock(), send_error=Mock())

    async def test_csv_and_camt_preview_and_commit_parse_in_worker_with_lock(self):
        compile_function(function("authorize"), self.namespace)
        endpoint = compile_function(function("ws_private"), self.namespace)
        book_id = uuid4().hex
        change_finance(self.runtime["private_data"], {"action": "create", "id": book_id, "name": "Book"},
                       self.actor.id, {self.actor.id})
        original_parse = private_hub.bank_import.parse_statement
        loop_thread = threading.get_ident()
        parsed_threads = []

        def parse(content):
            parsed_threads.append(threading.get_ident())
            self.assertNotEqual(threading.get_ident(), loop_thread)
            self.assertTrue(self.runtime["lock"].locked())
            return original_parse(content)

        with patch.object(private_hub.bank_import, "parse_statement", side_effect=parse):
            for doc in (CSV, CAMT):
                payload = {"module": "finance", "book_id": book_id, "document": doc}
                await endpoint(self.hass, self.connection, {"id": 1, "payload": {**payload, "action": "bank_preview"}})
                self.assertGreater(self.connection.send_result.call_args.args[1]["new"], 0)
                book = self.runtime["private_data"]["books"][book_id]
                await endpoint(self.hass, self.connection, {"id": 2, "payload": {
                    **payload, "area": "import", "action": "commit", "revision": book["revision"],
                    "confirmation": "IMPORT_BANK"}})
                self.assertTrue(self.connection.send_result.call_args.args[1]["changed"])
            self.connection.send_error.assert_not_called()
            self.assertEqual(self.store.async_save.await_count, 2)
            self.assertEqual(len(parsed_threads), 4)

    async def test_direct_service_access_is_checked_under_mutation_lock(self):
        setup = function("async_setup")
        self.namespace.update(ensure=Mock(), ensure_after=Mock(), publish_metrics=Mock(), fire_changes=Mock(),
                              split_summary=split_summary, change_shopping=Mock(),
                              find_task_id=Mock(return_value={"id": "row", "done": True}))
        shared = ast.parse((MODULE.parent / "bridge_entity.py").read_text(encoding="utf-8"))
        compile_function(function("shared_identity", shared), self.namespace)
        for name in ("connected_identity", "authorize_action", "add_shopping_item", "complete_task"):
            compile_function(function(name, setup), self.namespace)
        self.runtime["apply"] = compile_function(function("apply_change", function("async_setup_entry")), self.namespace)

        async def resolve(uid):
            self.assertTrue(self.runtime["lock"].locked())
            return self.actor if uid == self.actor.id else None

        self.hass.auth.async_get_user.side_effect = resolve
        call = SimpleNamespace(context=SimpleNamespace(user_id=self.actor.id), data={"name": "Milk", "task_id": "row"})
        for role, extra in [
            ("child", {}), ("guest", {"guest_until": (self.now + timedelta(days=3650)).isoformat()}),
            ("kiosk", {}), ("display", {}), ("blocked", {}), ("member", {"others": False}),
            ("member", {"others": True, "managed": True}),
        ]:
            access_policy.set_profile(self.runtime["policy"], self.actor,
                                      {"revision": self.runtime["policy"]["revision"], "role": role, **extra})
            for name in ("add_shopping_item", "complete_task"):
                with self.subTest(role=role, action=name), self.assertRaises(RuntimeError):
                    await self.namespace[name](call)
        self.namespace["ensure"].assert_not_called()
        self.store.async_save.assert_not_awaited()

        for uid, role in [(self.actor.id, "legacy"), (None, "blocked")]:
            access_policy.set_profile(self.runtime["policy"], self.actor,
                                      {"revision": self.runtime["policy"]["revision"], "role": role})
            call.context.user_id = uid
            await self.namespace["add_shopping_item"](call)
            self.assertTrue((await self.namespace["complete_task"](call))["already_done"])
        self.assertEqual(self.store.async_save.await_count, 4)
        self.assertEqual(self.namespace["change_shopping"].call_count, 2)
