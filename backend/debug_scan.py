import httpx
import json

targets = httpx.get('http://127.0.0.1:8000/api/targets/').json()
t_id = targets[0]['id']
print(f"Target: {t_id}")

scan = httpx.post(
    'http://127.0.0.1:8000/api/scanner/',
    json={'target_id': t_id, 'categories': ['jailbreak']}
).json()
scan_id = scan['id']
print(f"Scan ID: {scan_id}")

with httpx.stream('GET', f'http://127.0.0.1:8000/api/scanner/{scan_id}/run', timeout=30.0) as resp:
    print(f"Status Code: {resp.status_code}")
    print(f"Headers: {resp.headers}")
    for line in resp.iter_lines():
        if line:
            print(f"SSE: {line}")
