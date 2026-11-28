from pathlib import Path
from html import escape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import fitz
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output/pdf/SmartShelf_Presentation_Speaking_Guide.pdf'
OUT.parent.mkdir(parents=True,exist_ok=True)
pdfmetrics.registerFont(TTFont('Guide',r'C:\Windows\Fonts\arial.ttf'))
pdfmetrics.registerFont(TTFont('GuideBold',r'C:\Windows\Fonts\arialbd.ttf'))
pdfmetrics.registerFontFamily('Guide',normal='Guide',bold='GuideBold',italic='Guide',boldItalic='GuideBold')
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='TitleG',fontName='GuideBold',fontSize=25,leading=30,textColor=colors.HexColor('#173e36'),spaceAfter=16))
styles.add(ParagraphStyle(name='HeadG',fontName='GuideBold',fontSize=15,leading=20,textColor=colors.HexColor('#173e36'),spaceBefore=14,spaceAfter=7))
styles.add(ParagraphStyle(name='BodyG',fontName='Guide',fontSize=12,leading=17,spaceAfter=9))
styles.add(ParagraphStyle(name='SayG',fontName='Guide',fontSize=13,leading=19,backColor=colors.HexColor('#edf4ee'),borderPadding=10,spaceBefore=7,spaceAfter=16))
styles.add(ParagraphStyle(name='CodeG',fontName='Courier',fontSize=10,leading=15,backColor=colors.HexColor('#f2f3f3'),borderPadding=8,spaceBefore=5,spaceAfter=14))
story=[]
section_number=0
def p(s,style='BodyG'):return Paragraph(s,styles[style])
def title(n,s,t):
    global section_number
    section_number+=1
    if story:story.append(PageBreak())
    story.extend([p(f'SMARTSHELF / SPEAKING GUIDE / {section_number} / 10','HeadG'),p(s,'TitleG'),p(t)])
def h(s):story.append(p(s,'HeadG'))
def body(s):story.append(p(s))
def say(s):story.append(p('<b>SAY:</b> '+s,'SayG'))
def code(s):story.append(p(escape(s).replace('\n','<br/>'),'CodeG'))
def table(rows,widths):
    t=Table([[p(str(c)) for c in row] for row in rows],colWidths=widths,hAlign='LEFT')
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e0ebe2')),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),4),('LINEBELOW',(0,0),(-1,-1),.4,colors.HexColor('#d5ddd7'))]))
    story.append(t)

exec((ROOT/'scripts/products-speaking-content.py').read_text(encoding='utf-8'))

def chrome(canvas,doc):
    canvas.setStrokeColor(colors.HexColor('#d5ddd7'));canvas.line(55,43,540,43)
    canvas.setFont('Guide',9);canvas.setFillColor(colors.HexColor('#596a60'))
    canvas.drawString(55,29,'SmartShelf | Practice guide - explain in your own words')
    canvas.drawRightString(540,29,str(doc.page))
doc=SimpleDocTemplate(str(OUT),pagesize=(595,842),leftMargin=55,rightMargin=55,topMargin=40,bottomMargin=58,title='SmartShelf Presentation Speaking Guide',author='Gerald T. Cuario')
doc.build(story,onFirstPage=chrome,onLaterPages=chrome)
pdf=fitz.open(OUT)
assert len(pdf)==10, f'Unexpected page overflow: {len(pdf)}'
preview=ROOT/'tmp/pdfs/speaking-guide';preview.mkdir(parents=True,exist_ok=True)
tiles=[]
for i,page in enumerate(pdf):
    page.get_pixmap(matrix=fitz.Matrix(1.2,1.2)).save(preview/f'page-{i+1}.png')
    for block in page.get_text('blocks'):
        assert block[0]>=40 and block[2]<=555 and block[3]<820, (i,block[:4])
    im=Image.open(preview/f'page-{i+1}.png').convert('RGB');im.thumbnail((298,421))
    tile=Image.new('RGB',(318,451),'#e6ebe7');tile.paste(im,(10,8));ImageDraw.Draw(tile).text((10,432),f'Page {i+1}',fill='black');tiles.append(tile)
sheet=Image.new('RGB',(318*4,451*3),'white')
for i,tile in enumerate(tiles):sheet.paste(tile,((i%4)*318,(i//4)*451))
sheet.save(preview/'contact.png')
print(f'Created and rendered {len(pdf)} pages: {OUT}')
