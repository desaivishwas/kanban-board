"""Offline tests for fetch_jobs.py (no network): python3 scripts/test_fetch_jobs.py"""
import sys, unittest
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_jobs as F

NOW = datetime(2026, 12, 14, tzinfo=timezone.utc)

class T(unittest.TestCase):
    def test_classify(self):
        c = F.classify
        self.assertEqual(c("Forward Deployed Engineer, AI"), "fde")
        self.assertEqual(c("Applied AI Engineer"), "ai")
        self.assertEqual(c("Senior Machine Learning Engineer"), "ai")
        self.assertEqual(c("GenAI Developer"), "ai")
        self.assertEqual(c("Data Engineer II"), "de")
        self.assertEqual(c("Analytics Engineer"), "de")
        for no in ["Engineering Manager, Data Platform", "Staff Data Engineer", "Principal AI Engineer", "Data Engineering Intern",
                   "AI Product Manager", "Account Executive, AI", "Senior Recruiter, Data", "Backend Engineer", "ML Researcher"]:
            self.assertIsNone(c(no), no)
    def test_region(self):
        self.assertEqual(F.region_of("Bengaluru, Karnataka"), "india")
        self.assertEqual(F.region_of("Remote - India"), "india")
        self.assertEqual(F.region_of("Remote (US)"), "abroad")
        self.assertEqual(F.region_of("San Francisco (Remote)"), "abroad")
        self.assertEqual(F.region_of("Remote"), "remote")
        self.assertEqual(F.region_of("Distributed"), "remote")
        self.assertEqual(F.region_of("APAC (Remote)"), "remote")
        self.assertEqual(F.region_of("Pune, on-site"), "india")
        self.assertEqual(F.region_of("London, UK"), "abroad")
        self.assertEqual(F.region_of(""), "unknown")
        self.assertEqual(F.region_of("Indiana; Remote - Texas"), "abroad")

    def test_pay_of(self):
        self.assertEqual(F.pay_of("Pay: ₹20,00,000 - ₹28,00,000 a year."), "₹20,00,000 - ₹28,00,000")
        self.assertEqual(F.pay_of("CTC 18-25 LPA plus bonus"), "18-25 LPA")
        self.assertEqual(F.pay_of("INR 20 to 30 lakhs per annum"), "INR 20 to 30 lakhs")
        self.assertEqual(F.pay_of("Raised ₹500 crore. Insurance of ₹5,00,000. 3-5 years needed."), "")
        self.assertEqual(F.pay_of("$120,000 - $180,000"), "")
        self.assertEqual(F.pay_of(None), "")
    def test_parsers(self):
        gh = F.parse_greenhouse({"jobs": [{"id": 1, "title": "AI Engineer", "location": {"name": "Bengaluru"}, "absolute_url": "https://x/1", "updated_at": "2026-12-01T00:00:00Z"}]})
        self.assertEqual(gh[0]["location"], "Bengaluru")
        lv = F.parse_lever([{"id": "a", "text": "Forward Deployed Engineer", "hostedUrl": "https://l/a", "createdAt": 1764547200000, "categories": {"location": "London"}, "workplaceType": "remote"}])
        self.assertIn("Remote", lv[0]["location"]); self.assertTrue(lv[0]["posted"].startswith("2025-12"))
        ab = F.parse_ashby({"jobs": [{"id": "z", "title": "Data Engineer", "location": "Mumbai", "jobUrl": "https://a/z", "isRemote": False, "publishedAt": "2026-12-02"}]})
        self.assertEqual(ab[0]["url"], "https://a/z")
        am = F.parse_amazon({"jobs": [{"id_icims": "9", "title": "Data Engineer", "normalized_location": "Hyderabad, IND", "job_path": "/en/jobs/9/x"}]})
        self.assertEqual(am[0]["url"], "https://www.amazon.jobs/en/jobs/9/x")
    def test_descriptions(self):
        self.assertEqual(F.html_to_text("&lt;p&gt;Build &lt;b&gt;LLM&lt;/b&gt; apps&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Python&lt;/li&gt;&lt;/ul&gt;"), "Build LLM apps\n- Python")
        gh = F.parse_greenhouse({"jobs": [{"id": 1, "title": "AI Engineer", "location": {"name": "Pune"}, "absolute_url": "u", "content": "&lt;p&gt;Use RAG&lt;/p&gt;"}]})
        self.assertEqual(gh[0]["desc"], "Use RAG")
        lv = F.parse_lever([{"id": "a", "text": "AI Engineer", "hostedUrl": "u", "descriptionPlain": "About", "lists": [{"text": "Requirements", "content": "&lt;li&gt;SQL&lt;/li&gt;"}], "categories": {}}])
        self.assertIn("Requirements", lv[0]["desc"]); self.assertIn("- SQL", lv[0]["desc"])
        ab = F.parse_ashby({"jobs": [{"id": "z", "title": "AI Engineer", "location": "Pune", "descriptionPlain": "Plain text"}]})
        self.assertEqual(ab[0]["desc"], "Plain text")
        am = F.parse_amazon({"jobs": [{"id_icims": "9", "title": "x", "description": "Do things&lt;br/&gt;more", "basic_qualifications": "3 yrs", "job_path": "/p"}]})
        self.assertIn("Basic qualifications:\n3 yrs", am[0]["desc"])
        jobs = F.build([{"id": "1", "title": "AI Engineer", "location": "Pune", "url": "u", "posted": "", "desc": "x" * 9000}], "Acme", "greenhouse", "", NOW)
        self.assertEqual(len(jobs[0]["_desc"]), F.JD_MAX)
    def test_build_filters_and_scores(self):
        raw = [{"id": "1", "title": "AI Engineer", "location": "Bengaluru", "url": "u", "posted": ""},
               {"id": "2", "title": "Office Manager", "location": "Bengaluru", "url": "u", "posted": ""},
               {"id": "3", "title": "AI Engineer", "location": "San Francisco", "url": "u", "posted": ""}]
        jobs = F.build(raw, "Acme", "greenhouse", "dream", NOW)
        self.assertEqual([j["id"] for j in jobs], ["greenhouse:acme:1", "greenhouse:acme:3"])
        self.assertGreater(jobs[0]["score"], jobs[1]["score"])
    def test_merge_keeps_first_seen_and_closes(self):
        old = [{"id": "g:a:1", "company": "A", "title": "Data Engineer", "source": "greenhouse", "score": 50, "first_seen": "2026-12-01T00:00:00+00:00"},
               {"id": "g:b:1", "company": "B", "title": "Data Engineer", "source": "greenhouse", "score": 50, "first_seen": "2026-12-01T00:00:00+00:00"},
               {"id": "shortlist:1", "company": "S", "title": "x", "source": "shortlist", "curated": True, "score": 10}]
        fresh = [{"id": "g:a:2", "company": "A", "title": "AI Engineer", "source": "greenhouse", "score": 70}]
        out = {j["id"]: j for j in F.merge(old, fresh, {"A"}, NOW)}
        self.assertIn("closed_on", out["g:a:1"])            # A answered, role gone
        self.assertNotIn("closed_on", out["g:b:1"])         # B's feed failed: leave it alone
        self.assertNotIn("shortlist:1", out)                 # curated rows come from the CSV each run, so a removed one drops
        self.assertEqual(out["g:a:2"]["first_seen"], NOW.isoformat(timespec="seconds"))
    def test_old_closed_dropped(self):
        old = [{"id": "g:a:1", "company": "A", "source": "greenhouse", "score": 1, "title": "t", "closed_on": "2026-11-01"}]
        self.assertEqual(F.merge(old, [], {"A"}, NOW), [])

if __name__ == "__main__":
    unittest.main(verbosity=1)
