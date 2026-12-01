"""Offline regression tests for recipe URL validation and DNS pinning."""
import asyncio
import importlib.util
import pathlib
import socket
import unittest
from unittest.mock import AsyncMock, patch

spec=importlib.util.spec_from_file_location('recipe_source',pathlib.Path(__file__).resolve().parents[1]/'custom_components/haushalt_planer/recipe_source.py')
source=importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)

class RecipeSourceTests(unittest.IsolatedAsyncioTestCase):
    def test_https_url_constraints(self):
        self.assertEqual(source.validate_url('https://Example.com:443/a?b=c'),'https://example.com/a?b=c')
        for url in ('http://example.com/a','https://localhost/a','https://127.0.0.1/','https://[::1]/','https://0x7f.0x0.0x0.0x1/','https://user:pass@example.com/','https://example.com:8443/','https://router.local/','https://example.com/#fragment','https://example.com\\@127.0.0.1/'):
            with self.subTest(url=url), self.assertRaises(ValueError):
                source.validate_url(url)

    def test_public_ipv4(self):
        self.assertTrue(source.public_ipv4('8.8.8.8'))
        for address in ('127.0.0.1','10.0.0.1','172.16.0.1','192.168.1.1','169.254.169.254','100.64.0.1','224.0.0.1','0.0.0.0','240.0.0.1'):
            with self.subTest(address=address):
                self.assertFalse(source.public_ipv4(address))

    async def test_resolver_rejects_mixed_answers_and_pins_public_ip(self):
        def answer(ip):
            return (socket.AF_INET,socket.SOCK_STREAM,socket.IPPROTO_TCP,'',(ip,443))
        loop=asyncio.get_running_loop()
        resolver=source.PublicResolver()
        with patch.object(loop,'getaddrinfo',new=AsyncMock(return_value=[answer('8.8.8.8'),answer('10.0.0.2')])):
            with self.assertRaises(OSError): await resolver.resolve('example.com',443)
        with patch.object(loop,'getaddrinfo',new=AsyncMock(return_value=[answer('8.8.8.8')])):
            result=await resolver.resolve('example.com',443)
            self.assertEqual(result[0]['host'],'8.8.8.8')
            self.assertEqual(result[0]['hostname'],'example.com')
