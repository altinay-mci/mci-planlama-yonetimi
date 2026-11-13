"""Merge artifact-authored corrections into the source package, retaining unrelated XML verbatim."""
import copy,hashlib,json,re,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
root=Path.cwd();backup=root/'.local/backups/Product Data Management.before-diameter-20261108.xlsx'
authored=root/'.local/sheet-edit/artifact-edited.xlsx';output=root/'outputs/pdm-diameter-20261108/Product Data Management.xlsx'
edits=json.loads((root/'.local/sheet-edit/edits.json').read_text(encoding='utf-8'))
ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
with zipfile.ZipFile(authored) as art:
    shared=[]
    if 'xl/sharedStrings.xml' in art.namelist():shared=[''.join(x.itertext()) for x in ET.fromstring(art.read('xl/sharedStrings.xml')).findall('m:si',ns)]
    cells={c.attrib['r']:c for c in ET.fromstring(art.read('xl/worksheets/sheet1.xml')).findall('.//m:sheetData/m:row/m:c',ns)}
    def value(addr):
        c=cells[addr];v=c.find('m:v',ns)
        if c.attrib.get('t')=='inlineStr':return ''.join(c.find('m:is',ns).itertext())
        if c.attrib.get('t')=='s':return shared[int(v.text)]
        return v.text if v is not None else None
    for edit in edits:
        assert value('D'+str(edit['row']))==edit['diameter']
        assert value('E'+str(edit['row']))==edit['order']
with zipfile.ZipFile(backup) as original:
    name='xl/worksheets/sheet1.xml';before=original.read(name).decode('utf-8');after=before;changed=set()
    for edit in edits:
        for column,new_value in [('D',edit['diameter']),('E',edit['order'])]:
            addr=f'{column}{edit["row"]}'
            pattern=r'(<c\b[^>]*\br="'+addr+r'"[^>]*>)(.*?)(</c>)'
            matches=list(re.finditer(pattern,after,re.S));assert len(matches)==1,addr
            match=matches[0];opening,inner,ending=match.groups()
            formula=re.search(r'<f\b[^>]*>.*?</f>|<f\b[^>]*/>',inner,re.S)
            opening=re.sub(r'\s+t="[^"]*"','',opening)
            if formula:
                opening=opening[:-1]+' t="str">';inner=formula.group(0)+'<v>'+new_value+'</v>'
            else:
                opening=opening[:-1]+' t="inlineStr">';inner='<is><t>'+new_value+'</t></is>'
            after=after[:match.start()]+opening+inner+ending+after[match.end():];changed.add(addr)
        addr='Y'+str(edit['row'])
        pattern=r'(<c\b[^>]*\br="'+addr+r'"[^>]*>)(.*?)(</c>)';match=re.search(pattern,after,re.S)
        if match and '2,5.000' in match.group(2):
            inner=match.group(2).replace('2,5.000','2.500')
            after=after[:match.start()]+match.group(1)+inner+match.group(3)+after[match.end():];changed.add(addr)
    cell_pattern=r'<c\b[^>]*\br="([A-Z]+\d+)"[^>]*>.*?</c>|<c\b[^>]*\br="([A-Z]+\d+)"[^>]*/>'
    old_cells={(m.group(1)or m.group(2)):m.group(0) for m in re.finditer(cell_pattern,before,re.S)}
    new_cells={(m.group(1)or m.group(2)):m.group(0) for m in re.finditer(cell_pattern,after,re.S)}
    assert old_cells.keys()==new_cells.keys()
    actual={addr for addr in old_cells if old_cells[addr]!=new_cells[addr]};assert actual==changed,(actual^changed)
    for addr in changed:
        assert re.findall(r'\bs="[^"]*"',old_cells[addr].split('>')[0])==re.findall(r'\bs="[^"]*"',new_cells[addr].split('>')[0])
    assert len(edits)==49 and len(changed)==100,(len(edits),len(changed))
    with zipfile.ZipFile(output,'w') as dest:
        for info in original.infolist():dest.writestr(copy.copy(info),after.encode('utf-8') if info.filename==name else original.read(info.filename))
    with zipfile.ZipFile(output) as check:
        assert check.testzip() is None
        assert check.namelist()==original.namelist()
        assert [n for n in original.namelist() if original.read(n)!=check.read(n)]==[name]
result={'rows':49,'diameterCells':49,'orderCells':49,'lookupFormulaCells':2,'changedCells':sorted(changed),'beforeHash':hashlib.sha256(backup.read_bytes()).hexdigest(),'afterHash':hashlib.sha256(output.read_bytes()).hexdigest(),'outputPath':str(output)}
(root/'.local/pdm-diameter-staged.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in result.items() if k!='changedCells'},ensure_ascii=False))
