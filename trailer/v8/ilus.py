# Ilustraciones animadas del tráiler v8: acercamiento con profundidad (parallax), fuego que respira, humo, brasas y portal. La pintura no se filtra.
import cv2, numpy as np, glob, subprocess, sys, os
W,H=1920,1080; ILU=os.environ.get('ILU','/tmp/ilu/Trailer'); DEP=os.environ.get('DEP','/tmp/dep'); FPS=30
X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); rs=np.random.RandomState
def smooth(t): t=min(1,max(0,t)); return t*t*(3-2*t)
def tile_noise(n,cells,seed):
    r=rs(seed); o=np.zeros((n,n),np.float32); a=1
    for c in cells: g=r.rand(c,c).astype(np.float32); g=np.pad(g,2,mode='wrap'); k=n//c; big=cv2.resize(g,((c+4)*k,(c+4)*k),interpolation=cv2.INTER_CUBIC)[2*k:2*k+n,2*k:2*k+n]; o+=a*cv2.resize(big,(n,n)); a*=.55
    o-=o.min(); return o/o.max()
NO=tile_noise(1024,(4,8,16,32,64),3); NF=tile_noise(512,(8,16,32),5)
def scroll(tex,sx,sy,sc,w,h):
    n=tex.shape[0]; mx=((np.arange(w)*sc+sx)%n).astype(np.int32)%n; my=((np.arange(h)*sc+sy)%n).astype(np.int32)%n; return tex[np.ix_(my,mx)]
class Scene:
    def __init__(s,n,z=(1.02,1.10),c=((.5,.5),(.5,.5)),fire=1.,embers=0,ebox=(0,1,.4,1),smoke=.16,smcol=(96,84,74),par=1.,expo=1.,portal=None,seed=1,dust=0,sbox=None,cut=None,seeds=(),extra=()):
        s.__dict__.update(locals()); im=cv2.imread(glob.glob(f'{ILU}/{n}_*.png')[0]); s.S=1.2; s.w,s.h=int(W*s.S),int(H*s.S); s.im=cv2.resize(im,(s.w,s.h),interpolation=cv2.INTER_LANCZOS4)
        d=cv2.imread(f'{DEP}/d{n}.png',-1).astype(np.float32)/65535; s.lay=None; d0=cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC)
        if cut:
            # Recorte de la figura: el mapa de profundidad, ajustado a los bordes de la pintura (filtro guiado)
            g=cv2.cvtColor(cv2.resize(s.im,(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32)/255; p=np.clip((d0-cut+.05)/.10,0,1).astype(np.float32); bx=lambda q,r=9:cv2.blur(q,(2*r+1,2*r+1)); mi,mp=bx(g),bx(p); va=bx(g*g)-mi*mi; A=(bx(g*p)-mi*mp)/(va+8e-4); Bb=mp-A*mi; al=np.clip((bx(A)*g+bx(Bb)-.28)/.44,0,1)
            n_,lb,st,_=cv2.connectedComponentsWithStats((al>.4).astype(np.uint8)); keep=np.isin(lb,[k for k in {int(lb[int(b*H),int(a_*W)]) for a_,b in seeds} if k]); al=al*cv2.dilate(keep.astype(np.uint8),np.ones((5,5))); al=al.astype(np.float32)
            for pg in extra: pm=np.zeros((H,W),np.float32); cv2.fillPoly(pm,[np.int32([(a_*W,b_*H) for a_,b_ in pg])],1.); al=np.maximum(al,cv2.GaussianBlur(pm,(0,0),7)) # detalles finos que el recorte pierde (un rizo)
            s.keep=float(keep.mean())
            small=cv2.resize(s.im,(W//2,H//2),interpolation=cv2.INTER_AREA); hole=cv2.dilate((cv2.resize(al,(W//2,H//2))>.03).astype(np.uint8),np.ones((9,9))); fill=cv2.inpaint(small,hole,5,cv2.INPAINT_TELEA); fill=cv2.GaussianBlur(fill,(0,0),6)
            # Textura: las pinceladas de verdad, reflejadas desde el borde más cercano
            _,lab=cv2.distanceTransformWithLabels(hole,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); zy,zx=np.nonzero(hole==0); ly=np.zeros(lab.max()+1,np.float32); lx=ly.copy(); ly[lab[zy,zx]]=zy; lx[lab[zy,zx]]=zx; gy,gx=np.mgrid[0:H//2,0:W//2].astype(np.float32); ny_,nx_=cv2.blur(ly[lab],(31,31)),cv2.blur(lx[lab],(31,31)); my_,mx_=np.float32(2*ny_-gy),np.float32(2*nx_-gx)
            vis=(1-hole.astype(np.float32)); w_=cv2.GaussianBlur(vis,(0,0),9)+1e-3; lowf=cv2.GaussianBlur(small.astype(np.float32)*vis[:,:,None],(0,0),9)/w_[:,:,None]; hf=(small.astype(np.float32)-lowf)*vis[:,:,None]; hf=cv2.remap(hf,mx_,my_,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); hf=np.clip(hf.mean(2,keepdims=True),-22,22); fill=np.clip(fill+hf,0,255).astype(np.uint8)
            ho=cv2.GaussianBlur(cv2.resize(hole.astype(np.float32),(s.w,s.h)),(0,0),2)[:,:,None]; bg=(s.im*(1-ho)+cv2.resize(fill,(s.w,s.h),interpolation=cv2.INTER_CUBIC)*ho).astype(np.uint8); s.lay=(bg,np.uint8(np.clip(cv2.resize(al,(s.w,s.h))*255,0,255)),al)
        d=cv2.dilate(d,np.ones((5,5))); d=cv2.GaussianBlur(cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC),(0,0),40); s.d=np.clip(d,0,1)
        hsv=cv2.cvtColor(cv2.resize(s.im,(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2HSV); h,sa,v=[hsv[:,:,k].astype(np.float32) for k in range(3)]
        m=np.clip((v-150)/70,0,1)*np.clip((sa-120)/60,0,1)*((h<26)|(h>174)); 
        if sbox: 
            for (x0,x1,y0,y1) in sbox: m[int(y0*H):int(y1*H),int(x0*W):int(x1*W)]=0
        s.m=cv2.GaussianBlur(m.astype(np.float32),(0,0),3); s.g=cv2.GaussianBlur(cv2.resize(s.m,(W//8,H//8)),(0,0),14); s.g=cv2.resize(s.g/max(.05,s.g.max()),(W,H))
        if portal:
            m=np.clip((v-70)/60,0,1)*np.clip((sa-70)/50,0,1)*((h>128)&(h<158)); m[:, :int(.5*W)]=0; s.p=cv2.GaussianBlur(cv2.morphologyEx(m.astype(np.float32),cv2.MORPH_CLOSE,np.ones((15,15))),(0,0),6); s.pg=cv2.resize(cv2.GaussianBlur(cv2.resize(s.p,(W//8,H//8)),(0,0),16),(W,H))
        r=rs(seed*7+1); k=embers; s.e=np.stack([r.uniform(ebox[0],ebox[1],k)*W,r.uniform(0,1,k),r.uniform(.5,1.3,k),r.uniform(0,6.28,k),r.uniform(.6,1.8,k),r.uniform(0,1,k)],1) if k else None
        k=dust; s.du=np.stack([r.uniform(0,W,k),r.uniform(0,H,k),r.uniform(0,6.28,k),r.uniform(.3,1,k)],1) if k else None
    def maps(s,t,D,tt):
        q=smooth(t/D)*.35+t/D*.65; z=s.z[0]+(s.z[1]-s.z[0])*q; cx=(s.c[0][0]+(s.c[1][0]-s.c[0][0])*q)*W; cy=(s.c[0][1]+(s.c[1][1]-s.c[0][1])*q)*H
        # Fondo: acercamiento casi rígido, con una diferencia muy suave entre lejos y cerca
        def eff(d): return 1+(z-1)*((.72 if s.lay else .9)+.3*d)
        e=eff(s.d); mx=np.float32(cx+(X-cx)/e); my=np.float32(cy+(Y-cy)/e); d2=cv2.remap(s.d,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); e=eff(d2); bgm=(np.float32(cx+(X-cx)/e),np.float32(cy+(Y-cy)/e))
        if not s.lay: return bgm,None
        e=1+(z-1)*(1.15+.55*s.par); return bgm,(np.float32(cx+(X-cx)/e),np.float32(cy+(Y-cy)/e))
    def frame(s,t,D,tt):
        (mx,my),near=s.maps(t,D,tt); rm=lambda im,u,v,i=cv2.INTER_LINEAR:cv2.remap(im,np.float32(u),np.float32(v),i,borderMode=cv2.BORDER_REPLICATE)
        n1=(scroll(NF,tt*18,tt*150,.55,W,H)-.5)*11*s.fire; n2=(scroll(NF,200-tt*22,90+tt*190,.8,W,H)-.5)*15*s.fire
        def flame(u,v,q): return (u+n1*q,v+n2*q) if s.fire else (u,v)
        gx,gy=mx,my
        if s.lay:
            bg,FA,al=s.lay; mb=s.m*(1-al); u,v=flame(mx,my,rm(mb,mx,my)); 
        else: bg=s.im; u,v=flame(mx,my,rm(s.m,mx,my))
        if s.portal:
            p=rm(s.p,u,v); (px,py)=s.portal; dx,dy=u-px*W,v-py*H; a=p*np.clip(1-np.hypot(dx/(.13*W),dy/(.30*H)),0,1)**.8*(.10*np.sin(tt*1.1)+.22*t/D); ca,sa=np.cos(a),np.sin(a); u,v=px*W+dx*ca-dy*sa,py*H+dx*sa+dy*ca
        o=rm(bg,u*s.S,v*s.S,cv2.INTER_CUBIC); dn=rm(s.d,mx,my)
        def fg(o):
            if not s.lay: return o
            nx,ny=near; q=rm(s.m*al,nx,ny); u,v=flame(nx,ny,q); f=rm(s.im,u*s.S,v*s.S,cv2.INTER_CUBIC); a=cv2.merge([rm(FA,u*s.S,v*s.S)]*3); return cv2.add(cv2.multiply(o,255-a,scale=1/255),cv2.multiply(f,a,scale=1/255))
        if s.smoke: # humo pintado: dos capas de nubes que pasan por el fondo
            a=scroll(NO,tt*26,tt*7,.42,W//4,H//4)*scroll(NO,300+tt*-14,100+tt*18,.7,W//4,H//4); a=np.clip((a-.22)*2.4,0,1); dd=cv2.resize(dn,(W//4,H//4)); low=np.linspace(.35,1.15,H//4,dtype=np.float32)[:,None]; a=cv2.resize(cv2.GaussianBlur(a*(1-.75*dd)*low*s.smoke,(0,0),1.5),(W,H))
            A=(np.clip(a,0,1)*255).astype(np.uint8); col=np.full_like(o,s.smcol); A3=cv2.merge([A]*3); o=cv2.add(cv2.multiply(o,255-A3,scale=1/255),cv2.multiply(col,A3,scale=1/255))
        o=fg(o)
        if s.fire:
            f=.55+.45*np.sin(tt*9.1+np.sin(tt*5.3)*1.7)*.5+.25*np.sin(tt*17.7+1); g=rm(s.g,gx,gy); G=(np.clip(g*(16+26*f)*s.fire,0,255)).astype(np.uint8); o=cv2.add(o,cv2.merge([(G*.10).astype(np.uint8),(G*.42).astype(np.uint8),G]))
        if s.portal:
            f=.5+.5*np.sin(tt*2.6); g=rm(s.pg,gx,gy); G=np.clip(g*(20+62*f),0,255).astype(np.uint8); o=cv2.add(o,cv2.merge([G,(G*.35).astype(np.uint8),(G*.72).astype(np.uint8)]))
        if s.expo!=1: o=cv2.convertScaleAbs(o,alpha=s.expo)
        if s.e is not None:
            L=np.zeros((H,W,3),np.uint8); y0,y1=s.ebox[2]*H,s.ebox[3]*H
            for (x,ph,sp,a,sz,b) in s.e:
                life=(ph+tt*.16*sp)%1; y=y1-(y1-y0)*life; xx=x+np.sin(tt*1.7*sp+a)*26*life+tt*14; xx=xx%W; br=np.sin(np.pi*life)*(.55+.45*np.sin(tt*11+a*5)); 
                if br<=.05: continue
                c=(int(40*br),int((110+70*b)*br),int(255*br)); vx=np.cos(tt*1.7*sp+a)*3; cv2.line(L,(int(xx),int(y)),(int(xx-vx),int(y+3+4*sz)),c,max(1,int(round(sz*1.5))),cv2.LINE_AA)
            gl=cv2.resize(cv2.GaussianBlur(cv2.resize(L,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),3),(W,H)); o=cv2.add(cv2.add(o,L),cv2.multiply(gl,(1.8,1.8,1.8,0)))
        if s.du is not None:
            L=np.zeros((H,W),np.uint8)
            for (x,y,a,b) in s.du: cv2.circle(L,(int((x+tt*9*b+np.sin(tt*.6+a)*18)%W),int((y-tt*7*b+np.cos(tt*.5+a)*12)%H)),1+int(b>.7),int(110*b*(.6+.4*np.sin(tt*1.3+a))),-1,cv2.LINE_AA)
            L=cv2.GaussianBlur(L,(0,0),1); o=cv2.add(o,cv2.merge([(L*.6).astype(np.uint8),(L*.75).astype(np.uint8),(L*.85).astype(np.uint8)]))
        return o
VIG=None
def vig(o,k=.34):
    global VIG
    if VIG is None: r=np.hypot((X-W/2)/(W*.72),(Y-H/2)/(H*.78)); VIG=np.clip(1-k*np.clip(r-.35,0,1)**1.4*1.9,0,1); VIG=cv2.merge([(VIG*255).astype(np.uint8)]*3)
    return cv2.multiply(o,VIG,scale=1/255)
SC={'01':lambda:Scene('01',(1.0,1.09),((.5,.5),(.62,.42)),fire=.55,smoke=.13,smcol=(150,130,120),par=1.15,embers=0,dust=26,sbox=[(0,.45,0,.55),(0,.3,0,1)],cut=.5,seeds=((.06,.55),(.05,.9),(.12,.06),(.02,.2),(.2,.72))),
'02':lambda:Scene('02',(1.03,1.12),((.52,.5),(.55,.45)),fire=1.,embers=70,ebox=(.15,1,.0,.75),smoke=.22,smcol=(60,58,66),par=1.1,seed=2),
'03':lambda:Scene('03',(1.02,1.16),((.5,.45),(.535,.36)),fire=.9,embers=80,ebox=(0,1,0,1),smoke=.15,smcol=(58,64,80),par=.9,seed=3,cut=.36,seeds=((.55,.5),)),
'05':lambda:Scene('05',(1.03,1.10),((.45,.5),(.5,.42)),fire=.9,embers=26,ebox=(.42,.68,.15,.85),smoke=.14,smcol=(120,100,86),par=.8,seed=5,dust=18,cut=.30,seeds=((.3,.5),(.75,.5),(.55,.8))),
'15':lambda:Scene('15',(1.02,1.09),((.52,.5),(.53,.50)),fire=.75,embers=0,smoke=.12,smcol=(96,78,70),par=.45,seed=15,dust=22,cut=.50,seeds=((.3,.5),(.75,.5),(.93,.75),(.26,.9))),
'06':lambda:Scene('06',(1.0,1.26),((.6,.5),(.735,.44)),fire=.8,embers=0,smoke=.12,smcol=(90,76,66),par=.7,seed=6,dust=34,cut=.60,seeds=((.17,.6),(.1,.85))),
'12':lambda:Scene('12',(1.04,1.09),((.6,.6),(.62,.7)),fire=1.,embers=60,ebox=(.35,.85,.3,.8),smoke=.08,smcol=(60,70,90),par=.9,seed=12),
'11':lambda:Scene('11',(1.02,1.17),((.7,.45),(.80,.40)),fire=.8,embers=0,smoke=.13,smcol=(110,60,80),par=1.,portal=(.835,.40),seed=11,dust=40,cut=.44,seeds=((.3,.5),(.45,.6),(.15,.75))),
'14':lambda:Scene('14',(1.03,1.08),((.51,.5),(.51,.46)),fire=.9,embers=10,ebox=(.44,.58,.5,.93),smoke=.16,smcol=(60,50,44),par=.8,expo=.50,seed=14,dust=26)}
C={}
def sc(n):
    if n not in C: C[n]=SC[n]()
    return C[n]
def enc(path):
    return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','15','-g','30','-bf','2','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-video_track_timescale','30000',path],stdin=subprocess.PIPE)
def mul(o,k): return o if k>=.999 else cv2.convertScaleAbs(o,alpha=max(0,k))
