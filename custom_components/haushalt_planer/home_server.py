"""Shared access to services in the own network, for example Tandoor and Grocy: addresses, requests and plain errors."""
import asyncio
import ipaddress
import json
from urllib.parse import urlsplit
from .importers import clean_token

MAX_ANSWER=8*1024*1024
HOME_ENDINGS=('.local','.lan','.home','.internal','.home.arpa','.fritz.box','.localdomain','.localhost')
# The texts are shown to people. Their translations are in static/server-messages.js.
MESSAGES={
 'address':'Bitte die vollständige Adresse angeben, zum Beispiel http://homeassistant.local:9192.',
 'https':'Ohne https geht es nur im eigenen Heimnetz.',
 'unreachable':'Der Server ist nicht erreichbar. Prüfe die Adresse und ob er läuft.',
 'certificate':'Home Assistant vertraut dem Zertifikat dieses Servers nicht. Im Heimnetz geht auch die Adresse mit http://.',
 'token':'Der Server hat den Schlüssel abgelehnt.',
 'moved':'Der Server leitet auf eine andere Adresse weiter. Nimm die Adresse, die im Browser steht.',
 'wrong':'Unter dieser Adresse antwortet nicht der erwartete Dienst.',
 'too_many':'Der Bestand in Grocy ist zu groß. Möglich sind 500 Einträge.',
 'empty':'Grocy meldet gar keinen Bestand mehr. Zur Sicherheit wurde nichts geändert.',
}

class ServerError(ValueError):
    """A problem with the other server that a person can do something about."""
    def __init__(self,code): super().__init__(MESSAGES[code]); self.code=code

class Refused(Exception):
    """The server understood a change and said no."""

def in_home_network(host):
    try: return not ipaddress.ip_address(host).is_global
    except ValueError: pass
    host=host.casefold().rstrip('.')
    return '.' not in host or host.endswith(HOME_ENDINGS)

def clean_address(value):
    if not isinstance(value,str) or len(value)>300: raise ServerError('address')
    value=value.strip().rstrip('/')
    try: parts=urlsplit(value); host=parts.hostname; parts.port
    except ValueError: raise ServerError('address') from None
    if parts.scheme not in ('http','https') or not host or parts.username or parts.password or parts.query or parts.fragment: raise ServerError('address')
    # The key travels with every request. Unencrypted is only acceptable inside the own four walls.
    if parts.scheme=='http' and not in_home_network(host): raise ServerError('https')
    return value

def clean_key(value):
    try: return clean_token(value)
    except ValueError: raise ServerError('token') from None

async def request(session,method,address,headers,body=None,timeout=20):
    """One request. Reading problems become a ServerError, a refused change becomes Refused."""
    from aiohttp import ClientError,ClientTimeout,ClientSSLError
    try:
        async with session.request(method,address,headers={'Accept':'application/json',**headers},json=body,timeout=ClientTimeout(total=timeout),allow_redirects=False) as response:
            raw=bytearray()
            async for chunk in response.content.iter_chunked(16384):
                raw.extend(chunk)
                if len(raw)>MAX_ANSWER: raise ServerError('wrong')
            if response.status==401 or response.status==403 and method=='GET': raise ServerError('token')
            if 300<=response.status<400: raise ServerError('moved')
            if method!='GET' and 400<=response.status<500: raise Refused()
            if response.status>=500: raise ServerError('unreachable')
            if response.status>=400: raise ServerError('wrong')
    except ClientSSLError: raise ServerError('certificate') from None
    except (ClientError,asyncio.TimeoutError,OSError): raise ServerError('unreachable') from None
    if not raw: return None
    try: return await asyncio.to_thread(json.loads,bytes(raw))
    except ValueError: raise ServerError('wrong') from None
