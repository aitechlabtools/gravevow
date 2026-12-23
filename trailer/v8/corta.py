# Corta una locución completa (un solo archivo) en las 15 frases del guion, usando los silencios, y comprueba cada una con el reconocedor.
# python3 corta.py locucion.mp3 carpeta_salida
import sys, os, subprocess, difflib, re, unicodedata, numpy as np, soundfile as sf
from asr import tr
K=['01','02','03','04a','04b','05','06a','06b','06c','07','08a','08b','08c','09','10']
T=['el bastion de ceniza dominaba bark hollow','hasta que una noche todo ardio','entre las cenizas quedo un juramento','dos supervivientes','y una verdad por descubrir','para encontrarla tendras que descender','explora','elige cada golpe','sobrevive','todo lo que encuentres puede cambiar tu destino','forja tu equipo','cumple tus encargos','reconstruye lo perdido','pero el tesoro no es tuyo','hasta que regreses con vida']
n=lambda s:re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip()
sim=lambda a,b:difflib.SequenceMatcher(None,n(a),b).ratio()
src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); subprocess.check_call(['ffmpeg','-y','-loglevel','error','-i',src,'-ac','1','-ar','44100','/tmp/loc.wav']); x,sr=sf.read('/tmp/loc.wav',dtype='float32')
h=int(.01*sr); e=np.array([np.sqrt((x[i:i+h]**2).mean()) for i in range(0,len(x)-h,h)]); th=max(.004,np.percentile(e,95)*.05); on=e>th; seg=[]; i=0
while i<len(on):
    if not on[i]: i+=1; continue
    j=i; q=0
    while j<len(on) and q<18: q=0 if on[j] else q+1; j+=1
    seg.append([i*h,(j-q)*h]); i=j
seg=[s for s in seg if s[1]-s[0]>.12*sr]; txt=[tr(x[a:b],sr) for a,b in seg]; print(len(seg),'trozos')
# Reparto: cada frase puede ser de 1 a 3 trozos seguidos (hay pausas dentro de una frase)
import functools
@functools.lru_cache(None)
def best(k,s):
    if k==len(K): return (0 if s==len(seg) else -9,())
    r=(-99,())
    for w in (1,2,3):
        if s+w>len(seg): break
        v,p=best(k+1,s+w); c=sim(' '.join(txt[s:s+w]),T[k])
        if c+v>r[0]: r=(c+v,((s,s+w),)+p)
    return r
v,p=best(0,0); assert len(p)==len(K),(v,txt)
for k,(a,b) in zip(K,p):
    i,j=max(0,seg[a][0]-int(.04*sr)),min(len(x),seg[b-1][1]+int(.22*sr)); y=x[i:j].copy(); m=int(.02*sr); y[:m]*=np.linspace(0,1,m); y[-4*m:]*=np.linspace(1,0,4*m); sf.write(f'{out}/{k}.wav',y,sr); print(k,round(len(y)/sr,2),round(sim(' '.join(txt[a:b]),T[K.index(k)]),2),' '.join(txt[a:b]))
