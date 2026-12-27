import json, pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
dist = root / 'dist'
files = []
for path in sorted(dist.rglob('*')):
    if path.is_file():
        files.append({'file': str(path.relative_to(dist)), 'data': path.read_text(), 'encoding': 'utf-8'})
args = {
  'teamId': 'team_67wvyTxCYvZsmdV4bkuBXymh',
  'requestBody': {
    'name': 'snow-rally',
    'project': 'snow-rally',
    'target': 'production',
    'files': files,
    'projectSettings': {'framework': None, 'buildCommand': None, 'installCommand': None, 'outputDirectory': '.'},
    'meta': {'game': 'snow-rally', 'phase': sys.argv[1] if len(sys.argv) > 1 else 'unknown'}
  }
}
result = subprocess.run(['/opt/hatch/bin/vercel','call-tool','--name','create_deployment','--arguments-json',json.dumps(args)], capture_output=True, text=True, timeout=90)
print(result.stdout[:2000])
print(result.stderr[:1000])
raise SystemExit(result.returncode)
