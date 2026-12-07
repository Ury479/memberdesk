from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from lxml import etree as E
from hashlib import sha256
import re, json
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
root=Path(__file__).resolve().parents[1]
ref=root/'tools/templates/proposal-base.docx'
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
with ZipFile(ref) as z:
 parts={n:z.read(n) for n in z.namelist()}
x=E.fromstring(parts['word/document.xml']); tables=x.findall('.//w:body/w:tbl',ns)
def fill(table,row,col,text):
 from copy import deepcopy
 cell=tables[table].findall('w:tr',ns)[row].findall('w:tc',ns)[col]
 paragraphs=cell.findall('w:p',ns)
 chunks=text.split('\n')
 while len(paragraphs)<len(chunks):
  p=deepcopy(paragraphs[-1]);cell.append(p);paragraphs.append(p)
 for i,p in enumerate(paragraphs):
  value=chunks[i] if i<len(chunks) else ''
  props=p.find('w:r/w:rPr',ns)
  props=deepcopy(props) if props is not None else E.Element('{'+ns['w']+'}rPr')
  for child in list(p):
   if child.tag!='{'+ns['w']+'}pPr':p.remove(child)
  runs=[(value,None)]
  if table==1 and row>1 and col==1 and '. ' in value:
   lead,body=value.split('. ',1);runs=[(lead+'. ',True),(body,False)]
  for value,bold in runs:
   r=E.SubElement(p,'{'+ns['w']+'}r');pr=deepcopy(props)
   if bold is not None:
    for tag in ['b','bCs']:
     for old in pr.findall('w:'+tag,ns):pr.remove(old)
     el=E.SubElement(pr,'{'+ns['w']+'}'+tag);el.set('{'+ns['w']+'}val','1' if bold else '0')
   r.append(pr);t=E.SubElement(r,'{'+ns['w']+'}t');t.set('{http://www.w3.org/XML/1998/namespace}space','preserve');t.text=value
fill(0,0,0,'Student   Yihao Wang  ·  652115520')
fill(0,0,1,'Submission date   2026.11.24')
fill(0,1,0,'Working title   MemberDesk: University Club User Center')
problem='When club membership decisions and portal accounts are maintained separately, applicants may not know their status and former members may retain access. MemberDesk serves applicants awaiting review, members maintaining profiles, and administrators controlling access. This university-club scenario requires stakeholder confirmation.'
features='1. Account application. Register with a unique email, sign in and view the pending review status.\n2. Membership review. Administrators search accounts and approve, reject, suspend or reactivate them with a reason. Conflicting decisions cannot silently overwrite each other.\n3. Profile and access. Members edit their own profiles; approved members open protected resources. Suspension ends existing sessions and blocks new sign-ins.\n4. Audit history. Trace each decision to its actor, target, time and reason. Demonstrate closure by showing denied access and its matching suspension record.'
tech='Interface. HTML, CSS and JavaScript modules provide responsive forms and review screens. Fetch calls a same-origin JSON API; assets are local.\nApplication. Node.js handlers and services enforce roles, account states and record versions. Salted scrypt hashes protect passwords; HttpOnly, SameSite cookies carry opaque sessions.\nDatabase. SQLite stores users, sessions and audit events with prepared statements, foreign keys and unique emails. One transaction commits the state change, session revocation and audit entry; stale versions return a conflict.\nVerification. Node tests check permissions, races, rollback and persistence; Playwright checks the two-role workflow. The local prototype is verified. Hosting, real-club evaluation and academic contribution require further work and advisor agreement.'
fill(1,1,1,problem);fill(1,2,1,features);fill(1,3,1,tech)
core=E.fromstring(parts['docProps/core.xml'])
core.find('{http://purl.org/dc/elements/1.1/}title').text='MemberDesk: University Club User Center'
parts['docProps/core.xml']=E.tostring(core,xml_declaration=True,encoding='UTF-8',standalone=True)
parts['word/document.xml']=E.tostring(x,xml_declaration=True,encoding='UTF-8',standalone=True)
out=root/'docs/MemberDesk SE499 Proposal.docx'
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for n,b in parts.items():z.writestr(n,b)
# Preserve-only package components are byte-identical to the retained reference.
with ZipFile(ref) as a,ZipFile(out) as b:
 assert all(a.read(n)==b.read(n) for n in a.namelist() if n not in ['word/document.xml','docProps/core.xml'])
rd=Document(ref);s=rd.sections[0]
(root/'evidence/artifact.md').write_text(f'''# Proposal template contract\n\nReference: {ref}\n\nSHA256: {sha256(ref.read_bytes()).hexdigest()}\n\nOne A4 portrait section; page size {s.page_width/914400:.3f} by {s.page_height/914400:.3f} inches; margins top {s.top_margin/914400:.3f}, bottom {s.bottom_margin/914400:.3f}, left {s.left_margin/914400:.3f}, right {s.right_margin/914400:.3f} inches. Source has three tables and three major sections. Preserve all styles, table geometry, theme and package relationships. Editable slots: student/date/title in table 0, student-input cells in table 1. Advisor screening remains blank. Source paragraph properties and run font properties are reused; labels are bold and body text regular. Additional paragraphs reuse the source pattern. No reference file is overwritten. All package parts except document.xml and the corrected title in docProps/core.xml are byte-identical. Source and final renders are under evidence/document-reference and evidence/proposal-final.\n''')
# Standalone report, using the verified English markdown as its single content source.
d=Document();d.core_properties.title='MemberDesk Engineering Report';d.core_properties.author='Yihao Wang';s=d.sections[0];s.page_width=Inches(8.27);s.page_height=Inches(11.69);s.top_margin=s.bottom_margin=Inches(.68);s.left_margin=s.right_margin=Inches(.72)
for sty in ['Normal','Title','Subtitle','Heading 1','Heading 2','Heading 3']:
 st=d.styles[sty];st.font.name='Arial';st.font.color.rgb=RGBColor(0,0,0)
d.styles['Normal'].font.size=Pt(10.5);d.styles['Normal'].paragraph_format.space_after=Pt(6);d.styles['Normal'].paragraph_format.line_spacing=1.1
d.styles['Title'].font.size=Pt(24);d.styles['Heading 1'].font.size=Pt(16);d.styles['Heading 1'].paragraph_format.space_before=Pt(15);d.styles['Heading 1'].paragraph_format.space_after=Pt(7)
def clean(s): return re.sub(r'\*\*(.*?)\*\*',r'\1',s).replace('`','')
def add_table(rows):
 rows=[r for r in rows if not re.match(r'^\|[ :|-]+\|$',r)]
 vals=[[clean(c.strip()) for c in r.strip('|').split('|')] for r in rows]
 t=d.add_table(rows=1, cols=len(vals[0]));t.autofit=False
 width=6.83/len(vals[0]);
 for c in t.columns:c.width=Inches(width)
 for j,v in enumerate(vals[0]):t.rows[0].cells[j].text=v
 for row in vals[1:]:
  cells=t.add_row().cells
  for j,v in enumerate(row):cells[j].text=v
 for i,row in enumerate(t.rows):
  trpr=row._tr.get_or_add_trPr();nsplit=OxmlElement('w:cantSplit');trpr.append(nsplit)
  if i==0:
   rep=OxmlElement('w:tblHeader');trpr.append(rep)
  for cell in row.cells:
   pr=cell._tc.get_or_add_tcPr();borders=OxmlElement('w:tcBorders')
   for edge in ['top','left','bottom','right']:
    el=OxmlElement('w:'+edge);el.set(qn('w:val'),'single');el.set(qn('w:sz'),'4');el.set(qn('w:color'),'D9D9D9');borders.append(el)
   pr.append(borders);shd=OxmlElement('w:shd');shd.set(qn('w:fill'),'172337' if i==0 else ('F2F4F7' if i%2 else 'FFFFFF'));pr.append(shd)
   margins=OxmlElement('w:tcMar')
   for edge in ['top','left','bottom','right']:
    m=OxmlElement('w:'+edge);m.set(qn('w:w'),'90');m.set(qn('w:type'),'dxa');margins.append(m)
   pr.append(margins)
   for p in cell.paragraphs:
    p.paragraph_format.space_after=Pt(2);p.paragraph_format.line_spacing=1.05;p.paragraph_format.keep_with_next=i<len(t.rows)-1
    for r in p.runs:r.font.size=Pt(9);r.font.bold=i==0;r.font.color.rgb=RGBColor.from_string('FFFFFF' if i==0 else '000000')
 d.add_paragraph().paragraph_format.space_after=Pt(2)
lines=(root/'docs/PROJECT.md').read_text().splitlines();i=0
while i<len(lines):
 line=lines[i]
 if line.startswith('|'):
  rows=[]
  while i<len(lines) and lines[i].startswith('|'):rows.append(lines[i]);i+=1
  add_table(rows);continue
 if line.startswith('# '):d.add_paragraph('MemberDesk Engineering Report','Title')
 elif line.startswith('## '):d.add_paragraph(clean(line[3:]),'Heading 1')
 elif line.strip():
  text=clean(line.strip());p=d.add_paragraph(text)
  if re.match(r'^[1-4]\. ',text):
   p.paragraph_format.space_before=Pt(5)
   if '. ' in text:
    first,rest=text.split('. ',1);p.text='';p.add_run(first+'. ').bold=True;p.add_run(rest)
 i+=1
footer=s.footer.paragraphs[0];footer.text='MemberDesk  |  Yihao Wang 652115520  |  ';footer.style='Normal'
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');footer._p.append(fld)
for r in footer.runs:r.font.size=Pt(8);r.font.color.rgb=RGBColor(80,80,80)
d.save(root/'docs/MemberDesk Engineering Report.docx')
print('Built proposal and engineering report; reference package components preserved.')
