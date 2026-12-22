import sys,types,unittest
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
from uuid import uuid4
name='bank_import_test_package'
p=types.ModuleType(name);p.__path__=[str(Path(__file__).resolve().parents[1]/'custom_components'/'haushalt_planer')]
sys.modules[name]=p
from bank_import_test_package.finance import change_finance,change_entry
from bank_import_test_package import bank_import as bi
from bank_import_test_package import enable_banking as eb
from bank_import_test_package.private_hub import mutate,export_record,restore_record

CSV='''"Kontonummer:";"DE00 1234 5678";
"Zeitraum:";"01.12.2026 - 13.12.2026";

"Buchungstag";"Wertstellung";"Buchungstext";"Auftraggeber / Begünstigter";"Verwendungszweck";"Betrag (EUR)"
"12.12.2026";"12.12.2026";"Lastschrift";"REWE Markt";"Einkauf 123";"-42,50"
"01.12.2026";"01.12.2026";"Gutschrift";"Arbeitgeber GmbH";"Gehalt Dezember";"3.210,00"
'''
CAMT='''<?xml version="1.0"?><Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.02"><BkToCstmrStmt><Stmt>
<Ntry><Amt Ccy="EUR">42.50</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts>BOOK</Sts><BookgDt><Dt>2026-12-12</Dt></BookgDt><AcctSvcrRef>ABC1</AcctSvcrRef>
<NtryDtls><TxDtls><RltdPties><Cdtr><Nm>REWE</Nm></Cdtr></RltdPties><RmtInf><Ustrd>Einkauf</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry>
<Ntry><Amt Ccy="EUR">10.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><Sts>PDNG</Sts><BookgDt><Dt>2026-12-13</Dt></BookgDt></Ntry>
</Stmt></BkToCstmrStmt></Document>'''

class BankImportTests(unittest.TestCase):
    def setUp(self):
        self.data={};self.user='owner';self.book_id=uuid4().hex
        change_finance(self.data,{'action':'create','id':self.book_id,'name':'Konto'},self.user,{self.user})
        self.book=self.data['books'][self.book_id]
    def test_amounts_dates_and_csv_columns(self):
        self.assertEqual([bi.parse_amount(v) for v in ('1.234,56','-42,50','1,234.56','12.5','42,50-','x')],[123456,-4250,123456,1250,-4250,None])
        self.assertEqual([bi.parse_day(v) for v in ('12.12.2026','1.2.26','2026-12-01','31.02.2026')],['2026-12-12','2026-02-01','2026-12-01',None])
        rows=bi.parse_statement(CSV)
        self.assertEqual([(r['date'],r['amount'],r['direction']) for r in rows],[('2026-12-12',4250,'expense'),('2026-12-01',321000,'income')])
        self.assertEqual(rows[0]['note'],'REWE Markt · Einkauf 123')
        separate=bi.parse_statement('Datum,Beschreibung,Soll,Haben\n05.12.2026,Miete,800.00,\n06.12.2026,Erstattung,,25.00\n')
        self.assertEqual([(r['amount'],r['direction']) for r in separate],[(80000,'expense'),(2500,'income')])
    def test_camt_books_only_booked_entries_and_refuses_entities(self):
        rows=bi.parse_statement(CAMT)
        self.assertEqual(len(rows),1);self.assertEqual((rows[0]['amount'],rows[0]['direction'],rows[0]['note']),(4250,'expense','REWE · Einkauf'))
        with self.assertRaises(ValueError): bi.parse_statement('<!DOCTYPE x [<!ENTITY a "b">]><Document/>')
        with self.assertRaises(ValueError): bi.parse_statement('no table here')
    def test_preview_commit_is_idempotent_and_keeps_import_key(self):
        preview=bi.preview(self.data,self.user,{'book_id':self.book_id,'document':CSV})
        self.assertEqual((preview['new'],preview['duplicates'],preview['expense'],preview['income']),(2,0,4250,321000))
        with self.assertRaises(ValueError): mutate(self.data,'finance',{'area':'import','book_id':self.book_id,'revision':self.book['revision'],'document':CSV},self.user,{self.user},datetime.now(timezone.utc))
        self.assertTrue(mutate(self.data,'finance',{'area':'import','book_id':self.book_id,'revision':self.book['revision'],'document':CSV,'confirmation':'IMPORT_BANK'},self.user,{self.user},datetime.now(timezone.utc)))
        self.assertEqual(len(self.book['entries']),2)
        self.assertFalse(mutate(self.data,'finance',{'area':'import','book_id':self.book_id,'revision':self.book['revision'],'document':CSV,'confirmation':'IMPORT_BANK'},self.user,{self.user},datetime.now(timezone.utc)))
        self.assertEqual(bi.preview(self.data,self.user,{'book_id':self.book_id,'document':CSV})['duplicates'],2)
        entry=next(iter(self.book['entries'].values()))
        change_entry(self.data,{'action':'edit','book_id':self.book_id,'revision':self.book['revision'],'id':entry['id'],'amount':entry['amount'],'direction':entry['direction'],'status':'booked','date':entry['date'],'category':'Lebensmittel','note':entry['note']},self.user)
        self.assertTrue(entry['id'] in self.book['entries'] and self.book['entries'][entry['id']]['import_key'])
        doc=export_record(self.data,'finance',self.user,self.book_id)
        rid=restore_record(self.data,'finance',self.user,{self.user},doc,datetime.now(timezone.utc))
        self.assertEqual(sorted(r.get('import_key') for r in self.data['books'][rid]['entries'].values()),sorted(r['import_key'] for r in self.book['entries'].values()))
        with self.assertRaises(PermissionError): bi.preview(self.data,'outsider',{'book_id':self.book_id,'document':CSV})

class EnableBankingTests(unittest.TestCase):
    def test_pending_state_links_and_transactions(self):
        store=eb.initial();now=datetime(2026,12,13,12,tzinfo=timezone.utc)
        state=eb.new_pending(store,'u','book',now)
        self.assertIsNone(eb.take_pending(store,'other',now))
        self.assertEqual(eb.take_pending(store,state,now)['book'],'book')
        self.assertIsNone(eb.take_pending(store,state,now))
        # Started in the app: the answer of the bank leads back there.
        self.assertNotIn('app',eb.take_pending(store,eb.new_pending(store,'u','book',now),now))
        self.assertTrue(eb.take_pending(store,eb.new_pending(store,'u','book',now,True),now)['app'])
        late=eb.new_pending(store,'u','book',now)
        self.assertIsNone(eb.take_pending(store,late,now+timedelta(minutes=16)))
        session={'session_id':'s1','aspsp':{'name':'Sparkasse','country':'DE'},'access':{'valid_until':'2027-03-13T12:00:00+00:00'},'accounts':[{'uid':'a1','account_id':{'iban':'DE89370400440532013000'},'name':'Girokonto'},{'uid':'a1'}]}
        self.assertEqual(eb.add_session(store,'book','u',session,now),1)
        self.assertEqual(eb.links_for(store,'book')[0]['iban'],'DE89 … 3000')
        tx=[{'transaction_amount':{'amount':'42.50','currency':'EUR'},'credit_debit_indicator':'DBIT','status':'BOOK','booking_date':'2026-12-12','creditor':{'name':'REWE'},'remittance_information':['Einkauf'],'entry_reference':'R1'},{'transaction_amount':{'amount':'5','currency':'EUR'},'credit_debit_indicator':'CRDT','status':'PDNG','booking_date':'2026-12-13'}]
        rows=eb.transaction_rows('a1',tx)
        self.assertEqual([(r['amount'],r['direction'],r['note']) for r in rows],[(4250,'expense','REWE · Einkauf')])
        self.assertEqual(eb.sync_start({'last_sync':''},date(2026,12,13)),'2026-09-14')
        self.assertEqual(eb.sync_start({'last_sync':'2026-12-10T08:00:00+00:00'},date(2026,12,13)),'2026-12-03')
        for bad in ('short','has space in it!'):
            with self.assertRaises(ValueError): eb.clean_app_id(bad)
        with self.assertRaises(ValueError): eb.clean_key('not a key')

if __name__=='__main__': unittest.main()
