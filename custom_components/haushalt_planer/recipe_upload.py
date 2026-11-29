"""One bounded temporary upload, tied to the initiating HA account."""
import base64
import binascii
import tempfile
from time import monotonic
from uuid import uuid4
from .recipes import MAX_ARCHIVE

class Upload:
    def __init__(self):
        self.current=None
    def close(self):
        if self.current:
            self.current['file'].close()
            self.current=None
    def expire(self):
        if self.current and monotonic()-self.current['last']>900: self.close()
    def start(self,user,size,images):
        self.expire()
        if self.current: raise ValueError('Ein Mela-Import läuft bereits.')
        if type(size) is not int or not 1<=size<=MAX_ARCHIVE or type(images) is not bool: raise ValueError('Ungültige Mela-Dateigröße (max. 128 MiB).')
        self.current={'user':user,'session':uuid4().hex,'size':size,'images':images,'offset':0,'last':monotonic(),'file':tempfile.TemporaryFile()}
        return {'session':self.current['session']}
    def get(self,user,session):
        self.expire()
        c=self.current
        if not c or c['user']!=user or c['session']!=session: raise ValueError('Import-Sitzung nicht verfügbar.')
        c['last']=monotonic()
        return c
    def chunk(self,user,session,offset,encoded):
        c=self.get(user,session)
        if type(offset) is not int or offset!=c['offset'] or not isinstance(encoded,str) or len(encoded)>349528: raise ValueError('Ungültiger Importblock.')
        try: raw=base64.b64decode(encoded,validate=True)
        except (ValueError,binascii.Error): raise ValueError('Ungültiger Importblock.')
        if not raw or len(raw)>262144 or offset+len(raw)>c['size']: raise ValueError('Ungültiger Importblock.')
        c['file'].write(raw); c['offset']+=len(raw)
        return {'received':c['offset']}
