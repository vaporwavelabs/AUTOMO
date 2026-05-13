import time
import httpx
import asyncio

async def run_suite(iteration):
    results = {}
    print(f"--- Running Benchmark Suite {iteration} ---")
    
    # Enable Priority Mode for the benchmark so background tasks don't skew results
    async with httpx.AsyncClient(timeout=10.0) as client:
        await client.post("http://localhost:4001/api/priority_mode/toggle", json={"enabled": True})
    await asyncio.sleep(2)
    
    # 1. Initialization (Spawn)
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            await client.post("http://localhost:4001/api/spawn", json={"persona": "Test benchmark agent", "model": "deepseek-r1:8b"})
        results["initialization"] = round(time.time() - start, 2)
    except Exception as e:
        results["initialization"] = f"Failed: {e}"
        
    # 2. Chat Response time
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            await client.post("http://localhost:4001/api/priority_chat", json={
                "message": "Hello, this is a benchmark test. Acknowledge.",
                "model": "deepseek-r1:8b",
                "system_prompt": "You are a fast test agent.",
                "temperature": 0.0,
                "context_length": 2048
            })
        results["chat_response"] = round(time.time() - start, 2)
    except Exception as e:
        results["chat_response"] = f"Failed: {e}"
        
    # 3. Refinement (Code Edit Request via Sandbox mock)
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            await client.post("http://localhost:4001/api/experiment/request_edit", json={
                "agent_id": "UNIT-TEST",
                "file_path": "d:/AUTOMO/test.py",
                "new_code": "print('benchmark')"
            })
        results["refinement"] = round(time.time() - start, 2)
    except Exception as e:
        results["refinement"] = f"Failed: {e}"

    # Disable Priority Mode
    async with httpx.AsyncClient(timeout=10.0) as client:
        await client.post("http://localhost:4001/api/priority_mode/toggle", json={"enabled": False})
        
    return results

async def main():
    res1 = await run_suite(1)
    print(f"Results 1: {res1}")
    
    await asyncio.sleep(5)
    
    res2 = await run_suite(2)
    print(f"Results 2: {res2}")
    
    print("\n--- COMPARISON ---")
    for key in res1.keys():
        diff = res2.get(key, 0) - res1.get(key, 0) if isinstance(res1.get(key), float) and isinstance(res2.get(key), float) else "N/A"
        print(f"{key.capitalize()}: Pass 1: {res1[key]}s | Pass 2: {res2[key]}s | Diff: {diff}s")

if __name__ == "__main__":
    asyncio.run(main())
