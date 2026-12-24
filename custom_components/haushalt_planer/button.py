"""Buttons for every pet: fed and walked. Made for a dashboard, a voice routine or an NFC tag."""
from homeassistant.components.button import ButtonEntity
from .pet_entities import PetButton,follow,walks


class FedButton(PetButton,ButtonEntity):
    key='pet_fed'
    _attr_icon='mdi:food-drumstick'


class WalkedButton(PetButton,ButtonEntity):
    key='pet_walked'
    kind='walk'
    _attr_icon='mdi:dog-side'


async def async_setup_entry(hass,entry,async_add_entities):
    follow(hass,entry,hass.data['haushalt_planer'],'button',async_add_entities,lambda pet:[FedButton,*([WalkedButton] if walks(pet) else [])])
