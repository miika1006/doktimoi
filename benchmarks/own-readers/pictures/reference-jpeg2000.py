# Decodes the JPEG 2000 files with OpenJPEG for compare-jpeg2000.mjs. Run it in work/pictures.
import sys,glob,json,time
from PIL import Image
import numpy as np
r={}; t=0
for d in ('jp2','jp2v'):
    for f in sorted(glob.glob(d+'/*.jp2')):
        a=time.time()
        try: im=Image.open(f); im.load()
        except Exception as e: r[f]=str(e); continue
        t+=time.time()-a; m=im.mode
        if m in ('I;16','I'): x=(np.asarray(im).astype(int)>>8).astype('uint8')
        else: x=np.asarray(im)
        open(f+'.raw','wb').write(x.tobytes()); r[f]=[im.width,im.height,1 if x.ndim==2 else x.shape[2],m]
json.dump(r,open('jpxref.json','w')); print(len(r),'read by OpenJPEG in',round(t*1000),'ms')
