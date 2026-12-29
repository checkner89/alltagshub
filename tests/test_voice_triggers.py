"""Assist sentences are registered through the same public trigger helper that automations use."""
import ast
import asyncio
import importlib
import logging
import sys
import types
import unittest
from datetime import datetime,timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock,Mock,patch

ROOT=Path(__file__).parents[1]/'custom_components'/'haushalt_planer'
PACKAGE=types.ModuleType('voice_trigger_tests'); PACKAGE.__path__=[str(ROOT)]; sys.modules[PACKAGE.__name__]=PACKAGE
voice=importlib.import_module('voice_trigger_tests.voice')


class Context:
    def __init__(self,user_id=None,parent_id=None,id=None): self.user_id,self.parent_id,self.id=user_id,parent_id,id


class VoiceTriggers(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.registered=[]; self.removed=Mock(); self.unload=[]
        async def initialize(hass,config,action,domain,name,log): self.registered.append((config[0],action)); return self.removed
        async def validate(hass,config): return config
        script=types.ModuleType('homeassistant.helpers.script'); script.ScriptRunResult=lambda response,service,variables: SimpleNamespace(conversation_response=response)
        trigger=types.ModuleType('homeassistant.helpers.trigger'); trigger.async_initialize_triggers=initialize; trigger.async_validate_trigger_config=validate
        root,helpers=types.ModuleType('homeassistant'),types.ModuleType('homeassistant.helpers'); root.__path__=[]; helpers.__path__=[]
        patcher=patch.dict(sys.modules,{'homeassistant':root,'homeassistant.helpers':helpers,script.__name__:script,trigger.__name__:trigger}); patcher.start(); self.addCleanup(patcher.stop)
        self.user=SimpleNamespace(id='u1'); self.role={'role':'member','managed':False,'others':True}
        policy=SimpleNamespace(RESTRICTED={'child'},valid_user=lambda u:u is not None,profile_for=lambda p,u:self.role)
        self.runtime={'policy':{},'lock':asyncio.Lock(),'data':{'settings':{}}}
        self.hass=SimpleNamespace(data={'haushalt_planer':self.runtime},config=SimpleNamespace(language='de',components={'conversation'}),services=SimpleNamespace(async_call=AsyncMock(return_value={'confirmation_token':'t','name':'Müll','date':'2026-12-29'})),
                                  auth=SimpleNamespace(async_get_user=AsyncMock(side_effect=lambda uid:self.user if uid=='u1' else None)))
        tree=ast.parse((ROOT/'__init__.py').read_text(encoding='utf-8')); body=[n for n in tree.body if getattr(n,'name','')=='register_voice']
        from time import monotonic
        ns={'_LOGGER':logging.getLogger('voice-test'),'DOMAIN':'haushalt_planer','voice':voice,'policy':policy,'preferences':lambda d:{'meals_enabled':True,'shopping_enabled':True},'dt_util':SimpleNamespace(now=lambda:datetime(2026,12,29,tzinfo=timezone.utc)),
            'SimpleNamespace':SimpleNamespace,'Context':Context,'HomeAssistantError':RuntimeError,'monotonic':monotonic,'connected_household':SimpleNamespace(week_overview=lambda d,t:{'days':[{'open_tasks':3}]})}
        exec(compile(ast.Module(body=body,type_ignores=[]),'<register_voice>','exec'),ns); self.register=ns['register_voice']
        self.entry=SimpleNamespace(async_on_unload=self.unload.append)

    def ask(self,key,uid='u1',**slots):
        action=next(a for c,a in self.registered if c['command'] is voice.SENTENCES[key])
        return action({'trigger':{'platform':'conversation','slots':slots,'user_input':{'language':'de','conversation_id':'c1','context':{'id':'x','user_id':uid,'parent_id':None}}}})

    async def test_every_sentence_group_is_registered_and_removed_again(self):
        await self.register(self.hass,self.runtime,self.entry)
        self.assertEqual({id(c['command']) for c,_ in self.registered},{id(x) for x in voice.SENTENCES.values()}); self.assertEqual({c['platform'] for c,_ in self.registered},{'conversation'})
        self.assertEqual(self.unload,[self.removed]*len(voice.SENTENCES))

    async def test_without_assist_nothing_happens(self):
        self.hass.config.components=set(); await self.register(self.hass,self.runtime,self.entry); self.assertEqual(self.registered,[])

    async def test_the_person_behind_the_question_is_checked(self):
        await self.register(self.hass,self.runtime,self.entry)
        self.assertEqual((await self.ask('overview')).conversation_response,voice.connected_answer('overview',True,n=3))
        denied=voice.connected_answer('denied',True)
        self.assertEqual((await self.ask('overview',None)).conversation_response,denied); self.assertEqual((await self.ask('overview','nobody')).conversation_response,denied)
        self.role={'role':'child','managed':False,'others':True}; self.assertEqual((await self.ask('overview')).conversation_response,denied)

    async def test_a_task_is_previewed_and_confirmed_in_the_name_of_that_person(self):
        await self.register(self.hass,self.runtime,self.entry)
        with patch.object(voice,'unique_today_task',return_value={'id':'r1'}) as find:
            self.assertIn('Müll',(await self.ask('complete',task=' Müll ')).conversation_response); self.assertEqual(find.call_args.args[2],'Müll')
        self.assertEqual(self.hass.services.async_call.call_args.kwargs['context'].user_id,'u1')
        self.assertIn('Müll',(await self.ask('confirm')).conversation_response); self.assertEqual(self.hass.services.async_call.call_args.args[1],'connected_confirm')


if __name__=='__main__': unittest.main()
