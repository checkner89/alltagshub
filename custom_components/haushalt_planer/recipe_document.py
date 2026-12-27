"""Bounded local document extraction. Uploaded bytes are never persisted."""
import asyncio
import base64
import binascii
from pathlib import Path
import sys

MAX_BYTES=1536*1024
MAX_TEXT=48000

def document_payload(kind,encoded):
    if kind not in ('pdf','image') or not isinstance(encoded,str) or not 1<=len(encoded)<=MAX_BYTES*4//3+4:
        raise ValueError('Invalid document or file too large (max. 1.5 MiB)')
    try: raw=base64.b64decode(encoded,validate=True)
    except (ValueError,binascii.Error) as err: raise ValueError('Invalid document encoding') from err
    if not raw or len(raw)>MAX_BYTES: raise ValueError('File too large or empty')
    if kind=='pdf' and not raw.startswith(b'%PDF-'): raise ValueError('Invalid PDF')
    if kind=='image' and not (raw.startswith(b'\xff\xd8\xff') or raw.startswith(b'\x89PNG\r\n\x1a\n')):
        raise ValueError('Only JPEG and PNG images supported')
    return raw

async def extract_document(kind,raw,language):
    worker=Path(__file__).with_name('recipe_document_worker.py')
    proc=await asyncio.create_subprocess_exec(sys.executable,str(worker),kind,'de' if language=='de' else 'en',
        stdin=asyncio.subprocess.PIPE,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL,
        start_new_session=True)
    try:
        output,_=await asyncio.wait_for(proc.communicate(raw),timeout=16)
    except (asyncio.TimeoutError,asyncio.CancelledError):
        import os,signal
        try: os.killpg(proc.pid,signal.SIGKILL)
        except ProcessLookupError: pass
        await proc.wait()
        raise
    if proc.returncode==5: raise ValueError('Photos and PDFs can only be read by Home Assistant on Linux or macOS')
    if proc.returncode==3: raise ValueError('Local OCR unavailable: install Tesseract and the selected language on the Home Assistant host')
    if proc.returncode==4: raise ValueError('No readable text found; scanned PDFs require a separate image or manual entry')
    if proc.returncode!=0 or len(output)>MAX_TEXT*4: raise ValueError('Document could not be read within resource limits')
    result=output.decode('utf-8').strip()
    if not result or len(result)>MAX_TEXT: raise ValueError('No readable text or text limit exceeded')
    return result
