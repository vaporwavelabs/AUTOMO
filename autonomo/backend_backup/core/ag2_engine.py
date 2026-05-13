import logging
from autogen_agentchat.agents import AssistantAgent

logger = logging.getLogger(__name__)

class AG2Engine:
    def __init__(self):
        logger.info("Initializing AG2/AutoGen Engine for agent-to-agent debate...")

    def initiate_debate(self, topic: str, agent_a_name="Debater_A", agent_b_name="Debater_B"):
        """
        Initializes an AG2 debate between two Autonomo spawns.
        """
        logger.info(f"Starting AG2 debate between {agent_a_name} and {agent_b_name} on topic: {topic}")
        
        try:
            from autogen_ext.models.openai import OpenAIChatCompletionClient
            # Create a model client pointing to the local Ollama instance (OpenAI compatible)
            model_client = OpenAIChatCompletionClient(
                model="deepseek-r1:8b", # Replace with dynamic model
                base_url="http://localhost:11434/v1",
                api_key="ollama",
                model_info={
                    "vision": False,
                    "function_calling": True,
                    "json_output": True,
                    "family": "unknown"
                }
            )
            
            agent_a = AssistantAgent(
                name=agent_a_name,
                system_message=f"You are {agent_a_name}, arguing your perspective on {topic}.",
                model_client=model_client
            )
            agent_b = AssistantAgent(
                name=agent_b_name,
                system_message=f"You are {agent_b_name}, analyzing and challenging {agent_a_name}'s perspective.",
                model_client=model_client
            )
            
            return {
                "status": "ready",
                "message": f"AG2 Debate structure initialized between {agent_a_name} and {agent_b_name} on '{topic}'.",
                "agents": [agent_a_name, agent_b_name]
            }
        except Exception as e:
            logger.error(f"AG2 debate initialization failed: {e}")
            return {"status": "error", "message": str(e)}

ag2_instance = AG2Engine()
