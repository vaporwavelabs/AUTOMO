import json
from duckduckgo_search import DDGS
try:
    results = []
    with DDGS() as ddgs:
        for r in ddgs.text("best food places in hawaii", max_results=3):
            results.append({"title": r.get("title"), "url": r.get("href"), "snippet": r.get("body")})
    print(json.dumps(results))
except Exception as e:
    print(f"Error: {e}")
