import sys
import os

# Add backend to path to import core.search_tool
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from core.search_tool import LLMSearchEngine

def run_test():
    current_task = "Search for 'top 5 llm tools' via tor"
    print(f"--- WORKFLOW START ---")
    print(f"Task Input: {current_task}")
    
    use_tor = "tor" in current_task.lower() or "whonix" in current_task.lower()
    print(f"Tor Flag Triggered: {use_tor}")
    
    engine = LLMSearchEngine(use_tor=use_tor)
    print(f"Proxy Configured: {engine.proxies}")
    
    print("Initiating Search (bypassing SearXNG, routing via Whonix SOCKS5)...")
    try:
        results = engine.search(current_task, max_results=5)
        print("\n--- RESULTS ---")
        for idx, res in enumerate(results):
            print(f"\nResult {idx+1}:")
            print(res)
            
    except Exception as e:
        print(f"\nFATAL ERROR: {str(e)}")

if __name__ == "__main__":
    run_test()
