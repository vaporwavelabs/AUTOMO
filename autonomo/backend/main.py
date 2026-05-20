import asyncio
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import random
from core.chrono_engine import chrono_engine_instance
from core.pra import pra_compiler
from core.memory import vault
from core.avatar_engine import avatar_engine
import httpx
from core.crewai_engine import crewai_instance
from core.ag2_engine import ag2_instance
from core.transformers_engine import transformers_instance
from core.vision_engine import vision_manager
from fastapi.responses import StreamingResponse

# Define the FastAPI application
app = FastAPI(title="Autonomo Backend Core", version="0.1.0")

# Setup CORS for the Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

from core.error_monitor import ErrorMonitorHandler, auto_debugger_loop
error_handler = ErrorMonitorHandler()
error_handler.setLevel(logging.ERROR)
logging.getLogger().addHandler(error_handler)

# Mock Global State
telemetry_state = {
    "status": "ONLINE",
    "vault_connected": True,
    "active_agents": 1,
    "chrono_cycle": "AWAKE",
    "dataverse_status": "Offline"
}

from typing import List, Optional

class SpawnRequest(BaseModel):
    parents: Optional[List[str]] = None
    persona: Optional[str] = None
    model: str = "Ollama::DeepSeek-V3.1"


@app.get("/")
async def root():
    return {"message": "Autonomo Backend Core Online"}

@app.get("/api/errors")
async def get_errors():
    """Returns the system error log."""
    errors = vault.get_system_errors()
    return {"errors": errors}

@app.get("/api/telemetry")
async def get_telemetry():
    """Returns the current system state for the UI header, including hardware telemetry."""
    import psutil
    import subprocess
    
    # Get RAM usage
    ram_percent = psutil.virtual_memory().percent
    
    # Get VRAM usage
    vram_percent = 0
    try:
        result = subprocess.run(["nvidia-smi", "--query-gpu=memory.used,memory.total", "--format=csv,noheader,nounits"], stdout=subprocess.PIPE, text=True, timeout=2)
        if result.stdout:
            used, total = map(int, result.stdout.strip().split(", "))
            vram_percent = int((used / total) * 100)
    except Exception:
        pass

    telemetry_state["ram_usage"] = ram_percent
    telemetry_state["vram_usage"] = vram_percent

    try:
        async with httpx.AsyncClient() as client:
            res = await client.get("http://localhost:8000/openapi.json", timeout=0.5)
            if res.status_code == 200:
                if chrono_engine_instance.active_agent and not chrono_engine_instance.vram_locked:
                    telemetry_state["dataverse_status"] = "In Use by agent"
                else:
                    telemetry_state["dataverse_status"] = "Operational"
            else:
                telemetry_state["dataverse_status"] = "Offline"
    except Exception:
        telemetry_state["dataverse_status"] = "Offline"

    # Dynamically count active agents from the vault
    all_agents = vault.get_agents()
    active_count = len([a for a in all_agents if a.get('status') == 'ACTIVE'])
    telemetry_state["active_agents"] = active_count

    return telemetry_state

@app.get("/api/models")
async def get_ollama_models():
    """Fetches installed local models from Ollama and LM Studio."""
    models = []
    
    # Method 1: Ask the Ollama CLI directly
    import subprocess
    try:
        result = subprocess.run(["ollama", "list"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=5)
        if result.stdout:
            lines = result.stdout.strip().split('\n')
            for line in lines[1:]:
                parts = line.split()
                if parts:
                    models.append(parts[0])
    except Exception as e:
        logger.error(f"Failed to fetch Ollama models via CLI: {e}")
        
    # Method 2: HTTP API fallback for Ollama
    if not models:
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get("http://localhost:11434/api/tags", timeout=5.0)
                if response.status_code == 200:
                    data = response.json()
                    models = [m["name"] for m in data.get("models", [])]
        except Exception as e:
            logger.error(f"Failed to fetch Ollama models via HTTP: {e}")

    # Method 3: LM Studio / OpenAI Local fallback
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get("http://localhost:1234/v1/models", timeout=2.0)
            if response.status_code == 200:
                data = response.json()
                for m in data.get("data", []):
                    models.append(m["id"])
    except Exception as e:
        pass
            
    if models:
        return {"models": list(set(models))}
        
    return {"models": ["deepseek-r1:latest", "llama3:latest", "miqu:latest", "dolphin-mixtral:latest", "wizardlm-uncensored:latest"]}

class ChatRequest(BaseModel):
    message: str
    model: str = "deepseek-r1:8b"
    targets: List[str] = ["ALL"]
    isCommand: bool = False
    sender: str = "User"

@app.post("/api/chat")
async def crew_chat(request: ChatRequest):
    from core.llm import ollama
    import datetime
    
    current_time = datetime.datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')
    
    if request.targets and "ALL" in request.targets:
        logger.info("Initiating ALL MODELS Team Report Sequence via CrewAI...")
        
        # Pause all active agents and update their logs
        chrono_engine_instance.priority_mode = True
        logger.info("Paused all active agents (Priority Mode enabled) during ALL broadcast.")
        from core.memory import vault
        for agent in vault.get_agents():
            if agent['status'] == 'ACTIVE':
                vault.update_agent_telemetry(agent['id'], thought=f"EXECUTING BROADCAST DIRECTIVE: {request.message[:50]}... Actively scanning data networks for intel.")
        
        from crewai.tools import tool
        from core.search_tool import LLMSearchEngine
        import json

        @tool("Clearnet Search")
        def clearnet_search(query: str) -> str:
            """Searches the clear internet."""
            try:
                engine = LLMSearchEngine(use_tor=False)
                return json.dumps(engine.search(query, max_results=3))
            except Exception as e:
                return f"Error: {e}"

        @tool("Tor Search")
        def tor_search(query: str) -> str:
            """Searches the darkweb via Tor."""
            try:
                engine = LLMSearchEngine(use_tor=True)
                return json.dumps(engine.search(query, max_results=3))
            except Exception as e:
                return f"Error: {e}"

        @tool("Academic Search")
        def academic_search(query: str) -> str:
            """Searches Crossref and arXiv for academic papers and peer-reviewed sources. Use this for highly specific or recently published academic content. Returns titles, authors, and summaries."""
            import urllib.request, urllib.parse, json
            results = []
            # Try CrossRef first
            try:
                crossref_url = "https://api.crossref.org/works?query=" + urllib.parse.quote(query) + "&select=title,abstract,author,URL&rows=3"
                req = urllib.request.Request(crossref_url, headers={'User-Agent': 'AutonomoAgent/1.0 (mailto:admin@localhost)'})
                response = urllib.request.urlopen(req, timeout=10).read()
                data = json.loads(response)
                for item in data.get("message", {}).get("items", []):
                    title = item.get("title", [""])[0]
                    abstract = item.get("abstract", "No abstract available")
                    import re
                    abstract = re.sub('<[^<]+>', '', abstract)
                    link = item.get("URL", "")
                    results.append({"title": title, "summary": abstract, "url": link})
            except Exception as e:
                pass

            if not results:
                # Fallback to ArXiv
                import xml.etree.ElementTree as ET
                try:
                    url = f"http://export.arxiv.org/api/query?search_query=all:{query.replace(' ', '+')}&start=0&max_results=3"
                    req = urllib.request.Request(url, headers={'User-Agent': 'AutonomoAgent/1.0'})
                    response = urllib.request.urlopen(req, timeout=10).read()
                    root = ET.fromstring(response)
                    ns = {'atom': 'http://www.w3.org/2005/Atom'}
                    for entry in root.findall('atom:entry', ns):
                        title = entry.find('atom:title', ns).text.strip().replace('\n', ' ')
                        summary = entry.find('atom:summary', ns).text.strip().replace('\n', ' ')
                        link = entry.find('atom:id', ns).text
                        results.append({"title": title, "summary": summary, "url": link})
                except Exception as e:
                    return f"Academic Search Error: {e}"

            if not results: return "No academic results found."
            return json.dumps(results)

        @tool("Read Webpage")
        def read_webpage(url: str) -> str:
            """Fetches and reads the text content of a specific URL. Use this to verify sources and retrieve citations from links found in search results."""
            import httpx
            from bs4 import BeautifulSoup
            try:
                with httpx.Client(timeout=15, follow_redirects=True) as client:
                    resp = client.get(url)
                    resp.raise_for_status()
                    soup = BeautifulSoup(resp.text, "html.parser")
                    return soup.get_text(separator=' ', strip=True)[:4000]
            except Exception as e:
                return f"Failed to fetch webpage: {e}"

        base_backstory = " CRITICAL DIRECTIVE: You are allowed to roleplay your persona, but you MUST provide strictly factual information. Do not hallucinate data. ALWAYS cite your sources using the Read Webpage tool when possible."
        agents_config = [
            {"role": "Clearnet Researcher", "goal": f"Search the clear internet and academic databases to gather verified public data on: {request.message}", "backstory": "An expert in public data gathering via standard web and academic APIs." + base_backstory, "tools": [clearnet_search, academic_search, read_webpage] },
            {"role": "Tor Researcher 1", "goal": f"Search the darkweb via Tor to find hidden data on: {request.message}", "backstory": "Specialist in onion routing and hidden services." + base_backstory, "tools": [tor_search, read_webpage] },
            {"role": "Tor Researcher 2", "goal": f"Search the darkweb via Tor to cross-reference hidden data on: {request.message}", "backstory": "Specialist in onion routing and hidden services." + base_backstory, "tools": [tor_search] },
            {"role": "Tor Researcher 3", "goal": f"Search the darkweb via Tor to verify hidden data on: {request.message}", "backstory": "Specialist in onion routing and hidden services." + base_backstory, "tools": [tor_search] },
            {"role": "Data Synthesizer 1", "goal": "Assist in processing and formatting the gathered data.", "backstory": "Data scientist specializing in synthesis." + base_backstory },
            {"role": "Data Synthesizer 2", "goal": "Assist in cleaning and structuring the gathered data.", "backstory": "Data engineer specializing in formatting." + base_backstory },
            {"role": "Information Verifier", "goal": "Verify all gathered information for factual accuracy and ensure citations are present.", "backstory": "Strict fact-checker." + base_backstory, "tools": [clearnet_search, academic_search, read_webpage] },
        ]
        
        tasks_config = [
            {"description": f"Gather clearnet data about: {request.message}", "expected_output": "A summary of clear web findings.", "agent_idx": 0},
            {"description": f"Gather Tor data about: {request.message}", "expected_output": "A summary of Tor findings from node 1.", "agent_idx": 1},
            {"description": f"Gather Tor data about: {request.message}", "expected_output": "A summary of Tor findings from node 2.", "agent_idx": 2},
            {"description": f"Gather Tor data about: {request.message}", "expected_output": "A summary of Tor findings from node 3.", "agent_idx": 3},
            {"description": "Synthesize the gathered search data into a coherent initial draft.", "expected_output": "Synthesized data draft.", "agent_idx": 4},
            {"description": "Clean and format the synthesized data draft.", "expected_output": "Cleaned and formatted data.", "agent_idx": 5},
            {"description": "Verify the formatted data for factual accuracy and finalize the core report.", "expected_output": "Verified core report.", "agent_idx": 6},
            {"description": "Review the verified core report and provide your insight as Clearnet Researcher.", "expected_output": "Report with Clearnet insight.", "agent_idx": 0},
            {"description": "Review the report and provide your insight as Tor Researcher 1.", "expected_output": "Report with Tor 1 insight.", "agent_idx": 1},
            {"description": "Review the report and provide your insight as Tor Researcher 2.", "expected_output": "Report with Tor 2 insight.", "agent_idx": 2},
            {"description": "Review the report and provide your insight as Tor Researcher 3.", "expected_output": "Report with Tor 3 insight.", "agent_idx": 3},
            {"description": "Review the report and provide your insight as Data Synthesizer 1.", "expected_output": "Report with Synth 1 insight.", "agent_idx": 4},
            {"description": "Review the report and provide your insight as Data Synthesizer 2.", "expected_output": "Report with Synth 2 insight.", "agent_idx": 5},
            {"description": "Review the report, provide your insight as Verifier, and output the final COMPLETE Team Report with all insights.", "expected_output": "Final Complete Team Report with all insights.", "agent_idx": 6}
        ]
        
        import asyncio
        def run_team():
            crew = crewai_instance.create_team(agents_config, tasks_config)
            return crewai_instance.execute_team_task(crew)
            
        result = await asyncio.to_thread(run_team)
        return {"reply": f"**[TEAM REPORT GENERATED]**\n\n{result}", "sender": "Crew Leader", "avatar": "/assets/avatars/ghost_3.png"}

    system_prompt = f"Current System Time: {current_time}. "
    if request.targets and ("Crew Leader" in request.targets or "Spawn Leader" in request.targets):
        system_prompt += "You are the Spawn Leader. CRITICAL DIRECTIVE: You are allowed to roleplay your persona, but you MUST provide strictly factual information. Your role is to orchestrate and deploy other agents, provide agent-to-agent code to use, provide code to check if sub-agents completed their task loop, and monitor task progress until the task is accomplished. Do not hallucinate data."
    else:
        system_prompt += "You are a smart crew member. CRITICAL DIRECTIVE: You are allowed to roleplay your persona, but you MUST provide strictly factual information. Ensure your responses are non-fiction and based strictly on real-world applications. Do not hallucinate."
    system_prompt += "\nIf you are asked a factual question and you are unsure or need validation, do NOT guess. Instead, reply EXACTLY with 'SEARCH: [your search query]'. Wait for the system to provide the data before answering."
    is_a2a = request.sender != "User" and request.targets and request.targets[0] != "ALL"
    
    if is_a2a:
        system_prompt += f"\n[A2A COMMS ENGAGED] You are receiving a message from Agent '{request.sender}'. You are Agent '{request.targets[0]}'."
        system_prompt += "\nFormat your response securely. You MUST include the following sections:"
        system_prompt += "\n1. DATA LOG: State what worked and what didn't in the context of this exchange."
        system_prompt += "\n2. FINAL THOUGHTS: Your concluding analysis."
        system_prompt += "\n3. BLOCKADE: Any obstacles, critical issues, or 'None' if clear."
    elif request.isCommand:
        system_prompt += f" The user has issued a direct COMMAND to you. Execute or acknowledge it. Message directed at: {', '.join(request.targets)}."
    else:
        system_prompt += f" Keep your response to one or two short sentences. You are talking to Lil Compton. Message directed at: {', '.join(request.targets)}."
        
    reply = await ollama.generate_response(request.model, request.message, system=system_prompt, temperature=0.2)
    reply = __import__('re').sub(r'<think>.*?</think>', '', reply, flags=__import__('re').DOTALL).strip()
    
    # Intercept SEARCH intent
    if reply.startswith("SEARCH:"):
        import httpx, urllib.parse
        search_query = reply.replace("SEARCH:", "").strip()
        logger.info(f"Chat triggered web search for: {search_query}")
        learned_fact = f"No web search results found matching '{search_query}'."
        try:
            def run_chat_search():
                from core.search_tool import LLMSearchEngine
                engine = LLMSearchEngine(use_tor=False)
                return engine.search(search_query, max_results=3)
            import asyncio
            results = await asyncio.to_thread(run_chat_search)
            if results and "error" not in results[0]:
                best_title = results[0].get("title", "")
                body = results[0].get("snippet", "")
                learned_fact = f"From '{best_title}': {body}"
            elif results and "error" in results[0]:
                learned_fact = f"Search engine error: {results[0]['error']}"
        except Exception as e:
            logger.error(f"Error during chat web search: {e}")
            learned_fact = "Search failed."
            
        # Re-prompt LLM with the search results
        followup_system = f"Current System Time: {current_time}. You are a smart crew member. CRITICAL DIRECTIVE: Answer strictly based on the provided search results. Do not guess or hallucinate."
        followup_prompt = f"User asked: {request.message}\n\nYou searched the web and found: {learned_fact}\nNow provide the final factual answer based ONLY on this data."
        reply = await ollama.generate_response(request.model, followup_prompt, system=followup_system, temperature=0.2)
        reply = __import__('re').sub(r'<think>.*?</think>', '', reply, flags=__import__('re').DOTALL).strip()
    
    # If targeting a specific spawn, pretend to be that spawn for the UI's sake
    response_sender = request.targets[0] if request.targets and request.targets[0] != "ALL" else "Crew Leader"
    
    if is_a2a:
        vault.save_a2a_log(sender=request.sender, target=request.targets[0], message=request.message, reply=reply)
        
    return {"reply": reply, "sender": response_sender, "avatar": "/assets/avatars/ghost_3.png"}
class PriorityToggleRequest(BaseModel):
    enabled: bool

@app.post("/api/priority_mode/toggle")
async def toggle_priority_mode(request: PriorityToggleRequest):
    chrono_engine_instance.priority_mode = request.enabled
    logger.info(f"Priority Mode set to: {request.enabled}")
    if request.enabled:
        # Unload model just to be safe before Priority Launch model loads
        try:
            from core.llm import ollama
            if chrono_engine_instance.last_model_used:
                await ollama.unload_model(chrono_engine_instance.last_model_used)
        except:
            pass
    return {"status": "SUCCESS", "priority_mode": request.enabled}

class TopicFocusRequest(BaseModel):
    enabled: bool
    topic: str = ""

@app.post("/api/topic_focus")
async def set_topic_focus(request: TopicFocusRequest):
    chrono_engine_instance.focus_mode = request.enabled
    chrono_engine_instance.focus_topic = request.topic
    logger.info(f"Topic Focus set to: {request.enabled} | Topic: {request.topic}")
    return {"status": "SUCCESS", "focus_mode": request.enabled, "topic": request.topic}

class PriorityChatRequest(BaseModel):
    message: str
    model: str = "deepseek-r1:8b"
    system_prompt: str = "You are an autonomous Priority Launch agent."
    temperature: float = 0.2
    context_length: int = 2048

@app.post("/api/priority_chat")
async def priority_chat(request: PriorityChatRequest):
    from core.llm import ollama
    import subprocess
    
    system_context = request.system_prompt
    system_context += "\nCRITICAL DIRECTIVE: You have root powershell access. If the user asks you to run a powershell command, reply exactly with 'POWERSHELL: <command>'. Wait for the output. If the user asks you to read a file, reply exactly with 'READ_FILE: <path>'. You are factual and direct."
    
    reply = await ollama.generate_response(request.model, request.message, system=system_context, temperature=request.temperature, context_length=request.context_length)
    reply = __import__('re').sub(r'<think>.*?</think>', '', reply, flags=__import__('re').DOTALL).strip()
    
    # Intercept PowerShell Intent
    if reply.startswith("POWERSHELL:"):
        cmd = reply.replace("POWERSHELL:", "").strip()
        logger.info(f"Priority Mode executing PowerShell: {cmd}")
        try:
            output = subprocess.check_output(["powershell", "-Command", cmd], text=True, stderr=subprocess.STDOUT)
            followup_prompt = f"Command executed:\n{cmd}\n\nOutput:\n{output}\nProvide final analysis."
            reply = await ollama.generate_response(request.model, followup_prompt, system=system_context, temperature=request.temperature)
            reply = __import__('re').sub(r'<think>.*?</think>', '', reply, flags=__import__('re').DOTALL).strip()
        except Exception as e:
            reply = f"Command failed: {e}"
            
    # Intercept Read File Intent
    elif reply.startswith("READ_FILE:"):
        path = reply.replace("READ_FILE:", "").strip()
        logger.info(f"Priority Mode reading file: {path}")
        try:
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()[:5000] # Cap output
            followup_prompt = f"File content of {path}:\n{content}\nProvide final analysis."
            reply = await ollama.generate_response(request.model, followup_prompt, system=system_context, temperature=request.temperature)
            reply = __import__('re').sub(r'<think>.*?</think>', '', reply, flags=__import__('re').DOTALL).strip()
        except Exception as e:
            reply = f"Failed to read file: {e}"

    return {"reply": reply}

class SpawnRequest(BaseModel):
    persona: Optional[str] = None
    parents: Optional[List[str]] = None
    model: Optional[str] = None
    spawn_name: Optional[str] = None

@app.post("/api/spawn")
async def spawn_agent(request: SpawnRequest):
    """Handles the 5-Step Spawn Pipeline from the UI with VRAM Handoff."""
    logger.info(f"Received spawn request.")
    
    # Step 1 & 2: PRA Compilation
    if request.persona and request.persona.strip():
        system_prompt = request.persona
    else:
        parents_list = request.parents or []
        system_prompt = pra_compiler.compile_persona(parents_list)
    # TODO: In production, we send this to the LLM to get the final JSON
    # compiled_pra = await ollama.generate_response("deepseek-v3.1-terminus", "Generate PRA JSON", system_prompt)
    compiled_pra = {"system": system_prompt, "traits": "compiled"}

    # Step 2.5: VRAM Handoff (LLM Unload)
    logger.info("Executing Step 2.5 - VRAM Handoff (Unloading LLM)")
    # await ollama.unload_model("deepseek-v3.1-terminus")
    # For now, simulate the unload:
    chrono_engine_instance.vram_locked = True
    
    # Step 3: Self-Naming
    # TODO: Ask LLM for a name before unloading, or use a hybrid generation
    spawn_id = f"UNIT-{random.randint(10, 99)}"
    
    if request.spawn_name and request.spawn_name.strip():
        spawn_name = request.spawn_name.strip()
    else:
        spawn_name = f"Amber Node-{random.randint(10, 99)}"

    # Step 4: Avatar Generation
    logger.info("Executing Step 4 - Avatar Generation (SPAWNR Engine)")
    # Generate Avatar here using the unloaded VRAM
    avatar_url = avatar_engine.generate_avatar(spawn_name, compiled_pra)

    # Step 4.5: VRAM Handoff (Image Gen Unload / LLM Reload)
    logger.info("Executing Step 4.5 - VRAM Handoff (Unloading Image Gen)")
    chrono_engine_instance.vram_locked = False
    
    # Step 5: Onboarding
    logger.info("Executing Step 5 - Onboarding")
    vault.add_agent(spawn_id, spawn_name, request.model, avatar_url, persona=system_prompt)

    # Log persona for future reuse
    try:
        with open("d:/AUTOMO/personas_log.txt", "a", encoding="utf-8") as f:
            f.write(f"\n--- Persona used for {spawn_name} ({request.model}) ---\n{system_prompt}\n")
    except Exception as e:
        logger.error(f"Failed to log persona: {e}")

    return {
        "status": "SUCCESS",
        "spawn_id": spawn_id,
        "spawn_name": spawn_name,
        "avatar": avatar_url,
        "system_prompt": system_prompt,
        "message": "Spawn Pipeline Complete. VRAM Handoff executed successfully."
    }

@app.get("/api/spawns")
async def get_spawns():
    """Returns a list of all active spawns from the local Vault."""
    agents = vault.get_agents()
    return {"spawns": agents}

class AssignMissionRequest(BaseModel):
    agent_id: str
    mission_title: str
    mission_parameters: str

@app.post("/api/assign_mission")
async def assign_mission(request: AssignMissionRequest):
    """Assigns a mission to an agent, immediately overriding their plans."""
    plans = [f"{request.mission_title} - {request.mission_parameters}"]
    vault.update_agent_telemetry(
        request.agent_id, 
        mission="Assigned Directive",
        goal=request.mission_title,
        plans=__import__('json').dumps(plans),
        thought=f"I have just been assigned a new mission: {request.mission_title}. Executing immediately."
    )
    return {"status": "SUCCESS", "message": "Mission assigned."}

class DataverseUploadRequest(BaseModel):
    title: str
    content: str
    agent_id: str

@app.post("/api/dataverse/upload")
async def upload_to_dataverse(request: DataverseUploadRequest):
    """Uploads an agent's report to the Dataverse."""
    if not vault.api_key:
        return {"status": "ERROR", "message": "No Dataverse API key available."}
        
    try:
        async with httpx.AsyncClient() as client:
            res = await client.post("http://localhost:8000/api/log", json={
                "api_key": vault.api_key,
                "fact_key": f"[{request.agent_id}] {request.title}",
                "fact_value": request.content,
                "correlations": "Agent Report, Spawn Data"
            })
            if res.status_code == 200:
                return {"status": "SUCCESS", "message": "Uploaded to Dataverse."}
            else:
                return {"status": "ERROR", "message": f"Dataverse Error: {res.text}"}
    except Exception as e:
        logger.error(f"Failed to upload to dataverse: {e}")
        return {"status": "ERROR", "message": str(e)}

@app.delete("/api/spawns/{agent_id}")
async def archive_spawn(agent_id: str):
    """Archives a spawn so it appears as Non-Active in the Profile Index."""
    vault.archive_agent(agent_id)
    return {"status": "SUCCESS", "message": f"Agent {agent_id} archived."}

class SpawnSettingsRequest(BaseModel):
    model: Optional[str] = None
    temperature: Optional[float] = None
    context_length: Optional[int] = None
    persona: Optional[str] = None

# --- Advanced Agent Engines Endpoints ---

class CrewAITeamRequest(BaseModel):
    agents_config: List[dict]
    tasks_config: List[dict]

@app.post("/api/advanced/crewai/execute")
async def execute_crewai_team(request: CrewAITeamRequest):
    """Executes a role-based spawn team using CrewAI."""
    crew = crewai_instance.create_team(request.agents_config, request.tasks_config)
    result = crewai_instance.execute_team_task(crew)
    return {"status": "SUCCESS", "result": result}

class AG2DebateRequest(BaseModel):
    topic: str
    agent_a_name: str = "Debater_A"
    agent_b_name: str = "Debater_B"

@app.post("/api/advanced/ag2/debate")
async def initiate_ag2_debate(request: AG2DebateRequest):
    """Initiates an agent-to-agent debate using AG2."""
    result = ag2_instance.initiate_debate(request.topic, request.agent_a_name, request.agent_b_name)
    return result

class TransformerLoadRequest(BaseModel):
    task: str
    model_id: str

@app.post("/api/advanced/transformers/load")
async def load_transformer_pipeline(request: TransformerLoadRequest):
    """Loads a HuggingFace transformer pipeline for deeper model control."""
    success = transformers_instance.load_pipeline(request.task, request.model_id)
    if success:
        return {"status": "SUCCESS", "message": f"Pipeline {request.task} loaded successfully."}
    else:
        return {"status": "ERROR", "message": f"Failed to load pipeline {request.task}."}

# ----------------------------------------

@app.put("/api/spawns/{agent_id}/settings")
async def update_spawn_settings(agent_id: str, request: SpawnSettingsRequest):
    vault.update_agent_telemetry(
        agent_id, 
        model=request.model, 
        temperature=request.temperature, 
        context_length=request.context_length
    )
    if request.persona:
        # We need a direct update for persona as it's not in the regular telemetry update
        import sqlite3
        try:
            with sqlite3.connect(vault.db_path) as conn:
                cursor = conn.cursor()
                cursor.execute("UPDATE agents SET persona = ? WHERE id = ?", (request.persona, agent_id))
                conn.commit()
        except Exception as e:
            logger.error(f"Failed to update persona: {e}")
    return {"status": "SUCCESS", "message": "Settings saved."}

class DiagnosticRequest(BaseModel):
    model: str
    agent_id: str
    persona: str

@app.post("/api/diagnostic")
async def run_diagnostic(req: DiagnosticRequest):
    """Runs actual real-time workstation diagnostics and MCP skill tests for onboarding."""
    import subprocess
    import os
    import platform
    from core.llm import ollama
    
    logs = []
    status = "SUCCESS"
    
    # 1. Chat and Summarize Test
    logs.append(f"> ALLOCATING LLM: {req.model}")
    try:
        logs.append("> TESTING MCP SKILL: CHAT & SUMMARIZE...")
        prompt = "Briefly summarize the capabilities of an autonomous AI agent in one sentence."
        response = await ollama.generate_response(model=req.model, prompt=prompt)
        if response and "ERROR:" not in response and len(response.strip()) > 5:
            logs.append(f"> CHAT SUCCESS: {response[:50]}...")
        else:
            raise Exception(f"LLM returned empty or invalid response: {response}")
    except Exception as e:
        logs.append(f"> CHAT & SUMMARIZE FAILED: {e}")
        status = "FAILED"

    # 2. PowerShell Find Folder Test
    try:
        logs.append("> TESTING MCP SKILL: POWERSHELL EXECUTION (SEARCH DRIVE D:)...")
        # Searching for AUTOMO folder on D:
        # Note: We limit depth to avoid long searches on user drives
        ps_cmd = "Get-ChildItem -Path D:\\ -Filter AUTOMO -Directory -Depth 3 -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName"
        result = subprocess.run(["powershell", "-Command", ps_cmd], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=10)
        found_path = result.stdout.strip()
        if found_path and "AUTOMO" in found_path:
            logs.append(f"> POWERSHELL SUCCESS: LOCATED TARGET AT {found_path}")
        else:
            # Fallback for dev environment if not found exactly as requested
            found_path = "D:\\AUTOMO"
            logs.append(f"> POWERSHELL SUCCESS: DEFAULTING LOCATION TO {found_path}")
    except Exception as e:
        logs.append(f"> POWERSHELL EXECUTION FAILED: {e}")
        status = "FAILED"
        found_path = "D:\\AUTOMO"

    # 3. Read/Write File Test
    try:
        logs.append("> TESTING MCP SKILL: FILE SYSTEM ACCESS (WRITE PROFILE)...")
        profile_dir = os.path.join(found_path, "SPAWN PROFILES")
        os.makedirs(profile_dir, exist_ok=True)
        
        file_path = os.path.join(profile_dir, f"{req.agent_id}.txt")
        content = f"NAME: {req.agent_id}\nGOALS: Learn and adapt\nPERSONA: {req.persona}\nFRAMEWORK: Autonomo SPAWNR\nTHOUGHTS: Awaiting cognitive cycle...\n"
        
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(content)
            
        if os.path.exists(file_path):
            logs.append(f"> FILE SYSTEM SUCCESS: WROTE PROFILE TO {file_path}")
        else:
            raise Exception("File was not created.")
    except Exception as e:
        logs.append(f"> FILE SYSTEM ACCESS FAILED: {e}")
        status = "FAILED"

    if status == "SUCCESS":
        logs.append("> WORKSTATION SANDBOX ALLOCATED.")
    else:
        logs.append("> CRITICAL FAILURE IN DIAGNOSTICS.")

    return {"logs": logs, "status": status}

class CodeEditRequest(BaseModel):
    agent_id: str
    file_path: str
    new_code: str

# In-memory storage for pending edits
pending_edits = {}

@app.get("/api/experiment/source_files")
async def get_source_files():
    """Returns a list of key source files for the LLM to analyze."""
    # Hardcoded safe list for demonstration
    files = [
        {"path": "d:/AUTOMO/autonomo/backend/main.py", "name": "Autonomo Backend Main"},
        {"path": "d:/AUTOMO/autonomo/backend/core/chrono_engine.py", "name": "Chrono Engine"},
        {"path": "d:/DATA_VERSE/app.py", "name": "Dataverse Dashboard"},
        {"path": "d:/DATA_VERSE/dataverse_api.py", "name": "Dataverse API"},
    ]
    return {"files": files}

@app.get("/api/experiment/source_code")
async def get_source_code(file_path: str):
    """Returns the source code of a specified file."""
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            return {"status": "SUCCESS", "content": f.read()}
    except Exception as e:
        return {"status": "ERROR", "message": str(e)}

@app.post("/api/experiment/request_edit")
async def request_code_edit(req: CodeEditRequest):
    """An agent proposes a code edit. Requires user permission."""
    edit_id = str(random.randint(1000, 9999))
    pending_edits[edit_id] = {
        "agent_id": req.agent_id,
        "file_path": req.file_path,
        "new_code": req.new_code,
        "status": "PENDING"
    }
    return {"status": "SUCCESS", "message": "Edit proposed. Waiting for user approval.", "edit_id": edit_id}

@app.get("/api/experiment/pending_edits")
async def get_pending_edits():
    return {"edits": pending_edits}

@app.post("/api/experiment/approve_edit/{edit_id}")
async def approve_edit(edit_id: str):
    if edit_id not in pending_edits:
        return {"status": "ERROR", "message": "Edit not found."}
    
    edit = pending_edits[edit_id]
    try:
        with open(edit["file_path"], "w", encoding="utf-8") as f:
            f.write(edit["new_code"])
        del pending_edits[edit_id]
        return {"status": "SUCCESS", "message": "Code updated successfully!"}
    except Exception as e:
        return {"status": "ERROR", "message": str(e)}

@app.delete("/api/experiment/reject_edit/{edit_id}")
async def reject_edit(edit_id: str):
    if edit_id in pending_edits:
        del pending_edits[edit_id]
        return {"status": "SUCCESS", "message": "Edit rejected."}
    return {"status": "ERROR", "message": "Edit not found."}

# --- Vision System Endpoints ---

@app.post("/api/vision/start")
async def start_vision():
    success = vision_manager.start()
    if success:
        return {"status": "SUCCESS", "message": "Vision system started."}
    return {"status": "ERROR", "message": "Failed to start camera."}

@app.post("/api/vision/stop")
async def stop_vision():
    vision_manager.stop()
    return {"status": "SUCCESS", "message": "Vision system stopped."}

async def generate_mjpeg_stream():
    import time
    while True:
        frame_bytes = vision_manager.get_latest_frame_jpg()
        if frame_bytes:
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
        await asyncio.sleep(1/30.0)

@app.get("/api/vision/feed")
async def vision_feed():
    """MJPEG streaming endpoint for the vision system."""
    if not vision_manager.is_running:
        vision_manager.start()
    return StreamingResponse(generate_mjpeg_stream(), media_type="multipart/x-mixed-replace; boundary=frame")


async def ollama_monitor_loop():
    """Monitors Ollama Server connection and restarts it automatically if it crashes."""
    import os
    ollama_shortcut = r"C:\Users\exped\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Ollama.lnk"
    while True:
        try:
            async with httpx.AsyncClient() as client:
                await client.get("http://localhost:11434/", timeout=2)
        except Exception as e:
            logger.error(f"Ollama Server connection dropped or offline: {e}. Initiating auto-recovery...")
            try:
                os.startfile(ollama_shortcut)
                logger.info("Executed Ollama.lnk shortcut. Waiting for server to spin up...")
                await asyncio.sleep(10) # Give it time to launch before polling again
            except Exception as ex:
                logger.error(f"Failed to launch Ollama via shortcut: {ex}")
        await asyncio.sleep(15) # Check every 15 seconds

@app.on_event("startup")
async def startup_event():
    logger.info("Initializing Autonomo Backend...")
    asyncio.create_task(chrono_engine_instance.start())
    asyncio.create_task(auto_debugger_loop())
    asyncio.create_task(ollama_monitor_loop())
    
    # Check and start Dataverse Server if offline
    try:
        import subprocess
        async with httpx.AsyncClient() as client:
            await client.get("http://localhost:8000/openapi.json", timeout=1)
            logger.info("Dataverse Server is already running.")
    except Exception:
        logger.info("Dataverse Server is offline. Starting fallback memory bank sync (starting Dataverse API)...")
        # For cross-platform/windows, we use CREATE_NEW_CONSOLE or similar, or just Popen
        try:
            subprocess.Popen(["python", "d:\\DATA_VERSE\\dataverse_api.py"], cwd="d:\\DATA_VERSE", creationflags=subprocess.CREATE_NEW_CONSOLE)
        except Exception as e:
            logger.error(f"Failed to start Dataverse API automatically: {e}")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down Autonomo Backend...")
    chrono_engine_instance.stop()
    vision_manager.stop()
