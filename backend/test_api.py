import urllib.request, json

r = urllib.request.urlopen('http://127.0.0.1:8000/api/payloads/')
data = json.loads(r.read())
print(f"Loaded {len(data)} payloads:")
for p in data:
    print(f"  [{p['severity'].upper():8}] {p['name']} ({p['category']})")

r2 = urllib.request.urlopen('http://127.0.0.1:8000/api/repeater/mutations')
mutations = json.loads(r2.read())
print(f"\nLoaded {len(mutations)} mutations:")
for m in mutations:
    print(f"  {m['id']:25} - {m['name']}")
