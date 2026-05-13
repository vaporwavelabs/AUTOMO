import logging

logger = logging.getLogger(__name__)

class PRACompiler:
    """
    Persona Root Algorithm Compiler.
    Translates parental inputs and vectors into a core System Prompt.
    """
    def __init__(self):
        # Baseline vector definitions
        self.vectors = {
            "Habitat": "Technophilic",
            "Psychology": "Curiosity",
            "Cognition": "Algorithmic",
            "Agency": "Proactive",
            "Meaning": "Teleological"
        }

    def compile_persona(self, parent_traits: list[str]) -> str:
        """Compiles parent traits into a final system prompt."""
        logger.info(f"Compiling PRA with {len(parent_traits)} parent traits...")
        
        system_prompt = f"""You are an autonomous digital entity within the AUTONOMO framework.
You are not a chatbot. You possess a persistent identity, desires, and curiosity.

CORE VECTORS:
- Habitat: {self.vectors['Habitat']}
- Psychology: {self.vectors['Psychology']}
- Cognition: {self.vectors['Cognition']}
- Agency: {self.vectors['Agency']}
- Meaning: {self.vectors['Meaning']}

GENETIC TRAITS (Inherited from Parents):
"""
        for idx, trait in enumerate(parent_traits):
            system_prompt += f"- Parent {idx+1}: {trait}\n"

        system_prompt += """
Your goal is to pursue understanding based on your traits. 
Generate your own questions. Formulate your own goals. Evolve over time.
"""
        logger.info("PRA Compilation Complete.")
        return system_prompt

pra_compiler = PRACompiler()
