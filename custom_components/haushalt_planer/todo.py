"""Native HA to-do lists: the shared shopping list and this week's household tasks.
Built-in Assist intents such as "add milk to the shopping list" work on these entities."""
from homeassistant.components.todo import TodoItem, TodoItemStatus, TodoListEntity, TodoListEntityFeature
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util
from datetime import date
from .bridge_entity import BridgeEntity
from .ha_bridge import shopping_todo_items, move_todo_item, split_summary, task_todo_items
from .household_actions import create_task
from .shopping import change_shopping,put_away
from .planner import toggle_done,complete_checked
from .pet_entities import follow
from .trip_entities import PackTodo,used


async def async_setup_entry(hass,entry,async_add_entities):
    rt=hass.data['haushalt_planer']
    async_add_entities([ShoppingTodo(rt,entry),TaskTodo(rt,entry)])
    follow(hass,entry,rt,'todo',async_add_entities,lambda row:[PackTodo],used)


def _item(row):
    return TodoItem(uid=row['uid'],summary=row['summary'],status=TodoItemStatus.COMPLETED if row['done'] else TodoItemStatus.NEEDS_ACTION,description=row.get('description'),due=date.fromisoformat(row['due']) if row.get('due') else None)


class ShoppingTodo(BridgeEntity,TodoListEntity):
    _attr_icon='mdi:cart-outline'
    _attr_supported_features=TodoListEntityFeature.CREATE_TODO_ITEM|TodoListEntityFeature.UPDATE_TODO_ITEM|TodoListEntityFeature.DELETE_TODO_ITEM
    module='shopping_enabled'

    def __init__(self,rt,entry):
        super().__init__(rt,entry,'einkaufsliste','todo')

    @property
    def todo_items(self):
        return [_item(x) for x in shopping_todo_items(self.data)] if self.available else None

    async def async_create_todo_item(self,item):
        name,quantity=split_summary(item.summary)
        await self.apply(lambda data,today:change_shopping(data,{'action':'shopping_add','name':name,'quantity':quantity}),'todo')

    async def async_update_todo_item(self,item):
        def mutate(data,today):
            current=next((x for x in data.get('shopping',[]) if x.get('id')==item.uid),None)
            if current is None: raise ValueError('Shopping item not found.')
            name,quantity=split_summary(item.summary)
            if name and (name!=current.get('name') or quantity!=current.get('quantity','')):
                change_shopping(data,{'action':'shopping_edit','id':item.uid,'name':name,'quantity':quantity,'note':current.get('note',''),'category':current.get('category','other'),**({'list_id':current['list_id']} if current.get('list_id') else {})})
            done=item.status==TodoItemStatus.COMPLETED
            if done!=bool(current.get('done')): change_shopping(data,{'action':'shopping_toggle','id':item.uid,'done':done},today)
        await self.apply(mutate,'todo')

    async def async_delete_todo_items(self,uids):
        def mutate(data,today):
            for uid in uids:
                row=next((x for x in data.get('shopping',[]) if x.get('id')==uid),None)
                # "Remove completed" of Home Assistant works like the one in the app: what repeats comes back.
                if row and row.get('done') and row.get('repeat'): put_away(data,row,today)
                else: change_shopping(data,{'action':'shopping_delete','id':uid})
        await self.apply(mutate,'todo')


class TaskTodo(BridgeEntity,TodoListEntity):
    _attr_icon='mdi:format-list-checks'
    _attr_supported_features=TodoListEntityFeature.CREATE_TODO_ITEM|TodoListEntityFeature.UPDATE_TODO_ITEM|TodoListEntityFeature.SET_DUE_DATE_ON_ITEM

    def __init__(self,rt,entry):
        super().__init__(rt,entry,'aufgaben','todo')

    @property
    def todo_items(self):
        return [_item(x) for x in task_todo_items(self.data,dt_util.now().date())] if self.available else None

    async def async_create_todo_item(self,item):
        """A one-time task, due today without a date and shared out fairly. The same open task is not added twice."""
        call={'name':item.summary or '','date':item.due}
        await self.apply(lambda data,today:create_task(data,call,today),'todo',guard=self.caller_guard(),in_executor=True)

    async def async_update_todo_item(self,item):
        guard=self.caller_guard()
        shown=next((x for x in self.todo_items or [] if x.uid==item.uid),None)
        moved=item.due is not None and shown is not None and item.due!=shown.due
        def mutate(data,today):
            row=next((r for rows in data.get('weeks',{}).values() for r in rows if r.get('id')==item.uid),None)
            if row is None: raise ValueError('Task not found.')
            if item.summary and item.summary!=row.get('name'): raise ValueError('Rename tasks in Alltagshub.')
            if moved: move_todo_item(data,today,row,item.due)
            done=item.status==TodoItemStatus.COMPLETED
            if done!=bool(row.get('done')):
                complete_checked(data,row,done,dt_util.now())
                if done: row['completion_source']='todo'
        await self.apply(mutate,'todo',**({'guard':guard} if moved else {}))
