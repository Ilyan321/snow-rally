import json, pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
paths = ['package.json','index.html','tsconfig.json','vite.config.ts']
paths += [str(p.relative_to(root)) for p in sorted(root.glob('src/**/*.ts'))]
paths += [str(p.relative_to(root)) for p in sorted(root.glob('src/**/*.css'))]
files = [{'file': rel, 'data': (root/rel).read_text(), 'encoding': 'utf-8'} for rel in paths]
args = {
  'teamId': 'team_67wvyTxCYvZsmdV4bkuBXymh',
  'requestBody': {
    'name': 'snow-rally',
    'project': 'snow-rally',
    'target': 'production',
    'files': files,
    'projectSettings': {
      'framework': 'vite',
      'buildCommand': 'npm run build',
      'installCommand': 'npm install',
      'outputDirectory': 'dist',
      'devCommand': 'npm run dev'
    },
    'meta': {'game': 'snow-rally', 'phase': sys.argv[1] if len(sys.argv) > 1 else 'unknown'}
  }
}
result = subprocess.run(['/opt/hatch/bin/vercel','call-tool','--name','create_deployment','--arguments-json',json.dumps(args)], capture_output=True, text=True, timeout=90)
print(result.stdout)
print(result.stderr)
raise SystemExit(result.returncode)
