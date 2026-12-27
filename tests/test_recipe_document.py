"""Offline local document import regression tests."""
import base64
import io
import shutil
import importlib.util
import pathlib
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('recipe_document',pathlib.Path(__file__).resolve().parents[1]/'custom_components/haushalt_planer/recipe_document.py')
document=importlib.util.module_from_spec(spec)
spec.loader.exec_module(document)

def sample_pdf():
    stream=b'BT /F1 14 Tf 50 700 Td (Pasta) Tj ET'
    objects=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',b'<< /Length '+str(len(stream)).encode()+b' >>\nstream\n'+stream+b'\nendstream']
    pdf=bytearray(b'%PDF-1.4\n'); offsets=[0]
    for i,obj in enumerate(objects,1):
        offsets.append(len(pdf))
        pdf.extend(str(i).encode()+b' 0 obj\n'+obj+b'\nendobj\n')
    start=len(pdf)
    pdf.extend(b'xref\n0 6\n0000000000 65535 f \n')
    for offset in offsets[1:]: pdf.extend(f'{offset:010d} 00000 n \n'.encode())
    pdf.extend(b'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+str(start).encode()+b'\n%%EOF\n')
    return bytes(pdf)

class RecipeDocumentTests(unittest.IsolatedAsyncioTestCase):
    def test_payload_validation(self):
        pdf=sample_pdf()
        self.assertEqual(document.document_payload('pdf',base64.b64encode(pdf).decode()),pdf)
        for kind,encoded in [('pdf','!'),('image',base64.b64encode(pdf).decode()),('unknown','AA=='),('pdf',base64.b64encode(b'a'*(document.MAX_BYTES+1)).decode())]:
            with self.subTest(kind=kind), self.assertRaises(ValueError):
                document.document_payload(kind,encoded)

    async def test_real_pdf_text(self):
        self.assertEqual(await document.extract_document('pdf',sample_pdf(),'en'),'Pasta')

    async def test_malformed_pdf(self):
        with self.assertRaises(ValueError):
            await document.extract_document('pdf',b'%PDF-invalid','en')

    @unittest.skipUnless(shutil.which('tesseract') and pathlib.Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf').exists(),'Tesseract and test font not installed')
    async def test_local_ocr(self):
        from PIL import Image,ImageDraw,ImageFont
        image=Image.new('RGB',(800,220),'white')
        draw=ImageDraw.Draw(image)
        font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',48)
        draw.text((40,60),'Pasta 200 g',font=font,fill='black')
        buf=io.BytesIO()
        image.save(buf,format='PNG')
        self.assertIn('Pasta',await document.extract_document('image',buf.getvalue(),'en'))

    async def test_host_without_limits_reads_nothing_and_says_so(self):
        import subprocess,sys
        from pathlib import Path
        worker=Path(document.__file__).with_name('recipe_document_worker.py')
        code="import sys,runpy; sys.modules['resource']=None; sys.argv=['w','image','en']; runpy.run_path(%r,run_name='__main__')"%str(worker)
        self.assertEqual(subprocess.run([sys.executable,'-c',code],input=b'',capture_output=True).returncode,5)
        class Proc:
            returncode=5; pid=0
            async def communicate(self,raw): return b'',b''
        async def start(*a,**k): return Proc()
        with patch.object(document.asyncio,'create_subprocess_exec',start):
            with self.assertRaisesRegex(ValueError,'Linux or macOS'): await document.extract_document('image',b'\x89PNG\r\n\x1a\n','en')

    async def test_missing_ocr_is_clear(self):
        with patch.dict('os.environ',{'PATH':''}):
            with self.assertRaisesRegex(ValueError,'Local OCR unavailable'):
                await document.extract_document('image',b'\x89PNG\r\n\x1a\n','en')
