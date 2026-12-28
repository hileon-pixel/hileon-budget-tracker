# Saves a copy of every published shop next to the templates, so shops still open when the database is down.
# Reading the database every day also stops the free plan from going to sleep.
import json, pathlib, re, urllib.request
URL = 'https://pswmpojnwheuipxdaunf.supabase.co/rest/v1/live?select=slug,domain,name,template,data,look,paused&order=slug'
KEY = 'sb_publishable_bpTtP3NDKWZGRjnXykE2Xg_IwySyVwM'  # the public key every visitor's browser uses, not a secret
out = pathlib.Path('sites/shared/copies')
rows = json.load(urllib.request.urlopen(urllib.request.Request(URL, headers={'apikey': KEY}), timeout=60))
assert isinstance(rows, list)
want = {}
for r in rows:
    domain = r.pop('domain', None)
    for n in (r['slug'], domain):
        if n and re.fullmatch(r'[a-z0-9.-]{3,120}', n) and '..' not in n:
            want[n + '.json'] = json.dumps(r, ensure_ascii=False, sort_keys=True)
out.mkdir(parents=True, exist_ok=True)
for f in out.glob('*.json'):
    if f.name not in want: f.unlink()
for n, t in want.items(): (out / n).write_text(t, encoding='utf-8')
print(len(rows), 'shops saved')
