"""Resource-limited document reader; invoked only by recipe_document.py."""
import io
import os
import shutil
import subprocess
import sys
import warnings

try:
    import resource
except ImportError:
    # Without these limits a broken file could take the whole host with it, so nothing is read there.
    sys.exit(5)

MAX_BYTES=1536*1024
MAX_TEXT=48000

def main():
    resource.setrlimit(resource.RLIMIT_AS,(512*1024*1024,512*1024*1024))
    resource.setrlimit(resource.RLIMIT_CPU,(10,10))
    resource.setrlimit(resource.RLIMIT_FSIZE,(16*1024*1024,16*1024*1024))
    raw=sys.stdin.buffer.read(MAX_BYTES+1)
    if not raw or len(raw)>MAX_BYTES: return 2
    kind,lang=sys.argv[1:3]
    if kind=='pdf':
        from pypdf import PdfReader
        pdf=PdfReader(io.BytesIO(raw),strict=True)
        if pdf.is_encrypted or not 1<=len(pdf.pages)<=10: return 2
        parts=[]; total=0
        for page in pdf.pages:
            text=page.extract_text() or ''
            total+=len(text)
            if total>MAX_TEXT: return 2
            parts.append(text)
        result='\n'.join(parts)
    elif kind=='image':
        command=shutil.which('tesseract')
        if not command: return 3
        from PIL import Image,ImageOps
        Image.MAX_IMAGE_PIXELS=12_000_000
        with warnings.catch_warnings():
            warnings.simplefilter('error',Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as im:
                if im.format not in ('PNG','JPEG') or im.width*im.height>12_000_000: return 2
                im=ImageOps.exif_transpose(im).convert('RGB')
                im.thumbnail((3000,3000))
                buf=io.BytesIO()
                im.save(buf,format='PNG')
        run=subprocess.run([command,'stdin','stdout','-l','deu+eng' if lang=='de' else 'eng','--psm','6'],
            input=buf.getvalue(),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=9,
            env={**os.environ,'OMP_THREAD_LIMIT':'1'},check=False)
        if run.returncode: return 3
        if len(run.stdout)>MAX_TEXT*4: return 2
        result=run.stdout.decode('utf-8',errors='replace')
    else: return 2
    result=result.strip()
    if not result: return 4
    if len(result)>MAX_TEXT: return 2
    sys.stdout.buffer.write(result.encode('utf-8'))
    return 0

if __name__=='__main__':
    try: sys.exit(main())
    except Exception: sys.exit(2)
