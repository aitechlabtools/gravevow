# Busca parpadeos en una toma (carpeta de .jpg) o en un vídeo: zonas que cambian en un fotograma y vuelven atrás al siguiente (A-B-A).
# python3 parpadeos.py /tmp/t8/cofre   |   python3 parpadeos.py sale/Gravevow_trailer_master_1080p.mp4
import cv2, sys, os, numpy as np
def frames(p):
    if os.path.isdir(p):
        for f in sorted(x for x in os.listdir(p) if x.endswith('.jpg')): yield cv2.imread(f'{p}/{f}',0)
    else:
        v=cv2.VideoCapture(p)
        while True:
            ok,f=v.read()
            if not ok: return
            yield cv2.cvtColor(f,cv2.COLOR_BGR2GRAY)
def scan(p,th=12,area=.003):
    # Mira grupos de 1 a 4 fotogramas que se apartan de lo de antes y lo de después, siendo iguales entre sí estos dos
    F=[cv2.resize(f,(480,270),interpolation=cv2.INTER_AREA) for f in frames(p)]; out=[]
    for i in range(1,len(F)):
        for w in (1,2,3,4):
            if i+w>=len(F): break
            a,b,c=F[i-1],F[i+w//2],F[i+w]; go=cv2.absdiff(a,b)>th; back=cv2.absdiff(a,c)<=th//2; k=float((go&back).mean())
            if k>area: out.append((i,w,round(k*100,1))); break
    return len(F),out
if __name__=='__main__':
    for p in sys.argv[1:]: n,o=scan(p); print(os.path.basename(p),n,'fotogramas;',len(o),'sospechosos',o[:30])
