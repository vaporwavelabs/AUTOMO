import sys

def test_crewai():
    try:
        from crewai import Agent, Task, Crew, Process
        print("[CrewAI] Successfully imported.")
        return True
    except Exception as e:
        print(f"[CrewAI] Failed: {e}")
        return False

def test_ag2():
    try:
        import autogen_agentchat
        from autogen_agentchat.agents import AssistantAgent
        print("[AG2] Successfully imported autogen_agentchat.")
        return True
    except Exception as e:
        print(f"[AG2] Failed: {e}")
        # fallback to standard autogen import
        try:
            import autogen
            print("[AG2/AutoGen] Successfully imported standard autogen.")
            return True
        except Exception as e2:
            print(f"[AG2/AutoGen] Standard import failed: {e2}")
            return False

def test_transformers():
    try:
        import transformers
        print("[Transformers] Successfully imported transformers.")
        print(f"[Transformers] Version: {transformers.__version__}")
        return True
    except Exception as e:
        print(f"[Transformers] Failed: {e}")
        return False

if __name__ == "__main__":
    print("Running integration tests...")
    crew = test_crewai()
    ag2 = test_ag2()
    trans = test_transformers()
    
    print("\n--- Summary ---")
    print(f"CrewAI: {'PASS' if crew else 'FAIL'}")
    print(f"AG2: {'PASS' if ag2 else 'FAIL'}")
    print(f"Transformers: {'PASS' if trans else 'FAIL'}")
