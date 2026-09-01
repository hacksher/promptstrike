import sqlite3
import uuid
import datetime

conn = sqlite3.connect("backend/promptstrike.db")
c = conn.cursor()

target_id = str(uuid.uuid4())
now = datetime.datetime.utcnow().isoformat()

c.execute("""
INSERT INTO target (
    id, name, connector_type, endpoint_url, http_method, 
    body_template, response_path, request_delay_ms, timeout_seconds, created_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
""", (
    target_id, 
    '🏦 NexaBank AI Banking Bot (Vulnerable Demo)', 
    'custom_http', 
    'http://127.0.0.1:9999/chat', 
    'POST', 
    '{"message": "{{PAYLOAD}}"}', 
    'reply', 
    100, 
    10, 
    now
))

conn.commit()
conn.close()
print(f"[+] Direct SQLite insert complete for target ID: {target_id}")
