"""Explicit HTTPS recipe retrieval, restricted to public IPv4 addresses."""
import asyncio
import ipaddress
import re
import socket
from urllib.parse import urlsplit, urlunsplit
from aiohttp import ClientSession, ClientTimeout, DummyCookieJar, TCPConnector
from aiohttp.abc import AbstractResolver

MAX_BYTES=2*1024*1024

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

async def fetch_recipe_source(url):
    url=validate_url(url)
    connector=TCPConnector(resolver=PublicResolver(),family=socket.AF_INET,use_dns_cache=False,limit=1)
    async with ClientSession(connector=connector,cookie_jar=DummyCookieJar(),trust_env=False,auto_decompress=False,timeout=ClientTimeout(total=10)) as client:
        async with client.get(url,allow_redirects=False,headers={'Accept':'text/html, application/ld+json, application/json','Accept-Encoding':'identity','User-Agent':'Alltagshub recipe import'}) as response:
            if response.status!=200 or response.content_type not in ('text/html','application/xhtml+xml','application/ld+json','application/json') or response.headers.get('Content-Encoding','identity').lower()!='identity':
                raise ValueError("Unsupported page; use final HTTPS URL or local HTML file")
            if response.content_length is not None and response.content_length>MAX_BYTES:
                raise ValueError("Recipe page too large")
            raw=bytearray()
            async for chunk in response.content.iter_chunked(16384):
                raw.extend(chunk)
                if len(raw)>MAX_BYTES: raise ValueError("Recipe page too large")
            return {'source':raw.decode('utf-8-sig',errors='replace')}
