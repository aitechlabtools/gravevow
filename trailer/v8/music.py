# Música original del tráiler v8 (23/12). Re menor, 120 ppm (los cortes caen a tiempo). Instrumentos: VSCO 2 Community Edition (CC0).
import numpy as np, soundfile as sf, re, os, sys, zlib
from scipy.signal import fftconvolve, resample, butter, sosfilt
V=os.environ.get('VSCO','/tmp/vsco'); SR=44100; DUR=80.0; ON=True; N=int(SR*DUR); rng=np.random.default_rng(8)
class Inst:
    def __init__(s,sfz,rel=.35,tune=0):
        s.tune=tune
        s.r=[]; s.rel=rel; s.c={}; path=''; cur=None; grp={}; t=open(f'{V}/{sfz}.sfz',encoding='utf8',errors='ignore').read(); mode=''
        for line in t.splitlines():
            line=line.split('//')[0].strip()
            for tag in re.findall(r'<(\w+)>',line):
                mode=tag
                if tag=='region': cur=dict(grp); s.r.append(cur)
                if tag=='group': grp={}
            line=re.sub(r'<\w+>','',line).strip()
            for k,v in re.findall(r'(\w+)=(.*?)(?=\s+\w+=|$)',line):
                v=v.strip()
                if k=='default_path': path=v.replace('\\','/')
                elif mode=='region': cur[k]=v
                elif mode=='group': grp[k]=v
        s.r=[r for r in s.r if 'sample' in r]
        for r in s.r: r['f']=f"{V}/{path}{r['sample']}".replace('\\','/'); r['kc']=int(r.get('pitch_keycenter',r.get('key',60))); r['lk']=int(r.get('lokey',r['kc'])); r['hk']=int(r.get('hikey',r['kc'])); r['lv']=int(r.get('lovel',0)); r['hv']=int(r.get('hivel',127))
        s.r=[r for r in s.r if os.path.exists(r['f'])]; assert s.r,sfz
    def get(s,m,vel):
        c=[r for r in s.r if r['lv']<=vel<=r['hv']] or s.r; d=min(max(0,r['lk']-m,m-r['hk'])*10+abs(r['kc']-m) for r in c); c=[r for r in c if max(0,r['lk']-m,m-r['hk'])*10+abs(r['kc']-m)==d]; r=c[rng.integers(len(c))]; k=(r['f'],m-r['kc'])
        if k not in s.c:
            x,sr=sf.read(r['f'],dtype='float32',always_2d=True); x=x[:,:2] if x.shape[1]>1 else np.repeat(x,2,1); x=x[:int(sr*14)]
            e=np.abs(x).max(1); on=np.argmax(e>e.max()*.06); x=x[max(0,on-int(.004*sr)):]; q=2**((m-r['kc']+s.tune)/12)
            if q!=1: n=int(len(x)/q); p=np.arange(n)*q; i=p.astype(int); f=(p-i)[:,None]; i=np.minimum(i,len(x)-2); x=x[i]*(1-f)+x[i+1]*f
            b=x[:int(.6*sr)]; x=x/(np.sqrt((b**2).mean())+1e-6)*.09; s.c[k]=x.astype(np.float32)
        return s.c[k]
bus={}
def B(n): return bus.setdefault(n,np.zeros((N,2),np.float32))
# La partitura está escrita sobre el montaje de 71 s. Al montaje nuevo: hasta el 29, igual; el 29–30 se quita (la victoria dura un segundo menos) y desde el 30, 7 s más tarde (alianza y traición)
def sh(t): return t if not ON or t<28.99 else None if t<29.99 else t+7
def play(b,ins,m,t,d,vel=80,g=1.,pan=0,att=.0,hum=.007):
    if ON and 20<=t<28.99: d=min(d,29.05-t)
    dt=rng.normal(0,hum); t=sh(t)
    if t is None: return
    t=max(0,t+dt); x=ins.get(int(m),int(vel)); n=min(len(x),int((d+ins.rel)*SR)); x=x[:n].copy(); r=min(n,int(ins.rel*SR)); 
    if n<len(ins.get(int(m),int(vel))) or True: x[-r:]*=np.linspace(1,0,r)[:,None]**1.6
    if att>0: a=min(n,int(att*SR)); x[:a]*=(np.linspace(0,1,a)**1.5)[:,None]
    x*=g*(vel/90)**1.4*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)],np.float32)*1.2; i=int(t*SR); e=min(N,i+n)
    if e>i: B(b)[i:e]+=x[:e-i]
def long(b,ins,m,t,d,vel=70,g=1.,pan=0,att=.25,cre=None):
    # Notas largas con crescendo opcional
    x0=B(b).copy() if cre else None; play(b,ins,m,t,d,vel,g,pan,att,.015)
    t=sh(t)
    if cre and t is not None: i,e=int(t*SR),min(N,int((t+d+ins.rel)*SR)); dlt=B(b)[i:e]-x0[i:e]; B(b)[i:e]=x0[i:e]+dlt*np.interp(np.arange(e-i)/SR,[0,d],cre)[:,None]
def one(b,f,t,g=1.,pan=0,q=1.,end=None,fade=.5,rev=False,cut=None,raw=False):
    t=t if raw else sh(t)
    if t is None: return
    x,sr=sf.read(f'{V}/{f}',dtype='float32',always_2d=True); x=x[:,:2] if x.shape[1]>1 else np.repeat(x,2,1)
    if q!=1: p=np.arange(int(len(x)/q)-2)*q; x=x[p.astype(int)]
    x=x/np.abs(x).max()*.7
    if rev: x=x[::-1]
    if cut: x=x[int(cut*SR):]
    if end: n=int(end*SR); x=x[:n]; k=min(len(x),int(fade*SR)); x[-k:]*=np.linspace(1,0,k)[:,None]
    x=x*g*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)],np.float32)*1.3; i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    e=min(N,i+len(x)); B(b)[i:e]+=x[:e-i]
vc=Inst('CelloEnsSusVib',.5); vcq=vc; vcs=Inst('CelloEnsSpic',.12); vct=Inst('CelloEnsTrem',.5); cb=Inst('ContrabassSusVB',.6); cbs=Inst('ContrabassSpic',.15); cbp=Inst('ContrabassPizz',.4)
va=Inst('ViolaEnsSusVib',.5); vas=Inst('ViolaEnsSpic',.1); vn=Inst('ViolinEnsSusVib',.5); vns=Inst('ViolinEnsSpic',.1); vnt=Inst('ViolinEnsTrem',.6); vcp=Inst('CelloEnsPizz',.3)
hn=Inst('FHornSus',.4); tb=Inst('TromboneSus',.35); tu=Inst('TubaSus',.4,.33); fl=Inst('FluteSusVib',.4); hp=Inst('Harp',1.6); tm=Inst('Timpani',1.2,.5); bl=Inst('TubularBells',3.5)
D1,A1,D2,F2,G2,A2,Bb2,C3,D3,E3,F3,G3,A3,Bb3,C4,D4,E4,F4,G4,A4,Bb4,C5,D5,E5,F5,A5=26,33,38,41,43,45,46,48,50,52,53,55,57,58,60,62,64,65,67,69,70,72,74,76,77,81
bd=lambda t,g=1.: one('perc',f'Percussion/BDrumNewhit_v{7 if g>.75 else 5}_rr{1+int(rng.integers(2))}_Sum.wav',t,g*.85)
def swell(t,g,kind='Median'): # platillo que crece y termina justo en t
    f=f'Percussion/susCymb1-cresc-{kind}_v1.wav'; x,_=sf.read(f'{V}/{f}',dtype='float32',always_2d=True); e=np.abs(x).max(1); pk=np.argmax(e)/SR; st=sh(t)-min(pk,3.2); one('perc',f,st,g,.15,1,min(pk,3.2)+1.6,1.4,cut=pk-min(pk,3.2),raw=True)
# ── I · La caída (0–12): íntimo, violonchelo solo
long('low',cb,D1,0,6,45,.8,.2,1.6); long('str',vc,D2,.2,4,42,.6,-.1,1.4)
for m,t,d,v in [(A2,.9,1.3,56),(D3,2.1,.75,60),(C3,2.8,.45,56),(A2,3.2,.7,52)]: long('solo',vc,m,t,d,v,1.0,-.15,.12)
for t in (.6,2.6): play('far',bl,D4,t,3.2,60,.42,.35)
bd(4,1.0); play('perc',tm,D2,4,2.6,112,1.1); one('perc','Percussion/gongHit_mf.wav',4,.55,-.1,1,5,3); swell(4,.35,'Short')
for m,p in ((D2,-.2),(A2,.1)): long('str',vct,m,4,3.9,70,.7,p,.2,(1,.55))
long('low',cb,D1,4,4,80,.95,.2,.05); long('low',cb,Inst and 34,6,2,66,.7,.2,.3)
for m in (F4,Bb4-12): long('high',vnt,m,5.2,2.8,48,.42,-.3,.8,(.4,1))
# 8–12: el juramento
long('low',cb,31,8,2.0,58,.8,.2,.4); long('low',cb,33,10,1.35,60,.8,.2,.3)
for m,t,d,v in [(D3,8.0,1.1,66),(E3,9.0,.5,62),(F3,9.5,.55,68),(E3,10.0,1.25,66)]: long('solo',vc,m,t,d,v,1.05,-.15,.1)
for m in (Bb3-12,G3-12): long('str',va,m,8,2,46,.42,.25,.7)
for m in (A3-12,E3): long('str',va,m,10,1.3,46,.4,.25,.4)
# ── 12–16: los supervivientes, nota de esperanza
for t0,ch,b in ((12.2,(F3,A3,C4),29),(14.2,(D3,G3,Bb3),31)):
    long('low',cb,b,t0,1.9,48,.7,.2,.5)
    for k,m in enumerate(ch): long('str',va if k else vc,m,t0,2.0,50,.42,-.3+.3*k,.6)
for k,m in enumerate((F2+12,C4,F4,A4,C5,A4,F4,C4)): play('harp',hp,m,12.25+k*.25,1.6,58,.75,.3)
for k,m in enumerate((G2+12,Bb3,D4,G4,Bb4,G4,D4,Bb3)): play('harp',hp,m,14.25+k*.25,1.5,58,.72,.3)
for m,t,d in ((C5,13.0,.9),(D5,13.9,.45),(A4,14.3,1.4)): long('wind',fl,m,t,d,58,.42,.2,.14)
# ── 16–20: descender. Latido que crece
for k in range(8):
    t=16+k*.5; play('perc',tm,D2,t,.4,58+k*5,.5+.04*k); play('low',cbp,D2 if k%4<3 else C3-12,t,.4,76,.9,.2)
    if k%2==0: play('perc',tm,D2,t+.17,.3,44+k*4,.4)
for m,c in ((D3,(.3,1)),(A3,(.3,1)),(D4,(.2,1.1))): long('str',vct if m<A3 else vnt,m,16,3.9,64,.5,-.1,1,c)
long('brass',hn,D3,17.8,2.1,62,.5,.3,.9,(.3,1)); swell(20,.75,'Long')
# ── Motor rítmico del juego
OST=[0,0,3,0,5,0,3,2]
def engine(t0,bars,roots,vel=84,g=1.,off=True,six=False):
    for b in range(bars):
        r=roots[b%len(roots)]
        for k in range(8):
            t=t0+b*2+k*.25; iv=OST[k]; iv=iv if r in (D2,G2) else [0,0,4,0,7,0,4,2][k]
            play('ost',vcs,r+iv,t,.2,vel+(12 if k%4==0 else 0)+rng.integers(-4,5),.62*g,-.2)
            if k%2==0: play('ost',cbs,r-12 if r-12>=28 else r,t,.3,vel+(12 if k%4==0 else 0),.72*g,.2)
            if off and k%2==1: play('ost',vas,r+12+(7 if k%4==1 else 3 if r in (D2,G2) else 4),t,.15,vel-10,.42*g,.3)
            if six: 
                for q in (0,.125): play('ost',vns,r+24+(0,7,12,7)[(k*2+int(q*8))%4],t+q,.1,vel-12+(8 if q==0 else 0),.33*g,-.35)
def drums(t0,bars,g=1.,dense=False):
    for b in range(bars):
        t=t0+b*2; bd(t,.95*g); bd(t+.75,.5*g); bd(t+1.0,.62*g)
        for k,v in ((0,110),(.75,74),(1.5,88),(1.75,96)): play('perc',tm,D2 if k<1.5 else A1+12-12+12-12 if False else D2,t+k,.35,v,.62*g)
        for k in ((.5,1.5) if not dense else (.25,.5,1.25,1.5,1.75)): one('perc',f'Percussion/Snare2-HitNS_v{3 if k in (.5,1.5) else 1}_rr{1+b%2}_Sum.wav',t+k,(.2 if k in (.5,1.5) else .1)*g,.1,.8)
BB=34+12; C_=48-0; F_=41
# 20–30: exploración y combate
engine(20,5,[D2,D2,D2,D2,BB],82,.9); drums(20,2,.55); drums(24,3,.95); bd(20,1); one('perc','Percussion/cymbal-crash1_mf_rr1.wav',24,.32,.1,1,3.4,2)
for m,t,d,v in ((D3,24,1.4,86),(F3,25.5,.45,84),(A3,26,1.4,92),(G3,27.5,.45,86),(F3,28,.95,90),(D3,29,.45,84),(E3,29.5,.5,88)): play('brass',hn,m,t,d,v,.78,.3,.03); play('brass',tb,m-12,t,d,v-14,.42,-.25,.03)
long('low',tu,D1+0,24,3.8,66,.45,0,.1); long('low',tu,34,28,1.9,68,.45,0,.1)
# 30–38: el botín. Más ligero y brillante
one('perc','Percussion/cymbal-crash1_mp_rr1.wav',30,.28,.1,1,3,2)
for b,(r,ch) in enumerate(((F_,(F4,A4,C5)),(48-0,(E4,G4,C5)),(D2,(D4,F4,A4)),(BB,(D4,F4,Bb4)))):
    t=30+b*2
    for k in range(8):
        play('ost',vcp,(r if k%4==0 else r+7 if k%4==2 else r+12),t+k*.25,.22,74+(10 if k%4==0 else 0),.62,-.15) if k%2==0 else play('ost',vas,ch[k%3]-12,t+k*.25,.14,66,.36,.3)
        play('harp',hp,ch[(0,1,2,1,2,0,1,2)[k]]+(12 if k in (2,4,7) else 0),t+k*.25,.9,66,.62,.35)
    play('perc',tm,D2,t,.4,78,.42); bd(t,.45); bd(t+1.25,.28); long('low',cb,(29,36-0 if False else 31,26,34)[b] if b!=1 else 36,t,1.9,58,.62,.2,.1)
for m,t,d,v in ((A4,30.5,1.4,70),(G4,32,.95,70),(E4,33,.95,68),(F4,34,1.4,74),(A4,35.5,.45,72),(Bb4,36,.95,78),(A4,37,.45,74),(G4,37.5,.5,76)): long('solo2',vn,m,t,d,v,.6,-.3,.07)
# 38–48: forja, encargos, reconstrucción. Yunque y subida
R=[D2,BB,F_,C_,D2]; engine(38,5,R,88,1.0,True,True); drums(38,4,.95); drums(46,1,1.05,True)
for b in range(5): one('anvil',f'Percussion/Anvil_Hit1_v{2 if b else 3}_Sum.wav',38+b*2+(.5),.30 if b else .5,.25); one('anvil','Percussion/Anvil_Hit1_v1_Sum.wav',38+b*2+1.5,.22,.25)
for m,t,d,v in ((D4,38,1.9,84),(F4,40,1.4,86),(D4,41.5,.45,84),(C4,42,.95,88),(F4,43,.95,90),(G4,44,.95,94),(E4,45,.95,92),(F4,46,.95,98),(A4,47,.9,104)): long('solo2',vn,m+12 if m<G4 else m,t,d,v,.62,-.3,.05); play('brass',hn,m-12,t,d,v,.74,.3,.03)
for m,t in ((D3-12,38),(Bb2-12,40),(F2,42),(C3-12,44),(D3-12,46)): play('brass',tb,m+12-0 if m<35 else m,t,1.8,78,.42,-.25,.04); long('low',tu,(m-12) if m-12>=26 else m,t,1.8,70,.42,0,.05)
one('perc','Percussion/Snare2-rollNS_v3_rr1_Sum.wav',46.2,.34,.1,1,1.78,.05); swell(48,.8,'Median')
# ── 48–52: el portal. La música se suspende
bd(48,.9); one('perc','Percussion/gongHit_f.wav',48,.42,-.1,.8,4.4,1.5)
for m,c in ((A4,(.5,1)),(Bb4,(.15,.9))): long('high',vnt,m,48.3,3.4,44,.34,-.2,1.1,c)
long('low',cb,D1,48.1,3.6,56,.6,.2,.4)
# ── 52–62: la salida
engine(52,3,[D2,D2,BB],98,1.05,True,True); drums(52,3,1.1,True); bd(52,1); one('perc','Percussion/cymbal-crash1_ff_rr1.wav',52,.42,.1,1,3.4,2)
for m,t,d,v in ((D4,52,.95,104),(A3,53,.95,98),(F4,54,.95,108),(E4,55,.95,104),(D4,56,.95,104),(F4,57,.95,112)): play('brass',hn,m,t,d,v,.82,.3,.02); play('brass',tb,m-12,t,d,v-8,.52,-.25,.02); long('solo2',vn,m+12,t,d,v,.55,-.3,.04)
long('low',tu,D1,52,3.9,88,.5,0,.04); long('low',tu,34,56,1.9,90,.5,0,.04); swell(58,.7,'Median')
# 58: a salvo → fa mayor abierto, y se apaga
bd(58,1.); play('perc',tm,F2,58,2.6,108,1.); one('perc','Percussion/cymbal-crash1_mf_rr2.wav',58,.3,.1,1,3.8,2.6)
for m,g,i,p in ((F2,.7,vc,-.1),(C3,.55,vc,0),(A3,.45,va,.25),(C4,.45,va,.3),(F4,.5,vn,-.3),(A4,.45,vn,-.35),(F3,.5,hn,.3),(C4,.42,hn,.35)): long('str' if i is not hn else 'brass',i,m,58,3.0,80,g,p,.05,(1,.35))
long('low',cb,29,58,3.0,80,.9,.2,.05,(1,.4))
for k,m in enumerate((F3,C4,F4,A4,C5,F5,A5)): play('harp',hp,m,58.05+k*.11,2.4,74,.7,.3)
for k,m in enumerate((A5,F5,C5)): play('harp',hp,m,60+k*.5,2,52,.5,.3)
# ── 62–66: lo más profundo
long('low',cb,D1,62.2,3.0,62,.85,.2,.6,(.6,1)); long('low',cb,27,63.4,1.9,58,.6,-.1,.7,(.4,1)); one('perc','Percussion/bassdrum_rub2_v1.wav',62.1,.3,0,.7,3.4,.8); one('perc','Percussion/gongscrape_mf.wav',62.6,.14,.3,.7,2.9,.8)
for m,c in ((A3,(.2,.9)),(Bb3,(.1,.8))): long('str',vct if m<A3 else vnt,m,63.0,2.3,46,.36,-.2,.9,c)
play('far',bl,D4-0,64.6,2.5,56,.32,.35)
# Sin locución (v9): un violonchelo solo y lejano ocupa el hueco; el platillo crece hasta el logotipo
for m,t,d,v in ((D3,62.9,1.1,48),(D3+1,64.0,.75,52),(D3,64.7,1.0,50)): long('solo',vc,m,t,d,v,.85,-.1,.3)
swell(66,.62,'Long')
# ── 66: el logotipo, con la música sola. Golpe, tema en trompas y violonchelos, y acorde abierto que se apaga
for m,t,d,v in ((D3,66.75,.8,84),(F3,67.5,.75,88),(E3,68.2,.65,86),(D3,68.8,1.9,92)): play('brass',hn,m+12,t,d,v,.62,.25,.05); long('solo',vc,m,t,d,v-14,.7,-.15,.06)
for k,m in enumerate((D3,A3,D4,F4,A4,D4+12)): play('harp',hp,m,66.12+k*.12,3,72,.6,.3)
bd(68.8,.7); play('perc',tm,D2,68.8,1.8,92,.7); play('far',bl,D4,68.8,2.2,66,.4,.3); long('low',cb,D1,68.7,2.0,74,.7,.2,.1,(1,.4))
for m,g,i,p in ((D2,.5,vc,-.1),(A2,.45,vc,0),(D3,.4,va,.25),(A3,.4,va,.3),(D4,.34,vn,-.3)): long('str',i,m,68.75,2.0,70,g,p,.15,(1,.45))
bd(66,1.1); bd(66.0,.9); play('perc',tm,D2,66,4,120,1.2); one('perc','Percussion/gongHit_fff.wav',66,.6,-.1,.9,6.8,5); one('perc','Percussion/cymbal-crash1_ff_rr2.wav',66,.25,.1,1,5,4)
for m,g,i,p in ((D1,1.,cb,.2),(D2,.8,vc,-.1),(A2,.65,vc,0),(D3,.5,hn,.3),(A3-0,.45,hn,.35),(D2,.5,tb,-.25),(A2,.4,tb,-.3)): long('brass' if i in (hn,tb) else 'str',i,m,66,2.6 if i in (hn,tb) else 4.2,96,g,p,.02,(1,.2))
long('low',tu,D1,66,2.4,94,.6,0,.02,(1,.3))
for m in (D4,A4): long('high',vn,m,66.4,4.2,52,.3,-.3,.9,(1,.1))
# ── 29–37: la alianza y la traición. Tras el combate, calma tensa; un pulso acompaña el trato; al traicionar, una nota que no encaja (mi bemol sobre re)
ON=False
bd(29,.55); long('low',cb,D1,29.0,5.9,56,.85,.2,.3,(1,.8)); long('str',vc,D2,29.0,3.4,52,.55,-.1,.35)
for m,c in ((D3,(.4,.8)),(A3,(.35,.6))): long('str',vct if m<A3 else vnt,m,29.0,3.1,52,.4,-.15,.4,c)
for k,m in enumerate((D3,A3,D4,F4)): play('harp',hp,m,29.15+k*.3,1.8,56,.62,.3)
for m,t,d,v in ((A3,29.7,.9,54),(F3,30.6,1.0,56)): long('solo',vc,m,t,d,v,.75,-.15,.12)
for k in range(12):
    t=32+k*.25; play('ost',vcp,(D2,A2,D3,A2)[k%4],t,.22,66+k*2,.6,-.15); 
    if k%4==0: play('perc',tm,D2,t,.4,58+k*2,.42); bd(t,.35)
for m,t,d in ((D4,32.0,1.4),(F4,33.5,.9)): long('solo2',vn,m,t,d,58,.42,-.3,.1)
for m,c in ((D3,(.15,1.1)),(D3+1,(.05,1.)),(A3,(.15,1.))): long('str',vct if m<A3 else vnt,m,33.4,1.6,66,.5,.1,.5,c)
swell(35,.5,'Short'); bd(35,.74); play('perc',tm,D2,35,1.6,104,.72); one('perc','Percussion/gongHit_mf.wav',35,.26,-.1,1,3,2); play('far',bl,D4+1,35,2.2,64,.4,.3)
for i,m,g,p in ((hn,D3+1,.62,.3),(tb,D2,.6,-.25),(tb,D2+1,.45,-.3)): long('brass',i,m,35,1.5,98,g,p,.02,(1,.25))
long('low',tu,D1,35,1.6,88,.5,0,.03,(1,.3)); long('low',cb,D1+1,35,1.8,80,.8,.2,.04,(1,.3)); long('high',vnt,D4+13,35.05,1.8,60,.42,-.3,.05,(1,.1)); long('str',vct,D2,35,1.9,70,.6,-.1,.05,(1,.2))
# ── Sala y mezcla
def ir(rt,pre,seed):
    r=np.random.default_rng(seed); n=int(SR*rt*1.25); t=np.arange(n)/SR; x=r.normal(size=(n,2)).astype(np.float32); lo=sosfilt(butter(1,2600,'low',fs=SR,output='sos'),x,axis=0); k=np.exp(-t*1.2)[:,None]; x=(x*.35*k**4+lo)*np.exp(-6.9*t/rt)[:,None]; x[:int(.012*SR)]*=np.linspace(0,1,int(.012*SR))[:,None]; x=np.vstack([np.zeros((int(pre*SR),2),np.float32),x]); return x/np.sqrt((x**2).sum(0))
hall=ir(2.7,.024,1); far=ir(4.5,.05,2)
MIX={'low':(1.0,.16),'str':(1.15,.42),'solo':(1.5,.5),'solo2':(1.35,.42),'high':(1.1,.7),'ost':(1.35,.2),'brass':(1.1,.42),'wind':(1.3,.6),'harp':(1.35,.45),'perc':(1.0,.25),'anvil':(1.0,.5),'far':(.8,1.8)}
out=np.zeros((N,2),np.float32)
for k,x in bus.items():
    g,w=MIX[k]; h=far if k=='far' else hall; dry=x*(0.25 if k=='far' else 1); wet=np.stack([fftconvolve(x[:,c],h[:,c])[:N] for c in (0,1)],1); out+=g*(dry+w*wet); print(k,round(float(20*np.log10(np.sqrt((x**2).mean())+1e-9)),1),round(float(np.abs(x).max()),2))
out=sosfilt(butter(2,28,'high',fs=SR,output='sos'),out,axis=0)
np.save('/tmp/v8/music.npy',out.astype(np.float32)); m=np.abs(out).max(); print('pico',m)
for a in range(0,78,2): s=out[a*SR:(a+2)*SR]; print(a,round(float(20*np.log10(np.sqrt((s**2).mean())/m+1e-9)),1),end=' | ')
sf.write('/tmp/v8/music.wav',out/m*.9,SR)
