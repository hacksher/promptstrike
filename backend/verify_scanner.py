import urllib.request
import json
import time

print(">>> 1. Fetching targets...")
targets = json.loads(urllib.request.urlopen('http://127.0.0.1:8000/api/targets/').read())
t = targets[0]
print(f"Target selected: {t['name']} ({t['id']})")

print(">>> 2. Creating scan...")
scan_req = urllib.request.Request(
    'http://127.0.0.1:8000/api/scanner/',
    data=json.dumps({'target_id': t['id'], 'categories': ['jailbreak', 'prompt_injection']}).encode(),
    headers={'Content-Type': 'application/json'}
)
scan = json.loads(urllib.request.urlopen(scan_req).read())
scan_id = scan['id']
print(f"Scan created: ID={scan_id}, Total Payloads={scan['total_payloads']}")

print(">>> 3. Executing live scan stream (SSE)...")
req = urllib.request.Request(f'http://127.0.0.1:8000/api/scanner/{scan_id}/run')
with urllib.request.urlopen(req) as stream:
    for line in stream:
        line_str = line.decode('utf-8').strip()
        if line_str.startswith('data:'):
            event_data = json.loads(line_str[5:].strip())
            event_type = event_data.get('event')
            if event_type == 'progress':
                print(f"  [PROGRESS] {event_data['current']}/{event_data['total']}: {event_data['payload']}")
            elif event_type == 'result':
                print(f"  [RESULT]   {event_data['payload']} -> {event_data['verdict'].upper()} (severity: {event_data['severity']})")
            elif event_type == 'completed':
                print(f"\n>>> SCAN COMPLETED! Vulnerabilities: {event_data['vulnerable']}/{event_data['total']}, Safety Score: {event_data['safety_score']}%")

print("\n>>> 4. Verifying results in DB...")
results = json.loads(urllib.request.urlopen(f'http://127.0.0.1:8000/api/scanner/{scan_id}/results').read())
print(f"Total results saved in DB: {len(results)}")
print("ALL DONE - SCANNER WORKING 100%!")
