"""Generate the submission PDF from checked-in documentation and actual route metadata.
Requires reportlab and pymupdf. Run from the repository root.
"""
from pathlib import Path
import re, json, html
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak, Table, TableStyle, Flowable, KeepTogether
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'output/pdf/SmartShelf_Final_Project_Documentation.pdf'
OUT.parent.mkdir(parents=True,exist_ok=True)
GREEN=colors.HexColor('#194e40'); INK=colors.HexColor('#243a35'); MUTED=colors.HexColor('#6b8070'); LINE=colors.HexColor('#dde5d8'); LIGHT=colors.HexColor('#f1f5ea')
font=Path('C:/Windows/Fonts/arial.ttf'); bold=Path('C:/Windows/Fonts/arialbd.ttf')
if font.exists():
    pdfmetrics.registerFont(TTFont('Body',str(font))); pdfmetrics.registerFont(TTFont('BodyBold',str(bold)))
else:
    from reportlab.pdfbase.pdfmetrics import Font
    pdfmetrics.registerFont(Font('Body','Helvetica','WinAnsiEncoding'))
    pdfmetrics.registerFont(Font('BodyBold','Helvetica-Bold','WinAnsiEncoding'))
pdfmetrics.registerFontFamily('Body',normal='Body',bold='BodyBold')
styles=getSampleStyleSheet()
styles.add(ParagraphStyle('BodyTextCustom',fontName='Body',fontSize=9,leading=14,textColor=INK,spaceAfter=8))
styles.add(ParagraphStyle('H1Custom',fontName='BodyBold',fontSize=23,leading=29,textColor=GREEN,spaceAfter=18,spaceBefore=8,keepWithNext=True))
styles.add(ParagraphStyle('H2Custom',fontName='BodyBold',fontSize=12,leading=17,textColor=GREEN,spaceBefore=13,spaceAfter=8,keepWithNext=True))
styles.add(ParagraphStyle('SmallCustom',fontName='Body',fontSize=7.5,leading=11,textColor=MUTED,spaceAfter=7))
styles.add(ParagraphStyle('CellCustom',fontName='Body',fontSize=7.1,leading=10,textColor=INK))
styles.add(ParagraphStyle('CellHead',fontName='BodyBold',fontSize=7,leading=10,textColor=GREEN))
styles.add(ParagraphStyle('CoverTitle',fontName='BodyBold',fontSize=43,leading=48,textColor=GREEN,spaceAfter=18))
styles.add(ParagraphStyle('CoverSub',fontName='Body',fontSize=19,leading=27,textColor=INK,spaceAfter=25))
def clean(s):
    for a,b in [('→',' -> '),('—',' - '),('–','-'),('’',"'"),('‘',"'"),('“','"'),('”','"'),('·',' / '),('\u2011','-')]:s=s.replace(a,b)
    return s
def markup(s):
    s=html.escape(clean(s)).replace('&lt;br/&gt;','<br/>')
    s=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',s)
    s=re.sub(r'`([^`]+)`',r'<font color="#38674d">\1</font>',s)
    return s
def p(s,style='BodyTextCustom'):return Paragraph(markup(s),styles[style])
def table(rows,widths=None):
    values=[[p(c,'CellHead' if i==0 else 'CellCustom') for c in row] for i,row in enumerate(rows)]
    n=len(rows[0]); widths=widths or [483/n]*n
    t=Table(values,colWidths=widths,repeatRows=1,hAlign='LEFT')
    padding=5 if widths[0]==270 else 8
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),LIGHT),('VALIGN',(0,0),(-1,-1),'TOP'),('LINEBELOW',(0,0),(-1,0),.6,LINE),('LINEBELOW',(0,1),(-1,-1),.35,LINE),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),padding),('BOTTOMPADDING',(0,0),(-1,-1),padding)]))
    return t

class Diagram(Flowable):
    def __init__(self,kind):super().__init__();self.kind=kind;self.width=483;self.height=330 if kind=='architecture' else 310
    def draw(self):
        c=self.canv
        def node(x,y,w,h,title,sub=''):
            c.setFillColor(LIGHT);c.setStrokeColor(LINE);c.roundRect(x,y,w,h,7,fill=1,stroke=1)
            c.setFillColor(GREEN);c.setFont('BodyBold',8);c.drawCentredString(x+w/2,y+h-17,title)
            if sub:c.setFillColor(MUTED);c.setFont('Body',7);c.drawCentredString(x+w/2,y+10,sub)
        def edge(x1,y1,x2,y2,text=''):
            c.setStrokeColor(colors.HexColor('#97ae91'));c.setLineWidth(.8);c.line(x1,y1,x2,y2)
            import math
            a=math.atan2(y2-y1,x2-x1)
            for d in [-.45,.45]:c.line(x2,y2,x2-5*math.cos(a+d),y2-5*math.sin(a+d))
            if text:c.setFillColor(MUTED);c.setFont('Body',6.5);c.drawString((x1+x2)/2+4,(y1+y2)/2+4,text)
        if self.kind=='architecture':
            node(111,273,260,46,'React dashboard + mobile web scanner','Clerks / purchasing officers / managers')
            node(111,192,260,46,'NestJS controllers + validation + JWT guard','REST JSON / role authorization')
            node(111,111,260,46,'Business services + TypeORM repositories','Transactional inventory and receiving')
            node(6,18,145,49,'MySQL','Relational records + notification outbox')
            node(170,18,145,49,'Twilio adapter','Mock by default / live when configured')
            node(334,18,145,49,'Report storage adapter','Local files / optional AWS S3')
            edge(241,273,241,238,'HTTP locally; HTTPS on deployment')
            edge(241,192,241,157,'DTOs and validated input')
            edge(171,111,79,67);edge(241,111,241,67);edge(312,111,407,67)
        elif self.kind=='inventory':
            node(0,245,140,48,'categories','PK id / unique name');node(171,245,140,48,'products','PK id / unique SKU + barcode');node(342,245,140,48,'suppliers','PK id / supplier details')
            node(171,153,140,48,'product_suppliers','Composite PK + product/supplier FKs')
            node(0,58,140,48,'locations','PK id / unique name');node(171,58,140,48,'stock_balances','Unique product + location / quantity');node(342,58,140,48,'stock_movements','FK product/location/actor / delta')
            edge(140,270,171,270,'1:N');edge(241,245,241,201,'1:N');edge(412,245,311,177,'1:N');edge(200,245,155,215);edge(155,215,155,125,'1:N');edge(155,125,241,106);edge(280,245,326,225);edge(326,225,326,125,'1:N');edge(326,125,412,106);edge(140,82,171,82,'1:N');edge(70,58,412,20,'1:N');edge(412,20,412,58)
            c.setFont('Body',7);c.setFillColor(MUTED);c.drawString(0,0,'users.id -> stock_movements.actorId; unique operation_keys prevent duplicate stock/transfer requests.')
        else:
            for x,y,title,sub in [(0,245,'purchase_orders','FK supplier / location / creator'),(171,245,'purchase_order_items','FK order / product'),(342,245,'receipt_items','FK receipt / order item'),(0,150,'receipts','Unique key / FK order + actor'),(171,150,'audit_sessions','FK location + creator / status'),(342,150,'audit_items','FK audit + product / expected/count'),(0,55,'alerts','FK product / status + urgency'),(171,55,'notification_attempts','FK alert / recipient + status'),(342,55,'reports','Optional location / archive metadata')]:node(x,y,140,48,title,sub)
            edge(140,269,171,269,'1:N');edge(311,269,342,269,'1:N');edge(70,245,70,198,'1:N');edge(140,175,155,175);edge(155,175,155,225);edge(155,225,412,225,'1:N');edge(412,225,412,245);edge(311,175,342,175,'1:N');edge(140,80,171,80,'1:N')
            c.setFillColor(MUTED);c.setFont('Body',7);c.drawString(0,10,'Products, users, suppliers, and locations connect through the FKs shown in each box.')
            c.drawString(0,-2,'Sales links product, employee, location and stock movement; settings is a singleton.')

class Doc(BaseDocTemplate):
    def afterFlowable(self,flowable):
        if isinstance(flowable,Paragraph) and getattr(flowable,'tocTitle',None):
            self.notify('TOCEntry',(0,flowable.tocTitle,self.page))
def chrome(canvas,doc):
    canvas.saveState()
    if doc.page>1:
        canvas.setFillColor(GREEN);canvas.rect(0,826,595,16,fill=1,stroke=0)
        canvas.setFillColor(MUTED);canvas.setFont('Body',7);canvas.drawString(56,807,'SMARTSHELF / TECHNICAL DOCUMENTATION')
        canvas.setStrokeColor(LINE);canvas.line(56,43,539,43)
        canvas.setFont('Body',7);canvas.drawString(56,29,'Gerald T. Cuario / ITEC 116 / Local prototype');canvas.drawRightString(539,29,str(doc.page))
    canvas.restoreState()
def heading(text):
    q=p(text,'H1Custom');q.tocTitle=clean(text);return q
story=[]
story += [Spacer(1,52),p('ITEC 116 / INDIVIDUAL FINAL PROJECT','SmallCustom'),Spacer(1,32),p('SmartShelf','CoverTitle'),p('Cloud-Based Retail<br/>Inventory Management System','CoverSub'),p('Systems Integration Backend Prototype','H2Custom'),Spacer(1,15),table([['PREPARED BY','COURSE'],['Gerald T. Cuario','IT Elective 4 - Systems Integration and Architecture 2'],['Instructor','John Vincent A. Dallego, MIT']],[175,308]),Spacer(1,28),p('NestJS / TypeORM / MySQL / JWT / React','H2Custom'),p('Updated November 28, 2026 / Asia/Taipei','SmallCustom'),Spacer(1,25),p('Submission links','H2Custom'),p('GitHub repository: https://github.com/loeri1/SmartShelf (public).'),p('Narrated video: PENDING - record, upload, and insert a tested sharing link.'),Spacer(1,20),p('Local implementation and automated API evidence are included. Live external services, manual browser/Postman verification, meaningful Git history, the narrated recording, and presentation remain student tasks.','SmallCustom'),PageBreak()]
story.append(p('Contents','H1Custom'))
toc=TableOfContents();toc.levelStyles=[ParagraphStyle('TOCEntryCustom',fontName='Body',fontSize=10,leading=16,textColor=INK,spaceBefore=4,leftIndent=0,firstLineIndent=0)]
story += [toc]

def markdown_section(text):
    lines=text.splitlines();i=0;pending=[]
    def flush():
        if pending:story.append(p(' '.join(pending)));pending.clear()
    while i<len(lines):
        line=lines[i].strip()
        if line.startswith('## '):
            flush();title=line[3:];story.extend([PageBreak(),heading(title)])
            if title.startswith('3. '):story.extend([Diagram('architecture'),Spacer(1,12)])
            if title.startswith('4. '):story.extend([Diagram('inventory'),p('Core inventory relationships. Arrows point from parent to child.','SmallCustom'),Diagram('operations'),Spacer(1,10)])
        elif line.startswith('### '):flush();story.append(p(line[4:],'H2Custom'))
        elif line.startswith('|'):
            flush();rows=[]
            while i<len(lines) and lines[i].strip().startswith('|'):
                row=[v.strip() for v in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r'[:\- ]+',v or '-') for v in row):rows.append(row)
                i+=1
            if rows:story.extend([table(rows,[270,71,71,71] if rows[0][0]=='Action' else None),Spacer(1,10)])
            continue
        elif line.startswith('- '):flush();story.append(p('- '+line[2:]))
        elif not line:flush()
        else:pending.append(line)
        i+=1
    flush()
project=(ROOT/'docs/PROJECT.md').read_text(encoding='utf8')
markdown_section(project[project.index('## 1. Project Overview'):])
story += [PageBreak(),heading('Appendix A. Complete endpoint inventory'),p('All paths below are relative to /api. M = manager, P = purchasing officer, C = clerk. All routes except login require a valid bearer JWT. POST returns 201 except login (200); other successful methods return 200. See API.md and openapi.json for DTO fields, query parameters, errors, and examples.')]
routes=json.loads((ROOT/'docs/endpoint-inventory.json').read_text())
story.append(table([['METHOD','PATH','ROLES','REQUEST DTO']]+[[r['method'],r['path'],'Public' if r['public'] else '/'.join({'manager':'M','purchasing':'P','clerk':'C'}[v] for v in r['roles']),r.get('body','-')] for r in routes],[49,205,57,172]))
story += [PageBreak(),heading('Appendix B. Entity data dictionary')]
dictionary=(ROOT/'docs/DATA-DICTIONARY.md').read_text()
markdown_section(dictionary[dictionary.index('Every domain table'):])
story += [PageBreak(),heading('Appendix C. Actual API evidence'),p('The following response excerpts are taken from the running application. They are rendered response evidence, not screenshots of Postman. Capture representative Postman screenshots during your own manual run and add them before submission.')]
examples=json.loads((ROOT/'docs/response-examples.json').read_text())
example=examples.get('products?limit=2',{})
if example:
    first=example.get('body',{}).get('items',[{}])[0]
    simple={k:first.get(k) for k in ['id','name','sku','barcode','cost','price','reorderThreshold','targetStock','active']}
    story.append(p('GET /api/products?limit=2 / HTTP '+str(example.get('status')),'H2Custom'))
    story.append(table([['FIELD','ACTUAL VALUE']]+[[k,str(v)] for k,v in simple.items()],[170,313]))
evidence=json.loads((ROOT/'docs/api-test-evidence.json').read_text())
story += [Spacer(1,18),p('Automated HTTP evidence','H2Custom'),p(f"Recorded {evidence['recordedAt']}. {evidence['requests']} method/path/status checks passed; additional parallel assertions tested competing sales. See api-test-evidence.json and VALIDATION.md for complete details and remaining verification gaps.")]
story.append(table([['METHOD','REQUEST','STATUS']]+[[r['method'],r['path'],str(r['status'])] for r in evidence['evidence'][:8]],[65,350,68]))
story += [PageBreak(),heading('Appendix D. Labs 03-06 alignment'),p('The following comparison preserves the original system and explains field mappings, safe extensions, and remaining student tasks. All five supplied documents were read, including the scanned diagrams.')]
alignment=(ROOT/'docs/LAB-ALIGNMENT.md').read_text(encoding='utf8')
markdown_section(alignment[alignment.index('## Brief lab-by-lab analysis'):].replace('## ','### '))
story += [PageBreak(),heading('Appendix E. Requirements recheck')]
audit=(ROOT/'docs/REQUIREMENTS-RECHECK.md').read_text(encoding='utf8')
markdown_section(audit[audit.index('The final-project guidelines'):].replace('## ','### '))

doc=Doc(str(OUT),pagesize=(595,842),leftMargin=56,rightMargin=56,topMargin=66,bottomMargin=58,title='SmartShelf - Final Project Documentation',author='Gerald T. Cuario')
doc.addPageTemplates([PageTemplate(id='standard',frames=Frame(56,58,483,718,id='body',leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0),onPage=chrome)])
doc.multiBuild(story)
print(f'Created {OUT}')

# Render every page for inspection and make a compact contact sheet.
import pymupdf as fitz
from PIL import Image,ImageOps,ImageDraw
preview=ROOT/'tmp/pdfs/final-documentation';preview.mkdir(parents=True,exist_ok=True)
pdf=fitz.open(OUT); thumbs=[]
for i,page in enumerate(pdf):
    pix=page.get_pixmap(matrix=fitz.Matrix(1.15,1.15));pix.save(preview/f'page-{i+1:02}.png')
    im=Image.open(preview/f'page-{i+1:02}.png').convert('RGB');im.thumbnail((238,337));tile=Image.new('RGB',(258,363),'#e5e8df');tile.paste(im,((258-im.width)//2,8));ImageDraw.Draw(tile).text((10,345),f'Page {i+1}',fill='#243a35');thumbs.append(tile)
for offset in range(0,len(thumbs),12):
    batch=thumbs[offset:offset+12];sheet=Image.new('RGB',(258*4,363*((len(batch)+3)//4)),'white')
    for j,im in enumerate(batch):sheet.paste(im,((j%4)*258,(j//4)*363))
    sheet.save(preview/f'contact-{offset//12+1}.png')
print(f'Rendered {len(pdf)} pages for visual QA.')
