#!/usr/bin/env python3
"""Refresh site/data/jobs.json for the job tracker page.

Reads public job feeds (Greenhouse, Lever, Ashby, Amazon) listed in scripts/job_sources.json,
keeps Data Engineer / AI Engineer / Forward Deployed Engineer roles, merges them with the
curated list (curated-jobs.csv) and writes the result. Standard library only.

    python3 scripts/fetch_jobs.py              # live refresh
    python3 scripts/fetch_jobs.py --no-network # rebuild from the shortlist only (keeps old live jobs)
"""
import csv, html as _html, json, re, sys, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "data" / "jobs.json"
JDS_OUT = ROOT / "site" / "data" / "jds.json"
SOURCES = ROOT / "scripts" / "job_sources.json"
JD_MAX = 7000
SHORTLIST = ROOT / "curated-jobs.csv"
UA = "career-plan-job-feed/1.0 (personal job tracker)"
KEEP_CLOSED_DAYS = 10

CAT_RULES = [
    ("fde", re.compile(r"forward[ -]?deployed|\bfde\b|deployed (ai )?engineer", re.I)),
    ("ai", re.compile(r"\b(ai|ml|llm|llms|genai|nlp|agentic|machine[ -]learning|generative|gen[ -]ai|applied (ai|ml|scientist))\b", re.I)),
    ("de", re.compile(r"data (platform )?engineer|analytics engineer|data infrastructure|data pipeline|\betl\b|big data|lakehouse|data platform", re.I)),
]
ROLE_WORDS = re.compile(r"engineer|developer|scientist|architect|swe\b|sde\b", re.I)
EXCLUDE = re.compile(r"\b(intern|internship|manager|director|head of|vp|vice president|principal|staff|distinguished|recruit\w*|sales|account|marketing|counsel|legal|support|trainee|apprentice)\b", re.I)
INDIA = re.compile(r"\bindia\b|bengaluru|bangalore|hyderabad|pune|mumbai|gurgaon|gurugram|noida|delhi|chennai|kolkata|ahmedabad|kochi", re.I)


def classify(title):
    """Return the category for a job title, or None if it isn't one of his target roles."""
    if EXCLUDE.search(title or ""):
        return None
    for cat, rx in CAT_RULES:
        if rx.search(title or ""):
            if cat in ("ai",) and not ROLE_WORDS.search(title):
                continue
            return cat
    return None


REMOTE_WORDS = re.compile(r"remote|anywhere|distributed|global|worldwide|work from home|wfh|hybrid", re.I)


def region_of(location):
    """india | remote | abroad | unknown.
    'remote' now means remote with no country named (or APAC/Asia), i.e. plausibly open from India.
    'San Francisco (Remote)' or 'Remote (US)' name a place, so they are 'abroad' (usually not open to him)."""
    loc = location or ""
    if INDIA.search(loc):
        return "india"
    if REMOTE_WORDS.search(loc):
        rest = re.sub(r"[()\-,/&|]+", " ", REMOTE_WORDS.sub(" ", loc)).strip()
        if not rest or re.fullmatch(r"(apac|asia|asia pacific|emea and apac|\s)+", rest, re.I):
            return "remote"
        return "abroad"
    return "abroad" if loc.strip() else "unknown"


def score(job, tier=""):
    s = 40
    s += {"ai": 20, "fde": 10, "de": 10}.get(job["category"], 0)
    s += {"india": 35, "remote": 12, "abroad": -10, "unknown": 0}.get(job["region"], 0)
    if tier == "dream":
        s += 10
    t = job["title"].lower()
    if re.search(r"\bsenior\b|\bsr\b|\blead\b|\biii\b|\biv\b", t):
        s -= 8
    if re.search(r"\bjunior\b|\bjr\b|\bassociate\b|\bi\b|\bii\b|\bearly career\b", t):
        s += 4
    return max(0, min(100, s))


def http_json(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def iso(v):
    """Best-effort conversion of a feed date (ISO string or epoch millis) to ISO-8601, else ''."""
    if v in (None, ""):
        return ""
    try:
        if isinstance(v, (int, float)):
            return datetime.fromtimestamp(v / 1000, timezone.utc).isoformat(timespec="seconds")
        return str(v)
    except Exception:
        return ""


def html_to_text(v):
    """Turn a feed's description (HTML, possibly escaped) into plain text with line breaks."""
    t = _html.unescape(str(v or ""))
    t = re.sub(r"(?i)<\s*(br|/p|/div|/li|/h\d|/ul|/ol|/tr)\s*/?>", "\n", t)
    t = re.sub(r"(?i)<\s*li[^>]*>", "- ", t)
    t = re.sub(r"<[^>]+>", " ", t)
    t = _html.unescape(t).replace("\xa0", " ")
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"\s*\n\s*", "\n", t)
    return t.strip()


# ---- per-ATS parsers: each returns a list of {id,title,location,url,posted}
def parse_greenhouse(d):
    return [{"id": str(j["id"]), "title": j.get("title", ""), "location": (j.get("location") or {}).get("name", ""),
             "url": j.get("absolute_url", ""), "posted": iso(j.get("updated_at")), "desc": html_to_text(j.get("content"))} for j in d.get("jobs", [])]


def lever_desc(j):
    parts = [j.get("descriptionPlain") or html_to_text(j.get("description"))]
    for L in j.get("lists") or []:
        parts.append((L.get("text") or "") + "\n" + html_to_text(L.get("content")))
    parts.append(j.get("additionalPlain") or html_to_text(j.get("additional")))
    return "\n".join(p for p in parts if p).strip()


def parse_lever(d):
    out = []
    for j in d if isinstance(d, list) else []:
        cats = j.get("categories") or {}
        loc = cats.get("location") or ""
        if j.get("workplaceType") == "remote" and "remote" not in loc.lower():
            loc = (loc + " (Remote)").strip()
        out.append({"id": str(j.get("id")), "title": j.get("text", ""), "location": loc,
                    "url": j.get("hostedUrl", ""), "posted": iso(j.get("createdAt")), "desc": lever_desc(j)})
    return out


def parse_ashby(d):
    out = []
    for j in d.get("jobs", []):
        loc = j.get("location") or ""
        if j.get("isRemote") and "remote" not in loc.lower():
            loc = (loc + " (Remote)").strip()
        out.append({"id": str(j.get("id")), "title": j.get("title", ""), "location": loc,
                    "url": j.get("jobUrl", ""), "posted": iso(j.get("publishedAt")),
                    "desc": j.get("descriptionPlain") or html_to_text(j.get("descriptionHtml"))})
    return out


def parse_amazon(d):
    out = []
    for j in d.get("jobs", []):
        path = j.get("job_path", "")
        out.append({"id": str(j.get("id_icims") or j.get("id") or path), "title": j.get("title", ""),
                    "location": j.get("normalized_location") or j.get("location", ""),
                    "url": ("https://www.amazon.jobs" + path) if path.startswith("/") else path, "posted": "",
                    "desc": "\n".join(x for x in [html_to_text(j.get("description")), "Basic qualifications:\n" + html_to_text(j.get("basic_qualifications")),
                                                 "Preferred qualifications:\n" + html_to_text(j.get("preferred_qualifications"))] if x.strip())})
    return out


ATS = {
    "greenhouse": (lambda t: f"https://boards-api.greenhouse.io/v1/boards/{t}/jobs?content=true", parse_greenhouse),
    "lever": (lambda t: f"https://api.lever.co/v0/postings/{t}?mode=json", parse_lever),
    "ashby": (lambda t: f"https://api.ashbyhq.com/posting-api/job-board/{t}", parse_ashby),
}


PAY_RANGE = re.compile(
    r"(?:₹|\bINR\b|\bRs\b\.?)\s*\d[\d,.]*\s*(?:lakhs?|lacs?|LPA|L|crores?|cr)?\s*(?:-|–|—|to)\s*(?:₹|INR\b|Rs\b\.?)?\s*\d[\d,.]*\d?(?:\s*(?:lakhs?|lacs?|LPA|L|crores?|cr)\b)?"
    r"|\b\d+(?:\.\d+)?\s*(?:-|–|—|to)\s*\d+(?:\.\d+)?\s*LPA\b", re.I)


def pay_of(text):
    """The rupee pay range a posting states, as written, or ''. Only ranges count, so lone figures (funding, insurance) are ignored."""
    m = PAY_RANGE.search(text or "")
    return re.sub(r"\s+", " ", m.group(0)).strip(" .,") if m else ""


def build(raw, company, ats, tier, now):
    """Filter raw postings to target roles and attach category, region and fit score."""
    jobs = []
    for r in raw:
        cat = classify(r["title"])
        if not cat:
            continue
        j = {"id": f"{ats}:{company}:{r['id']}".lower().replace(" ", "-"), "company": company, "title": r["title"],
             "location": r["location"], "region": region_of(r["location"]), "category": cat, "url": r["url"],
             "posted": r["posted"], "source": ats, "curated": False, "_desc": (r.get("desc") or "")[:JD_MAX]}
        pay = pay_of(r.get("desc"))
        if pay:
            j["pay"] = pay
        j["score"] = score(j, tier)
        jobs.append(j)
    return jobs


def load_shortlist():
    jobs = []
    if not SHORTLIST.exists():
        return jobs
    with open(SHORTLIST, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            title = r["Role"]
            cat = classify(title) or ("ai" if r["Pathway"].startswith("B") else "de")
            loc = r.get("Location / mode", "")
            j = {"id": f"shortlist:{r['#']}", "company": r["Company"], "title": title, "location": loc,
                 "region": region_of(loc) if region_of(loc) != "abroad" else "india", "category": cat,
                 "url": r.get("Link", ""), "posted": "", "source": "shortlist", "curated": True,
                 "exp": ("Asks: " + r["Experience asked"]) if r.get("Experience asked") else "",
                 "note": f"#{r['#']} · {r['Priority']} · {r['Status']}"}
            j["score"] = score(j, "")
            jobs.append(j)
    return jobs


def merge(old_jobs, fresh, healthy_companies, now):
    """Keep first_seen for roles we've seen; mark roles that vanished from a feed that answered as closed."""
    old = {j["id"]: j for j in old_jobs}
    out, seen = {}, set()
    for j in fresh:
        prev = old.get(j["id"], {})
        j["first_seen"] = prev.get("first_seen") or now.isoformat(timespec="seconds")
        j["last_seen"] = now.isoformat(timespec="seconds")
        seen.add(j["id"])
        out[j["id"]] = j
    for jid, j in old.items():
        if jid in seen or j.get("curated"):
            continue
        if j.get("company") in healthy_companies:  # that company's feed answered and the role is gone -> closed
            j.setdefault("closed_on", now.date().isoformat())
        closed = j.get("closed_on")
        if closed and (now.date() - datetime.fromisoformat(closed).date()) > timedelta(days=KEEP_CLOSED_DAYS):
            continue
        out[jid] = j
    return sorted(out.values(), key=lambda j: (-j.get("score", 0), j["company"], j["title"]))


def main(argv):
    now = datetime.now(timezone.utc)
    cfg = json.loads(SOURCES.read_text(encoding="utf-8"))
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"jobs": []}
    fresh, status = [], []
    if "--no-network" not in argv:
        for b in cfg.get("boards", []):
            name, ats, tok = b["company"], b["ats"], b["token"]
            st = {"name": name, "ats": ats, "status": "ok", "count": 0, "error": ""}
            try:
                url, parse = ATS[ats]
                jobs = build(parse(http_json(url(tok))), name, ats, b.get("tier", ""), now)
                st["count"] = len(jobs)
                fresh += jobs
            except urllib.error.HTTPError as e:
                st.update(status="error", error=f"HTTP {e.code} (check the token)")
            except Exception as e:  # network, JSON, anything: log and carry on with other boards
                st.update(status="error", error=f"{type(e).__name__}: {e}"[:160])
            status.append(st)
        am = cfg.get("amazon") or {}
        if am.get("enabled"):
            st = {"name": "Amazon", "ats": "amazon", "status": "ok", "count": 0, "error": ""}
            try:
                got = []
                for q in am.get("queries", []):
                    qs = urllib.parse.urlencode({"base_query": q, "loc_query": am.get("location", "India"), "normalized_country_code[]": "IND", "result_limit": 50, "sort": "recent"})
                    got += build(parse_amazon(http_json("https://www.amazon.jobs/en/search.json?" + qs)), "Amazon", "amazon", "target", now)
                uniq = {j["id"]: j for j in got}
                fresh += list(uniq.values())
                st["count"] = len(uniq)
            except Exception as e:
                st.update(status="error", error=f"{type(e).__name__}: {e}"[:160])
            status.append(st)
    else:
        status = old.get("sources", [])
        fresh = [j for j in old.get("jobs", []) if not j.get("curated") and not j.get("closed_on")]
    fresh += load_shortlist()
    healthy = {st["name"] for st in status if st["status"] == "ok"} if "--no-network" not in argv else set()
    jds = {}
    for j in fresh:
        d = j.pop("_desc", "")
        if d:
            jds[j["id"]] = d
    merged = merge(old.get("jobs", []), fresh, healthy, now)
    for j in merged:  # old rows (closed or from a failed feed) get the current region rule too
        if not j.get("curated"):
            j["region"] = region_of(j.get("location", ""))
    # Descriptions live in their own file (only India / no-country-remote roles, to keep the page light).
    old_jds = json.loads(JDS_OUT.read_text(encoding="utf-8")).get("jds", {}) if JDS_OUT.exists() else {}
    keep = {j["id"] for j in merged if j.get("region") in ("india", "remote") and not j.get("closed_on")}
    all_jds = {k: v for k, v in {**old_jds, **jds}.items() if k in keep}
    JDS_OUT.write_text(json.dumps({"generated_at": now.isoformat(timespec="seconds"), "jds": all_jds}, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"generated_at": now.isoformat(timespec="seconds"), "sources": status, "jobs": merged}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    bad = [s for s in status if s["status"] == "error"]
    print(f"{len(merged)} roles written; {len(status) - len(bad)} feeds ok, {len(bad)} failed")
    for s in bad:
        print(f"  FAILED {s['name']} ({s['ats']}): {s['error']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
