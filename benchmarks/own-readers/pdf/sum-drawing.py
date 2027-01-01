# Adds up the files that compare-drawing.mjs wrote (do0.json, do1.json, ...). Run it in work/pdf.
import json,glob,collections
R=[];K=collections.Counter()
for f in sorted(glob.glob('do?.json')):
    d=json.load(open(f)); R+=d['rows']; K.update(d['kinds'])
s=[r for r in R if 'f' in r]; print('pages',len(s),'skipped (fonts not embedded)',sum('skip' in r for r in R)); T=lambda k:sum(r[k] for r in s)
print('words',T('ref'),'own drawing read',T('own'),'today',T('js'),'draw ms own',T('ownMs'),'today',T('jsMs')); print(dict(K))
for r in sorted(s,key=lambda r:r['own']-r['js'])[:8]: print(r)
print('best for own:'); 
for r in sorted(s,key=lambda r:r['js']-r['own'])[:3]: print(r)
