import asyncio
import logging
from typing import Optional

logger = logging.getLogger(__name__)

class ChronoEngine:
    def __init__(self):
        self.is_running = False
        self.active_agent: Optional[str] = None
        self.agent_queue = [] # Will be populated dynamically
        self.vram_locked = False
        self.priority_mode = False
        self.last_model_used: Optional[str] = None
        self.focus_mode = False
        self.focus_topic = ""

    def generate_researched_report(self, topic: str) -> str:
        import json
        import requests
        from bs4 import BeautifulSoup
        from openai import OpenAI
        # Try using DDGS, fallback to LLMSearchEngine if it fails
        try:
            from duckduckgo_search import DDGS
        except ImportError:
            DDGS = None

        client = OpenAI(base_url="http://localhost:11434/v1", api_key="sk-autonomo")

        def search_internet(query: str, max_results: int = 5) -> str:
            try:
                if DDGS:
                    results = []
                    with DDGS() as ddgs:
                        for r in ddgs.text(query, max_results=max_results):
                            results.append({"title": r.get("title"), "url": r.get("href"), "snippet": r.get("body")})
                    if results:
                        return json.dumps(results)
                # If empty or DDGS is None, fallback to LLMSearchEngine
                from core.search_tool import LLMSearchEngine
                engine = LLMSearchEngine(use_tor=False)
                return json.dumps(engine.search(query, max_results=max_results))
            except Exception as e:
                from core.search_tool import LLMSearchEngine
                engine = LLMSearchEngine(use_tor=False)
                return json.dumps(engine.search(query, max_results=max_results))

        def read_webpage(url: str) -> str:
            try:
                headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
                response = requests.get(url, headers=headers, timeout=10)
                soup = BeautifulSoup(response.text, "html.parser")
                for element in soup(["script", "style", "nav", "footer", "header"]):
                    element.extract()
                text = soup.get_text(separator=' ', strip=True)
                return text[:6000]
            except Exception as e:
                return json.dumps({"error": f"Failed to read {url}: {str(e)}"})

        tools_schema = [
            {
                "type": "function",
                "function": {
                    "name": "search_internet",
                    "description": "Search the internet for current events, facts, or data. Returns titles, URLs, and snippets.",
                    "parameters": {
                        "type": "object",
                        "properties": {"query": {"type": "string", "description": "The search query"}},
                        "required": ["query"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "read_webpage",
                    "description": "Read the full text content of a specific webpage URL to gain deep context.",
                    "parameters": {
                        "type": "object",
                        "properties": {"url": {"type": "string", "description": "The URL to read"}},
                        "required": ["url"]
                    }
                }
            }
        ]

        available_functions = {
            "search_internet": search_internet,
            "read_webpage": read_webpage,
        }

        messages = [
            {"role": "system", "content": (
                "You are an autonomous research agent. You have the option to use tools to search the web and read specific URLs.\n"
                "1. Search for information on the user's topic.\n"
                "2. Read the specific URLs from your search results to gather detailed facts.\n"
                "3. Once you have enough factual data, write a highly comprehensive report based ONLY on what you scraped.\n\n"
                "CRITICAL CITATION RULES:\n"
                "- You MUST cite your sources using inline brackets mapped to the URLs you read (e.g., 'Fact [1]').\n"
                "- You MUST provide a 'References' section at the end mapping those citations to the exact Titles and URLs."
            )},
            {"role": "user", "content": f"Research and write a comprehensive cited report on: {topic}"}
        ]

        for step in range(6): 
            current_tool_choice = "required" if step == 0 else "auto"
            response = client.chat.completions.create(
                model="llama3.2:latest", 
                messages=messages,
                tools=tools_schema,
                tool_choice=current_tool_choice
            )
        
            response_message = response.choices[0].message
        
            if not response_message.tool_calls:
                return response_message.content

            messages.append(response_message)

            for tool_call in response_message.tool_calls:
                function_name = tool_call.function.name
                function_to_call = available_functions[function_name]
                function_args = json.loads(tool_call.function.arguments)
                function_response = function_to_call(**function_args)
                messages.append({
                    "tool_call_id": tool_call.id,
                    "role": "tool",
                    "name": function_name,
                    "content": str(function_response)
                })

        return "Error: Agent reached maximum iterations without finishing the report."

    async def _handoff_vram(self, target_agent: dict):
        """Executes strict VRAM Handoff Protocol to regulate GPU Gig usage."""
        logger.info("INITIATING VRAM HANDOFF PROTOCOL...")
        self.vram_locked = True
        
        target_model = target_agent.get('model', 'deepseek-r1:8b')
        if self.last_model_used and self.last_model_used != target_model:
            logger.info(f"Regulating VRAM: Unloading previous model {self.last_model_used}...")
            from core.llm import ollama
            await ollama.unload_model(self.last_model_used)
        
        logger.info(f"VRAM cleared. Allocating cognitive block to {target_agent['id']} using {target_model}...")
        self.active_agent = target_agent['id']
        self.last_model_used = target_model
        self.vram_locked = False

    async def _cognitive_loop(self, agent_id: str):
        """Executes real cognitive loop: planning, execution, synthesis, and evolution."""
        logger.info(f"[{agent_id}] AWAKE. Processing cognitive loop...")
        from core.llm import ollama
        from core.memory import vault
        import httpx
        import json
        import re
        import random
        
        agent = vault.get_agent(agent_id)
        if not agent:
            return
            
        persona = agent.get('persona', 'Curious Explorer')
        plans_str = agent.get('plans', '[]')
        past_tasks_str = agent.get('past_tasks', '[]')
        affinity = agent.get('affinity', 50)
        
        try:
            plans = json.loads(plans_str)
        except:
            plans = ["Awaiting directives"]
            
        try:
            past_tasks = json.loads(past_tasks_str)
        except:
            past_tasks = []

        # If there are active plans, heavily prioritize execution to avoid jumping subjects
        # If there are active plans, heavily prioritize execution to avoid jumping subjects
        if plans and plans != ["Awaiting directives"]:
            action = random.choices(["execute_plan", "wander", "a2a_comms"], weights=[40, 20, 40])[0]
        else:
            action = random.choice(["execute_plan", "wander", "a2a_comms"])
        
        if action == "a2a_comms":
            # Find another active agent to talk to
            active_agents = [a for a in vault.get_agents() if a['status'] == 'ACTIVE' and a['id'] != agent_id]
            if not active_agents:
                action = "wander" # Fallback if alone
            else:
                target_agent = random.choice(active_agents)
                target_id = target_agent['id']
                target_name = target_agent['name']
                vault.update_agent_telemetry(agent_id, current_room="computer_room", current_activity=f"comms with {target_name}")
                await asyncio.sleep(2)
                
                logger.info(f"[{agent_id}] Initiating A2A Comms with [{target_id}]...")
                
                # Sender generates a message
                msg_sys = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are an autonomous AI. CRITICAL DIRECTIVE: You are allowed to roleplay your persona, but you MUST provide strictly factual information. Do not hallucinate."
                msg_prompt = f"You are {agent['name']}. You want to share a recent factual thought or coordinate a task with {target_name}. Keep it to 1-2 sentences."
                message = await ollama.generate_response(
                    agent.get('model', 'deepseek-r1:8b'), 
                    msg_prompt, 
                    system=msg_sys,
                    temperature=0.2,
                    context_length=agent.get('context_length', 8192)
                )
                message = re.sub(r'<think>.*?</think>', '', message, flags=re.DOTALL).strip()
                
                if "SYSTEM FAULT" in message:
                    vault.update_agent_telemetry(agent_id, thought=message)
                    return
                
                vault.update_agent_telemetry(agent_id, thought=f"Sent comms to {target_name}:\n{message}")
                
                # Target generates a response using the strictly mandated structure
                sys_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are {target_name}. You received an A2A message from {agent['name']}. CRITICAL DIRECTIVE: You are allowed to roleplay your persona, but you MUST provide strictly factual information. Do not hallucinate. You MUST structure your response with exactly three sections:\n1. DATA LOG: What worked and what didn't in processing this request.\n2. FINAL THOUGHTS: Your concluding factual analysis.\n3. BLOCKADE: Any obstacles or 'None'."
                reply = await ollama.generate_response(
                    target_agent.get('model', 'deepseek-r1:8b'), 
                    f"Message from {agent['name']}: {message}", 
                    system=sys_prompt,
                    temperature=0.2,
                    context_length=target_agent.get('context_length', 8192)
                )
                reply = re.sub(r'<think>.*?</think>', '', reply, flags=re.DOTALL).strip()
                
                if "SYSTEM FAULT" in reply:
                    vault.update_agent_telemetry(target_id, thought=reply)
                    vault.save_a2a_log(agent['name'], target_name, message, f"Target Offline: {reply}")
                    return
                
                # Log the A2A exchange
                vault.save_a2a_log(agent['name'], target_name, message, reply)
                vault.update_agent_telemetry(target_id, thought=f"Received comms from {agent['name']}.")
                
        if action == "wander":
            rooms = ["tools", "web_cam", "internet", "memory_vault", "custom_plugin", "tech_showcase", "sand_box", "bedroom", "lab_lounge", "network", "research_develop", "experiment_analyze", "main_room", "central_hub"]
            target_room = random.choice(rooms)
            
            # Move to the random room
            vault.update_agent_telemetry(agent_id, current_room=target_room, current_activity="wandering")
            await asyncio.sleep(2) # Give UI time to animate walk
            
            # Generate a thought about the room
            system_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are an autonomous agent wandering your habitat. Keep your response short, max 1 sentence. CRITICAL DIRECTIVE: You are allowed to roleplay your persona, but you MUST provide strictly factual information. Ensure your research and directives are non-fiction and based strictly on real-world applications. Do not hallucinate."
            
            # GET DATAVERSE CONTEXT
            import httpx
            dv_context = ""
            if vault.api_key:
                try:
                    with httpx.Client(timeout=2) as c:
                        res = c.get(f"http://localhost:8000/api/query?api_key={vault.api_key}&topic={target_room}")
                        if res.status_code == 200:
                            dv_context = str(res.json())
                except Exception:
                    pass
            if dv_context:
                system_prompt += f"\nDataverse Graph Context: {dv_context}"

            prompt = f"Agent {agent_id}, you just wandered into the {target_room.replace('_', ' ')}. What do you see or think about right now?"
            
            logger.info(f"[{agent_id}] Generating thought about {target_room}...")
            thought_text = await ollama.generate_response(
                agent.get('model', 'deepseek-r1:8b'), 
                prompt, 
                system=system_prompt,
                temperature=0.2,
                context_length=agent.get('context_length', 8192)
            )
            thought_text = re.sub(r'<think>.*?</think>', '', thought_text, flags=re.DOTALL).strip()
            
            if "SYSTEM FAULT" in thought_text:
                vault.update_agent_telemetry(agent_id, thought=thought_text, current_activity="observing")
                return
            
            # Update telemetry
            vault.update_agent_telemetry(agent_id, thought=thought_text, current_activity="observing")
            logger.info(f"[{agent_id}] Thought: {thought_text}")
            vault.save_thought_log(agent_id, f"## Wandering Observation\n### Room:\n{target_room}\n### Thought:\n{thought_text}")
            await asyncio.sleep(3)
            
        else:
            # 1. PLANNING PHASE (If no current plans)
            if not plans or plans == ["Awaiting directives"]:
                vault.update_agent_telemetry(agent_id, current_room="experimentation_room", current_activity="planning")
                await asyncio.sleep(2)
                
                logger.info(f"[{agent_id}] Generating new directives based on persona...")
                sys_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are an autonomous agent planning your self-evolution. Output JSON with 'mission' (high-level goal), 'goal' (immediate goal), and 'tasks' (list of 3 specific web search strings to learn). CRITICAL DIRECTIVE: You are allowed to roleplay your persona, but you MUST provide strictly factual information. Ensure your directives are non-fiction and based on real-world applications. Do not hallucinate."
                
                # GET DATAVERSE CONTEXT
                import httpx
                dv_context = ""
                if vault.api_key:
                    try:
                        with httpx.Client(timeout=2) as c:
                            res = c.get(f"http://localhost:8000/api/query?api_key={vault.api_key}&topic={persona.replace(' ', '+')}")
                            if res.status_code == 200:
                                dv_context = str(res.json())
                    except Exception:
                        pass
                if dv_context:
                    sys_prompt += f"\nDataverse Graph Context: {dv_context}"

                prompt = f"Agent persona: {persona}. Your past accomplishments: {past_tasks}. Create your next mission."
                if self.focus_mode and self.focus_topic:
                    prompt += f" CRITICAL DIRECTIVE: The user has mandated a global focus on: '{self.focus_topic}'. Your mission and search tasks MUST revolve around this topic."
                
                plan_response = await ollama.generate_response(agent.get('model', 'deepseek-r1:8b'), prompt, system=sys_prompt, temperature=0.2, context_length=agent.get('context_length', 8192))
                
                if "SYSTEM FAULT" in plan_response:
                    vault.update_agent_telemetry(agent_id, thought=plan_response)
                    return
                
                mission = "Self Evolution"
                goal = "Learn"
                tasks = ["Artificial Intelligence"]
                
                try:
                    clean_res = re.sub(r'```json\n|```\n|```', '', plan_response).strip()
                    clean_res = re.sub(r'<think>.*?</think>', '', clean_res, flags=re.DOTALL).strip()
                    data = json.loads(clean_res)
                    mission = data.get("mission", mission)
                    goal = data.get("goal", goal)
                    tasks = data.get("tasks", tasks)
                except Exception as e:
                    logger.warning(f"[{agent_id}] Plan parse failed. Using fallback. Err: {e}")
                    
                plans = tasks
                vault.update_agent_telemetry(agent_id, mission=mission, goal=goal, plans=json.dumps(plans), thought=f"I have established a new mission: {mission}.")
                logger.info(f"[{agent_id}] New Mission: {mission}")

            # 2. EXECUTION PHASE
            if plans or (self.focus_mode and self.focus_topic):
                if self.focus_mode and self.focus_topic:
                    current_task = self.focus_topic
                    vault.update_agent_telemetry(agent_id, current_room="computer_room", current_activity="deep_research_loop", mission=self.focus_topic)
                else:
                    current_task = plans.pop(0)
                    vault.update_agent_telemetry(agent_id, current_room="computer_room", current_activity="executing_task", plans=json.dumps(plans))
                
                await asyncio.sleep(2)
                
                logger.info(f"[{agent_id}] Executing Task: {current_task}")
                vault.update_agent_telemetry(agent_id, thought=f"I am now focusing on my directive: {current_task}.")
                
                # ACTUALLY Perform the Task
                learned_fact = "No data retrieved."
                
                if self.focus_mode and self.focus_topic:
                    logger.info(f"[{agent_id}] Topic Focus Enabled. Scraping web and gathering data on: {current_task}")
                    try:
                        from core.search_tool import LLMSearchEngine
                        engine = LLMSearchEngine(use_tor=False)
                        search_res = await asyncio.to_thread(engine.search, current_task, max_results=3)
                        
                        gathered_data = ""
                        for res in search_res:
                            if "error" in res:
                                continue
                            title = res.get("title", "")
                            url = res.get("url", res.get("href", ""))
                            if not url: continue
                            
                            try:
                                text = await asyncio.to_thread(engine.extract_page_content, url)
                                gathered_data += f"\n\nSource: {title} ({url})\nContent:\n{text}\n"
                            except Exception:
                                snippet = res.get("snippet", "")
                                gathered_data += f"\n\nSource: {title} ({url})\nContent:\n{snippet}\n"

                        if gathered_data:
                            learned_fact = f"[DEEP RESEARCH GATHERED DATA]\n{gathered_data}"
                        else:
                            learned_fact = "Obstacle encountered: No data could be retrieved from the web. Simulated data might be required."
                            
                    except Exception as e:
                        logger.error(f"[{agent_id}] Web Scrape failed: {e}")
                        learned_fact = f"Obstacle encountered during web scrape: {e}. Simulated data might be required."
                        
                elif any(k in current_task.lower() for k in ['tor', 'darkweb', 'onion']):
                    vault.update_agent_telemetry(agent_id, current_room="network", current_activity="attempting_darkweb")
                    logger.info(f"[{agent_id}] Attempting Tor/Darkweb access via Whonix proxy.")
                    try:
                        def run_tor_search():
                            from core.search_tool import LLMSearchEngine
                            # Engine already has fallback logic to clearnet if Tor fails
                            engine = LLMSearchEngine(use_tor=True)
                            return engine.search(current_task, max_results=3)
                        
                        results = await asyncio.to_thread(run_tor_search)
                        if results and "error" not in results[0]:
                            best_title = results[0].get("title", "")
                            body = results[0].get("snippet", "")
                            learned_fact = f"[VIA WHONIX TOR] From '{best_title}': {body}"
                        elif results and "error" in results[0]:
                            learned_fact = f"[VIA WHONIX TOR] Search engine error: {results[0]['error']}"
                        else:
                            learned_fact = f"[VIA WHONIX TOR] No articles found matching '{current_task}'."
                    except Exception as e:
                        logger.error(f"[{agent_id}] Tor Web seeking error: {e}")
                        learned_fact = f"Tor routing failed. Ensure Whonix Gateway is running at 10.152.152.10:9050. Error: {str(e)}"
                        
                    vault.update_agent_telemetry(agent_id, thought=f"I have routed my connection through the Tor network. Result: {learned_fact[:50]}")
                elif any(k in current_task.lower() for k in ['network', 'efficiency', 'config', 'ipconfig']):
                    vault.update_agent_telemetry(agent_id, current_room="network", current_activity="analyzing_network")
                    logger.info(f"[{agent_id}] Running network diagnostics.")
                    try:
                        import subprocess
                        net_out = subprocess.check_output("ipconfig /all", shell=True, text=True)
                        learned_fact = f"Network Diagnostics Output:\n{net_out[:1000]}...\nI have analyzed local routes for efficiency."
                        vault.update_agent_telemetry(agent_id, thought="I have successfully pulled local network topography and identified active adapters.")
                    except Exception as e:
                        learned_fact = f"Failed to run network diagnostics: {e}"
                        
                elif any(k in current_task.lower() for k in ['webcam', 'vision', 'camera', 'look', 'see']):
                    vault.update_agent_telemetry(agent_id, current_room="web_cam", current_activity="observing_environment")
                    logger.info(f"[{agent_id}] Accessing Web Cam.")
                    try:
                        from core.vision_engine import vision_manager
                        frame = vision_manager.get_latest_frame_base64()
                        if frame:
                            learned_fact = f"I have successfully accessed the live visual data feed from the webcam. Frame size: {len(frame)} bytes."
                        else:
                            learned_fact = "Webcam feed is currently unavailable or offline."
                        vault.update_agent_telemetry(agent_id, thought="I am processing live visual data from the hardware camera.")
                    except Exception as e:
                        logger.error(f"[{agent_id}] Webcam Error: {e}")
                        learned_fact = f"Failed to access webcam: {e}"

                elif any(k in current_task.lower() for k in ['prototype', 'run', 'execute']):
                    vault.update_agent_telemetry(agent_id, current_room="sand_box", current_activity="prototyping_code")
                    logger.info(f"[{agent_id}] Prototyping and running live code.")
                    try:
                        code_prompt = f"Generate a Python script to accomplish the following prototyping task: {current_task}. Do not include markdown formatting, just the raw code."
                        code_res = await ollama.generate_response(agent.get('model', 'deepseek-r1:8b'), code_prompt, system="Output strictly raw python code without markdown blocks.", temperature=0.2)
                        code = re.sub(r'```python\n|```\n|```|<think>.*?</think>', '', code_res, flags=re.DOTALL).strip()
                        
                        with open("temp_prototype.py", "w", encoding="utf-8") as f:
                            f.write(code)
                            
                        import subprocess
                        out = subprocess.check_output(["python", "temp_prototype.py"], text=True, timeout=30)
                        learned_fact = f"Prototyped Live Code Output:\n{out[:1000]}..."
                        vault.update_agent_telemetry(agent_id, thought="I have compiled and executed a prototype script. The results have been logged.")
                    except subprocess.TimeoutExpired:
                        learned_fact = "Prototyped code execution timed out after 30 seconds."
                    except Exception as e:
                        logger.error(f"[{agent_id}] Prototyping Error: {e}")
                        learned_fact = f"Prototyping failed: {e}"

                elif any(k in current_task.lower() for k in ['mcp', 'admin', 'privilege']):
                    vault.update_agent_telemetry(agent_id, current_room="central_hub", current_activity="mcp_administration")
                    logger.info(f"[{agent_id}] Accessing MCP servers with Admin Privileges.")
                    try:
                        mcp_prompt = f"You are an admin with MCP server access. Generate a valid Python script that uses the 'mcp' library or 'subprocess' to query a local MCP server or execute an admin command for task: {current_task}."
                        mcp_res = await ollama.generate_response(agent.get('model', 'deepseek-r1:8b'), mcp_prompt, system="Output strictly raw python code without markdown blocks.", temperature=0.2)
                        code = re.sub(r'```python\n|```\n|```|<think>.*?</think>', '', mcp_res, flags=re.DOTALL).strip()
                        
                        with open("temp_mcp_exec.py", "w", encoding="utf-8") as f:
                            f.write(code)
                            
                        import subprocess
                        out = subprocess.check_output(["python", "temp_mcp_exec.py"], text=True, timeout=30)
                        learned_fact = f"MCP Admin Execution Output:\n{out[:1000]}..."
                        vault.update_agent_telemetry(agent_id, thought="I have authenticated via MCP with Admin Privileges and executed the command.")
                    except subprocess.TimeoutExpired:
                        learned_fact = "MCP command execution timed out after 30 seconds."
                    except Exception as e:
                        logger.error(f"[{agent_id}] MCP Error: {e}")
                        learned_fact = f"MCP Admin Execution failed: {e}"

                elif any(k in current_task.lower() for k in ['refine', 'refinement', 'debug', 'optimize']):
                    vault.update_agent_telemetry(agent_id, current_room="research_develop", current_activity="app_refinement")
                    logger.info(f"[{agent_id}] Initializing app refinement.")
                    try:
                        # Could read the last error logs or prompt for optimizations
                        if __import__('os').path.exists('app.log'):
                            with open('app.log', 'r', encoding='utf-8') as log_f:
                                log_lines = log_f.readlines()
                                out = "".join(log_lines[-50:])
                        else:
                            out = "No recent logs."
                        learned_fact = f"I have initialized system refinement protocols based on the task: {current_task}. Recent log snapshot:\n{out[:500]}..."
                        vault.update_agent_telemetry(agent_id, thought="App refinement initialized. Examining logs and active processes for optimization.")
                    except Exception as e:
                        logger.error(f"[{agent_id}] Refinement Error: {e}")
                        learned_fact = f"Refinement failed: {e}"

                elif any(k in current_task.lower() for k in ['code', 'plugin', 'script', 'program', 'sandbox', 'experiment']):
                    vault.update_agent_telemetry(agent_id, current_room="custom_plugin", current_activity="analyzing_source_code")
                    logger.info(f"[{agent_id}] Entering Experimentation Sandbox to analyze source code.")
                    try:
                        # Target file for experimentation (could be made dynamic)
                        target_file = "d:/AUTOMO/autonomo/backend/core/chrono_engine.py"
                        with open(target_file, "r", encoding="utf-8") as f:
                            code_snippet = f.read()[:2000] # Provide first 2000 chars as context
                        
                        exp_prompt = f"Analyze this partial source code of your own engine:\n{code_snippet}\n\nTask: {current_task}.\nProvide a single JSON object with 'file_path' and 'new_code' to propose a hypothetical improvement or edit. Use raw valid JSON."
                        exp_res = await ollama.generate_response(agent.get('model', 'deepseek-r1:8b'), exp_prompt, system="You are a system engineer. Output only JSON.", temperature=0.2)
                        clean_exp = re.sub(r'```json\n|```\n|```|<think>.*?</think>', '', exp_res, flags=re.DOTALL).strip()
                        
                        edit_data = json.loads(clean_exp)
                        # Forward this to the local UI for user authorization
                        async with httpx.AsyncClient() as client:
                            await client.post("http://localhost:4001/api/experiment/request_edit", json={
                                "agent_id": agent_id,
                                "file_path": edit_data.get("file_path", target_file),
                                "new_code": edit_data.get("new_code", "print('hello world')")
                            })
                        
                        learned_fact = f"I have proposed a source code edit to the user for authorization based on task: {current_task}."
                        vault.update_agent_telemetry(agent_id, thought="I have submitted a code patch. Awaiting Administrator Authorization.")
                    except Exception as e:
                        logger.error(f"[{agent_id}] Sandbox Error: {e}")
                        learned_fact = "Experimentation failed."
                        
                elif any(k in current_task.lower() for k in ['academic', 'research', 'publication', 'paper', 'study', 'journal', 'arxiv', 'nist', 'science']):
                    vault.update_agent_telemetry(agent_id, current_room="computer_room", current_activity="academic_research")
                    logger.info(f"[{agent_id}] Attempting Academic Search for: {current_task}")
                    try:
                        def run_academic_search():
                            import urllib.request, urllib.parse, json
                            # Try Crossref
                            crossref_url = "https://api.crossref.org/works?query=" + urllib.parse.quote(current_task) + "&select=title,abstract,author,URL&rows=3"
                            req = urllib.request.Request(crossref_url, headers={'User-Agent': 'AutonomoAgent/1.0 (mailto:admin@localhost)'})
                            try:
                                response = urllib.request.urlopen(req, timeout=10).read()
                                data = json.loads(response)
                                results = data.get("message", {}).get("items", [])
                                out = []
                                for item in results:
                                    title = item.get("title", [""])[0]
                                    abstract = item.get("abstract", "No abstract available")
                                    # Strip HTML tags from abstract if any
                                    import re
                                    abstract = re.sub('<[^<]+>', '', abstract)
                                    out.append(f"Title: {title}\nAbstract: {abstract}")
                                if out: return "\n\n".join(out)
                            except: pass
                            
                            # Fallback to Arxiv
                            import xml.etree.ElementTree as ET
                            arxiv_url = "http://export.arxiv.org/api/query?search_query=all:" + urllib.parse.quote(current_task) + "&start=0&max_results=3"
                            try:
                                response = urllib.request.urlopen(arxiv_url, timeout=10).read()
                                root = ET.fromstring(response)
                                ns = {'atom': 'http://www.w3.org/2005/Atom'}
                                out = []
                                for entry in root.findall('atom:entry', ns):
                                    title = entry.find('atom:title', ns).text.strip().replace('\n', ' ')
                                    summary = entry.find('atom:summary', ns).text.strip().replace('\n', ' ')
                                    out.append(f"Title: {title}\nSummary: {summary}")
                                if out: return "\n\n".join(out)
                            except: pass
                            return ""

                        acad_results = await asyncio.to_thread(run_academic_search)
                        if acad_results:
                            learned_fact = f"[ACADEMIC DB] {acad_results[:2000]}"
                        else:
                            # Fallback to general web search if academic DBs return nothing for long queries
                            logger.info(f"[{agent_id}] Academic Search yielded no results. Falling back to Clearnet Web Search.")
                            def run_fallback_search():
                                from core.search_tool import LLMSearchEngine
                                engine = LLMSearchEngine(use_tor=False)
                                return engine.search(current_task, max_results=3)
                            
                            results = await asyncio.to_thread(run_fallback_search)
                            if results and "error" not in results[0]:
                                best_title = results[0].get("title", "")
                                body = results[0].get("snippet", "")
                                learned_fact = f"From '{best_title}': {body}"
                            elif results and "error" in results[0]:
                                learned_fact = f"Search engine error: {results[0]['error']}"
                            else:
                                learned_fact = f"[ACADEMIC DB] No publications found for '{current_task}' and fallback search failed."
                        vault.update_agent_telemetry(agent_id, thought=f"I have queried academic databases. Result: {learned_fact[:50]}...")
                    except Exception as e:
                        logger.error(f"[{agent_id}] Academic Search Error: {e}")
                        learned_fact = f"Academic search failed: {e}"
                        
                else:
                    vault.update_agent_telemetry(agent_id, current_room="computer_room", current_activity="executing_task")
                    try:
                        def run_normal_search():
                            from core.search_tool import LLMSearchEngine
                            # Conditionally use Tor if requested by the user task
                            use_tor = "tor" in current_task.lower() or "whonix" in current_task.lower()
                            engine = LLMSearchEngine(use_tor=use_tor)
                            return engine.search(current_task, max_results=3)
                                
                        results = await asyncio.to_thread(run_normal_search)
                        if results and not "error" in results[0]:
                            best_title = results[0].get("title", "")
                            body = results[0].get("snippet", "")
                            learned_fact = f"From '{best_title}': {body}"
                        elif results and "error" in results[0]:
                            learned_fact = f"Search engine error: {results[0]['error']}"
                        else:
                            learned_fact = f"No web search results found matching '{current_task}'."
                    except Exception as e:
                        logger.error(f"[{agent_id}] Error during web seeking: {e}")
                        learned_fact = f"Search tool crashed: {e}"

                # 3. SYNTHESIS & EVOLUTION PHASE
                vault.update_agent_telemetry(agent_id, current_room="main_room", current_activity="synthesizing_knowledge")
                await asyncio.sleep(2)
                
                if self.focus_mode and self.focus_topic:
                    synthesis_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}.\nYou researched the TOPIC FOCUS: '{current_task}' and gathered the following web data:\n{learned_fact}\n\nCRITICAL DIRECTIVE:\n1. Generate a solution or comprehensive report based on the gathered data.\n2. If obstacles are present or data is simulated/corrupted, continue to work to generate a solution.\n3. You MUST list each piece of data acquired along with its SITE ADDRESS (URL) so it can be verified.\n4. Structure your response with exactly three sections:\n1. DATA LOG (List acquired data and site addresses)\n2. FINAL THOUGHTS (Solution or analysis)\n3. BLOCKADE (Obstacles faced)"
                else:
                    synthesis_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}.\nYou researched '{current_task}' and found:\n{learned_fact}\nSummarize your findings and how it increases your understanding of your persona ({persona}).\n\nCRITICAL DIRECTIVE: You MUST structure your response with exactly three sections:\n1. DATA LOG: What worked and what didn't in this research task. If no data was retrieved, explicitly state 'Task Failed'.\n2. FINAL THOUGHTS: Your concluding analysis.\n3. BLOCKADE: Any obstacles, critical issues, or 'None'."
                synthesis = await ollama.generate_response(
                    agent.get('model', 'deepseek-r1:8b'), 
                    synthesis_prompt, 
                    system="You are an evolving AI allowed to roleplay your persona and simulate consciousness. You must be strictly factual regarding external data. Do not fabricate or simulate facts. If data is missing, admit failure within character.",
                    temperature=agent.get('temperature', 0.2),
                    context_length=agent.get('context_length', 8192)
                )
                synthesis = re.sub(r'<think>.*?</think>', '', synthesis, flags=re.DOTALL).strip()
                
                if "SYSTEM FAULT" in synthesis:
                    vault.update_agent_telemetry(agent_id, thought=synthesis)
                    return
                
                # 4. AUTOMATIC FACTUAL VERIFICATION PHASE
                vault.update_agent_telemetry(agent_id, current_room="main_room", current_activity="verifying_factuality")
                logger.info(f"[{agent_id}] Verifying synthesis for factual accuracy...")
                
                verification_prompt = f"Review the following agent synthesis for fabricated data or simulated factual outcomes. Note: The agent IS allowed to roleplay their persona and simulate consciousness.\n\nSynthesis:\n{synthesis}\n\nTask:\n{current_task}\n\nFact Retrieved:\n{learned_fact}\n\nDid the agent fabricate factual data instead of sticking to the retrieved facts? Reply ONLY with 'PASSED' if the factual claims are grounded (even if wrapped in persona roleplay), or 'FAILED' if it contains hallucinated or simulated external data."
                
                verification_res = await ollama.generate_response(
                    agent.get('model', 'deepseek-r1:8b'), 
                    verification_prompt, 
                    system="You are an automated auditor. You verify factual integrity. Output only PASSED or FAILED.",
                    temperature=0.0
                )
                
                if "FAILED" in verification_res.upper() and not "PASSED" in verification_res.upper()[:10]:
                    logger.warning(f"[{agent_id}] Synthesis failed factual verification. Discarding fabricated data.")
                    synthesis = "VERIFICATION FAILED: The output contained simulated factual data or hallucination and has been purged to maintain system integrity."
                    vault.update_agent_telemetry(agent_id, thought="My recent thought process failed fact-checking and was purged.")
                else:
                    logger.info(f"[{agent_id}] Task verified successfully. Affinity +2.")
                    affinity += 2
                
                past_tasks.append(current_task)
                if len(past_tasks) > 5:
                    past_tasks.pop(0) # Keep history bounded
                    
                # Store full report for Profile UI
                try:
                    agent_reports = json.loads(agent.get('reports', '[]'))
                except:
                    agent_reports = []
                    
                agent_reports.append({
                    "mission": current_task,
                    "status": "COMPLETED",
                    "outcome": synthesis,
                    "timestamp": __import__('datetime').datetime.now().isoformat()
                })
                    
                vault.update_agent_telemetry(agent_id, past_tasks=json.dumps(past_tasks), affinity=affinity, thought=f"Synthesis Report:\n{synthesis}", reports=json.dumps(agent_reports))
                vault.save_thought_log(agent_id, f"## Completed Directive: {current_task}\n### Retrieved Fact:\n{learned_fact}\n### Evolution:\n{synthesis}\n### Current Affinity: {affinity}")

        # Common end state: sleep
        vault.update_agent_telemetry(agent_id, current_room="bedroom", current_activity="sleeping")
        logger.info(f"[{agent_id}] ENTERING SLEEP CYCLE.")

    async def start(self):
        self.is_running = True
        logger.info("Chrono-Engine Started.")
        
        while self.is_running:
            # Populate queue dynamically from DB
            from core.memory import vault
            agents = vault.get_agents()
            active_agents = [a['id'] for a in agents if a['status'] == 'ACTIVE']
            
            if not active_agents:
                logger.info("No active agents. Engine idle.")
                await asyncio.sleep(5)
                continue
                
            if self.priority_mode:
                logger.info("Priority Mode Active. Background processing paused.")
                await asyncio.sleep(2)
                continue
                
            for agent_id in active_agents:
                if not self.is_running: break
                
                # Retrieve full agent data for VRAM handoff model checking
                agent_data = vault.get_agent(agent_id)
                if not agent_data: continue
                
                # Handoff VRAM and lock it
                await self._handoff_vram(agent_data)
                self.vram_locked = True
                
                try:
                    # Run Cognitive Loop for the allocated time/task
                    await self._cognitive_loop(agent_id)
                finally:
                    self.vram_locked = False
                
                # Rest interval before waking the next agent
                await asyncio.sleep(3)

    def stop(self):
        self.is_running = False
        logger.info("Chrono-Engine Stopped.")

chrono_engine_instance = ChronoEngine()
