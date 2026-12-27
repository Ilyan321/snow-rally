import json, pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
files = []
for name in ['index.html','vite.config.ts','tsconfig.json']:
    files.append({'file': name, 'data': (root/name).read_text(), 'encoding': 'utf-8'})
pkg = json.loads((root/'package.json').read_text())
pkg['scripts']['build'] = 'vite build'
files.append({'file': 'package.json', 'data': json.dumps(pkg), 'encoding': 'utf-8'})
files.append({'file': 'src/style.css', 'data': (root/'src/style.css').read_text(), 'encoding': 'utf-8'})
for path in sorted(root.glob('src/**/*.ts')):
    out = subprocess.run(['npx','esbuild',str(path),'--minify','--loader:.ts=ts'], capture_output=True, text=True, cwd=root)
    if out.returncode != 0:
        print(out.stderr); raise SystemExit(1)
    files.append({'file': str(path.relative_to(root)), 'data': out.stdout, 'encoding': 'utf-8'})
print('payload chars', sum(len(f['data']) for f in files), file=sys.stderr)
args = {'teamId':'team_67wvyTxCYvZsmdV4bkuBXymh','requestBody':{
 'name':'snow-rally','project':'snow-rally','target':'production','files':files,
 'projectSettings':{'framework':'vite','buildCommand':'npm run build','installCommand':'npm install','outputDirectory':'dist'},
 'meta':{'game':'snow-rally','phase':sys.argv[1] if len(sys.argv)>1 else 'unknown'}}}
result = subprocess.run(['/opt/hatch/bin/vercel','call-tool','--name','create_deployment','--arguments-json',json.dumps(args)], capture_output=True, text=True, timeout=100)
print(result.stdout[:1600]); print(result.stderr[:600], file=sys.stderr)
raise SystemExit(result.returncode)
