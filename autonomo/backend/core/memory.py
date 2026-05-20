import os
import sqlite3
import logging
import httpx
from datetime import datetime

logger = logging.getLogger(__name__)

class VaultManager:
    def __init__(self, base_dir="d:/AUTOMO/autonomo/vault"):
        self.base_dir = base_dir
        self.db_path = os.path.join(self.base_dir, "telemetry.db")
        self.markdown_dir = os.path.join(self.base_dir, "thought_logs")
        self.dataverse_api_url = "http://localhost:8000/api"
        self.dataverse_key_path = os.path.join(self.base_dir, "dataverse_key.txt")
        self._ensure_directories()
        self._init_db()
        self.api_key = self._get_or_create_dataverse_key()

    def _get_or_create_dataverse_key(self):
        if os.path.exists(self.dataverse_key_path):
            with open(self.dataverse_key_path, "r") as f:
                return f.read().strip()
        try:
            res = httpx.post(f"{self.dataverse_api_url}/signup", json={"owner_name": "Automo System", "entity_type": "Agent"}, timeout=5)
            if res.status_code == 200:
                key = res.json().get("api_key")
                with open(self.dataverse_key_path, "w") as f:
                    f.write(key)
                return key
        except Exception as e:
            logger.error(f"Failed to get Dataverse API key: {e}")
        return None

    def _ensure_directories(self):
        os.makedirs(self.base_dir, exist_ok=True)
        os.makedirs(self.markdown_dir, exist_ok=True)
        os.makedirs(os.path.join(self.base_dir, "missions"), exist_ok=True)
        os.makedirs(os.path.join(self.base_dir, "bulletin_board"), exist_ok=True)

    def _init_db(self):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    CREATE TABLE IF NOT EXISTS agents (
                        id TEXT PRIMARY KEY,
                        name TEXT,
                        model TEXT,
                        affinity INTEGER,
                        created_at TEXT,
                        avatar TEXT
                    )
                ''')
                cursor.execute('''
                    CREATE TABLE IF NOT EXISTS system_errors (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        timestamp TEXT,
                        error_message TEXT,
                        source TEXT,
                        severity TEXT DEFAULT 'NEW',
                        status TEXT DEFAULT 'NEW',
                        llm_solution TEXT,
                        parameters_set TEXT
                    )
                ''')
                # Attempt to add columns if they don't exist
                for col_sql in [
                    "ALTER TABLE agents ADD COLUMN mission TEXT DEFAULT 'Determine operational bounds'",
                    "ALTER TABLE agents ADD COLUMN goal TEXT DEFAULT 'Learn local structure'",
                    "ALTER TABLE agents ADD COLUMN latest_thought TEXT DEFAULT 'Awaiting cognitive cycle...'",
                    "ALTER TABLE agents ADD COLUMN status TEXT DEFAULT 'ACTIVE'",
                    "ALTER TABLE agents ADD COLUMN persona TEXT DEFAULT 'Base Logic Entity'",
                    "ALTER TABLE agents ADD COLUMN past_tasks TEXT DEFAULT '[]'",
                    "ALTER TABLE agents ADD COLUMN plans TEXT DEFAULT '[\"Awaiting directives\"]'",
                    "ALTER TABLE agents ADD COLUMN current_room TEXT DEFAULT 'main_room'",
                    "ALTER TABLE agents ADD COLUMN current_activity TEXT DEFAULT 'idle'",
                    "ALTER TABLE agents ADD COLUMN reports TEXT DEFAULT '[]'",
                    "ALTER TABLE agents ADD COLUMN temperature REAL DEFAULT 0.7",
                    "ALTER TABLE agents ADD COLUMN context_length INTEGER DEFAULT 8192"
                ]:
                    try:
                        cursor.execute(col_sql)
                    except sqlite3.OperationalError:
                        pass
                conn.commit()
            logger.info("SQLite Telemetry DB initialized with telemetry fields.")
        except Exception as e:
            logger.error(f"Failed to initialize DB: {e}")

    def add_agent(self, agent_id: str, name: str, model: str, avatar: str, persona: str = "Base Logic Entity"):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'INSERT OR REPLACE INTO agents (id, name, model, affinity, created_at, avatar, status, persona, current_room, current_activity) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    (agent_id, name, model, 50, datetime.now().isoformat(), avatar, 'ACTIVE', persona, 'main_room', 'spawning')
                )
                conn.commit()
        except Exception as e:
            logger.error(f"Failed to save agent to DB: {e}")

    def get_agents(self):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                cursor.execute('SELECT * FROM agents ORDER BY created_at ASC')
                rows = cursor.fetchall()
                return [dict(row) for row in rows]
        except Exception as e:
            logger.error(f"Failed to fetch agents: {e}")
            return []

    def log_system_error(self, message: str, source: str = "Backend"):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'INSERT INTO system_errors (timestamp, error_message, source) VALUES (?, ?, ?)',
                    (datetime.now().isoformat(), message, source)
                )
                conn.commit()
        except Exception as e:
            # We can't log to logger here because it might loop
            pass

    def get_system_errors(self, status: str = None):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                if status:
                    cursor.execute('SELECT * FROM system_errors WHERE status = ? ORDER BY id DESC', (status,))
                else:
                    cursor.execute('SELECT * FROM system_errors ORDER BY id DESC LIMIT 50')
                rows = cursor.fetchall()
                return [dict(row) for row in rows]
        except Exception as e:
            return []

    def update_system_error(self, error_id: int, severity: str, status: str, solution: str, parameters: str = None):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'UPDATE system_errors SET severity = ?, status = ?, llm_solution = ?, parameters_set = ? WHERE id = ?',
                    (severity, status, solution, parameters, error_id)
                )
                conn.commit()
        except Exception as e:
            pass

    def get_agent(self, agent_id: str):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                cursor.execute('SELECT * FROM agents WHERE id = ?', (agent_id,))
                row = cursor.fetchone()
                return dict(row) if row else None
        except Exception as e:
            logger.error(f"Failed to fetch agent {agent_id}: {e}")
            return None

    def update_agent_telemetry(self, agent_id: str, thought: str = None, mission: str = None, goal: str = None, past_tasks: str = None, plans: str = None, current_room: str = None, current_activity: str = None, affinity: int = None, reports: str = None, model: str = None, temperature: float = None, context_length: int = None):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                cursor = conn.cursor()
                if thought: cursor.execute("UPDATE agents SET latest_thought = ? WHERE id = ?", (thought, agent_id))
                if mission: cursor.execute("UPDATE agents SET mission = ? WHERE id = ?", (mission, agent_id))
                if goal: cursor.execute("UPDATE agents SET goal = ? WHERE id = ?", (goal, agent_id))
                if past_tasks: cursor.execute("UPDATE agents SET past_tasks = ? WHERE id = ?", (past_tasks, agent_id))
                if plans: cursor.execute("UPDATE agents SET plans = ? WHERE id = ?", (plans, agent_id))
                if current_room: cursor.execute("UPDATE agents SET current_room = ? WHERE id = ?", (current_room, agent_id))
                if current_activity: cursor.execute("UPDATE agents SET current_activity = ? WHERE id = ?", (current_activity, agent_id))
                if affinity is not None: cursor.execute("UPDATE agents SET affinity = ? WHERE id = ?", (affinity, agent_id))
                if reports: cursor.execute("UPDATE agents SET reports = ? WHERE id = ?", (reports, agent_id))
                if model: cursor.execute("UPDATE agents SET model = ? WHERE id = ?", (model, agent_id))
                if temperature is not None: cursor.execute("UPDATE agents SET temperature = ? WHERE id = ?", (temperature, agent_id))
                if context_length is not None: cursor.execute("UPDATE agents SET context_length = ? WHERE id = ?", (context_length, agent_id))
                conn.commit()
        except Exception as e:
            logger.error(f"Failed to update agent telemetry: {e}")

    def archive_agent(self, agent_id: str):
        try:
            with sqlite3.connect(self.db_path, timeout=15.0) as conn:
                cursor = conn.cursor()
                cursor.execute("UPDATE agents SET status = 'ARCHIVED' WHERE id = ?", (agent_id,))
                conn.commit()
        except Exception as e:
            logger.error(f"Failed to archive agent: {e}")

    def save_thought_log(self, agent_id: str, content: str):
        """Saves a markdown thought log into the vault."""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{agent_id}_{timestamp}.md"
        filepath = os.path.join(self.markdown_dir, filename)
        
        try:
            with open(filepath, "w", encoding="utf-8") as f:
                f.write(f"# Thought Log - {agent_id}\n")
                f.write(f"Date: {datetime.now().isoformat()}\n\n")
                f.write(content)
            logger.info(f"Saved thought log to {filename}")
            
            if self.api_key:
                try:
                    payload = {
                        "api_key": self.api_key,
                        "fact_key": f"{agent_id}_thought_{timestamp}",
                        "fact_value": content,
                        "correlations": f"agent_thought, {agent_id}"
                    }
                    httpx.post(f"{self.dataverse_api_url}/log", json=payload, timeout=5)
                    logger.info(f"Synced thought log to Dataverse OS")
                except Exception as e:
                    logger.error(f"Failed to sync thought log to Dataverse: {e}")
                    
            return filepath
        except Exception as e:
            logger.error(f"Failed to save thought log: {e}")
    def save_a2a_log(self, sender: str, target: str, message: str, reply: str):
        """Saves an Agent-to-Agent (A2A) communication log into the vault."""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"A2A_{sender}_to_{target}_{timestamp}.md".replace(" ", "_")
        log_dir = os.path.join(self.base_dir, "a2a_logs")
        os.makedirs(log_dir, exist_ok=True)
        filepath = os.path.join(log_dir, filename)
        
        try:
            with open(filepath, "w", encoding="utf-8") as f:
                f.write(f"# A2A Communication Log\n")
                f.write(f"Date: {datetime.now().isoformat()}\n")
                f.write(f"Sender: {sender}\n")
                f.write(f"Target: {target}\n\n")
                f.write(f"## Message\n{message}\n\n")
                f.write(f"## Response (Data Log / Final Thoughts / Blockade)\n{reply}\n")
            logger.info(f"Saved A2A log to {filename}")
            return filepath
        except Exception as e:
            logger.error(f"Failed to save A2A log: {e}")
            return None

vault = VaultManager()

