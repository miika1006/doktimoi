# Words and numbers of every Word file: today, here, and as LibreOffice numbers them (`lo/`). Run it in work/office/word.
import json,re,os,collections
m=json.load(open('names.json'))
W=lambda t:re.findall(r'[^\W_]+',t.lower())
norm=lambda s:' '.join(re.sub(r'\[(?:\^e?|comment )-?\d+\]|[\\*|#_]','',s).split())
num=re.compile(r'^\s*((?:\d+\.)+\d*|\d+\)|[A-Za-zÄÖäö][.)]|[ivx]+[.)]|§ ?\d+|\d+ ?§)\s+(\S.{3,})')
T=collections.Counter(); lostex=[]; wrong=[]; F=collections.defaultdict(set); gain=[]
for k,name in m.items():
    a=open(f'today/{k}.txt',encoding='utf8').read(); b=open(f'own/{k}.txt',encoding='utf8').read()
    T['files']+=1
    A,B=collections.Counter(W(re.sub(r'https?://\S+','',a))),collections.Counter(W(b)); miss=[w for w in A if w not in B and len(w)>2]; more=[w for w in B if w not in A and len(w)>2]
    T['words today']+=len(A); T['missing in trial']+=len(miss); T['new in trial']+=len(more)
    if miss: lostex.append((name[:44],miss[:9]))
    if not os.path.exists(f'lo/{k}.txt'): continue
    T['files LibreOffice opened']+=1
    la=norm(a); lines=[norm(x) for x in b.splitlines()]; lb='\n'.join(lines)
    nb=open(f'lo/{k}.txt',encoding='utf8',errors='replace').read()
    for line in nb.splitlines():
        g=num.match(line)
        if not g: continue
        lab,rest=g[1],norm(g[2])[:36]
        if len(rest)<4 or (rest not in la): continue
        ia=la.find(rest); ta=(lab in la[max(0,ia-len(lab)-3):ia])
        # all places of the text count: the same text can stand in a table of contents too
        tb=any(lb[max(0,i.start()-len(lab)-3):i.start()].find(lab)>=0 for i in re.finditer(re.escape(rest),lb)); ta=ta or any(la[max(0,i.start()-len(lab)-3):i.start()].find(lab)>=0 for i in re.finditer(re.escape(rest),la))
        T['numbered lines']+=1; T['number right today']+=ta; T['number right in trial']+=tb
        if not ta: F['files with lost numbers today'].add(name)
        if not ta and tb: gain.append((name[:40],lab,rest))
        if not tb: F['files with wrong numbers in trial'].add(name); wrong.append((name[:40],lab,rest))
for k,v in T.items(): print(k,v)
print({k:len(v) for k,v in F.items()})
print('lost words:'); [print('  ',x) for x in lostex[:12]]
print('wrong numbers in trial:'); [print('  ',x) for x in wrong[:14]]
import random; random.seed(1); print('gained:'); [print('  ',x) for x in random.sample(gain,min(14,len(gain)))]
