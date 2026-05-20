import time
import requests
import json

def run_benchmark():
    print("=== AUTOMO LLM BENCHMARK ===")
    
    # 1. Test standard generation (Ollama)
    prompt = "Explain quantum computing in one sentence."
    payload = {
        "model": "llama3.2:latest",
        "prompt": prompt,
        "stream": False
    }
    
    print("\n[TEST 1] Raw Ollama Generation (llama3.2:latest)")
    print(f"Prompt: {prompt}")
    t0 = time.time()
    try:
        res = requests.post("http://localhost:11434/api/generate", json=payload, timeout=60)
        t1 = time.time()
        print(f"Result: {res.json().get('response', '')}")
        print(f"Time Taken: {t1 - t0:.2f} seconds")
    except Exception as e:
        print(f"Error: {e}")

    # 2. Test Priority Chat (Local Machine Access / PowerShell)
    payload_priority = {
        "message": r"Read the contents of d:\AUTOMO\user input notes.txt. Use powershell.",
        "model": "llama3.2:latest",
        "system_prompt": "You are a local powershell agent. If you need to read a file, output POWERSHELL: Get-Content 'path'",
        "temperature": 0.2,
        "context_length": 2048
    }
    
    print("\n[TEST 2] Priority Mode Chat (Local Machine Access)")
    print(f"Message: {payload_priority['message']}")
    t0 = time.time()
    try:
        res = requests.post("http://localhost:4001/api/priority_chat", json=payload_priority, timeout=60)
        t1 = time.time()
        data = res.json()
        print(f"Response: {data.get('response', '')}")
        print(f"Time Taken: {t1 - t0:.2f} seconds")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    run_benchmark()
