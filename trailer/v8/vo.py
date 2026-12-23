# Locución (v9): voz masculina grave mezclando dos timbres de Supertonic 3 (70 % del 9 y 30 % del 5) y reproducida al 92 %: baja el tono y
# agranda el cuerpo de la voz sin procesarla, y la deja más pausada. Ocho tomas por frase: gana la más natural (UTMOS) entre las que se entienden.
from voces import *; from asr import tr; import json, re, unicodedata, difflib
O=os.environ.get('SALIDA','vo9'); RATE=float(os.environ.get('RATE','.92')); os.makedirs(O,exist_ok=True); N=int(os.environ.get('TOMAS','8'))
blend('/tmp/tts/v_vo.bin',{9:.7,5:.3}); t=tts('/tmp/tts/v_vo.bin')
L=[('01','El Bastión de Ceniza dominaba Vark Hólou.','el bastion de ceniza dominaba bark hollow',.92),
('02','Hasta que, una noche, todo ardió.','hasta que una noche todo ardio',.9),
('03','Entre las cenizas, quedó un juramento.','entre las cenizas quedo un juramento',.92),
('04a','Dos supervivientes.','dos supervivientes',.94),('04b','Y una verdad por descubrir.','y una verdad por descubrir',.94),
('05','Para encontrarla, tendrás que descender.','para encontrarla tendras que descender',.95),
('06a','Explora.','explora',.92),('06b','Elige cada golpe.','elige cada golpe',.94),('06c','Sobrevive.','sobrevive',.92),
('07','Todo lo que encuentres puede cambiar tu destino.','todo lo que encuentres puede cambiar tu destino',.95),
('08a','Forja tu equipo.','forja tu equipo',.96),('08b','Cumple tus encargos.','cumple tus encargos',.96),('08c','Reconstruye lo perdido.','reconstruye lo perdido',.96),
('09','Pero el tesoro no es tuyo...','pero el tesoro no es tuyo',.92),('10','hasta que regreses con vida.','hasta que regreses con vida',.92)]
n=lambda s:re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',s.lower().replace('...','')).encode('ascii','ignore').decode()).strip()
def slow(x,sr): return resample_poly(x,100,int(round(RATE*100))).astype(np.float32)
if __name__=='__main__':
    R={}
    for k,txt,ref,sp in L:
        best=None
        for tk in range(N):
            x,sr=say(t,txt,0,sp,24); x=slow(x,sr); m=mos(x,sr); f=f0(x,sr) if len(x)>sr*.4 else (0,0,0); s_=m-abs(f[0]-88)/30
            if best is not None and s_<=best[0]: continue
            h=tr(x,sr); q=difflib.SequenceMatcher(None,n(h),ref).ratio(); s_-=(1-q)*6 # lo que no se entiende, fuera
            if best is None or s_>best[0]: best=(s_,x,h,q,f,m)
        x=best[1]; e=np.abs(x)>.012; i=np.argmax(e); j=len(x)-np.argmax(e[::-1]); x=x[max(0,i-int(.03*sr)):j+int(.18*sr)]
        sf.write(f'{O}/{k}.wav',x,sr); R[k]=round(len(x)/sr,2); print(k,R[k],'q',round(best[3],2),'MOS',round(best[5],2),'F0',[round(v) for v in best[4]],best[2],flush=True)
    json.dump(R,open(f'{O}/dur.json','w'))
