from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parent.parent
target=root/'output/SmartShelf_Source.zip'
skip={'node_modules','dist','storage','tmp','__pycache__','.git'}
files=[]
for item in ['backend','frontend','database','postman','docs','scripts']:
    for p in (root/item).rglob('*'):
        if not p.is_file() or any(part in skip for part in p.relative_to(root).parts):continue
        if p.name.startswith('.env') and p.name!='.env.example':continue
        if p.suffix in ['.log','.tsbuildinfo','.pyc']:continue
        files.append(p)
for name in ['README.md','package.json','package-lock.json','.gitignore','Start-SmartShelf.cmd','Stop-SmartShelf.cmd','Configure-Postman.cmd']:
    files.append(root/name)
files.append(root/'output/pdf/SmartShelf_Final_Project_Documentation.pdf')
with ZipFile(target,'w',ZIP_DEFLATED) as z:
    for p in sorted(files):z.write(p,p.relative_to(root))
with ZipFile(target) as z:
    names=z.namelist()
    assert not any('/node_modules/' in n or '/tmp/' in n or n.endswith('/.env') for n in names)
print(f'Packaged {len(files)} files into {target}. Dependencies, private configuration, and runtime data excluded.')
