"""Alltagshub stays inside the public interfaces of Home Assistant.

No storage files, clients, coordinators or runtime data of another integration. Only entities with the
features they offer, services, and the documented helpers. See AGENTS.md, "Stay inside public interfaces".
"""
import ast
import re
import unittest
from pathlib import Path

PACKAGE=Path(__file__).parents[1]/'custom_components'/'haushalt_planer'
SOURCES={p.relative_to(PACKAGE).as_posix():p.read_text(encoding='utf-8') for p in sorted(PACKAGE.rglob('*.py'))}
# Attributes that belong to the integration that owns the entity or the config entry.
FOREIGN={'coordinator','runtime_data','async_request_refresh','async_config_entry_first_refresh','platform_name','_context','_context_set'}
OWN_KEYS={'DOMAIN',"'haushalt_planer'","DOMAIN + '_frontend'",'CALENDAR_COMPONENT'}
# What this package may import from Home Assistant's own integrations. Extend it only with documented interfaces.
COMPONENTS={'binary_sensor','button','calendar','cloud','frontend','http','panel_custom','recorder','sensor','todo','websocket_api'}


def text(node): return node.value if isinstance(node,ast.Constant) and isinstance(node.value,str) else None

def findings(source):
    tree=ast.parse(source); out=[]
    docs={id(n.body[0].value) for n in ast.walk(tree) if isinstance(n,(ast.Module,ast.ClassDef,ast.FunctionDef,ast.AsyncFunctionDef)) and n.body and isinstance(n.body[0],ast.Expr)}
    for n in ast.walk(tree):
        line=getattr(n,'lineno',0)
        if (value:=text(n)) is not None and id(n) not in docs:
            if '.storage' in value: out.append((line,'storage file: '+value[:40]))
            if value in FOREIGN: out.append((line,'internal attribute: '+value))
        if isinstance(n,ast.Attribute) and n.attr in FOREIGN: out.append((line,'internal attribute: '+n.attr))
        # hass.data holds the private state of every integration. Ours is DOMAIN, the calendar component is public.
        if isinstance(n,(ast.Subscript,ast.Call)):
            target=n.value if isinstance(n,ast.Subscript) else n.func.value if isinstance(n.func,ast.Attribute) and n.func.attr in ('get','setdefault','pop') else None
            if isinstance(target,ast.Attribute) and target.attr=='data' and ast.unparse(target.value).split('.')[-1] in ('hass','_hass'):
                key=n.slice if isinstance(n,ast.Subscript) else n.args[0]
                if ast.unparse(key) not in OWN_KEYS: out.append((line,'hass.data: '+ast.unparse(key)))
        names=[n.module] if isinstance(n,ast.ImportFrom) and n.module and not n.level else [a.name for a in n.names] if isinstance(n,ast.Import) else []
        if isinstance(n,ast.ImportFrom) and n.module=='homeassistant.components': names=['homeassistant.components.'+a.name for a in n.names]
        for name in names:
            parts=name.split('.')
            if parts[0]=='custom_components' and parts[1:2]!=['haushalt_planer']: out.append((line,'other integration: '+name))
            if parts[:2]==['homeassistant','components'] and len(parts)>2:
                if parts[2] not in COMPONENTS: out.append((line,'component: '+name))
                # A submodule is an implementation detail.
                elif len(parts)>3: out.append((line,'submodule: '+name))
        if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr in ('async_entries','async_get_entry','async_loaded_entries') and not (n.args and ast.unparse(n.args[0]) in ('DOMAIN','entry.entry_id')): out.append((line,'config entries: '+ast.unparse(n)[:60]))
    return out


class PublicInterfaces(unittest.TestCase):
    def test_no_internals_of_other_integrations(self):
        self.assertGreater(len(SOURCES),50)
        self.assertEqual([f'{name}:{line} {what}' for name,source in SOURCES.items() for line,what in findings(source)],[])

    def test_the_check_finds_what_it_is_for(self):
        for bad in ("p=hass.config.path('.storage')","c=entity.coordinator.calendar","c=getattr(entity,'coordinator',None)","x=hass.data['caldav']","x=self.hass.data.get('google',{})",
                    "from homeassistant.components.conversation.agent_manager import get_agent_manager","import homeassistant.components.caldav.api","from custom_components.kidschores import const",
                    "x=entry.runtime_data","e=hass.config_entries.async_entries('caldav')","u=self._context"):
            self.assertTrue(findings(bad),bad)
        for good in ("x=hass.data[DOMAIN]","x=hass.data.get(CALENDAR_COMPONENT)","from homeassistant.components.calendar import CalendarEntityFeature","'''Never opens .storage.'''"):
            self.assertEqual(findings(good),[],good)

    def test_the_frontend_asks_for_no_storage_either(self):
        for path in sorted((PACKAGE/'static').glob('*.js')):
            if path.name.startswith('i18n-'): continue
            source=path.read_text(encoding='utf-8')
            self.assertIsNone(re.search(r"config_entries/get|lovelace/config/save|fetch\([^)]*\.storage",source),path.name)


if __name__=='__main__': unittest.main()
