# Kanban board and job tracker

Two small static pages, no backend and no accounts:

- **Kanban board** (`site/index.html`): Backlog / This week / Doing / Waiting / Done, with labels, due dates, drag and drop, and a 3-card limit on "Doing". Cards are saved **in your browser** (and copied to your own Google Sheet only if you turn on Sheet sync). Use Export and Import to back up or move devices.
- **Job tracker** (`site/jobs.html`): Data Engineer, AI Engineer and Forward Deployed Engineer roles in India (plus remote roles that name no country), with a fit score, a salary column (the posted rupee range if there is one, plus AmbitionBox, Glassdoor and Levels.fyi searches) and per-role status (Saved / Applied / Skip, also saved in your browser). It has one-click searches on LinkedIn, Naukri, Indeed and Google Jobs for employers that publish no feed.

- **LeetCode** (`site/leetcode.html`): the NeetCode 150 list (`site/data/neetcode150.json`, from [neetcode-gh/leetcode](https://github.com/neetcode-gh/leetcode), MIT) with a core list, this week's topic and target, a timer, a practice log, a re-solve queue and a readiness card. Problem links open LeetCode, or the free NeetCode page for the 7 Premium ones, and each row has NeetCode's YouTube solution and a neetcode.io link. The log is saved in your browser; Export and Import back it up, and Sheet sync copies it to a `LeetCode` tab.
- **System design** (`site/design.html`): system design, LLM systems and RAG topics (`site/data/design-topics.json`), each with an interview question, what a good answer covers and free links to read first. It shows this week's topics from the 12-week plan, a 45/60-minute timer, the 4-step interview approach, a session log (Study / Timed sketch / Mock design), a review queue and progress by track. The log is saved in your browser; Export and Import back it up, and Sheet sync copies it to a `System design` tab.

## Header and menus
`site/assets/shell.js` draws the header on every page: the menu button (list of pages) and one **Options** dialog (Export / Import / Reset, Sheet sync, light or dark theme). To add a page, add a line to `PAGES` there and put `<header class="top" data-page="…" data-title="…"></header><script src="assets/shell.js"></script>` at the top of the new file. Pages add their own actions with `Shell.item()`. The deploy runs `scripts/inline_assets.py`, which puts the stylesheet and scripts inside each page, so a cached old file can never pair with a new page. The typeface is Plus Jakarta Sans (SIL Open Font License), served from `site/assets/fonts`.

## Optional: copy to a Google Sheet
`site/assets/sync.js` can send a snapshot of the board and your job statuses to a Google Sheet through your own Apps Script web app. It is **off until you paste your own web app URL and token** under Options, "Sync settings" (kept in your browser only). The script itself and its setup steps are not in this repo.

## How the job feed works
`scripts/fetch_jobs.py` reads public Greenhouse, Lever, Ashby and Amazon job boards listed in `scripts/job_sources.json`, keeps matching roles, merges them with `curated-jobs.csv`, and writes `site/data/jobs.json`. A GitHub Action (`.github/workflows/site.yml`) runs it twice a day (02:00 and 08:00 IST; GitHub often starts scheduled runs hours late), commits the result and deploys the site to GitHub Pages.

- The company slugs in `job_sources.json` were written from memory and are marked `verified: false`. The first run reports any that fail, and the page lists them under "Feed sources and status". Fix or remove them.
- To add a company, find its slug in the board URL (`boards.greenhouse.io/<slug>`, `jobs.lever.co/<slug>`, `jobs.ashbyhq.com/<slug>`) and add a line to `job_sources.json`.
- Employers that use Workday or their own site (most large companies) have no public feed. Add roles to `curated-jobs.csv` by hand.

## Turn it on (once)
Settings → Pages → Source: **GitHub Actions**. Then run the workflow from the Actions tab.

## Run it locally
```bash
python3 scripts/test_fetch_jobs.py     # offline tests
python3 scripts/fetch_jobs.py          # refresh the feed (needs internet)
cd site && python3 -m http.server      # open http://localhost:8000
```
