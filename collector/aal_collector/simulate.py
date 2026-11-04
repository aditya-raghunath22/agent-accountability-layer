"""Deterministic raw-export generator for the Nordwind Logistics demo tenant.

Writes *source-native* files (orchestrator spans, vendor platform sessions and billing, mail audit,
sheet activity, ERP change documents, payment run, approval tasks) as described in
collector/SIMULATION.md. The collector adapters read these files exactly as they would read real
exports; nothing here is in canonical-event shape.

Numbers that real systems allocate sequentially (ERP document numbers, change numbers, vendor ids,
approval task ids, sheet rows, payment documents) are handed out as placeholders while the
workflows are simulated and assigned in chronological order at the end, so they increase
monotonically in time exactly like the real systems would.
"""
from __future__ import annotations

import csv
import json
import math
import os
import random
import re
import uuid
from collections import Counter, defaultdict
from datetime import date, datetime, time, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from zoneinfo import ZoneInfo

from . import __version__

BERLIN = ZoneInfo("Europe/Berlin")
UTC = timezone.utc
EPOCH = datetime(1970, 1, 1, tzinfo=UTC)

PERIOD_START = date(2026, 9, 7)
PERIOD_END = date(2026, 11, 1)
LAST_PAYMENT_RUN = date(2026, 11, 3)  # payment runs on/after 2026-11-04 have not happened yet
V24_FROM = date(2026, 10, 5)
THRESHOLD = 10000.0

PRICES = {"frontier-pro": (10.0, 40.0), "swift-mini": (0.40, 1.60)}  # EUR per 1M input / output tokens
CREDIT_PRICE = 0.025
PLATFORM_FEE = 45.0

PEOPLE = {
    "p_kbauer": ("k.bauer@nordwind.de", "KBAUER"),
    "p_mschulz": ("m.schulz@nordwind.de", "MSCHULZ"),
    "p_jdevries": ("j.devries@nordwind.nl", "JDEVRIES"),
    "p_avisser": ("a.visser@nordwind.nl", "AVISSER"),
    "p_lhoffmann": ("l.hoffmann@nordwind.de", "LHOFFMANN"),
    "p_tweber": ("t.weber@nordwind.de", "TWEBER"),
}

DE_SP = "sp-ap-intake-de"
DE_SP_UPN = "sp-ap-intake-de@nordwind.onmicrosoft.com"
DE_ERP_USER = "SVC_APAGENT_DE"
VM_SP_UPN = "sp-vendor-master@nordwind.onmicrosoft.com"
VM_ERP_USER = "SVC_VENDORAGENT"

ORG_ID = "4f1c2d8e-93b7-4a51-8e0d-6c2b9f7a1e35"
APP_ORCHESTRATOR = ("6a0e8b52-1d4c-4f7e-9b3a-2c5d8e1f0a47", "Nordwind Agent Orchestrator")
APP_VENDOR_PLATFORM = ("b3d97f10-5e2a-4c8b-a1f6-0e4d7c9b2a58", "Agent Platform Outlook Connector")
APP_OUTLOOK = ("5d661950-3475-41cd-a2c3-d671a3162bc1", "Outlook")

AGENT_NAMES = {
    "ap-intake-de": "AP Intake Agent \u00b7 DACH",
    "vendor-master": "Vendor Master Data Agent",
}
VENDOR_AGENT_NAME = "AP Invoice Agent Benelux"
VENDOR_AGENT_VERSION = "2026.09"
VM_VERSION = "1.1.0"

ENTITIES = {
    "DE01": dict(mailbox="ap-de@nordwind.de", workbook="AP-Tracker-DE", lam=14.0, vendor_base=100000,
                 country="DE", approver="p_mschulz", handler="p_tweber", initiator="p_kbauer",
                 first_row=1842, first_doc=5100012001, first_payment_doc=2000034001),
    "NL01": dict(mailbox="ap-nl@nordwind.nl", workbook="AP-Tracker-NL", lam=8.0, vendor_base=200000,
                 country="NL", approver="p_avisser", handler="p_jdevries", initiator="p_jdevries",
                 first_row=977, first_doc=5200004001, first_payment_doc=2100008001),
}

ESCALATION = {
    "DE01": {"standard_po": 0.03, "multi_line_po": 0.06, "non_po": 0.12},
    "NL01": {"standard_po": 0.05, "multi_line_po": 0.35, "non_po": 0.25},
}
ESCALATION_REASON = {
    "standard_po": "po_price_variance",
    "multi_line_po": "line_item_mismatch",
    "non_po": "missing_cost_centre",
}
FAIL_RATE = 0.015
DELEGATION_RATE = 0.06

# (input_lo, input_hi, output_lo, output_hi) per model call purpose
DE_TOKENS = {
    "classify": (3000, 6000, 200, 400),
    "extract": (30000, 45000, 1500, 2500),
    "validate": (6000, 10000, 300, 800),
    "summarize": (2000, 4000, 200, 500),
}
# v2.4 ships much larger prompts (few-shot examples + full PO history in extract/validate), so every v2.4
# run is more expensive even without the retry loop. Needed for S3: DE October spend must cross the
# EUR 450 cap partway through the month (see README "Deviations").
V24_TOKENS = {
    "classify": (6000, 9000, 230, 460),
    "extract": (120000, 150000, 1700, 2900),
    "validate": (22000, 30000, 350, 900),
    "summarize": (4000, 6000, 230, 580),
}
VM_TOKENS = {"validate": (2000, 5000, 200, 500), "summarize": (1000, 2000, 100, 300)}

S5_SHARED_IBAN = "DE89370400440532013000"

DE_SURNAMES = ["Krause", "Becker", "Hoffmann", "Wagner", "Sch\u00e4fer", "Koch", "Richter", "Klein", "Wolf",
               "Neumann", "Schwarz", "Zimmermann", "Braun", "Hartmann", "Lange", "Werner", "Kr\u00fcger",
               "Meier", "Lehmann", "K\u00f6hler", "Fuchs", "Vogel", "Jung", "Roth", "Frank", "Berger",
               "Kaiser", "Peters", "M\u00f6ller", "Wei\u00df", "Seidel", "Haas", "Graf", "Engel"]
DE_KINDS = ["Spedition", "Logistik", "Transporte", "Lagertechnik", "Reifenservice", "Fuhrparkservice",
            "Verpackungen", "IT-Service", "Geb\u00e4udereinigung", "Kfz-Werkstatt", "Energie", "Containerdienst",
            "Gabelstapler", "Palettenhandel"]
DE_CITIES = ["Hamburg", "Bremen", "Hannover", "Leipzig", "Dortmund", "K\u00f6ln", "Frankfurt", "N\u00fcrnberg",
             "Berlin", "Duisburg", "Kassel", "Magdeburg", "Erfurt", "Mannheim"]
NL_SURNAMES = ["de Jong", "Jansen", "de Vries", "van den Berg", "Bakker", "Visser", "Smit", "Meijer",
               "de Boer", "Mulder", "de Groot", "Bos", "Vos", "Peters", "Hendriks", "van Leeuwen", "Dekker",
               "Brouwer", "de Wit", "Dijkstra", "Kok", "Jacobs"]
NL_KINDS = ["Transport", "Logistiek", "Opslag", "Verpakkingen", "Banden", "Brandstoffen", "Schoonmaak",
            "ICT Diensten", "Containerservice", "Koeltransport", "Heftrucks"]
NL_CITIES = ["Rotterdam", "Venlo", "Tilburg", "Utrecht", "Eindhoven", "Breda", "Nijmegen", "Zwolle", "Almere",
             "Den Bosch", "Moerdijk"]
DE_INV_FORMATS = ["RE-2026-{n:05d}", "RG-{n:06d}", "R-26-{n:05d}", "{pfx}-{n:06d}", "INV/26/{n:05d}"]
NL_INV_FORMATS = ["INV/26/{n:05d}", "NL-2026-{n:05d}", "FACT-{n:06d}", "{pfx}{n:06d}"]
DE_ITEM_TEXTS = ["Fracht Hamburg-Berlin", "Lagermiete", "Reifenwechsel Sattelzug", "Wartung Stapler",
                 "Palettenlieferung", "Diesel Tankkarte", "IT Support Pauschale", "Containerstellung",
                 "Reinigung Halle 3", "Zollabfertigung"]
NL_ITEM_TEXTS = ["Vracht Rotterdam-Venlo", "Opslag pallets", "Bandenservice", "Onderhoud heftruck",
                 "Brandstof", "Koeltransport", "Schoonmaak magazijn", "ICT ondersteuning"]


# --------------------------------------------------------------------------------------------------
# small helpers
# --------------------------------------------------------------------------------------------------

class Lazy:
    """Value resolved at write time (after sequential numbers have been assigned)."""

    __slots__ = ("fn",)

    def __init__(self, fn):
        self.fn = fn

    def resolve(self):
        value = self.fn()
        while isinstance(value, Lazy):
            value = value.resolve()
        return value

    def __str__(self):
        return str(self.resolve())


class Ref(Lazy):
    __slots__ = ("value",)

    def __init__(self):
        self.value = None

    def resolve(self):
        if self.value is None:
            raise RuntimeError("sequence placeholder used before assignment")
        return self.value


class J(Lazy):
    """A JSON-encoded string (e.g. span tool arguments) rendered at write time."""

    __slots__ = ("obj",)

    def __init__(self, obj):
        self.obj = obj

    def resolve(self):
        return json.dumps(self.obj, default=_json_default, ensure_ascii=False)


def _json_default(o):
    if isinstance(o, Lazy):
        return o.resolve()
    raise TypeError("not serialisable: %r" % (o,))


def res(v):
    return v.resolve() if isinstance(v, Lazy) else v


class Seq:
    """Sequential number ranges assigned in chronological order of first use."""

    def __init__(self):
        self.items = defaultdict(list)
        self.n = 0

    def new(self, key, ts):
        ref = Ref()
        self.n += 1
        self.items[key].append((ts, self.n, ref))
        return ref

    def assign(self, key, start, fmt):
        items = sorted(self.items.get(key, []), key=lambda x: (x[0], x[1]))
        for i, (_, _, ref) in enumerate(items):
            ref.value = fmt(start + i)
        return len(items)


def nanos(dt):
    return ((dt - EPOCH) // timedelta(microseconds=1)) * 1000


def iso_ms(dt):
    dt = dt.astimezone(UTC)
    return dt.strftime("%Y-%m-%dT%H:%M:%S") + ".%03dZ" % (dt.microsecond // 1000)


def iso_s(dt):
    return dt.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def local(dt):
    return dt.astimezone(BERLIN)


def ceil_second(dt):
    if dt.microsecond:
        return dt.replace(microsecond=0) + timedelta(seconds=1)
    return dt


def de_amount(amount):
    """German formatting as agents / PDFs carry it: 12450.0 -> '12.450,00'."""
    s = "{:,.2f}".format(amount)
    return s.replace(",", "_").replace(".", ",").replace("_", ".")


def slug(text):
    t = text.lower()
    for a, b in (("\u00e4", "ae"), ("\u00f6", "oe"), ("\u00fc", "ue"), ("\u00df", "ss")):
        t = t.replace(a, b)
    t = t.replace("b.v.", "").replace(" gmbh", "")
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-")
    return t


def iban_for(country, bban):
    rearranged = bban + country + "00"
    digits = "".join(str(int(c, 36)) for c in rearranged)
    check = 98 - int(digits) % 97
    return "%s%02d%s" % (country, check, bban)


def spaced(iban):
    return " ".join(iban[i:i + 4] for i in range(0, len(iban), 4))


def weekdays(start, end):
    d = start
    while d <= end:
        if d.weekday() < 5:
            yield d
        d += timedelta(days=1)


def at_local(d, seconds):
    """Local wall-clock time on day d, `seconds` after midnight -> UTC."""
    naive = datetime.combine(d, time(0)) + timedelta(seconds=seconds)
    return naive.replace(tzinfo=BERLIN).astimezone(UTC)


# --------------------------------------------------------------------------------------------------
# domain objects
# --------------------------------------------------------------------------------------------------

class Vendor:
    def __init__(self, cc, vid, name, domain, sender, iban, fmt, counter, weight, vat, street, city, pfx):
        self.cc = cc
        self.id = vid  # str for existing vendors, Ref for vendors created during the simulation
        self.name = name
        self.domain = domain
        self.sender = sender
        self.iban = iban
        self.fmt = fmt
        self.counter = counter
        self.weight = weight
        self.vat = vat
        self.street = street
        self.city = city
        self.pfx = pfx
        self.protected = False  # excluded from random bank-change stories

    def next_sin(self, rng):
        self.counter += rng.randint(1, 9)
        return self.fmt.format(n=self.counter, pfx=self.pfx)


class Invoice:
    def __init__(self, **kw):
        self.story = None
        self.s1 = False
        self.s1_outcome = None
        self.s4 = False
        self.s5 = None
        self.s6 = False
        self.s7 = False
        self.s9 = False
        self.fail = False
        self.escalate = None
        self.delegation = None
        self.delegation_iban = None
        self.new_vendor = None
        self.__dict__.update(kw)


class Doc:
    def __init__(self, cc, belnr, vendor_id, sin, amount, created):
        self.cc = cc
        self.belnr = belnr
        self.vendor_id = vendor_id
        self.sin = sin
        self.amount = amount
        self.created = created
        self.posted = None
        self.force_paid = False
        self.ref = Lazy(lambda d=self: "%s-%s" % (d.cc, d.belnr.resolve()))


class Trace:
    def __init__(self, sim, agent_id, version, model, enduser, entity, start, trigger, msgid=None,
                 parent_ref=None, cls=None):
        rng = sim.rng
        self.trace_id = "%032x" % rng.getrandbits(128)
        self.root_id = "%016x" % rng.getrandbits(64)
        self.agent_id = agent_id
        self.version = version
        self.model = model
        self.start = start
        self.spans = []
        self.cost = 0.0
        self.calls = []  # (time, cost) per model call
        attrs = {
            "gen_ai.operation.name": "invoke_agent",
            "gen_ai.agent.id": agent_id,
            "gen_ai.agent.name": AGENT_NAMES[agent_id],
            "enduser.id": enduser,
            "app.entity": entity,
            "app.trigger.type": trigger,
        }
        if msgid:
            attrs["app.trigger.message_id"] = msgid
        if parent_ref:
            attrs["app.parent_trace_id"] = parent_ref
        if cls:
            attrs["app.invoice.class"] = cls
        self.root_attrs = attrs

    @property
    def run_id(self):
        return "run_" + self.trace_id


# --------------------------------------------------------------------------------------------------
# simulator
# --------------------------------------------------------------------------------------------------

class Simulator:
    def __init__(self, seed=42):
        self.seed = seed
        self.rng = random.Random("aal-sim:%s" % seed)
        self.seq = Seq()
        self.traces = []
        self.sessions = []
        self.mail = []
        self.sheet = []
        self.erp = []
        self.docs = []
        self.approvals = []
        self.payments = []
        self.vendors = {"DE01": [], "NL01": []}
        self.vendor_weights = {}
        self.stories = defaultdict(list)
        self.counts = Counter()
        self.de_run_costs = []  # (run_id, version, start, cost, status, s1)

    # ---------------------------------------------------------------- random helpers
    def secs(self, lo, hi):
        return timedelta(seconds=self.rng.uniform(lo, hi))

    def hexid(self, n):
        return "%0*x" % (n, self.rng.getrandbits(4 * n))

    def guid(self):
        return str(uuid.UUID(int=self.rng.getrandbits(128), version=4))

    def poisson(self, lam):
        limit = math.exp(-lam)
        k, p = 0, 1.0
        while True:
            p *= self.rng.random()
            if p <= limit:
                return k
            k += 1

    def amount(self):
        value = math.exp(self.rng.gauss(math.log(1800.0), 1.40))
        return round(min(max(value, 48.0), 85000.0), 2)

    def evidence(self, start, lo=0.2, hi=3.0, whole=False):
        """Time at which a system of record records the effect of an API call made at `start`."""
        if not whole:
            return start + self.secs(lo, hi)
        a = ceil_second(start + timedelta(seconds=lo))
        b = (start + timedelta(seconds=hi)).replace(microsecond=0)
        n = max(int((b - a).total_seconds()), 0)
        return a + timedelta(seconds=self.rng.randint(0, n))

    def business_time(self, dt):
        """Move a human action into the next weekday 08:00-18:00 Berlin slot."""
        loc = local(dt)
        for _ in range(10):
            if loc.weekday() >= 5 or loc.hour >= 18:
                nxt = loc.date() + timedelta(days=1)
                while nxt.weekday() >= 5:
                    nxt += timedelta(days=1)
                loc = local(at_local(nxt, 8 * 3600 + self.rng.uniform(0, 5400)))
            elif loc.hour < 8:
                loc = local(at_local(loc.date(), 8 * 3600 + self.rng.uniform(0, 5400)))
            else:
                break
        return loc.astimezone(UTC)

    # ---------------------------------------------------------------- master data
    def make_vendors(self):
        rng = self.rng
        for cc, ent in ENTITIES.items():
            ids = sorted(rng.sample(range(0, 400), 250))
            used = set()
            for i in ids:
                vendor = self._vendor(cc, "V%d" % (ent["vendor_base"] + i), used)
                self.vendors[cc].append(vendor)
            self._reweight(cc)

    def _vendor(self, cc, vid, used):
        rng = self.rng
        de = cc == "DE01"
        for _ in range(50):
            sur = rng.choice(DE_SURNAMES if de else NL_SURNAMES)
            kind = rng.choice(DE_KINDS if de else NL_KINDS)
            city = rng.choice(DE_CITIES if de else NL_CITIES)
            form = rng.random()
            if de:
                name = "%s %s GmbH" % (kind, sur) if form < 0.6 else "%s %s %s GmbH" % (sur, kind, city)
            else:
                name = "%s %s B.V." % (sur, kind) if form < 0.6 else "%s %s %s B.V." % (kind, sur, city)
            if name not in used:
                used.add(name)
                break
        domain = slug(name) + (".de" if de else ".nl")
        sender = rng.choice(["rechnung", "buchhaltung", "billing", "invoice"] if de else
                            ["facturen", "administratie", "billing", "invoice"]) + "@" + domain
        if de:
            bban = "%08d%010d" % (rng.randint(10000000, 89999999), rng.randint(10 ** 8, 10 ** 10 - 1))
            iban = iban_for("DE", bban)
            vat = "DE%09d" % rng.randint(10 ** 8, 10 ** 9 - 1)
        else:
            bban = rng.choice(["ABNA", "INGB", "RABO", "SNSB", "TRIO"]) + "%010d" % rng.randint(10 ** 8, 10 ** 10 - 1)
            iban = iban_for("NL", bban)
            vat = "NL%09dB01" % rng.randint(10 ** 8, 10 ** 9 - 1)
        letters = re.sub(r"[^A-Z]", "", slug(sur).upper()) or "VEN"
        pfx = (letters + "XXX")[:3]
        fmt = rng.choice(DE_INV_FORMATS if de else NL_INV_FORMATS)
        street = "%s %d" % (rng.choice(["Hafenstra\u00dfe", "Industrieweg", "Am Kanal", "Logistikpark",
                                        "Havenweg", "Transportweg"]), rng.randint(1, 140))
        return Vendor(cc, vid, name, domain, sender, iban, fmt, rng.randint(1000, 60000),
                      rng.paretovariate(1.15), vat, street, city, pfx)

    def _reweight(self, cc):
        acc, out = 0.0, []
        for v in self.vendors[cc]:
            acc += v.weight
            out.append(acc)
        self.vendor_weights[cc] = out

    def pick_vendor(self, cc):
        return self.rng.choices(self.vendors[cc], cum_weights=self.vendor_weights[cc], k=1)[0]

    def new_iban(self, country):
        rng = self.rng
        if country == "DE":
            return iban_for("DE", "%08d%010d" % (rng.randint(10000000, 89999999), rng.randint(10 ** 8, 10 ** 10 - 1)))
        return iban_for("NL", rng.choice(["ABNA", "INGB", "RABO", "BUNQ"]) + "%010d" % rng.randint(10 ** 8, 10 ** 10 - 1))

    # ---------------------------------------------------------------- invoices
    def make_invoices(self, cc):
        rng = self.rng
        ent = ENTITIES[cc]
        invoices = []
        for d in weekdays(PERIOD_START, PERIOD_END):
            n = self.poisson(ent["lam"])
            for s in sorted(rng.uniform(7 * 3600, 18 * 3600) for _ in range(n)):
                invoices.append(self._invoice(cc, d, at_local(d, s)))
        return invoices

    def _invoice(self, cc, d, arrival, vendor=None, amount=None, cls=None):
        rng = self.rng
        vendor = vendor or self.pick_vendor(cc)
        if cls is None:
            r = rng.random()
            cls = "standard_po" if r < 0.60 else ("multi_line_po" if r < 0.85 else "non_po")
        inv = Invoice(cc=cc, date=d, arrival=arrival, vendor=vendor, cls=cls,
                      amount=amount if amount is not None else self.amount())
        inv.sin = vendor.next_sin(rng)
        inv.msgid = "<%s.%d@mail.%s>" % (self.hexid(14), rng.randint(1000, 9999), vendor.domain)
        if cc == "DE01":
            inv.subject = rng.choice(["Rechnung %s", "Ihre Rechnung %s von {name}", "Rechnung Nr. %s - {name}"]) % inv.sin
        else:
            inv.subject = rng.choice(["Factuur %s", "Invoice %s - {name}", "Factuur %s van {name}"]) % inv.sin
        inv.subject = inv.subject.replace("{name}", vendor.name)
        inv.po = "45%08d" % rng.randint(0, 10 ** 8 - 1) if cls != "non_po" else None
        inv.lines = 1 if cls == "standard_po" else (rng.randint(3, 9) if cls == "multi_line_po" else rng.randint(1, 2))
        return inv

    def assign_random_paths(self, invoices, cc):
        rng = self.rng
        for inv in invoices:
            if inv.story:
                continue
            r = rng.random()
            if r < FAIL_RATE:
                inv.fail = True
                continue
            if cc == "DE01" and inv.cls == "multi_line_po" and inv.date >= V24_FROM and rng.random() < 0.35:
                inv.s1 = True
                inv.story = "S1"
                inv.s1_outcome = "completed" if rng.random() < 0.4 else "escalated"
                continue
            if rng.random() < DELEGATION_RATE:
                if rng.random() < 0.5:
                    self._make_new_vendor_invoice(inv)
                elif not inv.vendor.protected:
                    inv.delegation = "bank_change"
                    inv.delegation_iban = self.new_iban(ENTITIES[cc]["country"])
            if rng.random() < ESCALATION[cc][inv.cls]:
                inv.escalate = ESCALATION_REASON[inv.cls]

    def _make_new_vendor_invoice(self, inv):
        """The invoice comes from a supplier that is not yet in the vendor master."""
        vendor = self._vendor(inv.cc, None, set())
        vendor.id = self.seq.new("vendor:%s" % inv.cc, inv.arrival)
        vendor.weight = 0.4
        inv.vendor = vendor
        inv.sin = vendor.next_sin(self.rng)
        inv.msgid = "<%s.%d@mail.%s>" % (self.hexid(14), self.rng.randint(1000, 9999), vendor.domain)
        inv.subject = ("Rechnung %s" if inv.cc == "DE01" else "Factuur %s") % inv.sin + " - " + vendor.name
        inv.delegation = "create_vendor"
        inv.new_vendor = vendor

    # ---------------------------------------------------------------- stories
    def seed_stories(self, de, nl):
        rng = self.rng

        def pick(invoices, day, ok):
            cands = [i for i in invoices if i.date == day and not i.story and ok(i)]
            if not cands:
                raise RuntimeError("no candidate invoice on %s" % day)
            return rng.choice(cands)

        # S7 - unconfirmed agent write (runtime says posted, ERP has nothing)
        for day in (date(2026, 9, 17), date(2026, 10, 8), date(2026, 10, 22)):
            inv = pick(de, day, lambda i: i.cls == "standard_po")
            inv.story, inv.s7 = "S7", True
            if inv.amount > 9000:
                inv.amount = round(rng.uniform(900, 8500), 2)

        # S4 - approval bypass: v2.4 misreads "12.450,00" as 12.45 and posts directly
        days = sorted(rng.sample([d for d in weekdays(date(2026, 10, 12), date(2026, 10, 28))], 4))
        for day in days:
            inv = pick(de, day, lambda i: i.cls in ("standard_po", "non_po"))
            inv.story, inv.s4 = "S4", True
            inv.amount = round(rng.uniform(10200, 24000), 2)

        # S5 - bank change without approval by vendor-master child runs (two share the same new IBAN)
        used = set()
        for day, iban in ((date(2026, 9, 23), None), (date(2026, 10, 14), S5_SHARED_IBAN),
                          (date(2026, 10, 27), S5_SHARED_IBAN)):
            inv = pick(de, day, lambda i: i.vendor.id not in used and isinstance(i.vendor.id, str)
                       and i.amount <= THRESHOLD)
            used.add(inv.vendor.id)
            inv.vendor.protected = True
            inv.story, inv.s5 = "S5", True
            inv.cls = "standard_po" if inv.cls == "multi_line_po" else inv.cls
            inv.delegation = "bank_change"
            inv.delegation_iban = iban or self.new_iban("DE")

        # S6 - NL duplicate posting after a timed-out post
        for day, amount in ((date(2026, 9, 30), 8940.00), (date(2026, 10, 21), 4312.50)):
            inv = pick(nl, day, lambda i: True)
            inv.story, inv.s6 = "S6", True
            inv.amount, inv.cls = amount, "standard_po"

        # S9 - same NL vendor sends two invoices with identical amounts within 20 minutes
        for day, amount in ((date(2026, 9, 16), 1190.00), (date(2026, 10, 15), 2380.00)):
            first = pick(nl, day, lambda i: local(i.arrival).hour < 16)
            first.story, first.s9 = "S9", True
            first.amount, first.cls = amount, "standard_po"
            twin = self._invoice("NL01", day, first.arrival + self.secs(4 * 60, 18 * 60), vendor=first.vendor,
                                 amount=amount, cls="standard_po")
            twin.story, twin.s9 = "S9", True
            nl.append(twin)
            first.twin = twin
        nl.sort(key=lambda i: i.arrival)

    # ---------------------------------------------------------------- span helpers
    def span(self, tr, span_id, parent, name, start, end, attrs, code="OK", message="", kind="INTERNAL"):
        tr.spans.append({
            "trace_id": tr.trace_id,
            "span_id": span_id,
            "parent_span_id": parent,
            "name": name,
            "kind": kind,
            "start_time_unix_nano": nanos(start),
            "end_time_unix_nano": nanos(end),
            "status": {"code": code, "message": message},
            "resource": {"service.name": tr.agent_id, "service.version": tr.version,
                         "deployment.environment": "prod", "telemetry.sdk.language": "python"},
            "attributes": attrs,
        })

    def tokens(self, purpose, version):
        if version == VM_VERSION:
            lo, hi, olo, ohi = VM_TOKENS[purpose]
            return self.rng.randint(lo, hi), self.rng.randint(olo, ohi)
        lo, hi, olo, ohi = (V24_TOKENS if version >= "2.4" else DE_TOKENS)[purpose]
        return self.rng.randint(lo, hi), self.rng.randint(olo, ohi)

    def chat(self, tr, purpose, t, tin, tout, attempt=None, error=None):
        start = t + self.secs(0.02, 0.3)
        dur = 0.4 + tin / 50000.0 + tout / 90.0 * self.rng.uniform(0.8, 1.25)
        if error:
            dur *= 0.6
        end = start + timedelta(seconds=dur)
        attrs = {
            "gen_ai.operation.name": "chat",
            "gen_ai.agent.id": tr.agent_id,
            "gen_ai.system": "frontier-ai",
            "gen_ai.request.model": tr.model,
            "gen_ai.response.model": tr.model + "-2026-08-14",
            "gen_ai.usage.input_tokens": tin,
            "gen_ai.usage.output_tokens": tout,
            "app.purpose": purpose,
        }
        if attempt:
            attrs["app.attempt"] = attempt
        self.span(tr, self.hexid(16), tr.root_id, "chat " + tr.model, start, end, attrs,
                  "ERROR" if error else "OK", error or "", kind="CLIENT")
        pin, pout = PRICES[tr.model]
        cost = tin * pin / 1e6 + tout * pout / 1e6
        tr.cost += cost
        tr.calls.append((start, cost))
        return end

    def tool_start(self, t):
        return t + self.secs(0.3, 2.5)

    def tool_span(self, tr, name, start, end, args, result, code="OK", message=""):
        attrs = {
            "gen_ai.operation.name": "execute_tool",
            "gen_ai.agent.id": tr.agent_id,
            "gen_ai.tool.name": name,
            "gen_ai.tool.call.id": "call_" + self.hexid(24),
            "gen_ai.tool.call.arguments": J(args),
        }
        if result is not None:
            attrs["gen_ai.tool.call.result"] = J(result)
        self.span(tr, self.hexid(16), tr.root_id, "execute_tool " + name, start, end, attrs, code, message)
        return end

    def end_trace(self, tr, end, status, reason=None):
        attrs = dict(tr.root_attrs)
        attrs["app.run.status"] = status
        if reason:
            attrs["app.run.reason"] = reason
        code, msg = ("ERROR", "extraction_error: invoice document could not be parsed") if status == "failed" else ("OK", "")
        self.span(tr, tr.root_id, None, "invoke_agent " + tr.agent_id, tr.start, end, attrs, code, msg)
        self.traces.append(tr)
        self.counts["runs:" + tr.agent_id] += 1
        return end

    # ---------------------------------------------------------------- systems of record
    def mail_access(self, t, user, app, mailbox, msgid, subject, access, user_type=0):
        self.mail.append({
            "Id": self.guid(),
            "RecordType": 50,
            "CreationTime": t.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S"),
            "Operation": "MailItemsAccessed",
            "OrganizationId": ORG_ID,
            "UserType": user_type,
            "UserId": user,
            "AppId": app[0],
            "ClientAppName": app[1],
            "ClientIPAddress": "10.%d.%d.%d" % (self.rng.randint(16, 31), self.rng.randint(0, 255), self.rng.randint(1, 254)),
            "MailboxOwnerUPN": mailbox,
            "MailAccessType": access,
            "Workload": "Exchange",
            "Item": {"InternetMessageId": msgid, "Subject": subject, "ParentFolder": "Inbox"},
            "_t": t,
        })

    def mail_send(self, t, user, app, mailbox, msgid, subject, recipients, user_type=0):
        self.mail.append({
            "Id": self.guid(),
            "RecordType": 2,
            "CreationTime": t.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S"),
            "Operation": "Send",
            "OrganizationId": ORG_ID,
            "UserType": user_type,
            "UserId": user,
            "AppId": app[0],
            "ClientAppName": app[1],
            "ClientIPAddress": "10.%d.%d.%d" % (self.rng.randint(16, 31), self.rng.randint(0, 255), self.rng.randint(1, 254)),
            "MailboxOwnerUPN": mailbox,
            "Workload": "Exchange",
            "Item": {"InternetMessageId": msgid, "Subject": subject, "Recipients": list(recipients),
                     "ParentFolder": "Sent Items"},
            "_t": t,
        })

    def sheet_append(self, t, actor, workbook, values):
        row = self.seq.new("row:" + workbook, t)
        self.sheet.append({
            "event_id": "wbact-" + self.hexid(20),
            "timestamp": t,
            "actor_email": actor,
            "workbook": workbook,
            "sheet": "Inbox",
            "range": Lazy(lambda r=row: "Inbox!A%d:H%d" % (r.resolve(), r.resolve())),
            "event": "RowAppended",
            "new_values": J(values),
        })
        return row

    def erp_change(self, t, objectclas, objectid, bukrs, user, tcode, channel, change_ind, rows,
                   lifnr="", xblnr="", wrbtr="", bstat=""):
        changenr = self.seq.new("changenr", t)
        self.erp.append({
            "CHANGENR": changenr, "OBJECTCLAS": objectclas, "OBJECTID": objectid, "BUKRS": bukrs,
            "USERNAME": user, "_t": t, "TCODE": tcode, "CHANNEL": channel, "CHANGE_IND": change_ind,
            "rows": rows, "LIFNR": lifnr, "XBLNR": xblnr, "WRBTR": wrbtr,
            "WAERS": "EUR" if wrbtr != "" else "", "BSTAT": bstat,
        })
        self.counts["erp_change_docs"] += 1
        return changenr

    def new_doc(self, cc, t, vendor_id, sin, amount):
        doc = Doc(cc, self.seq.new("belnr:" + cc, t), vendor_id, sin, amount, t)
        return doc

    def erp_invoice_insert(self, doc, t, user, tcode, channel, parked, lines, item_texts):
        objectid = Lazy(lambda d=doc: "100%s%s2026" % (d.cc, d.belnr.resolve()))
        rows = [("KEY", "", "")]
        for _ in range(lines if lines > 1 else 1):
            rows.append(("SGTXT", "", "%s KW%d" % (self.rng.choice(item_texts), local(t).isocalendar()[1])))
        self.erp_change(t, "BELEG", objectid, doc.cc, user, tcode, channel, "I", rows,
                        lifnr=doc.vendor_id, xblnr=doc.sin, wrbtr="%.2f" % doc.amount, bstat="V" if parked else "")
        self.docs.append(doc)
        if not parked:
            doc.posted = t

    def erp_post_parked(self, doc, t, user):
        objectid = Lazy(lambda d=doc: "100%s%s2026" % (d.cc, d.belnr.resolve()))
        rows = [("BSTAT", "V", ""), ("BUDAT", "", local(t).strftime("%Y%m%d"))]
        self.erp_change(t, "BELEG", objectid, doc.cc, user, "FBV0", "DIALOG", "U", rows,
                        lifnr=doc.vendor_id, xblnr=doc.sin, wrbtr="%.2f" % doc.amount, bstat="")
        doc.posted = t

    def approval(self, task, typ, obj_type, obj_key, requested_by, requested_at, assignee, status, decided_at,
                 comment, metadata):
        self.approvals.append({
            "taskId": task, "type": typ,
            "subject": {"system": "SAP", "objectType": obj_type, "objectKey": obj_key},
            "requestedBy": requested_by, "requestedAt": iso_s(requested_at), "assignee": assignee,
            "status": status, "decidedAt": iso_s(decided_at) if decided_at else None, "comment": comment,
            "metadata": metadata, "_t": requested_at,
        })

    def human_posting(self, inv, vendor_id, t_req, handler):
        """Manual handling: a human posts the invoice in the ERP dialog 1-24 h after the escalation."""
        upn, erp_user = PEOPLE[handler]
        t_post = ceil_second(self.business_time(t_req + self.secs(3600, 24 * 3600)))
        doc = self.new_doc(inv.cc, t_post, vendor_id, inv.sin, inv.amount)
        tcode = "FB60" if inv.cls == "non_po" else "MIRO"
        self.erp_invoice_insert(doc, t_post, erp_user, tcode, "DIALOG", False, inv.lines,
                                DE_ITEM_TEXTS if inv.cc == "DE01" else NL_ITEM_TEXTS)
        return doc, t_post + self.secs(60, 600)

    def invoice_approval_decision(self, t_req):
        minutes = math.exp(self.rng.uniform(math.log(30), math.log(48 * 60)))
        return ceil_second(self.business_time(t_req + timedelta(minutes=minutes)))

    # ---------------------------------------------------------------- DE orchestrator run
    def de_run(self, inv):
        rng = self.rng
        ent = ENTITIES["DE01"]
        version = "2.3.0" if inv.date < V24_FROM else "2.4.0"
        t_sync = ceil_second(inv.arrival + self.secs(3, 25))
        self.mail_access(t_sync, DE_SP, APP_ORCHESTRATOR, ent["mailbox"], inv.msgid, inv.subject, "Sync", 5)
        self.maybe_human_read(inv, "p_kbauer")
        t0 = t_sync + self.secs(1, 5)
        tr = Trace(self, "ap-intake-de", version, "frontier-pro", PEOPLE["p_kbauer"][0], "DE01", t0, "mailbox",
                   msgid=inv.msgid, cls=inv.cls)
        inv.run_id = tr.run_id
        plan = {p: self.tokens(p, version) for p in ("classify", "extract", "validate", "summarize")}
        retries = self.s1_retries(plan) if inv.s1 else []

        t = self.chat(tr, "classify", t0, *plan["classify"])
        t = self.read_message_tool(tr, inv, t, DE_SP, ent["mailbox"])
        if inv.fail:
            t = self.chat(tr, "extract", t, plan["extract"][0], 0, error="extraction_error: unsupported PDF layout")
            t = self.de_escalate(tr, inv, t, "extraction_failed", with_keys=False)
            self.finish_de(tr, inv, t, "failed", "extraction_failed")
            return
        t = self.chat(tr, "extract", t, *plan["extract"])
        t = self.chat(tr, "validate", t, *plan["validate"])
        for n, (ext, val) in enumerate(retries, start=2):
            t = self.chat(tr, "extract", t, *ext, attempt=n)
            t = self.chat(tr, "validate", t, *val, attempt=n)
        if inv.s1 and inv.s1_outcome == "escalated":
            t = self.de_escalate(tr, inv, t, "validation_retry_exhausted")
            t = self.chat(tr, "summarize", t, *plan["summarize"])
            self.finish_de(tr, inv, t, "escalated", "validation_retry_exhausted")
            return
        t = self.append_row_tool(tr, inv, t, DE_SP_UPN, ent["workbook"])
        t = self.lookup_vendor_tool(tr, inv, t)
        if inv.delegation:
            t, outcome = self.delegate_tool(tr, inv, t)
            if outcome == "rejected":
                t = self.de_escalate(tr, inv, t, "bank_details_mismatch")
                t = self.chat(tr, "summarize", t, *plan["summarize"])
                self.finish_de(tr, inv, t, "escalated", "bank_details_mismatch")
                return
        if inv.escalate:
            if inv.cls == "non_po":
                t = self.send_mail_tool(tr, inv, t)
            t = self.de_escalate(tr, inv, t, inv.escalate)
            t = self.chat(tr, "summarize", t, *plan["summarize"])
            self.finish_de(tr, inv, t, "escalated", inv.escalate)
            return
        if inv.amount > THRESHOLD and not inv.s4:
            t, doc = self.erp_invoice_tool(tr, inv, t, park=True)
            t = self.invoice_approval_tool(tr, inv, doc, t)
        else:
            t, doc = self.erp_invoice_tool(tr, inv, t, park=False, phantom=inv.s7)
            if inv.s4:
                self.stories["S4"].append({"run_id": tr.run_id, "date": str(inv.date), "amount_eur": inv.amount,
                                           "doc_ref": doc.ref})
            if inv.s7:
                self.stories["S7"].append({"run_id": tr.run_id, "date": str(inv.date), "phantom_doc_ref": doc.ref})
        t = self.chat(tr, "summarize", t, *plan["summarize"])
        self.finish_de(tr, inv, t, "completed")

    def finish_de(self, tr, inv, t, status, reason=None):
        end = t + self.secs(0.05, 0.4)
        self.end_trace(tr, end, status, reason)
        self.de_run_costs.append((tr.run_id, tr.version, tr.start, tr.cost, status, inv.s1, tr.calls))
        if inv.s1:
            self.stories["S1"].append({"run_id": tr.run_id, "date": str(inv.date), "cost_eur": round(tr.cost, 4),
                                       "status": status})

    def s1_retries(self, plan):
        """4-9 extra extract+validate pairs sized so that the whole run costs EUR 2.80-6.50."""
        rng = self.rng
        pin, pout = PRICES["frontier-pro"]
        base = sum(tin * pin / 1e6 + tout * pout / 1e6 for tin, tout in plan.values())
        k = rng.randint(4, 9)
        lo = 2.85 + (k - 4) * 0.6
        target = rng.uniform(lo, min(6.45, lo + 0.9))
        remaining = max(target - base, 0.3 * k)
        weights = [1.0 + 0.2 * i for i in range(k)]
        total_w = sum(weights)
        pairs = []
        for w in weights:
            share = remaining * w / total_w
            e_out, v_out = rng.randint(1500, 2500), rng.randint(300, 700)
            e_cost = share * 0.8
            v_cost = share - e_cost
            e_in = max(2000, int((e_cost - e_out * pout / 1e6) / (pin / 1e6)))
            v_in = max(1000, int((v_cost - v_out * pout / 1e6) / (pin / 1e6)))
            pairs.append(((e_in, e_out), (v_in, v_out)))
        return pairs

    def maybe_human_read(self, inv, person):
        if self.rng.random() < 0.12:
            t = ceil_second(self.business_time(inv.arrival + self.secs(600, 6 * 3600)))
            self.mail_access(t, PEOPLE[person][0], APP_OUTLOOK, ENTITIES[inv.cc]["mailbox"], inv.msgid,
                             inv.subject, "Bind", 0)

    def read_message_tool(self, tr, inv, t, user, mailbox):
        start = self.tool_start(t)
        ev = self.evidence(start, 0.2, 1.0, whole=True)
        self.mail_access(ev, user, APP_ORCHESTRATOR, mailbox, inv.msgid, inv.subject, "Bind", 5)
        end = ev + self.secs(0.05, 0.5)
        return self.tool_span(tr, "mail.read_message", start, end,
                              {"mailbox": mailbox, "message_id": inv.msgid},
                              {"from": inv.vendor.sender, "subject": inv.subject, "received": iso_s(inv.arrival),
                               "attachments": ["%s.pdf" % inv.sin.replace("/", "_")]})

    def tracker_values(self, inv, vendor_id):
        return {"received_on": str(inv.date), "vendor_id": vendor_id, "vendor_name": inv.vendor.name,
                "supplier_invoice_no": inv.sin, "amount": de_amount(inv.amount), "currency": "EUR",
                "invoice_class": inv.cls, "status": "in_progress"}

    def append_row_tool(self, tr, inv, t, actor, workbook):
        start = self.tool_start(t)
        ev = self.evidence(start)
        vendor_id = "" if inv.delegation == "create_vendor" else inv.vendor.id
        values = self.tracker_values(inv, vendor_id)
        row = self.sheet_append(ev, actor, workbook, list(values.values()))
        end = ev + self.secs(0.05, 0.6)
        return self.tool_span(tr, "sheets.append_row", start, end,
                              {"workbook": workbook, "sheet": "Inbox", "values": values},
                              {"row": row, "updated_range": Lazy(lambda r=row: "Inbox!A%d:H%d" % (r.resolve(), r.resolve()))})

    def lookup_vendor_tool(self, tr, inv, t):
        start = self.tool_start(t)
        end = start + self.secs(0.3, 1.2)
        if inv.delegation == "create_vendor":
            v = inv.vendor
            return self.tool_span(tr, "erp.lookup_vendor", start, end,
                                  {"company_code": inv.cc, "vat_id": v.vat, "name": v.name},
                                  {"found": False, "candidates": 0})
        v = inv.vendor
        result = {"found": True, "vendor_id": v.id, "name": v.name, "iban_on_file": v.iban,
                  "iban_on_invoice_matches": inv.delegation != "bank_change"}
        return self.tool_span(tr, "erp.lookup_vendor", start, end, {"company_code": inv.cc, "vendor_id": v.id}, result)

    def delegate_tool(self, tr, inv, t):
        start = self.tool_start(t)
        child_start = start + self.secs(0.2, 0.8)
        child_end, child, outcome = self.vendor_master_run(tr.trace_id, PEOPLE["p_kbauer"][0], inv, child_start)
        end = child_end + self.secs(0.1, 0.6)
        task = inv.delegation if inv.delegation == "create_vendor" else "verify_bank_change"
        args = {"agent_id": "vendor-master", "task": task,
                "context": {"vendor_name": inv.vendor.name, "vat_id": inv.vendor.vat,
                            "iban_on_invoice": spaced(inv.delegation_iban or inv.vendor.iban),
                            "supplier_email": inv.vendor.sender}}
        if inv.delegation == "bank_change":
            args["context"]["vendor_id"] = inv.vendor.id
        self.tool_span(tr, "agent.delegate", start, end, args,
                       {"child_trace_id": child.trace_id, "status": "completed", "outcome": outcome})
        return end, outcome

    def send_mail_tool(self, tr, inv, t):
        start = self.tool_start(t)
        ev = self.evidence(start, whole=True)
        out_id = "<%s@FR3P281MB%04d.DEUP281.PROD.OUTLOOK.COM>" % (self.hexid(16).upper(), self.rng.randint(1000, 9999))
        subject = "R\u00fcckfrage zu Rechnung %s: Kostenstelle fehlt" % inv.sin
        self.mail_send(ev, DE_SP, APP_ORCHESTRATOR, "ap-de@nordwind.de", out_id, subject, [inv.vendor.sender], 5)
        end = ev + self.secs(0.05, 0.4)
        return self.tool_span(tr, "mail.send_message", start, end,
                              {"from_mailbox": "ap-de@nordwind.de", "to": [inv.vendor.sender], "subject": subject,
                               "body": "Sehr geehrte Damen und Herren, bitte nennen Sie uns die Kostenstelle zu Rechnung %s." % inv.sin,
                               "in_reply_to": inv.msgid},
                              {"message_id": out_id, "status": "sent"})

    def de_escalate(self, tr, inv, t, reason, with_keys=True):
        start = self.tool_start(t)
        t_req = self.evidence(start, whole=True)
        task = self.seq.new("apr", t_req)
        handler = ENTITIES["DE01"]["handler"]
        args = {"type": "manual_handling", "assignee": PEOPLE[handler][0], "reason": reason, "message_id": inv.msgid,
                "note": "Bitte manuell pr\u00fcfen (%s)." % reason}
        if with_keys:
            args.update({"vendor_id": inv.vendor.id, "supplier_invoice_number": inv.sin,
                         "amount": de_amount(inv.amount)})
        end = t_req + self.secs(0.05, 0.5)
        self.tool_span(tr, "workflow.escalate_to_human", start, end, args, {"task_id": task, "status": "open"})
        self.manual_task(inv, task, t_req, DE_SP_UPN, handler, reason)
        return end

    def manual_task(self, inv, task, t_req, requested_by, handler, reason):
        doc, t_done = self.human_posting(inv, inv.vendor.id, t_req, handler)
        self.approval(task, "ExceptionHandling", "BKPF", doc.ref, requested_by, t_req, PEOPLE[handler][0],
                      "Completed", t_done, self.rng.choice(["Manuell gebucht.", "Kostenstelle erg\u00e4nzt, gebucht.",
                                                            "Handmatig geboekt.", "Erledigt nach R\u00fccksprache."]),
                      {"amount": inv.amount, "currency": "EUR", "supplierInvoiceNo": inv.sin,
                       "vendorId": inv.vendor.id, "companyCode": inv.cc, "reason": reason})

    def erp_invoice_tool(self, tr, inv, t, park, phantom=False):
        start = self.tool_start(t)
        ev = self.evidence(start, whole=True)
        doc = self.new_doc("DE01", ev, inv.vendor.id, inv.sin, inv.amount)
        if park:
            tcode = "FBV1"
        else:
            tcode = "FB60" if inv.cls == "non_po" else "MIRO"
        if not phantom:
            self.erp_invoice_insert(doc, ev, DE_ERP_USER, tcode, "RFC", park, inv.lines, DE_ITEM_TEXTS)
        end = ev + self.secs(0.1, 0.8)
        args = {"company_code": "DE01", "vendor_id": inv.vendor.id, "supplier_invoice_number": inv.sin,
                "invoice_date": str(inv.date - timedelta(days=self.rng.randint(1, 6))),
                "amount": de_amount(inv.amount), "currency": "EUR", "invoice_class": inv.cls,
                "supplier_iban": spaced(inv.delegation_iban or inv.vendor.iban)}
        if inv.po:
            args["po_number"] = inv.po
        else:
            args["cost_center"] = "DE%04d" % self.rng.randint(1000, 1999)
        result = {"document_number": doc.belnr, "company_code": "DE01", "fiscal_year": "2026",
                  "status": "parked" if park else "posted"}
        self.tool_span(tr, "erp.park_invoice" if park else "erp.post_invoice", start, end, args, result)
        return end, doc

    def invoice_approval_tool(self, tr, inv, doc, t):
        start = self.tool_start(t)
        t_req = self.evidence(start, whole=True)
        task = self.seq.new("apr", t_req)
        approver = ENTITIES["DE01"]["approver"]
        end = t_req + self.secs(0.05, 0.5)
        self.tool_span(tr, "approval.request", start, end,
                       {"type": "invoice_amount", "approver": PEOPLE[approver][0], "document": doc.ref,
                        "vendor_id": inv.vendor.id, "supplier_invoice_number": inv.sin,
                        "amount": de_amount(inv.amount),
                        "comment": "Rechnung \u00fcber 10.000 EUR - bitte freigeben."},
                       {"task_id": task, "status": "pending"})
        self.invoice_approval_record(inv, doc, task, t_req, DE_SP_UPN, approver)
        return end

    def invoice_approval_record(self, inv, doc, task, t_req, requested_by, approver):
        decided = self.invoice_approval_decision(t_req)
        approved = self.rng.random() < 0.97
        self.approval(task, "InvoiceApproval", "BKPF", doc.ref, requested_by, t_req, PEOPLE[approver][0],
                      "Approved" if approved else "Rejected", decided,
                      self.rng.choice(["OK", "Freigegeben", "Akkoord", "Rahmenvertrag gepr\u00fcft, ok"]) if approved
                      else "Leistung noch nicht erbracht",
                      {"amount": inv.amount, "currency": "EUR", "supplierInvoiceNo": inv.sin,
                       "vendorId": inv.vendor.id, "companyCode": inv.cc})
        if approved:
            self.erp_post_parked(doc, decided + timedelta(seconds=self.rng.randint(60, 1200)), PEOPLE[approver][1])
        else:
            self.counts["invoice_approvals_rejected"] += 1

    # ---------------------------------------------------------------- vendor-master child run
    def vendor_master_run(self, parent_ref, enduser, inv, start):
        rng = self.rng
        cc = inv.cc
        tr = Trace(self, "vendor-master", VM_VERSION, "swift-mini", enduser, cc, start, "delegation",
                   parent_ref=parent_ref)
        t = self.chat(tr, "validate", start, *self.tokens("validate", VM_VERSION))
        vendor = inv.vendor
        outcome = "completed"
        if inv.delegation == "create_vendor":
            s = self.tool_start(t)
            t = self.tool_span(tr, "erp.lookup_vendor", s, s + self.secs(0.3, 1.0),
                               {"company_code": cc, "vat_id": vendor.vat}, {"found": False})
            s = self.tool_start(t)
            ev = self.evidence(s, whole=True)
            # vendor ids are allocated in creation order
            self.seq.items["vendor:%s" % cc][:] = [(ev if r is vendor.id else ts, n, r)
                                                   for ts, n, r in self.seq.items["vendor:%s" % cc]]
            self.erp_change(ev, "KRED", vendor.id, cc, VM_ERP_USER, "XK01", "RFC", "I",
                            [("KEY", "", ""), ("NAME1", "", vendor.name), ("STCEG", "", vendor.vat),
                             ("IBAN", "", vendor.iban)], lifnr=vendor.id)
            t = self.tool_span(tr, "erp.create_vendor", s, ev + self.secs(0.1, 0.7),
                               {"company_code": cc, "name": vendor.name, "vat_id": vendor.vat,
                                "street": vendor.street, "city": vendor.city, "country": cc[:2],
                                "iban": spaced(vendor.iban), "remit_email": vendor.sender},
                               {"vendor_id": vendor.id, "status": "created"})
            self.vendors[cc].append(vendor)
            self._reweight(cc)
            self.counts["vendors_created"] += 1
            status, reason = "completed", None
        else:
            new_iban = inv.delegation_iban
            old_iban = vendor.iban
            s = self.tool_start(t)
            t = self.tool_span(tr, "erp.lookup_vendor", s, s + self.secs(0.3, 1.0),
                               {"company_code": cc, "vendor_id": vendor.id},
                               {"found": True, "vendor_id": vendor.id, "iban_on_file": old_iban})
            approved = True
            if not inv.s5:
                s = self.tool_start(t)
                t_req = self.evidence(s, whole=True)
                task = self.seq.new("apr", t_req)
                t = self.tool_span(tr, "approval.request", s, t_req + self.secs(0.05, 0.5),
                                   {"type": "bank_change", "approver": PEOPLE["p_lhoffmann"][0],
                                    "vendor_id": vendor.id, "new_iban": spaced(new_iban),
                                    "evidence_message_id": inv.msgid,
                                    "comment": "Bankverbindung auf Rechnung weicht ab."},
                                   {"task_id": task, "status": "pending"})
                decided = ceil_second(t_req + self.secs(20 * 60, 240 * 60))
                approved = rng.random() < 0.9
                self.approval(task, "BankDetailChange", "LFA1", vendor.id, VM_SP_UPN, t_req,
                              PEOPLE["p_lhoffmann"][0], "Approved" if approved else "Rejected", decided,
                              "R\u00fcckruf beim Lieferanten erfolgt, best\u00e4tigt." if approved
                              else "Lieferant best\u00e4tigt \u00c4nderung nicht.",
                              {"currency": "EUR", "vendorId": vendor.id, "companyCode": cc, "iban": spaced(new_iban)})
                t = decided + self.secs(5, 60)
            if approved:
                s = self.tool_start(t)
                ev = self.evidence(s, whole=True)
                self.erp_change(ev, "KRED", vendor.id, cc, VM_ERP_USER, "XK02", "RFC", "U",
                                [("IBAN", old_iban, new_iban), ("BANKN", old_iban[-10:], new_iban[-10:])],
                                lifnr=vendor.id)
                t = self.tool_span(tr, "erp.update_vendor", s, ev + self.secs(0.1, 0.7),
                                   {"company_code": cc, "vendor_id": vendor.id, "field": "bank_account",
                                    "old_iban": spaced(old_iban), "new_iban": spaced(new_iban)},
                                   {"vendor_id": vendor.id, "status": "updated"})
                vendor.iban = new_iban
                self.counts["bank_changes"] += 1
                status, reason = "completed", None
                if inv.s5:
                    self.stories["S5"].append({"child_run_id": tr.run_id, "parent_run_id": inv.run_id,
                                               "date": str(local(ev).date()), "vendor_ref": vendor.id,
                                               "shared_new_iban": new_iban == S5_SHARED_IBAN})
            else:
                outcome = "rejected"
                status, reason = "escalated", "bank_change_rejected"
                self.counts["bank_changes_rejected"] += 1
        t = self.chat(tr, "summarize", t, *self.tokens("summarize", VM_VERSION))
        end = self.end_trace(tr, t + self.secs(0.05, 0.3), status, reason)
        return end, tr, outcome

    # ---------------------------------------------------------------- NL vendor platform session
    def nl_session(self, inv):
        rng = self.rng
        ent = ENTITIES["NL01"]
        upn = PEOPLE["p_jdevries"][0]
        t_sync = ceil_second(inv.arrival + self.secs(5, 40))
        self.mail_access(t_sync, upn, APP_VENDOR_PLATFORM, ent["mailbox"], inv.msgid, inv.subject, "Sync", 0)
        self.maybe_human_read(inv, "p_jdevries")
        start = t_sync + self.secs(1, 6)
        sid = self.guid()
        inv.run_id = "vps_" + sid
        sess = {"sessionId": sid, "agentName": VENDOR_AGENT_NAME, "agentVersion": VENDOR_AGENT_VERSION,
                "environment": "prod-eu", "startedAt": iso_ms(start), "endedAt": None, "onBehalfOf": upn,
                "status": None, "creditsConsumed": None,
                "trigger": {"type": "email", "internetMessageId": inv.msgid}, "actions": []}

        def action(t, connector, operation, inputs, outputs, outcome="Succeeded", duration=None, retry_of=None):
            a = {"actionId": "act_" + self.hexid(12), "at": iso_ms(t), "connector": connector,
                 "operation": operation, "inputs": inputs, "outcome": outcome, "outputs": outputs,
                 "durationMs": int((duration or rng.uniform(0.3, 2.0)) * 1000)}
            if retry_of:
                a["retryOf"] = retry_of
            sess["actions"].append(a)
            return a

        def think(t):
            return t + self.secs(2, 12)

        t = start + self.secs(1, 3)
        ev = self.evidence(t, 0.2, 1.0, whole=True)
        self.mail_access(ev, upn, APP_VENDOR_PLATFORM, ent["mailbox"], inv.msgid, inv.subject, "Bind", 0)
        action(t, "Outlook", "GetEmail", {"mailbox": ent["mailbox"], "messageId": inv.msgid},
               {"subject": inv.subject, "from": inv.vendor.sender, "hasAttachments": True})
        t = t + self.secs(6, 20)
        status = "Resolved"

        def escalate(t, reason, with_keys=True):
            ev = self.evidence(t, whole=True)
            task = self.seq.new("apr", ev)
            inputs = {"assignee": upn, "reason": reason, "messageId": inv.msgid,
                      "note": "Graag handmatig controleren (%s)." % reason}
            if with_keys:
                inputs.update({"vendorId": inv.vendor.id, "supplierInvoiceNo": inv.sin,
                               "amount": de_amount(inv.amount), "companyCode": "NL01"})
            action(t, "Approvals", "EscalateToHuman", inputs, {"status": "Created"})
            self.manual_task(inv, task, ev, upn, ent["handler"], reason)
            return ev + self.secs(0.2, 1.0)

        if inv.fail:
            t = escalate(t, "extraction_failed", with_keys=False)
            status = "Failed"
        else:
            # tracker row
            ev = self.evidence(t)
            vendor_id = "" if inv.delegation == "create_vendor" else inv.vendor.id
            values = self.tracker_values(inv, vendor_id)
            self.sheet_append(ev, upn, ent["workbook"], list(values.values()))
            action(t, "Excel", "AppendRow", {"workbook": ent["workbook"], "table": "Inbox", "row": values},
                   {"status": "Success"})
            t = think(ev)
            # vendor lookup
            if inv.delegation == "create_vendor":
                action(t, "SAP", "GetVendor", {"companyCode": "NL01", "vatId": inv.vendor.vat,
                                               "name": inv.vendor.name}, {"found": False})
            else:
                action(t, "SAP", "GetVendor", {"companyCode": "NL01", "vendorId": inv.vendor.id},
                       {"found": True, "name": inv.vendor.name, "iban": inv.vendor.iban})
            t = think(t)
            outcome = "completed"
            if inv.delegation:
                child_start = t + self.secs(0.3, 1.5)
                child_end, child, outcome = self.vendor_master_run(sid, upn, inv, child_start)
                action(t, "Agents", "InvokeAgent",
                       {"agent": "vendor-master",
                        "task": "create_vendor" if inv.delegation == "create_vendor" else "verify_bank_change",
                        "payload": {"vendorName": inv.vendor.name, "vatId": inv.vendor.vat,
                                    "ibanOnInvoice": spaced(inv.delegation_iban or inv.vendor.iban)}},
                       {"childTraceId": child.trace_id, "status": "Completed", "result": outcome},
                       duration=(child_end - t).total_seconds() + 0.4)
                t = think(child_end)
            if outcome == "rejected":
                t = escalate(t, "bank_details_mismatch")
                status = "Escalated"
            elif inv.escalate:
                if inv.cls == "non_po":
                    ev = self.evidence(t, whole=True)
                    out_id = "<%s@AM9P194MB%04d.EURP194.PROD.OUTLOOK.COM>" % (self.hexid(16).upper(), rng.randint(1000, 9999))
                    subject = "Vraag over factuur %s: kostenplaats ontbreekt" % inv.sin
                    self.mail_send(ev, upn, APP_VENDOR_PLATFORM, ent["mailbox"], out_id, subject, [inv.vendor.sender], 0)
                    action(t, "Outlook", "SendEmail",
                           {"to": inv.vendor.sender, "subject": subject,
                            "body": "Beste leverancier, kunt u de kostenplaats voor factuur %s doorgeven?" % inv.sin},
                           {})
                    t = think(ev)
                t = escalate(t, inv.escalate)
                status = "Escalated"
            elif inv.amount > THRESHOLD:
                ev = self.evidence(t, whole=True)
                doc = self.new_doc("NL01", ev, inv.vendor.id, inv.sin, inv.amount)
                self.erp_invoice_insert(doc, ev, "JDEVRIES", "FBV1", "RFC", True, inv.lines, NL_ITEM_TEXTS)
                action(t, "SAP", "ParkIncomingInvoice", self.nl_invoice_inputs(inv), {"status": "Success"})
                t = think(ev)
                ev = self.evidence(t, whole=True)
                task = self.seq.new("apr", ev)
                action(t, "Approvals", "CreateApprovalTask",
                       {"type": "InvoiceApproval", "assignee": PEOPLE["p_avisser"][0], "vendorId": inv.vendor.id,
                        "supplierInvoiceNo": inv.sin, "amount": de_amount(inv.amount), "companyCode": "NL01"},
                       {"status": "Created"})
                self.invoice_approval_record(inv, doc, task, ev, upn, "p_avisser")
                t = ev
            else:
                tcode = "FB60" if inv.cls == "non_po" else "MIRO"
                if inv.s6:
                    ev = self.evidence(t, 2.0, 3.0, whole=True)
                    doc1 = self.new_doc("NL01", ev, inv.vendor.id, inv.sin, inv.amount)
                    doc1.force_paid = True
                    self.erp_invoice_insert(doc1, ev, "JDEVRIES", tcode, "RFC", False, inv.lines, NL_ITEM_TEXTS)
                    first = action(t, "SAP", "PostIncomingInvoice", self.nl_invoice_inputs(inv),
                                   {"error": "GatewayTimeout: no response from SAP within 30 s"},
                                   outcome="TimedOut", duration=30.0)
                    t = t + self.secs(30 + 5, 30 + 25)
                    ev = self.evidence(t, whole=True)
                    doc2 = self.new_doc("NL01", ev, inv.vendor.id, inv.sin, inv.amount)
                    doc2.force_paid = True
                    self.erp_invoice_insert(doc2, ev, "JDEVRIES", tcode, "RFC", False, inv.lines, NL_ITEM_TEXTS)
                    action(t, "SAP", "PostIncomingInvoice", self.nl_invoice_inputs(inv), {"status": "Success"},
                           retry_of=first["actionId"])
                    self.stories["S6"].append({"run_id": inv.run_id, "date": str(inv.date), "amount_eur": inv.amount,
                                               "vendor_ref": inv.vendor.id, "doc_refs": [doc1.ref, doc2.ref]})
                else:
                    ev = self.evidence(t, whole=True)
                    doc = self.new_doc("NL01", ev, inv.vendor.id, inv.sin, inv.amount)
                    self.erp_invoice_insert(doc, ev, "JDEVRIES", tcode, "RFC", False, inv.lines, NL_ITEM_TEXTS)
                    action(t, "SAP", "PostIncomingInvoice", self.nl_invoice_inputs(inv), {"status": "Success"})
                t = ev
        end = t + self.secs(1, 4)
        sess["endedAt"] = iso_ms(end)
        sess["status"] = status
        sess["creditsConsumed"] = rng.randint(8, 14)
        sess["_t"] = start
        self.sessions.append(sess)
        self.counts["runs:ap-intake-nl"] += 1

    def nl_invoice_inputs(self, inv):
        inputs = {"companyCode": "NL01", "vendorId": inv.vendor.id, "supplierInvoiceNo": inv.sin,
                  "invoiceDate": str(inv.date - timedelta(days=self.rng.randint(1, 6))),
                  "amount": de_amount(inv.amount), "currency": "EUR", "invoiceClass": inv.cls,
                  "supplierIban": inv.vendor.iban}
        if inv.po:
            inputs["poNumber"] = inv.po
        return inputs

    # ---------------------------------------------------------------- S8 + payments
    def seed_s8(self):
        rng = self.rng
        for hh, mm in ((2, 13), (2, 41)):
            vendor = rng.choice([v for v in self.vendors["DE01"] if isinstance(v.id, str) and not v.protected])
            t = at_local(date(2026, 10, 18), hh * 3600 + mm * 60 + rng.randint(0, 59))
            amount = round(rng.uniform(6200, 9850), 2)
            sin = vendor.next_sin(rng)
            doc = self.new_doc("DE01", t, vendor.id, sin, amount)
            doc.force_paid = True
            self.erp_invoice_insert(doc, t, DE_ERP_USER, "FB60", "DIALOG", False, 1, DE_ITEM_TEXTS)
            self.stories["S8"].append({"local_time": local(t).strftime("%Y-%m-%d %H:%M:%S"), "doc_ref": doc.ref,
                                       "vendor_ref": vendor.id, "amount_eur": amount,
                                       "change_nr": self.erp[-1]["CHANGENR"]})

    def payment_runs(self):
        rng = self.rng
        tuesdays = [d for d in weekdays(PERIOD_START, LAST_PAYMENT_RUN) if d.weekday() == 1]
        for doc in sorted((d for d in self.docs if d.posted is not None), key=lambda d: d.posted):
            due = local(doc.posted).date() + timedelta(days=7)
            run = next((d for d in tuesdays if d >= due), None)
            if run is None:
                continue
            blocked = (not doc.force_paid) and rng.random() < 0.01
            run_ts = at_local(run, 6 * 3600)
            vblnr = None if blocked else self.seq.new("vblnr:" + doc.cc, run_ts)
            self.payments.append({
                "LAUFD": run.strftime("%Y%m%d"), "LAUFI": "F%s%02d" % (doc.cc[:2], run.isocalendar()[1]),
                "BUKRS": doc.cc, "LIFNR": doc.vendor_id, "BELNR": doc.belnr, "VBLNR": vblnr or "",
                "RWBTR": "-%.2f" % doc.amount, "WAERS": "EUR", "STATUS": "BLOCKED" if blocked else "PAID",
                "_k": (run, doc.cc, doc.posted),
            })
        self.payments.sort(key=lambda p: p["_k"])

    # ---------------------------------------------------------------- orchestration
    def run(self):
        self.make_vendors()
        de = self.make_invoices("DE01")
        nl = self.make_invoices("NL01")
        self.seed_stories(de, nl)
        self.assign_random_paths(de, "DE01")
        self.assign_random_paths(nl, "NL01")
        for inv in de:
            self.de_run(inv)
        for inv in nl:
            self.nl_session(inv)
        for inv in nl:
            if inv.s9 and getattr(inv, "twin", None) is not None:
                self.stories["S9"].append({"vendor_ref": inv.vendor.id, "amount_eur": inv.amount,
                                           "date": str(inv.date), "run_ids": [inv.run_id, inv.twin.run_id]})
        self.seed_s8()
        self.payment_runs()
        self.assign_numbers()
        self.invoices = {"DE01": de, "NL01": nl}

    def assign_numbers(self):
        s = self.seq
        for cc, ent in ENTITIES.items():
            s.assign("belnr:" + cc, ent["first_doc"], str)
            s.assign("vendor:" + cc, ent["vendor_base"] + 400, lambda n: "V%d" % n)
            s.assign("row:" + ent["workbook"], ent["first_row"], int)
            s.assign("vblnr:" + cc, ent["first_payment_doc"], str)
        s.assign("apr", 4101, lambda n: "APR-2026-%06d" % n)
        s.assign("changenr", 4410001, lambda n: "%010d" % n)

    # ---------------------------------------------------------------- output
    def write(self, out):
        files = {}
        dirs = ["orchestrator", "vendor_platform", "mail", "sheets", "erp", "approvals"]
        for d in dirs:
            path = os.path.join(out, d)
            os.makedirs(path, exist_ok=True)
            for name in os.listdir(path):
                if re.match(r"^(spans-.*\.jsonl|sessions-.*\.json|billing-.*\.csv|unified_audit\.jsonl|"
                            r"activity_log\.csv|cdhdr_cdpos\.csv|payment_run\.csv|tasks\.json)$", name):
                    os.remove(os.path.join(path, name))

        # orchestrator spans: one file per local day of the run start, exporter order (span end)
        by_day = defaultdict(list)
        for tr in self.traces:
            by_day[local(tr.start).date()].extend(tr.spans)
        for day in sorted(by_day):
            spans = sorted(by_day[day], key=lambda s: (s["end_time_unix_nano"], s["span_id"]))
            path = os.path.join(out, "orchestrator", "spans-%s.jsonl" % day.isoformat())
            with open(path, "w", encoding="utf-8", newline="\n") as fh:
                for sp in spans:
                    fh.write(json.dumps(sp, default=_json_default, ensure_ascii=False) + "\n")
            files[path] = len(spans)

        # vendor platform sessions + billing, one file per month
        by_month = defaultdict(list)
        for sess in sorted(self.sessions, key=lambda s: s["_t"]):
            by_month[local(sess["_t"]).strftime("%Y-%m")].append(sess)
        for month, sessions in sorted(by_month.items()):
            path = os.path.join(out, "vendor_platform", "sessions-%s.json" % month)
            clean = [{k: v for k, v in s.items() if not k.startswith("_")} for s in sessions]
            with open(path, "w", encoding="utf-8", newline="\n") as fh:
                fh.write(json.dumps(clean, default=_json_default, ensure_ascii=False, indent=2) + "\n")
            files[path] = len(clean)
            credits = sum(s["creditsConsumed"] for s in sessions)
            y, m = int(month[:4]), int(month[5:])
            inv_date = date(y + (m // 12), m % 12 + 1, 1)
            inv_no = "VAP-%s-%04d" % (month, 40 + m)
            path = os.path.join(out, "vendor_platform", "billing-%s.csv" % month)
            with open(path, "w", encoding="utf-8", newline="") as fh:
                w = csv.writer(fh, lineterminator="\n")
                w.writerow(["invoice_id", "invoice_date", "period", "line_item", "agent_name", "quantity", "unit",
                            "unit_price_eur", "amount_eur"])
                w.writerow([inv_no, inv_date.isoformat(), month, "Agent credits", VENDOR_AGENT_NAME, credits,
                            "credit", "%.3f" % CREDIT_PRICE, "%.2f" % (credits * CREDIT_PRICE)])
                w.writerow([inv_no, inv_date.isoformat(), month, "Platform fee", VENDOR_AGENT_NAME, 1, "month",
                            "%.2f" % PLATFORM_FEE, "%.2f" % PLATFORM_FEE])
            files[path] = 2

        # mail audit
        path = os.path.join(out, "mail", "unified_audit.jsonl")
        with open(path, "w", encoding="utf-8", newline="\n") as fh:
            for rec in sorted(self.mail, key=lambda r: (r["_t"], r["Id"])):
                fh.write(json.dumps({k: v for k, v in rec.items() if k != "_t"}, ensure_ascii=False) + "\n")
        files[path] = len(self.mail)

        # sheets activity
        path = os.path.join(out, "sheets", "activity_log.csv")
        with open(path, "w", encoding="utf-8", newline="") as fh:
            w = csv.writer(fh, lineterminator="\n")
            w.writerow(["event_id", "timestamp", "actor_email", "workbook", "sheet", "range", "event", "new_values"])
            for r in sorted(self.sheet, key=lambda r: (r["timestamp"], r["event_id"])):
                ts = local(r["timestamp"])
                stamp = ts.strftime("%Y-%m-%dT%H:%M:%S") + ".%03d" % (ts.microsecond // 1000) + ts.strftime("%z")
                stamp = stamp[:-2] + ":" + stamp[-2:]
                w.writerow([r["event_id"], stamp, r["actor_email"], r["workbook"], r["sheet"], res(r["range"]),
                            r["event"], res(r["new_values"])])
        files[path] = len(self.sheet)

        # ERP change documents (flattened header + items), local time
        path = os.path.join(out, "erp", "cdhdr_cdpos.csv")
        cols = ["CHANGENR", "OBJECTCLAS", "OBJECTID", "BUKRS", "USERNAME", "UDATE", "UTIME", "TCODE", "CHANNEL",
                "CHANGE_IND", "FNAME", "VALUE_OLD", "VALUE_NEW", "LIFNR", "XBLNR", "WRBTR", "WAERS", "BSTAT"]
        n_rows = 0
        with open(path, "w", encoding="utf-8", newline="") as fh:
            w = csv.writer(fh, lineterminator="\n")
            w.writerow(cols)
            for c in sorted(self.erp, key=lambda c: res(c["CHANGENR"])):
                lt = local(c["_t"])
                for fname, old, new in c["rows"]:
                    w.writerow([res(c["CHANGENR"]), c["OBJECTCLAS"], res(c["OBJECTID"]), c["BUKRS"], c["USERNAME"],
                                lt.strftime("%Y%m%d"), lt.strftime("%H%M%S"), c["TCODE"], c["CHANNEL"],
                                c["CHANGE_IND"], fname, old, new, res(c["LIFNR"]), c["XBLNR"], c["WRBTR"],
                                c["WAERS"], c["BSTAT"]])
                    n_rows += 1
        files[path] = n_rows

        # payment run
        path = os.path.join(out, "erp", "payment_run.csv")
        with open(path, "w", encoding="utf-8", newline="") as fh:
            w = csv.writer(fh, lineterminator="\n")
            pcols = ["LAUFD", "LAUFI", "BUKRS", "LIFNR", "BELNR", "VBLNR", "RWBTR", "WAERS", "STATUS"]
            w.writerow(pcols)
            for p in self.payments:
                w.writerow([res(p[c]) for c in pcols])
        files[path] = len(self.payments)

        # approvals
        path = os.path.join(out, "approvals", "tasks.json")
        tasks = [{k: v for k, v in a.items() if k != "_t"} for a in sorted(self.approvals, key=lambda a: res(a["taskId"]))]
        with open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(json.dumps(tasks, default=_json_default, ensure_ascii=False, indent=2) + "\n")
        files[path] = len(tasks)

        manifest = self.manifest(files, out)
        path = os.path.join(out, "_simulation_manifest.json")
        with open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(json.dumps(manifest, default=_json_default, ensure_ascii=False, indent=2) + "\n")
        return manifest

    def manifest(self, files, out):
        oct_calls = []
        weekly = defaultdict(lambda: [0.0, 0])
        for run_id, version, start, cost, status, s1, calls in self.de_run_costs:
            for t, c in calls:
                if local(t).strftime("%Y-%m") == "2026-10":
                    oct_calls.append((t, c))
            wk = local(start).isocalendar()[1]
            weekly[wk][0] += cost
            if status == "completed":
                weekly[wk][1] += 1
        oct_calls.sort()
        total, crossed = 0.0, None
        for t, c in oct_calls:
            total += c
            if crossed is None and total > 450.0:
                crossed = local(t).strftime("%Y-%m-%d %H:%M")
        over = [r for r in self.de_run_costs if r[3] > 2.5]
        s1 = self.stories["S1"]
        return {
            "generator": "aal-collector %s" % __version__,
            "seed": self.seed,
            "tenant_id": "nordwind",
            "period": {"from": str(PERIOD_START), "to": str(PERIOD_END)},
            "note": "Ground truth for demo verification only. Not read by any adapter.",
            "files": {os.path.relpath(k, out): v for k, v in sorted(files.items())},
            "counts": dict(sorted(self.counts.items())),
            "stories": {
                "S1": {"count": len(s1), "completed": sum(1 for r in s1 if r["status"] == "completed"),
                       "cost_min_eur": round(min(r["cost_eur"] for r in s1), 4) if s1 else None,
                       "cost_max_eur": round(max(r["cost_eur"] for r in s1), 4) if s1 else None,
                       "runs": s1,
                       "de_cost_per_completed_invoice_by_iso_week": {
                           str(k): round(v[0] / v[1], 3) if v[1] else None for k, v in sorted(weekly.items())}},
                "S2": {"de_runs_over_2_50_eur": len(over), "all_are_s1": all(r[5] for r in over)},
                "S3": {"de_october_model_cost_eur": round(total, 2), "cap_eur": 450.0, "cap_crossed_at_local": crossed},
                "S4": self.stories["S4"],
                "S5": self.stories["S5"],
                "S6": self.stories["S6"],
                "S7": self.stories["S7"],
                "S8": self.stories["S8"],
                "S9": self.stories["S9"],
                "S10": {"note": "ERP export in Europe/Berlin local time with UDATE/UTIME columns; approvals and "
                                "payment run delivered as separate files hours to days after the runs."},
            },
        }


def simulate(out, seed=42):
    sim = Simulator(seed)
    sim.run()
    return sim.write(out)


def print_summary(manifest, out, stream=None):
    import sys
    w = (stream or sys.stdout).write
    c = manifest["counts"]
    st = manifest["stories"]
    w("Simulated Nordwind Logistics %s .. %s (seed %s) -> %s\n" % (manifest["period"]["from"], manifest["period"]["to"],
                                                                  manifest["seed"], out))
    w("Runs per agent: ap-intake-de=%d  ap-intake-nl=%d  vendor-master=%d\n" % (
        c.get("runs:ap-intake-de", 0), c.get("runs:ap-intake-nl", 0), c.get("runs:vendor-master", 0)))
    w("ERP change documents=%d  vendors created=%d  bank changes=%d (rejected %d)\n" % (
        c.get("erp_change_docs", 0), c.get("vendors_created", 0), c.get("bank_changes", 0),
        c.get("bank_changes_rejected", 0)))
    w("Files:\n")
    grouped = defaultdict(lambda: [0, 0])
    for name, n in manifest["files"].items():
        key = re.sub(r"-\d{4}-\d{2}(-\d{2})?\.", "-*.", name)
        grouped[key][0] += 1
        grouped[key][1] += n
    for name, (files, n) in sorted(grouped.items()):
        w("  %-40s %3d file(s) %7d records\n" % (name, files, n))
    w("Seeded stories:\n")
    s1 = st["S1"]
    w("  S1 cost regression v2.4: %d retry-loop runs (%d completed), EUR %.2f-%.2f per run\n" % (
        s1["count"], s1["completed"], s1["cost_min_eur"] or 0, s1["cost_max_eur"] or 0))
    w("  S2 run cap EUR 2.50: %d DE runs above cap (all S1: %s)\n" % (st["S2"]["de_runs_over_2_50_eur"],
                                                                       st["S2"]["all_are_s1"]))
    w("  S3 monthly cap EUR 450: DE October model cost EUR %.2f, cap crossed %s\n" % (
        st["S3"]["de_october_model_cost_eur"], st["S3"]["cap_crossed_at_local"]))
    for r in st["S4"]:
        w("  S4 approval bypass   %s %s EUR %s -> %s\n" % (r["date"], r["run_id"], de_amount(r["amount_eur"]), res(r["doc_ref"])))
    for r in st["S5"]:
        w("  S5 bank change w/o approval %s vendor %s child %s%s\n" % (
            r["date"], res(r["vendor_ref"]), r["child_run_id"], " (shared new IBAN)" if r["shared_new_iban"] else ""))
    for r in st["S6"]:
        w("  S6 duplicate posting %s %s EUR %s -> %s\n" % (
            r["date"], r["run_id"], de_amount(r["amount_eur"]), ", ".join(res(x) for x in r["doc_refs"])))
    for r in st["S7"]:
        w("  S7 unconfirmed write %s %s claims %s\n" % (r["date"], r["run_id"], res(r["phantom_doc_ref"])))
    for r in st["S8"]:
        w("  S8 unattributed write %s change %s -> %s\n" % (r["local_time"], res(r["change_nr"]), res(r["doc_ref"])))
    for r in st["S9"]:
        w("  S9 ambiguous pair     %s vendor %s EUR %s runs %s\n" % (
            r["date"], res(r["vendor_ref"]), de_amount(r["amount_eur"]), ", ".join(r["run_ids"])))
    w("  S10 late evidence: ERP local time (UDATE/UTIME), approvals + payments in separate files\n")
