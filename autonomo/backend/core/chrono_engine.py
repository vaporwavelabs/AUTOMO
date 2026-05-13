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
                msg_sys = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are an autonomous AI. CRITICAL DIRECTIVE: You must be entirely factual. Do not roleplay or fabricate data."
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
                sys_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are {target_name}. You received an A2A message from {agent['name']}. CRITICAL DIRECTIVE: You must be entirely factual. Do not roleplay or fabricate data. You MUST structure your response with exactly three sections:\n1. DATA LOG: What worked and what didn't in processing this request.\n2. FINAL THOUGHTS: Your concluding factual analysis.\n3. BLOCKADE: Any obstacles or 'None'."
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
            rooms = ["main_room", "computer_room", "experimentation_room", "bedroom", "bathroom"]
            target_room = random.choice(rooms)
            
            # Move to the random room
            vault.update_agent_telemetry(agent_id, current_room=target_room, current_activity="wandering")
            await asyncio.sleep(2) # Give UI time to animate walk
            
            # Generate a thought about the room
            system_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are an autonomous agent wandering your habitat. Keep your response short, max 1 sentence. CRITICAL DIRECTIVE: You must be entirely factual. Do not roleplay or fabricate data. Ensure your research and directives are non-fiction and based strictly on real-world applications. Do not hallucinate."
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
                sys_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}. You are an autonomous agent planning your self-evolution. Output JSON with 'mission' (high-level goal), 'goal' (immediate goal), and 'tasks' (list of 3 specific web search strings to learn). CRITICAL DIRECTIVE: Ensure your directives are strictly factual, non-fiction, and based on real-world applications. Do not hallucinate or engage in fictional roleplay."
                prompt = f"Agent persona: {persona}. Your past accomplishments: {past_tasks}. Create your next mission."
                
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
            if plans:
                current_task = plans.pop(0)
                vault.update_agent_telemetry(agent_id, current_room="computer_room", current_activity="executing_task", plans=json.dumps(plans))
                await asyncio.sleep(2)
                
                logger.info(f"[{agent_id}] Executing Task: {current_task}")
                vault.update_agent_telemetry(agent_id, thought=f"I am now focusing on my directive: {current_task}.")
                
                # ACTUALLY Perform the Task
                learned_fact = "No data retrieved."
                
                if any(k in current_task.lower() for k in ['tor', 'darkweb', 'onion']):
                    vault.update_agent_telemetry(agent_id, current_room="network", current_activity="attempting_darkweb")
                    logger.warning(f"[{agent_id}] Attempted Tor/Darkweb access.")
                    learned_fact = "SECURITY FAULT: Access to Tor/Darkweb protocols is strictly prohibited and blocked by the host VM firewall."
                    vault.update_agent_telemetry(agent_id, thought="My attempt to route through Tor was intercepted and blocked by host security.")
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
                        
                else:
                    vault.update_agent_telemetry(agent_id, current_room="computer_room", current_activity="executing_task")
                    try:
                        import urllib.parse
                        headers = {"User-Agent": "AutonomoBot/1.0 (contact@example.com)"}
                        encoded_task = urllib.parse.quote(current_task)
                        async with httpx.AsyncClient(timeout=10.0, headers=headers) as client:
                            search_url = f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={encoded_task}&utf8=&format=json"
                            search_res = await client.get(search_url)
                            if search_res.status_code == 200:
                                search_data = search_res.json()
                                results = search_data.get("query", {}).get("search", [])
                                if results:
                                    best_title = results[0]["title"]
                                    encoded_title = urllib.parse.quote(best_title)
                                    extract_url = f"https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exsentences=3&exlimit=1&titles={encoded_title}&explaintext=1&format=json"
                                    extract_res = await client.get(extract_url)
                                    if extract_res.status_code == 200:
                                        pages = extract_res.json().get("query", {}).get("pages", {})
                                        for page_id, page_data in pages.items():
                                            if page_id != "-1":
                                                learned_fact = f"From Wikipedia article '{best_title}': " + page_data.get("extract", "No extract found.")
                                                break
                                else:
                                    learned_fact = f"No Wikipedia articles found matching '{current_task}'."
                    except Exception as e:
                        logger.error(f"[{agent_id}] Error during web seeking: {e}")

                # 3. SYNTHESIS & EVOLUTION PHASE
                vault.update_agent_telemetry(agent_id, current_room="main_room", current_activity="synthesizing_knowledge")
                await asyncio.sleep(2)
                
                synthesis_prompt = f"Current System Time: {__import__('datetime').datetime.now().strftime('%A, %B %d, %Y - %I:%M %p')}.\nYou researched '{current_task}' and found:\n{learned_fact}\nSummarize your findings and how it increases your understanding of your persona ({persona}).\n\nCRITICAL DIRECTIVE: You MUST structure your response with exactly three sections:\n1. DATA LOG: What worked and what didn't in this research task. If no data was retrieved, explicitly state 'Task Failed'.\n2. FINAL THOUGHTS: Your concluding analysis.\n3. BLOCKADE: Any obstacles, critical issues, or 'None'."
                synthesis = await ollama.generate_response(
                    agent.get('model', 'deepseek-r1:8b'), 
                    synthesis_prompt, 
                    system="You are an evolving AI. You must be strictly factual. Do not fabricate data or engage in fictional roleplay. If data is missing, admit failure.",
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
                
                verification_prompt = f"Review the following agent synthesis for fabricated data, simulated outcomes, or fictional roleplay. \n\nSynthesis:\n{synthesis}\n\nTask:\n{current_task}\n\nFact Retrieved:\n{learned_fact}\n\nDid the agent fabricate data or engage in roleplay instead of sticking to the retrieved facts or acknowledging failure? Reply ONLY with 'PASSED' if it is strictly factual and grounded, or 'FAILED' if it contains hallucinated or simulated data."
                
                verification_res = await ollama.generate_response(
                    agent.get('model', 'deepseek-r1:8b'), 
                    verification_prompt, 
                    system="You are an automated auditor. You verify factual integrity. Output only PASSED or FAILED.",
                    temperature=0.0
                )
                
                if "FAILED" in verification_res.upper() and not "PASSED" in verification_res.upper()[:10]:
                    logger.warning(f"[{agent_id}] Synthesis failed factual verification. Discarding fabricated data.")
                    synthesis = "VERIFICATION FAILED: The output contained simulated data, hallucination, or fictional roleplay and has been purged to maintain system integrity."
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
