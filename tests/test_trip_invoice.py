"""Invoices of a trip: what the form may take over, account numbers and the files themselves. All data is invented."""
import base64
import io
import sys
import types
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path

from PIL import Image

pkg=types.ModuleType("invoice_tests"); pkg.__path__=[str(Path(__file__).resolve().parents[1]/"custom_components"/"haushalt_planer")]; sys.modules[pkg.__name__]=pkg
from invoice_tests import message_media, trip_invoice as invoice, trip_pays

TODAY = date(2027, 1, 10)
IBAN = "DE89370400440532013000"
PDF = b"%PDF-1.4\n%fictional\n"


def found(text, currency="EUR"):
    return invoice.read(text, TODAY, currency)


def pays(text, currency="EUR"):
    return [(x["kind"], x["cents"], x["due"]) for x in found(text, currency)["rows"]]


class Reading(unittest.TestCase):
    def test_a_german_booking_with_deposit_and_rest(self):
        text = """Ferienhaus Dünenblick
        Rechnungsnummer: FH-2027-118
        Rechnungsdatum: 08.01.2027
        Mietpreis 7 Nächte 840,00 €
        Endreinigung 60,00 €
        Gesamtbetrag 900,00 €
        darin enthalten MwSt. 7 % 58,88 €
        Anzahlung (20 %) 180,00 € fällig am 20.01.2027
        Restzahlung 720,00 € fällig bis spätestens 01.06.2027
        Kaution 200,00 €
        IBAN: DE89 3704 0044 0532 0130 00 BIC COBADEFFXXX
        Verwendungszweck: FH-2027-118"""
        self.assertEqual(pays(text), [("deposit", 18000, "2027-01-20"), ("rest", 72000, "2027-06-01"), ("security", 20000, "")])
        self.assertEqual((found(text)["iban"], found(text)["ref"]), (IBAN, "FH-2027-118"))

    def test_only_a_total(self):
        self.assertEqual(pays("Hotel Bergruh\nZwischensumme 300,00 €\nGesamtbetrag: 1.234,50 €\nZahlbar bis 15.02.2027"), [("rest", 123450, "2027-02-15")])

    def test_heading_and_amount_on_lines_of_their_own(self):
        self.assertEqual(pays("Zu zahlen\n480,00 €\nFällig am\n1. März 2027"), [("rest", 48000, "2027-03-01")])

    def test_other_languages(self):
        for text, currency, want in (
            ("Total amount due £1,250.00\nPayable by 5 March 2027", "GBP", [("rest", 125000, "2027-03-05")]),
            ("Deposit $200.00 due March 5, 2027\nBalance due $800.00 due April 1, 2027", "USD", [("deposit", 20000, "2027-03-05"), ("rest", 80000, "2027-04-01")]),
            ("Acompte 150,00 € avant le 20/01/2027\nSolde 350,00 € au plus tard 01/05/2027", "EUR", [("deposit", 15000, "2027-01-20"), ("rest", 35000, "2027-05-01")]),
            ("Aanbetaling € 100,00 uiterlijk 20-01-2027", "EUR", [("deposit", 10000, "2027-01-20")]),
            ("Anticipo 90,00 € vencimiento 20/01/2027", "EUR", [("deposit", 9000, "2027-01-20")]),
            ("Acconto 90,00 € entro il 20/01/2027", "EUR", [("deposit", 9000, "2027-01-20")]),
            ("Balance due EUR 600.00 due 2027-02-10", "EUR", [("rest", 60000, "2027-02-10")]),
            ("Solde 350,00 € avant le 2 août 2027", "EUR", [("rest", 35000, "2027-08-02")]),
            ("Totale 350,00 € entro il 3 luglio 2027", "EUR", [("rest", 35000, "2027-07-03")]),
            ("Importe 350,00 € antes del 4 de enero de 2028", "EUR", [("rest", 35000, "2028-01-04")]),
            ("Razem 350,00 zł płatne do 5 września 2027", "PLN", [("rest", 35000, "2027-09-05")]),
            ("Depositum 1.500,00 kr. senest 20.01.2027", "DKK", [("deposit", 150000, "2027-01-20")]),
            ("Handpenning 1 500,00 kr senast 2027-01-20", "SEK", [("deposit", 150000, "2027-01-20")]),
            ("Zaliczka 400,00 zł termin płatności 20.01.2027", "PLN", [("deposit", 40000, "2027-01-20")]),
        ):
            with self.subTest(text=text):
                self.assertEqual(pays(text, currency), want)

    def test_nothing_is_guessed(self):
        for text in ("", "Vielen Dank für eure Buchung!", "Gesamtbetrag folgt", "Anreise 01.06.2027 ab 16 Uhr\nPersonen gesamt 4", "Gesamt 7 Nächte", "MwSt. gesamt 19,00 €"):
            with self.subTest(text=text):
                self.assertEqual(pays(text), [])

    def test_another_currency_is_named_but_not_taken_over(self):
        got = found("Anzahlung 2.500,00 DKK fällig 20.01.2027")
        self.assertEqual((got["rows"], got["currency"], got["due"]), ([], "DKK", "2027-01-20"))

    def test_a_date_that_does_not_exist_is_left_out(self):
        self.assertEqual(pays("Restzahlung 10,00 € fällig 31.02.2027"), [("rest", 1000, "")])

    def test_strange_text_ends_quickly(self):
        for text in ("9" * 48000, "1.234 " * 8000, "DE89 " * 9000, "total " * 8000, "a\n" * 24000):
            started = datetime.now()
            found(text)
            self.assertLess((datetime.now() - started).total_seconds(), 2)


class Accounts(unittest.TestCase):
    def test_check_digits(self):
        self.assertEqual(invoice.clean_iban("de89 3704 0044 0532 0130 00"), IBAN)
        self.assertEqual(invoice.clean_iban(""), "")
        for wrong in ("DE89370400440532013001", "DE89", "hello", 7, "DE8937040044053201300ü"):
            with self.assertRaises(ValueError):
                invoice.clean_iban(wrong)


def trip():
    return {"id": "t", "title": "Meer", "people": ["alex"], "pays": []}


def change(row, action, **payload):
    trip_pays.change(row, {"action": action, **payload}, datetime(2027, 1, 10, 12), "Alex", {"main"})
    return row["pays"]


class Payments(unittest.TestCase):
    def test_account_belongs_to_a_transfer_only(self):
        row = trip()
        pay = change(row, "trip_pay_save", kind="deposit", cents=100, method="transfer", to="Ferienhaus", iban="DE89 3704 0044 0532 0130 00", ref="FH 1")[0]
        self.assertEqual((pay["to"], pay["iban"], pay["ref"]), ("Ferienhaus", IBAN, "FH 1"))
        pay = change(row, "trip_pay_save", pay=pay["id"], method="debit")[0]
        self.assertEqual((pay["method"], pay["to"], pay["iban"], pay["ref"]), ("debit", "", "", ""))
        with self.assertRaises(ValueError):
            change(row, "trip_pay_save", kind="rest", cents=100, method="barter")
        with self.assertRaises(ValueError):
            change(row, "trip_pay_save", kind="rest", cents=100, method="transfer", iban="DE00")

    def test_entries_from_before_keep_working(self):
        old = {"id": "a", "kind": "rest", "name": "", "cents": 500, "due": "2027-01-11", "place": "", "remind": True, "paid": "", "paid_by": "", "kitty": False, "told": []}
        row = {**trip(), "pays": [dict(old)]}
        self.assertEqual(change(row, "trip_pay_save", pay="a", cents=600)[0]["method"], "")
        self.assertEqual(trip_pays.restore([old], {"main"})[0]["files"], [])
        row = {**trip(), "pays": [dict(old)]}
        jobs = trip_pays.notices([row], datetime(2027, 1, 10, 19), {"alex": "notify.a"})
        self.assertEqual(jobs[0]["method"], "")

    def test_a_debit_is_announced_and_not_called_overdue(self):
        say = lambda left, method: trip_pays.message({"title": "Meer", "kind": "rest", "name": "", "cents": 500, "left": left, "method": method}, "de", lambda lang, de, en: de, lambda c: "5 €")[1]
        self.assertIn("Wird morgen abgebucht.", say(1, "debit"))
        self.assertIn("Müsste abgebucht sein.", say(-1, "debit"))
        self.assertIn("Überfällig.", say(-1, "transfer"))
        self.assertIn("In bar", say(1, "cash"))
        self.assertNotIn("In bar", say(-1, "cash"))

    def test_files_come_and_go(self):
        row = trip()
        stored = lambda n: {"id": f"{n:024x}", "mime": "application/pdf", "size": 10, "name": "Rechnung.pdf"}
        pay = change(row, "trip_pay_save", kind="deposit", cents=100, stored=stored(1))[0]
        for n in (2, 3):
            change(row, "trip_file_add", pay=pay["id"], stored=stored(n))
        for action in ("trip_file_add", "trip_pay_save"):
            with self.assertRaises(ValueError):
                change(row, action, pay=pay["id"], stored=stored(4))
        data = {"trips": {"rows": [row]}}
        self.assertEqual(invoice.ids(data), {f"{n:024x}" for n in (1, 2, 3)})
        self.assertEqual(invoice.find(data, "t", pay["id"], f"{2:024x}")["name"], "Rechnung.pdf")
        for wrong in (("x", pay["id"], f"{2:024x}"), ("t", "x", f"{2:024x}"), ("t", pay["id"], "../../secrets")):
            with self.assertRaises(ValueError):
                invoice.find(data, *wrong)
        change(row, "trip_file_delete", pay=pay["id"], file=f"{2:024x}")
        self.assertEqual(len(row["pays"][0]["files"]), 2)
        self.assertEqual(trip_pays.restore(row["pays"], {"main"})[0]["files"], row["pays"][0]["files"])


class Files(unittest.TestCase):
    def send(self, raw, **extra):
        return invoice.new_file({"data": base64.b64encode(raw).decode(), "mime": "application/pdf", "name": "Rechnung.pdf", **extra})

    def test_a_pdf_stays_as_it_is_and_a_photo_loses_its_place(self):
        raw, meta = self.send(PDF)
        self.assertEqual((raw, meta["mime"], meta["name"], meta["size"]), (PDF, "application/pdf", "Rechnung.pdf", len(PDF)))
        picture = Image.new("RGB", (60, 40), "white")
        exif = Image.Exif()
        exif[0x010E] = "at home"
        out = io.BytesIO()
        picture.save(out, "JPEG", exif=exif)
        raw, meta = self.send(out.getvalue(), mime="image/jpeg", name="../../foto\n.jpg")
        self.assertNotIn(b"at home", raw)
        self.assertEqual((meta["mime"], meta["name"]), ("image/jpeg", "....foto.jpg"))
        self.assertEqual(self.send(PDF, name=None)[1]["name"], "Rechnung.pdf")

    def test_wrong_files_are_refused(self):
        for raw, extra in ((b"<html>", {}), (PDF, {"mime": "image/jpeg"}), (PDF + b"0" * invoice.MAX_FILE, {}), (PDF, {"mime": "text/html"})):
            with self.assertRaises(ValueError):
                self.send(raw, **extra)
        with self.assertRaises(ValueError):
            invoice.new_file({"mime": "application/pdf", "data": 7})

    def test_the_folder(self):
        with tempfile.TemporaryDirectory() as path:
            files = message_media.Files(path + "/trips")
            raw, meta = self.send(PDF)
            files.save(meta["id"], raw)
            self.assertEqual(base64.b64decode(invoice.answer(meta, files.read(meta["id"]))["data"]), PDF)
            files.drop([meta["id"]])
            with self.assertRaises(ValueError):
                files.read(meta["id"])


if __name__ == "__main__":
    unittest.main()
