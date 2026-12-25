"""Deliver the interface quickly: compressed, and kept by the browser until the next version.

Every import names its version (`panel.js?v=…`). Such an address never changes its content, so a phone
does not have to ask again for dozens of files each time Alltagshub opens.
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
IMPORT=re.compile(rb"""(?:from|import)\s*['"]\./([\w.-]+\.js)\?v=[\w.-]+['"]""")

class FrontendFiles:
    """Only files that were there at the start can be asked for, so an address can never leave the folder."""
    def __init__(self,folder,version):
        self.version=version; self.cache={}
        self.files={p.relative_to(folder).as_posix():(p,_stamp(p)) for p in sorted(Path(folder).rglob('*')) if p.is_file()}
    def load(self,name):
        """Read, compress once and remember. Runs in the executor."""
        path,started=self.files[name]; now=_stamp(path); known=self.cache.get(name)
        if known and known['stamp']==now: return known
        raw=self.start(path.read_bytes()) if name=='start.js' else path.read_bytes(); small=gzip.compress(raw,6,mtime=0) if path.suffix in SMALLER and len(raw)>1024 else None
        if small and len(small)>len(raw)*.9: small=None
        # Files that changed below a running Home Assistant belong to another version: never keep those.
        entry={'stamp':now,'raw':None if small else raw,'gzip':small,'etag':'"'+sha256(raw).hexdigest()[:24]+'"','type':TYPES.get(path.suffix,'application/octet-stream'),'original':now==started}
        self.cache[name]=entry
        return entry
    def body(self,entry,accepts_gzip):
        if entry['gzip'] is None: return entry['raw'],None
        return (entry['gzip'],'gzip') if accepts_gzip else (gzip.decompress(entry['gzip']),None)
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
        names={lang:[f'/haushalt_planer_static/{x}?v={self.version}' for x in self.imports('panel.js',f'panel_{lang}.js')] for lang in ('de','en')}
        return raw.replace(b'{de:[],en:[]}',json.dumps(names,separators=(',',':')).encode(),1)
    def headers(self,entry,version):
        keep=entry['original'] and version==self.version
        return {'Cache-Control':'public, max-age=31536000, immutable' if keep else 'no-cache','ETag':entry['etag'],'Vary':'Accept-Encoding','X-Content-Type-Options':'nosniff'}
