"""Deliver the interface quickly: compressed, and kept by the browser until the next version.

Every import names its version (`panel.js?v=…`). Such an address never changes its content, so a phone
does not have to ask again for dozens of files each time Alltagshub opens.

A release also carries `static/app`: the same interface in a few files, already compressed (tools/build-app.mjs).
Without that folder, or when it belongs to another version, the readable files are used one by one.
"""
import gzip
import json
import re
from hashlib import sha256
from pathlib import Path

TYPES={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.wasm':'application/wasm','.gz':'application/gzip','.png':'image/png','.md':'text/plain','':'text/plain'}
SMALLER={'.js','.css','.svg','.json','.wasm'}

def _stamp(path):
    stat=path.stat(); return stat.st_mtime_ns,stat.st_size
PACKED='app'
PART=re.compile(r'app/part-[A-Z0-9]{8}\.js')
BROTLI=re.compile(r'\bbr\b(?!\s*;\s*q=0(?:\.0*)?\s*(?:,|$))')
IMPORT=re.compile(rb"""(?:from|import)\s*['"]\./([\w.-]+\.js)\?v=[\w.-]+['"]""")

class FrontendFiles:
    """Only files that were there at the start can be asked for, so an address can never leave the folder."""
    def __init__(self,folder,version):
        self.version=version; self.cache={}
        self.app={}
        self.files={p.relative_to(folder).as_posix():(p,_stamp(p)) for p in sorted(Path(folder).rglob('*')) if p.is_file()}
        try:
            packed=json.loads((Path(folder)/PACKED/'files.json').read_text())
            if packed['version']==version and all(self.known(x.split('?')[0]) for lang in ('de','en') for x in packed[lang]): self.app={lang:packed[lang] for lang in ('de','en')}
        except (OSError,ValueError,KeyError,TypeError): pass
    def known(self,name): return name in self.files or name.startswith(PACKED+'/') and name.endswith('.js') and name+'.gz' in self.files and name+'.br' in self.files
    def load(self,name):
        """Read, compress once and remember. Runs in the executor."""
        packed=name not in self.files; path,started=self.files[name+'.gz' if packed else name]; now=_stamp(path); known=self.cache.get(name)
        if known and known['stamp']==now: return known
        if packed:
            small=path.read_bytes(); smaller=self.files[name+'.br'][0].read_bytes()
            self.cache[name]=entry={'stamp':now,'raw':None,'gzip':small,'br':smaller,'etag':'"'+sha256(small).hexdigest()[:24]+'"','type':TYPES['.js'],'original':now==started}
            return entry
        raw=self.start(path.read_bytes()) if name=='start.js' else path.read_bytes(); small=gzip.compress(raw,6,mtime=0) if path.suffix in SMALLER and len(raw)>1024 else None
        if small and len(small)>len(raw)*.9: small=None
        # Files that changed below a running Home Assistant belong to another version: never keep those.
        entry={'stamp':now,'raw':None if small else raw,'gzip':small,'etag':'"'+sha256(raw).hexdigest()[:24]+'"','type':TYPES.get(path.suffix,'application/octet-stream'),'original':now==started}
        self.cache[name]=entry
        return entry
    def body(self,entry,accepts):
        """`accepts` is what the browser names in Accept-Encoding."""
        if entry.get('br') and BROTLI.search(accepts): return entry['br'],'br'
        if entry['gzip'] is None: return entry['raw'],None
        return (entry['gzip'],'gzip') if 'gzip' in accepts else (gzip.decompress(entry['gzip']),None)
    def imports(self,*names):
        """Everything these modules load at once, nearest first. Imports on demand are left out."""
        found=[]; queue=list(names)
        while queue:
            name=queue.pop(0)
            if name in found or name not in self.files: continue
            found.append(name)
            queue+=[x.decode() for x in IMPORT.findall(self.files[name][0].read_bytes())]
        return found
    def start(self,raw):
        """The start file names everything of the first page, so that nothing waits for a file that names the next one."""
        names={lang:['/haushalt_planer_static/'+x for x in self.app[lang]] if self.app else [f'/haushalt_planer_static/{x}?v={self.version}' for x in self.imports('panel.js','panel-parts.js',f'panel_{lang}.js')] for lang in ('de','en')}
        return raw.replace(b'{de:[],en:[]}',json.dumps(names,separators=(',',':')).encode(),1)
    def headers(self,entry,version,name=''):
        # The name of a packed part comes from its content, so it needs no version in the address.
        keep=entry['original'] and (version==self.version or bool(PART.fullmatch(name)))
        return {'Cache-Control':'public, max-age=31536000, immutable' if keep else 'no-cache','ETag':entry['etag'],'Vary':'Accept-Encoding','X-Content-Type-Options':'nosniff'}
