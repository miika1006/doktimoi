# Writes PNG, GIF, BMP, TIFF and WebP files of many kinds. Argument: a folder of page pictures. Run it in work/pictures.
import sys
import glob,io,json
from PIL import Image
src=Image.open(sorted(glob.glob(sys.argv[1]+'/*'))[2]).convert('RGB').crop((0,0,601,433)); r={}; k=0
def put(im,ext,**o):
    global k
    f=f's/{k:02}.{ext}'; im.save(f,**o); k+=1; r[f]=' '.join([im.mode]+[f'{a}={b}' for a,b in o.items()])
for m in ('1','L','P','RGB','RGBA','LA','I;16'):
    im=src.convert('L').convert('I').point(lambda v:v*257).convert('I;16') if m=='I;16' else src.convert(m)
    put(im,'png',optimize=m=='P')
for b in (1,2,4): put(src.quantize(1<<b),'png',bits=b)
put(src.quantize(16),'png',bits=4,transparency=3)
for i in (0,1): put(src.convert('P'),'gif',interlace=i)
put(src.quantize(8),'gif',transparency=2)
for m in ('1','L','P','RGB','RGBA'): put(src.convert(m),'bmp')
for c in ('raw','tiff_lzw','tiff_adobe_deflate','packbits'):
    for m in ('1','L','P','RGB','RGBA','CMYK'): put(src.convert(m),'tif',compression=c)
for c in ('group3','group4','tiff_ccitt'): put(src.convert('1'),'tif',compression=c)
for m in ('L','RGB','RGBA'):
    for o in ({'quality':10},{'quality':80},{'quality':95,'method':6},{'lossless':True}): put(src.convert(m),'webp',**o)
put(src.quantize(16).convert('RGB'),'webp',lossless=True); put(src.resize((86,48)),'webp',quality=75)
put(src,'tif',compression='jpeg'); put(src.convert('L'),'tif',compression='jpeg'); put(src,'tif',compression='tiff_lzw',tiffinfo={317:2}); put(src,'tif',compression='tiff_adobe_deflate',tiffinfo={317:2}); put(src.convert('1'),'tif',compression='group3',tiffinfo={292:1})
for f in r: im=Image.open(f); im.load(); open(f+'.raw','wb').write(im.convert('RGBA').tobytes()); r[f]+=f' {im.width} {im.height}'
json.dump(r,open('s.json','w')); print(len(r),'files')
