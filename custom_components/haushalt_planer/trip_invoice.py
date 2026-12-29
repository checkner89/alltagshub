"""Invoices for a trip: small private files on disk, and what can be read from them.

A file has no address of its own. Only adults of the household read it, through the trip it belongs to.
What was read is a suggestion for the form and never entered by itself.
"""
from datetime import date
import base64
import re
from .message_media import MAX_PHOTO,_bytes,_meta,new_photo

MAX_FILE=2560*1024
MAX_FILES=3
MIMES=('application/pdf','image/jpeg')
IBAN=re.compile(r'\b([A-Z]{2}\d{2}(?:[ \u00a0]?[A-Z0-9]{2,4}){3,8})\b')

def new_file(payload):
    """Returns (bytes, description). A photo is written anew, a PDF stays as it is."""
    name=payload.get('name')
    name=' '.join(''.join(c for c in name if c.isprintable() and c not in '/\\').split())[:80] if isinstance(name,str) else ''
    if payload.get('mime')=='application/pdf':
        raw=_bytes(payload.get('data'),MAX_FILE)
        if not raw.startswith(b'%PDF-') or len(raw)>MAX_FILE: raise ValueError('Die Datei ist nicht lesbar.')
        meta=_meta('file','application/pdf',raw)
    else: raw,meta=new_photo(payload.get('data'))
    return raw,{**{k:meta[k] for k in ('id','mime','size')},'name':name or ('Rechnung.pdf' if meta['mime']=='application/pdf' else 'Rechnung.jpg')}

def described(value):
    """A description from a backup. The file itself may be missing, then opening it says so."""
    if not isinstance(value,list) or len(value)>MAX_FILES: raise ValueError('Ungültige Eingabe.')
    out=[]
    for x in value:
        if not isinstance(x,dict) or not re.fullmatch(r'[0-9a-f]{24}',str(x.get('id'))) or x.get('mime') not in MIMES or type(x.get('size')) is not int or not 0<x['size']<=max(MAX_FILE,MAX_PHOTO) or not isinstance(x.get('name'),str) or not 0<len(x['name'])<=80: raise ValueError('Ungültige Eingabe.')
        out.append({k:x[k] for k in ('id','mime','size','name')})
    return out

def ids(data): return {f['id'] for x in (data.get('trips') or {}).get('rows',[]) for y in x.get('pays',[]) for f in y.get('files',[])}
def find(data,trip,pay,fid):
    for x in (data.get('trips') or {}).get('rows',[]):
        for y in x.get('pays',[]) if x['id']==trip else []:
            for f in y.get('files',[]) if y['id']==pay else []:
                if f['id']==fid: return f
    raise ValueError('Diese Datei gibt es nicht mehr.')
def answer(meta,raw): return {'mime':meta['mime'],'name':meta['name'],'data':base64.b64encode(raw).decode('ascii')}

# ---- account numbers ----
def clean_iban(value):
    """Without blanks and in capitals. The check digits have to be right, a wrong account is worse than none."""
    if value in (None,''): return ''
    found=re.sub(r'\s','',value).upper() if isinstance(value,str) else ''
    if not re.fullmatch(r'[A-Z]{2}\d{2}[A-Z0-9]{11,30}',found) or int(''.join(str(int(c,36)) for c in found[4:]+found[:4]))%97!=1: raise ValueError('Diese IBAN stimmt nicht. Bitte prüfe sie.')
    return found

# ---- reading ----
DEPOSIT=r'anzahlung|down ?payment|deposit|acompte|arrhes|aanbetaling|anticipo|acconto|depositum|handpenning|zaliczka'
REST=r'rest(?:zahlung|betrag|summe)|remaining|balance due|outstanding|solde|restbedrag|restant|saldo|restbel(?:ø|o)b|slutbetalning|restbelopp|pozosta(?:ł|l)'
SECURITY=r'kaution|security deposit|caution|waarborg|borg\b|fianza|cauzione|kaucja'
TOTAL=r'zu zahlen|zahlbetrag|rechnungsbetrag|gesamt\w*|endbetrag|endsumme|summe|amount due|total\w*|to pay|à payer|montant|te betalen|totaal|a pagar|importe|da pagare|importo|totale|at betale|i alt|att betala|totalt|do zap(?:ł|l)aty|razem|suma'
DUE=r'fällig|zahlbar bis|zu zahlen bis|bis zum|bis spätestens|spätestens|zahlungsziel|due|payable by|pay by|no later than|échéance|avant le|au plus tard|vervaldatum|uiterlijk|vóór|vencimiento|antes del|fecha límite|scadenza|entro|forfald\w*|senest|förfallo\w*|senast|termin p(?:ł|l)atno(?:ś|s)ci|p(?:ł|l)atne do'
NO_TOTAL=r'mwst|ust\b|steuer|\bvat\b|\btax\b|netto|\btva\b|\bbtw\b|\biva\b|moms|zwischensumme|subtotal|sous-total|pro nacht|per night|bereits bezahlt|already paid'
MONTHS=('jan','feb','mär|mar|mrz|maa','apr','mai|may|mei','jun','jul','aug','sep','okt|oct','nov','dez|dec')
SIGNS={'€':'EUR','eur':'EUR','euro':'EUR','$':'USD','usd':'USD','£':'GBP','gbp':'GBP','chf':'CHF','fr.':'CHF','dkk':'DKK','sek':'SEK','nok':'NOK','kr':'KR','kr.':'KR','zł':'PLN','pln':'PLN','czk':'CZK','kč':'CZK','huf':'HUF','aud':'AUD','cad':'CAD','jpy':'JPY','¥':'JPY','try':'TRY','₺':'TRY','isk':'ISK','hrk':'HRK','ron':'RON','bgn':'BGN','nzd':'NZD'}
_SIGN='|'.join(sorted((re.escape(x) for x in SIGNS),key=len,reverse=True))
AMOUNT=re.compile(r'(?<![\w.,/-])(?P<a>'+_SIGN+r')?\s?(?P<n>\d{1,3}(?:[.,\' \u00a0\u202f]\d{3})+(?:[.,]\d{2})?|\d{1,7}[.,]\d{2}|\d{1,7}(?:,-)?)(?![\d.,]*\d)\s?(?P<b>'+_SIGN+r')?(?!\w)',re.I)

def _cents(raw):
    raw=re.sub(r"[' \u00a0\u202f]",'',raw).removesuffix(',-')
    if m:=re.fullmatch(r'(.*)[.,](\d{2})',raw): whole,rest=m[1],m[2]
    else: whole,rest=raw,'00'
    return int(re.sub(r'\D','',whole) or 0)*100+int(rest)

def _amounts(line):
    """Only numbers that look like money: with a currency next to them or with two decimals."""
    out=[]
    for m in AMOUNT.finditer(line):
        sign=SIGNS.get((m['a'] or m['b'] or '').lower(),'')
        if not sign and not re.search(r'[.,]\d{2}$',m['n']) or re.match(r'\s*%',line[m.end():]): continue
        if not sign and re.match(r'\.?\d{2,4}\b',line[m.end('n'):]): continue
        value=_cents(m['n'])
        if 0<value<=10**8: out.append((value,sign))
    return out

_WORD=r'((?:'+'|'.join(MONTHS)+r'|gen|fév|fev|avr|jui|aoû|aou|déc|ene|abr|ago|dic|mag|giu|lug|set|ott|maj|okt|sty|lut|kwi|cze|lip|sie|wrz|paź|paz|lis|gru)[a-zà-ÿźńśćłęąó]*)'
_LATE=(('gen|ene|sty',1),('fév|fev|lut',2),('avr|abr|kwi',4),('mag|maj',5),('giu|cze|juin',6),('lug|lip|juil',7),('aoû|aou|ago|sie',8),('set|wrz',9),('ott|paź|paz',10),('lis',11),('déc|dic|gru',12))
_ISO=re.compile(r'\b(\d{4})-(\d{2})-(\d{2})\b')
_SHORT=re.compile(r'\b(\d{1,2})[./-]\s?(\d{1,2})[./-]\s?(\d{4}|\d{2})\b')
_LONG=re.compile(r'\b(\d{1,2})\.?\s?(?:de\s)?'+_WORD+r'\.?,?\s?(?:de\s)?(\d{4})\b',re.I)
_ENGLISH=re.compile(r'\b'+_WORD+r'\.?\s(\d{1,2}),?\s(\d{4})\b',re.I)
def _month(word):
    word=word.lower()
    return next((n for x,n in _LATE if re.match(x,word)),0) or next((i for i,x in enumerate(MONTHS,1) if re.match(x,word)),0)
def _dates(line,today):
    rows=[(int(y),int(m),int(d)) for y,m,d in _ISO.findall(line)]
    for d,m,y in _SHORT.findall(line):
        year=int(y)+(2000 if len(y)==2 else 0); d,m=int(d),int(m); rows.append((year,m,d) if m<=12 else (year,d,m))
    rows+=[(int(y),_month(w),int(d)) for d,w,y in _LONG.findall(line)]+[(int(y),_month(w),int(d)) for w,d,y in _ENGLISH.findall(line)]
    out=[]
    for y,m,d in rows:
        try: found=date(y,m,d)
        except ValueError: continue
        if today.year-1<=found.year<=today.year+3: out.append(found)
    return out

def read(text,today,currency=''):
    """What is to be paid, until when and where to. Empty when nothing is certain enough."""
    lines=[' '.join(x.split()) for x in str(text)[:48000].splitlines()]; lines=[x for x in lines if x][:1500]; found={}; foreign=''
    def has(words,line): return re.search(r'(?<!\w)(?:'+words+')',line,re.I)
    def money(i):
        """The amount of this line, or of the next one when the heading stands alone."""
        for n in (i,i+1):
            if n<len(lines) and (n==i or not any(has(w,lines[n]) for w in (DEPOSIT,REST,SECURITY,TOTAL))) and (rows:=_amounts(lines[n])): return rows[-1]
        return None
    def due(i):
        for n in (i,i+1):
            if n>=len(lines): break
            m=has(DUE,lines[n]); days=_dates(lines[n][m.start():],today) if m else []
            # The date may stand alone below its heading.
            if m and not days and n+1<len(lines) and len(lines[n+1])<24: days=_dates(lines[n+1],today)
            if days: return max(days).isoformat()
        return ''
    for i,line in enumerate(lines):
        kind='security' if has(SECURITY,line) else 'deposit' if has(DEPOSIT,line) else 'rest' if has(REST,line) else 'total' if has(TOTAL,line) and not has(NO_TOTAL,line) else ''
        got=money(i) if kind else None
        if not got: continue
        value,sign=got
        if sign and currency and sign!=currency and not (sign=='KR' and currency in ('DKK','SEK','NOK','ISK')): foreign=foreign or sign; continue
        old=found.get(kind)
        if old is None or kind=='total' and value>old['cents']: found[kind]={'kind':kind,'cents':value,'due':due(i)}
        elif not old['due'] and value==old['cents']: old['due']=due(i)
    # A single amount with a date somewhere else on the page belongs to that date.
    late=[d for i in range(len(lines)) if (d:=due(i))]
    rows=[found[k] for k in ('deposit','rest','security') if k in found]
    if not any(x['kind'] in ('deposit','rest') for x in rows) and 'total' in found: rows.insert(0,{**found['total'],'kind':'rest'})
    if len(rows)==1 and not rows[0]['due'] and late: rows[0]['due']=late[0]
    out={'rows':rows[:3],'due':late[0] if late else '','iban':'','ref':'','currency':foreign if not rows else ''}
    for m in IBAN.finditer('\n'.join(lines).upper()):
        raw=re.sub(r'\s','',m[1])
        # Words behind the number may look like a part of it, so the longest one with right check digits counts.
        for n in range(min(34,len(raw)),14,-1):
            try: out['iban']=clean_iban(raw[:n]); break
            except ValueError: continue
        if out['iban']: break
    for words in (r'verwendungszweck|payment reference|reference|référence|betalingskenmerk|referencia|causale|betalingsreference',r'rechnungs-?\s?(?:nr\.?|nummer)|invoice (?:no\.?|number|#)|facture n°|factuurnummer|fakturanummer|faktura nr|numero fattura|buchungs-?\s?(?:nr\.?|nummer|code)|booking (?:no\.?|number|code|reference)'):
        for line in lines:
            if (m:=re.search(r'(?<!\w)(?:'+words+r')\s*[:.#]?\s*([A-Z0-9][A-Z0-9/ .-]{2,39})',line,re.I)) and re.search(r'\d',m[1]) and not _dates(m[1],today): out['ref']=m[1].strip(' .-')[:40]; break
        if out['ref']: break
    return out

def transfer_code(pay,currency):
    """The code banking apps read, for a transfer in euros. The bank app shows everything before anybody confirms."""
    if currency!='EUR' or not pay.get('iban') or not pay.get('to') or not 0<pay['cents']<=99999999999: return ''
    from .wall_actions import picture
    line=lambda value,limit: ' '.join(value.split())[:limit]
    return picture('\n'.join(('BCD','002','1','SCT','',line(pay['to'],70),pay['iban'],'EUR%d.%02d'%divmod(pay['cents'],100),'','',line(pay.get('ref',''),140))))
