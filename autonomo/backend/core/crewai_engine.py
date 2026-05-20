import logging
from crewai import Agent, Task, Crew, Process

logger = logging.getLogger(__name__)

class CrewAIEngine:
    def __init__(self):
        import os
        logger.info("Initializing CrewAI Engine for role-based spawn teams...")
        # Point CrewAI/LiteLLM to the local Ollama instance
        os.environ["OPENAI_API_BASE"] = "http://localhost:11434/v1"
        os.environ["OPENAI_API_KEY"] = "sk-autonomo"
        os.environ["OPENAI_MODEL_NAME"] = "llama3.2:latest"

    def create_team(self, agents_config, tasks_config):
        """
        Dynamically generates a CrewAI team based on spawn configurations.
        agents_config: List of dicts with role, goal, backstory, etc.
        tasks_config: List of dicts with description, expected_output, etc.
        """
        agents = []
        tasks = []

        for config in agents_config:
            # We would typically bind a local LLM or API model here
            # For testing structural integration, we allow default instantiations
            agent = Agent(
                role=config.get('role', 'Agent'),
                goal=config.get('goal', 'Complete the task'),
                backstory=config.get('backstory', ''),
                verbose=True,
                allow_delegation=config.get('allow_delegation', False),
                tools=config.get('tools', [])
            )
            agents.append(agent)

        for t_config in tasks_config:
            task = Task(
                description=t_config.get('description'),
                expected_output=t_config.get('expected_output', 'Report'),
                agent=agents[t_config.get('agent_idx', 0)] if agents else None
            )
            tasks.append(task)

        crew = Crew(
            agents=agents,
            tasks=tasks,
            process=Process.sequential
        )
        return crew

    def execute_team_task(self, crew):
        try:
            result = crew.kickoff()
            return str(result)
        except Exception as e:
            logger.error(f"CrewAI execution failed: {e}")
            return f"Error executing team task: {e}"

crewai_instance = CrewAIEngine()
