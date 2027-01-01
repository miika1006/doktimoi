# Writes JPEG 2000 files in every order and both filters. Argument: a folder of page pictures. Run it in work/pictures.
import sys
import glob,os,random
from PIL import Image
random.seed(3); src=sorted(glob.glob(sys.argv[1]+'/*'))[:3]
os.makedirs('jp2v',exist_ok=True); k=0
for s in src:
    im=Image.open(s).convert('RGB'); im=im.crop((0,0,min(700,im.width),min(515,im.height)))
    for prog in ['LRCP','RLCP','RPCL','PCRL','CPRL']:
        for irr in (False,True):
            o=dict(progression=prog,irreversible=irr,num_resolutions=random.choice([1,3,6]),codeblock_size=random.choice([(64,64),(32,32),(16,64)]),mct=random.choice([0,1]))
            if random.random()<.6: o['precinct_size']=random.choice([(128,128),(256,256)])
            if random.random()<.6: o['tile_size']=random.choice([(256,200),(301,333)])
            if random.random()<.4: o['quality_mode']='rates'; o['quality_layers']=[40,20,8]
            x=im if random.random()<.7 else im.convert('L')
            if x.mode=='L': o['mct']=0
            x.save(f'jp2v/{k:02}-{prog}-{"97" if irr else "53"}.jp2',**o); k+=1
print(k,'variants')
