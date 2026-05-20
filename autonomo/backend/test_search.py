import sys
sys.path.append(r'd:\AUTOMO\autonomo\backend')

from core.chrono_engine import ChronoEngine
import logging

logging.basicConfig(level=logging.DEBUG)

# Mock print to show what generate_researched_report is doing
def trace_calls(func):
    def wrapper(*args, **kwargs):
        print(f"Calling {func.__name__} with args={args} kwargs={kwargs}")
        res = func(*args, **kwargs)
        print(f"Result: {res}")
        return res
    return wrapper

engine = ChronoEngine()

print("Running search...")
report = engine.generate_researched_report("best food places in hawaii")
print(report)
