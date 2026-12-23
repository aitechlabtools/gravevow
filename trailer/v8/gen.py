import sherpa_onnx as s, soundfile as sf, numpy as np, sys, os
D='sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
def sup():
    c=s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=D+'duration_predictor.int8.onnx',text_encoder=D+'text_encoder.int8.onnx',vector_estimator=D+'vector_estimator.int8.onnx',vocoder=D+'vocoder.int8.onnx',tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=D+'voice.bin'),num_threads=2))
    return s.OfflineTts(c)
def piper(n):
    d=f'vits-piper-{n}/'; import glob
    return s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(model=glob.glob(d+'*.onnx')[0],tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data'),num_threads=2)))
def say(t,text,sid=0,speed=1.0,steps=16,lang='es'):
    g=s.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.extra={'lang':lang}
    a=t.generate(text,g); return np.array(a.samples,np.float32),a.sample_rate
def f0(x,sr):
    out=[]; n=int(.04*sr)
    for i in range(0,len(x)-n*2,int(.02*sr)):
        w=x[i:i+n*2]; 
        if np.sqrt((w**2).mean())<.02: continue
        r=np.correlate(w,w,'full')[len(w)-1:]; a,b=int(sr/300),int(sr/60); k=a+np.argmax(r[a:b]); 
        if r[k]/r[0]>.5: out.append(sr/k)
    o=np.array(out); return np.median(o),np.percentile(o,10),np.percentile(o,90)
