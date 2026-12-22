"""Explicit HTTPS recipe retrieval, restricted to public IPv4 addresses."""
import asyncio
import base64
import io
import ipaddress
import json
import re
import socket
from html import unescape
from urllib.parse import urldefrag, urljoin, urlsplit, urlunsplit
from aiohttp import ClientSession, ClientTimeout, DummyCookieJar, TCPConnector
from aiohttp.abc import AbstractResolver

MAX_BYTES=2*1024*1024
MAX_IMAGE_BYTES=8*1024*1024

def validate_url(value):
    if not isinstance(value,str) or not 1<=len(value)<=2000 or any(c.isspace() or ord(c)<32 for c in value) or '\\' in value:
        raise ValueError("Invalid recipe URL")
    parts=urlsplit(value)
    host=parts.hostname
    if parts.scheme!='https' or not host or parts.username is not None or parts.password is not None or parts.port not in (None,443) or parts.fragment:
        raise ValueError("Only public HTTPS recipe URLs without credentials, fragments or custom ports")
    host=host.encode('idna').decode('ascii').lower()
    if not re.fullmatch(r'[a-z0-9-]+(?:\.[a-z0-9-]+)+',host) or not re.fullmatch(r'(?:[a-z]{2,63}|xn--[a-z0-9-]+)',host.rsplit('.',1)[-1]):
        raise ValueError("Public DNS hostname required")
    if host.endswith(('.local','.localhost','.internal','.home','.lan','.test','.invalid','.onion','.arpa')):
        raise ValueError("Public DNS hostname required")
    return urlunsplit(('https',host,parts.path or '/',parts.query,''))

def public_ipv4(value):
    ip=ipaddress.IPv4Address(value)
    return ip.is_global and not (ip.is_multicast or ip.is_reserved or ip.is_loopback or ip.is_link_local or ip.is_unspecified or ip.is_private)

class PublicResolver(AbstractResolver):
    async def resolve(self,host,port=0,family=socket.AF_INET):
        # Resolve once, reject every non-public response, return numeric addresses
        # directly to the connector. No second hostname lookup or IPv6 transition.
        infos=await asyncio.get_running_loop().getaddrinfo(host,port,family=socket.AF_INET,type=socket.SOCK_STREAM,proto=socket.IPPROTO_TCP)
        if not infos or any(not public_ipv4(i[4][0]) for i in infos):
            raise OSError("Non-public address")
        return [{'hostname':host,'host':i[4][0],'port':i[4][1],'family':socket.AF_INET,'proto':socket.IPPROTO_TCP,'flags':socket.AI_NUMERICHOST} for i in infos]
    async def close(self):
        pass

def recipe_node(html):
    """The single schema.org Recipe on the page, or None when there is none or more than one."""
    docs=[]
    for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script\s*>',html,re.I):
        if re.search(r'type\s*=\s*["\']?application/ld\+json',m.group(1),re.I):
            try: docs.append(json.loads(m.group(2)))
            except ValueError: pass
    found=[];pending=list(docs);seen=0
    while pending and seen<10000:
        node=pending.pop();seen+=1
        if isinstance(node,list): pending.extend(node); continue
        if not isinstance(node,dict): continue
        kind=node.get('@type'); kinds=kind if isinstance(kind,list) else [kind]
        if any(isinstance(k,str) and re.fullmatch(r'(?:https?://schema\.org/)?Recipe',k,re.I) for k in kinds): found.append(node); continue
        pending.extend(v for v in node.values() if isinstance(v,(dict,list)))
    return found[0] if len(found)==1 else None

def plain(value,limit):
    """Text without markup. Lists and numbers become one line."""
    if isinstance(value,list): value=next((x for x in value if isinstance(x,(str,int,float))),'')
    if isinstance(value,(int,float)) and not isinstance(value,bool): value=str(value)
    if not isinstance(value,str): return ''
    return ' '.join(unescape(re.sub(r'<[^>]{0,500}>',' ',value)).split())[:limit]

def steps_of(value,depth=0):
    if isinstance(value,str): return [x for x in (plain(line,4000) for line in re.split(r'\n|<br\s*/?>|</p>|</li>',value,flags=re.I)) if x]
    if isinstance(value,list) and depth<5: return [x for item in value[:300] for x in steps_of(item,depth+1)]
    if isinstance(value,dict) and depth<5: return steps_of(value.get('itemListElement') or value.get('text') or value.get('name') or '',depth+1)
    return []

def page_recipe(html):
    """The recipe fields a page declares about itself. Nothing is guessed from free text."""
    node=recipe_node(html)
    if node is None or not plain(node.get('name'),160): raise ValueError('No recipe found on this page')
    lines=node.get('recipeIngredient') or node.get('ingredients') or []
    lines=[lines] if isinstance(lines,str) else lines if isinstance(lines,list) else []
    return {'title':plain(node['name'],160),'text':plain(node.get('description'),2000),'yield':plain(node.get('recipeYield'),120),
            'prepTime':plain(node.get('prepTime'),100),'cookTime':plain(node.get('cookTime'),100),'totalTime':plain(node.get('totalTime'),100),
            'ingredients':'\n'.join(x for x in (plain(v,300) for v in lines[:200]) if x)[:16000],
            'instructions':'\n\n'.join(steps_of(node.get('recipeInstructions')))[:32000]}

def recipe_image_url(html,page_url):
    """The image of the single schema.org Recipe on the page, as an absolute public HTTPS URL, or ''."""
    node=recipe_node(html)
    if node is None: return ''
    image=node.get('image')
    for _ in range(4):
        if isinstance(image,list): image=image[0] if image else ''
        elif isinstance(image,dict): image=image.get('url') or image.get('contentUrl') or ''
        else: break
    if not isinstance(image,str) or not image.strip(): return ''
    try: return validate_url(urljoin(page_url,image.strip()))
    except (ValueError,UnicodeError): return ''

def normalize_image(raw):
    """Re-encode as JPEG (max 1600 px) so only plain pixels are stored; returns base64 or ''."""
    from PIL import Image, ImageOps
    try:
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP') or im.width*im.height>40_000_000: return ''
            img=ImageOps.exif_transpose(im); img.thumbnail((1600,1600))
            if 'A' in img.getbands() or 'transparency' in img.info:
                rgba=img.convert('RGBA'); bg=Image.new('RGB',rgba.size,'white'); bg.paste(rgba,mask=rgba.getchannel('A')); img=bg
            else: img=img.convert('RGB')
            out=io.BytesIO(); img.save(out,'JPEG',quality=84); data=out.getvalue()
            return base64.b64encode(data).decode('ascii') if len(data)<=1536*1024 else ''
    except Exception:
        return ''

async def _get(client,url,accept,limit,types,final=False):
    """GET with up to three redirects; every hop is re-validated (public HTTPS only)."""
    for _ in range(4):
        async with client.get(url,allow_redirects=False,headers={'Accept':accept,'Accept-Encoding':'identity','User-Agent':'Alltagshub recipe import'}) as response:
            if response.status in (301,302,303,307,308) and response.headers.get('Location'):
                url=validate_url(urldefrag(urljoin(url,response.headers['Location']))[0]); continue
            if response.status!=200 or response.content_type not in types or response.headers.get('Content-Encoding','identity').lower()!='identity':
                raise ValueError("Unsupported response")
            if response.content_length is not None and response.content_length>limit: raise ValueError("Response too large")
            raw=bytearray()
            async for chunk in response.content.iter_chunked(16384):
                raw.extend(chunk)
                if len(raw)>limit: raise ValueError("Response too large")
            return (bytes(raw),url) if final else bytes(raw)
    raise ValueError("Too many redirects")

async def fetch_recipe_source(url,with_image=True):
    url=validate_url(url)
    connector=TCPConnector(resolver=PublicResolver(),family=socket.AF_INET,use_dns_cache=False,limit=1)
    async with ClientSession(connector=connector,cookie_jar=DummyCookieJar(),trust_env=False,auto_decompress=False,timeout=ClientTimeout(total=10)) as client:
        try:
            raw,url=await _get(client,url,'text/html, application/ld+json, application/json',MAX_BYTES,('text/html','application/xhtml+xml','application/ld+json','application/json'),final=True)
        except ValueError as err:
            if str(err)=='Response too large': raise ValueError("Recipe page too large") from None
            raise ValueError("Unsupported page; use final HTTPS URL or local HTML file") from None
        source=raw.decode('utf-8-sig',errors='replace')
        result={'source':source}
        image_url=await asyncio.to_thread(recipe_image_url,source,url) if with_image else ''
        if image_url:
            # The picture is optional: any failure keeps the text import.
            try:
                data=await _get(client,image_url,'image/jpeg, image/png, image/webp',MAX_IMAGE_BYTES,('image/jpeg','image/png','image/webp'))
                image=await asyncio.get_running_loop().run_in_executor(None,normalize_image,data)
                if image: result['image']=image
            except Exception:
                pass
        return result
