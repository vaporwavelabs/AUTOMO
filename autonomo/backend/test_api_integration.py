import httpx
import asyncio
import subprocess
import time
import sys

async def run_api_tests():
    print("Starting Autonomo Backend Server for testing...")
    # Start the FastAPI server on a different port to avoid conflicts if main is already running
    server_process = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8123"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        cwd=r"d:\AUTOMO\autonomo\backend"
    )
    
    print("Waiting 5 seconds for server to initialize...")
    time.sleep(5)
    
    base_url = "http://127.0.0.1:8123"
    results = {}
    
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            # 1. Test CrewAI
            print("\n[1] Testing CrewAI Endpoint...")
            payload_crewai = {
                "agents_config": [{"role": "Analyst", "goal": "Analyze data", "backstory": "Expert analyst", "allow_delegation": False}],
                "tasks_config": [{"description": "Write a short summary of the data.", "expected_output": "A short summary", "agent_idx": 0}]
            }
            res_crew = await client.post(f"{base_url}/api/advanced/crewai/execute", json=payload_crewai)
            if res_crew.status_code == 200:
                print("CrewAI Response:", res_crew.json())
                results["CrewAI"] = "PASS"
            else:
                print(f"CrewAI Failed with Status: {res_crew.status_code} - {res_crew.text}")
                results["CrewAI"] = "FAIL"
                
            # 2. Test AG2
            print("\n[2] Testing AG2 Endpoint...")
            payload_ag2 = {
                "topic": "The future of AI alignment",
                "agent_a_name": "Proponent",
                "agent_b_name": "Skeptic"
            }
            res_ag2 = await client.post(f"{base_url}/api/advanced/ag2/debate", json=payload_ag2)
            if res_ag2.status_code == 200:
                print("AG2 Response:", res_ag2.json())
                results["AG2"] = "PASS"
            else:
                print(f"AG2 Failed with Status: {res_ag2.status_code} - {res_ag2.text}")
                results["AG2"] = "FAIL"
                
            # 3. Test Transformers
            print("\n[3] Testing Transformers Endpoint...")
            payload_transformers = {
                "task": "sentiment-analysis",
                "model_id": "distilbert/distilbert-base-uncased-finetuned-sst-2-english"
            }
            res_trans = await client.post(f"{base_url}/api/advanced/transformers/load", json=payload_transformers)
            if res_trans.status_code == 200:
                print("Transformers Response:", res_trans.json())
                results["Transformers"] = "PASS"
            else:
                print(f"Transformers Failed with Status: {res_trans.status_code} - {res_trans.text}")
                results["Transformers"] = "FAIL"
                
        except Exception as e:
            print(f"\nError occurred during tests: {e}")
            
    # Terminate the server
    print("\nTerminating test server...")
    server_process.terminate()
    server_process.wait(timeout=5)
    
    print("\n--- FINAL TEST RESULTS ---")
    for key, value in results.items():
        print(f"{key}: {value}")

if __name__ == "__main__":
    asyncio.run(run_api_tests())
