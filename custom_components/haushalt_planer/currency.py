"""One currency for the whole household. Amounts are never converted, only labelled."""

# Every amount counts hundredths. Currencies with thousandths (KWD) would lose a digit, and very small ones (IDR, VND)
# would run into the limits of single amounts, so both are left out. The same list as static/money.js.
CURRENCIES=("EUR","USD","GBP","CHF","AED","ALL","AMD","ARS","AUD","AZN","BAM","BDT","BOB","BRL","BWP","CAD","CLP","CNY","CRC","CZK","DKK","DOP","DZD","EGP","GEL","GHS","GTQ","HKD","HNL","HUF","ILS","INR","ISK","JMD","JPY","KES","KRW","KZT","LKR","MAD","MDL","MKD","MUR","MXN","MYR","NAD","NGN","NIO","NOK","NPR","NZD","PEN","PHP","PKR","PLN","QAR","RON","RSD","SAR","SEK","SGD","THB","TRY","TTD","TWD","UAH","UYU","ZAR")
# Signs people and receipts put next to an amount.
SIGNS=r"R\$|A\$|C\$|kr\.?|zł|Kč|Fr\.|Ft\b|[€$£¥₹₪₺₴₩₱฿₦]"
UNITS=("metric","us","uk")

def clean_currency(value):
    """Empty follows Home Assistant."""
    if not isinstance(value,str) or value and value not in CURRENCIES: raise ValueError('Ungültige Währung.')
    return value

def household_currency(own,home_assistant):
    return next((x for x in (own,home_assistant) if x in CURRENCIES),'EUR')

def clean_units(value):
    """Shown units of the vehicles. Everything is stored in kilometres and litres."""
    if not isinstance(value,str) or value and value not in UNITS: raise ValueError('Ungültige Einheiten.')
    return value

def sensor_km(value,unit):
    return round(value*1.609344) if unit=='mi' else int(value)
