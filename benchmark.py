import time
import httpx
import asyncio

async def benchmark():
    results = {}
    
    # 1. Initialization (Spawn)
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            res = await client.post("http://localhost:4001/api/spawn", json={"persona": "Test benchmark agent", "model": "deepseek-r1:8b"})
        results["initialization"] = time.time() - start
    except Exception as e:
        results["initialization"] = f"Failed: {e}"
        
    # 2. Chat Response
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            res = await client.post("http://localhost:4001/api/priority_chat", json={
                "message": "Hello, this is a benchmark test.",
                "model": "deepseek-r1:8b",
                "system_prompt": "You are a test agent.",
                "temperature": 0.2,
                "context_length": 4096
            })
        results["chat_response"] = time.time() - start
    except Exception as e:
        results["chat_response"] = f"Failed: {e}"
        
    return results

async def main():
    print("Running Benchmark 1...")
    res1 = await benchmark()
    print(f"Results 1: {res1}")
    
    print("Running Benchmark 2...")
    res2 = await benchmark()
    print(f"Results 2: {res2}")
    
    print("Done.")

if __name__ == "__main__":
    asyncio.run(main())
