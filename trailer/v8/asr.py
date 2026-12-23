import sherpa_onnx as s, numpy as np
W='sherpa-onnx-whisper-small/small-'
R={}
def tr(x,sr,lang='es'):
    if lang not in R: R[lang]=s.OfflineRecognizer.from_whisper(encoder=W+'encoder.int8.onnx',decoder=W+'decoder.int8.onnx',tokens=W+'tokens.txt',language=lang,num_threads=2)
    st=R[lang].create_stream(); st.accept_waveform(sr,np.concatenate([np.zeros(sr//3,np.float32),x,np.zeros(sr//2,np.float32)])); R[lang].decode_stream(st); return st.result.text.strip()
