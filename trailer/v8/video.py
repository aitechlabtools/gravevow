# Montaje de imagen del tráiler: 78 s a 30 fps. Un archivo por bloque y unión sin recodificar.
from ilus import *; from concurrent.futures import ProcessPoolExecutor
T8=os.environ.get('T8','/tmp/t9'); OUT='/tmp/v8/b'; os.makedirs(OUT,exist_ok=True)
G=lambda t,f:cv2.imread(f'{T8}/{t}/{f:05d}.jpg')
def mix(a,b,k): return cv2.addWeighted(a,1-k,b,k,0)
def flash(o,k,c): return cv2.addWeighted(o,1-k,np.full_like(o,c),k,0) if k>.004 else o
def I(n,t,D): return vig(sc(n).frame(t,D,t+int(n)*1.3))
def A():
    for i in range(600):
        t=i/30
        if t<4: o=mul(I('01',t,4),smooth(t/.8)); o=flash(o,max(0,(t-3.86)/.14)*.55,(60,150,255))
        elif t<7.8: o=I('02',t-4,4.2); o=flash(o,max(0,1-(t-4)/.5)**2*.9,(90,175,255))
        elif t<8.2: o=mix(I('02',t-4,4.2),I('03',t-7.8,4.2),smooth((t-7.8)/.4))
        elif t<12: o=mul(I('03',t-7.8,4.2),1-smooth((t-11.45)/.5))
        elif t<15.8: o=mul(I('05',t-12,4.2),smooth((t-12)/.6))
        elif t<16.2: o=mix(I('05',t-12,4.2),I('06',t-15.8,4.2),smooth((t-15.8)/.4))
        else: o=mul(I('06',t-15.8,4.2),1-smooth((t-19.35)/.62))
        yield o
def B(): # 9 s; la victoria se apaga hacia la escena de la alianza
    for i in range(270): yield mul(G('explora',5+i),smooth((i+1)/12)*(1-smooth((i-261)/8)))
def AL(): # la alianza: ilustración (3 s), trato (3 s) y traición (2 s), toma `alianza`
    al=[*range(48,96),*range(122,164)]; tr=[*range(178,238)]
    for i in range(240):
        t=i/30
        if i<90: o=mul(I('15',t+.2,3.3),smooth((i+1)/11)*(1-.92*smooth((t-2.78)/.2)))
        elif i<180: k=i-90; o=G('alianza',al[k]); o=mix(G('alianza',95),o,(k-47)/5) if 48<=k<52 else o; o=mul(o,.08+.92*smooth((k+1)/6))
        else: k=i-180; o=mul(flash(G('alianza',tr[k]),max(0,1-k/9)**2*.75,(30,20,150)),1-smooth((k-52)/8))
        yield o
def CC(): # el cofre y, fundiendo, el inventario ya abierto: ninguna ventana aparece dos veces
    for f in range(0,126): yield mul(G('cofre',f),smooth((f+1)/8))
    for i,f in enumerate(range(143,257)): yield mix(G('cofre',126+i),G('cofre',f),smooth((i+1)/7)) if i<6 else G('cofre',f)
def DD():
    for i in range(54): yield flash(I('12',i/30,1.8),max(0,1-i/6)*.35,(90,175,255))
    for f in range(7,85): yield G('oficio',f)
    for f in range(14,86): yield G('mision',f)
    for f in [*range(18,74),*range(100,140)]: yield G('bastion',f)
def E():
    for i in range(120): yield flash(mul(I('11',i/30,4),smooth((i+3)/9)),max(0,(i-109)/11)**1.5*.85,(235,130,190))
def FF():
    fs=[*range(2,40),*range(76,218),*range(218,280),*range(293,351)]
    for i,f in enumerate(fs):
        o=G('huida',f)
        if 242<=i<248: o=mix(G('huida',min(284,280+i-242)),o,smooth((i-241)/7)) # del resultado al botín, sin pasar por la pantalla vacía
        if 35<=i<41: a=G('huida',2+i); o=mix(a,G('huida',76+i-38),(i-34)/7)
        o=flash(o,max(0,1-i/10)**2*.85,(235,130,190)); o=flash(o,max(0,(i-172)/8)**1.5*.7 if i<180 else max(0,1-(i-180)/9)**2*.7,(235,150,200)); yield o
def GG():
    for i in range(120): t=i/30; yield mul(I('14',t,4),smooth(t/.9)*(1-smooth((t-3.0)/.65)))
def HH():
    c=cv2.imread('/tmp/v8/cierre.png').astype(np.float32); r=rs(1).normal(0,.55,(H,W,1)).astype(np.float32); c=np.clip(c+r,0,255).astype(np.uint8)
    for i in range(150): yield mul(c,smooth((i+2)/7))
B_={'a':(A,600),'b':(B,270),'i':(AL,240),'c':(CC,240),'d':(DD,300),'e':(E,120),'f':(FF,300),'g':(GG,120),'h':(HH,150)}
def run(k):
    cv2.setNumThreads(1); g,n=B_[k]; p=enc(f'{OUT}/{k}.tmp.mp4'); c=0
    for o in g(): assert o is not None and o.shape==(H,W,3),(k,c); p.stdin.write(o.tobytes()); c+=1
    p.stdin.close(); assert p.wait()==0 and c==n,(k,c,n); os.rename(f'{OUT}/{k}.tmp.mp4',f'{OUT}/{k}.mp4'); print('bloque',k,c,flush=True)
if __name__=='__main__':
    ks=sys.argv[1] if len(sys.argv)>1 else 'afdbicegh'
    import multiprocessing as mp
    with ProcessPoolExecutor(2,mp_context=mp.get_context('spawn')) as ex: list(ex.map(run,ks))
    open(f'{OUT}/l.txt','w').write(''.join(f"file '{OUT}/{k}.mp4'\n" for k in 'abicdefgh')); subprocess.check_call(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',f'{OUT}/l.txt','-c','copy','/tmp/v8/mudo.mp4']); print('LISTO')
