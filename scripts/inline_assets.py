#!/usr/bin/env python3
"""Put each page's stylesheet and scripts inside the page itself. Run by the deploy only; the result is not committed.

GitHub Pages and browsers cache every file separately for about 10 minutes, so right after a deploy a page could load with
the previous stylesheet and the menus came out broken. With everything in one file, a page is either all old or all new.
The vendor library (jsPDF) stays a separate file: it is large and only changes by hand.

Usage: python3 scripts/inline_assets.py [site folder]
"""
import pathlib
import re
import sys

CSS = re.compile(r'<link rel="stylesheet" href="(assets/[^"]+\.css)">')
JS = re.compile(r'<script src="(assets/(?!vendor/)[^"]+\.js)"></script>')


def inline(html, site):
    def css(m):
        text = (site / m[1]).read_text(encoding="utf-8")
        # Relative addresses in the stylesheet are relative to assets/; inside the page they need the folder.
        return "<style>" + text.replace("url(fonts/", "url(assets/fonts/") + "</style>"

    def js(m):
        text = (site / m[1]).read_text(encoding="utf-8")
        if re.search(r"</script|<!--", text, re.I):
            raise SystemExit(f"{m[1]} contains '</script' or '<!--', which would end the inline script early")
        return "<script>" + text + "</script>"

    return JS.sub(js, CSS.sub(css, html))


def main():
    site = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "site")
    for page in sorted(site.glob("*.html")):
        html = inline(page.read_text(encoding="utf-8"), site)
        left = [u for u in re.findall(r'(?:src|href)="(assets/[^"]+\.(?:css|js))"', html) if "/vendor/" not in u]
        if left or "<style>" not in html:
            raise SystemExit(f"{page.name}: not fully inlined {left}")
        page.write_text(html, encoding="utf-8")
        print(f"{page.name}: {len(html) // 1024} KB")


if __name__ == "__main__":
    main()
