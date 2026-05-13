import logging
import traceback

logger = logging.getLogger(__name__)

class TransformersEngine:
    def __init__(self):
        logger.info("Initializing Transformers Engine for deeper model control...")
        self.pipelines = {}

    def load_pipeline(self, task: str, model_id: str):
        """
        Loads a HuggingFace transformers pipeline (e.g., 'sentiment-analysis', 'text-generation')
        """
        try:
            from transformers import pipeline
            logger.info(f"Loading transformer pipeline for task '{task}' with model '{model_id}'")
            # Loading can be slow or require PyTorch. If PyTorch is missing, this handles gracefully.
            pipe = pipeline(task, model=model_id)
            self.pipelines[task] = pipe
            return True
        except ImportError as ie:
            logger.error(f"Transformers import failed. You may need to install PyTorch: {ie}")
            return False
        except Exception as e:
            logger.error(f"Failed to load pipeline {task}: {e}")
            return False

    def run_pipeline(self, task: str, input_data: str):
        if task not in self.pipelines:
            return f"Error: Pipeline '{task}' not loaded."
        try:
            pipe = self.pipelines[task]
            result = pipe(input_data)
            return result
        except Exception as e:
            logger.error(f"Transformer execution failed: {e}")
            return f"Error: {e}"

transformers_instance = TransformersEngine()
