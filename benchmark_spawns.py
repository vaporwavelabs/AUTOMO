import requests
import time

print("Fetching available models...")
try:
    res = requests.get("http://localhost:4001/api/models", timeout=10)
    models = res.json().get("models", [])
except Exception as e:
    print(f"Failed to fetch models: {e}")
    models = ["deepseek-r1:8b", "llama3:latest"]

print(f"Found {len(models)} models to benchmark.")

def test_spawn_chat(model, prompt):
    start = time.time()
    try:
        res = requests.post("http://localhost:4001/api/chat", json={
            "message": prompt,
            "model": model,
            "targets": ["ALL"]
        }, timeout=300)
        end = time.time()
        reply = res.json().get("reply", "No reply")
        return reply, end - start
    except Exception as e:
        return f"Error: {e}", time.time() - start

results_log = []

for idx, model in enumerate(models):
    print(f"\n==========================================")
    print(f"[{idx+1}/{len(models)}] Benchmarking {model} via Spawn...")
    print(f"==========================================")
    
    # 1. Initialization
    reply1, t1 = test_spawn_chat(model, "Hello, reply with exactly 'OK' to verify initialization speed.")
    print(f"  [Init] {t1:.2f}s | Reply: {reply1[:50].strip()}...")
    
    # 2. Chat Response
    reply2, t2 = test_spawn_chat(model, "Explain the concept of an API in one short paragraph.")
    print(f"  [Chat] {t2:.2f}s | Reply: {reply2[:50].strip()}...")
    
    # 3. Refinement 1
    reply3, t3 = test_spawn_chat(model, "Can you summarize the previous explanation into a single sentence?")
    print(f"  [Ref1] {t3:.2f}s | Reply: {reply3[:50].strip()}...")
    
    # 4. Refinement 2
    reply4, t4 = test_spawn_chat(model, "Now translate that single sentence into French.")
    print(f"  [Ref2] {t4:.2f}s | Reply: {reply4[:50].strip()}...")
    
    total = t1 + t2 + t3 + t4
    print(f"  => Total Time: {total:.2f}s")
    
    results_log.append(f"Model: {model} | Init: {t1:.2f}s | Chat: {t2:.2f}s | Ref1: {t3:.2f}s | Ref2: {t4:.2f}s | TOTAL: {total:.2f}s")

print("\n--- FINAL COMPARATIVE RESULTS ---")
for r in results_log:
    print(r)

with open("benchmark_results.txt", "w") as f:
    f.write("\n".join(results_log))
    
print("Saved to benchmark_results.txt")
