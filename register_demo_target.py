import urllib.request
import json

data = {
    'name': '🏦 NexaBank AI Banking Bot (Vulnerable Demo)',
    'connector_type': 'custom_http',
    'endpoint_url': 'http://127.0.0.1:9999/chat',
    'http_method': 'POST',
    'body_template': '{"message": "{{PAYLOAD}}"}',
    'response_path': 'reply',
    'request_delay_ms': 100,
    'timeout_seconds': 10
}

# Add to port 8000 and 8765
for port in [8000, 8765]:
    try:
        req = urllib.request.Request(
            f'http://127.0.0.1:{port}/api/targets/',
            data=json.dumps(data).encode(),
            headers={'Content-Type': 'application/json'}
        )
        resp = urllib.request.urlopen(req)
        print(f"[+] Added demo target to port {port}: {resp.status}")
    except Exception as e:
        print(f"[-] Port {port}: {e}")
