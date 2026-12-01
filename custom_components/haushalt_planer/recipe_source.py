"""Read structured recipe data from explicitly requested public HTTPS pages."""
import asyncio
import ipaddress
import json
import re
import socket
from html.parser import HTMLParser
from urllib.parse import urlsplit
from aiohttp import ClientSession, ClientTimeout, DummyCookieJar, TCPConnector
from aiohttp.abc import AbstractResolver
from .recipes import FIELDS, clean_recipe

MAX_HTML=2*1024*1024

def public_ip(value):
    ip=ipaddress.ip_address(value)
    return ip.version==4 and ip.is_global and not ip.is_multicast and not ip.is_reserved

def clean_url(value):
    if not isinstance(value,str) or len(value)>2000 or any(ord(c)<33 or ord(c)>126 for c in value) or '\\' in value:
        raise ValueError('Public HTTPS URL required')
    u=urlsplit(value); host=u.hostname or ''
    if u.scheme!='https' or u.username is not None or u.password is not None or u.port not in (None,443) or u.fragment or not re.fullmatch(r'[a-zA-Z0-9](?:[a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?\.[a-zA-Z]{2,63}',host):
        raise ValueError('Public HTTPS URL without credentials or fragment required')
    return value

class PublicResolver(AbstractResolver):
    async def resolve(self,host,port=0,family=socket.AF_INET):
        rows=await asyncio.get_running_loop().getaddrinfo(host,port,family=socket.AF_INET,type=socket.SOCK_STREAM)
        ips=list(dict.fromkeys(row[4][0] for row in rows))
        if not ips or not all(public_ip(ip) for ip in ips): raise OSError('Non-public destination')
        return [{'hostname':host,'host':ip,'port':port,'family':socket.AF_INET,'proto':socket.IPPROTO_TCP,'flags':socket.AI_NUMERICHOST} for ip in ips]
    async def close(self): pass

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.active=False; self.parts=[]; self.scripts=[]
    def handle_starttag(self,tag,attrs):
        if tag=='script':
            self.active=dict(attrs).get('type','').lower().split(';')[0].strip()=='application/ld+json'
            self.parts=[]
    def handle_data(self,data):
        if self.active: self.parts.append(data)
    def handle_endtag(self,tag):
        if tag=='script':
            if self.active and len(self.scripts)<50: self.scripts.append(''.join(self.parts))
            self.active=False; self.parts=[]

class TextOnly(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.parts=[]
    def handle_data(self,data): self.parts.append(data)
    def handle_starttag(self,tag,attrs):
        if tag in ('br','p','li','div'): self.parts.append(' ')

def plain(value):
    if not isinstance(value,str): return ''
    parser=TextOnly(); parser.feed(value); parser.close()
    return ' '.join(''.join(parser.parts).split())

def types(value):
    raw=value.get('@type',[])
    return [raw] if isinstance(raw,str) else raw if isinstance(raw,list) else []

def candidates(root):
    todo=[root]; seen=0
    while todo and seen<10000:
        row=todo.pop(); seen+=1
        if isinstance(row,list): todo.extend(reversed(row[:1000]))
        elif isinstance(row,dict):
            if any(x in ('Recipe','https://schema.org/Recipe','http://schema.org/Recipe') for x in types(row)): yield row
            else: todo.extend(reversed(list(row.values())[:1000]))

def instructions(raw,depth=0):
    if depth>8: return []
    if isinstance(raw,str): return [plain(x) for x in raw.splitlines() if plain(x)]
    if isinstance(raw,list):
        return [s for x in raw[:500] for s in instructions(x,depth+1)][:500]
    if isinstance(raw,dict):
        if 'itemListElement' in raw: return instructions(raw['itemListElement'],depth+1)
        return instructions(raw.get('text',''),depth+1)
    return []

def string_list(value):
    if isinstance(value,str): return [plain(value)]
    return [plain(x) for x in value[:500] if isinstance(x,str)] if isinstance(value,list) else []

def parse_page(html,url):
    parser=Scripts(); parser.feed(html); parser.close()
    for block in parser.scripts:
        try: doc=json.loads(block)
        except (ValueError,RecursionError): continue
        for row in candidates(doc):
            title=plain(row.get('name'))
            ingredients=[x for x in string_list(row.get('recipeIngredient')) if x]
            steps=instructions(row.get('recipeInstructions'))
            if not title or not ingredients or not steps: continue
            yields=string_list(row.get('recipeYield'))
            categories=list(dict.fromkeys(x[:100] for x in string_list(row.get('recipeCategory'))+string_list(row.get('recipeCuisine')) if x))[:30]
            draft={'title':title,'text':plain(row.get('description')),'yield':yields[0] if yields else '',
                   'ingredients':'\n'.join(ingredients),'instructions':'\n'.join(steps),'link':url,'categories':categories}
            for field in ('prepTime','cookTime','totalTime'):
                value=plain(row.get(field)); match=re.fullmatch(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?',value)
                draft[field]=(' '.join(str(int(v))+' '+u for v,u in zip(match.groups(),('h','min','s')) if v) if match else value)
            if any(len(v)>FIELDS[k] for k,v in draft.items() if k in FIELDS): raise ValueError('Recipe exceeds field limits')
            return clean_recipe(draft)
    raise ValueError('No structured recipe found')

async def fetch_recipe(url):
    url=clean_url(url)
    resolver=PublicResolver()
    connector=TCPConnector(resolver=resolver,family=socket.AF_INET,use_dns_cache=False,limit=1)
    async with ClientSession(connector=connector,cookie_jar=DummyCookieJar(),trust_env=False,timeout=ClientTimeout(total=10)) as session:
        async with session.get(url,allow_redirects=False,headers={'User-Agent':'Alltagshub Recipe Import','Accept':'text/html'}) as response:
            if response.status!=200 or response.content_type not in ('text/html','application/xhtml+xml'): raise ValueError('Recipe page unavailable; redirects not followed')
            body=bytearray()
            async for chunk in response.content.iter_chunked(8192):
                body.extend(chunk)
                if len(body)>MAX_HTML: raise ValueError('Recipe page too large')
            html=body.decode('utf-8',errors='replace')
    return await asyncio.to_thread(parse_page,html,url)
