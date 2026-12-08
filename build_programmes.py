"""Collect the active aid and investment programmes of every tracked country.

Writes docs/data/programmes/{ISO3}.json, read by docs/programme_report.js (Part C of the
"Active programmes and investment" report). Sources, both open and free of keys:
  * IATI, the International Aid Transparency Initiative, through d-portal.org (what funders publish)
  * World Bank Projects API (full names, approval dates, agencies, commitments)

Only activities that are under way today, end in the future and are wholly in the country are kept.
A country that fails keeps its previous file. Usage: python build_programmes.py [ISO3 ...]
"""
import datetime as dt
import json
import pathlib
import re
import sys
import time

import requests

ROOT = pathlib.Path(__file__).resolve().parent
HTML = ROOT / "docs" / "index.html"
OUT = ROOT / "docs" / "data" / "programmes"
DPORTAL = "https://d-portal.org/q.json"
WB = "https://search.worldbank.org/api/v3/projects"
KEEP = 40                 # programmes listed per country (largest commitments first)
MAX_COMMITMENT = 2e10     # above this an entry is a reporting error
EPOCH = dt.date(1970, 1, 1)


def registry(name):
    """COUNTRY_ISO / COUNTRY_ISO2 straight out of index.html, so the country list lives in one place."""
    src = HTML.read_text(encoding="utf-8")
    body = re.search(r"const %s\s*=\s*\{(.*?)\n\};" % name, src, re.S).group(1)
    pairs = re.findall(r"""'((?:[^'\\]|\\.)+)'\s*:\s*'(\w+)'|"([^"]+)"\s*:\s*'(\w+)'""", body)
    return {(a or c).replace("\\'", "'"): (b or d) for a, b, c, d in pairs}


def get(url, params, tries=3):
    for i in range(tries):
        try:
            r = requests.get(url, params=params, timeout=90)
            r.raise_for_status()
            return r.json()
        except Exception as e:  # network, HTTP or JSON error: wait and try again
            if i == tries - 1:
                raise
            print("   retry:", type(e).__name__)
            time.sleep(8 * (i + 1))


def day(n):
    return (EPOCH + dt.timedelta(days=int(n))).isoformat() if n else None


def num(v):
    try:
        return float(str(v).replace(",", "") or 0)
    except ValueError:
        return 0.0


def world_bank(iso2):
    js = get(WB, {"format": "json", "countrycode_exact": iso2, "status_exact": "Active", "rows": 200,
                  "fl": "id,project_name,boardapprovaldate,closingdate,totalamt,grantamt,impagency"})
    return {p["id"]: p for p in (js.get("projects") or {}).values() if isinstance(p, dict) and p.get("id")}


def collect(iso2):
    today = (dt.date.today() - EPOCH).days
    flt = {"country_code": iso2, "status_code": 2, "day_end_gt": today, "country_percent_gt": 99}
    acts = get(DPORTAL, dict(flt, **{"from": "act,country", "limit": 5000, "orderby": "commitment-",
               "select": "aid,reporting,title,commitment,spend,day_start,day_end"}))["rows"]
    secs = get(DPORTAL, dict(flt, **{"from": "act,country,sector", "limit": 60000,
               "select": "aid,sector_group,sector_percent"}))["rows"]
    share = {}
    for s in secs:
        g = str(s.get("sector_group") or "")
        if g:
            d = share.setdefault(s["aid"], {})
            d[g] = d.get(g, 0) + (s.get("sector_percent") or 0)
    wb = world_bank(iso2)
    rows, seen = [], set()
    for a in acts:
        aid = a["aid"]
        # the European Commission publishes an action and the contracts under it: keep the action only
        if aid in seen or re.match(r"^XI-IATI-EC_\w+-\d{4}-PC", aid):
            continue
        seen.add(aid)
        commit, start, end = num(a.get("commitment")), day(a.get("day_start")), day(a.get("day_end"))
        title, agency = (a.get("title") or "").strip(), None
        link = "https://d-portal.org/ctrack.html#view=act&aid=" + aid
        m = re.match(r"^44000-(P\d+)$", aid)
        if m:
            p, start = wb.get(m.group(1)), None       # the Bank's IATI start dates are not usable
            link = "https://projects.worldbank.org/en/projects-operations/project-detail/" + m.group(1)
            if p:
                title = (p.get("project_name") or title).strip()
                start = (p.get("boardapprovaldate") or "")[:10] or None
                commit = max(commit, num(p.get("totalamt")), num(p.get("grantamt")))
                agency = (p.get("impagency") or "").strip() or None
        if not title or commit <= 0 or commit > MAX_COMMITMENT:
            continue
        groups = share.get(aid) or {}
        rows.append({"id": aid, "title": re.sub(r"\s+", " ", title), "funder": (a.get("reporting") or "").strip(),
                     "dac": max(groups, key=groups.get) if groups else None, "usd": round(commit),
                     "spent": round(num(a.get("spend"))), "start": start, "end": end, "agency": agency, "link": link})
    rows.sort(key=lambda r: -r["usd"])
    by_dac, by_funder = {}, {}
    for r in rows:
        for d, k in ((by_dac, r["dac"] or "998"), (by_funder, r["funder"])):
            c = d.setdefault(k, [0, 0])
            c[0] += 1
            c[1] += r["usd"]
    top = lambda d, n: [[k] + v for k, v in sorted(d.items(), key=lambda kv: -kv[1][1])[:n]]
    return {"asOf": dt.date.today().isoformat(), "count": len(rows), "total": sum(r["usd"] for r in rows),
            "sectors": top(by_dac, 60), "funders": top(by_funder, 12), "rows": rows[:KEEP]}


def main():
    iso3, iso2 = registry("COUNTRY_ISO"), registry("COUNTRY_ISO2")
    want = set(sys.argv[1:])
    OUT.mkdir(parents=True, exist_ok=True)
    done, failed = 0, []
    for country, code in sorted(iso3.items()):
        two = (iso2.get(country) or "").upper()
        if len(two) != 2 or not code or (want and code not in want):
            continue
        try:
            data = collect(two)
            if not data["rows"]:
                raise ValueError("no active programmes found")
            (OUT / (code + ".json")).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            done += 1
            print(code, country, data["count"])
        except Exception as e:
            failed.append(code)
            print(code, country, "FAILED", type(e).__name__, e)
        time.sleep(1)
    print("done", done, "failed", failed)
    if not done:
        sys.exit(1)


if __name__ == "__main__":
    main()
