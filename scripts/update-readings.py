"""Rebuild alternate-reading safeguards from an official JMdict_e.gz snapshot."""
import sys,gzip,json,re,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(__file__).resolve().parent.parent
words=json.loads((root/'data/vocab_combined.json').read_text())
byword={w['word']:[] for w in words}
for e in ET.fromstring(gzip.open(sys.argv[1],'rb').read()).findall('entry'):
    for k in e.findall('k_ele/keb'):
        if k.text not in byword:continue
        for r in e.findall('r_ele'):
            restrictions=[x.text for x in r.findall('re_restr')]
            if not restrictions or k.text in restrictions:byword[k.text].append(r.findtext('reb'))
result={}
for w in words:
    readings=set(byword.get(w['word'],[]))-{w['reading']}
    if readings and re.fullmatch('[ぁ-ゖー]+',w['reading']) and re.search('[\u3400-\u9fff]',w['word']):result[w['id']]=sorted(readings)
(root/'data/alternate-readings.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(f'Updated alternate readings for {len(result)} entries. Run npm run build and npm test.')
