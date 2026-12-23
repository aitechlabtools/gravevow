# Mezcla de timbres de Supertonic y nota de naturalidad (UTMOS22 strong, github.com/tarepan/SpeechMOS, en /tmp/tts/smos).
# voice.bin = cabecera de 48 bytes + bloque de timbre (10 × 50 × 256) + bloque de ritmo (10 × 8 × 16).
from gen import *
from math import gcd
from scipy.signal import resample_poly
import torch
sys.path.insert(0,'/tmp/tts/smos'); from speechmos.utmos22.strong.model import UTMOS22Strong
M=UTMOS22Strong(); M.load_state_dict(torch.load('/tmp/tts/utmos22_strong_step7459_v1.pt',map_location='cpu',weights_only=False)); M.eval(); torch.set_num_threads(2)
def mos(x,sr):
    g=gcd(sr,16000); y=resample_poly(x,16000//g,sr//g).astype(np.float32)
    with torch.no_grad(): return float(M(torch.tensor(y)[None],16000))
def blend(out,w):
    b=open(D+'voice.bin','rb').read(); f=np.frombuffer(b[48:],np.float32).copy(); a=f[:128000].reshape(10,50,256); d=f[128000:].reshape(10,8,16)
    na=sum(a[k]*v for k,v in w.items()); nd=sum(d[k]*v for k,v in w.items()); a[0]=na; d[0]=nd; open(out,'wb').write(b[:48]+a.tobytes()+d.tobytes())
def tts(voice):
    c=s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=D+'duration_predictor.int8.onnx',text_encoder=D+'text_encoder.int8.onnx',vector_estimator=D+'vector_estimator.int8.onnx',vocoder=D+'vocoder.int8.onnx',tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=voice),num_threads=2)); return s.OfflineTts(c)
