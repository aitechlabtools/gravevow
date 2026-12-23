# Mezcla del tráiler v8: música original + locución + ambiente + los efectos propios del juego en su fotograma exacto.
import numpy as np, soundfile as sf, json, os
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
SR=44100; DUR=71.0; N=int(SR*DUR); r=np.random.default_rng(5); T8=os.environ.get('T8','/tmp/t9'); VO=os.environ.get('VO','/tmp/tts/tomas3')
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x,axis=0)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
tt=np.arange(N)/SR; fx=np.zeros((N,2),np.float32); gm=np.zeros((N,2),np.float32)
def put(b,x,t,g=1,pan=0):
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.3
    i=int(t*SR); e=min(N,i+len(x)); 
    if e>i: b[i:e]+=(x[:e-i]*g).astype(np.float32)
env=lambda *p:np.interp(tt,[a for a,_ in p],[b for _,b in p])[:,None]
nz=lambda n:r.normal(size=(n,2))
# Viento: tres bandas que respiran por separado
w=sum(bp(nz(N),a,b)*(.55+.45*np.sin(2*np.pi*tt*f+p))[:,None]*g for a,b,f,p,g in ((180,420,.13,0,1.),(420,900,.09,1.6,.55),(900,2200,.17,3,.16)))
fx+=.16*w*env((0,0),(.7,1),(3.8,1),(4.2,.25),(8,.2),(12,.3),(16,.45),(19.8,.5),(20.4,.12),(29,.08),(30,0),(61.6,0),(62.6,.95),(65.2,.8),(65.8,0),(71,0))
# Fuego: rumor grave y chasquidos
cr=np.zeros((N,2)); 
for k in r.uniform(3.9,40,1500):
    n=int(r.uniform(.002,.02)*SR); c=r.normal(size=n)*np.exp(-np.linspace(0,6,n))*r.exponential(.5); i=int(k*SR); p=r.uniform(.2,.8)
    if i+n<N: cr[i:i+n,0]+=c*(1-p); cr[i:i+n,1]+=c*p
fire=.5*bp(cr,900,7000)+.18*lp(nz(N),190)*(1+.4*np.sin(2*np.pi*tt*1.7)[:,None])+.03*bp(nz(N),400,1600)
fx+=fire*env((0,0),(3.95,0),(4.05,1.25),(7.8,1.),(11.2,.8),(11.9,0),(12.2,.1),(12.8,.55),(15.8,.5),(16.4,.12),(19.6,.1),(20,0),(37.95,0),(38,.9),(39.8,.8),(39.95,0),(71,0))
def whoosh(t,up,dn,g,a=300,b=3000):
    n=int((up+dn)*SR); x=np.linspace(-up,dn,n); e=np.where(x<0,np.exp(3.2*x/up),np.exp(-4*x/dn)); put(fx,bp(nz(n),a,b)*e[:,None],t-up,g)
whoosh(4,.5,1.2,.5,120,2600); whoosh(20,.7,.5,.22,200,1500); whoosh(38,.25,.4,.22,500,5000); whoosh(52,.9,.8,.45,200,4200); whoosh(58,1.0,1.4,.5,250,5200)
def step(t,g,p):
    n=int(.22*SR); e=np.exp(-np.linspace(0,14,n)); x=lp(r.normal(size=n),240)*e*3.2+bp(r.normal(size=n),1200,4200)*np.exp(-np.linspace(0,38,n))*.5; put(fx,x,t,g,p)
for k,t in enumerate((16.35,16.98,17.6,18.2,18.78,19.32)): step(t,.38+.03*k,(-.15,.15)[k%2])
def chain(t,g,p): # cadena que se mece a lo lejos
    for k in range(5): put(fx,smp('Percussion/BrakeDrum1_Hammer_v2_Sum.wav',2.6+.35*(k%3),.35),t+k*.07+r.uniform(0,.03),g*(1-.15*k)*r.uniform(.6,1),p)
def hum(t0,t1,g,fi=.6,fo=.4):
    n=int((t1-t0)*SR); t=np.arange(n)/SR; x=sum(a*np.sin(2*np.pi*f*t+p+.6*np.sin(2*np.pi*.31*t)) for f,a,p in ((55,1,0),(55.6,.8,1),(110.4,.55,2),(164.6,.3,.5),(220.8,.16,1),(331,.07,2))); pul=.72+.28*np.sin(2.6*(t+t0-48+14.3)-np.pi/2); sh=bp(r.normal(size=n),2600,5200)*.10*(pul-.3)
    e=np.clip(t/fi,0,1)*np.clip((t1-t0-t)/fo,0,1); x=(x*pul+sh)*e; put(fx,np.stack([x,np.roll(x,190)],1),t0,g)
hum(47.95,52.2,.068); hum(55.0,58.1,.05,1.2,.1)
# Efectos del juego (los mismos de src/game/audio.ts), colocados en el fotograma en que suenan
def tone(f,d,ty,g,sl=None,dl=0):
    n=int((d+.02)*SR); t=np.arange(n)/SR; fr=f*(sl/f)**np.clip(t/d,0,1) if sl else np.full(n,float(f)); ph=np.cumsum(fr)/SR; s={'sine':np.sin(2*np.pi*ph),'square':np.sign(np.sin(2*np.pi*ph)),'triangle':2*np.abs(2*(ph%1)-1)-1,'sawtooth':2*(ph%1)-1}[ty]; x=s*g*(1e-4/g)**np.clip(t/d,0,1); return dl,x
def noise(d,g,f,dl=0,ty='low'):
    n=int(d*SR); t=np.arange(n)/SR; x=sosfilt(butter(2,f,ty,fs=SR,output='sos'),r.uniform(-1,1,n))*g*(1e-4/g)**(t/d); return dl,x
S={'heal':lambda:[tone(f,.25,'sine',.1,None,i*.07) for i,f in enumerate((523,659,784))],'betray':lambda:[tone(98,.8,'sawtooth',.15,49),noise(.6,.2,500)],'step':lambda:[noise(.05,.05,600)],'hit':lambda:[noise(.12,.35,1400),tone(140,.12,'square',.12,60)],'crit':lambda:[noise(.18,.45,2400),tone(220,.2,'sawtooth',.15,50)],'miss':lambda:[noise(.15,.12,3000,0,'high')],'pickup':lambda:[tone(880,.08,'square',.06,1320)],'chest':lambda:[tone(180,.15,'square',.08,120)]+[tone(f,.2,'triangle',.08,None,.12+i*.06) for i,f in enumerate((784,988,1175))],'equip':lambda:[noise(.08,.15,2500),tone(440,.06,'square',.04)],'click':lambda:[tone(660,.04,'square',.04)],'victory':lambda:[tone(f,.35,'triangle',.12,None,i*.12) for i,f in enumerate((392,523,659,784))],'portal':lambda:[tone(110,1.2,'sine',.2,440),tone(220,1.2,'triangle',.08,880,.1)]}
S['coin']=S['pickup']; BO={'heal':1.5,'betray':1.6,'step':3.2,'click':1.5,'pickup':1.3,'equip':1.6,'victory':.75,'hit':1.1,'crit':1.1}
def segs(*l): # (toma, desde, hasta, segundo del montaje)
    for tk,a,b,t0 in l:
        inf=json.load(open(f'{T8}/{tk}/info.json'))
        for nme,f in inf['sfx']:
            if a<=f<b and nme in S:
                for dl,x in S[nme](): put(gm,x,t0+(f-a)/30+dl,BO.get(nme,1))
segs(('explora',5,275,20),('cofre',0,126,30),('cofre',143,257,30+126/30),('oficio',7,85,39.8),('mision',14,86,42.4),('bastion',18,74,44.8),('huida',2,40,52),('huida',76,218,52+38/30),('huida',218,280,58),('huida',293,351,58+62/30))
for dl,x in S['chest'](): put(gm,x,30+44/30+dl,1.2)
for dl,x in S['click'](): put(gm,x,58+62/30+dl,1.4)
# Golpes con más cuerpo: el metal de verdad por debajo del efecto del juego
V=os.environ.get('VSCO','/tmp/vsco')
def smp(f,q=1.,cut=None):
    x,_=sf.read(f'{V}/{f}',always_2d=True); x=x[:,:2]/np.abs(x).max(); 
    if q!=1: p=np.arange(int(len(x)/q)-2)*q; x=x[p.astype(int)]
    if cut: n=int(cut*SR); x=x[:n]*np.linspace(1,0,n)[:,None]
    return x
for nme,f in json.load(open(f'{T8}/explora/info.json'))['sfx']:
    if nme in('hit','crit') and 5<=f<275: put(fx,smp('Percussion/BrakeDrum1_Hammer_v2_Sum.wav',1.6,.5),20+(f-5)/30,.20 if nme=='crit' else .10); put(fx,smp('Percussion/BDrumNewhit_v6_rr1_Sum.wav',1.3,.5),20+(f-5)/30,.30)
def ir(rt,s):
    q=np.random.default_rng(s); n=int(SR*rt); t=np.arange(n)/SR; x=lp(q.normal(size=(n,2)),3800,1)*np.exp(-6.9*t/rt)[:,None]; return x/np.sqrt((x**2).sum(0))
def rev(x,h,w): return x+w*np.stack([fftconvolve(x[:,c],h[:,c])[:len(x)] for c in (0,1)],1)
chain(63.0,.035,-.5); chain(64.75,.028,.55)
n_=int(4*SR); put(fx,lp(nz(n_),75,3)*np.sin(np.linspace(0,np.pi,n_))[:,None]**1.2,62,1.5) # el fondo de la sala
hall=ir(2.0,3); fx=rev(fx,hall,.28); gm=rev(gm,hall,.10)
# Del montaje de 71 s al de 78: se quita el segundo 29–30 (victoria) y se abre un hueco de 8 s (alianza y traición)
M_=int(78*SR); XF=int(.12*SR)
def splice(x):
    o=np.zeros((M_,2)); s=lambda t:int(t*SR); y=x[:s(29)+XF].copy(); y[-XF:]*=np.linspace(1,0,XF)[:,None]; o[:len(y)]+=y
    y=x[s(30)-XF:].copy(); y[:XF]*=np.linspace(0,1,XF)[:,None]; o[s(37)-XF:s(37)-XF+len(y)]+=y[:M_-s(37)+XF]; return o
fx=splice(fx); gm=splice(gm); N=M_; tt=np.arange(N)/SR
# Ambiente de la escena nueva: vela y aire en la ilustración; en el juego, sus propios efectos
f2=np.zeros((N,2)); f2+=.16*bp(nz(N),180,700)*env((0,0),(28.9,0),(29.3,.3),(31.8,.3),(32.05,.06),(34.9,.06),(35,0),(78,0)); 
for k in r.uniform(29,32,46): n=int(r.uniform(.002,.012)*SR); put(f2,bp(r.normal(size=n)*np.exp(-np.linspace(0,6,n)),900,6000),k,.10*r.exponential(.6),-.5)
g2=np.zeros((N,2)); I2=json.load(open(f'{T8}/alianza/info.json'))['sfx']
for lo,hi,t0 in ((48,96,32),(122,164,32+48/30),(178,238,35)):
    for nme,f in I2:
        if lo<=f<hi and nme in S:
            for dl,x in S[nme](): put(g2,x,t0+(f-lo)/30+dl,BO.get(nme,1))
for dl,x in S['betray'](): put(g2,x,35+dl,1.6)
put(f2,smp('Percussion/BrakeDrum1_Hammer_v2_Sum.wav',2.1,.6),35+23/30,.12)
fx=fx+rev(f2,hall,.3); gm=gm+rev(g2,hall,.12)
# Locución
vo=np.zeros((N,2)); L=[('01',.75),('02',5.05),('03',8.65),('04a',12.75),('04b',14.7),('05',16.85),('06a',20.9),('06b',25.05),('06c',27.75),('05a',29.5),('05b',35.12),('07',38.6),('08a',45.45),('08b',49.75),('08c',52.75),('09',56.15),('10',62.55)]
times={}
for k,t in L:
    x,sr=sf.read(f'{VO}/{k}.wav'); x=hp(x,75); x=x/np.sqrt((x[np.abs(x)>.02]**2).mean())*.13; e=np.sqrt(lp(x**2,18,1).clip(0)); x=x*np.minimum(1,(.12/(e+1e-4))**.35); x=x+.16*bp(x,2500,5200)+.14*bp(x,80,170); n=int(.01*SR); x[:n]*=np.linspace(0,1,n); x[-n*4:]*=np.linspace(1,0,n*4); x=resample_poly(x,SR,sr) if sr!=SR else x; put(vo,x/1.3*1.414/1.0,t); times[k]=(t,t+len(x)/SR)
vo=rev(vo,ir(1.5,9),.13); json.dump(times,open('/tmp/v8/voz.json','w'))
mu=np.load('/tmp/v8/music.npy')[:N].astype(np.float64); mu/=1.4529
g=np.ones(N)
for a,b in times.values(): g=np.minimum(g,np.interp(tt,[a-.22,a-.02,b+.05,b+.6],[1,.50,.50,1]))
g=lp(np.r_[g,g[-1:]],8,1)[:N]; mu=mu*(.70*g)[:,None]; fd=.62+.38*g
mix=mu+fx*fd[:,None]*.9+gm*.95+vo*1.32; mix[-int(.6*SR):]*=np.linspace(1,0,int(.6*SR))[:,None]
db=lambda x:round(float(20*np.log10(np.sqrt((x**2).mean())+1e-9)),1)
for a in ((0,4),(4,8),(8,12),(12,16),(16,20),(20,29),(29,32),(32,35),(35,37),(37,45),(45,55),(55,59),(59,65),(65,69),(69,73),(73,78)): s=slice(int(a[0]*SR),int(a[1]*SR)); print(a,'mús',db(mu[s]),'amb',db(fx[s]),'juego',db(gm[s]),'voz',db(vo[s]),'pico',round(float(np.abs(mix[s]).max()),2))
m=np.abs(mix).max(); lim=.95; k=np.maximum(1,sosfiltfilt(butter(1,30,'low',fs=SR,output='sos'),np.maximum(1,np.abs(mix).max(1)/lim))); mix=np.tanh(mix/k[:,None]/1.05)*1.05
sf.write('/tmp/v8/mezcla.wav',mix/max(1,np.abs(mix).max())*.97,SR,subtype='PCM_24')
sv=(mu/np.maximum(g,.01)[:,None]+fx*.9+gm*.95); sf.write('/tmp/v8/sin_voz.wav',np.tanh(sv/np.abs(sv).max()*1.2)*.9,SR,subtype='PCM_24')
