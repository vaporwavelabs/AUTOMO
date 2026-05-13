import asyncio
import httpx
import sys

async def run_tests():
    async with httpx.AsyncClient(timeout=10.0) as client:
        # We need the backend to be running, but we can just import the engines and test them locally
        # instead of spinning up the whole server for the integration test.
        from core.crewai_engine import crewai_instance
        from core.ag2_engine import ag2_instance
        from core.transformers_engine import transformers_instance
        
        print("\nTesting CrewAI Engine...")
        crew = crewai_instance.create_team(
            agents_config=[{'role': 'Tester', 'goal': 'Pass test', 'backstory': 'Test', 'allow_delegation': False}],
            tasks_config=[{'description': 'Say hi', 'expected_output': 'greeting', 'agent_idx': 0}]
        )
        print("Crew instantiated:", crew)
        
        print("\nTesting AG2 Engine...")
        res = ag2_instance.initiate_debate("AI Safety")
        print("AG2 Setup:", res)
        
        print("\nTesting Transformers Engine...")
        # We just try loading a tiny pipeline or catching the error gracefully
        success = transformers_instance.load_pipeline("sentiment-analysis", "distilbert/distilbert-base-uncased-finetuned-sst-2-english")
        print("Transformer load attempt:", success)

if __name__ == "__main__":
    asyncio.run(run_tests())
