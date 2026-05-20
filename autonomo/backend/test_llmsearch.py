import sys
sys.path.append(r'd:\AUTOMO\autonomo\backend')
from core.search_tool import LLMSearchEngine

engine = LLMSearchEngine(use_tor=False)
results = engine.search("best food places in hawaii", max_results=3)
print(results)
