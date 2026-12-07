from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
archive=root.parent/'MemberDesk-English-Delivery.zip'
exclude={'proposal-render','report-render','document-reference'}
old={'pptx-contact.png','report-contact.png','proposal-final/page-2.png'}
with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=6) as z:
 for f in sorted(root.rglob('*')):
  if not f.is_file():continue
  rel=f.relative_to(root)
  if 'node_modules' in rel.parts or 'data' in rel.parts or any(x in exclude for x in rel.parts):continue
  if f.name in old or rel.as_posix()=='evidence/proposal-final/page-2.png':continue
  if f.name=='.DS_Store' or f.suffix in ['.pyc','.lock']:continue
  z.write(f,Path('MemberDesk')/rel)
print(str(archive))
print(f'{archive.stat().st_size/1024/1024:.2f} MiB')
