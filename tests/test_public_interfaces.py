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
# Whole modules only where Home Assistant documents functions on the module itself, everything else by name.
MODULES={'frontend','panel_custom','websocket_api'}
COMPONENTS={'binary_sensor':{'BinarySensorEntity'},'button':{'ButtonEntity'},'calendar':{'CalendarEntity','CalendarEvent','CalendarEntityFeature','DATA_COMPONENT'},
            'cloud':{'async_remote_ui_url'},'http':{'HomeAssistantView'},'recorder':{'get_instance','history'},'sensor':{'SensorEntity','SensorDeviceClass','SensorStateClass'},
            'todo':{'TodoItem','TodoItemStatus','TodoListEntity','TodoListEntityFeature'}}


def text(node):
    """The text a node stands for, also when it is put together from pieces."""
    if isinstance(node,ast.Constant): return node.value if isinstance(node.value,str) else None
    if isinstance(node,ast.BinOp) and isinstance(node.op,(ast.Add,ast.Div)): parts,glue=[node.left,node.right],'/' if isinstance(node.op,ast.Div) else ''
    elif isinstance(node,ast.JoinedStr): parts,glue=[x.value if isinstance(x,ast.FormattedValue) else x for x in node.values],''
    elif isinstance(node,ast.Call) and isinstance(node.func,ast.Attribute) and node.func.attr=='join' and len(node.args)==1 and isinstance(node.args[0],(ast.List,ast.Tuple)): parts,glue=node.args[0].elts,text(node.func.value) or ''
    else: return None
    return glue.join(text(x) or '?' for x in parts)

def last(node): return ast.unparse(node).split('.')[-1]
def is_data(node): return isinstance(node,ast.Attribute) and node.attr=='data' and last(node.value) in ('hass','_hass')

def imports(n):
    """What is wrong with this import."""
    if isinstance(n,ast.ImportFrom):
        if n.level or not n.module: return
        if n.module.split('.')[0]=='homeassistant': yield from ('internal name: '+a.name for a in n.names if a.name.startswith('_'))
        if n.module=='homeassistant': yield from ('whole package: '+a.name for a in n.names if a.name=='components')
        names=[(n.module+'.'+a.name,None) for a in n.names] if n.module=='homeassistant.components' else [(n.module,[a.name for a in n.names])]
    else: names=[(a.name,None) for a in n.names]
    for name,wanted in names:
        parts=name.split('.')
        if parts[0]=='custom_components' and parts[1:2]!=['haushalt_planer']: yield 'other integration: '+name
        if name=='homeassistant.components': yield 'whole package: '+name
        if parts[:2]!=['homeassistant','components'] or len(parts)<3: continue
        if len(parts)>3: yield 'submodule: '+name  # An implementation detail.
        elif parts[2] in MODULES and wanted is None: continue
        elif parts[2] not in COMPONENTS: yield 'component: '+name
        elif wanted is None: yield 'whole component: '+name
        else: yield from (f'not a documented name: {name}.{x}' for x in wanted if x not in COMPONENTS[parts[2]])

def findings(source):
    tree=ast.parse(source); out=[]
    docs={id(n.body[0].value) for n in ast.walk(tree) if isinstance(n,(ast.Module,ast.ClassDef,ast.FunctionDef,ast.AsyncFunctionDef)) and n.body and isinstance(n.body[0],ast.Expr)}
    direct={id(n.value) for n in ast.walk(tree) if isinstance(n,ast.Subscript) or isinstance(n,ast.Attribute) and n.attr in ('get','setdefault','pop')}
    for n in ast.walk(tree):
        line=getattr(n,'lineno',0); say=lambda what:out.append((line,what))
        if (value:=text(n)) is not None and id(n) not in docs:
            if '.storage' in value: say('storage file: '+value[:40])
            if value in FOREIGN: say('internal attribute: '+value)
            if value.startswith(('homeassistant.components.','custom_components.')) and not value.startswith('custom_components.haushalt_planer'): say('module by name: '+value)
        if isinstance(n,ast.Attribute):
            if n.attr in FOREIGN: say('internal attribute: '+n.attr)
            if n.attr in ('__dict__','__getattribute__'): say('looks inside an object: '+ast.unparse(n)[:40])
            # Under another name nobody sees any more which key is read.
            if is_data(n) and id(n) not in direct: say('hass.data as a whole')
        if isinstance(n,(ast.Import,ast.ImportFrom)):
            for what in imports(n): say(what)
        # hass.data holds the private state of every integration. Ours is DOMAIN, the calendar component is public.
        if isinstance(n,ast.Subscript) and is_data(n.value): key=n.slice
        elif isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr in ('get','setdefault','pop') and is_data(n.func.value): key=n.args[0]
        else: key=None
        if key is not None and ast.unparse(key) not in OWN_KEYS: say('hass.data: '+ast.unparse(key))
        if not isinstance(n,ast.Call): continue
        name=last(n.func)
        if name=='vars': say('looks inside an object: '+ast.unparse(n)[:40])
        if name in ('async_entries','async_get_entry','async_loaded_entries') and not (n.args and ast.unparse(n.args[0]) in ('DOMAIN','entry.entry_id')): say('config entries: '+ast.unparse(n)[:60])
        # The Store helper opens any file by its key, so the key has to be ours.
        if name=='Store' and not (len(n.args)>2 and re.match(r"DOMAIN\b|'haushalt_planer",ast.unparse(n.args[2]))): say('storage of others: '+ast.unparse(n)[:60])
    return out


class PublicInterfaces(unittest.TestCase):
    def test_no_internals_of_other_integrations(self):
        self.assertGreater(len(SOURCES),50)
        self.assertEqual([f'{name}:{line} {what}' for name,source in SOURCES.items() for line,what in findings(source)],[])

    def test_the_check_finds_what_it_is_for(self):
        for bad in ("p=hass.config.path('.storage')","c=entity.coordinator.calendar","c=getattr(entity,'coordinator',None)","x=hass.data['caldav']","x=self.hass.data.get('google',{})",
                    "from homeassistant.components.conversation.agent_manager import get_agent_manager","import homeassistant.components.caldav.api","from custom_components.kidschores import const",
                    "x=entry.runtime_data","e=hass.config_entries.async_entries('caldav')","u=self._context"):
            with self.subTest(bad): self.assertTrue(findings(bad))

    def test_detours_are_found_too(self):
        for bad in ("from homeassistant.components import caldav as c","import homeassistant.components as c","from homeassistant import components","import homeassistant.components.calendar as c",
                    "m=importlib.import_module('homeassistant.components.'+'caldav.api')","m=__import__('custom_components.kidschores')",
                    "from homeassistant.components.calendar import _get_calendar","from homeassistant.components.calendar import const","from homeassistant.components.todo import DATA_COMPONENT","from homeassistant.helpers.storage import _StoreManager",
                    "c=getattr(entity,'coord'+'inator')","c=getattr(entry,f'runtime{\"_data\"}')","c=vars(entity)['client']","c=entity.__dict__['client']","d=hass.data;c=d['caldav']","read(self.hass.data)","x=hass.data.pop('caldav')",
                    "p=hass.config.path('.sto'+'rage','core.config')","p=Path(hass.config.config_dir)/'.storage'/'core.config'","p='/'.join(['.storage','x'])","p=f'{base}/.storage/x'","p=os.path.join(base,'.storage')",
                    "s=Store(hass,1,'kidschores_data')","s=Store(hass,1,key)"):
            with self.subTest(bad): self.assertTrue(findings(bad))

    def test_the_documented_ways_stay_open(self):
        for good in ("x=hass.data[DOMAIN]","x=hass.data.get(CALENDAR_COMPONENT)","from homeassistant.components.calendar import CalendarEntityFeature","'''Never opens .storage.'''",
                     "from homeassistant.helpers.storage import Store","s=Store(hass,1,DOMAIN)","s=Store(hass,1,DOMAIN+'_care',private=True)",
                     "r=await hass.services.async_call('calendar','get_events',{'entity_id':e},blocking=True,return_response=True)","f=hass.states.get(e).attributes.get('supported_features',0)",
                     "await entity.async_update_event(uid,event)","from homeassistant.components import frontend,websocket_api","from .planner import preferences","e=hass.config_entries.async_entries(DOMAIN)"):
            with self.subTest(good): self.assertEqual(findings(good),[])

    def test_the_frontend_asks_for_no_storage_either(self):
        for path in sorted((PACKAGE/'static').glob('*.js')):
            if path.name.startswith('i18n-'): continue
            source=path.read_text(encoding='utf-8')
            self.assertIsNone(re.search(r"config_entries/get|lovelace/config/save|fetch\([^)]*\.storage",source),path.name)


if __name__=='__main__': unittest.main()
