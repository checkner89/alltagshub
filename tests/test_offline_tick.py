"""Ticking tasks from a device that was offline."""
import unittest
from datetime import datetime, timedelta, timezone

from test_planner import planner

NOW = datetime(2026, 6, 3, 12, 0, tzinfo=timezone.utc)


class OfflineTick(unittest.TestCase):
    def data(self, done=False):
        return {"weeks": {"2026-06-01": [{"id": "a", "done": done}]}}

    def test_a_tick_only_collides_when_the_task_is_gone(self):
        tick = {"id": "a", "done": True, "offline_base": {"done": False}}
        self.assertFalse(planner.task_conflict(self.data(), tick))
        self.assertFalse(planner.task_conflict(self.data(True), tick), "somebody else had the same idea")
        self.assertTrue(planner.task_conflict(self.data(), {**tick, "id": "b"}))
        self.assertFalse(planner.task_conflict(self.data(), {"id": "b", "done": True}), "normal ticks keep their own answer")
        self.assertTrue(planner.task_conflict(self.data(), {"id": "a", "done": True, "offline_base": {"done": True}}))

    def test_a_made_up_baseline_is_refused(self):
        for base in (None, {}, {"done": 1}, {"done": False, "name": "x"}, [False]):
            with self.assertRaises(ValueError):
                planner.task_conflict(self.data(), {"id": "a", "done": True, "offline_base": base})

    def test_the_time_of_the_tap_counts_within_reason(self):
        early = NOW - timedelta(days=1, hours=2)
        self.assertEqual(planner.ticked_at(early.isoformat().replace("+00:00", "Z"), NOW), early)
        self.assertEqual(planner.ticked_at(None, NOW), NOW)
        for value in (NOW + timedelta(hours=1), NOW - timedelta(days=8)):
            self.assertEqual(planner.ticked_at(value.isoformat(), NOW), NOW)
        for value in (5, "gestern", "2026-06-03T10:00:00", "x" * 50):
            with self.assertRaises(ValueError):
                planner.ticked_at(value, NOW)
