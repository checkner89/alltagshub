"""Writes what the demo needs from Python, with the standard library only.

python tools/site/demo/build.py <folder> de|en     the prepared households in that language
python tools/site/demo/build.py <folder> de 1      only the household for today, which is what the tests do
python tools/site/demo/build.py <folder> backend   backend.json with the integration and the small stand-in for Home Assistant
"""
import asyncio,json,sys
from datetime import date,timedelta
from pathlib import Path
here=Path(__file__).resolve().parent; sys.path[:0]=[str(here),str(here.parents[2]/'custom_components')]
import demo,home

async def main(folder,language,days=7):
    home.install(None); today=date.today()
    for n in range(days):
        day=today+timedelta(days=n); found=await demo.prepare(language,day)
        (folder/f'{language}-{day.weekday()}.json').write_text(json.dumps(found,ensure_ascii=False,separators=(',',':'),default=str),encoding='utf-8')
def backend(folder):
    code=here.parents[2]/'custom_components'; found={}
    for path in sorted(code.rglob('*')):
        if path.suffix in ('.py','.json') and 'static' not in path.parts and '__pycache__' not in path.parts: found[path.relative_to(code).as_posix()]=path.read_text(encoding='utf-8')
    for name in ('home.py','household.py','demo.py'): found[name]=(here/name).read_text(encoding='utf-8')
    (folder/'backend.json').write_text(json.dumps(found,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
if __name__=='__main__':
    folder=Path(sys.argv[1]); folder.mkdir(parents=True,exist_ok=True)
    backend(folder) if sys.argv[2]=='backend' else asyncio.run(main(folder,sys.argv[2],*map(int,sys.argv[3:4])))
