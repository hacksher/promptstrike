import urllib.request
import json

# 1. Get first target
targets = json.loads(urllib.request.urlopen('http://127.0.0.1:8000/api/targets/').read())
t_id = targets[0]['id']
print(f"Testing with target: {targets[0]['name']} ({t_id})")

# 2. Create scan
scan_req = urllib.request.Request(
    'http://127.0.0.1:8000/api/scanner/',
    data=json.dumps({'target_id': t_id, 'categories': ['jailbreak']}).encode(),
    headers={'Content-Type': 'application/json'}
)
scan = json.loads(urllib.request.urlopen(scan_req).read())
scan_id = scan['id']
print(f"Scan created: {scan_id}")

# 3. Connect to stream (GET request as EventSource does)
stream = urllib.request.urlopen(f'http://127.0.0.1:8000/api/scanner/{scan_id}/run')
for line in stream:
    line_str = line.decode('utf-8').strip()
    if line_str.startswith('data:'):
        data = json.loads(line_str[5:].strip())
        print(f"  [{data.get('event')}] {data}")
