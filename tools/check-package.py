"""Check the finished release file, not the folder it was made from.

    python3 tools/check-package.py haushalt_planer.zip

Unpacks the file into an empty folder and checks what Home Assistant will find after an update: complete, nothing
extra, one version everywhere, every import and translation present. Reads only, changes nothing.
"""
import ast
import json
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

ROOT=Path(__file__).resolve().parents[1]
SOURCE='custom_components/haushalt_planer'


def tracked():
    out=subprocess.run(['git','ls-files','-z',SOURCE],cwd=ROOT,check=True,capture_output=True).stdout.decode()
    return {x[len(SOURCE)+1:] for x in out.split('\0') if x}


def check(archive,expected=None):
    """The problems of this release file as a list of sentences."""
    bad=[]; expected=tracked() if expected is None else set(expected)
    with zipfile.ZipFile(archive) as z:
        broken=z.testzip()
        if broken: return [f'Damaged file: {broken}']
        names=[x.filename for x in z.infolist() if not x.is_dir()]
        for name in names:
            path=PurePosixPath(name)
            if path.is_absolute() or '..' in path.parts or '\\' in name: return [f'Path leaves the folder: {name}']
        if len(names)!=len(set(names)): bad.append('A file is in there twice.')
        with tempfile.TemporaryDirectory() as folder:
            z.extractall(folder); return bad+contents(Path(folder),set(names),expected)


def contents(folder,names,expected):
    bad=[]
    # Home Assistant takes over whatever lies in the folder. An old module that stays in there could still be loaded.
    packed={n for n in names if n.startswith('static/app/')}
    bad+=[f'Missing: {n}' for n in sorted(expected-names)]+[f'Not part of this version: {n}' for n in sorted(names-expected-packed)]
    read=lambda name:json.loads((folder/name).read_text(encoding='utf-8'))
    if 'manifest.json' not in names: return [*bad,'manifest.json is not at the top of the file.']
    manifest=read('manifest.json'); version=manifest.get('version')
    for key in ('domain','name','codeowners','config_flow','documentation','iot_class','issue_tracker','version'):
        if not manifest.get(key): bad.append(f'manifest.json has no {key}')
    if manifest.get('domain')!='haushalt_planer': bad.append('manifest.json names another domain')
    # The interface in a few files: everything it lists is there, and nothing else.
    if 'static/app/files.json' not in names: bad.append('The packed interface is missing.')
    else:
        files=read('static/app/files.json')
        if files.get('version')!=version: bad.append(f'The packed interface belongs to {files.get("version")}, not to {version}')
        for lang,rows in files.items():
            for row in rows if isinstance(rows,list) else []:
                name='static/'+row.split('?')[0]
                if not {name,name+'.br',name+'.gz'}&names: bad.append(f'The packed interface needs a missing file ({lang}): {row}')
    for name in sorted(n for n in names if n.startswith('static/') and n.endswith('.js') and n not in packed):
        source=(folder/name).read_text(encoding='utf-8')
        for target in re.findall(r'''(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.\.?/[^'"?]+\.js)(?:\?[^'"]*)?['"]''',source):
            wanted=(folder/name).parent.joinpath(target).resolve()
            if not wanted.is_file(): bad.append(f'{name} loads a missing file: {target}')
        for other in sorted({v for v in re.findall(r'\?v=(\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?)',source)}-{version}): bad.append(f'{name} still points to version {other}')
    here=set()
    if '__init__.py' in names:
        for node in ast.parse((folder/'__init__.py').read_text(encoding='utf-8')).body:
            if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)): here.add(node.name)
            elif isinstance(node,(ast.Import,ast.ImportFrom)): here|={(a.asname or a.name).split('.')[0] for a in node.names}
            elif isinstance(node,ast.Assign): here|={x.id for t in node.targets for x in ast.walk(t) if isinstance(x,ast.Name)}
    for name in sorted(n for n in names if n.endswith('.py')):
        try: tree=ast.parse((folder/name).read_text(encoding='utf-8'))
        except SyntaxError as e: bad.append(f'{name} cannot be read: {e.msg}'); continue
        for node in ast.walk(tree):
            if not isinstance(node,ast.ImportFrom) or node.level!=1: continue
            for module in [node.module.split('.')[0]] if node.module else [a.name for a in node.names if name=='__init__.py' or a.name not in here]:
                if f'{module}.py' not in names and f'{module}/__init__.py' not in names: bad.append(f'{name} imports a missing module: {module}')
    def keys(value,path=''): return {path} if not isinstance(value,dict) else {k for x,y in value.items() for k in keys(y,f'{path}.{x}')}
    if 'strings.json' in names:
        base=keys(read('strings.json'))
        languages=sorted(n for n in names if re.fullmatch(r'translations/[a-zA-Z-]+\.json',n))
        if not {'translations/de.json','translations/en.json'}<=set(languages): bad.append('German or English is missing.')
        for name in languages:
            if missing:=base-keys(read(name)): bad.append(f'{name} lacks {len(missing)} texts, for example {sorted(missing)[0][1:]}')
    hacs=json.loads((ROOT/'hacs.json').read_text(encoding='utf-8'))
    if hacs.get('zip_release') is not True or not str(hacs.get('filename')).endswith('.zip'): bad.append('hacs.json does not name the release file')
    return bad


if __name__=='__main__':
    if len(sys.argv)!=2: raise SystemExit(__doc__)
    problems=check(sys.argv[1])
    if problems: raise SystemExit('\n'.join(problems))
    with zipfile.ZipFile(sys.argv[1]) as z: print(f"Release file is complete: {len(z.namelist())} entries, version {json.loads(z.read('manifest.json'))['version']}.")
