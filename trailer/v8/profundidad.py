import onnxruntime as ort, cv2, numpy as np, glob, os
s=ort.InferenceSession('depth_anything_v2_vits.onnx',providers=['CPUExecutionProvider']); i=s.get_inputs()[0]; print(i.name,i.shape)
for n in ('01','02','03','05','06','11','12','14','15'):
    f=glob.glob(f'/tmp/ilu/Trailer/{n}_*.png')[0]; im=cv2.imread(f); H,W=518,518
    x=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)/255; x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
    d=np.squeeze(s.run(None,{i.name:x})[0]); lo,hi=np.percentile(d,[1,99]); d=np.clip((d-lo)/(hi-lo),0,1); cv2.imwrite(f'd{n}.png',(d*65535).astype(np.uint16)); cv2.imwrite(f'v{n}.jpg',cv2.resize((d*255).astype(np.uint8),(640,360)))
