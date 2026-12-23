# Subtítulos: escribe el .vtt de la web (texto, tiempos y altura) y los graba en el máster (Grenze, marfil, sombra suave y fundido).
# La altura (line, % desde arriba, centro del texto) evita tapar la interfaz en cada plano. El trono y el logotipo no llevan.
import json, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T=json.load(open('/tmp/v8/voz.json')); W,H=1920,1080
TXT={'01':('El Bastión de Ceniza dominaba VarkHollow.',91),'02':('Hasta que, una noche, todo ardió.',91),'03':('Entre las cenizas quedó un juramento.',91),'04a':('Dos supervivientes.',91),'04b':('Y una verdad por descubrir.',91),'05':('Para encontrarla, tendrás que descender.',91),
'06a':('Explora.',91),'06b':('Escoge cada golpe.',66),'06c':('Vence.',66),'05a':('Encuentra aliados para sobrevivir.',91),'05b':('Anticípate a la traición.',66),'07':('Todo lo que encuentres puede cambiar tu destino.',96.2),'08a':('Forja tu equipo.',91),'08b':('Cumple tus encargos.',94.5),'08c':('Reconstruye lo perdido.',94.5),'09':('Pero el tesoro no es tuyo…',91),'10':('…hasta que regreses con vida.',83)}
K=list(TXT); C=[]; FIN={'06c':28.9,'05a':31.95,'05b':36.85} # no pasan al plano siguiente
for i,k in enumerate(K):
    a,b=T[k]; nxt=T[K[i+1]][0] if i+1<len(K) else 68.5; a=max(0,a-.05); C.append((k,round(a,3),round(min(max(b+.25,a+1.5),nxt-.12,FIN.get(k,99)),3)))
ts=lambda s:f'00:{int(s//60):02d}:{s%60:06.3f}'
open('/tmp/v8/sale/gravevow-trailer.es.vtt','w').write('WEBVTT\nKind: captions\nLanguage: es\n\n'+'\n'.join(f'{ts(a)} --> {ts(b)} line:{TXT[k][1]}% align:center\n{TXT[k][0]}\n' for k,a,b in C))
F=ImageFont.truetype('/tmp/v8/grenze.ttf',46)
def png(k):
    t,y=TXT[k]; im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im); box=d.textbbox((W/2,H*y/100),t,font=F,anchor='mm')
    out=Image.new('RGBA',(W,H))
    for rad,al in ((13,.62),(5,.75),(1.6,.9)): m=Image.new('L',(W,H)); ImageDraw.Draw(m).text((W/2,H*y/100+1),t,font=F,fill=255,anchor='mm',stroke_width=2 if rad>2 else 1); m=m.filter(ImageFilter.GaussianBlur(rad)).point(lambda v:min(255,int(v*al*1.35))); out.alpha_composite(Image.merge('RGBA',[Image.new('L',(W,H),c) for c in (5,4,8)]+[m]))
    ImageDraw.Draw(out).text((W/2,H*y/100),t,font=F,fill=(239,230,208,255),anchor='mm'); assert box[2]-box[0]<W*.8; return out
if len(sys.argv)>2: # graba los subtítulos en una sola pasada: subs.py entrada.mp4 salida.mp4
    os.makedirs('/tmp/v8/subs',exist_ok=True); cmd=['ffmpeg','-y','-loglevel','error','-i',sys.argv[1]]; g=[]; last='0:v'
    for i,(k,a,b) in enumerate(C):
        png(k).crop((0,int(H*TXT[k][1]/100)-70,W,min(H,int(H*TXT[k][1]/100)+70))).save(f'/tmp/v8/subs/{k}.png',compress_level=1); d=b-a
        cmd+=['-loop','1','-framerate','30','-t',f'{d:.3f}','-i',f'/tmp/v8/subs/{k}.png']; g.append(f"[{i+1}:v]format=rgba,fade=in:st=0:d=0.3:alpha=1,fade=out:st={d-.35:.3f}:d=0.35:alpha=1,setpts=PTS+{a:.3f}/TB[s{i}]"); g.append(f"[{last}][s{i}]overlay=0:{int(H*TXT[k][1]/100)-70}:eof_action=pass:enable='between(t,{a:.3f},{b:.3f})'[v{i}]"); last=f'v{i}'
    cmd+=['-filter_complex',';'.join(g),'-map',f'[{last}]','-map','0:a','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',sys.argv[2]]; subprocess.check_call(cmd)
