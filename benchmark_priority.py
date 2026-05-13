import time
import httpx
import asyncio

async def benchmark():
    results = {}
    
    # Enable Priority Mode (Pauses Engine)
    async with httpx.AsyncClient() as client:
        await client.post("http://localhost:4001/api/priority_mode/toggle", json={"enabled": True})
        
    await asyncio.sleep(2) # Give it a moment to lock VRAM
    
    # 1. Chat Response
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            res = await client.post("http://localhost:4001/api/priority_chat", json={
                "message": "Respond with the word 'ACKNOWLEDGE' and nothing else.",
                "model": "deepseek-r1:8b",
                "system_prompt": "You are a fast test agent.",
                "temperature": 0.0,
                "context_length": 2048
            })
        results["chat_response"] = time.time() - start
    except Exception as e:
        results["chat_response"] = f"Failed: {e}"
        
    # Disable Priority Mode
    async with httpx.AsyncClient() as client:
        await client.post("http://localhost:4001/api/priority_mode/toggle", json={"enabled": False})
        
    return results

async def main():
    print("Running Benchmark 1 (Priority Mode ON)...")
    res1 = await benchmark()
    print(f"Results 1: {res1}")
    
    print("Running Benchmark 2 (Priority Mode ON)...")
    res2 = await benchmark()
    print(f"Results 2: {res2}")

if __name__ == "__main__":
    asyncio.run(main())
