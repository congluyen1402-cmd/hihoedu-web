#!/usr/bin/env python3
"""Cập nhật sitemap.xml: giữ nguyên các trang viết tay, sinh lại URL từng khóa học.

Chạy sau tools/sync_catalog.py (hoặc mỗi khi data/courses.json thay đổi):
  python tools/build_sitemap.py
"""
import json, os, re
from urllib.parse import quote

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SITEMAP = os.path.join(ROOT, "sitemap.xml")
COURSE_URL = "https://hihoedu.com/chi-tiet.html"


def main():
    with open(os.path.join(ROOT, "data", "courses.json"), encoding="utf-8") as fh:
        courses = json.load(fh)
    with open(SITEMAP, encoding="utf-8") as fh:
        blocks = re.findall(r"[ \t]*<url>.*?</url>", fh.read(), re.S)
    pages = [b for b in blocks if COURSE_URL not in b]
    items = [
        f"    <url>\n        <loc>{COURSE_URL}?id={quote(str(c['id']))}</loc>\n    </url>"
        for c in courses
    ]
    with open(SITEMAP, "w", encoding="utf-8", newline="\r\n") as fh:
        fh.write('<?xml version="1.0" encoding="UTF-8"?>\n'
                 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                 + "\n".join(pages + items) + "\n</urlset>\n")
    print(f"OK: {len(pages)} trang + {len(items)} khóa học -> sitemap.xml")


if __name__ == "__main__":
    main()
