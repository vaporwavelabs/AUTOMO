import logging
import asyncio
import json
import re
from core.memory import vault
from core.llm import ollama

logger = logging.getLogger(__name__)

class ErrorMonitorHandler(logging.Handler):
    """Intercepts ERROR and CRITICAL logs and saves them to the DB."""
    def emit(self, record):
        try:
            msg = self.format(record)
            source = record.name
            vault.log_system_error(msg, source=source)
        except Exception:
            pass

async def auto_debugger_loop():
    """Background task that investigates new errors and generates fixes."""
    from core.chrono_engine import chrono_engine_instance
    logger.info("Auto Debugger Loop Started.")
    while True:
        try:
            if chrono_engine_instance.vram_locked or chrono_engine_instance.priority_mode:
                await asyncio.sleep(5)
                continue

            # Fetch NEW errors
            errors = vault.get_system_errors(status='NEW')
            for error in errors:
                err_msg = error['error_message']
                
                # Analyze with LLM
                prompt = f"""
You are the Autonomo Auto-Debugger. 
Analyze the following application error and provide a severity score and a solution blueprint.
Error: {err_msg}

Return ONLY valid JSON:
{{
  "severity": "HARMLESS|WARNING|CRITICAL",
  "solution": "Brief explanation of the cause and how to fix it.",
  "parameters_set": "Any new parameters or logic constraints to prevent this, or 'None'"
}}
"""
                logger.info(f"Auto-Debugger investigating error ID {error['id']}...")
                response = await ollama.generate_response(
                    model="deepseek-r1:8b", 
                    prompt=prompt, 
                    system="You are an autonomous debugging agent. Be concise and strictly use JSON.",
                    temperature=0.3
                )
                
                # Clean and parse
                clean_res = re.sub(r'<think>.*?</think>', '', response, flags=re.DOTALL).strip()
                if "```json" in clean_res:
                    clean_res = clean_res.split("```json")[1].split("```")[0]
                elif "```" in clean_res:
                    clean_res = clean_res.split("```")[1].split("```")[0]
                    
                try:
                    data = json.loads(clean_res.strip())
                    severity = data.get('severity', 'WARNING')
                    solution = data.get('solution', 'No clear solution generated.')
                    params = data.get('parameters_set', 'None')
                except Exception:
                    severity = "WARNING"
                    solution = f"Failed to parse LLM JSON. Raw output: {clean_res[:100]}"
                    params = "None"
                
                # Update error record
                vault.update_system_error(
                    error_id=error['id'],
                    severity=severity,
                    status='RESOLVED',
                    solution=solution,
                    parameters=params
                )
                logger.info(f"Auto-Debugger resolved error ID {error['id']} with severity {severity}.")
                
            await asyncio.sleep(10)  # Check every 10 seconds
        except asyncio.CancelledError:
            break
        except Exception as e:
            # Avoid logging error here to prevent infinite loops, just sleep
            await asyncio.sleep(15)
