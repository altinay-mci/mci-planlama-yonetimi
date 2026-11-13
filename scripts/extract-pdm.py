"""Read saved Excel values/formulas without editing or recalculating the workbook."""
import hashlib,json,re,sys,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
source=Path(sys.argv[1]); output=Path(sys.argv[2]); ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
def col_index(address):
    result=0
    for ch in re.match(r'[A-Z]+',address)[0]: result=result*26+ord(ch)-64
    return result-1
with zipfile.ZipFile(source) as z:
    strings=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        strings=[''.join(si.itertext()) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si',ns)]
    rels={r.attrib['Id']:r.attrib['Target'] for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    sheets=[]
    for s in ET.fromstring(z.read('xl/workbook.xml')).findall('m:sheets/m:sheet',ns):
        target=rels[s.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id']]
        path=target.lstrip('/') if target.startswith('/') else 'xl/'+target
        records=[]; headers=[]; excluded=[]
        for row in ET.fromstring(z.read(path)).findall('m:sheetData/m:row',ns):
            values=[None]*41; formulas={}
            for c in row.findall('m:c',ns):
                idx=col_index(c.attrib['r'])
                if idx>=41:continue
                t=c.attrib.get('t'); v=c.find('m:v',ns)
                value=v.text if v is not None else None
                if t=='s' and value is not None:value=strings[int(value)]
                elif t=='inlineStr':value=''.join(c.find('m:is',ns).itertext())
                values[idx]=value
                f=c.find('m:f',ns)
                if f is not None:formulas[c.attrib['r']]=f.text or ''
            code=(values[0] or '').strip()
            if re.fullmatch(r'\d[\d.,]{9,}(?:-(?:ICA|ICAR|ICR))?',code,re.I):records.append({'row':int(row.attrib['r']),'values':values,'formulas':formulas})
            elif int(row.attrib['r'])<=3:headers.append({'row':row.attrib['r'],'values':values})
            elif code:excluded.append({'row':row.attrib['r'],'code':code})
        sheets.append({'name':s.attrib['name'],'records':records,'headers':headers,'excluded':excluded})
result={'sourcePath':str(source.resolve()),'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'sheets':sheets}
output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(result,ensure_ascii=False),encoding='utf-8')
print(json.dumps({'sha256':result['sha256'],'total':sum(len(s['records']) for s in sheets),'sheets':[{'name':s['name'],'count':len(s['records']),'headers':s['headers'][:1],'sample':s['records'][:1],'excluded':s['excluded']} for s in sheets]},ensure_ascii=False))
