"""One small set of Home Assistant entities per pet: two buttons, two times and the lead indicator."""
from datetime import datetime
from homeassistant.core import callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.util import dt as dt_util, slugify
from . import pets
from .bridge_entity import DATA_SIGNAL,BridgeEntity
from .planner import preferences


def follow(hass,entry,rt,domain,async_add_entities,wanted,rows='pets'):
    """Add and remove entities together with the pets. wanted(pet) lists the entity classes of one pet.

    Timetables use the same rule for their calendars, with rows='timetables'. rows(data) finds them anywhere else."""
    known={}
    @callback
    def changed():
        data=rt['data']; now={}
        # Switched off means unavailable. Only a deleted pet takes its entities along.
        for pet in rows(data) if callable(rows) else data.get(rows,[]):
            for cls in wanted(pet): now[(pet['id'],cls)]=pet
        for key in [x for x in known if x not in now]:
            registry=er.async_get(hass); entity=registry.async_get_entity_id(domain,'haushalt_planer',known.pop(key))
            if entity: registry.async_remove(entity)
        fresh=[]
        for key,pet in now.items():
            if key not in known: item=key[1](rt,entry,pet); known[key]=item.unique_id; fresh.append(item)
        if fresh: async_add_entities(fresh)
    changed()
    entry.async_on_unload(async_dispatcher_connect(hass,DATA_SIGNAL,changed))


class PetEntity(BridgeEntity):
    key=''
    module='pets_enabled'

    def __init__(self,rt,entry,pet):
        super().__init__(rt,entry,self.key,self.domain)
        self._pet=pet['id']; self._attr_unique_id=f"{entry.entry_id}_{self.key}_{pet['id']}"
        self._attr_translation_placeholders={'pet':pet['name']}
        self.entity_id=f"{self.domain}.alltagshub_{slugify(pet['name'])}_{self.key.removeprefix('pet_')}"

    @property
    def pet(self): return next((x for x in self.data.get('pets',[]) if x['id']==self._pet),None)

    @property
    def available(self):
        pet=self.pet
        return preferences(self.data)['pets_enabled'] and pet is not None and not pet['archived']


class PetButton(PetEntity):
    domain='button'; kind='food'

    async def async_press(self):
        from . import linked_person,people_names
        context=getattr(self,'_context',None); who={'name':'','person':''}; check=self.caller_guard()
        async def guard():
            await check()
            user=await self.hass.auth.async_get_user(context.user_id) if context and context.user_id else None
            if user: person=linked_person(self.hass,self._rt['data'],user) or ''; who.update(person=person,name=people_names(self._rt['data']).get(person) or user.name or '')
        def mutate(data,today):
            entry=pets.press(pets.find(data.get('pets',[]),self._pet),self.kind,dt_util.now(),who['name'])
            if entry: entry['person']=who['person']
        await self.apply(mutate,'button',guard=guard)


class PetTime(PetEntity):
    domain='sensor'; kind='food'

    @property
    def native_value(self):
        pet=self.pet; last=pets.recent(pet,self.kind) if pet else None
        return datetime.fromisoformat(last['at']) if last else None


def walks(pet): return pet['species']=='dog'
