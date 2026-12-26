"""Bounded read cache for copy-on-write household state, under the runtime lock.

Only identity-equal published state and the same local date may reuse results.
The caller must validate permissions and resolve HA person linkage on every read.
Cached projections are read-only and never returned to mutating code.
"""
from collections import OrderedDict
from copy import deepcopy
from .planner import ensure
from .snapshot import snapshot

class ReadCache:
    def __init__(self,limit=8):
        self.limit=limit
        self.checked=None
        self.checked_day=None
        self.source=None
        self.day=None
        self.views=OrderedDict()

    def invalidate_user(self,user_id):
        """Drop all cached projections for an account after an access change."""
        for key in list(self.views):
            if key[1]==user_id:
                del self.views[key]

    def invalidate_views(self):
        self.views.clear()
        self.source=None
        self.day=None

    def prepare(self,data,today):
        if self.source is not None and (self.source is not data or self.day!=today):
            self.invalidate_views()
        if self.checked is data and self.checked_day==today:
            return data,False
        candidate=deepcopy(data)
        changed=ensure(candidate,today)
        result=candidate if changed else data
        if changed:
            self.invalidate_views()
        self.checked=result
        self.checked_day=today
        return result,changed

    def view(self,data,today,requested,user_id,is_admin,unlocked,person_id):
        if self.source is not data or self.day!=today:
            self.views.clear()
            self.source=data
            self.day=today
        key=(requested,user_id,is_admin,unlocked,person_id)
        if key in self.views:
            self.views.move_to_end(key)
            return self.views[key]
        value=snapshot(data,today,requested,unlocked,person_id,user_id)
        self.views[key]=value
        if len(self.views)>self.limit:
            self.views.popitem(last=False)
        return value
