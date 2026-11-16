import sys,gzip,xml.etree.ElementTree as ET,json,re,collections
words=json.load(open('data/vocab_combined.json'))
root=ET.fromstring(gzip.open(sys.argv[1],'rb').read())
entries=collections.defaultdict(list)
for e in root.findall('entry'):
 ks=[x.text for x in e.findall('k_ele/keb')];rs=[x.text for x in e.findall('r_ele/reb')]
 for k in set(ks+rs):entries[k].append(e)
failed=[];matched=[]
for w in words:
 word=w['word'];reading=w['reading'];hits=[]
 for e in entries.get(word,[]):
  for r in e.findall('r_ele'):
   restrictions=[x.text for x in r.findall('re_restr')]
   if r.findtext('reb')==reading and (not restrictions or word in restrictions):hits.append(e)
 if hits:matched.append(w['id'])
 else:failed.append({**w,'dictionary_readings':list(dict.fromkeys(r.text for e in entries.get(word,[]) for r in e.findall('r_ele/reb')))})

def forms(text):
    out=set()
    for part in re.split('[;、]',text):
        part=part.strip().replace('～','').replace('〜','')
        out.add(re.sub(r'\s*[（(].*?[）)]','',part).strip())
        out.add(re.sub(r'[（）()\s]','',part))
    return out
normalized=[];unresolved=[]
for w in failed:
    found=False
    for k in forms(w['word']):
        for r in forms(w['reading']):
            pairs=[(k,r)]
            if k.endswith('する') and r.endswith('する'):pairs.append((k[:-2],r[:-2]))
            if k==r and k.endswith('と'):pairs.append((k[:-1],r[:-1]))
            for a,b in pairs:
                for e in entries.get(a,[]):
                    for relem in e.findall('r_ele'):
                        restrictions=[x.text for x in relem.findall('re_restr')]
                        if relem.findtext('reb')==b and (not restrictions or a in restrictions):found=True
    (normalized if found else unresolved).append(w)
print(json.dumps({'total':len(words),'exact_pairs':len(matched),'normalized_entries':len(normalized),'unresolved':unresolved},ensure_ascii=False,indent=2))
