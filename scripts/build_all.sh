#!/bin/sh
# Run this after changing a price, a package, an answer, a page or a post.
cd "$(dirname "$0")/.." && python3 scripts/build_pages.py && python3 scripts/build_blog.py && python3 scripts/build_legal.py && python3 scripts/seo_sync.py && python3 scripts/home_sync.py && python3 scripts/shell.py
