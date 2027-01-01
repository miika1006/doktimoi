# The fax pictures against libtiff, bit for bit. Run it in work/pictures.
import glob,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None; n=same=0; bad=[]
for f in sorted(glob.glob('fax/*.tif')):
    try: im=Image.open(f); im.load()
    except Exception as e: bad.append((f,str(e))); continue
    x=np.packbits(~np.asarray(im.convert('1')),axis=1); y=np.frombuffer(open(f[:-4]+'.raw','rb').read(),'uint8'); n+=1
    if x.size==y.size and (x.reshape(-1)==y).all(): same+=1
    else: bad.append((f,im.size,x.size,y.size,int((x.reshape(-1)!=y[:x.size]).sum()) if y.size>=x.size else ''))
print(n,'decoded by libtiff,',same,'exactly the same'); print(*bad[:6],sep='\n')
